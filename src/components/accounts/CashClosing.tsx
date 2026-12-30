import React,{useEffect,useRef,useState} from 'react';
import {Wallet,Printer} from 'lucide-react';
import {cashActivity,drawerTotals,type CashActivity} from '../../lib/account';
import {localDay} from '../../lib/refund';
import {fromDatabaseRows,supabase} from '../../lib/supabase';
import {printReceiptElement} from '../../services/printService';
import type {Language,Order,ProductSale,Expense} from '../../types';
import './CashClosing.css';

type Snapshot=CashActivity & {day:string;opening:number;counted:number;adjustment:number;note:string;request_id:string};
async function readClosing(day:string){
  const res=await supabase.from('cash_closings').select('*').eq('day',day).maybeSingle();
  if(res.error)throw res.error;
  return res.data as Snapshot|null;
}
async function fresh(day:string){
  async function rows(table:string,fields:string){
    const data:any[]=[];
    for(;;){
      const response=await supabase.from(table).select(fields).order('id').range(data.length,data.length+499);
      if(response.error)throw response.error;
      data.push(...response.data);
      if(response.data.length<500)return fromDatabaseRows(table,data);
    }
  }
  const [orders,sales,expenses]=await Promise.all([
    rows('orders','id,order_date,created_at,paid_amount,total_amount,delivery_payments,refunds'),
    rows('product_sales','id,sale_date,paid_amount,total_amount,delivery_payments,refunds,item_returns,payment_method'),
    rows('expenses','id,amount,date,created_at,payment_method')
  ]);
  return cashActivity(orders,sales,expenses,day);
}
const changed=(a:CashActivity,b:CashActivity)=>a.tailoring!==b.tailoring||a.retail!==b.retail||a.expenses!==b.expenses||a.refunds!==b.refunds;
type Props={language:Language;shopName:string;currency:string;orders:Order[];sales:ProductSale[];expenses:Expense[]};

export default function CashClosing(props:Props){
  const [day,setDay]=useState(localDay());
  const [open,setOpen]=useState(false);
  const title=props.language==='en'?'Daily cash closing':props.language==='fa'?'بستن صندوق روزانه':'د ورځني صندوق تړل';
  return <details className="drawer-panel" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary><Wallet size={19}/>{title}</summary>
    {open && <div>
      <label className="drawer-date">{props.language==='en'?'Day':props.language==='fa'?'تاریخ':'نېټه'}
        <input type="date" dir="ltr" max={localDay()} value={day} onChange={e=>setDay(e.target.value)}/>
      </label>
      {day && day<=localDay() && <CountForm {...props} day={day} title={title}/>}
    </div>}
  </details>
}

