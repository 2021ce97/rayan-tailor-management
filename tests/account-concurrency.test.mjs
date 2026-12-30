import test from 'node:test';
import assert from 'node:assert/strict';
import { postPayment } from '../src/lib/account.ts';

// Emulate a conditional PostgREST update, including a response lost after commit.
function database(table, bill, loseReply=false) {
  const row = {id:bill.id,paid_amount:200,total_amount:bill.totalAmount,refunds:[],delivery_payments:[]};
  return {row,from(name){
    assert.equal(name,table);
    const filters = {};
    let patch;
    return {
      update(value){patch=value;return this},
      eq(key,value){filters[key]=value;return this},
      select(){return this},
      then(resolve,reject){
        const matches=Object.entries(filters).every(([key,v])=>
          (Array.isArray(row[key])?JSON.stringify(row[key]):row[key])===v);
        if(matches && patch){
          Object.assign(row,patch);
          if(loseReply){loseReply=false;return reject(new Error('Lost reply'))}
        }
        resolve({data:matches?[structuredClone(row)]:[]});
      }
    };
  }};
}

for(const [table,totalAmount,amount] of [['orders',1000,150],['product_sales',600,400]]) {
  const bill={id:'demo',totalAmount,paidAmount:200,...(table==='product_sales'?{saleDate:'2026-01-01'}:{orderDate:'2026-01-01'})};
  const submit=(db,id)=>postPayment(db,bill,amount,id,'2026-01-02');
  test(table+' accepts only one concurrent payment from the same snapshot',async()=>{
    const db=database(table,bill);
    const results=await Promise.all([submit(db,'a'),submit(db,'b')]);
    assert.equal(results.filter(r=>r.saved).length,1);
    for(const result of results){
      assert.equal(result.row.delivery_payments.length,1);
      assert.equal(result.row.paid_amount,200+amount);
      assert.equal(result.row.balance_amount,totalAmount-200-amount);
    }
  });
  test(table+' recognizes a retry after the first response was lost',async()=>{
    const db=database(table,bill,true);
    await assert.rejects(submit(db,'a'),/Lost reply/);
    assert.equal((await submit(db,'a')).saved,true);
    assert.equal((await submit(db,'b')).saved,false);
    assert.equal(db.row.delivery_payments.length,1);
  });
  test(table+' rejects a stale payment even if a refund restored the original balance',async()=>{
    const db=database(table,bill);
    db.row.refunds.push({id:'refund'});
    assert.equal((await submit(db,'a')).saved,false);
    assert.equal(db.row.delivery_payments.length,0);
  });
}
