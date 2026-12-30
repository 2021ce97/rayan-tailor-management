import type { Order, ProductSale } from '../types';

export type Bill = Order | ProductSale;
export const cents = (amount: number) => Math.round(amount * 100);
export const billDate = (b:Bill) => 'saleDate' in b ? b.saleDate : b.orderDate || b.createdAt;
export const billNumber = (b:Bill) => 'saleDate' in b ? 'SL-'+b.id.slice(-6).toUpperCase() : '#'+b.orderNumber;
export const due = (b:Bill) => cents(b.totalAmount) - cents(b.paidAmount ?? b.totalAmount);

export function receive(b:Bill, amount:number, id:string, paidAt:string) {
  const value = cents(amount);
  if (!id || !Number.isSafeInteger(value) || value <= 0 || value > due(b) ||
      Math.abs(amount*100-value)>0.000001 || b.deliveryPayments?.some(p=>p.id===id))
    throw new Error('Invalid payment');
  const remaining = due(b)-value;
  return {
    paid_amount:(cents(b.paidAmount)+value)/100, balance_amount:remaining/100,
    payment_status:remaining ? 'partial':'paid',
    delivery_payments:[...(b.deliveryPayments ?? []), {id,amount:value/100,paidAt,source:'account'}]
  };
}

export function transactions(b:Bill) {
  const payments = b.deliveryPayments ?? [];
  const returns = 'saleDate' in b ? b.itemReturns ?? [] : [];
  const refunds = b.refunds ?? [];
  // Legacy bills store net paid. Recover the undated portion without counting later receipts twice.
  const initial = cents(b.paidAmount ?? b.totalAmount) + returns.reduce((s,r)=>s+cents(r.cash),0) + refunds.reduce((s,r)=>s+cents(r.amount),0)
    - payments.reduce((s,p)=>s+cents(p.amount),0);
  return [
    ...(initial ? [{date:billDate(b),kind:'initial',value:initial,reason:''}] : []),
    ...returns.map(r=>({date:r.returnedAt,kind:'returned',value:-cents(r.cash),reason:r.reason,credit:r.value,quantity:r.quantity})),
    ...payments.map(p=>({date:p.paidAt,kind:p.source || 'delivery',value:cents(p.amount),reason:''})),
    ...refunds.map(r=>({date:r.refundedAt,kind:'refund',value:-cents(r.amount),reason:r.reason || ''}))
  ];
}

// A second writer must still match the original balance and both histories.
// On a missed update, read the winning row to distinguish a retry from a conflict.
export async function postPayment(supabase: Pick<import('@supabase/supabase-js').SupabaseClient, 'from'>,
  bill:Bill, amount:number, id:string, paidAt:string) {
  const table = 'saleDate' in bill ? 'product_sales' : 'orders';
  const patch = receive(bill,amount,id,paidAt);
  const result = await supabase.from(table).update(patch)
    .eq('id',bill.id).eq('paid_amount',bill.paidAmount).eq('total_amount',bill.totalAmount)
    .eq('delivery_payments',JSON.stringify(bill.deliveryPayments ?? []))
    .eq('refunds',JSON.stringify(bill.refunds ?? [])).select('*');
  if (result.error) throw result.error;
  let row = result.data?.[0];
  if (!row) {
    const check = await supabase.from(table).select('*').eq('id',bill.id);
    if (check.error) throw check.error;
    row = check.data?.[0];
  }
  return {table, row, saved: row?.delivery_payments?.some((p:{id:string})=>p.id===id) === true};
}

export type CashActivity = {tailoring:number; retail:number; refunds:number; expenses:number};
export function cashActivity(orders:readonly Order[],sales:readonly ProductSale[],
  expenses:readonly import('../types').Expense[],day:string):CashActivity {
  const sums:CashActivity={tailoring:0,retail:0,refunds:0,expenses:0};
  const matches=(value?:string)=>{
    if(!value) return false;
    if(!value.includes('T'))return value.slice(0,10)===day;
    const d=new Date(value);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')===day;
  };
  for(const bill of [...orders,...sales]){
    const retail='saleDate' in bill;
    for(const entry of transactions(bill)){
      if(!matches(entry.date))continue;
      if(entry.kind==='returned'||entry.kind==='refund') sums.refunds-=entry.value;
      else if(retail){
        if(entry.kind!=='initial'||!bill.paymentMethod||bill.paymentMethod==='cash') sums.retail+=entry.value;
      }else sums.tailoring+=entry.value;
    }
  }
  for(const exp of expenses){
    if(matches(exp.date||exp.createdAt)&&(!exp.paymentMethod||exp.paymentMethod==='cash')) sums.expenses+=cents(exp.amount);
  }
  return {tailoring:sums.tailoring/100,retail:sums.retail/100,refunds:sums.refunds/100,expenses:sums.expenses/100};
}

export function drawerTotals(a:CashActivity, opening:number, counted:number, adjustment=0){
  const expected=cents(opening)+cents(a.tailoring)+cents(a.retail)-cents(a.refunds)-cents(a.expenses)+cents(adjustment);
  return {expected:expected/100,difference:(cents(counted)-expected)/100};
}
