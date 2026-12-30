import type {Order} from '../types';

const cents = (amount:number) => Math.round(amount*100);

// A correction changes the original advance. Never rewrite later cash events.
export function editPayment(order:Order|null|undefined,total:number,input:number) {
  const saved=cents(order?.paidAmount??0);
  const entered=cents(input);
  const billed=cents(total);
  const later=(order?.deliveryPayments??[]).reduce((sum,p)=>sum+cents(p.amount),0);
  const refunded=(order?.refunds??[]).reduce((sum,r)=>sum+cents(r.amount),0);
  const minimum=Math.max(0,later-refunded);
  const corrected=entered!==saved;
  const refundDue=corrected?0:Math.max(0,saved-billed);
  const paid=entered-refundDue;
  const balance=Math.max(0,billed-paid);
  const valid=Number.isSafeInteger(entered)&&Math.abs(input*100-entered)<0.000001&&
    entered>=minimum&&paid>=0&&paid<=billed;
  return {valid,corrected,minimum:minimum/100,advance:(entered+refunded-later)/100,
    refundDue:refundDue/100,paidAmount:paid/100,balanceAmount:balance/100,
    paymentStatus:billed<=0||paid<=0?'unpaid' as const:balance===0?'paid' as const:'partial' as const};
}
