import { useId, useState, type ReactNode } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { translations } from '../../translations/i18n';
import type { Language } from '../../types';

type Props = {
  language: Language;
  summary?: ReactNode;
  search?: string;
  placeholder?: string;
  onSearch?: (text:string) => void;
  count: number;
  reset: () => void;
  disabled?: boolean;
  children: ReactNode;
};

export default function CompactFilters({language,summary,search,placeholder,onSearch,count,reset,disabled,children}: Props) {
  const [open,setOpen] = useState(false);
  const id = useId();
  const t = translations[language];
  return <>
    {onSearch ? <div className="orders-search">
      <Search size={16} aria-hidden="true"/>
      <input type="search" value={search} disabled={disabled} onChange={e=>onSearch(e.target.value)}
        aria-label={placeholder} placeholder={placeholder}/>
    </div> : <button type="button" className="range-summary" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(!open)}>{summary}</button>}
    <button type="button" className="orders-filter-toggle" disabled={disabled} aria-expanded={open}
      aria-controls={id} onClick={()=>setOpen(!open)}>
      <SlidersHorizontal size={16} aria-hidden="true"/>{t.filter}{count>0 && <span>{count}</span>}
    </button>
    <fieldset className="compact-filter-fields" id={id} hidden={!open} disabled={disabled}
      onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}>
      {children}
      <div className="orders-filter-actions">
        <button type="button" onClick={reset}>{language==='en'?'Reset':language==='fa'?'بازنشانی':'بیا تنظیم'}</button>
        <button type="button" onClick={()=>setOpen(false)}>{language==='en'?'Done':language==='fa'?'تمام':'بشپړ'}</button>
      </div>
    </fieldset>
  </>;
}
