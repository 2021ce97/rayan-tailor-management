import { useState } from 'react';
import { ChevronRight, Scissors, Store } from 'lucide-react';
import type { Language } from '../types';
import { translations } from '../translations/i18n';

export type MainNavTab = 'home' | 'overview' | 'delivery' | 'dashboard' | 'new_order' | 'customers' | 'fabrics' | 'products' | 'sales_history' | 'expenses' | 'reports' | 'settings';
export type SettingsSubTab = 'design' | 'measurements' | 'garments' | 'shop' | 'receipt' | 'backup';

export function ShopHome({language, name, onSelect}: {language: Language; name: string; onSelect: (tab: MainNavTab) => void}) {
  const [category, setCategory] = useState('all');
  const t = translations[language];
  const reports = language === 'en' ? 'Reports' : language === 'fa' ? 'گزارش‌ها' : 'راپورونه';
  const delivery = language === 'en' ? 'Customer delivery' : language === 'fa' ? 'تحویل به مشتری' : 'پېرودونکي ته سپارل';
  const tiles = [
    ['overview',language === 'en' ? 'Overview' : language === 'fa' ? 'خلاصه' : 'لنډیز','0% 0%','#164795'],
    ['dashboard', t.dashboard, '25% 0%', '#124e77'],
    ['delivery', delivery, '50% 0%', '#126055'], ['customers', t.customers, '75% 0%', '#096455'], ['fabrics', t.fabricInventory, '100% 0%', '#604495'],
    ['products', t.products, '0% 100%', '#a83d63'], ['sales_history', t.salesHistory, '25% 100%', '#15566c'],
    ['expenses', t.expenses, '50% 100%', '#8b5318'], ['reports', reports, '75% 100%', '#3655a4'],
    ['settings', t.designAndSettings, '100% 100%', '#425468'],
  ] as const;
  const groups: {id:string; name:string; tabs:string[]}[] = [
    {id: 'all', name: t.all, tabs: tiles.map(([tab]) => tab)},
    {name: language === 'en' ? 'Tailoring' : language === 'fa' ? 'خیاطی' : 'خیاطي', id:'tailoring', tabs: ['overview','dashboard','delivery','customers','fabrics']},
    {name: language === 'en' ? 'Retail sales' : language === 'fa' ? 'فروش پرچون' : 'پرچون پلور', id:'retail', tabs: ['products','sales_history']},
    {name: language === 'en' ? 'Management' : language === 'fa' ? 'مدیریت' : 'مدیریت', id:'management', tabs: ['expenses','reports','settings']},
  ];
  const active = groups.find(group => group.id === category) ?? groups[0];
  return <section className="atelier-home">
    <header className="atelier-banner">
      <div><p><Store size={18}/>{new Intl.DateTimeFormat(language === 'en' ? 'en' : language === 'fa' ? 'fa-AF-u-nu-latn' : 'ps-AF-u-nu-latn', {dateStyle:'long'}).format(new Date())}</p>
        <h1>{language === 'en' ? 'Tailor workshop' : language === 'fa' ? 'کارگاه خیاطی' : 'د خیاطۍ کارځای'}</h1>
        <span>{name}</span></div>
      <Scissors className="atelier-scissors" aria-hidden="true" strokeWidth={1.15}/>
    </header>
    <nav aria-label={t.menu}>
      <div className="menu-filters">
        {groups.map(group => (
          <button type="button" key={group.name} aria-pressed={active === group}
            onClick={() => setCategory(group.id)}>
            {group.name}
          </button>
        ))}
      </div>
      <div className="atelier-tiles">
        {tiles.filter(([tab]) => active.tabs.includes(tab)).map(([tab,label,position,color]) => (
          <button type="button" key={tab} onClick={() => onSelect(tab)}>
            <span className="atelier-icon" style={{color, backgroundColor:color+'14', borderColor:color+'28'}}>
              <span className="menu-illustration" aria-hidden="true" style={{backgroundPosition:position}}/>
            </span>
            <strong>{label}</strong>
            <ChevronRight size={16} className="atelier-arrow" aria-hidden="true"/>
          </button>
        ))}
      </div>
    </nav>
  </section>;
}