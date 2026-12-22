import { shopFinances } from '../lib/finance';
import { useState } from 'react';
import type { Expense, Language, Order, ProductSale } from '../types';
import { translations } from '../translations/i18n';

export default function Overview({ orders, sales, expenses, language, currency }: {
  orders: Order[]; sales: ProductSale[]; expenses: Expense[]; language: Language; currency: string;
}) {
  const t = translations[language];
  const local = (en:string, fa:string, ps:string) => language === 'en' ? en : language === 'fa' ? fa : ps;
  const [view,setView] = useState('orders');
  const [page,setPage] = useState(0);
  const [search,setSearch] = useState('');
  const money = (value:number) => value.toLocaleString(language === 'en' ? 'en' : language === 'fa' ? 'fa-AF-u-nu-latn' : 'ps-AF-u-nu-latn') + ' ' + currency;
  const f = shopFinances(orders,sales,expenses);
  const pending = orders.filter(o=>o.status==='pending');
  const now = new Date();
  const today = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  const dueToday = orders.filter(order=>order.deliveryDate?.slice(0,10) === today && order.status !== 'delivered').length;
  const metrics = [
    [local('Due today','تحویل امروز','نن سپارل'),dueToday],[t.statusReady,orders.filter(o=>o.status==='ready').length],
    [t.totalOrders,orders.length],[t.statusPending,pending.length],[t.tailorRevenue,money(f.tailorBilled)],[t.tailorCollected,money(f.tailorCollected)],
    [t.retailRevenue,money(f.retailRevenue)],[t.retailCollected,money(f.retailCollected)],
    [t.balanceRemaining,money(f.totalShopBalance)],[t.totalExpenses,money(f.totalShopExpenses)],
    [f.estimatedOrders ? local('Estimated net profit','مفاد خالص تخمینی','اټکلي خالصه ګټه') : t.netProfit,money(f.totalShopNetProfit)],
  ];
  const tabs = [['orders',t.totalOrders],['pending',t.statusPending],['sales',t.salesHistory],['expenses',t.expenses]];
  const rows = (view === 'expenses' ? expenses.map(e=>({id:e.id,date:e.date,name:e.title,reference:e.receiptNumber,amount:e.amount}))
    : view === 'sales' ? sales.map(s=>({id:s.id,date:s.saleDate,name:s.productName,reference:s.customerName,amount:s.totalAmount}))
    : (view === 'pending' ? pending : orders).map(o=>({id:o.id,date:o.orderDate,name:o.customerName,reference:o.orderNumber,amount:o.totalAmount})))
    .filter(row=>[row.name,row.reference,row.date].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const last = Math.max(0,Math.ceil(rows.length/10)-1);
  const current = Math.min(page,last);
  return <section className="shop-overview">
    <h1>{local('Overview','خلاصه','لنډیز')}</h1>
    <dl className="shop-statline">{metrics.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {f.estimatedOrders > 0 && <small>{local('Orders without recorded costs use a 30% cost estimate.','مفاد با تخمین 30٪ هزینهٔ خیاطی محاسبه شده است.','ګټه د خیاطۍ د 30٪ اټکلي لګښت له مخې حساب شوې ده.')}</small>}
    <nav>{tabs.map(([key,label])=><button key={key} aria-pressed={view===key} onClick={()=>{setView(key);setPage(0);setSearch('');}}>{label}</button>)}</nav>
    <input type="search" value={search} aria-label={t.search} placeholder={t.search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/>
    <table className="ui-table tone-blue strong-table"><thead><tr>{[local('Date','تاریخ','نېټه'),local('Record','سند','ریکارډ'),t.totalAmount].map(label=><th key={label}>{label}</th>)}</tr></thead>
    <tbody>{rows.slice(current*10,current*10+10).map(row=><tr key={row.id}><td>{row.date?.slice(0,10)}</td><td><strong>{row.name}</strong> {row.reference}</td><td>{money(row.amount)}</td></tr>)}</tbody></table>
    {!rows.length && <p>{t.noDataFound}</p>}
    {last>0 && <footer><button disabled={!current} onClick={()=>setPage(current-1)}>{local('Previous','قبلی','مخکینی')}</button> {current+1} / {last+1} <button disabled={current===last} onClick={()=>setPage(current+1)}>{local('Next','بعدی','بل')}</button></footer>}
  </section>;
}