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

import { statementFinances } from '../src/lib/finance.ts';
test('post a refund once, even across inclusive month boundaries', () => {
  const order = {orderDate:'2026-11-30',totalAmount:3050,paidAmount:3050,balanceAmount:0,
    refunds:[{refundedAt:'2026-12-01',amount:450,totalBefore:4250,totalAfter:3050}]};
  const range=(a,b)=>statementFinances([order],[],[{date:'2026-12-01',amount:75}],d=>d>=a&&d<=b);
  const nov=range('2026-11-01','2026-11-30'), dec=range('2026-12-01','2026-12-31'), both=range('2026-11-01','2026-12-31');
  const values=x=>[x.totalShopBilled,x.totalShopCollected,x.totalShopBalance,x.refunded,x.totalShopNetCash];
  assert.deepEqual(values(nov),[4250,3500,750,0,3500]);
  assert.deepEqual(values(dec),[-1200,-450,-750,450,-525]);
  assert.deepEqual(values(both),[3050,3050,0,450,2975]);
  assert.deepEqual(values(nov).map((n,i)=>n+values(dec)[i]),values(both));
  delete order.refunds[0].totalBefore;
  assert.equal(range('2026-12-01','2026-12-01').legacy,true);
  assert.equal(range('2026-12-01','2026-12-01').totalShopCollected,-450);
});

test('advance and delivery receipts belong to their own inclusive periods', () => {
  const order = {orderDate:'2026-11-30',totalAmount:4250,paidAmount:4250,balanceAmount:0,
    deliveryPayments:[{paidAt:'2026-12-01',amount:2750}]};
  const report=(a,b)=>statementFinances([order],[],[],d=>d>=a&&d<=b);
  const amounts=r=>[r.tailoringCount,r.totalShopBilled,r.totalShopCollected,r.totalShopBalance,r.totalShopNetCash];
  assert.deepEqual(amounts(report('2026-11-01','2026-11-30')),[1,4250,1500,2750,1500]);
  assert.deepEqual(amounts(report('2026-12-01','2026-12-31')),[0,0,2750,-2750,2750]);
  assert.deepEqual(amounts(report('2026-11-01','2026-12-31')),[1,4250,4250,0,4250]);
  order.deliveryPayments=[{paidAt:'2026-12-01',amount:750.25},{paidAt:'2027-01-03',amount:1999.75}];
  assert.equal(report('2026-12-01','2026-12-01').totalShopCollected,750.25);
  assert.equal(report('2027-01-03','2027-01-03').totalShopCollected,1999.75);
});

import {refundPreview} from '../src/lib/refund.ts';
test('direct refunds reopen the balance and reduce only collections on the selected date',()=>{
  const order={orderDate:'2020-01-01',totalAmount:1000,paidAmount:1000,balanceAmount:0};
  const p=refundPreview(order,200,'2020-02-01');
  assert.equal(p.valid,true);
  assert.equal(p.paidAmount,800);
  assert.equal(p.balanceAmount,200);
  for(const amount of [0,-1,0.001,1001])assert.equal(refundPreview(order,amount,'2020-02-01').valid,false);
  for(const date of ['2019-12-31','2020-02-31','2999-01-01'])assert.equal(refundPreview(order,200,date).valid,false);
  const adjusted={...order,...p,refunds:[{refundedAt:'2020-02-01',amount:200,totalBefore:1000,totalAfter:1000}]};
  const feb=statementFinances([adjusted],[],[],d=>d.startsWith('2020-02'));
  assert.deepEqual([feb.totalShopCollected,feb.totalShopBilled,feb.totalShopBalance],[-200,0,200]);
  order.deliveryPayments=[{paidAt:'2020-02-10',amount:900}];
  assert.equal(refundPreview(order,200,'2020-02-01').valid,false);
});
