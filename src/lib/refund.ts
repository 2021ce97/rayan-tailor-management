import type { Order } from '../types';

export function localDay(value: string | Date = new Date()) {
  if (typeof value === 'string' && !value.includes('T')) return value;
  const d = new Date(value);
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}

export type RefundBill = Pick<Order,'id'|'orderNumber'|'customerName'|'totalAmount'|'paidAmount'|'orderDate'|'createdAt'|'deliveryPayments'|'refunds'> & { retail?: boolean };

export function refundPreview(order: RefundBill, amount: number, date: string) {
  const cents = Math.round(amount * 100);
  const paid = Math.round(order.paidAmount * 100);
  const start = localDay(order.orderDate || order.createdAt);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= start && date <= localDay()
    && localDay(new Date(date+'T12:00:00')) === date;
  // A backdated refund cannot spend payments received after that day.
  const later = (order.deliveryPayments ?? []).reduce((sum,p) =>
    localDay(p.paidAt) > date ? sum + Math.round(p.amount*100) : sum, 0);
  const available = Math.max(0, paid - later);
  const valid = validDate && Number.isSafeInteger(cents) && cents > 0 &&
    cents <= available && Math.abs(amount*100-cents) < 0.000001;
  const net = paid - (valid ? cents : 0);
  return { valid, validDate, start, available:available/100, paidAmount:net/100,
    balanceAmount:(Math.round(order.totalAmount*100)-net)/100 };
}
