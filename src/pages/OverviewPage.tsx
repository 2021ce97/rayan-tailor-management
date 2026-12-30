import { PeriodFilters, usePeriod } from '../components/shared/PeriodFilters';
import { shopFinances, statementFinances } from '../lib/finance';
import React, { useState } from 'react';
import type { Expense, Language, Order, ProductSale } from '../types';
import { translations } from '../translations/i18n';

export default function Overview({ alerts, orders:allOrders, sales:allSales, expenses:allExpenses, language, currency }: {
  alerts?: React.ReactNode; orders: Order[]; sales: ProductSale[]; expenses: Expense[]; language: Language; currency: string;
}) {
  const t = translations[language];
  const local = (en:string, fa:string, ps:string) => language === 'en' ? en : language === 'fa' ? fa : ps;
  const [view,setView] = useState('orders');
  const [page,setPage] = useState(0);
  const [search,setSearch] = useState('');
  const period = usePeriod(true,()=>setPage(0));
  const orders = allOrders.filter(row=>period.includes(row.orderDate || row.createdAt));
  const sales = allSales.filter(row=>period.includes(row.saleDate));
  const expenses = allExpenses.filter(row=>period.includes(row.date || row.createdAt));
  const money = (value:number) => value.toLocaleString(language === 'en' ? 'en' : language === 'fa' ? 'fa-AF-u-nu-latn' : 'ps-AF-u-nu-latn') + ' ' + currency;
  const base = shopFinances(orders,sales,expenses);
  const statement = statementFinances(allOrders,allSales,allExpenses,period.includes);
  const adjustment = allSales.reduce((sum,s)=>sum+(s.itemReturns??[]).reduce((n,r)=>
    n+(Number(period.includes(s.saleDate))-Number(period.includes(r.returnedAt)))*(r.value-(r.restock?s.purchasePrice*r.quantity:0)),0),0);
  const f = {...base,...statement,totalShopNetProfit:base.totalShopNetProfit+adjustment};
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
  const tabs = [
    ['orders', t.totalOrders, 'tone-blue'],
    ['pending', t.statusPending, 'tone-violet'],
    ['sales', t.salesHistory, 'tone-sage'],
    ['expenses', t.expenses, 'tone-clay'],
  ] as const;
  const activeTab = tabs.find(([key]) => key === view) || tabs[0];
  const rows = (view === 'expenses' ? expenses.map(e=>({id:e.id,date:e.date,name:e.title,reference:e.receiptNumber,amount:e.amount}))
    : view === 'sales' ? sales.map(s=>({id:s.id,date:s.saleDate,name:s.productName,reference:s.customerName,amount:s.totalAmount}))
    : (view === 'pending' ? pending : orders).map(o=>({id:o.id,date:o.orderDate,name:o.customerName,reference:o.orderNumber,amount:o.totalAmount})))
    .filter(row=>[row.name,row.reference,row.date].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const last = Math.max(0,Math.ceil(rows.length/10)-1);
  const current = Math.min(page,last);
  return <section className="shop-overview">
    <h1>{local('Overview','خلاصه','لنډیز')}</h1>
    {alerts}
    <PeriodFilters language={language} period={period}/>
    {period.valid && <>
    <dl className="shop-statline">{metrics.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {f.estimatedOrders > 0 && <small>{local('Orders without recorded costs use a 30% cost estimate.','مفاد با تخمین 30٪ هزینهٔ خیاطی محاسبه شده است.','ګټه د خیاطۍ د 30٪ اټکلي لګښت له مخې حساب شوې ده.')}</small>}
    <div className="overview-charts">
      {[
        {title:local('Orders by status','سفارش‌ها بر اساس وضعیت','فرمایشونه د حالت له مخې'),rows:[['pending',t.statusPending],['in_progress',t.statusInProgress],['ready',t.statusReady],['delivered',t.statusDelivered]].map(([key,label])=>({label,value:orders.filter(order=>order.status===key).length})), currency:false},
        {title:local('Collections and expenses','دریافتی‌ها و مصارف','ترلاسه شوې پیسې او لګښتونه'),rows:[{label:t.tailorCollected,value:f.tailorCollected},{label:t.retailCollected,value:f.retailCollected},{label:t.totalExpenses,value:f.totalShopExpenses}],currency:true}
      ].map(chart=><figure key={chart.title}><figcaption>{chart.title}</figcaption>{chart.rows.map(row=><div key={row.label}><span>{row.label}</span><strong>{chart.currency ? money(row.value) : row.value}</strong><meter aria-label={row.label} min={0} max={Math.max(1,...chart.rows.map(r=>r.value))} value={row.value}/></div>)}</figure>)}
    </div>
    <nav className="overview-tabs" aria-label={local('Record types', 'نوع سند', 'د ریکارډ ډولونه')}>{tabs.map(([key,label,tone])=><button className={tone} key={key} aria-pressed={view===key} onClick={()=>{setView(key);setPage(0);setSearch('');}}>{label}</button>)}</nav>
    <input type="search" value={search} aria-label={t.search} placeholder={t.search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/>
    <div className="overview-table-wrap"><table className={'ui-table strong-table overview-table ' + activeTab[2]} aria-label={activeTab[1]}><thead><tr>{[local('Date','تاریخ','نېټه'),local('Record','سند','ریکارډ'),t.totalAmount].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
    <tbody>{rows.slice(current*10,current*10+10).map(row=><tr key={row.id}><td>{row.date?.slice(0,10)}</td><td><strong>{row.name}</strong>{row.reference && <small>{row.reference}</small>}</td><td>{money(row.amount)}</td></tr>)}{!rows.length && <tr><td colSpan={3}>{t.noDataFound}</td></tr>}</tbody></table></div>
    {last>0 && <footer><button disabled={!current} onClick={()=>setPage(current-1)}>{local('Previous','قبلی','مخکینی')}</button> {current+1} / {last+1} <button disabled={current===last} onClick={()=>setPage(current+1)}>{local('Next','بعدی','بل')}</button></footer>}
    </>}
  </section>;
}