import React,{useEffect,useRef,useState} from 'react';
import {RotateCcw,X} from 'lucide-react';
import type {ProductSale,Language} from '../../types';
import {storageService} from '../../services/storage';
import {billNumber,cents} from '../../lib/account';
import {localDay} from '../../lib/refund';
import {translations} from '../../translations/i18n';

type Props={sale:ProductSale;language:Language;currency:string};
const words=(language:Language)=>(en:string,fa:string,ps:string)=>language==='en'?en:language==='fa'?fa:ps;

export function ReturnHistory({sale,language,currency}:Props){
  const l=words(language);
  if(!sale.itemReturns?.length)return null;
  return <section className="my-2 border-y border-black py-2 text-xs text-black">
    <strong>{l('Return receipt','رسید مرجوعی','د بېرته سپارلو رسید')}</strong>
    <p>{l('Original sale','فروش اصلی','اصلي پلور')} · {sale.quantity+sale.itemReturns.reduce((n,r)=>n+r.quantity,0)} × {sale.sellingPrice} = {sale.itemReturns[0].totalBefore} {currency}</p>
    {sale.itemReturns.map(r=><div key={r.id} className="break-inside-avoid border-t py-1">
      <bdi>{localDay(r.returnedAt)} · RT-{r.id.slice(-8)}</bdi>
      <p>{r.quantity} × {sale.productName} · {r.value} {currency}</p>
      <p>{l('Balance reduced','کاهش باقی‌مانده','کم شوی پور')} <bdi>{(cents(r.value)-cents(r.cash))/100} {currency}</bdi></p>
      <strong>{l('Cash refunded','پول برگشتی','بېرته ورکړې پیسې')} <bdi>{r.cash} {currency}</bdi></strong>
    </div>)}
  </section>;
}

export function ReturnDialog({sale,language,currency,onClose,onUpdated,onReceipt}:Props & {
  onClose:()=>void;onUpdated:()=>void;onReceipt:(s:ProductSale)=>void
}){
  const l=words(language),t=translations[language];
  const dialog=useRef<HTMLDialogElement>(null),lock=useRef(false);
  const [id]=useState(()=>crypto.randomUUID());
  const [quantity,setQuantity]=useState('');
  const [reason,setReason]=useState('');
  const [restock,setRestock]=useState(Boolean(sale.productId));
  const [state,setState]=useState<'edit'|'saving'|'retry'|'conflict'|'saved'|'invalid'>('edit');
  const [updated,setUpdated]=useState<ProductSale|null>(null);
  useEffect(()=>{const el=dialog.current!;el.showModal();return ()=>el.close()},[]);
  const n=Number(quantity);
  const valid=Number.isInteger(n)&&n>0&&n<=sale.quantity;
  const credit=valid?n*cents(sale.sellingPrice):0;
  const cash=Math.max(0,credit-cents(sale.balanceAmount));
  const money=(x:number)=><bdi>{x/100} {currency}</bdi>;
  const busy=state==='saving';
  async function submit(e:React.FormEvent){
    e.preventDefault();
    if(lock.current||!valid||!reason.trim()||updated)return;
    lock.current=true;setState('saving');
    try{
      const result=await storageService.returnRetailItem(sale,{id,quantity:n,reason,restock});
      setUpdated(result.sale);
      setState(result.conflict?'conflict':'saved');
      onUpdated();
    }catch(error){
      const code=(error as {code?:string}).code;
      setState(code==='PST02'||code==='PST03'?'invalid':'retry');
    }finally{lock.current=false}
  }
  return <dialog className="refund-dialog" ref={dialog} dir={language==='en'?'ltr':'rtl'} aria-labelledby="return-title"
    onCancel={e=>{e.preventDefault();if(!busy)onClose()}}>
    <form onSubmit={submit}>
      <div className="refund-title"><RotateCcw/><div><h2 id="return-title">{l('Return item','مرجوعی کالا','توکی بېرته واخلئ')}</h2>
      <p>{sale.productName} · <bdi>{billNumber(sale)}</bdi></p></div>
      <button type="button" disabled={busy} onClick={onClose} aria-label={t.close}><X/></button></div>
      <div className="refund-body">
      {!updated && <fieldset disabled={busy||state==='retry'}>
        <label>{l('Quantity','تعداد','شمېر')} (1–{sale.quantity})<input autoFocus type="number" inputMode="numeric" min="1" max={sale.quantity} required value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
        <label>{l('Reason','دلیل','لامل')}<input type="text" required maxLength={250} value={reason} onChange={e=>setReason(e.target.value)}/></label>
      </fieldset>}
      {!updated && <label className="refund-check"><input type="checkbox" checked={restock} disabled={!sale.productId||busy||state==='retry'} onChange={e=>setRestock(e.target.checked)}/>
        {l('Restock sellable items only','فقط کالای سالم به موجودی برگردد','یوازې سالم توکي بېرته زېرمې ته واچوئ')}</label>}
      {state!=='conflict' && <div className="refund-summary">
        <span>{l('Return value','ارزش مرجوعی','د توکي ارزښت')}<strong>{money(credit)}</strong></span>
        <span>{l('Cash refund','پول برگشتی','بېرته ورکړې پیسې')}<strong>{money(cash)}</strong></span>
        <span>{t.balanceRemaining}<strong>{money(Math.max(0,cents(sale.balanceAmount)-credit))}</strong></span>
        <span>{l('Added to stock','افزایش موجودی','زېرمې ته زیاتېږي')}<strong>+{valid&&restock?n:0}</strong></span>
      </div>}
      {state==='conflict' && <p role="alert">{l('Sale changed. Your return was not added. Check the receipt before refunding cash.','فروش تغییر کرده و مرجوعی شما ثبت نشد. پیش از بازپرداخت رسید را ببینید.','پلور بدل شوی او بېرته سپارل ثبت نه شول. له ورکړې مخکې رسید وګورئ.')}</p>}
      {state==='invalid' && <p role="alert">{l('Check the product and sale amounts. Nothing saved.','کالا و مبلغ فروش را بررسی کنید. ثبت نشد.','توکی او بیه وګورئ. ثبت نه شو.')}</p>}
      {state==='retry' && <p role="alert">{l('Save unconfirmed. Retry here before paying any cash.','ثبت تأیید نشد. پیش از پرداخت دوباره ثبت کنید.','ثبت تایید نه شو. له ورکړې مخکې بیا هڅه وکړئ.')}</p>}
      {state==='saved' && <p role="status">{l('Return recorded. Refund cash only once.','مرجوعی ثبت شد. پول را فقط یک بار بدهید.','بېرته سپارل ثبت شول. پیسې یوازې یو ځل ورکړئ.')}</p>}
      <footer><button type="button" disabled={busy} onClick={onClose}>{updated?t.close:t.cancel}</button>
      {updated?<button type="button" onClick={()=>onReceipt(updated)}>{l('View receipt','نمایش رسید','رسید وګورئ')}</button>:
        <button type="submit" disabled={!valid||!reason.trim()||busy}>{busy?t.loading:state==='retry'?l('Retry','تلاش دوباره','بیا هڅه'):l('Confirm return','تأیید مرجوعی','بېرته سپارل تایید کړئ')}</button>}</footer>
      </div>
    </form>
  </dialog>
}
