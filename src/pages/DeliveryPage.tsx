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
  const [id,setId] = useState('');
  const [amount,setAmount] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const order = orders.find(row => row.id === id);
  const matches = orders.filter(row => [row.orderNumber,row.customerName,row.customerPhone].some(value => textIncludes(value || '',query))).slice(0,20);
  const paymentLabel = local('Payment received','پرداخت جدید','نوې ورکړه');
  const title = local('Customer delivery','تحویل به مشتری','پېرودونکي ته سپارل');
  return <section className="rayan-delivery">
    <h1><PackageCheck/>{title}</h1>
    <label>{t.search}<input type="search" value={query} placeholder={t.searchCustomersPlaceholder} disabled={busy}
      onChange={event => {setQuery(event.target.value); setId(''); setAmount(''); setMessage('');}}/></label>
    {!order && <div className="delivery-list">{matches.map(row => <button key={row.id} onClick={() => {setId(row.id); setMessage('');}}>
      <strong>{normalizeDigits(row.orderNumber)}</strong><span>{row.customerName}</span><span>{normalizeDigits(row.customerPhone)}</span>
    </button>)}{!matches.length && <p>{local('No matching orders','سفارشی یافت نشد','فرمایش ونه موندل شو')}</p>}</div>}
    {order && <form onSubmit={async event => {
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