function CountForm({language,shopName,currency,orders,sales,expenses,day,title}:Props & {day:string;title:string}){
  const l=(en:string,fa:string,ps:string)=>language==='en'?en:language==='fa'?fa:ps;
  const [opening,setOpening]=useState(''),[counted,setCounted]=useState(''),[adjust,setAdjust]=useState(''),[note,setNote]=useState('');
  const [saved,setSaved]=useState<Snapshot|null>(null);
  const [activity,setActivity]=useState(()=>cashActivity(orders,sales,expenses,day));
  const [state,setState]=useState<'load'|'ready'|'missing'|'error'|'saving'|'retry'|'changed'|'conflict'>('load');
  const [version,reload]=useState(0);
  const [confirmed,confirm]=useState(false);
  const [printError,setPrintError]=useState(false);
  const pending=useRef<Snapshot|null>(null);
  const paper=useRef<HTMLDivElement>(null);
  const current=useRef(0);
  useEffect(()=>{
    const seq=++current.current;
    setState('load');setSaved(null);confirm(false);pending.current=null;
    setOpening('');setCounted('');setAdjust('');setNote('');setPrintError(false);
    setActivity(cashActivity(orders,sales,expenses,day));
    Promise.all([fresh(day),readClosing(day)]).then(([a,row])=>{
      if(seq!==current.current)return;
      setActivity(a);setSaved(row);setState('ready');
    }).catch(e=>{if(seq===current.current)setState(['42P01','PGRST205'].includes(e.code)?'missing':'error')});
    return ()=>{current.current++};
  },[day,version,orders,sales,expenses]);
  const a=saved??activity;
  const start=saved?.opening??Number(opening),actual=saved?.counted??Number(counted),adjustment=saved?.adjustment??Number(adjust);
  const {expected,difference}=drawerTotals(a,start,actual,adjustment);
  const complete=!!saved||(opening!==''&&counted!=='');
  const money=(v:number)=><bdi dir="ltr">{(v || 0).toLocaleString('en-US',{maximumFractionDigits:2})} {currency}</bdi>;
  const frozen=state==='retry'||state==='saving';
  const warning=state==='missing'?l('Preview only. Run daily_cash_closing.sql to save.','فقط پیش‌نمایش. برای ثبت daily_cash_closing.sql را اجرا کنید.','یوازې مخکتنه. د ثبت لپاره daily_cash_closing.sql وچلوئ.'):
    state==='error'?l('Could not verify the day. Reload before closing.','حساب روز تأیید نشد. دوباره بارگیری کنید.','حساب تایید نه شو. بیا یې پرانیزئ.'):
    state==='retry'?l('Save unconfirmed. Retry to check this closing.','ثبت تأیید نشد. دوباره تلاش کنید.','ثبت تایید نه شو. بیا هڅه وکړئ.'):
    state==='conflict'?l('Already closed. Showing the saved count.','صندوق قبلاً بسته شده است. شمارش ثبت‌شده نمایش داده می‌شود.','صندوق مخکې تړل شوی. ثبت شوی شمېر ښکاري.'):
    state==='changed'||(saved&&changed(saved,activity))?l('Transactions changed. Review the totals.','تراکنش‌ها تغییر کرده‌اند. مجموع را بررسی کنید.','راکړې ورکړې بدلې شوې. ټولیز حساب وګورئ.'):'';
  async function save(e:React.FormEvent){
    e.preventDefault();
    if(saved||!complete||!confirmed||state==='saving'||!['ready','changed','retry'].includes(state))return;
    const seq=current.current;
    setState('saving');
    try{
      if(!pending.current){
        const latest=await fresh(day);
        if(seq!==current.current)return;
        if(changed(latest,activity)){setActivity(latest);confirm(false);setState('changed');return}
        pending.current={...latest,day,opening:start,counted:actual,adjustment,note:note.trim(),request_id:crypto.randomUUID()};
      }
      const payload=pending.current;
      const result=await supabase.from('cash_closings').insert(payload).select('*').single();
      if(result.error&&result.error.code!=='23505')throw result.error;
      const row=result.data??await readClosing(day);
      if(!row)throw Error('Missing close');
      if(seq!==current.current)return;
      setSaved(row);setState(row.request_id===payload.request_id?'ready':'conflict');
    }catch{if(seq===current.current)setState(pending.current?'retry':'error')}
  }
  const openingLabel=l('Opening cash','موجودی اول روز','د ورځې لومړنۍ نغدې');
  const countLabel=l('Cash counted','پول شمارش‌شده','شمېرل شوې نغدې');
  const adjLabel=l('Cash adjustment (+/−)','تعدیل نقدی (+/−)','نغدي سمون (+/−)');
  const rows:[string,number][]=[
    [openingLabel,start],[l('Tailoring cash','نقد خیاطی','د خیاطۍ نغدې'),a.tailoring],
    [l('Retail cash','نقد فروش','د پلور نغدې'),a.retail],
    [l('Cash refunds','بازپرداخت نقدی','بېرته ورکړې نغدې'),-a.refunds],
    [l('Cash expenses','مصارف نقدی','نغدي لګښتونه'),-a.expenses],
    [adjLabel,adjustment],[l('Expected cash','موجودی مورد انتظار','تمه شوې نغدې'),expected],
    [countLabel,actual]
  ];
  if(state==='load')return <p role="status">…</p>;
  return <form onSubmit={save}>
    {!saved && <fieldset disabled={frozen} onChange={()=>{confirm(false);if(state==='changed')setState('ready')}}>
      <label>{openingLabel}<input type="number" step=".01" min="0" required inputMode="decimal" value={opening} onChange={e=>setOpening(e.target.value)}/></label>
      <label>{countLabel}<input type="number" step=".01" min="0" required inputMode="decimal" value={counted} onChange={e=>setCounted(e.target.value)}/></label>
      <label>{adjLabel}<input type="number" step=".01" value={adjust} onChange={e=>setAdjust(e.target.value)}/></label>
      <label>{l('Note','یادداشت','یادښت')}<input maxLength={500} required={!!adjustment} value={note} onChange={e=>setNote(e.target.value)}/></label>
    </fieldset>}
    <div ref={paper} className="shop-statement drawer-paper">
      <div className="statement-heading"><p>{shopName}</p><h2>{title}</h2><bdi>{day}</bdi> · {saved?l('Closed','بسته شد','تړل شوی'):l('Preview','پیش‌نمایش','مخکتنه')}</div>
      {rows.map(([name,value],i)=><div className="drawer-row" key={name}><span>{name}</span><strong>{!saved&&((i===7&&!counted)||((i===0||i===6)&&!opening))?'—':money(value)}</strong></div>)}
      {complete && <div className="drawer-row" data-result={difference===0?'ok':'check'}><strong>{difference===0?l('Balanced','برابر','برابر'):difference<0?l('Short','کمبود','کموالی'):l('Over','اضافی','زیاتوالی')}</strong>{money(Math.abs(difference))}</div>}
      <p>{saved?.note??note}</p>
      <small>{l('Tailoring, later payments, refunds and entries without a method count as cash. Use a signed adjustment and note for exceptions.','خیاطی، پرداخت‌های بعدی، بازپرداخت و موارد بدون روش، نقدی محاسبه می‌شوند. استثنا را با تعدیل مثبت یا منفی و یادداشت ثبت کنید.','خیاطي، وروستۍ ورکړې، بېرته ورکړې او بې طریقې توکي نغدي ګڼل کېږي. د استثنا لپاره مثبت یا منفي سمون او یادښت ولیکئ.')}</small>
    </div>
    {warning&&<p role="alert">{warning}</p>}
    {printError&&<p role="alert">{l('Printing failed','چاپ نشد','چاپ ونه شو')}</p>}
    {!saved&&state!=='missing'&&state!=='error'&&<label className="drawer-check"><input type="checkbox" checked={confirmed} disabled={!complete||frozen} onChange={e=>confirm(e.target.checked)}/>{l('I checked the cash. This count will be final.','پول را بررسی کردم. شمارش نهایی است.','نغدې مې وکتلې. دا وروستی شمېر دی.')}</label>}
    <footer>
      {['missing','error'].includes(state)?<button type="button" onClick={()=>reload(v=>v+1)}>{l('Reload','بارگیری مجدد','بیا پرانیزئ')}</button>:!saved&&<button type="submit" disabled={!confirmed||state==='saving'||(!!adjustment&&!note.trim())}>{state==='retry'?l('Retry','تلاش دوباره','بیا هڅه'):l('Close day','بستن روز','ورځ وتړئ')}</button>}
      <button type="button" disabled={!complete||frozen} onClick={()=>{if(paper.current)void printReceiptElement(paper.current,{title,pageFormat:'a4',dir:language==='en'?'ltr':'rtl',onError:()=>setPrintError(true)})}}><Printer size={16}/>{l('Print','چاپ','چاپ')}</button>
    </footer>
  </form>
}
