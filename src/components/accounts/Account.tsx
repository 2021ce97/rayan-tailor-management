import React, { useState } from 'react';
import { ArrowLeft, Edit3, Printer, Trash2, Wallet } from 'lucide-react';
import type { Customer, Order, ProductSale, ShopSettings, Language } from '../../types';
import { translations } from '../../translations/i18n';
import { storageService } from '../../services/storage';
import { type Bill, billDate, billNumber, cents, due, transactions } from '../../lib/account';
import { localDay } from '../../lib/refund';
import './Account.css';

interface Props {
  customer:Customer; orders:Order[]; sales:ProductSale[]; currency:string; settings:ShopSettings;
  language:Language; onPayment:()=>void; onBack:()=>void; onEdit:()=>void;
  onDelete? :()=>void; onReceipt:(order:Order)=>void;
}

export default function Account({customer, orders, sales, currency, settings, language, onPayment, onBack, onEdit, onDelete, onReceipt}:Props) {
  const t=translations[language];
  const l=(en:string,fa:string,ps:string)=>language==='en'?en:language==='fa'?fa:ps;
  const [selected,select]=useState<Bill|null>(null);
  const [amount,setAmount]=useState('');
  const [request,setRequest]=useState<{id:string;paidAt:string}|null>(null);
  const [busy,setBusy]=useState(false);
  const [conflict,setConflict]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const lock=React.useRef(false);
  const dialog=React.useRef<HTMLDialogElement>(null);
  React.useEffect(()=>{ if(selected) dialog.current?.showModal(); },[selected]);
  const bills:Bill[]=[...orders,...sales].sort((a,b)=>due(b)-due(a)||billDate(b).localeCompare(billDate(a)));
  const total=bills.reduce((sum,b)=>sum+cents(b.totalAmount),0);
  const outstanding=bills.reduce((sum,b)=>sum+due(b),0);
  const events=bills.flatMap(b=>transactions(b).map(e=>({...e,b}))).sort((a,b)=>localDay(b.date).localeCompare(localDay(a.date))||b.date.localeCompare(a.date));
  const names:Record<string,string>={
    initial:l('Initial / undated payment','پرداخت اولیه یا بدون تاریخ','لومړنۍ یا بې نېټې ورکړه'),
    delivery:l('Delivery payment','پرداخت تحویلی','د سپارلو پر مهال ورکړه'),
    account:l('Payment received','پرداخت دریافتی','ترلاسه شوې پیسې'),
    returned:l('Return · cash refunded','مرجوعی · پول برگشتی','بېرته سپارل · ورکړل شوې پیسې'),
    refund:l('Refund','بازپرداخت','بېرته ورکړه')
  };
  const money=(value:number)=><bdi dir="ltr">{(value/100).toLocaleString('en-US',{maximumFractionDigits:2})} {currency}</bdi>;
  const receive=l('Receive payment','دریافت پول','پیسې ترلاسه کړئ');
  const label=(b:Bill)=><>{'saleDate' in b ? b.productName : l('Tailoring','خیاطی','خیاطي')} <bdi>{billNumber(b)}</bdi></>;
  const valid=selected && Number(amount)>0 && cents(Number(amount))<=due(selected) && cents(Number(amount))>0 && Math.abs(Number(amount)*100-cents(Number(amount)))<0.000001;
  async function submit(event:React.FormEvent){
    event.preventDefault();
    if(!selected || !valid || lock.current) return;
    lock.current=true;
    setBusy(true);
    const attempt=request ?? {id:crypto.randomUUID(), paidAt:new Date().toISOString()};
    setRequest(attempt);
    try {
      const ok=await storageService.receivePayment(selected,Number(amount),attempt.id,attempt.paidAt);
      setConflict(!ok);
      setMessage(ok ? l('Payment saved','پرداخت ثبت شد','ورکړه ثبت شوه')+' · '+billNumber(selected)+' · '+amount+' '+currency :
        billNumber(selected)+' · '+l('This bill changed. Your payment was not added. Check payment history before collecting again.','این بل تغییر کرده است. پرداخت شما ثبت نشد. پیش از دریافت دوباره، تاریخچه پرداخت‌ها را بررسی کنید.','دا بل بدل شوی دی. ستاسو ورکړه ثبت نه شوه. د بیا اخیستلو مخکې د ورکړو مخینه وګورئ.'));
      select(null);
      onPayment();
    } catch (e) {
      const code=(e as {code?:string})?.code;
      setError(code==='PGRST204'||code==='42703' ? l('Apply the Business Accounts migration first.','ابتدا دیتابیس حساب‌ها را به‌روز کنید.','لومړی د حسابونو ډیټابېس تازه کړئ.') :
        l('Payment unconfirmed. Reconnect and retry here.','پرداخت تأیید نشد. وصل شوید و دوباره تلاش کنید.','ورکړه تایید نه شوه. بیا وصل شئ او هڅه وکړئ.'));
    } finally {lock.current=false;setBusy(false);}
  }
  return <section className="account-sheet lg:col-span-12" dir={language==='en'?'ltr':'rtl'}>
    <header>
      <button aria-label={l('Back','بازگشت','شاته')} onClick={onBack}><ArrowLeft size={18} className="rtl:rotate-180"/></button>
      <button onClick={onEdit} aria-label={t.edit}><Edit3 size={17}/></button>
      {onDelete && <button onClick={onDelete} aria-label={l('Delete','حذف','ړنګول')}><Trash2 size={17}/></button>}
      <button className="account-primary" onClick={()=>window.print()}><Printer size={16}/>{l('Print statement','چاپ صورت حساب','حساب چاپ کړئ')}</button>
    </header>
    <div className="account-print">
      <strong>{l(settings.shopNameEn,settings.shopNameFa,settings.shopNamePs)||settings.shopNameEn}</strong>
      <p>{l(settings.addressEn,settings.addressFa,settings.addressPs)||settings.addressEn} · <bdi>{settings.phone1}</bdi> <bdi>{settings.phone2}</bdi></p>
      {l('Customer statement','صورت حساب مشتری','د پېرودونکي حساب')} · <bdi>{localDay()}</bdi>
    </div>
    <h2>{customer.name}</h2><p><bdi dir="ltr">{customer.phone}</bdi> {customer.address}</p>
    {customer.notes && <p className="account-private">{customer.notes}</p>}
    <div className="account-totals">{[t.totalAmount,t.paidAmount,t.balanceRemaining].map((title,i)=>
      <div key={title}>{title}<strong>{money([total,total-outstanding,outstanding][i])}</strong></div>)}</div>
    {message && <p role={conflict ? "alert" : "status"}>{message}</p>}
    <h3>{l('Bills','بل‌ها','بلونه')} · {bills.length}</h3>
    {bills.map(b=><article key={('saleDate' in b?'sale':'order')+b.id}>
      <div><strong>{label(b)}</strong><small><bdi>{localDay(billDate(b))}</bdi></small></div>
      <div className="account-values">{[t.totalAmount,t.paidAmount,t.balanceRemaining].map((title,i)=>
        <span key={title}><small>{title}</small>{money([cents(b.totalAmount),cents(b.paidAmount??b.totalAmount),due(b)][i])}</span>)}</div>
      <footer>
        {'orderNumber' in b && <button onClick={()=>onReceipt(b)}>{l('View bill','مشاهده بل','بل وګورئ')}</button>}
        {due(b)>0 && <button className="account-primary" onClick={()=>{setRequest(null);setAmount('');setError('');setMessage('');select(b);}}><Wallet size={16}/>{receive}</button>}
      </footer>
    </article>)}
    <h3>{l('Payment history','تاریخچه پرداخت‌ها','د ورکړو مخینه')}</h3>
    {!events.length && <p>{t.noDataFound}</p>}
    {events.map(({b,date,value,kind,reason,...detail},i)=><div className="account-event" key={i}>
      <div>{names[kind]}{'credit' in detail && <small>× {String(detail.quantity)} · {t.totalAmount} {money(cents(Number(detail.credit)))}</small>}<small><bdi>{localDay(date)}</bdi> · {label(b)}</small>{reason && <small className="account-private">{reason}</small>}</div>
      <strong className={value<0?'text-red-800':'text-teal-800'}>{money(value)}</strong>
    </div>)}
    {selected && <dialog ref={dialog} onCancel={e=>{if(busy)e.preventDefault();else select(null);}}>
      <form onSubmit={submit}>
        <h2>{receive}</h2>
        <p>{customer.name} · {label(selected)}</p>
        <p>{t.balanceRemaining} <strong>{money(due(selected))}</strong></p>
        <label>{t.paidAmount} ({currency})<input autoFocus required type="number" inputMode="decimal" min="0.01" step="0.01" max={due(selected)/100}
          readOnly={!!request} value={amount} onChange={e=>setAmount(e.target.value)}/></label>
        {!request && <button type="button" onClick={()=>setAmount(String(due(selected)/100))}>{l('Full balance','تمام باقی‌مانده','ټولې پاتې پیسې')}</button>}
        {valid && <p>{l('Balance after payment','باقی‌مانده بعد از پرداخت','له ورکړې وروسته پاتې')} {money(due(selected)-cents(Number(amount)))}</p>}
        {error && <p role="alert">{error}</p>}
        <footer><button type="button" disabled={busy} onClick={()=>select(null)}>{t.cancel}</button>
        <button className="account-primary" disabled={busy||!valid}>{busy?'…':error?l('Retry','تلاش دوباره','بیا هڅه'):l('Confirm payment','تأیید پرداخت','ورکړه تایید کړئ')}</button></footer>
      </form>
    </dialog>}
  </section>;
}
