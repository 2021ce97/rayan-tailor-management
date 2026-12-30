import test from 'node:test';
import assert from 'node:assert/strict';
import {backupTables,seal,unseal,restoreCheck,capture} from '../src/lib/backup.ts';
const tables=Object.fromEntries(backupTables.map(t=>[t,[]]));
tables.shop_settings=[{id:'default',data:{shopNameEn:'Demo'},updated_at:'2026-01-01T00:00:00Z'}];
tables.cash_closings=[{day:'2026-01-01',request_id:crypto.randomUUID(),closed_by:crypto.randomUUID(),closed_at:'2026-01-01T10:00:00Z',opening:10,tailoring:20,retail:40,expenses:2,refunds:3,adjustment:0,counted:65,expected:65,note:"' ; drop schema public; -- کابل"}];
const sample={version:4,exportedAt:new Date().toISOString(),tables};
test('encrypted backup recovers in isolated PostgreSQL and rejects corruption',async()=>{
 const password=crypto.randomUUID();
 const file=await seal(sample,password);
 await assert.rejects(unseal(file,'wrong password'));
 const bytes=new Uint8Array(await file.arrayBuffer());bytes[bytes.length-1]^=1;
 await assert.rejects(unseal(new Blob([bytes]),password));
 const recovered=await unseal(file,password);
 assert.deepEqual(recovered,sample);
 const script=await restoreCheck(recovered);
 assert.ok(!script.includes('drop schema public'));
});
test('backup refuses incomplete exports and changing records',async()=>{
 await assert.rejects(seal({...sample,tables:{}},crypto.randomUUID()));
 let read=0;
 const db={auth:{getUser:async()=>({data:{user:{app_metadata:{shop_staff:true}}}})},from(name){
   return {select(){return this},order(){return this},range(){const data=name==='customers'?[{id:'1',name:String(++read)}]:tables[name];return {data,count:data.length}}}
 }};
 await assert.rejects(capture(db),/changed/);
});

import 'fake-indexeddb/auto';
import {dailyBackup} from '../src/lib/dailyBackup.ts';
test('automatic backup survives restart, retries, concurrent tabs, retention and recovery',async()=>{
 const project=crypto.randomUUID(),password=crypto.randomUUID();
 const first=dailyBackup(project);
 await first.enable(password,'18:00',new Date(2027,0,1));
 const second=dailyBackup(project);
 const db={auth:{getUser:async()=>({data:{user:{app_metadata:{shop_staff:true}}}})},from(name){
   return {select(){return this},order(){return this},range(){return {data:tables[name],count:tables[name].length}}}
 }};
 const now=new Date(2027,0,1,18);
 assert.equal(await first.run(db,new Date(2027,0,1,17,59)),false);
 await assert.rejects(first.run({auth:{getUser:async()=>{throw Error('offline')}}},now));
 assert.deepEqual((await second.status()).days,[]);
 assert.deepEqual((await Promise.all([first.run(db,now),second.run(db,now)])).sort(),[false,true]);
 assert.equal(await first.run(db,now),false);
 for(let i=2;i<=8;i++)assert.equal(await second.run(db,new Date(2027,0,i,19)),true);
 assert.equal((await first.status()).days.length,7);
 assert.equal(await first.get('2027-01-01'),undefined);
 assert.equal(await first.run(db,new Date(2027,0,9,9)),false);
 assert.equal(await first.run(db,new Date(2027,0,10,9)),true);
 await first.disable();
 assert.equal(await second.run(db,new Date(2027,0,11,19)),false);
 const restored=await unseal(await second.get('2027-01-08'),password);
 assert.deepEqual(restored.tables,tables);
 await restoreCheck(restored);
});
