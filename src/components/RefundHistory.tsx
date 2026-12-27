import type { Order, Language } from '../types';

export function RefundHistory({ refunds, language, currency }: {
  refunds: Order['refunds']; language: Language; currency: string;
}) {
  if (!refunds?.length) return null;
  const label = language === 'fa' ? 'بازپرداخت' : language === 'ps' ? 'بېرته ورکړې پیسې' : 'Refund';
  return <span className="block text-[0.9em] font-semibold text-amber-900">
    {refunds.map(r => <span className="block" key={r.refundedAt}>
      {label} <bdi>{r.amount} {currency}</bdi> · <bdi>{new Date(r.refundedAt).toLocaleDateString('en-GB')}</bdi>
      {' '}<bdi>({r.paidBefore} → {r.totalAfter})</bdi>
    </span>)}
  </span>;
}
