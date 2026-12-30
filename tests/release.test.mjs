import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const sql=name=>readFileSync('supabase/'+name+'.sql','utf8');
test('fresh install and repeatable shop upgrade in isolated PostgreSQL',async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create role supabase_auth_admin;create role service_role;
 create schema auth;create table auth.users(id uuid,raw_app_meta_data jsonb,is_anonymous boolean);
 create table auth.audit_log_entries(payload jsonb);
 create function auth.uid() returns uuid language sql as $$select '00000000-0000-4000-8000-000000000001'::uuid$$;
 create function auth.jwt() returns jsonb language sql as $$select '{"app_metadata":{"shop_staff":true}}'::jsonb$$;
 grant usage on schema auth to authenticated;`);
 await db.exec(sql('rayan_complete_setup'));
 await db.exec('drop table public.cash_closings; alter table public.orders drop column delivery_payments; alter table public.product_sales drop column item_returns');
 const upgrade=sql('family_order_upgrade');
 await db.exec(upgrade);
 await db.exec("insert into public.cash_closings(day,request_id,opening,tailoring,retail,refunds,expenses,adjustment,counted,note) values(current_date,gen_random_uuid(),100,3500,200,0,75,0,3725,'demo')");
 await db.exec(upgrade);
 assert.deepEqual((await db.query('select expected::int as total from public.cash_closings')).rows,[{total:3725}]);
 await db.exec('select delivery_payments from public.orders; select item_returns from public.product_sales;');
 await db.exec("insert into public.products(id,name,category,stock_quantity,purchase_price) values('watch','Silver Watch','Watches',1,500)");
 const sell=id=>db.query('select public.record_retail_sale($1::jsonb)',[JSON.stringify({
   id,product_id:'watch',quantity:1,selling_price:700,paid_amount:700,sale_date:'2026-12-30',payment_method:'cash'
 })]);
 await sell('sale1');
 await sell('sale1');
 await assert.rejects(sell('sale2'),/Not enough stock/);
 const stock=async()=> (await db.query("select stock_quantity::int as stock,(select count(*)::int from public.product_sales where product_id='watch') as sales from public.products where id='watch'")).rows[0];
 assert.deepEqual(await stock(),{stock:0,sales:1});
 }finally{await db.close()}
});
