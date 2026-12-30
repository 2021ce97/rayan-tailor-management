import React, { useEffect, useRef, useState } from 'react';
import { Undo2, X } from 'lucide-react';
import { storageService } from '../../services/storage';
import { localDay, refundPreview } from '../../lib/refund';
import type { Language } from '../../types';
import { translations } from '../../translations/i18n';

export function RefundDialog({order, language, currency, onClose, onUpdated}: {
  order: import('../../lib/refund').RefundBill; language: Language; currency: string; onClose: ()=>void; onUpdated: ()=>void;
}) {
  const t = translations[language];
  const l = (en:string,fa:string,ps:string)=>language==='en'?en:language==='fa'?fa:ps;
  const dialog = useRef<HTMLDialogElement>(null);
  const [amount,setAmount] = useState('');
  const [reason,setReason] = useState('');
  const [date,setDate] = useState(localDay());
  const [confirmed,setConfirmed] = useState(false);
  const [state,setState] = useState<'edit'|'saving'|'retry'|'conflict'|'saved'>('edit');
  const [id] = useState(()=>crypto.randomUUID());
  const pending = useRef(false);
  const preview = refundPreview(order, Number(amount), date);
  const ready = preview.valid && !!reason.trim() && confirmed;
  const finished = state==='saved'||state==='conflict';
  const money = (n:number)=><bdi>{n.toLocaleString(undefined,{maximumFractionDigits:2})} {currency}</bdi>;

  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);

  async function submit(event:React.FormEvent){
    event.preventDefault();
    if(!ready || pending.current || finished) return;
    pending.current=true;
    setState('saving');
    try {
      const saved=await storageService.refundPayment(order,{id,amount:Number(amount),date,reason});
      setState(saved?'saved':'conflict');
      onUpdated();
    } catch {
      setState('retry');
    } finally { pending.current=false; }
  }

  return <dialog ref={dialog} className="refund-dialog" aria-labelledby="refund-heading"
    dir={language==='en'?'ltr':'rtl'} onCancel={e=>{e.preventDefault();if(state!=='saving')onClose()}}>
    <form onSubmit={submit}>
      <div className="refund-title">
        <Undo2 aria-hidden="true"/>
        <div><h2 id="refund-heading">{l('Record refund','ثبت بازپرداخت','د پیسو بېرته ورکړه')}</h2>
          <p><bdi>#{order.orderNumber}</bdi> · {order.customerName}</p></div>
        <button type="button" disabled={state==='saving'} aria-label={t.close} onClick={onClose}><X size={20}/></button>
      </div>
      <div className="refund-body">
        <div className="refund-summary">
          <span>{t.totalAmount}<strong>{money(order.totalAmount)}</strong></span>
          <span>{l('Paid before refund','پرداخت قبلی','مخکینۍ ورکړه')}<strong>{money(order.paidAmount)}</strong></span>
        </div>
        {!finished && <fieldset disabled={state!=='edit'} onChange={()=>setConfirmed(false)}>
          <label>{l('Refund amount','مبلغ بازپرداخت','د بېرته ورکړې اندازه')}
            <input autoFocus name="amount" type="number" step="0.01" min="0.01" max={preview.available}
              required inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)}/>
          </label>
          <label>{l('Refund date','تاریخ بازپرداخت','د بېرته ورکړې نېټه')}
            <input type="date" name="date" dir="ltr" required min={preview.start} max={localDay()} value={date} onChange={e=>setDate(e.target.value)}/>
          </label>
          {!preview.validDate ? <p role="alert">{l('Choose a date from the order date through today.','از تاریخ سفارش تا امروز را انتخاب کنید.','د فرمایش له نېټې تر نن پورې نېټه وټاکئ.')}</p>
            : amount && !preview.valid && <p role="alert">{l('Enter a positive amount up to','مبلغ مثبت وارد کنید، حداکثر','مثبته اندازه ولیکئ، تر دې پورې')} {money(preview.available)}</p>}
          <label className="refund-wide">{l('Reason','دلیل بازپرداخت','لامل')}
            <input name="reason" required maxLength={250} value={reason} onChange={e=>setReason(e.target.value)}/>
          </label>
        </fieldset>}
        {state!=='conflict' && <div className="refund-summary refund-result" aria-live="polite">
          <span>{l('Net paid','پرداخت خالص','خالصه ورکړه')}<strong>{money(preview.paidAmount)}</strong></span>
          <span>{t.balanceRemaining}<strong>{money(preview.balanceAmount)}</strong></span>
        </div>}
        {state==='edit' && <label className="refund-check"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
          <span>{l('I returned this amount to the customer. The bill total stays the same.','این مبلغ را به مشتری پس دادم. مبلغ کل بل تغییر نمی‌کند.','دا پیسې مې پېرودونکي ته بېرته ورکړې. د بل ټول مبلغ نه بدلېږي.')}</span>
        </label>}
        {state==='conflict' && <p role="alert">{l('The bill changed or the refund was already recorded. Check the bill. Do not pay again.','بل تغییر کرده یا بازپرداخت ثبت شده است. بل را بررسی کنید و دوباره پول ندهید.','بل بدل شوی یا بېرته ورکړه ثبت شوې. بل وګورئ او بیا پیسې مه ورکوئ.')}</p>}
        {state==='retry' && <p role="alert">{l('Save unconfirmed. Retry saving without returning money again.','ثبت تأیید نشد. دوباره ذخیره کنید، پول را دوباره ندهید.','ثبت تایید نه شو. بیا یې ثبت کړئ، بیا پیسې مه ورکوئ.')}</p>}
        {state==='saved' && <strong role="status">{l('Refund recorded','بازپرداخت ثبت شد','بېرته ورکړه ثبت شوه')} · {money(Number(amount))}</strong>}
        <footer>
          <button type="button" disabled={state==='saving'} onClick={onClose}>{finished?t.close:t.cancel}</button>
          {!finished && <button type="submit" disabled={!ready||state==='saving'}>
            {state==='saving'?t.loading:state==='retry'?l('Retry save','ذخیره مجدد','بیا ثبت'):l('Record refund','ثبت بازپرداخت','بېرته ورکړه ثبت کړئ')}
          </button>}
        </footer>
      </div>
    </form>
  </dialog>;
}
