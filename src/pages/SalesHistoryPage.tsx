import {ReturnDialog,ReturnHistory} from '../components/accounts/ReturnDialog';
import { RefundDialog } from '../components/accounts/RefundDialog';
import { RefundHistory } from '../components/accounts/RefundHistory';
import CompactFilters from '../components/shared/CompactFilters';
import { normalizeDigits } from '../lib/search';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Product, 
  ProductSale, 
  Customer, 
  ShopSettings, 
  Language, 
  ProductCategory 
} from '../types';
import { translations } from '../translations/i18n';
import { printReceiptElement, downloadReceiptPdf } from '../services/printService';
import { searchText, textIncludes } from '../lib/search';
import { 
  TrendingUp, 
  Plus, 
  ShoppingBag, 
  DollarSign, 
  Calendar, 
  User, 
  Printer, 
  X, 
  Check, 
  CreditCard, 
  Package, 
  Footprints, 
  Watch, 
  Flame, 
  Layers, 
  ArrowUpRight,
  FileText,
  Phone,
  AlertTriangle,
  Download
} from 'lucide-react';

interface SalesHistoryViewProps {
  onRefund: () => void;
  checkoutOwner: string;
  sales: ProductSale[];
  products: Product[];
  categories?: ProductCategory[];
  customers?: Customer[];
  shopSettings?: ShopSettings;
  currencySymbol?: string;
  language: Language;
  onRecordSale: (sale: ProductSale) => Promise<ProductSale>;
  onNavigateToProducts?: () => void;
  initialProduct?: Product | null;
}

