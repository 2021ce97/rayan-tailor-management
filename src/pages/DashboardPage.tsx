import { RefundDialog } from '../components/accounts/RefundDialog';
import { Undo2 } from 'lucide-react';
import CompactFilters from '../components/shared/CompactFilters';
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { 
  Order, 
  OrderStatus, 
  ShopSettings, 
  Language, 
} from '../types';
import { translations } from '../translations/i18n';
import { storageService } from '../services/storage';
import { isLegacyOrderNumber, isManualOrderNumber, normalizeDigits, normalizeOrderNumber, searchText, textIncludes } from '../lib/search';
import { 
  Search, 
  Plus, 
  Printer, 
  Edit3, 
  Trash2, 
  Calendar, 
  Clock, 
  DollarSign, 
  Layers, 
  CheckCircle2, 
  Scissors, 
  ChevronDown, 
  CreditCard, 
  X, 
  MessageCircle, 
  PackageCheck, 
  TrendingUp, 
  BarChart3, 
  ShoppingBag, 
  ExternalLink,
  Sparkles,
  Tag,
  Download,
  Database,
  RefreshCw
} from 'lucide-react';
import { printReceiptElement, downloadReceiptPdf } from '../services/printService';

export type SortOption = 'newest' | 'oldest' | 'delivery_asc' | 'delivery_desc';

