import { normalizeDigits } from '../lib/search';
import { useState } from 'react';
import { PackageCheck } from 'lucide-react';
import type { Order, Language } from '../types';
import { translations } from '../translations/i18n';
import { storageService } from '../services/storage';
import { textIncludes } from '../lib/search';

export default function DeliveryPage({orders, language, currency, onUpdated}: {
  orders: Order[]; language: Language; currency: string; onUpdated: () => void;
}) {
  const t = translations[language];
  const local = (en: string, fa: string, ps: string) => language === 'en' ? en : language === 'fa' ? fa : ps;
  const [query,setQuery] = useState('');
  const [page,setPage] = useState(1);
  const [id,setId] = useState('');
  const [amount,setAmount] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const order = orders.find(row => row.id === id);
  const matches = orders.filter(row => [row.orderNumber,row.customerName,row.customerPhone].some(value => textIncludes(value || '',query))).sort((first, second) => {
    const priority = { ready: 0, in_progress: 1, pending: 2, delivered: 3 };
    return priority[first.status] - priority[second.status] || (second.orderDate || '').localeCompare(first.orderDate || '');
  });
  const statusLabel = {
    pending: t.statusPending, in_progress: t.statusInProgress, ready: t.statusReady, delivered: t.statusDelivered,
  };
  const pageCount = Math.max(1, Math.ceil(matches.length / 12));
  const currentPage = Math.min(page, pageCount);
  const paymentLabel = local('Payment received','پرداخت جدید','نوې ورکړه');
  const title = local('Customer delivery','تحویل به مشتری','پېرودونکي ته سپارل');
  return <section className="rayan-delivery">
    <h1><PackageCheck/>{title}</h1>
    <label>{t.search}<input type="search" value={query} placeholder={t.searchCustomersPlaceholder} disabled={busy}
      onChange={event => {setQuery(event.target.value); setPage(1); setId(''); setAmount(''); setMessage('');}}/></label>
    {!order && <>
      <ul className="delivery-orders">
        {matches.slice((currentPage - 1) * 12, currentPage * 12).map(row => <li key={row.id}>
          <button type="button" onClick={() => { setId(row.id); setMessage(''); }}>
            <span><strong>{row.customerName}</strong><small>#{normalizeDigits(row.orderNumber)} · <bdi>{normalizeDigits(row.customerPhone)}</bdi></small></span>
            <span><strong>{statusLabel[row.status]}</strong><small><bdi>{row.deliveryDate?.slice(0, 10)}</bdi></small></span>
            <span><small>{t.balanceRemaining}</small><strong>{row.balanceAmount.toLocaleString()} {currency}</strong></span>
          </button>
        </li>)}
      </ul>
      {!matches.length && <p>{t.noDataFound}</p>}
      {pageCount > 1 && <div className="delivery-actions">
        <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>{local('Previous','قبلی','مخکینی')}</button>
        <span>{currentPage} / {pageCount}</span>
        <button type="button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>{local('Next','بعدی','بل')}</button>
      </div>}
    </>}
    {order && <form className="shop-form" onSubmit={async event => {
      event.preventDefault();
      if (busy) return;
      setBusy(true); setMessage('');
      try {
        await storageService.deliverOrder(order, Number(amount));
        setAmount(''); setMessage(local('Delivery and balance saved.','تحویل و بیلانس ثبت شد.','سپارنه او بیلانس ثبت شول.'));
      } catch (error) { setMessage(error instanceof Error ? error.message : local('Save failed','ثبت نشد','ثبت نه شو')); }
      finally {onUpdated(); setBusy(false);}
    }}>
      <dl>{[[t.orderNumber,order.orderNumber],[t.customerName,order.customerName],[t.contactNumber,order.customerPhone],
        [t.totalAmount,order.totalAmount+' '+currency],[t.paidAmount,order.paidAmount+' '+currency],[t.balanceRemaining,order.balanceAmount+' '+currency]].map(([label,value]) =>
          <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
      <div className="delivery-actions"><label>{paymentLabel}<input type="number" min={order.status === 'delivered' ? 0.01 : 0} max={order.balanceAmount} step=".01" placeholder="0.00" value={amount} onChange={event=>setAmount(event.target.value)}/></label>
      <button className="delivery-save" disabled={busy || (order.status === 'delivered' && !Number(amount))}>{order.status === 'delivered' ? paymentLabel : local('Confirm delivery','تأیید تحویل','سپارنه تایید کړئ')}</button>
      <button type="button" disabled={busy} onClick={()=>{setId('');setAmount('');setMessage('');}}>{t.cancel}</button></div>
    </form>}
    <p role="status">{message}</p>
  </section>;
}