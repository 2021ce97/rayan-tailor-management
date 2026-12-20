import test from 'node:test';
import assert from 'node:assert/strict';
import { shopFinances } from '../src/lib/finance.ts';

test('a partially paid retail sale contributes only cash received', () => {
  const result = shopFinances([{totalAmount:500,paidAmount:200,balanceAmount:300}],
    [{totalAmount:1000,paidAmount:400,balanceAmount:600,profit:250}], [{amount:50}]);
  assert.equal(result.totalShopBilled,1500);
  assert.equal(result.totalShopCollected,600);
  assert.equal(result.totalShopBalance,900);
  assert.equal(result.totalShopNetCash,550);
});
test('zero paid, legacy sales, and mixed actual and estimated costs', () => {
  const rows = [{totalAmount:100,materialCost:0,laborCost:0},{totalAmount:100,materialCost:20,laborCost:10},{totalAmount:200}];
  const result = shopFinances(rows,[{totalAmount:20,paidAmount:0},{totalAmount:40}],[]);
  assert.equal(result.retailCollected,40);
  assert.equal(result.estimatedOrders,1);
  assert.equal(result.tailoringCost,90);
  assert.equal(result.totalShopNetProfit,310);
});
