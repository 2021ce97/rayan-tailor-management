import {fabricProduct} from './lib/stock';
import {DailyBackup} from './components/backup/DailyBackup';
import StockAlerts from './components/shared/StockAlerts';
import type {StockFilter} from './lib/stock';
import { confirmRemoval } from './lib/confirmRemoval';
import { listOrderDrafts, removeOrderDraft, type OrderDraft } from './lib/orderDrafts';
import React, { lazy, Suspense, useState, useEffect, useMemo } from 'react';
import { 
  Order, 
  Customer, 
  MeasurementField, 
  DesignCategory, 
  ShopSettings, 
  Language,
  Fabric,
  Product,
  ProductCategory,
  ProductSale,
  Expense
} from './types';
import { storageService } from './services/storage';
import { Navbar } from './components/navigation/Navbar';
import { ShopHome, MainNavTab, SettingsSubTab } from './components/navigation/ShopHome';
import { LoginView } from './pages/LoginPage';
import { supabase } from './lib/supabase';
import { getErrorMessage } from './lib/errors';

const Overview = lazy(() => import("./pages/OverviewPage"));
const Delivery = lazy(() => import("./pages/DeliveryPage"));
const Dashboard = lazy(() => import('./pages/DashboardPage').then(module => ({ default: module.Dashboard })));
const OrderForm = lazy(() => import('./components/orders/OrderForm').then(module => ({ default: module.OrderForm })));
const CustomersView = lazy(() => import('./pages/CustomersPage').then(module => ({ default: module.CustomersView })));
const FabricsView = lazy(() => import('./pages/FabricsPage').then(module => ({ default: module.FabricsView })));
const ProductsView = lazy(() => import('./pages/ProductsPage').then(module => ({ default: module.ProductsView })));
const SalesHistoryView = lazy(() => import('./pages/SalesHistoryPage').then(module => ({ default: module.SalesHistoryView })));
const ExpensesView = lazy(() => import('./pages/ExpensesPage').then(module => ({ default: module.ExpensesView })));
const DesignSettingsView = lazy(() => import('./pages/SettingsPage').then(module => ({ default: module.DesignSettingsView })));
const ReceiptSlipModal = lazy(() => import('./components/receipts/ReceiptSlipModal').then(module => ({ default: module.ReceiptSlipModal })));
const ReportsView = lazy(() => import('./pages/ReportsPage').then(module => ({ default: module.ReportsView })));

