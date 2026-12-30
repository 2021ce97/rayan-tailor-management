import { useState } from 'react';
import { ChevronRight, Store } from 'lucide-react';
import type { Language } from '../../types';
import { translations } from '../../translations/i18n';

export type MainNavTab = 'home' | 'overview' | 'delivery' | 'dashboard' | 'new_order' | 'customers' | 'fabrics' | 'products' | 'sales_history' | 'expenses' | 'reports' | 'settings';
export type SettingsSubTab = 'design' | 'measurements' | 'garments' | 'shop' | 'receipt' | 'backup';

export function ShopHome({language, name, onSelect}: {language: Language; name: string; onSelect: (tab: MainNavTab) => void}) {
  const [category, setCategory] = useState('all');
  const t = translations[language];
  const reports = language === 'en' ? 'Reports' : language === 'fa' ? 'گزارش‌ها' : 'راپورونه';
  const delivery = language === 'en' ? 'Customer delivery' : language === 'fa' ? 'تحویل به مشتری' : 'پېرودونکي ته سپارل';
  const tiles = [
    ['overview',language === 'en' ? 'Overview' : language === 'fa' ? 'خلاصه' : 'لنډیز','0% 0%'],
    ['dashboard', t.dashboard, '25% 0%'],
    ['delivery', delivery, '50% 0%'], ['customers', t.customers, '75% 0%'], ['fabrics', t.fabricInventory, '100% 0%'],
    ['products', t.products, '0% 100%'], ['sales_history', t.salesHistory, '25% 100%'],
    ['expenses', t.expenses, '50% 100%'], ['reports', reports, '75% 100%'],
    ['settings', t.designAndSettings, '100% 100%'],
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

    </header>
    <nav aria-label={t.menu}>
      <div className="menu-filters">
        {groups.map(group => (
          <button type="button" key={group.id} data-section={group.id} aria-pressed={active === group}
            onClick={() => setCategory(group.id)}>
            {group.name}
          </button>
        ))}
      </div>
      <div className={category === 'all' ? 'menu-groups' : undefined}>
        {(category === 'all' ? groups.slice(1) : [active]).map(group => (
          <section key={group.id} data-section={group.id} aria-label={group.name}>
            {category === 'all' && <h2>{group.name}</h2>}
            <div className="atelier-tiles">
              {tiles.filter(([tab]) => group.tabs.includes(tab)).map(([tab,label,position]) => (
                <button type="button" key={tab} onClick={() => onSelect(tab)}>
                  <span className="atelier-icon">
                    {tab === 'dashboard' ? <img alt="" src="/order-scissors.png" className="w-4/5" /> :
                <span className="menu-illustration" aria-hidden="true" style={{backgroundPosition:position}}/>}
                  </span>
                  <strong>{label}</strong>
                  <ChevronRight size={16} className="atelier-arrow" aria-hidden="true"/>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </nav>
  </section>;
}