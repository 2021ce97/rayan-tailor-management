import { ArrowUpRight, ChartColumn, ClipboardList, LayoutDashboard, PackageCheck, Package, ScanSearch, Layers, Plus, Scissors, Settings2, ShoppingBag, Store, Users, Wallet, Receipt } from 'lucide-react';
import type { Language } from '../types';
import { translations } from '../translations/i18n';

export type MainNavTab = 'home' | 'tracking' | 'overview' | 'delivery' | 'dashboard' | 'new_order' | 'customers' | 'fabrics' | 'products' | 'sales_history' | 'expenses' | 'reports' | 'settings';
export type SettingsSubTab = 'design' | 'measurements' | 'garments' | 'shop' | 'receipt' | 'backup';

export function ShopHome({language, name, onSelect}: {language: Language; name: string; onSelect: (tab: MainNavTab) => void}) {
  const t = translations[language];
  const reports = language === 'en' ? 'Reports' : language === 'fa' ? 'گزارش‌ها' : 'راپورونه';
  const delivery = language === 'en' ? 'Customer delivery' : language === 'fa' ? 'تحویل به مشتری' : 'پېرودونکي ته سپارل';
  const tiles = [
    ['overview',language === 'en' ? 'Overview' : language === 'fa' ? 'خلاصه' : 'لنډیز',LayoutDashboard,'#164795'],
    ['new_order', t.newOrder, Plus, '#ab3f19'], ['dashboard', t.dashboard, ClipboardList, '#124e77'],
    ['delivery', delivery, PackageCheck, '#126055'], ['customers', t.customers, Users, '#096455'], ['fabrics', t.fabricInventory, Layers, '#604495'],
    ['tracking',language === 'en' ? 'Track order' : language === 'fa' ? 'پیگیری سفارش' : 'فرمایش پلټل',ScanSearch,'#315887'],
    ['products', t.products, Package, '#a83d63'], ['sales_history', t.salesHistory, Receipt, '#15566c'],
    ['expenses', t.expenses, Wallet, '#8b5318'], ['reports', reports, ChartColumn, '#3655a4'],
    ['settings', t.designAndSettings, Settings2, '#425468'],
  ] as const;
  const groups = [
    {name: language === 'en' ? 'Tailoring' : language === 'fa' ? 'خیاطی' : 'خیاطي', tabs: ['overview','new_order','dashboard','delivery','customers','fabrics','tracking']},
    {name: language === 'en' ? 'Retail sales' : language === 'fa' ? 'فروش پرچون' : 'پرچون پلور', tabs: ['products','sales_history']},
    {name: language === 'en' ? 'Management' : language === 'fa' ? 'مدیریت' : 'مدیریت', tabs: ['expenses','reports','settings']},
  ];
  return <section className="atelier-home">
    <header className="atelier-banner">
      <div><p><Store size={18}/>{new Intl.DateTimeFormat(language === 'en' ? 'en' : language === 'fa' ? 'fa-AF-u-nu-latn' : 'ps-AF-u-nu-latn', {dateStyle:'long'}).format(new Date())}</p>
        <h1>{language === 'en' ? 'Tailor workshop' : language === 'fa' ? 'کارگاه خیاطی' : 'د خیاطۍ کارځای'}</h1>
        <span>{name}</span></div>
      <Scissors className="atelier-scissors" aria-hidden="true" strokeWidth={1.15}/>
    </header>
    <nav aria-label={t.menu}>{groups.map(group => <section key={group.name}><h2>{group.name}</h2><div className="atelier-tiles">
      {tiles.filter(([tab]) => group.tabs.includes(tab)).map(([tab,label,Icon,color]) => <button type="button" key={tab} onClick={() => onSelect(tab)}>
        <span className="atelier-icon" style={{backgroundColor:color}}><Icon size={24}/></span>
        <strong>{label}</strong><ArrowUpRight size={16} className="atelier-arrow"/>
      </button>)}
    </div></section>)}</nav>
  </section>;
}