import CashClosing from '../components/accounts/CashClosing';
import { PeriodFilters, usePeriod } from '../components/shared/PeriodFilters';
import { useRef, useState } from 'react';
import { CalendarDays, Printer } from 'lucide-react';
import type { Expense, Language, Order, ProductSale, ShopSettings } from '../types';
import { translations } from '../translations/i18n';
import { printReceiptElement } from '../services/printService';
import { statementFinances } from '../lib/finance';

export function ReportsView({ orders, productSales, expenses = [], shopSettings, language }: {
  orders: Order[];
  productSales: ProductSale[];
  expenses?: Expense[];
  shopSettings: ShopSettings;
  language: Language;
}) {
  const t = translations[language];
  const local = (en: string, fa: string, ps: string) => language === 'en' ? en : language === 'fa' ? fa : ps;
  const period = usePeriod();
  const {from,to,valid,includes:inPeriod} = period;
  const [printError, setPrintError] = useState(false);
  const statement = useRef<HTMLDivElement>(null);
  const title = local('Shop statement', 'صورت حساب دکان', 'د دوکان حساب');
  const currency = shopSettings.currencySymbol || local(shopSettings.currencyEn, shopSettings.currencyFa, shopSettings.currencyPs) || 'AFN';
  const shopName = local(shopSettings.shopNameEn, shopSettings.shopNameFa, shopSettings.shopNamePs) || shopSettings.shopNameEn || shopSettings.shopNameFa || shopSettings.shopNamePs;
  const money = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 }) + ' ' + currency;
  const totals = statementFinances(orders, productSales, expenses, inPeriod);
  const activity = [
    [local('Tailoring', 'خیاطی', 'خیاطي'), totals.tailoringCount, money(totals.tailorBilled), money(totals.tailorCollected), money(totals.tailorBalance)],
    [local('Retail', 'فروش محصولات', 'پرچون پلور'), totals.retailCount, money(totals.retailRevenue), money(totals.retailCollected), money(totals.totalShopBalance - totals.tailorBalance)],
    [local('Total', 'مجموع', 'ټول'), totals.tailoringCount + totals.retailCount, money(totals.totalShopBilled), money(totals.totalShopCollected), money(totals.totalShopBalance)],
  ];
  const { refunded } = totals;
  const amounts = [
    ...(totals.returned ? [[local('Returns already deducted from sales','مرجوعی کسرشده از فروش','له پلور کم شوي توکي'), totals.returned]] : []),
    ...(refunded ? [[local('Refunds already deducted', 'بازپرداخت‌های کسرشده', 'مخکې کمې شوې بېرته ورکړې'), refunded]] : []),
    [t.totalExpenses, totals.totalShopExpenses],
    [local('Collected less expenses', 'دریافتی پس از مصارف', 'تر لګښتونو وروسته راټولې شوې پیسې'), totals.totalShopNetCash],
  ];
  const headers = [local('Activity', 'فعالیت', 'فعالیت'), local('New bills', 'بل‌های جدید', 'نوي بلونه'), local('Net billed','مبلغ خالص','خالص بل'), local('Net collected','دریافتی خالص','خالصې ترلاسه شوې پیسې'), local('Balance change','تغییر مانده','د پاتې حساب بدلون')];
  return <section className="statement-page">
    <div className="statement-controls no-print">
      <h1><CalendarDays size={22}/>{local('Reports', 'گزارش‌ها', 'راپورونه')}</h1>
      <button type="button" className="ui-button ui-button--primary" disabled={!valid} onClick={() => {
        if (!statement.current) return;
        setPrintError(false);
        void printReceiptElement(statement.current, {
          title, pageFormat: 'a4', dir: language === 'en' ? 'ltr' : 'rtl', onError: () => setPrintError(true),
        });
      }}><Printer size={16}/>{local('Print statement', 'چاپ صورت حساب', 'حساب چاپ کړئ')}</button>
    </div>
    <CashClosing language={language} shopName={shopName} currency={currency} orders={orders} sales={productSales} expenses={expenses}/>
    <PeriodFilters language={language} period={period}/>
    {printError && <p role="alert">{local('Printing could not start.', 'چاپ آغاز نشد.', 'چاپ پیل نه شو.')}</p>}
    {valid && <div className="shop-statement" ref={statement}>
      <div className="statement-heading"><p>{shopName}</p><h2>{title}</h2><p dir="ltr">{from} — {to}</p></div>
      <div className="statement-table-wrap"><table className="ui-table tone-blue strong-table">
        <thead><tr>{headers.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{activity.map(([label, ...columns]) => <tr key={label}><th scope="row">{label}</th>{columns.map((value, index) => <td key={index} data-label={headers[index+1]}><bdi>{value}</bdi></td>)}</tr>)}</tbody>
      </table></div>
      <dl className="statement-totals">{amounts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{money(Number(value))}</dd></div>)}</dl>
      <p className="statement-note">{local('Advances and undated payments use the bill date. Delivery payments and refunds use their transaction dates. A negative balance change means less is owed.', 'پیش‌پرداخت و پرداخت بدون تاریخ به تاریخ بل و پرداخت هنگام تحویل و بازپرداخت به تاریخ معامله حساب می‌شوند. تغییر منفی یعنی کاهش بدهی.', 'مخکېنۍ او بې نېټې ورکړې د بل په نېټه او د سپارلو پر مهال ورکړې او بېرته ورکړې د راکړې ورکړې په نېټه حسابېږي. منفي بدلون د پور کمښت ښيي.')}</p>
      {totals.legacy && <p>{local('Older refunds lack original bill totals. Billed and balance changes may be incomplete.', 'مبلغ اصلی بعضی بل‌های قبلی موجود نیست. تغییر مبلغ و مانده ممکن است ناقص باشد.', 'د ځینو پخوانیو بلونو اصلي مبلغ نشته. د بل او پاتې حساب بدلون ښایي نیمګړی وي.')}</p>}
    </div>}
  </section>;
}
