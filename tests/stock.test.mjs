import test from 'node:test';
import assert from 'node:assert/strict';
import {stockWarnings,stockStatus} from '../src/lib/stock.ts';
test('fabric warnings include the boundary, fractional metres and exhausted rolls',()=>{
  const rows=[15,0,15.01,2.25,-1];
  assert.deepEqual(stockWarnings(rows,n=>n,15),{low_stock:[2.25,15],out_of_stock:[0,-1]});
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
