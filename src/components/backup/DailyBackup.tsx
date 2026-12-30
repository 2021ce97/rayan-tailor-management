import React,{useEffect,useState} from 'react';
import {dailyBackup,localDay} from '../../lib/dailyBackup';
import {supabase} from '../../lib/supabase';
import type {Language} from '../../types';

const project=import.meta.env.VITE_SUPABASE_URL;
const reminderKey='backup-reminder-'+project;
let vault:ReturnType<typeof dailyBackup>;
const storage=()=>vault??=dailyBackup(project);
const refresh=()=>window.dispatchEvent(new Event('backup-update'));
export function acknowledge(){
  localStorage.setItem(reminderKey,localDay());
  refresh();
}
let running:Promise<boolean>|undefined;
async function check(force=false){
  if(!running)running=storage().run(supabase,new Date(),force).finally(()=>{running=undefined});
  return running;
}

export function DailyBackup({language,home,onOpen}:{language:Language;home?:boolean;onOpen?:()=>void}){
  const l=(en:string,fa:string,ps:string)=>language==='en'?en:language==='fa'?fa:ps;
  const [state,setState]=useState<{time?:string,days:string[]}>();
  const [failed,setFailed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [due,setDue]=useState(false);
  useEffect(()=>{
    let active=true;
    async function update(){
      try{
        let error=false;
        if(onOpen)try{await check()}catch{error=true}
        const info=await storage().status();
        if(!active)return;
        setState(info);
        setFailed(error);
        setDue(!info.days.includes(localDay())&&localStorage.getItem(reminderKey)!==localDay()
          &&new Date().toTimeString().slice(0,5)>=(info.time||'18:00'));
      }catch{if(active)setFailed(true)}
    }
    update();
    const timer=setInterval(update,60000);
    const events=['online','focus','backup-update','storage'];
    events.forEach(name=>window.addEventListener(name,update));
    return ()=>{active=false;clearInterval(timer);events.forEach(name=>window.removeEventListener(name,update))};
  },[!!onOpen]);
  const warning=l('Backup failed. Check connection and browser space. Retry or download a manual backup.','پشتیبان‌گیری ناکام شد. اینترنت و فضای مرورگر را بررسی کنید یا نسخه دستی بگیرید.','بیک اپ ناکام شو. انټرنېټ او د براوزر ځای وګورئ یا لاسي بیک اپ واخلئ.');
  if(onOpen)return home&&(due||failed)?<aside className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950 flex flex-wrap gap-3 items-center">
    <strong>{failed?warning:l('Daily backup due on this device','وقت پشتیبان‌گیری روزانه در این دستگاه است','پر دې وسیله د ورځني بیک اپ وخت دی')}</strong>
    <button className="underline" onClick={onOpen}>{l('Backups','پشتیبان‌گیری','بیک اپ')}</button>
    <button onClick={acknowledge}>{l('Dismiss today','امروز پنهان کن','نن پټ کړئ')}</button>
  </aside>:null;
  async function act(fn:()=>Promise<unknown>){
    setBusy(true);
    try{await fn();refresh()}catch{setState(await storage().status().catch(()=>undefined));setFailed(true)}finally{setBusy(false)}
  }
  return <section className="grid min-w-0 gap-3 rounded-xl bg-teal-50 p-3">
    <strong>{l('Daily backup','پشتیبان‌گیری روزانه','ورځنی بیک اپ')} · {state?.time||l('Off','خاموش','بند')}</strong>
    <small>{l('Local time, while signed in. Missed days are backed up on reopening. Seven copies stay in this browser only. Download copies before clearing browser data.','به وقت محلی، هنگام ورود. در صورت تأخیر هنگام بازکردن اجرا می‌شود. هفت نسخه فقط در همین مرورگر می‌ماند. پیش از پاک کردن، دانلود کنید.','په ځايي وخت، د ننوتلو پر مهال. که پاتې شي د پروګرام په پرانیستو چلېږي. اووه کاپۍ یوازې په همدې براوزر کې پاتې کېږي. تر پاکولو مخکې یې ډاونلوډ کړئ.')}</small>
    {failed&&<p role="alert">{warning}</p>}
    {state&&!state.time&&<details><summary>{l('Set up daily backups','تنظیم نسخه روزانه','ورځنی بیک اپ تنظیم کړئ')}</summary>
      <form className="mt-3" onSubmit={e=>{
        e.preventDefault();
        const form=e.currentTarget;
        const data=new FormData(form);
        const password=String(data.get('password'));
        const repeat=form.elements.namedItem('repeat') as HTMLInputElement;
        repeat.setCustomValidity(password!==repeat.value||password.trim().length<12?l('Use matching passwords of at least 12 characters','دو رمز یکسان حداقل ۱۲ حرف','دواړه پټنومونه یو شان او لږ تر لږه ۱۲ توري وي'):'');
        if(!form.reportValidity())return;
        form.reset();
        act(async()=>{await storage().enable(password,String(data.get('time')));await check()});
      }} onInput={e=>{(e.currentTarget.elements.namedItem('repeat') as HTMLInputElement).setCustomValidity('')}}>
        <label>{l('Time','زمان','وخت')}<input name="time" type="time" defaultValue="18:00" required/></label>
        <label>{l('Keep this password for recovery (12+)','رمز را برای بازیابی نگه دارید (۱۲+)','پټنوم د بیا رغونې لپاره وساتئ (۱۲+)')}<input name="password" type="password" autoComplete="new-password" required/></label>
        <label>{l('Repeat password','تکرار رمز','پټنوم بیا ولیکئ')}<input name="repeat" type="password" autoComplete="new-password" required/></label>
        <button disabled={busy} className="backup-primary">{l('Enable','فعال‌سازی','فعال کړئ')}</button>
      </form>
    </details>}
    {state?.time&&<>
      {!state.days.includes(localDay())&&<button disabled={busy} onClick={()=>act(()=>check(true))}>{l('Back up now','همین حالا نسخه بگیرید','اوس بیک اپ واخلئ')}</button>}
      <button disabled={busy} onClick={()=>act(()=>storage().disable())}>{l('Stop schedule','توقف برنامه','مهالویش بند کړئ')}</button>
    </>}
    {state?.days.map(day=><button key={day} disabled={busy} onClick={()=>act(async()=>{
      const file=await storage().get(day);
      const a=document.createElement('a');
      a.href=URL.createObjectURL(file);a.download='Rayan-'+day+'.rayan';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    })}>{l('Download','دانلود','ډاونلوډ')} <bdi>{day}</bdi></button>)}
  </section>;
}
