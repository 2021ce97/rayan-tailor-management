import { textIncludes } from '../../lib/search';
import React, { useState, useRef, useEffect } from 'react';
import { Language, ShopSettings } from '../../types';
import { translations } from '../../translations/i18n';
import { 
  ArrowLeft, LayoutGrid, LogOut, Receipt, Scissors, Users,
  Globe, 
  ChevronDown,
  Check,
  Search
} from 'lucide-react';
import { MainNavTab, SettingsSubTab } from './ShopHome';

interface NavbarProps {
  currentTab: MainNavTab;
  onBack: () => void;
  accounts: {id:string;name:string;phone?:string}[];
  onAccount: (id:string)=>void;
  language: Language;
  shopSettings: ShopSettings;
  onTabChange: (tab: MainNavTab, subTab?: SettingsSubTab) => void;
  onLanguageChange: (lang: Language) => void;
  onSignOut?: () => void;
  onSearchOrders: (query: string) => void;
  dbConnected?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  language,
  currentTab, onBack, accounts, onAccount,
  shopSettings,
  onTabChange,
  onLanguageChange,
  onSignOut,
  onSearchOrders,
}) => {
  const t = translations[language];
  const [searchQuery, setSearchQuery] = useState('');
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const langDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target as Node)) {
        setIsLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const shopTitle = language === 'ps' 
    ? shopSettings.shopNamePs 
    : language === 'fa' 
    ? shopSettings.shopNameFa 
    : shopSettings.shopNameEn;

  const currentLanguageLabel = 
    language === 'fa' ? 'دری' : language === 'ps' ? 'پښتو' : 'English';

  return (
    <><header className="shop-header sticky top-0 z-30 bg-surface/95 backdrop-blur-md text-stone-900 border-b border-stone-200 shadow-xs no-print">
      <div className="w-full px-4 sm:px-6">
        <div className="flex items-center justify-between min-h-14 sm:min-h-16 gap-2 sm:gap-3 min-w-0">
          {/* Left / Start: Sidebar Toggle & Brand */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            {currentTab !== 'home' && <button type="button" className="nav-back" aria-label={language==='en'?'Back':language==='fa'?'بازگشت':'شاته'} onClick={onBack}><ArrowLeft size={20}/></button>}
            <button
              onClick={() => onTabChange('home')}
              id="home-menu-btn"
              className="p-2.5 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition cursor-pointer shrink-0"
              title={t.menu}
              aria-label={t.menu}
            >
              <LayoutGrid className="w-5 h-5" />
            </button>

            {/* Shop Brand */}
            <div 
              onClick={() => onTabChange('home')}
              className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group min-w-0"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 overflow-hidden rounded-xl bg-stone-900 shadow-xs transition group-hover:scale-105">
                <img src={shopSettings.logoUrl || '/rayan-logo.jpg'} alt="Rayan Tailor Management" className="h-full w-full object-contain" />
              </div>
              <div className="min-w-0">
                <h1 className="font-extrabold text-xs sm:text-base text-stone-900 tracking-tight leading-tight flex items-center gap-2 min-w-0">
                  <span dir="auto" className="shop-title block">{shopTitle || shopSettings.shopNameEn || 'Rayan Tailor Management'}</span>
                </h1>
                <p className="text-[10px] text-teal-700 font-semibold hidden sm:block">
                  {t.appSubtitle}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Action Navigation Bar */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Search */}
            <div className="global-search relative w-52 lg:w-72">
              <Search className="w-4 h-4 text-stone-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => {
                  const value = e.target.value;
                  setSearchQuery(value);
                  onSearchOrders(value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSearchOrders(searchQuery);
                }}
                placeholder={language === 'fa' ? 'جستجوی سفارش یا مشتری...' : language === 'ps' ? 'فرمایش یا پېرودونکی ولټوئ...' : 'Search order or customer...'}
                aria-label="Search orders by customer name or order ID"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl ps-9 pe-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 outline-none focus:bg-surface focus:border-teal-600 focus:ring-1 focus:ring-teal-500 transition"
              />
              {searchQuery.trim() && <div className="account-matches">{Array.from(new Map<string, NavbarProps["accounts"][number]>(accounts.map(a=>[a.id,a] as const)).values()).filter(a=>textIncludes(a.name,searchQuery)||textIncludes(a.phone,searchQuery)).slice(0,10).map(a=><button type="button" key={a.id} onClick={()=>{setSearchQuery('');onAccount(a.id)}}>{a.name} <bdi>{a.phone}</bdi></button>)}</div>}
            </div>

            <button type="button" onClick={onSignOut} title={t.signOut} aria-label={t.signOut} className="p-2 rounded-lg text-stone-700 hover:bg-rose-50 hover:text-rose-800"><LogOut size={18}/></button>
            {/* Compact Language Selector Dropdown - Showing only the selected language */}
            <div className="relative" ref={langDropdownRef}>
              <button
                type="button"
                onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                id="topbar-lang-selector-btn"
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-2 bg-stone-100 hover:bg-stone-200/80 text-stone-800 rounded-xl text-xs font-bold transition border border-stone-200 cursor-pointer shadow-2xs"
                aria-label="Select Language"
              >
                <Globe className="w-3.5 h-3.5 text-teal-600" />
                <span className="hidden sm:inline">{currentLanguageLabel}</span>
                <ChevronDown className={`w-3 h-3 text-stone-500 transition-transform ${isLangDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isLangDropdownOpen && (
                <div className="absolute end-0 mt-1.5 w-36 bg-surface rounded-xl shadow-lg border border-stone-200 py-1 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <button
                    type="button"
                    onClick={() => {
                      onLanguageChange('fa');
                      setIsLangDropdownOpen(false);
                    }}
                    className={`w-full text-start px-3 py-2 text-xs flex items-center justify-between font-bold transition cursor-pointer ${
                      language === 'fa' ? 'bg-teal-50 text-teal-900' : 'text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <span>دری (Dari)</span>
                    {language === 'fa' && <Check className="w-3.5 h-3.5 text-teal-600" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onLanguageChange('ps');
                      setIsLangDropdownOpen(false);
                    }}
                    className={`w-full text-start px-3 py-2 text-xs flex items-center justify-between font-bold transition cursor-pointer ${
                      language === 'ps' ? 'bg-teal-50 text-teal-900' : 'text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <span>پښتو (Pashto)</span>
                    {language === 'ps' && <Check className="w-3.5 h-3.5 text-teal-600" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onLanguageChange('en');
                      setIsLangDropdownOpen(false);
                    }}
                    className={`w-full text-start px-3 py-2 text-xs flex items-center justify-between font-bold transition cursor-pointer ${
                      language === 'en' ? 'bg-teal-50 text-teal-900' : 'text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <span>English</span>
                    {language === 'en' && <Check className="w-3.5 h-3.5 text-teal-600" />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
    <nav className="phone-nav no-print" aria-label={t.menu}>{([
      ['home',t.menu,LayoutGrid],['dashboard',t.dashboard,Scissors],['sales_history',t.salesHistory,Receipt],['customers',t.customers,Users]
    ] as const).map(([tab,label,Icon])=><button type="button" key={tab} aria-current={currentTab===tab ? "page" : undefined} onClick={()=>{if(currentTab!==tab)onTabChange(tab)}}>{tab === "dashboard" ? <img src="/order-scissors.png" alt="" width={20} height={20}/> : <Icon size={18}/>}<span>{label}</span></button>)}</nav></>
  );
};
