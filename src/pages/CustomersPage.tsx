import Account from '../components/accounts/Account';
import CompactFilters from '../components/shared/CompactFilters';
import { confirmRemoval } from '../lib/confirmRemoval';
import { normalizeDigits } from '../lib/search';
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Customer, 
  Order, 

  ShopSettings, 
  Language,
  ProductSale
} from '../types';
import { translations } from '../translations/i18n';
import { storageService } from '../services/storage';
import { textIncludes } from '../lib/search';
import { Scissors, ShoppingBag, Edit3, X, Save } from 'lucide-react';

interface CustomersViewProps {
  customers: Customer[];
  orders: Order[];
  productSales?: ProductSale[];
  onPayment: () => void;
  shopSettings: ShopSettings;
  language: Language;
  selectedCustomerId?: string | null;
  onViewReceipt: (order: Order) => void;
  onCustomerUpdated: () => void;
}

function belongsToCustomer(record: { customerId?: string; customerPhone?: string }, customer: Customer) {
  if (record.customerId) return record.customerId === customer.id;
  const phone = normalizeDigits(customer.phone || '').replace(/\D/g, '');
  return Boolean(phone && normalizeDigits(record.customerPhone || '').replace(/\D/g, '') === phone);
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  orders,
  productSales = [],
  onPayment,
  shopSettings,
  language,
  selectedCustomerId,
  onViewReceipt,
  onCustomerUpdated,
}) => {
  const t = translations[language];

  // State
  const local = (en:string, fa:string, ps:string) => language==='fa' ? fa : language==='ps' ? ps : en;
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(
    selectedCustomerId ? (customers || []).find(c => c.id === selectedCustomerId) || null : null
  );


  const [isEditingModalOpen, setIsEditingModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [balanceFilter,setBalanceFilter] = useState('all');
  const [customerTypeFilter, setCustomerTypeFilter] = useState<'all' | 'tailoring' | 'products'>('tailoring');

  // Currency
  const currencySymbol = language === 'ps' 
    ? (shopSettings?.currencyPs || 'افغانۍ') 
    : language === 'fa' 
    ? (shopSettings?.currencyFa || 'افغانی') 
    : (shopSettings?.currencySymbol || shopSettings?.currencyEn || 'AFN');

  // Include retail-only buyers in the directory. Matching by phone/customer id
  // lets a person who uses both services appear in both dedicated views.
  const allCustomers = useMemo(() => {
    const directory = new Map<string, Customer>();
    customers.forEach(customer => directory.set(customer.id || customer.phone, customer));
    productSales.forEach(sale => {
      if (!sale.customerName && !sale.customerPhone) return;
      const exists = Array.from(directory.values()).some(customer =>
        (sale.customerId && customer.id === sale.customerId) ||
        (!sale.customerId && belongsToCustomer(sale,customer))
      );
      if (!exists) {
        const phone = sale.customerPhone || '';
        const id = sale.customerId || `retail_${phone || sale.id}`;
        directory.set(id, {
          id,
          name: sale.customerName || (language === 'fa' ? 'مشتری فروشگاه' : language === 'ps' ? 'د هټۍ پېرودونکی' : 'Retail customer'),
          phone,
          whatsapp: phone,
          address: '',
          notes: '',
          standardMeasurements: {},
          createdAt: sale.saleDate || new Date().toISOString(),
          updatedAt: sale.saleDate || new Date().toISOString(),
        });
      }
    });
    return Array.from(directory.values());
  }, [customers, productSales, language]);

  const opened = React.useRef<string | null>(null);
  useEffect(() => {
    if (!selectedCustomerId) opened.current = null;
    if (selectedCustomerId && selectedCustomerId !== opened.current) {
      const match = allCustomers.find(c => c.id === selectedCustomerId);
      if (match) {
        opened.current = selectedCustomerId;
        setActiveCustomer(match);
      }
    }
  }, [selectedCustomerId, allCustomers]);
  const saleBelongs = (sale: ProductSale, person: Customer) => belongsToCustomer(sale,person) || (!sale.customerId && !sale.customerPhone && person.id==='retail_'+sale.id);
  const accountBalance = (customer: Customer) => {
    const records = customerTypeFilter === 'products' ? productSales.filter(s=>saleBelongs(s,customer)) : orders.filter(o=>belongsToCustomer(o,customer));
    return records.reduce((sum,r)=>sum+Number(r.balanceAmount || 0),0);
  };
  // Filtered Customers: search by Name, Phone, or Past Order Number!
  const filteredCustomers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const matchesCustomerType = (cust: Customer) => {
      if (balanceFilter !== 'all' && (accountBalance(cust)>0) !== (balanceFilter==='balance')) return false;
      if (customerTypeFilter === 'all') return true;
      const hasTailoringOrders = orders.some(order => belongsToCustomer(order,cust));
      const hasProductSales = productSales.some(sale => saleBelongs(sale,cust));
      return customerTypeFilter === 'tailoring' ? hasTailoringOrders || !hasProductSales : hasProductSales;
    };
    if (!q) return allCustomers.filter(matchesCustomerType);

    // Find order numbers matching search term to also find associated customer IDs
    const matchedCustomerIdsFromOrders = new Set(
      orders
        .filter(o => textIncludes(o.orderNumber, q))
        .map(o => o.customerId)
    );

    return allCustomers.filter(cust => {
      const matchName = textIncludes(cust.name, q);
      const matchPhone = textIncludes(cust.phone, q);
      const matchOrder = matchedCustomerIdsFromOrders.has(cust.id);
      const matchNotes = textIncludes(cust.notes, q);
      const matchesType = matchesCustomerType(cust);

      return (matchName || matchPhone || matchOrder || matchNotes) && matchesType;
    });
  }, [allCustomers, orders, productSales, searchTerm, customerTypeFilter, balanceFilter]);

  // Customer orders
  const activeCustomerOrders = useMemo(() => {
    if (!activeCustomer) return [];
    return orders.filter(order => belongsToCustomer(order, activeCustomer));
  }, [orders, activeCustomer]);

  // Customer product purchases
  const activeCustomerSales = useMemo(() => {
    if (!activeCustomer) return [];
    return productSales.filter(sale=>saleBelongs(sale,activeCustomer));
  }, [productSales, activeCustomer]);

  // Open Edit/Add Modal
  const handleOpenEditModal = (cust?: Customer) => {
    if (cust) {
      setEditingCustomer({...cust});
    } else {
      setEditingCustomer({
        id: 'cust_' + Date.now(),
        name: '',
        phone: '',
        whatsapp: '',
        address: '',
        notes: '',
        standardMeasurements: {},
        preferredGarmentType: 'perahanTunban',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    setIsEditingModalOpen(true);
  };

  // Save Customer (from edit modal)
  const handleSaveCustomer = async () => {
    if (!editingCustomer || !editingCustomer.name.trim()) {
      alert(language === 'fa' ? 'لطفاً نام مشتری را وارد نمایید' : 'Please enter customer name');
      return;
    }

    const customerToSave = {...editingCustomer, name:editingCustomer.name.trim()};
    await storageService.saveCustomerAsync(customerToSave);
    setIsEditingModalOpen(false);
    setActiveCustomer(customerToSave);
    onCustomerUpdated();
  };

  // Delete Customer
  const handleDeleteCustomer = async (cust: Customer) => {
    if (await confirmRemoval(language, cust.name)) {
      try { await storageService.deleteCustomer(cust.id);
      if (activeCustomer?.id === cust.id) {
        setActiveCustomer(null);
      }
      onCustomerUpdated(); } catch (error) { alert(error instanceof Error ? error.message : String(error)); }
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-12 animate-in fade-in duration-200 min-w-0">
      {/* Header Banner - Bento Style */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-surface p-5 rounded-2xl border border-line shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4 bg-accent rounded-full inline-block" />
            <h1 className="text-xl font-black text-ink tracking-tight">
              {t.customers}
            </h1>
          </div>

        </div>
        <button type="button" className="ui-button" onClick={()=>handleOpenEditModal()}>{language==='en'?'Add customer':language==='fa'?'افزودن مشتری':'پېرودونکی زیات کړئ'}</button>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Customer Search & List (5 Cols) */}
        <div className={activeCustomer ? "hidden" : "lg:col-span-12 space-y-4"}>
          <section className="orders-tools" aria-label={t.filter}>
            <div className="orders-views">
              <button type="button" aria-pressed={customerTypeFilter==='tailoring'} onClick={()=>setCustomerTypeFilter('tailoring')}>
                <Scissors size={15}/>{local('Tailoring','خیاطی','خیاطي')}
              </button>
              <button type="button" aria-pressed={customerTypeFilter==='products'} onClick={()=>setCustomerTypeFilter('products')}>
                <ShoppingBag size={15}/>{local('Retail','پرچون','پرچون')}
              </button>
            </div>
            <CompactFilters language={language} search={searchTerm} onSearch={setSearchTerm}
              placeholder={local('Name or phone','نام یا تلفن','نوم یا تلیفون')}
              count={Number(balanceFilter!=='all')} reset={()=>setBalanceFilter('all')}>
              <label>{t.paymentStatus}
                <select value={balanceFilter} onChange={e=>setBalanceFilter(e.target.value)}>
                  <option value="all">{t.all}</option>
                  <option value="balance">{t.balanceRemaining}</option>
                  <option value="clear">{local('No balance','بدون باقی‌مانده','پاتې حساب نشته')}</option>
                </select>
              </label>
            </CompactFilters>
          </section>

          
          <div className="directory-table account-list">
            <table className="ui-table tone-sage strong-table">
              <thead><tr><th scope="col">{t.customer}</th><th scope="col">{t.contactNumber}</th><th scope="col">{local('Balance','باقی‌مانده','پاتې')}</th><th scope="col">{t.actions}</th></tr></thead>
              <tbody>{[...filteredCustomers].sort((a,b)=>accountBalance(b)-accountBalance(a)||a.name.localeCompare(b.name)).map(customer => <tr key={customer.id} data-selected={activeCustomer?.id === customer.id}>
                <th scope="row"><button type="button" aria-pressed={activeCustomer?.id === customer.id} onClick={() => {
                  setActiveCustomer(customer);
                }}>{customer.name}<bdi className="account-phone" dir="ltr">{normalizeDigits(customer.phone)}</bdi></button></th>
                <td><bdi>{normalizeDigits(customer.phone) || '—'}</bdi></td>
                <td>{accountBalance(customer).toLocaleString(undefined,{maximumFractionDigits:2})} {currencySymbol}</td><td><button type="button" className="directory-new" aria-label={t.edit + " · " + customer.name} title={t.edit}
                  onClick={() => { setActiveCustomer(customer); handleOpenEditModal(customer); }}><Edit3 size={16}/></button></td>
              </tr>)}</tbody>
            </table>
            {!filteredCustomers.length && <p className="p-4">{t.noDataFound}</p>}
          </div>
        </div>

        {activeCustomer && <Account customer={activeCustomer} orders={activeCustomerOrders} sales={activeCustomerSales}
          currency={currencySymbol} settings={shopSettings} language={language} onPayment={onPayment}
          onBack={()=>setActiveCustomer(null)} onEdit={()=>handleOpenEditModal(activeCustomer)}
          onDelete={customers.some(c=>c.id===activeCustomer.id) ? ()=>handleDeleteCustomer(activeCustomer) : undefined}
          onReceipt={onViewReceipt}/>}
      </div>

      {/* Add / Edit Customer Modal */}
      {isEditingModalOpen && editingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/70 backdrop-blur-xs overflow-y-auto">
          <div className="shop-form bg-surface rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-line space-y-4 max-h-[calc(100dvh-1rem)] sm:max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-4 bg-accent rounded-full inline-block" />
                <h3 className="font-bold text-base text-ink">
                  {editingCustomer.id.startsWith('cust_') && !(customers || []).find(c => c.id === editingCustomer.id) 
                    ? t.addNewCustomer 
                    : t.editCustomer}
                </h3>
              </div>
              <button
                onClick={() => setIsEditingModalOpen(false)}
                className="text-stone-400 hover:text-stone-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-muted uppercase tracking-wider mb-1">{t.customerName} *</label>
                  <input
                    type="text"
                    value={editingCustomer.name}
                    onChange={e => setEditingCustomer({ ...editingCustomer, name: e.target.value })}
                    className="w-full px-3 py-2.5 bg-surface-muted border border-line rounded-xl text-xs font-semibold focus:outline-hidden focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block font-bold text-muted uppercase tracking-wider mb-1">{t.contactNumber} *</label>
                  <input
                    type="text"
                    value={editingCustomer.phone || ''}
                    onChange={e => setEditingCustomer({ ...editingCustomer, phone: e.target.value })}
                    className="w-full px-3 py-2.5 bg-surface-muted border border-line rounded-xl text-xs font-mono focus:outline-hidden focus:border-accent"
                  />
                </div>
              </div>

              {/* WhatsApp & Address */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-muted uppercase tracking-wider mb-1">{t.whatsappNumber}</label>
                  <input
                    type="text"
                    value={editingCustomer.whatsapp || ''}
                    onChange={e => setEditingCustomer({ ...editingCustomer, whatsapp: e.target.value })}
                    placeholder="..."
                    className="w-full px-3 py-2.5 bg-surface-muted border border-line rounded-xl text-xs font-mono focus:outline-hidden focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block font-bold text-muted uppercase tracking-wider mb-1">{t.shopAddress}</label>
                  <input
                    type="text"
                    value={editingCustomer.address || ''}
                    onChange={e => setEditingCustomer({ ...editingCustomer, address: e.target.value })}
                    placeholder="Kabul, Afghanistan..."
                    className="w-full px-3 py-2.5 bg-surface-muted border border-line rounded-xl text-xs focus:outline-hidden focus:border-accent"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block font-bold text-muted uppercase tracking-wider mb-1">{t.notes}</label>
                <textarea
                  rows={2}
                  value={editingCustomer.notes || ''}
                  onChange={e => setEditingCustomer({ ...editingCustomer, notes: e.target.value })}
                  placeholder="Special instructions or fitting preferences..."
                  className="w-full p-2.5 bg-surface-muted border border-line rounded-xl text-xs focus:outline-hidden focus:border-accent"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => setIsEditingModalOpen(false)}
                className="ui-button ui-button--secondary px-4 py-2 bg-surface-muted hover:bg-stone-200 text-muted text-xs font-bold rounded-xl border border-line cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleSaveCustomer}
                className="ui-button ui-button--primary px-5 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-black rounded-xl shadow-xs cursor-pointer"
              >
                {t.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