export default function App() {
  // 1. Language State & RTL
  const [language, setLanguage] = useState<Language>(() => storageService.getLanguage());

  // 2. Authentication State
  const [currentUser, setCurrentUser] = useState<{ email: string; name: string } | null>(null);

  useEffect(() => {

    let hadStaffSession = false;
    const { data: listener } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
      if (_event === 'SIGNED_OUT' && hadStaffSession) { window.location.replace('/login'); return; }
      const user = session?.user?.app_metadata?.shop_staff === true ? session.user : null;
      hadStaffSession = Boolean(user);
      const u = user ? { email: user.email || '', name: String(user.user_metadata?.name || user.email?.split('@')[0] || 'Admin') } : null;
      setCurrentUser(u);

    });
    return () => listener?.subscription?.unsubscribe();
  }, []);

  // 3. Data State
  const [orders, setOrders] = useState<Order[]>(() => storageService.getOrders());
  const [customers, setCustomers] = useState<Customer[]>(() => storageService.getCustomers());
  const [fabrics, setFabrics] = useState<Fabric[]>(() => storageService.getFabrics());
  const [products, setProducts] = useState<Product[]>(() => storageService.getProducts());
  const [productCategories, setProductCategories] = useState<ProductCategory[]>(() => 
    storageService.getProductCategories()
  );
  const [productSales, setProductSales] = useState<ProductSale[]>(() => 
    storageService.getProductSales()
  );
  const [expenses, setExpenses] = useState<Expense[]>(() => 
    storageService.getExpenses()
  );
  const [measurementFields, setMeasurementFields] = useState<MeasurementField[]>(() => 
    storageService.getMeasurementFields()
  );
  const [designCategories, setDesignCategories] = useState<DesignCategory[]>(() => 
    storageService.getDesignCategories()
  );
  const [shopSettings, setShopSettings] = useState<ShopSettings>(() => 
    storageService.getShopSettings()
  );

  // 4. Navigation & Modal State
  const [currentTab, changeTab] = useState<MainNavTab>('home');
  const history = React.useRef<{tab:MainNavTab; subTab:SettingsSubTab}[]>([]);
  const setCurrentTab = (next: MainNavTab) => {
    if (next !== currentTab) history.current.push({tab:currentTab,subTab:settingsSubTab});
    changeTab(next);
  };
  const [globalOrderSearch, setGlobalOrderSearch] = useState('');
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>('design');
  const [dbConnected, setDbConnected] = useState<boolean>(true);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [databaseError, setDatabaseError] = useState<string | null>(null);

  const [activeDraft, setActiveDraft] = useState<OrderDraft>();
  const [draftRevision, setDraftRevision] = useState(0);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [prefilledCustomer, setPrefilledCustomer] = useState<Customer | null>(null);
  const [prefilledFabric, setPrefilledFabric] = useState<Fabric | null>(null);
  const [retailAccounts,setRetailAccounts]=useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [activeReceiptOrder, setActiveReceiptOrder] = useState<Order | null>(null);
  const [pendingSaleProduct, setPendingSaleProduct] = useState<Product | null>(null);

  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      event.preventDefault();
      setDbConnected(false);
      setDatabaseError(getErrorMessage(event.reason) || 'A Supabase operation failed.');
    };
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }, []);

  // Sync RTL and Document Language
  useEffect(() => {
    document.documentElement.dir = language === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = language === 'en' ? 'en' : language === 'fa' ? 'fa' : 'ps';
    storageService.saveLanguage(language);
  }, [language]);

  // Initial & Periodic Automatic Background Database Sync
  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    let loading = false;
    const showDatabaseError = (error: unknown) => {
      const message = getErrorMessage(error) || 'Unable to load data from Supabase.';
      setDbConnected(false);
      setDatabaseError(message);
      setDataLoading(false);
    };
    const doSync = async () => {
      if (!active || loading || document.visibilityState === 'hidden') return;
      loading = true;
      try {
        await storageService.syncFromDatabase();
        if (!active) return;
        reloadData();
        setDbConnected(true);
        setDatabaseError(null);
      } catch (error) {
        if (active) showDatabaseError(error);
      } finally {
        loading = false;
        if (active) setDataLoading(false);
      }
    };

    // Initial sync
    doSync();

    // Reconcile writes from other devices while the shop is visible.
    const syncInterval = setInterval(doSync, 60000);

    // Sync on window focus and visibility change
    const handleFocus = () => doSync();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        doSync();
      }
    };

    window.addEventListener('focus', handleFocus);
    const handleWriteError = (event: Event) => showDatabaseError((event as CustomEvent<string>).detail);
    window.addEventListener('supabase-error', handleWriteError);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      active = false;
      clearInterval(syncInterval);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('supabase-error', handleWriteError);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentUser?.email]);

  // Keyboard shortcuts (e.g. F2 for new order)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        handleStartNewOrder();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Refresh all state from storage
  const reloadData = () => {
    setOrders(storageService.getOrders());
    setCustomers(storageService.getCustomers());
    setFabrics(storageService.getFabrics());
    setProducts(storageService.getProducts());
    setProductCategories(storageService.getProductCategories());
    setProductSales(storageService.getProductSales());
    setExpenses(storageService.getExpenses());
    setMeasurementFields(storageService.getMeasurementFields());
    setDesignCategories(storageService.getDesignCategories());
    setShopSettings(storageService.getShopSettings());
  };

  const refreshOrders = () => {
    setFabrics(storageService.getFabrics());
    setOrders(storageService.getOrders());
    setCustomers(storageService.getCustomers());
  };

  // Product Inventory Handlers
  const handleAddProduct = async (prodData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => {
    const saved = await storageService.saveProductAsync(prodData);
    setProducts(storageService.getProducts());
    return saved;
  };

  const handleUpdateProduct = async (prod: Product) => {
    await storageService.saveProductAsync(prod);
    setProducts(storageService.getProducts());
  };

  const handleDeleteProduct = async (productId: string) => {
    await storageService.deleteProduct(productId);
    setProducts(storageService.getProducts());
  };

  const handleRecordProductSale = async (saleData: ProductSale) => {
    const saved = await storageService.saveProductSaleAsync(saleData);
    if(saved.customerId){
      setSelectedCustomerId(null);
      setRetailAccounts(true);
    }
    setPendingSaleProduct(null);
    setProductSales(storageService.getProductSales());
    setProducts(storageService.getProducts());
    setFabrics(storageService.getFabrics());
    setCustomers(storageService.getCustomers());
    return saved;
  };

  const handleMakeProductSale = (product: Product) => {
    setPendingSaleProduct(product);
    setCurrentTab('sales_history');
  };

  const handleAddProductCategory = async (catName: string) => {
    const saved = await storageService.saveProductCategory(catName);
    setProductCategories(storageService.getProductCategories());
    return saved;
  };

  // Switch Language
  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
  };

  // Computed currency symbol for current language
  const currencySymbol = useMemo(() => {
    if (language === 'ps') return shopSettings?.currencyPs || 'افغانۍ';
    if (language === 'fa') return shopSettings?.currencyFa || 'افغانی';
    return shopSettings?.currencySymbol || shopSettings?.currencyEn || 'AFN';
  }, [language, shopSettings]);

  // Login handler
  const handleLoginSuccess = (user: { email: string; name: string }) => {

    setCurrentUser(user);
    setDataLoading(true);
  };

  // Logout handler
  const handleSignOut = async () => {

    await supabase.auth.signOut();

    setCurrentUser(null);
  };

  // Navigation Selection Handler (from Sidebar or Navbar)
  const [inventoryFilter,setInventoryFilter]=useState<StockFilter>('all');
  const handleSelectNav = (tab: MainNavTab, subTab?: SettingsSubTab) => {
    setPendingSaleProduct(null);
    setInventoryFilter('all');
    setGlobalOrderSearch('');
    window.scrollTo(0,0);
    if (tab === 'new_order') {
      setActiveDraft(undefined);
      setEditingOrder(null);
      setPrefilledCustomer(null);
      setPrefilledFabric(null);
    }
    if (subTab) {
      setSettingsSubTab(subTab);
    }
    setCurrentTab(tab);
  };

  // Save Order Handler
  const handleSaveOrder = async (savedOrder: Order, shouldPrint: boolean) => {
    try {
      savedOrder = await storageService.saveOrderAsync(savedOrder,editingOrder??undefined);
    } catch (error) {
      if (error instanceof Error && ['RefundConflict','RefundAlreadyRecorded'].includes(error.name)) throw error;
      const detail = getErrorMessage(error);
      setNotification({ type: 'error', message: detail });
      window.setTimeout(() => setNotification(null), 8000);
      throw error;
    }
    if (currentUser) removeOrderDraft(currentUser.email, savedOrder.id);
    refreshOrders();
    setFabrics(storageService.getFabrics());
    setActiveDraft(undefined);
    setEditingOrder(null);
    setPrefilledCustomer(null);
    setPrefilledFabric(null);

    if (shouldPrint) {
      setActiveReceiptOrder(savedOrder);
    }
    setCurrentTab('dashboard');
    setNotification({
      type: 'success',
      message: language === 'fa' 
        ? `سفارش ${savedOrder.orderNumber} با موفقیت ثبت و ذخیره شد.` 
        : language === 'ps' 
        ? `فرمایش ${savedOrder.orderNumber} په بریالیتوب خوندي شو.` 
        : `Order ${savedOrder.orderNumber} saved successfully.`,
    });
    window.setTimeout(() => setNotification(null), 5000);
  };

  // Start New Blank Order
  const handleStartNewOrder = () => {
    setActiveDraft(undefined);
    setEditingOrder(null);
    setPrefilledCustomer(null);
    setPrefilledFabric(null);
    setCurrentTab('new_order');
  };

  // Start New Order for a Specific Customer (prefilled measurements!)

  // Start New Order with a Selected Fabric from Fabric Inventory
  const handleNewOrderForFabric = (fabric: Fabric) => {
    setActiveDraft(undefined);
    setEditingOrder(null);
    setPrefilledCustomer(null);
    setPrefilledFabric(fabric);
    setCurrentTab('new_order');
  };

  // Edit Order
  const handleEditOrder = (order: Order) => {
    setActiveDraft(currentUser && listOrderDrafts(currentUser.email).find(draft => draft.orderId === order.id) || undefined);
    setEditingOrder(order);
    setPrefilledCustomer(null);
    setPrefilledFabric(null);
    setCurrentTab('new_order');
  };

  // View Receipt
  const handleViewReceipt = (order: Order) => {
    setActiveReceiptOrder(order);
  };

  // Select Customer from Dashboard
  const handleSelectCustomer = (customerId: string) => {
    setRetailAccounts(false);
    setSelectedCustomerId(customerId);
    setCurrentTab('customers');
  };

  const isRtl = language === 'fa' || language === 'ps';

  // If not logged in, display the Login View
  if (!currentUser) {
    return (
      <LoginView
        language={language}
        shopSettings={shopSettings}
        onLanguageChange={handleLanguageChange}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  if (dataLoading) {
    return <div className="min-h-screen grid place-items-center bg-canvas p-6"><div className="text-center"><div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-teal-600" /><p className="font-bold text-stone-700">Loading data from Supabase…</p></div></div>;
  }

  if (databaseError && !listOrderDrafts(currentUser.email).length && currentTab !== 'new_order') {
    return <div className="min-h-screen grid place-items-center bg-canvas p-6"><div role="alert" className="w-full max-w-lg rounded-2xl border border-rose-200 bg-surface p-6 shadow-xl"><h1 className="text-xl font-black text-rose-800">Supabase connection error</h1><p className="mt-3 break-words text-sm text-stone-700">{databaseError}</p><button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-xl bg-accent px-4 py-2.5 font-bold text-white">Retry</button></div></div>;
  }

  const draftText = (en: string, fa: string, ps: string) => language === 'en' ? en : language === 'fa' ? fa : ps;
  const unfinished = currentTab === 'home' || currentTab === 'dashboard' ? listOrderDrafts(currentUser.email) : [];
  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col font-sans selection:bg-teal-400/30">
      {notification && <div role="status" className={`fixed inset-x-3 top-3 sm:left-auto sm:right-4 sm:top-4 z-[100] sm:max-w-md rounded-xl border px-4 py-3 text-sm font-bold shadow-xl ${notification.type === 'success' ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'}`}>{notification.message}</div>}
      <div className="flex flex-col min-h-screen">        {/* Top Navbar Header */}
        <Navbar
          currentTab={currentTab}
          onBack={()=>{setGlobalOrderSearch(''); const previous=history.current.pop(); if(previous)setSettingsSubTab(previous.subTab); changeTab(previous?.tab || 'home');}}
          accounts={[...customers,...productSales.filter(s=>s.customerName || s.customerPhone).map(s=>({id:s.customerId || 'retail_'+(s.customerPhone || s.id),name:s.customerName || '',phone:s.customerPhone || ''}))]}
          onAccount={handleSelectCustomer}
          language={language}
          shopSettings={shopSettings}
          onTabChange={handleSelectNav}
          onSearchOrders={(query) => {
            setGlobalOrderSearch(query);
            if (query.trim()) setCurrentTab('dashboard');
          }}
          onLanguageChange={handleLanguageChange}
          onSignOut={handleSignOut}
          dbConnected={dbConnected}
        />

        {/* Main Content View Container */}
        <main className="rayan-workspace flex-1 min-w-0 w-full max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-3 sm:py-5">
          <DailyBackup language={language} home={currentTab==='home'} onOpen={()=>handleSelectNav('settings','backup')}/>
          {databaseError && <div role="alert" className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-amber-100 p-3 text-amber-950">
            <span className="min-w-0 break-words">{databaseError}</span>
            <button type="button" className="font-bold underline" onClick={() => window.location.reload()}>{draftText('Reconnect', 'اتصال دوباره', 'بیا نښلول')}</button>
          </div>}
          {unfinished.length > 0 && <details className="unfinished-bills" key={draftRevision} aria-label={draftText('Unfinished bills', 'بل‌های ناتمام', 'نیمګړي بلونه')}>
            <summary>{draftText('Unfinished bills', 'بل‌های ناتمام', 'نیمګړي بلونه')} <span>{unfinished.length}</span></summary>
            <ul>{unfinished.map(draft => <li key={draft.id}>
              <div><strong>{[draft.values.orderNumber, draft.values.customerName].filter(Boolean).join(' · ') || draftText('New order', 'سفارش جدید', 'نوی فرمایش')}</strong>
                <small>{new Date(draft.updatedAt).toLocaleString()}</small></div>
              <button type="button" onClick={() => {
                setEditingOrder(orders.find(order => order.id === draft.id) || null);
                setPrefilledCustomer(null); setPrefilledFabric(null);
                setActiveDraft(draft); setCurrentTab('new_order');
              }}>{draftText('Resume', 'ادامه', 'دوام')}</button>
              <button type="button" onClick={async () => {
                if (await confirmRemoval(language, [draft.values.orderNumber, draft.values.customerName, new Date(draft.updatedAt).toLocaleString()].filter(Boolean).join(' · '), draftText('Discard this unfinished bill?', 'این بل ناتمام حذف شود؟', 'دا نیمګړی بل حذف شي؟')) && removeOrderDraft(currentUser.email, draft.id)) {
                  setDraftRevision(revision => revision + 1);
                }
              }}>{draftText('Discard', 'حذف', 'حذف')}</button>
            </li>)}</ul>
          </details>}
          <Suspense fallback={<div className="grid min-h-[45vh] place-items-center"><div className="h-9 w-9 animate-spin rounded-full border-4 border-stone-200 border-t-teal-600" /></div>}>
          {currentTab === 'home' && <ShopHome language={language} name={currentUser.name} onSelect={handleSelectNav} />}
          {currentTab === 'overview' && <Overview alerts={<StockAlerts language={language} products={products}
            onSelect={(page,filter)=>{handleSelectNav(page);setInventoryFilter(filter);}}/>} orders={orders} sales={productSales} expenses={expenses} language={language} currency={currencySymbol}/>}
          {currentTab === 'delivery' && <Delivery orders={orders} language={language} currency={currencySymbol} onUpdated={refreshOrders} />}
          {currentTab === 'dashboard' && (
            <Dashboard
              orders={orders}
              globalSearchTerm={globalOrderSearch}
              shopSettings={shopSettings}
              language={language}
              onNewOrder={handleStartNewOrder}
              onEditOrder={handleEditOrder}
              onViewReceipt={handleViewReceipt}
              onSelectCustomer={handleSelectCustomer}
              onOrderUpdated={() => { refreshOrders(); setProductSales(storageService.getProductSales()); }}
            />
          )}

          {currentTab === 'new_order' && (
            <OrderForm
              onCustomerUpdated={()=>setCustomers(storageService.getCustomers())}
              key={activeDraft?.id || editingOrder?.id || prefilledCustomer?.id || prefilledFabric?.id || currentUser.email}
              draft={activeDraft}
              draftOwner={currentUser.email}
              initialOrder={editingOrder}
              orders={orders}
              prefilledCustomer={prefilledCustomer}
              prefilledFabric={prefilledFabric}
              measurementFields={measurementFields}
              designCategories={designCategories}
              shopSettings={shopSettings}
              language={language}
              onSave={handleSaveOrder}
              onCancel={() => {
                setActiveDraft(undefined);
                setEditingOrder(null);
                setPrefilledCustomer(null);
                setPrefilledFabric(null);
                setCurrentTab('dashboard');
              }}
            />
          )}

          {currentTab === 'fabrics' && (
            <FabricsView onSale={f=>handleMakeProductSale(fabricProduct(f))}
              fabrics={fabrics}
              shopSettings={shopSettings}
              language={language}
              onFabricUpdated={() => setFabrics(storageService.getFabrics())}
              onSelectFabricForOrder={handleNewOrderForFabric}
            />
          )}

          {currentTab === 'products' && (
            <ProductsView onRestocked={reloadData} initialStockFilter={inventoryFilter}
              products={products}
              categories={productCategories}
              currencySymbol={currencySymbol}
              language={language}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onMakeSale={handleMakeProductSale}
              onAddCategory={handleAddProductCategory}
            />
          )}

          {currentTab === 'sales_history' && (
            <SalesHistoryView onRefund={reloadData} checkoutOwner={currentUser.email}
              sales={productSales}
              products={[...fabrics.map(fabricProduct),...products]}
              categories={productCategories}
              customers={customers}
              shopSettings={shopSettings}
              currencySymbol={currencySymbol}
              language={language}
              onRecordSale={handleRecordProductSale}
              onNavigateToProducts={() => setCurrentTab('products')}
              initialProduct={pendingSaleProduct}
            />
          )}

          {currentTab === 'expenses' && (
            <ExpensesView
              expenses={expenses}
              orders={orders}
              productSales={productSales}
              shopSettings={shopSettings}
              language={language}
              onExpenseUpdated={() => setExpenses(storageService.getExpenses())}
            />
          )}

          {currentTab === 'reports' && (
            <ReportsView
              orders={orders}
              productSales={productSales}
              expenses={expenses}
              shopSettings={shopSettings}
              language={language}
            />
          )}

          {currentTab === 'customers' && (
            <CustomersView
              customers={customers}
              orders={orders}
              productSales={productSales}
              onPayment={() => { refreshOrders(); setProductSales(storageService.getProductSales()); }}
              shopSettings={shopSettings}
              language={language}
              initialRetail={retailAccounts}
              selectedCustomerId={selectedCustomerId}
              onViewReceipt={handleViewReceipt}
              
              onCustomerUpdated={() => setCustomers(storageService.getCustomers())}
            />
          )}

          {currentTab === 'settings' && (
            <DesignSettingsView
              designCategories={designCategories}
              measurementFields={measurementFields}
              shopSettings={shopSettings}
              language={language}
              activeSubTab={settingsSubTab}
              onSubTabChange={next=>{if(next!==settingsSubTab)history.current.push({tab:currentTab,subTab:settingsSubTab});setSettingsSubTab(next);}}
              onUpdateShopSettings={setShopSettings}
              onCategoryUpdated={() => setDesignCategories(storageService.getDesignCategories())}
              onMeasurementFieldsUpdated={() => setMeasurementFields(storageService.getMeasurementFields())}
              onSettingsUpdated={() => setShopSettings(storageService.getShopSettings())}
            />
          )}
          </Suspense>
        </main>
      </div>

      {/* Printable Receipt Modal Slip */}
      {activeReceiptOrder && (
        <Suspense fallback={null}>
          <ReceiptSlipModal
            orders={orders}
            order={activeReceiptOrder}
            shopSettings={shopSettings}
            measurementFields={measurementFields}
            designCategories={designCategories}
            language={language}
            onClose={() => setActiveReceiptOrder(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
