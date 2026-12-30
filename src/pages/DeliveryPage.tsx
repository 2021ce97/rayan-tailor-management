import CompactFilters from '../components/shared/CompactFilters';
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
  const [status,setStatus] = useState('all');
  const [payment,setPayment] = useState('all');
  const [sort,setSort] = useState('priority');
  const clearSelection = () => {setPage(1);setId('');setAmount('');setMessage('')};
  const order = orders.find(row => row.id === id);
  const matches = orders.filter(row =>
    (status==='all' || row.status===status) &&
    (payment==='all' || (payment==='balance' ? row.balanceAmount>0 : row.balanceAmount===0)) &&
    [row.orderNumber,row.customerName,row.customerPhone].some(value => textIncludes(value || '',query))).sort((first, second) => {
    if(sort==='newest') return (second.orderDate || '').localeCompare(first.orderDate || '');
    if(sort==='delivery') return (first.deliveryDate || '9999').localeCompare(second.deliveryDate || '9999');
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
    <section className="orders-tools compact-tools" aria-label={t.filter}>
      <CompactFilters language={language} search={query} disabled={busy}
        placeholder={local('Order #, name or phone','شماره، نام یا تلفن','شمېره، نوم یا تلیفون')}
        onSearch={value=>{setQuery(value);clearSelection()}}
        count={Number(status!=='all')+Number(payment!=='all')+Number(sort!=='priority')}
        reset={()=>{setStatus('all');setPayment('all');setSort('priority');clearSelection()}}>
        <label>{t.status}
          <select value={status} onChange={e=>{setStatus(e.target.value);clearSelection()}}>
            <option value="all">{t.all}</option>
            {Object.entries(statusLabel).map(([key,label])=><option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label>{t.paymentStatus}
          <select value={payment} onChange={e=>{setPayment(e.target.value);clearSelection()}}>
            <option value="all">{t.all}</option>
            <option value="paid">{t.paid}</option>
            <option value="balance">{t.balanceRemaining}</option>
          </select>
        </label>
        <label>{t.sortBy}
          <select value={sort} onChange={e=>{setSort(e.target.value);clearSelection()}}>
            <option value="priority">{local('Ready first','آماده‌ها در ابتدا','لومړی چمتو فرمایشونه')}</option>
            <option value="delivery">{t.sortDeliveryNearest}</option>
            <option value="newest">{t.sortNewest}</option>
          </select>
        </label>
      </CompactFilters>
    </section>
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
      <div className="delivery-actions"><label>{paymentLabel}<input type="number" min={order.status === 'delivered' ? 0.01 : 0} max={order.balanceAmount} step=".01" value={amount} onChange={event=>setAmount(event.target.value)}/></label>
      <button className="delivery-save" disabled={busy || (order.status === 'delivered' && !Number(amount))}>{order.status === 'delivered' ? paymentLabel : local('Confirm delivery','تأیید تحویل','سپارنه تایید کړئ')}</button>
      <button type="button" disabled={busy} onClick={()=>{setId('');setAmount('');setMessage('');}}>{t.cancel}</button></div>
    </form>}
    <p role="status">{message}</p>
  </section>;
}