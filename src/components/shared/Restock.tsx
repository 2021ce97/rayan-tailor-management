import React,{useEffect,useRef,useState} from 'react';
import type {Product,Fabric,Language} from '../../types';
import {storageService} from '../../services/storage';
import {translations} from '../../translations/i18n';

export default function Restock({item,language,onClose,onSaved}:{item:Product|Fabric;language:Language;onClose:()=>void;onSaved:()=>void}){
 const l=(en:string,fa:string,ps:string)=>language==='fa'?fa:language==='ps'?ps:en;
 const t=translations[language];
 const cloth='stockMeters' in item;
 const unit=cloth?t.meters:t.units;
 const dialog=useRef<HTMLDialogElement>(null);
 const [id]=useState(()=>crypto.randomUUID());
 const [qty,setQty]=useState('');
 const [price,setPrice]=useState(String((cloth?item.pricePerMeter:item.purchasePrice)||''));
 const [note,setNote]=useState('');
 const [busy,setBusy]=useState(false);
 const [failed,setFailed]=useState(false);
 useEffect(()=>{dialog.current?.showModal()},[]);
 const title=l('Restock','افزایش موجودی','موجودي زیاته کړئ');
 async function submit(e:React.FormEvent){
   e.preventDefault();
   if(busy)return;
   setBusy(true);
   try{
     await storageService.restock(cloth?'fabric':'product',item.id,id,Number(qty),Number(price),note.trim());
     onSaved();onClose();
   }catch{setFailed(true)}finally{setBusy(false)}
 }
 return <dialog ref={dialog} className="stock-dialog" onCancel={e=>{e.preventDefault();if(!busy)onClose()}} aria-label={title}>
 <form onSubmit={submit}>
   <header><strong>{title} · {item.name}</strong>
    <p>{(cloth?[item.code,item.color,item.type]:[item.brand,item.category,item.sku]).filter(Boolean).join(' · ')}</p>
    <p>{t.inStock} · {cloth?item.stockMeters:item.stockQuantity} {unit}</p>
   </header>
   <fieldset disabled={busy||failed}>
    <label>{l('Add','افزودن','زیاتول')} ({unit})<input required autoFocus type="number" min={cloth?0.01:1} step={cloth?0.01:1} value={qty} onChange={e=>setQty(e.target.value)}/></label>
    <label>{l('New unit cost','قیمت خرید واحد','د واحد پېر بیه')} / {unit}<input required type="number" min="0" step=".01" value={price} onChange={e=>setPrice(e.target.value)}/></label>
    <label>{t.description} · {t.optional}<input maxLength={250} value={note} onChange={e=>setNote(e.target.value)}/></label>
   </fieldset>
   <output>{t.inStock} → {Number(((cloth?item.stockMeters:item.stockQuantity)+Number(qty)).toFixed(2))} {unit}</output>
   {failed&&<p role="alert">{l('Unconfirmed. Retry this restock or reload to check stock.','ثبت تأیید نشد. دوباره تلاش کنید یا موجودی را بررسی کنید.','ثبت تایید نه شو. بیا هڅه وکړئ یا موجودي وګورئ.')}</p>}
   <footer><button type="button" disabled={busy} onClick={onClose}>{t.cancel}</button><button disabled={busy}>{busy?'…':failed?l('Retry','تلاش دوباره','بیا هڅه'):title}</button></footer>
 </form></dialog>;
}
