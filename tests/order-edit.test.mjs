import {test} from 'node:test';
import assert from 'node:assert/strict';
import {editPayment} from '../src/lib/orderEdit.ts';
import {statementFinances} from '../src/lib/finance.ts';
import {transactions,cashActivity} from '../src/lib/account.ts';

test('price and advance corrections preserve dated collections and refunds',()=>{
  const original={orderDate:'2026-11-30',totalAmount:1200,paidAmount:750,
    deliveryPayments:[{paidAt:'2026-12-02',amount:300,source:'account'}],
    refunds:[{refundedAt:'2026-12-03',amount:50,totalAfter:1200,totalBefore:1200}]};
  const edited={...original,totalAmount:1400,...editPayment(original,1400,850)};
  assert.equal(edited.advance,600);
  assert.equal(edited.balanceAmount,550);
  assert.equal(edited.paymentStatus,'partial');
  assert.deepEqual(transactions(edited).map(r=>r.value),[60000,30000,-5000]);
  assert.equal(cashActivity([edited],[],[],'2026-11-30').tailoring,600);
  const month=m=>statementFinances([edited],[],[],date=>date.startsWith(m));
  assert.equal(month('2026-11').totalShopCollected,600);
  assert.equal(month('2026-12').totalShopCollected,250);
  assert.equal(editPayment(original,1400,249).valid,false);
});
test('lowering unit price preserves refund safeguards and corrected advances use cents',()=>{
  const order={paidAmount:900};
  assert.equal(editPayment(order,800,900).refundDue,100);
  assert.equal(editPayment(order,800,700).balanceAmount,100);
  assert.equal(editPayment(order,950,950).paymentStatus,'paid');
  assert.equal(editPayment(order,950,0).paymentStatus,'unpaid');
  assert.equal(editPayment(order,950,951).valid,false);
  assert.equal(editPayment(order,950,1.001).valid,false);
  assert.equal(editPayment(order,123.45,100.15).balanceAmount,23.30);
});
