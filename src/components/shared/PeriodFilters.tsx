import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import type { Language } from '../../types';
import { translations } from '../../translations/i18n';
import CompactFilters from './CompactFilters';

const day = (date:Date) => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');

export function usePeriod(allDates = false, onChange?:()=>void) {
  const now = new Date();
  const today = day(now);
  const month = today.slice(0,8)+'01';
  const initial = allDates ? {from:'',to:''} : {from:month,to:today};
  const [range,setRange] = useState(initial);
  const {from,to} = range;
  const all = allDates && !from && !to;
  const valid = all || Boolean(from && to && from<=to);
  const includes = (value?:string) => {
    if (all) return true;
    if (!valid || !value) return false;
    const date = value.includes('T') ? day(new Date(value)) : value.slice(0,10);
    return date >= from && date <= to;
  };
  const change = (from:string,to:string) => {setRange({from,to});onChange?.()};
  return {from,to,today,month,all,valid,includes,change,initial,
    week:day(new Date(now.getFullYear(),now.getMonth(),now.getDate()-6))};
}

export function PeriodFilters({language,period}:{language:Language;period:ReturnType<typeof usePeriod>}) {
  const t = translations[language];
  const local = (en:string,fa:string,ps:string)=>language==='fa'?fa:language==='ps'?ps:en;
  const {from,to,today,month,week,change,initial,all,valid} = period;
  const error = local('Select both dates, with From no later than To.','هر دو تاریخ را به ترتیب انتخاب کنید.','د پیل او پای نېټې په ترتیب وټاکئ.');
  return <section className="orders-tools compact-tools period-tools no-print" aria-label={t.date}>
    <CompactFilters language={language} count={Number(from!==initial.from || to!==initial.to)}
      reset={()=>change(initial.from,initial.to)}
      summary={<><CalendarDays size={16}/>{all ? local('All dates','همه تاریخ‌ها','ټولې نېټې') : valid ? <bdi dir="ltr">{from} – {to}</bdi> : t.date}</>}>
      <div className="period-presets">
        {[[today,local('Today','امروز','نن')],[week,local('Last 7 days','۷ روز اخیر','تېرې ۷ ورځې')],[month,local('This month','این ماه','دا میاشت')]].map(([start,label])=>
          <button type="button" key={label} aria-pressed={from===start && to===today} onClick={()=>change(start,today)}>{label}</button>)}
      </div>
      <label>{local('From','از تاریخ','له نېټې')}<input type="date" dir="ltr" value={from} onChange={e=>change(e.target.value,to)}/></label>
      <label>{local('To','تا تاریخ','تر نېټې')}<input type="date" dir="ltr" value={to} onChange={e=>change(from,e.target.value)}/></label>
    </CompactFilters>
    {!valid && <p role="alert">{error}</p>}
  </section>;
}
