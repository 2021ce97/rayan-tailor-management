import {DailyBackup,acknowledge} from './DailyBackup';
import React,{useState} from 'react';
import {Download,ShieldCheck,LockKeyhole} from 'lucide-react';
import type {Language} from '../../types';
import {supabase} from '../../lib/supabase';
import {backupTables,capture,seal,unseal,restoreCheck,type Backup} from '../../lib/backup';
import './BackupPanel.css';

function download(blob:Blob,name:string){
  const href=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=href;
  a.download=name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
}

export default function BackupPanel({language}:{language:Language}){
  const l=(en:string,fa:string,ps:string)=>language==='en'?en:language==='fa'?fa:ps;
  const [recover,setRecover]=useState(false);
  const [file,setFile]=useState<File|null>(null);
  const [password,setPassword]=useState('');
  const [repeat,setRepeat]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [result,setResult]=useState<{stamp:string;counts:number[];blob:Blob}|null>(null);
  const [consent,setConsent]=useState(false);
  function reset(){
    setMessage('');setError('');setPassword('');setRepeat('');setResult(null);setConsent(false);
  }
  const enabled=recover?!!file&&!!password:password.trim().length>=12&&password===repeat;
  async function run(e:React.FormEvent){
    e.preventDefault();
    if(busy||!enabled)return;
    setBusy(true);setError('');setResult(null);setConsent(false);
    let stage='read';
    try{
      if(!crypto.subtle)throw Error('secure');
      let data:Backup,blob:Blob;
      if(recover&&file){
        stage='open';
        setMessage(l('Opening backup…','باز کردن نسخه…','د بیک اپ پرانیستل…'));
        data=await unseal(file,password);
        stage='verify';
        setMessage(l('Checking records in an isolated database…','بررسی اطلاعات در دیتابیس جداگانه…','په جلا ډیټابېس کې د معلوماتو کتنه…'));
        blob=new Blob([await restoreCheck(data)],{type:'application/sql'});
      }else{
        setMessage(l('Reading shop data…','خواندن اطلاعات…','د معلوماتو لوستل…'));
        data=await capture(supabase,n=>setMessage(l('Checking tables','بررسی جدول‌ها','د جدولونو کتنه')+' '+n+' / '+backupTables.length*2));
        blob=await seal(data,password);
        await unseal(blob,password);
      }
      setResult({stamp:data.exportedAt,counts:backupTables.map(t=>data.tables[t].length),blob});
      setMessage(recover?l('Restore verified. The live shop was unchanged.','بازیابی تأیید شد. اطلاعات دکان تغییر نکرد.','بیا رغونه تایید شوه. د دوکان معلومات بدل نه شول.'):
        l('Encrypted file ready. Download it now.','نسخه رمزگذاری شد. اکنون دانلود کنید.','کوډ شوی فایل چمتو دی. اوس یې ډاونلوډ کړئ.'));
      setPassword('');setRepeat('');
    }catch(err){
      setMessage('');
      const reason=(err as Error).message;
      setError(reason==='secure'?l('Use HTTPS or localhost.','از HTTPS یا localhost استفاده کنید.','HTTPS یا localhost وکاروئ.'):
        stage==='open'?l('Check your password and .rayan file. Older JSON exports are not supported.','رمز و فایل .rayan را بررسی کنید. فایل JSON قدیمی پشتیبانی نمی‌شود.','پټنوم او .rayan فایل وګورئ. زوړ JSON نه منل کېږي.'):
        stage==='verify'?l('Verification failed. Keep the original file and retry on a desktop.','بررسی ناموفق بود. فایل اصلی را نگه دارید و در کمپیوتر تلاش کنید.','کتنه ناکامه شوه. اصلي فایل وساتئ او په کمپیوټر بیا هڅه وکړئ.'):
        reason==='changed'?l('Records changed during export. Retry when the shop is quiet.','اطلاعات تغییر کرد. در زمان خلوت دوباره تلاش کنید.','معلومات بدل شول. په ارام وخت کې بیا هڅه وکړئ.'):
        l('Backup incomplete. Check your connection and staff access, then retry.','نسخه کامل نشد. اتصال و دسترسی را بررسی کنید.','بیک اپ بشپړ نه شو. اړیکه او لاسرسی وګورئ.'));
    }finally{setBusy(false)}
  }
  return <section className="settings-section backup-panel" dir={language==='en'?'ltr':'rtl'}>
    <DailyBackup language={language}/>
    <div className="backup-modes">
      {[l('Create backup','پشتیبان‌گیری','بیک اپ جوړ کړئ'),l('Recover & verify','بازیابی و بررسی','بیا رغونه او کتنه')].map((label,i)=>
        <button type="button" key={i} disabled={busy} aria-pressed={recover===!!i} onClick={()=>{if(recover!==!!i){reset();setFile(null);setRecover(!!i)}}}>
          {i?<ShieldCheck size={17}/>:<LockKeyhole size={17}/>}{label}</button>)}
    </div>
    <p>{recover?l('Check the file in a temporary PostgreSQL database on this device. Your shop stays unchanged.','فایل در دیتابیس موقت همین دستگاه بررسی می‌شود. اطلاعات دکان تغییر نمی‌کند.','فایل په همدې وسیله په جلا لنډمهالي ډیټابېس کې کتل کېږي. دوکان نه بدلېږي.'):
      l('Back up after closing. Keep a copy off this device and store the password separately. A lost password cannot be recovered.','پس از بستن صندوق، یک نسخه خارج از دستگاه نگه دارید. رمز را جداگانه حفظ کنید. رمز گم‌شده قابل بازیابی نیست.','د صندوق تر تړلو وروسته یوه کاپي له وسیلې جلا وساتئ. پټنوم جلا وساتئ، ورک شوی پټنوم نه رغېږي.')}</p>
    {!result && <form onSubmit={run}>
      <fieldset disabled={busy}>
        {recover && <label>{l('Backup file','فایل پشتیبان','د بیک اپ فایل')}<input type="file" accept=".rayan" required onChange={e=>{setFile(e.target.files?.[0]??null);setError('')}}/></label>}
        <label>{l('Backup password','رمز نسخه پشتیبان','د بیک اپ پټنوم')}{!recover&&' (12+)'}
          <input required type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
        {!recover&&<label>{l('Repeat password','تکرار رمز','پټنوم بیا ولیکئ')}<input required type="password" autoComplete="new-password" value={repeat} onChange={e=>setRepeat(e.target.value)}/></label>}
      </fieldset>
      {!recover&&repeat&&password!==repeat&&<small>{l('Passwords differ','رمزها یکسان نیستند','پټنومونه یو شان نه دي')}</small>}
      <button className="backup-primary" disabled={busy||!enabled}>{recover?l('Test recovery','آزمایش بازیابی','بیا رغونه وازمویئ'):l('Prepare encrypted file','آماده‌سازی فایل رمزگذاری‌شده','کوډ شوی فایل چمتو کړئ')}</button>
    </form>}
    {error&&<p role="alert">{error}</p>}
    {message&&<p role="status">{message}</p>}
    {result&&<>
      <details><summary><bdi>{result.stamp.slice(0,16).replace('T',' ')} UTC</bdi> · {result.counts.reduce((n,x)=>n+x,0)} {l('records','رکورد','ریکارډونه')}</summary>
        {backupTables.map((t,i)=><div key={t} dir="ltr">{t} · {result.counts[i]}</div>)}</details>
      {recover&&<label className="backup-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>
        {l('I need an unencrypted SQL copy for a separate, empty PostgreSQL database. I will protect this file.','برای دیتابیس خالی و جداگانه به فایل SQL بدون رمز نیاز دارم و آن را محفوظ نگه می‌دارم.','د جلا تش ډیټابېس لپاره بې پټنومه SQL فایل ته اړتیا لرم او خوندي به یې ساتم.')}</label>}
      <button className="backup-primary" disabled={recover&&!consent} onClick={()=>{download(result.blob,'Rayan-'+result.stamp.replace(/[:.]/g,'-')+(recover?'.sql':'.rayan'));if(!recover)acknowledge()}}>
        <Download size={17}/>{recover?l('Download recovery SQL','دانلود SQL بازیابی','د بیا رغونې SQL ډاونلوډ'):l('Download encrypted backup','دانلود نسخه رمزگذاری‌شده','کوډ شوی بیک اپ ډاونلوډ کړئ')}</button>
      <button onClick={()=>{reset();setFile(null)}}>{l('Clear and finish','پاک کردن و پایان','پاکول او پای')}</button>
    </>}
    <small>{l('Includes shop tables and embedded images. Excludes staff logins, separate Storage files and device-only drafts.','شامل جدول‌ها و تصاویر داخلی است. حساب ورود کارمندان، فایل‌های جدا و بل‌های ناتمام دستگاه شامل نیست.','د دوکان جدولونه او دننه انځورونه پکې دي. د کارکوونکو ننوتل، جلا فایلونه او د وسیلې نیمګړي بلونه پکې نشته.')}</small>
  </section>;
}
