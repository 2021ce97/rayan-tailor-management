import {capture,encryptBackup,encryptionKey} from './backup.ts';
import type {SupabaseClient} from '@supabase/supabase-js';

type Schedule={id:string,start:string,time:string,credentials:Awaited<ReturnType<typeof encryptionKey>>};
export function localDay(now=new Date()){
  return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
}

export function dailyBackup(project:string){
  const open=new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('rayan-backups-'+project,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('vault');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>resolve(req.result);
  });
  async function transaction<T>(fn:(store:IDBObjectStore)=>IDBRequest<T>){
    const tx=(await open).transaction('vault','readwrite');
    const req=fn(tx.objectStore('vault'));
    return new Promise<T>((resolve,reject)=>{
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  async function status(){
    const config:Schedule|undefined=await transaction(s=>s.get('schedule'));
    const days=(await transaction(s=>s.getAllKeys())).map(String).filter(k=>k!=='schedule').reverse();
    return {time:config?.time,days};
  }
  async function enable(password:string,time:string,now=new Date()){
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('time');
    const config:Schedule={time,start:localDay(now),id:crypto.randomUUID(),credentials:await encryptionKey(password)};
    await transaction(s=>s.put(config,'schedule'));
  }
  async function run(db:SupabaseClient,now=new Date(),force=false){
    const config:Schedule|undefined=await transaction(s=>s.get('schedule'));
    const day=localDay(now);
    if(!config||await transaction(s=>s.count(day)))return false;
    if(!force&&now.toTimeString().slice(0,5)<config.time){
      const yesterday=new Date(now);
      yesterday.setDate(now.getDate()-1);
      if(config.start>=day||await transaction(s=>s.count(localDay(yesterday))))return false;
    }
    const blob=await encryptBackup(await capture(db),config.credentials);
    // Recheck inside one write transaction so competing tabs cannot replace a copy.
    let saved=false;
    await transaction(s=>{
      const check=s.get('schedule');
      check.onsuccess=()=>{
        if(check.result?.id!==config.id)return;
        const keys=s.getAllKeys();
        keys.onsuccess=()=>{
          if(keys.result.includes(day))return;
          s.add(blob,day);
          const days=keys.result.map(String).filter(k=>k!=='schedule');
          for(const old of days.slice(0,Math.max(0,days.length-6)))s.delete(old);
          saved=true;
        };
      };
      return check;
    });
    return saved;
  }
  return {status,enable,run,disable:()=>transaction(s=>s.delete('schedule')),get:(day:string)=>transaction(s=>s.get(day))};
}
