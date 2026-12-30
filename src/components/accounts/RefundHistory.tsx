import { localDay } from '../../lib/refund';
import type { Order, Language } from '../../types';

export function RefundHistory({ refunds, language, currency, showReason = false }: {
  refunds: Order['refunds']; language: Language; currency: string; showReason?: boolean;
}) {
  if (!refunds?.length) return null;
  const label = language === 'fa' ? 'بازپرداخت' : language === 'ps' ? 'بېرته ورکړې پیسې' : 'Refund';
  return <span className="block text-[0.9em] font-semibold text-amber-900">
    {refunds.map((r,i) => <span className="block" key={r.id ?? i}>
      {label} <bdi>{r.amount} {currency}</bdi> · <bdi>{localDay(r.refundedAt).split('-').reverse().join('/')}</bdi>
      {' '}<bdi>({r.paidBefore} → {r.paidAfter ?? r.totalAfter})</bdi>
      {showReason && r.reason && <span className="block [overflow-wrap:anywhere]" dir="auto">{r.reason}</span>}
    </span>)}
  </span>;
}
