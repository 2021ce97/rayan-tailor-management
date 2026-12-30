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

test('retail refund posts once in refund month', async () => {
  const {statementFinances:statement}=await import('../src/lib/finance.ts');
  const sale={saleDate:'2026-01-15',totalAmount:1000,paidAmount:800,balanceAmount:200,
    refunds:[{amount:200,refundedAt:'2026-02-02'}]};
  const run=prefix=>statement([], [sale], [], d=>d.startsWith(prefix));
  assert.equal(run('2026-01').retailCollected,1000);
  assert.equal(run('2026-02').totalShopNetCash,-200);
  assert.equal(run('2026').totalShopBalance,200);
  assert.equal(run('2026').refunded,200);
  assert.equal(run('2026').totalShopCollected,800);
});

test('account payments preserve delivery status, reconcile refunds and reject overpayment', async()=>{
  const {receive,transactions}=await import('../src/lib/account.ts');
  const bill={orderDate:'2026-01-01',status:'pending',paidAmount:300.25,totalAmount:1000};
  const patch=receive(bill,199.75,'a','2026-02-01');
  assert.equal(patch.paid_amount,500);
  assert.equal(patch.balance_amount,500);
  assert.ok(!('status' in patch));
  const updated={...bill,paidAmount:400,deliveryPayments:patch.delivery_payments,refunds:[{amount:100,refundedAt:'2026-03-01'}]};
  assert.deepEqual(transactions(updated).map(e=>e.value),[30025,19975,-10000]);
  assert.equal(receive(updated,600,'b','2026-03-02').payment_status,'paid');
  for(const amount of [0,-5,600.01,0.001,NaN]) assert.throws(()=>receive(updated,amount,'b','2026-03-01'));
  assert.throws(()=>receive(updated,10,'a','2026-03-01'));
});
test('retail account payments post on collection date', async()=>{
  const {statementFinances}=await import('../src/lib/finance.ts');
  const sale={saleDate:'2026-01-01',totalAmount:1000,paidAmount:1000,deliveryPayments:[{paidAt:'2026-02-01',amount:700}]};
  const run=m=>statementFinances([], [sale], [], d=>d.startsWith(m));
  assert.equal(run('2026-01').retailCollected,300);
  assert.equal(run('2026-02').retailCollected,700);
  assert.equal(run('2026').totalShopBalance,0);
});

test('item returns reverse billing and cash separately on the actual return date',async()=>{
  const {statementFinances}=await import('../src/lib/finance.ts');
  const {transactions}=await import('../src/lib/account.ts');
  const sale={saleDate:'2026-01-15',quantity:2,purchasePrice:300,totalAmount:1000,paidAmount:1000,balanceAmount:0,profit:400,
    itemReturns:[{returnedAt:'2026-02-01',quantity:1,restock:true,value:500,cash:300}]};
  const run=m=>statementFinances([], [sale], [], d=>d.startsWith(m));
  const jan=run('2026-01'), feb=run('2026-02'), both=run('2026');
  assert.deepEqual([jan.retailRevenue,jan.retailCollected,jan.totalShopBalance],[1500,1300,200]);
  assert.deepEqual([feb.retailRevenue,feb.retailCollected,feb.totalShopBalance],[-500,-300,-200]);
  assert.deepEqual([both.retailRevenue,both.retailCollected,both.totalShopBalance],[1000,1000,0]);
  assert.deepEqual(transactions(sale).map(e=>e.value),[130000,-30000]);
  assert.equal(shopFinances([], [sale], []).retailCost,600);
  sale.itemReturns[0].restock=false;
  assert.equal(shopFinances([], [sale], []).retailCost,900);
});

test('daily drawer separates noncash sales, partial returns and later account cash',async()=>{
  const {cashActivity,drawerTotals}=await import('../src/lib/account.ts');
  const orders=[{orderDate:'2026-01-31',paidAmount:450,refunds:[{amount:50,refundedAt:'2026-02-01'}],deliveryPayments:[{amount:300,paidAt:'2026-02-01'}]}];
  const sales=[{saleDate:'2026-01-31',paidAmount:450,paymentMethod:'card',deliveryPayments:[{amount:50,paidAt:'2026-02-01'}]},
    {saleDate:'2026-01-31',paidAmount:1000,itemReturns:[{value:500,cash:300,returnedAt:'2026-02-01',quantity:1}]}];
  const expenses=[{date:'2026-02-01',paymentMethod:'bank',amount:100},{date:'2026-02-01',amount:10.15}];
  const day=d=>cashActivity(orders,sales,expenses,d);
  assert.deepEqual(day('2026-01-31'),{tailoring:200,retail:1300,refunds:0,expenses:0});
  const a=day('2026-02-01');
  assert.deepEqual(a,{tailoring:300,retail:50,refunds:350,expenses:10.15});
  assert.deepEqual(drawerTotals(a,100,79.8,-10),{expected:79.85,difference:-0.05});
  assert.deepEqual(drawerTotals(a,100,90),{expected:89.85,difference:0.15});
});
