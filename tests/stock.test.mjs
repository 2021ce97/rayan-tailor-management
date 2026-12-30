import test from 'node:test';
import assert from 'node:assert/strict';
import {stockWarnings,stockStatus} from '../src/lib/stock.ts';
test('same stock can trigger different per-product limits',()=>{
 const rows=[{quantity:4,limit:4},{quantity:4,limit:2}];
 assert.deepEqual(stockWarnings(rows,p=>p.quantity,p=>p.limit).low_stock,[rows[0]]);
});
test('retail stock alerts appear after sale and clear after restocking',()=>{
  const product={quantity:4};
  const check=()=>stockWarnings([product],p=>p.quantity,3);
  assert.equal(check().low_stock.length,0);
  product.quantity--;
  assert.equal(check().low_stock.length,1);
  product.quantity=0;
  assert.equal(check().out_of_stock.length,1);
  product.quantity+=4;
  assert.deepEqual(check(),{low_stock:[],out_of_stock:[]});
  assert.equal(stockStatus(4,5),'low_stock');
});
