import { recoverySchema } from './recoverySchema.ts';
import type {SupabaseClient} from '@supabase/supabase-js';
export const backupTables = ['customers','fabrics','products','orders','order_items','product_sales','expenses',
  'product_categories','product_vendors','product_brands','garment_types','measurement_fields','design_categories',
  'shop_settings','ui_preferences','cash_closings'] as const;
type Table=typeof backupTables[number];
type Row=Record<string,unknown>;
export type Backup={version:4;exportedAt:string;tables:Record<Table,Row[]>};
const keyOf=(table:Table)=>table==='cash_closings'?'day':['product_vendors','product_brands'].includes(table)?'name':'id';
const encoder=new TextEncoder();
const marker=encoder.encode('RAYAN04\n');
function validate(data:Backup){
  if(data?.version!==4||!Number.isFinite(Date.parse(data.exportedAt))||Object.keys(data.tables).length!==backupTables.length)throw Error('format');
  for(const name of backupTables){
    const rows=data.tables[name];
    const keys=new Set<string>();
    if(!Array.isArray(rows))throw Error('format');
    for(const row of rows){
      const key=row[keyOf(name)];
      if(typeof key!=='string'||!key||keys.has(key))throw Error('format');
      keys.add(key);
    }
  }
  if(!data.tables.shop_settings.length)throw Error('empty');
  return data;
}

async function collect(db:SupabaseClient,progress:(done:number)=>void){
  const tables={} as Backup['tables'];
  for(const name of backupTables){
    const rows:Row[]=[];
    let count:number|null=null;
    do{
      const result=await db.from(name).select('*',{count:'exact'}).order(keyOf(name)).range(rows.length,rows.length+499);
      if(result.error||result.count===null)throw Error('read');
      if(count!==null&&count!==result.count)throw Error('changed');
      count=result.count;
      if(!result.data.length&&rows.length<count)throw Error('read');
      rows.push(...result.data);
    }while(rows.length<count);
    if(rows.length!==count)throw Error('changed');
    tables[name]=rows;
    progress(1);
  }
  return tables;
}

export async function capture(db:SupabaseClient,progress:(done:number)=>void=()=>{}):Promise<Backup>{
  const {data,error}=await db.auth.getUser();
  if(error||data.user?.app_metadata?.shop_staff!==true)throw Error('staff');
  let done=0;
  const tick=()=>progress(++done);
  const tables=await collect(db,tick);
  // Separate API reads are not a transactional snapshot. Reject a changing data set.
  const second=await collect(db,tick);
  for(const table of backupTables)if(JSON.stringify(tables[table])!==JSON.stringify(second[table]))throw Error('changed');
  return validate({version:4,exportedAt:new Date().toISOString(),tables});
}

async function derive(password:string,salt:Uint8Array<ArrayBuffer>,encryptOnly=false){
  const secret=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},secret,
    {name:'AES-GCM',length:256},false,encryptOnly?['encrypt']:['decrypt']);
}
export async function encryptionKey(password:string){
  if(password.trim().length<12)throw Error('password');
  const salt=crypto.getRandomValues(new Uint8Array(16));
  return {salt,key:await derive(password,salt,true)};
}
export async function seal(data:Backup,password:string){
  return encryptBackup(data,await encryptionKey(password));
}
export async function encryptBackup(data:Backup,{salt,key}:Awaited<ReturnType<typeof encryptionKey>>){
  const iv=crypto.getRandomValues(new Uint8Array(12));

  const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:marker},key,encoder.encode(JSON.stringify(validate(data))));
  return new Blob([marker,salt,iv,body],{type:'application/octet-stream'});
}
export async function unseal(file:Blob,password:string){
  const raw=new Uint8Array(await file.arrayBuffer());
  if(!marker.every((v,i)=>raw[i]===v))throw Error('format');
  const key=await derive(password,raw.slice(8,24));
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(24,36),additionalData:marker},key,raw.slice(36));
  return validate(JSON.parse(new TextDecoder().decode(bytes)));
}

function encodeRows(rows:Row[]){
  const bytes=encoder.encode(JSON.stringify(rows));
  let raw='';
  for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(raw);
}

// Table names and DDL are application constants. Never execute SQL from a backup.
export function recoverySQL(data:Backup){
  validate(data);
  const sql=['-- Private shop data. Run only on a separate blank PostgreSQL database.',
    'begin;', "set local search_path = pg_catalog;", "set local timezone = 'UTC';",
    "do $$ begin if to_regclass('public.orders') is not null or to_regclass('public.product_sales') is not null then raise exception 'Use a separate empty database'; end if; end $$;",
    recoverySchema];
  for(const name of backupTables){
    const target='rayan_recovery.'+name;
    const cols=name==='cash_closings'?'day,request_id,closed_by,closed_at,opening,tailoring,retail,refunds,expenses,adjustment,counted,note':'';
    const rows=data.tables[name];
    for(let i=0;i<rows.length;i+=100){
      const encoded=encodeRows(rows.slice(i,i+100));
      sql.push(`insert into ${target}${cols?' ('+cols+')':''} select ${cols||'*'} from jsonb_populate_recordset(null::${target},convert_from(decode('${encoded}','base64'),'UTF8')::jsonb);`);
    }
  }
  sql.push('commit;');
  return sql.join('\n');
}
export async function restoreCheck(data:Backup){
  const script=recoverySQL(data);
  const {PGlite}=await import('@electric-sql/pglite');
  const db=new PGlite();
  try{
    await db.exec(script);
    for(const name of backupTables){
      const source=data.tables[name];
      const result=await db.query<{n:number}>('select count(*)::int as n from rayan_recovery.'+name);
      if(result.rows[0].n!==source.length)throw Error('mismatch '+name);
      for(let i=0;i<source.length;i+=100){
        const part=source.slice(i,i+100);
        const key=keyOf(name);
        const check=await db.query<{n:number}>(`select count(*)::int as n from jsonb_array_elements($1::jsonb) as src(obj)
          join rayan_recovery.${name} r on r.${key}::text=src.obj->>'${key}'
          where to_jsonb(r)=to_jsonb(jsonb_populate_record(null::rayan_recovery.${name},src.obj))
          and not exists(select 1 from jsonb_object_keys(src.obj) k where not (to_jsonb(r) ? k))`,[JSON.stringify(part)]);
        if(check.rows[0].n!==part.length)throw Error('mismatch '+name);
      }
    }
    return script;
  }finally{await db.close()}
}