export const SalesHistoryView: React.FC<SalesHistoryViewProps> = ({
  sales = [],
  products = [],
  categories = [],
  customers = [],
  shopSettings,
  currencySymbol: propCurrencySymbol,
  language,
  onRecordSale, checkoutOwner, onRefund,
  onNavigateToProducts,
  initialProduct,
}) => {
  const t = translations[language];

  const local = (en:string,fa:string,ps:string) => language==='fa'?fa:language==='ps'?ps:en;
  const [payment,setPayment] = useState('all');
  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7days' | 'month'>('all');

  // New Sale Modal State
  const [isNewSaleModalOpen, setIsNewSaleModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [quantityInput, setQuantity] = useState<number | ''>('');
  const quantity = Number(quantityInput);
  const [sellingPriceInput, setSellingPrice] = useState<number | ''>('');
  const sellingPrice = Number(sellingPriceInput);
  const [paidAmountInput, setPaidAmount] = useState<number | ''>('');
  const paidAmount = Number(paidAmountInput);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customCustomerName, setCustomCustomerName] = useState<string>('');
  const [customCustomerPhone, setCustomCustomerPhone] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('cash');
  const [saleNotes, setSaleNotes] = useState<string>('');
  const [saleError, setSaleError] = useState<string | null>(null);

  // Receipt Modal State
  const [returnSale,setReturnSale]=useState<ProductSale|null>(null);
  const [refundSale,setRefundSale] = useState<ProductSale|null>(null);
  const [activeReceiptSale, setActiveReceiptSale] = useState<ProductSale | null>(null);
  const receiptPrintRef = useRef<HTMLDivElement>(null);

  // Currency
  const currencySymbol = propCurrencySymbol || (
    language === 'ps' 
      ? (shopSettings?.currencyPs || 'افغانۍ') 
      : language === 'fa' 
      ? (shopSettings?.currencyFa || 'افغانی') 
      : (shopSettings?.currencySymbol || shopSettings?.currencyEn || 'AFN')
  );

  // Date Filtering Helper
  const isDateInFilter = (dateStr: string, filter: 'all' | 'today' | '7days' | 'month') => {
    if (filter === 'all') return true;
    const saleDate = new Date(dateStr.length===10 ? dateStr+'T00:00:00' : dateStr);
    const now = new Date();

    if (filter === 'today') {
      return saleDate.toDateString() === now.toDateString();
    }
    if (filter === '7days') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(now.getDate() - 6);
      sevenDaysAgo.setHours(0,0,0,0);
      return saleDate >= sevenDaysAgo && saleDate <= now;
    }
    if (filter === 'month') {
      return saleDate.getMonth() === now.getMonth() && saleDate.getFullYear() === now.getFullYear();
    }
    return true;
  };

  // Filtered Sales
  const filteredSales = useMemo(() => {
    return sales.filter(s => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch = !q || (
        textIncludes(s.productName, q) ||
        textIncludes(s.category, q) ||
        textIncludes(s.customerName, q) ||
        textIncludes(s.customerPhone, q) ||
        textIncludes(s.notes, q) ||
        textIncludes(s.id, q)
      );

      const matchesCat = categoryFilter === 'all' || searchText(s.category) === searchText(categoryFilter);
      const matchesDate = isDateInFilter(s.saleDate, dateFilter);

      const due = (s.balanceAmount ?? (s.totalAmount - (s.paidAmount ?? s.totalAmount))) > 0;
      return matchesSearch && matchesCat && matchesDate && (payment==='all' || (payment==='balance' ? due : !due));
    });
  }, [sales, searchTerm, categoryFilter, dateFilter, payment]);

  // Overall & Filtered Financial Analytics
  const analytics = useMemo(() => {
    const totalTransactions = filteredSales.length;
    const totalUnitsSold = filteredSales.reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);
    const totalRevenue = filteredSales.reduce((sum, s) => sum + (Number(s.totalAmount) || 0), 0);
    const totalCost = filteredSales.reduce((sum, s) => sum + ((Number(s.purchasePrice) || 0) * (Number(s.quantity) || 0)), 0);
    const totalProfit = filteredSales.reduce((sum, s) => sum + (Number(s.profit) || 0), 0);
    const profitMargin = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;

    return {
      totalTransactions,
      totalUnitsSold,
      totalRevenue,
      totalCost,
      totalProfit,
      profitMargin
    };
  }, [filteredSales]);

  // Quick category icon helper
  const getCategoryIcon = (categoryName: string) => {
    const lower = (categoryName || '').toLowerCase();
    if (lower.includes('shoe') || lower.includes('بوت') || lower.includes('کفش') || lower.includes('پڼې')) {
      return <Footprints className="w-4 h-4" />;
    }
    if (lower.includes('watch') || lower.includes('ساعت')) {
      return <Watch className="w-4 h-4" />;
    }
    if (lower.includes('perfume') || lower.includes('عطر') || lower.includes('خوشبویی') || lower.includes('عطرونه')) {
      return <Flame className="w-4 h-4" />;
    }
    return <ShoppingBag className="w-4 h-4" />;
  };

  // Selected product object for new sale modal
  const selectedProduct = useMemo(() => {
    return products.find(p => p.id === selectedProductId) || null;
  }, [products, selectedProductId]);

  // Filtered product options for search inside modal
  const productOptions = useMemo(() => {
    const q = productSearchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(p => 
      textIncludes(p.name, q) ||
      textIncludes(p.sku, q) ||
      textIncludes(p.category, q)
    );
  }, [products, productSearchQuery]);

  // Open New Sale Modal
  const handleOpenNewSaleModal = (preselectedProd?: Product) => {
    setSaleError(null);
    const selected = preselectedProd || products.find(product => product.stockQuantity > 0);
    setSelectedProductId(selected?.id || '');
    setQuantity('');
    setSellingPrice('');
    setPaidAmount('');
    setSelectedCustomerId('');
    setCustomCustomerName('');
    setCustomCustomerPhone('');
    setPaymentMethod('cash');
    setSaleNotes('');
    setIsNewSaleModalOpen(true);
  };

  useEffect(() => {
    if (initialProduct) handleOpenNewSaleModal(initialProduct);
  }, [initialProduct]);

  // When product changes in modal
  const handleSelectProduct = (prodId: string) => {
    setSelectedProductId(prodId);
    setQuantity('');
    setSellingPrice('');
    setPaidAmount('');
  };

  const pendingKey = 'retail-checkout.v1.' + checkoutOwner;
  const [pendingSale,setPendingSale] = useState<ProductSale|null>(() => {
    const saved = sessionStorage.getItem(pendingKey);
    return saved ? JSON.parse(saved) : null;
  });
  const submitting = useRef(false);
  const [saving,setSaving] = useState(false);
  const submitCheckout = async (sale: ProductSale) => {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setSaleError(null);
    try {
      sessionStorage.setItem(pendingKey,JSON.stringify(sale));
      setPendingSale(sale);
      const receipt = await onRecordSale(sale);
      sessionStorage.removeItem(pendingKey);
      setPendingSale(null);
      setIsNewSaleModalOpen(false);
      setActiveReceiptSale(receipt);
    } catch (error) {
      // Only a definitive database rejection allows a new checkout ID.
      const code = (error as {code?:string})?.code || '';
      if (/^(PST01|P000[12]|22...|23...)$/.test(code)) {
        sessionStorage.removeItem(pendingKey);
        setPendingSale(null);
      }
      setSaleError(code === 'PST01' && language !== 'en'
        ? (language === 'fa' ? 'موجودی کافی نیست. ممکن است جنس همین حالا فروخته شده باشد. فروش شما ثبت نشد.' : 'کافي توکي نشته. کېدای شي دا توکی همدا اوس پلورل شوی وي. ستاسو پلور ثبت نه شو.')
        : error instanceof Error ? error.message : String(error));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  // Submit New Sale
  const handleSubmitNewSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaleError(null);

    if (!selectedProduct) {
      setSaleError(language === 'fa' ? 'لطفاً یک محصول را انتخاب کنید' : 'Please select a product');
      return;
    }

    const availableStock = Number(selectedProduct.stockQuantity) || 0;
    if (availableStock <= 0) {
      setSaleError(language === 'fa' ? 'موجودی این جنس به پایان رسیده است' : 'This product is out of stock');
      return;
    }

    const qty = Math.max(1, Number(quantity) || 1);
    if (qty > availableStock) {
      setSaleError(
        language === 'fa' 
          ? `تعداد درخواستی (${qty}) بیشتر از موجودی گدام (${availableStock}) است.`
          : `Requested quantity (${qty}) exceeds available stock (${availableStock}).`
      );
      return;
    }

    const unitSellPrice = Number(sellingPrice) || 0;
    if (unitSellPrice <= 0) {
      setSaleError(language === 'fa' ? 'لطفاً قیمت فروش را مشخص کنید' : 'Please enter a valid selling price');
      return;
    }

    const unitBuyPrice = Number(selectedProduct.purchasePrice) || 0;
    const totalAmount = qty * unitSellPrice;
    const finalPaid = paidAmount !== undefined ? Number(paidAmount) : totalAmount;
    const balanceAmount = Math.max(0, totalAmount - finalPaid);
    const paymentStatus = balanceAmount === 0 ? 'paid' : finalPaid > 0 ? 'partial' : 'unpaid';
    const profit = (unitSellPrice - unitBuyPrice) * qty;

    // Determine customer info
    let finalCustName = customCustomerName.trim();
    let finalCustPhone = customCustomerPhone.trim();
    let finalCustId: string | undefined = undefined;

    if (selectedCustomerId) {
      const custObj = customers.find(c => c.id === selectedCustomerId);
      if (custObj) {
        finalCustId = custObj.id;
        finalCustName = custObj.name;
        finalCustPhone = custObj.phone;
      }
    }

    if (balanceAmount > 0 && !finalCustName) {
      setSaleError(language === 'fa'
        ? 'برای فروش قرضی نام مشتری را وارد کنید'
        : language === 'ps' ? 'د پاتې پیسو لپاره د پېرودونکي نوم ولیکئ' : 'Enter a customer name for the outstanding balance');
      return;
    }

    await submitCheckout({
        id: crypto.randomUUID(),
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        category: selectedProduct.category,
        purchasePrice: unitBuyPrice,
        sellingPrice: unitSellPrice,
        quantity: qty,
        totalAmount,
        paidAmount: finalPaid,
        balanceAmount,
        paymentStatus,
        profit,
        customerId: finalCustId,
        customerName: finalCustName || undefined,
        customerPhone: finalCustPhone || undefined,
        paymentMethod: paymentMethod || 'cash',
        saleDate: new Date().toISOString(),
        notes: saleNotes.trim() || undefined
      });
  };

  // Direct Print and PDF for Retail Slip
  const [isPrintingReceipt, setIsPrintingReceipt] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [quickPrintSale, setQuickPrintSale] = useState<ProductSale | null>(null);
  const quickPrintRef = useRef<HTMLDivElement>(null);

  // Quick print handler directly from list without opening modal
  const handleQuickPrint = async (sale: ProductSale, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    setQuickPrintSale(sale);
    
    // Give DOM a microtask to render the quickPrintRef content
    setTimeout(async () => {
      if (!quickPrintRef.current) return;
      const shopName = language === 'fa' 
        ? (shopSettings?.shopNameFa || 'Rayan Tailor Management')
        : language === 'ps' 
        ? (shopSettings?.shopNamePs || 'Rayan Tailor Management')
        : (shopSettings?.shopNameEn || 'Rayan Tailor Management');
      
      await printReceiptElement(quickPrintRef.current, {
        title: `${shopName} - SL-${sale.id.slice(-6).toUpperCase()}`,
        pageFormat: shopSettings?.receiptFormat || 'thermal80',
        dir: language === 'en' ? 'ltr' : 'rtl',
        onStart: () => setIsPrintingReceipt(true),
        onComplete: () => {
          setIsPrintingReceipt(false);
          setQuickPrintSale(null);
        },
        onError: () => {
          setIsPrintingReceipt(false);
          setQuickPrintSale(null);
        }
      });
    }, 50);
  };

  const handlePrintReceipt = async () => {
    if (!receiptPrintRef.current || !activeReceiptSale) return;
    const shopName = language === 'fa' 
      ? (shopSettings?.shopNameFa || 'Rayan Tailor Management')
      : language === 'ps' 
      ? (shopSettings?.shopNamePs || 'Rayan Tailor Management')
      : (shopSettings?.shopNameEn || 'Rayan Tailor Management');
    
    await printReceiptElement(receiptPrintRef.current, {
      title: `${shopName} - SL-${activeReceiptSale.id.slice(-6).toUpperCase()}`,
      pageFormat: shopSettings?.receiptFormat || 'thermal80',
      dir: language === 'en' ? 'ltr' : 'rtl',
      onStart: () => setIsPrintingReceipt(true),
      onComplete: () => setIsPrintingReceipt(false),
      onError: () => setIsPrintingReceipt(false)
    });
  };

  const handleDownloadReceiptPdf = async () => {
    if (!receiptPrintRef.current || !activeReceiptSale) return;
    const safeCustomerName = activeReceiptSale.customerName ? activeReceiptSale.customerName.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_') : 'Customer';
    const filename = `Retail_Receipt_SL_${activeReceiptSale.id.slice(-6).toUpperCase()}_${safeCustomerName}`;
    await downloadReceiptPdf(receiptPrintRef.current, {
      filename,
      pageFormat: 'thermal80',
      onStart: () => setIsGeneratingPdf(true),
      onComplete: () => setIsGeneratingPdf(false),
      onError: (err) => {
        console.error('Retail PDF error:', err);
        setIsGeneratingPdf(false);
        handlePrintReceipt();
      }
    });
  };

  return (
    <div className="sales-history space-y-3 pb-16">
      {returnSale && <ReturnDialog sale={returnSale} language={language} currency={currencySymbol} onUpdated={onRefund} onClose={()=>setReturnSale(null)} onReceipt={sale=>{setReturnSale(null);setActiveReceiptSale(sale)}}/>}
      {refundSale && <RefundDialog order={{...refundSale, retail:true, customerName:refundSale.customerName || '', orderNumber:'SL-'+refundSale.id.slice(-6).toUpperCase(), orderDate:refundSale.saleDate,createdAt:refundSale.saleDate}} language={language} currency={currencySymbol} onClose={()=>setRefundSale(null)} onUpdated={onRefund}/>}
      {pendingSale && !isNewSaleModalOpen && <div role="status" className="ui-panel p-3">{pendingSale.productName} × {pendingSale.quantity} · {pendingSale.totalAmount} {currencySymbol}
        <button type="button" disabled={saving} onClick={()=>submitCheckout(pendingSale)}>{language==='en'?'Retry sale':language==='fa'?'تلاش دوباره':'بیا هڅه'}</button>{saleError && <p>{saleError}</p>}</div>}
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-surface p-5 rounded-2xl border border-line shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-ink tracking-tight flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <TrendingUp className="w-5 h-5 stroke-[2.5]" />
            </div>
            <span>{t.salesHistory || (language === 'fa' ? 'تاریخچه فروشات' : 'Sales History')}</span>
          </h1>

        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {onNavigateToProducts && (
            <button
              onClick={onNavigateToProducts}
              className="ui-button ui-button--secondary flex-1 sm:flex-none flex items-center justify-center gap-2 px-3.5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold transition cursor-pointer border border-stone-200"
            >
              <ShoppingBag className="w-4 h-4 text-stone-600" />
              <span>{t.productsInventory || (language === 'fa' ? 'موجودی اجناس' : 'Products Inventory')}</span>
            </button>
          )}

          <button
            onClick={() => handleOpenNewSaleModal()}
            disabled={!!pendingSale || saving}
            id="btn-make-new-sale"
            className="ui-button ui-button--primary flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-xl text-xs font-black shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{t.newSale || (language === 'fa' ? 'ثبت فروش جدید' : 'Make a New Sale')}</span>
          </button>
        </div>
      </div>

      <section className="orders-tools compact-tools" aria-label={t.filter}>
        <CompactFilters language={language} search={searchTerm} onSearch={setSearchTerm}
          placeholder={local('Product, name or phone','جنس، نام یا تلفن','توکی، نوم یا تلیفون')}
          count={[categoryFilter,dateFilter,payment].filter(value=>value!=='all').length}
          reset={()=>{setCategoryFilter('all');setDateFilter('all');setPayment('all')}}>
          <label>{t.category}
            <select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}>
              <option value="all">{t.all}</option>
              {[...new Set([...categories.map(c=>c.name),...sales.map(s=>s.category)])].filter(Boolean).map(name=>
                <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label>{t.date}
            <select value={dateFilter} onChange={e=>setDateFilter(e.target.value as typeof dateFilter)}>
              <option value="all">{t.all}</option>
              <option value="today">{local('Today','امروز','نن')}</option>
              <option value="7days">{local('Last 7 days','۷ روز اخیر','تېرې ۷ ورځې')}</option>
              <option value="month">{local('This month','این ماه','دا میاشت')}</option>
            </select>
          </label>
          <label>{t.paymentStatus}
            <select value={payment} onChange={e=>setPayment(e.target.value)}>
              <option value="all">{t.all}</option>
              <option value="paid">{t.paid}</option>
              <option value="balance">{t.balanceRemaining}</option>
            </select>
          </label>
        </CompactFilters>
      </section>
      {/* 2. Top Analytics Metrics Cards */}
      <div className="sales-totals grid grid-cols-2 lg:grid-cols-4 gap-2">
        {/* Total Sales Revenue */}
        <div className="ui-summary tone-blue bg-surface p-4 rounded-2xl border border-line shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
              {local('Sales revenue','مجموع عواید فروش','د پلور عواید')}
            </span>
            <span className="text-xl sm:text-2xl font-black text-ink font-mono mt-1 block">
              {analytics.totalRevenue.toLocaleString('en-US')}{' '}
              <span className="text-xs font-normal text-stone-500">{currencySymbol}</span>
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Total Net Profit */}
        <div className="ui-summary tone-sage bg-surface p-4 rounded-2xl border border-line shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
              {local('Net sales profit','مجموع مفاد خالص','د پلور خالصه ګټه')}
            </span>
            <span className="text-xl sm:text-2xl font-black text-emerald-600 font-mono mt-1 block">
              +{analytics.totalProfit.toLocaleString('en-US')}{' '}
              <span className="text-xs font-normal text-emerald-700">{currencySymbol}</span>
            </span>
            <span className="text-[10px] text-emerald-700 font-bold block mt-0.5">
              {analytics.profitMargin}% {local('Profit margin','حاشیه مفاد','د ګټې سلنه')}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Total Units Sold */}
        <div className="ui-summary tone-violet bg-surface p-4 rounded-2xl border border-line shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
              {language === 'fa' ? 'اجناس فروخته شده' : language === 'ps' ? 'پلورل شوي توکي' : 'Items Sold'}
            </span>
            <span className="text-xl sm:text-2xl font-black text-ink font-mono mt-1 block">
              {analytics.totalUnitsSold}{' '}
              <span className="text-xs font-normal text-stone-500">{t.units || 'units'}</span>
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-accent-hover">
            <Package className="w-5 h-5" />
          </div>
        </div>

        {/* Total Transactions */}
        <div className="ui-summary tone-clay bg-surface p-4 rounded-2xl border border-line shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
              {language === 'fa' ? 'تعداد معاملات' : language === 'ps' ? 'د راکړو ورکړو شمیر' : 'Transactions'}
            </span>
            <span className="text-xl sm:text-2xl font-black text-ink font-mono mt-1 block">
              {analytics.totalTransactions}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
            <FileText className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 4. Sales History Table */}
      {filteredSales.length === 0 ? (
        <div className="bg-surface rounded-2xl border border-line p-12 text-center shadow-xs">
          <TrendingUp className="w-12 h-12 text-stone-300 mx-auto mb-3" />
          <h3 className="font-extrabold text-stone-800 text-sm">
            {local('No matching sales','فروشی یافت نشد','پلور ونه موندل شو')}
          </h3>
          <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
            {language === 'fa' 
              ? 'هنوز معامله یا فروشی در این فیلتر ثبت نشده است. با دکمه بالا اولین فروش را ثبت نمایید.' 
              : language==='ps' ? 'د ټاکلو شرطونو سره سم پلور ونه موندل شو.' : 'No sales found matching your filter criteria. Click "Make a New Sale" to record a transaction.'}
          </p>
          <button
            onClick={() => handleOpenNewSaleModal()}
            className="ui-button ui-button--primary mt-4 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{t.newSale || (language === 'fa' ? 'ثبت فروش جدید' : 'Make a New Sale')}</span>
          </button>
        </div>
      ) : (
        <div className="ui-panel ui-data-list tone-sage bg-surface rounded-2xl border border-line shadow-xs overflow-hidden">
          {/* Header for large screens */}
          <div className="ui-list-heading hidden lg:grid grid-cols-12 gap-3 px-5 py-3 bg-stone-50 text-[11px] font-bold text-stone-500 uppercase tracking-wider border-b border-stone-200">
            <div className="col-span-3">{language === 'fa' ? 'جنس و کتگوری' : language==='ps'?'توکی او کټګوري':'Product & Category'}</div>
            <div className="col-span-2">{language === 'fa' ? 'تاریخ و زمان' : language==='ps'?'نېټه او وخت':'Date & Time'}</div>
            <div className="col-span-2">{t.customer || 'Customer'}</div>
            <div className="col-span-1 text-center">{t.quantity || 'Qty'}</div>
            <div className="col-span-2 text-start">{t.sellingPrice || 'Sell Price'} / {t.totalAmount || 'Total'}</div>
            <div className="col-span-2 text-end">{t.profit || 'Profit'} / {t.actions || 'Actions'}</div>
          </div>

          <div className="divide-y divide-stone-150">
            {filteredSales.map(sale => {
              const saleDateObj = new Date(sale.saleDate);
              const formattedDate = !isNaN(saleDateObj.getTime())
                ? saleDateObj.toLocaleDateString(language === 'fa' ? 'fa-AF-u-nu-latn' : language === 'ps' ? 'ps-AF-u-nu-latn' : 'en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })
                : sale.saleDate;

              const formattedTime = !isNaN(saleDateObj.getTime())
                ? saleDateObj.toLocaleTimeString(undefined, { numberingSystem: 'latn', hour: '2-digit', minute: '2-digit' })
                : '';

              const isProfitable = (Number(sale.profit) || 0) >= 0;

              return (
                <div
                  key={sale.id}
                  id={`sale-row-${sale.id}`}
                  className="ui-list-row p-4 lg:px-5 lg:py-3.5 hover:bg-stone-50/80 transition-colors flex flex-col lg:grid lg:grid-cols-12 gap-3 items-start lg:items-center"
                >
                  {/* 1. Product Info */}
                  <div className="w-full lg:col-span-3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                      {getCategoryIcon(sale.category)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-stone-100 text-stone-700">
                          {sale.category}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-xs sm:text-sm text-ink leading-tight truncate">
                        {sale.productName}
                      </h4>
                      {sale.notes && (
                        <p className="text-[11px] text-stone-500 italic truncate max-w-[200px]" title={sale.notes}>
                          {sale.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 2. Date & Time */}
                  <div className="w-full lg:col-span-2 text-xs">
                    <span className="text-[10px] text-stone-400 block lg:hidden">{t.date || 'Date'}:</span>
                    <div className="font-medium text-stone-800 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      <span>{formattedDate}</span>
                    </div>
                    {formattedTime && (
                      <span className="text-[10px] text-stone-500 font-mono block ms-5">
                        {formattedTime}
                      </span>
                    )}
                  </div>

                  {/* 3. Customer */}
                  <div className="w-full lg:col-span-2 text-xs">
                    <span className="text-[10px] text-stone-400 block lg:hidden">{t.customer || 'Customer'}:</span>
                    {sale.customerName ? (
                      <div>
                        <span className="font-bold text-ink block">{sale.customerName}</span>
                        {sale.customerPhone && (
                          <span className="text-[11px] text-stone-500 font-mono flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-stone-400" />
                            <span>{normalizeDigits(sale.customerPhone)}</span>
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-stone-400 italic text-[11px]">
                        {local('Walk-in customer','مشتری نقدی','نغدي پېرودونکی')}
                      </span>
                    )}
                  </div>

                  {/* 4. Quantity */}
                  <div className="w-full lg:col-span-1 text-xs lg:text-center">
                    <span className="text-[10px] text-stone-400 inline-block lg:hidden me-2">{t.quantity || 'Qty'}:</span>
                    <span className="font-mono font-black text-sm text-ink bg-stone-100 px-2 py-0.5 rounded-md">
                      {sale.quantity}{!!sale.itemReturns?.length && <small className="block text-amber-900">{local('Returned','مرجوعی','بېرته سپارل')} · {sale.itemReturns.reduce((n,r)=>n+r.quantity,0)}</small>}
                    </span>
                  </div>

                  {/* 5. Pricing & Total */}
                  <div className="w-full lg:col-span-2 text-xs">
                    <div className="flex items-center justify-between lg:block">
                      <span className="text-[10px] text-stone-400 block lg:hidden">{t.totalAmount || 'Total'}:</span>
                      <div>
                        <span className="font-mono font-black text-sm text-ink">
                          {Number(sale.totalAmount).toLocaleString('en-US')} <span className="text-[10px] font-normal text-stone-500">{currencySymbol}</span>
                        </span>
                        <div className="text-[10px] text-stone-500 font-mono mt-0.5">
                          @ {Number(sale.sellingPrice).toLocaleString('en-US')} {currencySymbol}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 6. Net Profit & Print Receipt Action */}
                  <div className="w-full lg:col-span-2 row-action-group flex flex-wrap items-center justify-between lg:justify-end gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-stone-100">
                    <div className="text-start lg:text-end">
                      <span className={`inline-block font-mono font-bold text-xs px-2 py-0.5 rounded-full ${
                        isProfitable ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {sale.profit == null || !Number.isFinite(Number(sale.profit)) ? '—' : (isProfitable ? '+' : '') + Number(sale.profit).toLocaleString('en-US') + ' ' + currencySymbol}
                      </span>
                      <span className="text-[10px] text-stone-400 block mt-0.5">
                        {local('Net profit','مفاد خالص','خالصه ګټه')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {sale.quantity>0 && <button type="button" className="rounded-lg bg-teal-100 px-2 py-2 text-xs font-bold text-teal-950" onClick={()=>setReturnSale(sale)}>{local('Return','مرجوعی','بېرته سپارل')}</button>}
                      {sale.paidAmount>0 && sale.customerName?.trim() && <button type="button" className="rounded-lg bg-amber-100 px-2 py-2 text-xs font-bold text-amber-950" onClick={()=>setRefundSale(sale)}>{language==='fa'?'بازپرداخت':language==='ps'?'بېرته ورکړه':'Refund'}</button>}
                      <button onClick={(e) => handleQuickPrint(sale, e)}
                        disabled={isPrintingReceipt && quickPrintSale?.id === sale.id}
                        title={language === 'fa' ? 'چاپ سریع رسید (مستقیم)' : language === 'ps' ? 'د بِل سملاسي چاپ' : 'Quick Print Receipt'}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-accent hover:bg-accent-hover text-white text-[11px] font-black rounded-lg transition cursor-pointer shadow-xs disabled:opacity-50 shrink-0"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          {isPrintingReceipt && quickPrintSale?.id === sale.id 
                            ? '...' 
                            : (language === 'fa' ? 'چاپ رسید' : language === 'ps' ? 'چاپ' : 'Print')}
                        </span>
                      </button>
                      <button
                        onClick={() => setActiveReceiptSale(sale)}
                        title={language === 'fa' ? 'مشاهده و چاپ کامل رسید' : 'View Receipt Modal'}
                        className="ui-icon-button p-1.5 text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-lg transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. MODAL: Make a New Sale */}
      {isNewSaleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-surface w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[calc(100dvh-1rem)] sm:max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-stone-100 bg-emerald-50 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 stroke-[3]" />
                </div>
                <div>
                  <h2 className="font-black text-base text-ink">
                    {t.newSale || (language === 'fa' ? 'ثبت فروش جدید' : 'Make a New Sale')}
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    {language === 'fa' 
                      ? 'انتخاب جنس، تعیین قیمت فروش برای این معامله و ثبت فروش' 
                      : 'Select product, set selling price for this deal, and log sale'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsNewSaleModalOpen(false)}
                className="p-1.5 text-stone-500 hover:text-stone-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body Form */}
            {pendingSale && <div role="status" className="p-4">{pendingSale.productName} × {pendingSale.quantity} · {pendingSale.totalAmount} {currencySymbol}
              {saleError && <p role="alert">{saleError}</p>}
              <button type="button" disabled={saving} onClick={()=>submitCheckout(pendingSale)}>{language==='en'?'Retry sale':language==='fa'?'تلاش دوباره':'بیا هڅه'}</button>
            </div>}
            <form hidden={!!pendingSale} onSubmit={pendingSale ? e=>{e.preventDefault();submitCheckout(pendingSale);} : handleSubmitNewSale} className="shop-form shop-form--sale p-4 sm:p-6 space-y-4 overflow-y-auto">
              {saleError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{saleError}</span>
                </div>
              )}

              {/* Product Selection */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {t.selectProduct || (language === 'fa' ? 'انتخاب جنس از گدام' : 'Select Product from Inventory')} *
                </label>

                {/* Search / Filter product in dropdown */}
                <div className="space-y-2">
                  <input
                    type="text"
                    value={productSearchQuery}
                    onChange={e => setProductSearchQuery(e.target.value)}
                    placeholder={language === 'fa' ? 'جستجوی نام جنس یا کد...' : language === 'ps' ? 'د توکو نوم یا کوډ وپلټئ...' : 'Filter products list...'}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium focus:bg-surface outline-hidden"
                  />

                  <select
                    value={selectedProductId}
                    onChange={e => handleSelectProduct(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-ink outline-hidden cursor-pointer focus:bg-surface focus:border-emerald-600"
                  >
                    <option value="" disabled>
                      {language === 'fa' ? '-- انتخاب محصول --' : '-- Choose a Product --'}
                    </option>
                    {productOptions.map(p => {
                      const stock = Number(p.stockQuantity) || 0;
                      return (
                        <option key={p.id} value={p.id} disabled={stock <= 0}>
                          {p.name} [{p.category}] - {language === 'fa' ? 'موجودی' : 'Stock'}: {stock} {t.units || 'units'} {stock <= 0 ? '❌ (تمام شده)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Quantity & Selling Price Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Quantity */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t.quantityToSell || (language === 'fa' ? 'تعداد فروش' : 'Quantity')} *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={selectedProduct ? selectedProduct.stockQuantity : 999}
                    required
                    value={quantityInput}
                    onChange={e => setQuantity(e.target.value === '' ? '' : e.target.valueAsNumber)}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold text-ink focus:bg-surface focus:border-emerald-600 outline-hidden"
                  />
                </div>

                {/* Selling Price */}
                <div>
                  <label className="block text-xs font-extrabold text-emerald-800 mb-1">
                    {t.sellingPrice || 'Selling Price'} ({currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={sellingPriceInput}
                    onChange={e => {
                      const val = e.target.value;
                      setSellingPrice(val === '' ? '' : e.target.valueAsNumber);
                    }}
                    className="w-full px-3.5 py-2.5 bg-emerald-50/40 border-2 border-emerald-500 rounded-xl text-sm font-mono font-black text-ink focus:bg-surface focus:border-emerald-600 outline-hidden"
                  />
                </div>
              </div>

              <div className="sale-payment-grid">
                <label>{t.paidAmount} ({currencySymbol})
                  <input type="number" min="0" max={quantity * sellingPrice} step="any"
                    required value={paidAmountInput} onChange={event => setPaidAmount(event.target.value === '' ? '' : event.target.valueAsNumber)} />
                </label>
                <dl>
                  <div><dt>{t.totalAmount}</dt><dd>{(quantity * sellingPrice).toLocaleString()} {currencySymbol}</dd></div>
                  <div><dt>{t.balanceRemaining}</dt><dd>{Math.max(0, quantity * sellingPrice - paidAmount).toLocaleString()} {currencySymbol}</dd></div>
                </dl>
              </div>

              {/* Customer Selector / Creator */}
              <div className="space-y-2 pt-1 border-t border-stone-100">
                  <label className="block text-xs font-bold text-stone-700">
                  {t.customer} {quantity * sellingPrice > paidAmount ? '*' : ''}
                </label>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input list="sale-customers" aria-label={t.customer} className="w-full rounded-xl border p-2" value={selectedCustomerId ? customers.find(c=>c.id===selectedCustomerId)?.name || '' : customCustomerName}
                    placeholder={t.search} onChange={e=>{
                      const value=e.target.value;
                      const match=customers.find(c=>value===[c.name,c.phone,c.id].filter(Boolean).join(' · '));
                      setSelectedCustomerId(match?.id || '');
                      setCustomCustomerName(match?.name || value);
                      if(match || selectedCustomerId) setCustomCustomerPhone(match?.phone || '');
                    }}/>
                  <datalist id="sale-customers">{customers.map(c=><option key={c.id} value={[c.name,c.phone,c.id].filter(Boolean).join(' · ')}>{c.name} {c.phone}</option>)}</datalist>
                </div>

                {!selectedCustomerId && (
                  <input
                    type="text"
                    value={customCustomerPhone}
                    onChange={e => setCustomCustomerPhone(e.target.value)}
                    placeholder={language === 'fa' ? 'شماره تماس مشتری...' : 'Customer phone...'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-surface outline-hidden"
                  />
                )}
              </div>

              <details className="form-details">
                <summary>{t.optional} · {t.paymentMethod}</summary>
              {/* Payment Method & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t.paymentMethod || 'Payment Method'}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-ink outline-hidden cursor-pointer"
                  >
                    <option value="cash">{t.cashPayment || 'Cash (نقدی)'}</option>
                    <option value="card">{t.bankTransfer || 'Card / Bank (حساب بانکی)'}</option>
                    <option value="credit">{t.creditPayment || 'Credit / Hawala (حواله / نسیه)'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t.notes || 'Notes'}
                  </label>
                  <input
                    type="text"
                    value={saleNotes}
                    onChange={e => setSaleNotes(e.target.value)}
                    placeholder="e.g. رنگ، سایز، یا تخفیف ویژه..."
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-surface outline-hidden"
                  />
                </div>
              </div>

              </details>

              {/* Modal Action Buttons */}
              <div className="form-actions">
                <button
                  type="button"
                  onClick={() => setIsNewSaleModalOpen(false)}
                  className="ui-button ui-button--secondary px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {t.cancel || 'Cancel'}
                </button>
                <button
                  formNoValidate={!!pendingSale} disabled={saving}
                  type="submit"
                  className="ui-button ui-button--primary px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-sm transition cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>{t.confirmSale || (language === 'fa' ? 'تایید و ثبت فروش' : 'Confirm Sale')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. MODAL: Printable Receipt Slip for Sale */}
      {activeReceiptSale && (
        <div id="retail-receipt-modal" className="print-modal-container fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="retail-receipt-container bg-surface w-full max-w-sm rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-stone-100 bg-stone-50 no-print">
              <h3 className="font-extrabold text-sm text-ink flex items-center gap-1.5">
                <Printer className="w-4 h-4 text-accent-hover" />
                <span>{t.receipt || (language === 'fa' ? 'بل فروش جنس' : 'Sales Receipt')}</span>
              </h3>
              <button
                onClick={() => setActiveReceiptSale(null)}
                className="p-1 text-stone-500 hover:text-stone-800 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Printable Receipt Paper */}
            <div 
              id="printable-retail-slip" 
              ref={receiptPrintRef} 
              dir={language === 'en' ? 'ltr' : 'rtl'}
              className="p-3 bg-white font-mono text-xs text-stone-950 border-2 border-stone-950"
              style={{ width: '340px', maxWidth: '100%', margin: '0 auto', boxSizing: 'border-box' }}
            >
              {/* Top Header */}
              <div className="text-center pb-2 border-b-2 border-stone-950">
                {shopSettings?.receiptShowLogo !== false && (
                  <img
                    src={shopSettings?.logoUrl || '/rayan-logo.jpg'}
                    alt="Shop Logo"
                    className="mx-auto h-12 w-12 object-contain mb-1"
                  />
                )}
                <h2 className="font-black text-sm text-stone-950 font-serif leading-tight break-all">
                  {language === 'fa' 
                    ? (shopSettings?.shopNameFa || 'Rayan Tailor Management')
                    : language === 'ps' 
                    ? (shopSettings?.shopNamePs || 'Rayan Tailor Management')
                    : (shopSettings?.shopNameEn || 'Rayan Tailor Management')}
                </h2>
                <p className="text-[10px] text-stone-600 mt-0.5">
                  {language === 'fa' 
                    ? (shopSettings?.addressFa || '') 
                    : language === 'ps' 
                    ? (shopSettings?.addressPs || '') 
                    : (shopSettings?.addressEn || '')}
                </p>
                <div className="flex justify-center gap-2 text-[10px] text-stone-700 font-mono mt-0.5 font-bold">
                  <span>📞 {shopSettings?.phone1 || ''}</span>
                  {shopSettings?.whatsapp && <span>💬 {shopSettings?.whatsapp}</span>}
                </div>
                <div className="text-[10px] uppercase bg-stone-100 border border-stone-950 py-0.5 mt-1.5 font-black tracking-widest text-stone-900">
                  {language === 'fa' ? 'رسید فروش پرچون' : language === 'ps' ? 'د پرچون پلور بِل' : 'RETAIL SALES RECEIPT'}
                </div>
              </div>

              {/* Order Info Table */}
              <div className="border-2 border-stone-950 my-1.5 bg-white text-xs">
                <div className="flex border-b border-stone-950">
                  <div className="w-1/2 p-1.5 border-r border-stone-950 flex items-center justify-between">
                    <span className="text-stone-600 text-[10px]">{language === 'fa' ? 'شماره بِل:' : 'Receipt #:'}</span>
                    <span className="font-black font-mono text-stone-950 text-xs">SL-{activeReceiptSale.id.slice(-6).toUpperCase()}</span>
                  </div>
                  <div className="w-1/2 p-1.5 flex items-center justify-between">
                    <span className="text-stone-600 text-[10px]">{language === 'fa' ? 'تاریخ:' : 'Date:'}</span>
                    <span className="font-mono text-stone-950 text-[10px]">{new Date(activeReceiptSale.saleDate).toLocaleDateString(undefined, { numberingSystem: 'latn' })}</span>
                  </div>
                </div>
                {activeReceiptSale.customerName && (
                  <div className="p-1.5 flex items-center justify-between bg-stone-50">
                    <span className="text-stone-600 text-[10px]">{language === 'fa' ? 'مشتری:' : 'Customer:'}</span>
                    <span className="font-black text-stone-950 text-xs">{activeReceiptSale.customerName}</span>
                  </div>
                )}
              </div>

              {/* Items Table with Complete 4-Sided Borders */}
              <div className="border-2 border-stone-950 my-1.5 bg-white">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-stone-100 border-b-2 border-stone-950 text-[10px] font-black text-stone-950">
                      <th className="p-1.5 text-start border-r border-stone-950 w-6/12">{language === 'fa' ? 'شرح جنس' : 'Item'}</th>
                      <th className="p-1.5 text-center border-r border-stone-950 w-2/12">{language === 'fa' ? 'تعداد' : 'Qty'}</th>
                      <th className="p-1.5 text-end w-4/12">{language === 'fa' ? 'مجموع' : 'Total'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-stone-950">
                      <td className="p-1.5 text-start font-bold text-stone-950 border-r border-stone-950 align-top">
                        <div className="leading-tight">{activeReceiptSale.productName}</div>
                        <div className="text-[9px] text-stone-500 font-normal mt-0.5 font-mono">
                          @{Number(activeReceiptSale.sellingPrice).toLocaleString('en-US')} {currencySymbol}
                        </div>
                      </td>
                      <td className="p-1.5 text-center font-mono font-black text-stone-950 border-r border-stone-950 align-top">
                        {activeReceiptSale.quantity}
                      </td>
                      <td className="p-1.5 text-end font-mono font-black text-stone-950 align-top text-xs whitespace-nowrap">
                        {Number(activeReceiptSale.totalAmount).toLocaleString('en-US')} {currencySymbol}
                      </td>
                    </tr>
                    {activeReceiptSale.notes && (
                      <tr>
                        <td colSpan={3} className="p-1.5 bg-stone-50 text-[10px] text-stone-800 italic">
                          <span className="font-bold text-stone-900 not-italic">Note:</span> {activeReceiptSale.notes}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="text-xs text-black">{t.paidAmount} <bdi>{activeReceiptSale.paidAmount ?? activeReceiptSale.totalAmount} {currencySymbol}</bdi> · {t.balanceRemaining} <bdi>{activeReceiptSale.balanceAmount ?? 0} {currencySymbol}</bdi>
              <ReturnHistory sale={activeReceiptSale} language={language} currency={currencySymbol}/><RefundHistory refunds={activeReceiptSale.refunds} language={language} currency={currencySymbol}/></div>
              <div className="border-2 border-stone-950 my-1.5 bg-white">
                <div className="flex bg-stone-50">
                  <div className="w-1/2 p-1.5 border-r border-stone-950 flex items-center justify-between">
                    <span className="text-[10px] text-stone-600 font-bold uppercase">{language === 'fa' ? 'روش پرداخت:' : 'Payment:'}</span>
                    <span className="font-black text-stone-950 text-xs uppercase">{activeReceiptSale.paymentMethod || 'CASH'}</span>
                  </div>
                  <div className="w-1/2 p-1.5 flex items-center justify-between bg-stone-100">
                    <span className="text-[10px] text-stone-950 font-black uppercase">{language === 'fa' ? 'مجموع کل:' : 'TOTAL:'}</span>
                    <span className="font-mono font-black text-sm text-stone-950 whitespace-nowrap">{Number(activeReceiptSale.totalAmount).toLocaleString('en-US')} {currencySymbol}</span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="text-center text-[10px] text-stone-600 pt-2 border-t border-dashed border-stone-400">
                <p>{shopSettings?.receiptFooterFa || 'تشکر از انتخاب و خرید شما! اجناس تا 3 روز قابل تعویض می‌باشد.'}</p>
                <a href="https://rayan-tech-solution.tech" target="_blank" rel="noreferrer" className="mt-1 inline-block text-[8px] text-stone-400 underline">
                  Developed by: Rayan Tech solution
                </a>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-stone-50 flex items-center justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => setActiveReceiptSale(null)}
                className="ui-button ui-button--secondary px-3.5 py-2 bg-stone-200 hover:bg-stone-300 text-stone-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                {t.close || 'Close'}
              </button>
              <button
                type="button"
                onClick={handleDownloadReceiptPdf}
                disabled={isGeneratingPdf}
                className="ui-icon-button px-3.5 py-2 bg-surface hover:bg-stone-100 border border-stone-300 text-stone-700 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                title="Download PDF"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isGeneratingPdf ? '...' : 'PDF'}</span>
              </button>
              <button
                type="button"
                onClick={handlePrintReceipt}
                disabled={isPrintingReceipt}
                className="ui-button ui-button--primary px-5 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-black shadow-xs transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                <span>{isPrintingReceipt ? t.loading : (t.print || 'Print Receipt')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Hidden Quick Print Container (For 1-click Direct Print from List) */}
      {quickPrintSale && (
        <div style={{ position: 'fixed', left: '-9999px', top: '0', opacity: 0, pointerEvents: 'none' }}>
          <div
            ref={quickPrintRef}
            id="printable-quick-retail-slip"
            dir={language === 'en' ? 'ltr' : 'rtl'}
            className="p-3 bg-white font-mono text-xs text-stone-950 border-2 border-stone-950"
            style={{ width: '340px', maxWidth: '100%', boxSizing: 'border-box' }}
          >
            <div className="text-center pb-2 border-b-2 border-stone-950">
              {shopSettings?.receiptShowLogo !== false && (
                <img
                  src={shopSettings?.logoUrl || '/rayan-logo.jpg'}
                  alt="Shop Logo"
                  className="mx-auto h-12 w-12 object-contain mb-1"
                />
              )}
              <h2 className="font-black text-sm text-stone-950 font-serif leading-tight break-all">
                {language === 'fa' 
                  ? (shopSettings?.shopNameFa || 'Rayan Tailor Management')
                  : language === 'ps' 
                  ? (shopSettings?.shopNamePs || 'Rayan Tailor Management')
                  : (shopSettings?.shopNameEn || 'Rayan Tailor Management')}
              </h2>
              <p className="text-[10px] text-stone-600 mt-0.5">
                {language === 'fa' 
                  ? (shopSettings?.addressFa || '') 
                  : language === 'ps' 
                  ? (shopSettings?.addressPs || '') 
                  : (shopSettings?.addressEn || '')}
              </p>
              <div className="flex justify-center gap-2 text-[10px] text-stone-700 font-mono mt-0.5 font-bold">
                <span>📞 {shopSettings?.phone1 || ''}</span>
                {shopSettings?.whatsapp && <span>💬 {shopSettings?.whatsapp}</span>}
              </div>
              <div className="text-[10px] uppercase bg-stone-100 border border-stone-950 py-0.5 mt-1.5 font-black tracking-widest text-stone-900">
                {language === 'fa' ? 'رسید فروش پرچون' : language === 'ps' ? 'د پرچون پلور بِل' : 'RETAIL SALES RECEIPT'}
              </div>
            </div>

            {/* Order Info Table */}
            <div className="border-2 border-stone-950 my-1.5 bg-white text-xs">
              <div className="flex border-b border-stone-950">
                <div className="w-1/2 p-1.5 border-r border-stone-950 flex items-center justify-between">
                  <span className="text-stone-600 text-[10px]">{language === 'fa' ? 'شماره بِل:' : 'Receipt #:'}</span>
                  <span className="font-black font-mono text-stone-950 text-xs">SL-{quickPrintSale.id.slice(-6).toUpperCase()}</span>
                </div>
                <div className="w-1/2 p-1.5 flex items-center justify-between">
                  <span className="text-stone-600 text-[10px]">{language === 'fa' ? 'تاریخ:' : 'Date:'}</span>
                  <span className="font-mono text-stone-950 text-[10px]">{new Date(quickPrintSale.saleDate).toLocaleDateString(undefined, { numberingSystem: 'latn' })}</span>
                </div>
              </div>
              {quickPrintSale.customerName && (
                <div className="p-1.5 flex items-center justify-between bg-stone-50">
                  <span className="text-stone-600 text-[10px]">{language === 'fa' ? 'مشتری:' : 'Customer:'}</span>
                  <span className="font-black text-stone-950 text-xs">{quickPrintSale.customerName}</span>
                </div>
              )}
            </div>

            {/* Items Table with Complete 4-Sided Borders */}
            <div className="border-2 border-stone-950 my-1.5 bg-white">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-stone-100 border-b-2 border-stone-950 text-[10px] font-black text-stone-950">
                    <th className="p-1.5 text-start border-r border-stone-950 w-6/12">{language === 'fa' ? 'شرح جنس' : 'Item'}</th>
                    <th className="p-1.5 text-center border-r border-stone-950 w-2/12">{language === 'fa' ? 'تعداد' : 'Qty'}</th>
                    <th className="p-1.5 text-end w-4/12">{language === 'fa' ? 'مجموع' : 'Total'}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-stone-950">
                    <td className="p-1.5 text-start font-bold text-stone-950 border-r border-stone-950 align-top">
                      <div className="leading-tight">{quickPrintSale.productName}</div>
                      <div className="text-[9px] text-stone-500 font-normal mt-0.5 font-mono">
                        @{Number(quickPrintSale.sellingPrice).toLocaleString('en-US')} {currencySymbol}
                      </div>
                    </td>
                    <td className="p-1.5 text-center font-mono font-black text-stone-950 border-r border-stone-950 align-top">
                      {quickPrintSale.quantity}
                    </td>
                    <td className="p-1.5 text-end font-mono font-black text-stone-950 align-top text-xs whitespace-nowrap">
                      {Number(quickPrintSale.totalAmount).toLocaleString('en-US')} {currencySymbol}
                    </td>
                  </tr>
                  {quickPrintSale.notes && (
                    <tr>
                      <td colSpan={3} className="p-1.5 bg-stone-50 text-[10px] text-stone-800 italic">
                        <span className="font-bold text-stone-900 not-italic">Note:</span> {quickPrintSale.notes}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="text-xs text-black">{t.paidAmount} <bdi>{quickPrintSale.paidAmount ?? quickPrintSale.totalAmount} {currencySymbol}</bdi> · {t.balanceRemaining} <bdi>{quickPrintSale.balanceAmount ?? 0} {currencySymbol}</bdi>
              <ReturnHistory sale={quickPrintSale} language={language} currency={currencySymbol}/><RefundHistory refunds={quickPrintSale.refunds} language={language} currency={currencySymbol}/></div>
            <div className="border-2 border-stone-950 my-1.5 bg-white">
              <div className="flex bg-stone-50">
                <div className="w-1/2 p-1.5 border-r border-stone-950 flex items-center justify-between">
                  <span className="text-[10px] text-stone-600 font-bold uppercase">{language === 'fa' ? 'روش پرداخت:' : 'Payment:'}</span>
                  <span className="font-black text-stone-950 text-xs uppercase">{quickPrintSale.paymentMethod || 'CASH'}</span>
                </div>
                <div className="w-1/2 p-1.5 flex items-center justify-between bg-stone-100">
                  <span className="text-[10px] text-stone-950 font-black uppercase">{language === 'fa' ? 'مجموع کل:' : 'TOTAL:'}</span>
                  <span className="font-mono font-black text-sm text-stone-950 whitespace-nowrap">{Number(quickPrintSale.totalAmount).toLocaleString('en-US')} {currencySymbol}</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center text-[10px] text-stone-600 pt-2 border-t border-dashed border-stone-400">
              <p>{shopSettings?.receiptFooterFa || 'تشکر از انتخاب و خرید شما! اجناس تا 3 روز قابل تعویض می‌باشد.'}</p>
              <a href="https://rayan-tech-solution.tech" target="_blank" rel="noreferrer" className="mt-1 inline-block text-[8px] text-stone-400 underline">
                Developed by: Rayan Tech solution
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
