import { useRef, useState } from 'react';
import { CalendarDays, Printer } from 'lucide-react';
import type { Expense, Language, Order, ProductSale, ShopSettings } from '../types';
import { translations } from '../translations/i18n';
import { printReceiptElement } from '../services/printService';
import { shopFinances } from '../lib/finance';

const localDate = (date: Date) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

export function ReportsView({ orders, productSales, expenses = [], shopSettings, language }: {
  orders: Order[];
  productSales: ProductSale[];
  expenses?: Expense[];
  shopSettings: ShopSettings;
  language: Language;
}) {
  const t = translations[language];
  const local = (en: string, fa: string, ps: string) => language === 'en' ? en : language === 'fa' ? fa : ps;
  const [from, setFrom] = useState(() => localDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [to, setTo] = useState(() => localDate(new Date()));
  const [printError, setPrintError] = useState(false);
  const statement = useRef<HTMLDivElement>(null);
  const title = local('Shop statement', 'صورت حساب دکان', 'د دوکان حساب');
  const currency = shopSettings.currencySymbol || local(shopSettings.currencyEn, shopSettings.currencyFa, shopSettings.currencyPs);
  const shopName = local(shopSettings.shopNameEn, shopSettings.shopNameFa, shopSettings.shopNamePs);
  const money = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 }) + ' ' + currency;
  const valid = Boolean(from && to && from <= to);
  const inPeriod = (value?: string) => {
    if (!valid || !value) return false;
    const day = value.includes('T') ? localDate(new Date(value)) : value.slice(0, 10);
    return day >= from && day <= to;
  };
  const tailoring = orders.filter(row => inPeriod(row.orderDate || row.createdAt));
  const retail = productSales.filter(row => inPeriod(row.saleDate));
  const costs = expenses.filter(row => inPeriod(row.date || row.createdAt));
  const totals = shopFinances(tailoring, retail, costs);
  const activity = [
    [local('Tailoring', 'خیاطی', 'خیاطي'), tailoring.length, money(totals.tailorBilled), money(totals.tailorCollected), money(totals.tailorBalance)],
    [local('Retail', 'فروش محصولات', 'پرچون پلور'), retail.length, money(totals.retailRevenue), money(totals.retailCollected), money(totals.totalShopBalance - totals.tailorBalance)],
    [local('Total', 'مجموع', 'ټول'), tailoring.length + retail.length, money(totals.totalShopBilled), money(totals.totalShopCollected), money(totals.totalShopBalance)],
  ];
  const amounts = [
    [t.totalExpenses, totals.totalShopExpenses],
    [local('Collected less expenses', 'دریافتی پس از مصارف', 'تر لګښتونو وروسته راټولې شوې پیسې'), totals.totalShopNetCash],
  ];
  return <section className="statement-page">
    <div className="statement-controls no-print">
      <h1><CalendarDays size={22}/>{local('Reports', 'گزارش‌ها', 'راپورونه')}</h1>
      <label>{local('From', 'از تاریخ', 'له نېټې')}<input type="date" value={from} max={to || undefined} onChange={event => setFrom(event.target.value)}/></label>
      <label>{local('To', 'تا تاریخ', 'تر نېټې')}<input type="date" value={to} min={from || undefined} onChange={event => setTo(event.target.value)}/></label>
      <button type="button" className="ui-button ui-button--primary" disabled={!valid} onClick={() => {
        if (!statement.current) return;
        setPrintError(false);
        void printReceiptElement(statement.current, {
          title, pageFormat: 'a4', dir: language === 'en' ? 'ltr' : 'rtl', onError: () => setPrintError(true),
        });
      }}><Printer size={16}/>{local('Print statement', 'چاپ صورت حساب', 'حساب چاپ کړئ')}</button>
    </div>
    {!valid && <p role="status">{local('Choose a valid date range.', 'محدودهٔ معتبر تاریخ را انتخاب کنید.', 'د نېټو سمه موده وټاکئ.')}</p>}
    {printError && <p role="alert">{local('Printing could not start.', 'چاپ آغاز نشد.', 'چاپ پیل نه شو.')}</p>}
    {valid && <div className="shop-statement" ref={statement}>
      <div className="statement-heading"><p>{shopName}</p><h2>{title}</h2><p><bdi>{from}</bdi> — <bdi>{to}</bdi></p></div>
      <div className="statement-table-wrap"><table className="ui-table tone-blue strong-table">
        <thead><tr>{[local('Activity', 'فعالیت', 'فعالیت'), local('Records', 'تعداد', 'شمېر'), t.totalAmount, t.paidAmount, t.balanceRemaining].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{activity.map(([label, ...columns]) => <tr key={label}><th scope="row">{label}</th>{columns.map((value, index) => <td key={index}>{value}</td>)}</tr>)}</tbody>
      </table></div>
      <dl className="statement-totals">{amounts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{money(Number(value))}</dd></div>)}</dl>
      <p className="statement-note">{local('Paid amounts reflect the current balances of orders and sales dated in this range.', 'پرداخت‌ها بر اساس بیلانس فعلی سفارش‌ها و فروش‌های همین دوره است.', 'ورکړې په دې موده کې د فرمایشونو او پلور اوسنۍ تادیې ښيي.')}</p>
    </div>}
  </section>;
}