interface DashboardProps {
  orders: Order[];
  globalSearchTerm?: string;
  shopSettings: ShopSettings;
  language: Language;
  onNewOrder: () => void;
  onEditOrder: (order: Order) => void;
  onViewReceipt: (order: Order) => void;
  onSelectCustomer: (customerId: string) => void;
  onOrderUpdated: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  orders,
  globalSearchTerm = '',
  shopSettings,
  language,
  onNewOrder,
  onEditOrder,
  onViewReceipt,
  onSelectCustomer,
  onOrderUpdated,
}) => {
  const t = translations[language];
  const garmentKeys = ['perahanTunban', 'waistcoat', 'suit', 'coatKorti', 'kameezShalwar', 'kurta', 'otherGarment'] as const;
  const localizeGarment = (garmentType: string) => {
    const key = garmentKeys.find(item =>
      translations.en[item] === garmentType || translations.fa[item] === garmentType || translations.ps[item] === garmentType
    );
    return key ? translations[language][key] : garmentType;
  };
  const orderGarmentSummary = (order: Order) => (order.items?.length
    ? order.items.map(item => `${localizeGarment(item.garmentType)} × ${item.quantity}`).join(' + ')
    : order.garmentType.split(/\s*\+\s*/).map(localizeGarment).join(' + '));
  const garmentSearchVariants = (garmentType: string) => {
    const key = garmentKeys.find(item =>
      translations.en[item] === garmentType || translations.fa[item] === garmentType || translations.ps[item] === garmentType
    );
    return key ? `${translations.en[key]} ${translations.fa[key]} ${translations.ps[key]}` : garmentType;
  };


  const local = (en:string, fa:string, ps:string) => language === 'fa' ? fa : language === 'ps' ? ps : en;
  // Search, Filters & Sorting State
  const [refundOrder, setRefundOrder] = useState<Order | null>(null);
  const refundLabel = local('Refund', 'بازپرداخت', 'پیسې ستنول');
  const refundButton = (order: Order) => (
    <button type="button" className="refund-trigger" disabled={!(order.paidAmount > 0)}
      aria-label={refundLabel + ' · ' + order.orderNumber}
      title={order.paidAmount > 0 ? refundLabel : local('No payment to refund','پرداختی ثبت نشده است','ورکړه نشته')}
      onClick={() => setRefundOrder(order)}>
      <Undo2 size={16} aria-hidden="true"/>{refundLabel}
    </button>
  );
  const [orderSearchTerm, setOrderSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [visibleOrderCount, setVisibleOrderCount] = useState(20);
  // Currency Symbol
  const currencySymbol = language === 'ps' 
    ? (shopSettings?.currencyPs || 'افغانۍ') 
    : language === 'fa' 
    ? (shopSettings?.currencyFa || 'افغانی') 
    : (shopSettings?.currencySymbol || shopSettings?.currencyEn || 'AFN');

  // Filtered & Sorted Tailoring Orders
  const filteredOrders = useMemo(() => {
    const localNameQuery = searchText(orderSearchTerm);
    const localOrderQuery = normalizeOrderNumber(orderSearchTerm.replace(/\s/g, ''));
    const list = orders.filter(order => {
      const normalizedOrderNumber = normalizeOrderNumber(order.orderNumber);

      // Match exact order numbers or any part of the customer's name.
      const matchesOrderSearch = !orderSearchTerm.trim() || (
        isLegacyOrderNumber(localOrderQuery)
          ? normalizedOrderNumber === localOrderQuery
          : isManualOrderNumber(localOrderQuery)
            ? isManualOrderNumber(normalizedOrderNumber) && normalizedOrderNumber === localOrderQuery
            : false
      ) || (!!localNameQuery && [order.id,order.customerName,order.customerPhone,order.customerWhatsApp].some(value=>textIncludes(value,localNameQuery)));

      // The top navigation search remains a broad, system-wide search.
      const q = searchText(globalSearchTerm);
      const rawQuery = normalizeDigits(globalSearchTerm).trim();
      const isLegacyQuery = /^MA-\d+$/i.test(rawQuery);
      const isNumericQuery = /^\d+$/.test(rawQuery);
      const numericQueryIsThisLegacyId = isNumericQuery
        && isLegacyOrderNumber(normalizedOrderNumber)
        && normalizedOrderNumber.slice(3) === rawQuery;
      const phoneQueryMatch = [order.customerPhone, order.customerWhatsApp]
        .some(value => normalizeDigits(value).replace(/\D/g, '') === rawQuery);
      const itemSearchText = (order.items || [])
        .map(item => `${garmentSearchVariants(item.garmentType)} ${item.quantity} ${item.fabricNotes || ''} ${item.specialInstructions || ''}`)
        .join(' ');
      const legacyGarmentSearchText = order.garmentType.split(/\s*\+\s*/).map(garmentSearchVariants).join(' ');
      
      const matchesGlobalSearch = !q || (isLegacyQuery
        ? normalizedOrderNumber === normalizeOrderNumber(rawQuery)
        : isNumericQuery
          ? numericQueryIsThisLegacyId || (
              (isManualOrderNumber(normalizedOrderNumber) && normalizedOrderNumber === rawQuery)
              || phoneQueryMatch
            )
          : (
              textIncludes(order.orderNumber, q) ||
              textIncludes(order.customerName, q) ||
              textIncludes(order.customerPhone, q) ||
              textIncludes(order.customerWhatsApp, q) ||
              textIncludes(order.orderDate, q) ||
              textIncludes(order.deliveryDate, q) ||
              textIncludes(order.fabricName, q) ||
              textIncludes(order.garmentType, q) ||
              textIncludes(legacyGarmentSearchText, q) ||
              textIncludes(itemSearchText, q)
            ));

      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchesPayment = 
        paymentFilter === 'all' ||
        (paymentFilter === 'paid' && order.balanceAmount === 0) ||
        (paymentFilter === 'balance' && order.balanceAmount > 0);

      return matchesOrderSearch && matchesGlobalSearch && matchesStatus && matchesPayment;
    });

    return list.sort((a, b) => {
      if (sortBy === 'newest') {
        const dateA = new Date(a.orderDate || a.createdAt || '').getTime() || 0;
        const dateB = new Date(b.orderDate || b.createdAt || '').getTime() || 0;
        return dateB - dateA;
      }
      if (sortBy === 'oldest') {
        const dateA = new Date(a.orderDate || a.createdAt || '').getTime() || 0;
        const dateB = new Date(b.orderDate || b.createdAt || '').getTime() || 0;
        return dateA - dateB;
      }
      if (sortBy === 'delivery_asc') {
        const dateA = new Date(a.deliveryDate || '9999-12-31').getTime() || 0;
        const dateB = new Date(b.deliveryDate || '9999-12-31').getTime() || 0;
        return dateA - dateB;
      }
      if (sortBy === 'delivery_desc') {
        const dateA = new Date(a.deliveryDate || '0000-01-01').getTime() || 0;
        const dateB = new Date(b.deliveryDate || '0000-01-01').getTime() || 0;
        return dateB - dateA;
      }
      return 0;
    });
  }, [orders, orderSearchTerm, globalSearchTerm, statusFilter, paymentFilter, sortBy, language]);

  const visibleOrders = filteredOrders.slice(0,visibleOrderCount);

  useEffect(() => {
    setVisibleOrderCount(20);
  }, [orderSearchTerm, globalSearchTerm, statusFilter, paymentFilter, sortBy]);

  // Status Updater
  const handleUpdateStatus = async (order: Order, newStatus: OrderStatus) => {
    const updated: Order = {
      ...order,
      status: newStatus,
      completedDate: newStatus === 'ready' ? new Date().toISOString() : order.completedDate,
      deliveredDate: newStatus === 'delivered' ? new Date().toISOString() : order.deliveredDate,
    };
    await storageService.saveOrderAsync(updated);
    onOrderUpdated();
  };

  const deleteDialog = useRef<HTMLDialogElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const requestDelete = (order: Order) => {
    setDeleteError('');
    setDeleteTarget(order);
    deleteDialog.current?.showModal();
    deleteDialog.current?.querySelector<HTMLButtonElement>('[data-cancel]')?.focus();
  };

  const confirmDelete = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await storageService.deleteOrder(deleteTarget.id);
      deleteDialog.current?.close();
      onOrderUpdated();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : String(error));
    } finally {
      setDeleting(false);
    }
  };

  // Status badge config
  const getStatusBadgeConfig = (status: OrderStatus) => {
    switch (status) {
      case 'in_progress':
        return {
          label: t.statusInProgress,
          badgeClass: 'bg-blue-50 text-blue-900 border-blue-300 ring-1 ring-blue-500/20 hover:bg-blue-100',
          dotClass: 'bg-blue-600',
          pulse: true,
          icon: Scissors,
          iconClass: 'text-blue-700',
        };
      case 'ready':
        return {
          label: t.statusReady,
          badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300 ring-1 ring-emerald-500/20 hover:bg-emerald-100',
          dotClass: 'bg-emerald-600',
          pulse: false,
          icon: CheckCircle2,
          iconClass: 'text-emerald-700',
        };
      case 'delivered':
        return {
          label: t.statusDelivered,
          badgeClass: 'bg-purple-50 text-purple-900 border-purple-300 ring-1 ring-purple-500/20 hover:bg-purple-100',
          dotClass: 'bg-purple-600',
          pulse: false,
          icon: PackageCheck,
          iconClass: 'text-purple-700',
        };
      case 'pending':
      default:
        return {
          label: t.statusPending,
          badgeClass: 'bg-stone-100 text-stone-900 border-stone-300 ring-1 ring-stone-500/20 hover:bg-stone-200',
          dotClass: 'bg-stone-500',
          pulse: true,
          icon: Clock,
          iconClass: 'text-stone-700',
        };
    }
  };

  const metrics = useMemo(()=>({
    total:orders.length,pending:orders.filter(o=>o.status==='pending').length,
    inProgress:orders.filter(o=>o.status==='in_progress').length,
    ready:orders.filter(o=>o.status==='ready').length,delivered:orders.filter(o=>o.status==='delivered').length
  }),[orders]);
  const filterCount = Number(statusFilter!=='all') + Number(paymentFilter!=='all') + Number(sortBy!=='newest');
  const searchLabel = local('Order #, name or phone','شماره، نام یا تلفن','شمېره، نوم یا تلیفون');
  return (
    <div className="orders-page flex flex-col gap-2.5 sm:gap-3 pb-16 animate-in fade-in duration-200 min-w-0">
      {refundOrder && <RefundDialog order={refundOrder} language={language} currency={currencySymbol}
        onClose={()=>setRefundOrder(null)} onUpdated={onOrderUpdated}/>}
      <dialog ref={deleteDialog} className="order-delete-dialog" aria-labelledby="delete-order-heading" aria-describedby="delete-order-message"
        onCancel={event => { if (deleting) event.preventDefault(); }} onClose={()=>{if (!deleteDialog.current?.open) setDeleteTarget(null);}}>
        <form onSubmit={confirmDelete}>
          <span className="delete-order-icon"><Trash2 size={22} aria-hidden="true"/></span>
          <h2 id="delete-order-heading">{language === 'fa' ? 'حذف سفارش؟' : language === 'ps' ? 'فرمایش حذف شي؟' : 'Delete this order?'}</h2>
          <p id="delete-order-message">{language === 'fa' ? 'پس از حذف، این سفارش قابل بازیابی نیست.' : language === 'ps' ? 'تر حذف وروسته دا فرمایش بېرته نه شي راګرځېدای.' : 'This order will be permanently deleted.'}</p>
          <dl><div><dt>{t.orderNumber}</dt><dd><bdi>{deleteTarget?.orderNumber}</bdi></dd></div>
          <div><dt>{t.customerName}</dt><dd>{deleteTarget?.customerName}</dd></div></dl>
          {deleteError && <p role="alert">{deleteError}</p>}
          <footer><button data-cancel type="button" disabled={deleting} onClick={() => deleteDialog.current?.close()}>{t.cancel}</button>
          <button type="submit" disabled={deleting}>{deleting ? t.loading : t.delete}</button></footer>
        </form>
      </dialog>
      {/* Top Banner / Actions */}
      <div className="orders-heading flex items-center justify-between gap-2 bg-surface p-4 sm:p-5 rounded-2xl border border-line shadow-xs">
        <div className="flex items-center gap-3">
          <span className="w-1.5 h-7 bg-accent rounded-full inline-block shrink-0" />
          <div>
            <h1 className="text-xl font-black text-ink tracking-tight">
              {t.dashboard}
            </h1>

          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={onNewOrder}
            id="dashboard-new-order-btn"
            className="ui-button ui-button--primary inline-flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover active:scale-98 text-white font-black rounded-xl text-sm transition cursor-pointer shadow-xs"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>{t.newOrder}</span>
          </button>
        </div>
      </div>

      <section className="orders-tools compact-tools" aria-label={t.filter}>
        <CompactFilters language={language} search={orderSearchTerm} placeholder={searchLabel}
          onSearch={setOrderSearchTerm} count={filterCount}
          reset={()=>{setStatusFilter('all');setPaymentFilter('all');setSortBy('newest')}}>
            <label>{t.status}
              <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
                {[
                  ['all',t.all,metrics.total],['pending',t.statusPending,metrics.pending],
                  ['in_progress',t.statusInProgress,metrics.inProgress],['ready',t.statusReady,metrics.ready],
                  ['delivered',t.statusDelivered,metrics.delivered],
                ].map(([id,label,count])=><option key={id} value={id}>{label} ({count})</option>)}
              </select>
            </label>
            <label>{t.paymentStatus}
              <select value={paymentFilter} onChange={e=>setPaymentFilter(e.target.value)}>
                <option value="all">{t.all}</option>
                <option value="paid">{t.paid}</option>
                <option value="balance">{t.balanceRemaining}</option>
              </select>
            </label>
          <label>{t.sortBy}
            <select value={sortBy} onChange={e=>setSortBy(e.target.value as SortOption)}>
              <option value="newest">{t.sortNewest}</option>
              <option value="oldest">{t.sortOldest}</option>
                <option value="delivery_asc">{t.sortDeliveryNearest}</option>
                <option value="delivery_desc">{t.sortDeliveryFurthest}</option>
            </select>
          </label>
        </CompactFilters>
      </section>

        <div className="space-y-3">

          {filteredOrders.length === 0 ? (
            <div className="bg-surface p-12 text-center rounded-2xl border border-line shadow-xs">
              <div className="w-16 h-16 rounded-full bg-stone-100 border border-stone-200 mx-auto flex items-center justify-center text-accent mb-3">
                <Search className="w-8 h-8" />
              </div>
              <h3 className="text-sm font-bold text-stone-800">{t.noDataFound}</h3>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
                {orderSearchTerm || globalSearchTerm
                  ? (language === 'fa' ? `هیچ فرمایشی مطابق با "${orderSearchTerm || globalSearchTerm}" یافت نشد.` : language === 'ps' ? `له "${orderSearchTerm || globalSearchTerm}" سره سم کوم فرمایش ونه موندل شو.` : `No orders matched "${orderSearchTerm || globalSearchTerm}".`)
                  : (language === 'fa' ? 'هنوز فرمایشی ثبت نشده است.' : 'No orders registered yet.')}
              </p>
              {orderSearchTerm ? (
                <button
                  onClick={() => { setOrderSearchTerm(''); setStatusFilter('all'); setPaymentFilter('all'); }}
                  className="ui-button ui-button--secondary mt-4 px-4 py-2 bg-stone-100 text-stone-700 hover:bg-stone-200 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  {language === 'fa' ? 'پاک کردن جستجو' : 'Clear Search'}
                </button>
              ) : (
                <button
                  onClick={onNewOrder}
                  className="ui-button ui-button--primary mt-4 px-5 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-black transition cursor-pointer shadow-xs"
                >
                  + {t.newOrder}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Desktop Table Layout */}
              <div className="ui-panel tone-blue hidden lg:block bg-surface rounded-2xl border border-line overflow-hidden shadow-xs">
                <div className="overflow-x-auto w-full">
                  <table className="ui-table tone-blue w-full text-start text-xs border-collapse min-w-[760px]">
                    <thead>
                      <tr className="bg-stone-50 border-b border-line text-stone-600 font-bold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-3 text-start whitespace-nowrap">{t.orderNumber}</th>
                        <th className="py-3 px-3 text-start">{t.customerInfo}</th>
                        <th className="py-3 px-3 text-start">{t.garmentType} & {t.fabricDetails}</th>
                        <th className="py-3 px-3 text-start whitespace-nowrap">{t.dates}</th>
                        <th className="py-3 px-3 text-start whitespace-nowrap">{t.orderStatus}</th>
                        <th className="py-3 px-3 text-start whitespace-nowrap">{t.paymentStatus}</th>
                        <th className="py-3 px-3 text-end whitespace-nowrap">{t.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E5E5]">
                      {visibleOrders.map(order => {
                        const statusConfig = getStatusBadgeConfig(order.status);
                        const StatusIcon = statusConfig.icon;

                        return (
                          <tr 
                            key={order.id} 
                            className="hover:bg-teal-50/40 transition group"
                          >
                            <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                              <span className="font-mono font-black text-xs text-ink tracking-wider block">
                                {order.orderNumber}
                              </span>
                            </td>

                            <td className="py-2.5 px-3 align-middle">
                              <div className="space-y-0.5 min-w-[130px] max-w-[180px]">
                                <button
                                  type="button"
                                  onClick={() => onSelectCustomer(order.customerId)}
                                  title={t.viewCustomerHistory}
                                  className="font-extrabold text-ink hover:text-accent-hover hover:underline transition text-start inline-flex items-center gap-1 group/cust cursor-pointer truncate max-w-full"
                                >
                                  <span className="truncate">{order.customerName}</span>
                                  <ExternalLink className="w-3 h-3 text-stone-400 group-hover/cust:text-accent-hover opacity-0 group-hover/cust:opacity-100 transition shrink-0" />
                                </button>
                                <div className="flex items-center gap-1.5 text-stone-500 font-mono text-[11px]">
                                  <span>{normalizeDigits(order.customerPhone)}</span>
                                  {order.customerWhatsApp && (
                                    <a
                                      href={`https://wa.me/${order.customerWhatsApp.replace(/\D/g, '')}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-emerald-600 hover:text-emerald-700 shrink-0"
                                      title="WhatsApp"
                                    >
                                      <MessageCircle className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="py-2.5 px-3 align-middle">
                              <div className="space-y-0.5 min-w-[110px] max-w-[160px]">
                                <span className="font-bold text-ink block truncate" title={orderGarmentSummary(order)}>{orderGarmentSummary(order)}</span>
                                <span className="text-[11px] text-stone-500 block truncate" title={order.fabricName || ''}>
                                  {order.fabricName ? `🧵 ${order.fabricName}` : '—'}
                                </span>
                              </div>
                            </td>

                            <td className="py-2.5 px-3 align-middle font-mono text-[11px] whitespace-nowrap">
                              <div className="space-y-0.5">
                                <div className="text-stone-500 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-stone-400 shrink-0" />
                                  <span>{order.orderDate.slice(0, 10)}</span>
                                </div>
                                <div className="text-ink font-bold flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-accent shrink-0" />
                                  <span>{order.deliveryDate}</span>
                                </div>
                              </div>
                            </td>

                            <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                              <div className="relative inline-flex items-center group/badge">
                                <div 
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black border shadow-2xs transition-all cursor-pointer ${statusConfig.badgeClass}`}
                                >
                                  <span className="relative flex h-2 w-2 shrink-0">
                                    {statusConfig.pulse && (
                                      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${statusConfig.dotClass}`} />
                                    )}
                                    <span className={`relative inline-flex rounded-full h-2 w-2 ${statusConfig.dotClass}`} />
                                  </span>
                                  <StatusIcon className={`w-3.5 h-3.5 shrink-0 ${statusConfig.iconClass}`} />
                                  <span className="whitespace-nowrap">{statusConfig.label}</span>
                                  <ChevronDown className="w-3 h-3 opacity-60 ml-0.5 group-hover/badge:opacity-100 transition" />
                                </div>
                                <select
                                  value={order.status}
                                  onChange={e => handleUpdateStatus(order, e.target.value as OrderStatus)}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-xs"
                                  title="Change status"
                                >
                                  <option value="pending">⏳ {t.statusPending}</option>
                                  <option value="in_progress">✂️ {t.statusInProgress}</option>
                                  <option value="ready">✅ {t.statusReady}</option>
                                  <option value="delivered">📦 {t.statusDelivered}</option>
                                </select>
                              </div>
                            </td>

                            <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                              <div>
                                <div className="flex items-center gap-1.5 mb-0.5">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    order.balanceAmount === 0
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : order.paidAmount > 0
                                      ? 'bg-teal-100 text-teal-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}>
                                    {order.balanceAmount === 0 ? t.paid : order.paidAmount > 0 ? t.partial : t.unpaid}
                                  </span>
                                </div>
                                <div className="font-mono text-xs">
                                  <span className="font-bold text-ink">{order.totalAmount} {currencySymbol}</span>
                                  {order.balanceAmount > 0 && (
                                    <span className="text-rose-600 font-bold block text-[11px]">
                                      ({t.balanceRemaining}: {order.balanceAmount})
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="py-2.5 px-3 align-middle text-end whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onViewReceipt(order)}
                                  title={t.print}
                                  className="ui-icon-button p-1.5 bg-accent hover:bg-accent-hover text-white rounded-lg transition cursor-pointer shadow-2xs"
                                >
                                  <Printer className="w-4 h-4" />
                                </button>
                                {refundButton(order)}
                                <button
                                  type="button"
                                  aria-label={t.edit + " · " + order.orderNumber}
                            onClick={() => onEditOrder(order)}
                                  title={t.edit}
                                  className="ui-icon-button p-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg transition cursor-pointer"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => requestDelete(order)}
                                  title={t.delete}
                                  className="ui-icon-button ui-icon-button--danger p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile / Tablet Friendly Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:hidden gap-3.5">
                {visibleOrders.map(order => {
                  const statusConfig = getStatusBadgeConfig(order.status);
                  const StatusIcon = statusConfig.icon;

                  return (
                    <div
                      key={order.id}
                      className="ui-panel tone-blue bg-surface p-4 rounded-2xl border border-line shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                        <span className="font-mono font-black text-sm text-ink">
                          {order.orderNumber}
                        </span>

                        <div className="relative inline-flex items-center">
                          <div 
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black border shadow-2xs ${statusConfig.badgeClass}`}
                          >
                            <span className="relative flex h-2 w-2 shrink-0">
                              {statusConfig.pulse && (
                                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${statusConfig.dotClass}`} />
                              )}
                              <span className={`relative inline-flex rounded-full h-2 w-2 ${statusConfig.dotClass}`} />
                            </span>
                            <StatusIcon className={`w-3.5 h-3.5 shrink-0 ${statusConfig.iconClass}`} />
                            <span className="whitespace-nowrap">{statusConfig.label}</span>
                            <ChevronDown className="w-3 h-3 opacity-60 ml-0.5" />
                          </div>
                          <select
                            value={order.status}
                            onChange={e => handleUpdateStatus(order, e.target.value as OrderStatus)}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-xs"
                          >
                            <option value="pending">⏳ {t.statusPending}</option>
                            <option value="in_progress">✂️ {t.statusInProgress}</option>
                            <option value="ready">✅ {t.statusReady}</option>
                            <option value="delivered">📦 {t.statusDelivered}</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex items-start justify-between">
                        <div>
                          <button
                            type="button"
                            onClick={() => onSelectCustomer(order.customerId)}
                            className="font-extrabold text-sm text-ink hover:text-accent-hover hover:underline text-start inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>{order.customerName}</span>
                            <ExternalLink className="w-3 h-3 text-stone-400 shrink-0" />
                          </button>
                          <p className="text-xs text-stone-500 font-mono mt-0.5">{normalizeDigits(order.customerPhone)}</p>
                        </div>
                        <div className="text-end">
                          <span className="text-xs font-bold text-stone-800 block">{orderGarmentSummary(order)}</span>
                          {order.fabricName && (
                            <span className="text-[11px] text-stone-500 block truncate max-w-[140px]">
                              🧵 {order.fabricName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between text-xs">
                        <div>
                          <span className="text-stone-500 text-[11px] block">{t.totalAmount}</span>
                          <span className="font-mono font-bold text-ink">{order.totalAmount} {currencySymbol}</span>
                        </div>
                        <div>
                          <span className="text-emerald-700 text-[11px] block">{t.paidAmount}</span>
                          <span className="font-mono font-bold text-emerald-800">{order.paidAmount} {currencySymbol}</span>
                        </div>
                        <div>
                          <span className="text-rose-600 text-[11px] block">{t.balanceRemaining}</span>
                          <span className="font-mono font-bold text-rose-600">{order.balanceAmount} {currencySymbol}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-stone-100">
                        <div className="text-[11px] text-stone-500 font-mono flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-accent" />
                          <span>{order.deliveryDate}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 ms-auto">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(order)}
                            className="px-2.5 py-1 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-black flex items-center gap-1 shadow-2xs"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{t.receipt}</span>
                          </button>
                          {refundButton(order)}
                          <button
                            type="button"
                            aria-label={t.edit + " · " + order.orderNumber}
                            onClick={() => onEditOrder(order)}
                            className="p-1 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDelete(order)}
                            aria-label={t.delete + ' · ' + order.orderNumber}
                            className="ui-icon-button p-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {visibleOrders.length < filteredOrders.length && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setVisibleOrderCount(count => count + 20)}
                    className="ui-button ui-button--secondary px-5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 text-xs font-black transition cursor-pointer"
                  >
                    {language === 'fa' ? 'نمایش 20 مورد بیشتر' : language === 'ps' ? '20 نور ریکارډونه وښایاست' : 'See 20 more records'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
    </div>
  );
};
