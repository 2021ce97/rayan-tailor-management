import { MeasurementGuide } from './MeasurementGuide';
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Order, 
  OrderItem,
  Customer, 
  MeasurementField, 
  DesignCategory, 
  ShopSettings, 
  Language, 
  OrderStatus,
  PaymentStatus,
  Fabric,
  GarmentTypeConfig
} from '../types';
import { translations } from '../translations/i18n';
import { storageService } from '../services/storage';
import { getErrorMessage } from '../lib/errors';
import { isLegacyOrderNumber, isManualOrderNumber, normalizeDigits, normalizeOrderNumber, searchText, textIncludes } from '../lib/search';
import { 
  Scissors, 
  User, 
  Phone, 
  Sparkles, 
  Save, 
  Printer, 
  Check, 
  Calendar, 
  Clock, 
  Tag, 
  DollarSign, 
  Layers, 
  RotateCcw,
  Search,
  CheckCircle2,
  FileText,
  Plus,
  Minus,
  AlertCircle,
  PackageCheck,
  Shirt,
  X
} from 'lucide-react';

interface OrderFormProps {
  catalog?: { garmentTypes: GarmentTypeConfig[]; fabrics: Fabric[]; customers: Customer[] };
  initialOrder?: Order | null;
  orders: Order[];
  prefilledCustomer?: Customer | null;
  prefilledFabric?: Fabric | null;
  measurementFields: MeasurementField[];
  designCategories: DesignCategory[];
  shopSettings: ShopSettings;
  language: Language;
  onSave: (order: Order, shouldPrint: boolean) => Promise<void>;
  onCancel: () => void;
}

const normalizedPhoneDigits = (value: unknown): string =>
  normalizeDigits(value).replace(/\D/g, '');

export const OrderForm: React.FC<OrderFormProps> = ({
  catalog,
  initialOrder,
  orders,
  prefilledCustomer,
  prefilledFabric,
  measurementFields,
  designCategories,
  shopSettings,
  language,
  onSave,
  onCancel,
}) => {
  const t = translations[language];

  // Available Fabrics in Inventory
  const [fabricsList] = useState<Fabric[]>(() => catalog?.fabrics ?? storageService.getFabrics());
  const [fabricSearchQuery, setFabricSearchQuery] = useState('');

  // Garment Types from Storage
  const [garmentTypes] = useState<GarmentTypeConfig[]>(() => catalog?.garmentTypes ?? storageService.getGarmentTypes());

  // Form State
  const [orderNumber, setOrderNumber] = useState<string>(initialOrder?.orderNumber || '');
  const [customerName, setCustomerName] = useState<string>(
    initialOrder?.customerName || prefilledCustomer?.name || ''
  );
  const [customerPhone, setCustomerPhone] = useState<string>(
    initialOrder?.customerPhone || prefilledCustomer?.phone || ''
  );
  const [customerWhatsApp, setCustomerWhatsApp] = useState<string>(
    initialOrder?.customerWhatsApp || prefilledCustomer?.whatsapp || ''
  );
  const [customerId, setCustomerId] = useState<string>(
    initialOrder?.customerId || prefilledCustomer?.id || ''
  );

  // Selected Garment Type State
  const defaultGarmentName = () => {
    const savedGarmentName = initialOrder?.items?.[0]?.garmentType || initialOrder?.garmentType || prefilledCustomer?.preferredGarmentType;
    if (savedGarmentName) {
      const savedConfig = garmentTypes.find(g =>
        g.key === savedGarmentName ||
        g.nameEn === savedGarmentName ||
        g.nameFa === savedGarmentName ||
        g.namePs === savedGarmentName
      );
      if (savedConfig) {
        return savedConfig.nameEn;
      }
      return savedGarmentName;
    }
    const first = garmentTypes[0];
    if (first) {
      return first.nameEn;
    }
    return 'پیراهن و تنبان (Perahan Tunban)';
  };

  const [garmentType, setGarmentType] = useState<string>(defaultGarmentName);
  const [garmentSelections, setGarmentSelections] = useState<Array<Pick<OrderItem, 'id' | 'garmentType' | 'quantity'>>>(() => {
    if (initialOrder?.items?.length) {
      return initialOrder.items.map((item, index) => {
        const config = garmentTypes.find(g =>
          g.key === item.garmentType || g.nameEn === item.garmentType || g.nameFa === item.garmentType || g.namePs === item.garmentType
        );
        return {
          id: item.id || `item_${index + 1}`,
          garmentType: config?.nameEn || item.garmentType,
          quantity: Math.max(1, Number(item.quantity) || 1),
        };
      });
    }
    return [{
      id: `item_${Date.now()}`,
      garmentType: defaultGarmentName(),
      quantity: Math.max(1, Number(initialOrder?.quantity) || 1),
    }];
  });

  // Fabric Inventory Selection State
  const [isCustomerFabric, setIsCustomerFabric] = useState<boolean>(
    initialOrder?.isCustomerFabric ?? (!prefilledFabric && !initialOrder?.fabricId)
  );
  const [selectedFabricId, setSelectedFabricId] = useState<string>(
    initialOrder?.fabricId || prefilledFabric?.id || ''
  );
  const selectedFabric = fabricsList.find(f => f.id === selectedFabricId);
  const [fabricName, setFabricName] = useState<string>(
    initialOrder?.fabricName || prefilledFabric?.name || ''
  );
  const [fabricColor, setFabricColor] = useState<string>(
    initialOrder?.fabricColor || prefilledFabric?.color || ''
  );
  const [fabricMeters, setFabricMeters] = useState<number>(
    initialOrder?.fabricMeters || 4
  );

  const [focusedField, setFocusedField] = useState<string>();
  // Measurements
  const [measurements, setMeasurements] = useState<Record<string, string | number>>(
    initialOrder?.measurements || prefilledCustomer?.standardMeasurements || {}
  );

  // Design Selections
  const [designSelections, setDesignSelections] = useState<Record<string, string>>(
    initialOrder?.designSelections || {}
  );

  // Notes & Storage Location
  const [specialInstructions, setSpecialInstructions] = useState<string>(
    initialOrder?.specialInstructions || ''
  );
  const [cabinetSlot, setCabinetSlot] = useState<string>(
    initialOrder?.cabinetSlot || ''
  );

  // Order Status & Dates
  const [status, setStatus] = useState<OrderStatus>(initialOrder?.status || 'pending');
  const [deliveryDate, setDeliveryDate] = useState<string>(
    initialOrder?.deliveryDate || new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
  );
  const [orderDate] = useState<string>(
    initialOrder?.orderDate || new Date().toISOString().slice(0, 10)
  );

  // Pricing
  const [materialCost,setMaterialCost] = useState(String(initialOrder?.materialCost ?? ''));
  const [laborCost,setLaborCost] = useState(String(initialOrder?.laborCost ?? ''));
  const [totalAmount, setTotalAmount] = useState<number>(initialOrder?.totalAmount ?? 0);
  const [paidAmount, setPaidAmount] = useState<number>(initialOrder?.paidAmount ?? 0);

  const balanceAmount = Math.max(0, totalAmount - paidAmount);
  const paymentStatus: PaymentStatus = totalAmount <= 0 ? 'unpaid' : balanceAmount <= 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid';

  const currencySymbol = shopSettings.currencySymbol || '؋';

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string>('');

  const normalizedOrderNumber = normalizeOrderNumber(orderNumber);
  const editingLegacyOrder = Boolean(initialOrder && isLegacyOrderNumber(initialOrder.orderNumber));
  const validOrderNumber = isManualOrderNumber(normalizedOrderNumber)
    || (editingLegacyOrder && isLegacyOrderNumber(normalizedOrderNumber));

  // Auto-suggest existing customers
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState<boolean>(false);
  const allCustomers = useMemo(() => catalog?.customers ?? storageService.getCustomers(), [catalog]);
  const matchingCustomers = useMemo(() => {
    const phoneDigits = normalizedPhoneDigits(customerPhone);
    if (!phoneDigits) return [];
    return allCustomers.filter(c =>
      normalizedPhoneDigits(c.phone).includes(phoneDigits)
    ).slice(0, 5);
  }, [customerPhone, allCustomers]);

  const matchedExistingCustomer = useMemo(() => {
    const normalizedPhone = normalizedPhoneDigits(customerPhone);
    if (!normalizedPhone) return undefined;
    return allCustomers.find(c => normalizedPhoneDigits(c.phone) === normalizedPhone);
  }, [customerPhone, allCustomers]);

  // Filtered fabrics based on search query
  const filteredFabricsList = useMemo(() => {
    if (!fabricSearchQuery.trim()) return fabricsList;
    const q = searchText(fabricSearchQuery);
    return fabricsList.filter(f => 
      textIncludes(f.name, q) ||
      textIncludes(f.code, q) ||
      textIncludes(f.color, q) ||
      textIncludes(f.type, q)
    );
  }, [fabricsList, fabricSearchQuery]);

  const selectCustomer = (cust: Customer) => {
    setCustomerId(cust.id);
    setCustomerName(cust.name || '');
    setCustomerPhone(cust.phone || '');
    setCustomerWhatsApp(cust.whatsapp || cust.phone || '');
    if (cust.standardMeasurements && Object.keys(cust.standardMeasurements).length > 0) {
      setMeasurements(cust.standardMeasurements);
    }
    if (cust.preferredGarmentType) {
      const preferredConfig = garmentTypes.find(g =>
        g.key === cust.preferredGarmentType || g.nameEn === cust.preferredGarmentType ||
        g.nameFa === cust.preferredGarmentType || g.namePs === cust.preferredGarmentType
      );
      const preferredGarment = preferredConfig?.nameEn || cust.preferredGarmentType;
      setGarmentType(preferredGarment);
      setGarmentSelections(current => current.some(item => item.garmentType === preferredGarment)
        ? current
        : [...current, { id: `item_preferred_${Date.now()}`, garmentType: preferredGarment, quantity: 1 }]
      );
    }
    setShowCustomerSuggestions(false);
  };

  const handleLoadSavedMeasurements = () => {
    if (matchedExistingCustomer?.standardMeasurements) {
      setMeasurements(matchedExistingCustomer.standardMeasurements);
      alert(language === 'fa' ? 'اندازه‌های ذخیره شده مشتری بارگذاری شد' : 'Loaded customer saved measurements!');
    } else {
      alert(language === 'fa' ? 'اندازه ذخیره شده‌ای برای این مشتری یافت نشد' : 'No saved measurements found for this customer');
    }
  };

  // Find active garment config to filter fields & designs
  const activeGarmentConfig = useMemo(() => {
    return garmentTypes.find(g => 
      g.nameEn === garmentType || g.nameFa === garmentType || g.namePs === garmentType || g.key === garmentType
    ) || garmentTypes[0];
  }, [garmentType, garmentTypes]);

  const activeGarmentKey = activeGarmentConfig?.key || 'perahan_tunban';
  const localizedActiveGarmentName = activeGarmentConfig
    ? (language === 'ps' ? activeGarmentConfig.namePs : language === 'fa' ? activeGarmentConfig.nameFa : activeGarmentConfig.nameEn)
    : garmentType;

  const guideGarment = activeGarmentKey + ' ' + garmentType;
  const isVest = /waistcoat|vest|westcoat|wescott/i.test(guideGarment);
  const showGuide = isVest || /perahan|kameez|kamiz|tunban|kurta|shirt/i.test(guideGarment);
  const totalGarmentQuantity = garmentSelections.reduce((sum, item) => sum + item.quantity, 0);

  const addOrActivateGarment = (garment: GarmentTypeConfig) => {
    setGarmentType(garment.nameEn);
    setGarmentSelections(current => current.some(item => item.garmentType === garment.nameEn)
      ? current
      : [...current, { id: `item_${garment.key}_${Date.now()}`, garmentType: garment.nameEn, quantity: 1 }]
    );
  };

  const updateGarmentQuantity = (id: string, nextQuantity: number) => {
    setGarmentSelections(current => current.map(item =>
      item.id === id ? { ...item, quantity: Math.max(1, nextQuantity) } : item
    ));
  };

  const removeGarment = (id: string) => {
    if (garmentSelections.length <= 1) return;
    const next = garmentSelections.filter(item => item.id !== id);
    setGarmentSelections(next);
    if (!next.some(item => item.garmentType === garmentType)) setGarmentType(next[0].garmentType);
  };

  // Filtered measurement fields
  const filteredMeasurementFields = useMemo(() => {
    return measurementFields
      .filter(field => field.garmentCategory === activeGarmentKey || field.garmentCategory === 'all')
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [measurementFields, activeGarmentKey]);

  const activeField = filteredMeasurementFields.find(field => field.id === focusedField);

  // Filtered design categories
  const filteredDesignCategories = useMemo(() => {
    return designCategories
      .filter(category => category.garmentCategory === activeGarmentKey || category.garmentCategory === 'all')
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [designCategories, activeGarmentKey]);

  const handleSelectShopFabric = (fab: Fabric) => {
    setSelectedFabricId(fab.id);
    setFabricName(fab.name);
    setFabricColor(fab.color);
    if (fab.pricePerMeter) {
      // e.g. estimate total based on 4 meters
      setTotalAmount(Math.round(fab.pricePerMeter * fabricMeters));
    }
  };

  const adjustMeasurement = (fieldKey: string, delta: number) => {
    setMeasurements(prev => {
      const currentVal = parseFloat(String(prev[fieldKey] || '0')) || 0;
      const newVal = Math.max(0, Number((currentVal + delta).toFixed(2)));
      return { ...prev, [fieldKey]: newVal };
    });
  };

  const setQuickDeliveryDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setDeliveryDate(d.toISOString().slice(0, 10));
  };

  // Save handler
  const handleSave = async () => {
    if (Boolean(materialCost) !== Boolean(laborCost) || [materialCost,laborCost].some(v=>!Number.isFinite(Number(v)) || Number(v)<0)) {
      setSaveError(language === 'en' ? 'Enter both costs or leave both blank.' : language === 'fa' ? 'هر دو هزینه را وارد کنید یا هر دو را خالی بگذارید.' : 'دواړه لګښتونه ولیکئ یا دواړه تش پرېږدئ.');
      return;
    }
    if (!normalizedOrderNumber) {
      setSaveError(language === 'fa' ? 'لطفاً شماره سفارش را وارد نمایید' : language === 'ps' ? 'مهرباني وکړئ د فرمایش شمېره ولیکئ' : 'Please enter an order number');
      return;
    }
    if (!validOrderNumber) {
      setSaveError(language === 'fa' ? 'شماره سفارش جدید باید فقط شامل ارقام باشد' : language === 'ps' ? 'د نوي فرمایش شمېره باید یوازې شمېرې ولري' : 'New order numbers must contain digits only');
      return;
    }
    if (!customerName.trim()) {
      alert(language === 'fa' ? 'لطفاً نام مشتری را وارد نمایید' : language === 'ps' ? 'مهرباني وکړئ د مشتري نوم ولیکئ' : 'Please enter customer name');
      return;
    }

    setIsSaving(true);
    setSaveError('');
    try {
      const unitPrice = totalGarmentQuantity > 0 ? (Number(totalAmount) || 0) / totalGarmentQuantity : 0;
      const savedItems: OrderItem[] = garmentSelections.map(item => {
        const config = garmentTypes.find(g => g.nameEn === item.garmentType || g.nameFa === item.garmentType || g.namePs === item.garmentType || g.key === item.garmentType);
        const garmentKey = config?.key;
        const itemMeasurements = Object.fromEntries(
          measurementFields
            .filter(field => field.garmentCategory === garmentKey || field.garmentCategory === 'all')
            .filter(field => measurements[field.key] !== undefined && measurements[field.key] !== '')
            .map(field => [field.key, measurements[field.key]])
        );
        const itemDesignSelections = Object.fromEntries(
          Object.entries(designSelections).filter(([categoryKey]) => {
            const category = designCategories.find(entry => entry.key === categoryKey);
            return category?.garmentCategory === garmentKey || category?.garmentCategory === 'all';
          })
        );
        return {
          id: item.id,
          garmentType: config?.nameEn || item.garmentType,
          quantity: item.quantity,
          pricePerUnit: unitPrice,
          totalPrice: unitPrice * item.quantity,
          measurements: itemMeasurements,
          designSelections: itemDesignSelections,
          fabricNotes: [fabricName, fabricColor].filter(Boolean).join(' - ') || undefined,
          specialInstructions: specialInstructions || undefined,
        };
      });
      const garmentSummary = savedItems.map(item => item.garmentType).join(' + ');
      const orderData: Order = {
        id: initialOrder?.id || 'ord_' + crypto.randomUUID(),
        orderNumber: normalizedOrderNumber,
        customerId: customerId || 'cust_' + Date.now(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerWhatsApp: customerWhatsApp.trim() || customerPhone.trim(),
        garmentType: garmentSummary,
        quantity: totalGarmentQuantity,
        fabricId: isCustomerFabric ? undefined : selectedFabricId,
        fabricName: isCustomerFabric ? (fabricName || 'رخت از خود مشتری') : fabricName,
        fabricColor: fabricColor,
        fabricMeters: isCustomerFabric ? undefined : Number(fabricMeters) || 0,
        isCustomerFabric: isCustomerFabric,
        measurements,
        designSelections,
        specialInstructions,
        cabinetSlot: cabinetSlot.trim() || undefined,
        items: savedItems,
        materialCost: materialCost === '' ? null : Number(materialCost),
        laborCost: laborCost === '' ? null : Number(laborCost),
        totalAmount: Number(totalAmount) || 0,
        paidAmount: Number(paidAmount) || 0,
        balanceAmount,
        paymentStatus,
        status,
        orderDate,
        deliveryDate,
        createdAt: initialOrder?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await onSave(orderData, false);
    } catch (error) {
      const detail = getErrorMessage(error);
      setSaveError(language === 'fa' ? `سفارش در دیتابیس ذخیره نشد: ${detail}` : language === 'ps' ? `فرمایش په ډیټابیس کې خوندي نه شو: ${detail}` : `Order was not saved: ${detail}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl min-w-0 mx-auto pb-20 animate-in fade-in duration-200">
      {saveError && <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm font-bold text-rose-800"><AlertCircle className="h-5 w-5 shrink-0" /><span>{saveError}</span></div>}
      
      {/* Top Banner & Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-6 bg-surface p-5 rounded-2xl border border-line shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-ink flex items-center justify-center text-accent-soft shadow-xs">
            <Scissors className="w-6 h-6 transform -rotate-45" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-ink tracking-tight">
                {initialOrder ? t.editOrder : t.newOrder}
              </h1>
              <span className="text-xs font-mono font-bold px-2 py-0.5 bg-accent/20 text-ink rounded-md border border-accent/30">
                {orderNumber || '—'}
              </span>
            </div>

          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="ui-button ui-button--secondary px-4 py-2.5 text-xs font-bold text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="ui-button ui-button--primary px-6 py-2.5 text-xs font-black text-white bg-accent hover:bg-accent-hover active:scale-98 rounded-xl transition cursor-pointer flex items-center gap-2 shadow-sm disabled:opacity-60"
          >
            {isSaving ? (
              <div className="w-4 h-4 border-2 border-ink border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isSaving ? (language === 'fa' ? 'در حال ثبت...' : 'Saving...') : t.saveOrder}</span>
          </button>
        </div>
      </div>

      {/* Single Vertical Unified Flow Container */}
      <div className="space-y-3">
<section id="order-customer" className="ui-panel tone-blue bg-surface p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2 text-stone-900 font-extrabold text-sm">
              <span className="w-1.5 h-5 bg-teal-600 rounded-full inline-block" />
              <User className="w-4 h-4 text-teal-600" />
              <h2>{t.customerInfo}</h2>
            </div>

            {matchedExistingCustomer && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t.existingCustomerFound} ({matchedExistingCustomer.name})</span>
                </span>
                <button
                  type="button"
                  onClick={handleLoadSavedMeasurements}
                  className="text-[11px] text-teal-700 hover:underline font-bold"
                >
                  {language === 'fa' ? 'بارگذاری اندازه‌های قبلی' : 'Load Saved Measurements'}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 relative">
<div className="min-w-0">
            <label htmlFor="order-number" className="block text-xs font-bold text-stone-700 mb-1">
              {t.orderNumber} <span className="text-rose-500">*</span>
            </label>
            <input
              id="order-number"
              type="text"
              inputMode={editingLegacyOrder ? 'text' : 'numeric'}
              autoComplete="off"
              dir="ltr"
              value={orderNumber}
              onChange={event => {
                const nextValue = normalizeDigits(event.target.value).replace(/\s/g, '').toUpperCase();
                setOrderNumber(editingLegacyOrder ? nextValue : nextValue.replace(/\D/g, ''));
                setSaveError('');
              }}
              placeholder="001, 0023"
              aria-invalid={Boolean(orderNumber && !validOrderNumber)}
              aria-describedby="order-number-help"
              className={`w-full px-3.5 py-3 bg-stone-50 border rounded-xl text-base font-mono font-black tracking-wider outline-hidden transition ${
                orderNumber && !validOrderNumber
                  ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
                  : 'border-stone-200 focus:bg-surface focus:border-teal-600 focus:ring-2 focus:ring-teal-200'
              }`}
            />
            <div id="order-number-help" className="mt-2 text-[11px] font-medium">
              {orderNumber && validOrderNumber ? (
                <span className="flex items-center gap-1 text-emerald-700"><CheckCircle2 className="w-3.5 h-3.5" />{
                  language === 'fa' ? 'شماره بل می‌تواند تکراری باشد؛ صفرهای اول حفظ می‌شود.' : language === 'ps' ? 'د بل شمېره تکرارېدای شي؛ مخکښ صفرونه به وساتل شي.' : 'Bill numbers can be reused; leading zeroes will be preserved.'
                }</span>
              ) : (
                <span className="text-stone-500">{
                  editingLegacyOrder
                    ? (language === 'fa' ? 'شماره قدیمی MA را نگه دارید یا آن را به یک شماره عددی تغییر دهید.' : language === 'ps' ? 'پخوانۍ MA شمېره وساتئ، یا یې په عددي شمېره بدله کړئ.' : 'Keep the legacy MA number, or change it to a digits-only number.')
                    : (language === 'fa' ? 'فقط ارقام؛ مانند 001 یا 0023.' : language === 'ps' ? 'یوازې شمېرې؛ لکه 001 یا 0023.' : 'Digits only, for example 001 or 0023.')
                }</span>
              )}
            </div>
          </div>
            {/* Customer Name */}
            <div className="relative">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {t.customerName} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  id="order-customer-name"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  onFocus={() => setShowCustomerSuggestions(false)}
                  placeholder="e.g. احمد، فرهاد، شکیل خان..."
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-stone-900 focus:bg-surface focus:border-teal-600 focus:ring-1 focus:ring-teal-600 outline-hidden"
                />
                <User className="w-4 h-4 text-stone-400 absolute end-3 top-2.5" />
              </div>

            </div>

            {/* Customer Phone */}
            <div className="relative">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {t.contactNumber} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="tel"
                  dir="ltr"
                  required
                  id="order-customer-phone"
                  value={customerPhone}
                  onChange={e => {
                    setCustomerPhone(e.target.value);
                    setShowCustomerSuggestions(true);
                  }}
                  onFocus={() => setShowCustomerSuggestions(true)}
                  placeholder="0771221559"
                  className="w-full pl-3.5 pr-10 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold text-stone-900 focus:bg-surface focus:border-teal-600 focus:ring-1 focus:ring-teal-600 outline-hidden"
                />
                <Phone className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Existing customers are suggested only by phone number. */}
              {showCustomerSuggestions && matchingCustomers.length > 0 && (
                <div className="absolute top-full start-0 end-0 mt-1 bg-surface border border-stone-200 rounded-xl shadow-lg z-30 p-1.5 space-y-1">
                  <div className="text-[10px] font-bold text-stone-400 px-2 py-0.5">
                    {language === 'fa' ? 'مشتریان با شماره مشابه (کلیک برای انتخاب):' : 'Matching phone numbers:'}
                  </div>
                  {matchingCustomers.map(cust => (
                    <button
                      key={cust.id}
                      type="button"
                      onClick={() => selectCustomer(cust)}
                      className="w-full text-start p-2 rounded-lg hover:bg-teal-50 text-xs flex items-center justify-between transition cursor-pointer"
                    >
                      <span className="font-bold text-stone-900">{cust.name}</span>
                      <span className="font-mono text-stone-500 text-[11px]">{normalizeDigits(cust.phone)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Multi-garment selection */}
          <div className="space-y-3 pt-3 border-t border-stone-100">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <Shirt className="w-3.5 h-3.5 text-teal-600" />
                <span>{t.garmentType}</span>
              </label>
              <span className="text-[10px] text-stone-500 font-bold">
                {totalGarmentQuantity} {language === 'fa' ? 'دست لباس' : language === 'ps' ? 'جوړه کالي' : 'garment(s)'}
              </span>
            </div>



            <div className="flex flex-wrap gap-2">
              {garmentTypes.map(g => {
                const localizedName = language === 'ps' ? g.namePs : language === 'fa' ? g.nameFa : g.nameEn;
                const isSelected = garmentSelections.some(item => item.garmentType === g.nameEn);
                const isActive = garmentType === g.nameEn;

                return (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => addOrActivateGarment(g)}
                    aria-pressed={isSelected}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center shadow-2xs ${
                      isActive
                        ? 'bg-teal-600 text-white font-black ring-2 ring-teal-400'
                        : isSelected
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200'
                    }`}
                  >
                    {isSelected ? <Check className="w-3.5 h-3.5 me-1.5" /> : <Plus className="w-3.5 h-3.5 me-1.5" />}
                    <span>{localizedName}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {garmentSelections.map(item => {
                const config = garmentTypes.find(g => g.nameEn === item.garmentType);
                const itemName = config ? (language === 'ps' ? config.namePs : language === 'fa' ? config.nameFa : config.nameEn) : item.garmentType;
                const isActive = item.garmentType === garmentType;
                return (
                  <div key={item.id} className={`rounded-xl border p-2.5 transition ${isActive ? 'border-teal-400 bg-teal-50 ring-1 ring-teal-200' : 'border-stone-200 bg-surface'}`}>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <button type="button" onClick={() => setGarmentType(item.garmentType)} className="min-w-0 text-start cursor-pointer">
                        <span className="block truncate text-xs font-extrabold text-stone-900">{itemName}</span>
                        <span className="text-[10px] text-stone-500">{isActive ? (language === 'en' ? 'Editing now' : language === 'fa' ? 'در حال ویرایش' : 'اوس سمول کېږي') : (language === 'en' ? 'Select to edit' : language === 'fa' ? 'برای ویرایش انتخاب کنید' : 'د سمون لپاره وټاکئ')}</span>
                      </button>
                      {garmentSelections.length > 1 && (
                        <button type="button" onClick={() => removeGarment(item.id)} aria-label={`${language === 'en' ? 'Remove' : 'حذف'} ${itemName}`} className="rounded-lg p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer">
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-stone-600">{t.quantity}</span>
                      <div className="flex items-center overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
                        <button type="button" onClick={() => updateGarmentQuantity(item.id, item.quantity - 1)} aria-label="Decrease quantity" className="p-1.5 hover:bg-stone-200 cursor-pointer"><Minus className="h-3.5 w-3.5" /></button>
                        <input type="number" min="1" value={item.quantity} onChange={event => updateGarmentQuantity(item.id, parseInt(event.target.value, 10) || 1)} aria-label={`${itemName} ${t.quantity}`} className="w-11 bg-transparent text-center text-xs font-mono font-bold outline-hidden" />
                        <button type="button" onClick={() => updateGarmentQuantity(item.id, item.quantity + 1)} aria-label="Increase quantity" className="p-1.5 hover:bg-stone-200 cursor-pointer"><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg bg-sky-50 px-3 py-2 text-[11px] font-semibold text-sky-900 border border-sky-100">
              {language === 'en' ? 'Measurements and design below are for' : language === 'fa' ? 'اندازه و دیزاین پایین مربوط به' : 'لاندې اندازې او ډیزاین د دې لپاره دي'}: <strong>{localizedActiveGarmentName}</strong>
            </div>
          </div>
        </section>
<div className="order-form-layout">
<div className="space-y-3">
<section id="order-fabric" className="ui-panel tone-clay bg-surface p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2 text-stone-900 font-extrabold text-sm">
              <span className="w-1.5 h-5 bg-teal-600 rounded-full inline-block" />
              <Layers className="w-4 h-4 text-teal-600" />
              <span>{t.selectFabric}</span>
            </div>

            {/* Highly Prominent Switcher: Shop Fabric vs Customer Fabric */}
            <div className="flex items-center bg-stone-100 p-1.5 rounded-xl border border-stone-200 gap-1">
              <button
                type="button"
                onClick={() => setIsCustomerFabric(false)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  !isCustomerFabric
                    ? 'bg-teal-600 text-white shadow-sm font-black'
                    : 'text-stone-600 hover:text-stone-900 bg-surface'
                }`}
              >
                <span>🏬</span>
                <span>{t.shopFabric}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCustomerFabric(true);
                  setSelectedFabricId('');
                  setFabricName('رخت از خود مشتری');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  isCustomerFabric
                    ? 'bg-teal-600 text-white shadow-sm font-black'
                    : 'text-stone-600 hover:text-stone-900 bg-surface'
                }`}
              >
                <span>👤</span>
                <span>{t.customerFabric}</span>
              </button>
            </div>
          </div>

          {/* Mode A: Select from Inventory with BOTH Search & Dropdown */}
          {!isCustomerFabric ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {/* 1. Search Fabric Box */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    {language === 'fa' ? 'جستجوی سریع رخت در گدام (کد، نام، رنگ):' : language === 'ps' ? 'په زېرمه کې رخت د کوډ، نوم یا رنګ له مخې وپلټئ:' : 'Search Fabric in Inventory:'}
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-stone-400 absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={fabricSearchQuery}
                      onChange={e => setFabricSearchQuery(e.target.value)}
                      placeholder={language === 'fa' ? 'مثال: F-01 یا سفید...' : language === 'ps' ? 'لکه: F-01 یا سپین...' : 'e.g. F-01 or white...'}
                      className="w-full ps-9 pe-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:bg-surface focus:border-teal-600 focus:ring-1 focus:ring-teal-600 outline-hidden"
                    />
                  </div>
                </div>

                {/* 2. Dropdown Selector */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    {language === 'fa' ? 'انتخاب رخت از منوی کشویی (Dropdown):' : 'Select Fabric from Dropdown:'}
                  </label>
                  <select
                    value={selectedFabricId}
                    onChange={e => {
                      const fab = fabricsList.find(f => f.id === e.target.value);
                      if (fab) {
                        handleSelectShopFabric(fab);
                      } else {
                        setSelectedFabricId('');
                        setFabricName('');
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:bg-surface focus:border-teal-600 focus:ring-1 focus:ring-teal-600 outline-hidden cursor-pointer"
                  >
                    <option value="">
                      {language === 'fa' 
                        ? '-- لطفاً رخت مورد نظر را از گدام انتخاب نمایید --' 
                        : '-- Select fabric from inventory --'}
                    </option>
                    {filteredFabricsList.map(fab => {
                      const stock = Number(fab.stockMeters) || 0;
                      return (
                        <option key={fab.id} value={fab.id}>
                          [{fab.code}] {fab.name} — {fab.color} ({stock} {t.meters} موجود) — {fab.pricePerMeter} {currencySymbol}/{t.meters}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Selected Fabric Banner / Detail */}
              {selectedFabricId && (
                <div className="p-3.5 bg-teal-50 border border-teal-300 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <div className="font-extrabold text-stone-900 flex items-center gap-2">
                      <span className="font-mono text-[11px] px-2 py-0.5 bg-teal-200 text-teal-900 rounded font-black">
                        {selectedFabric?.code}
                      </span>
                      <span>{selectedFabric?.name}</span>
                    </div>
                    <div className="text-[11px] text-stone-600 mt-1">
                      {selectedFabric?.color} • {selectedFabric?.type} • 
                      <span className="font-bold text-stone-900 ms-1">
                        {selectedFabric?.pricePerMeter} {currencySymbol}/{t.meters}
                      </span>
                    </div>
                  </div>
                  <div className="text-end">
                    <span className="text-[10px] text-stone-500 block">{t.stockMeters}:</span>
                    <span className={`font-mono font-black text-sm ${(selectedFabric?.stockMeters || 0) < 15 ? 'text-teal-700' : 'text-emerald-700'}`}>
                      {selectedFabric?.stockMeters} {t.meters}
                    </span>
                  </div>
                </div>
              )}

              {/* Fabric Meters Input */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t.fabricName}
                  </label>
                  <input
                    type="text"
                    value={fabricName}
                    onChange={e => setFabricName(e.target.value)}
                    placeholder="e.g. تکه نخی اعلا"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-stone-900 focus:bg-surface focus:border-teal-600 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t.fabricUsed} ({t.meters}):
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.5"
                    value={fabricMeters}
                    onChange={e => setFabricMeters(Math.max(0.5, parseFloat(e.target.value) || 4))}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold text-stone-900 focus:bg-surface focus:border-teal-600 outline-hidden"
                  />
                  {/* Quick Meters chips */}
                  <div className="flex items-center gap-1.5 mt-1.5">
                    {[3.5, 4.0, 4.25, 4.5, 5.0].map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setFabricMeters(m)}
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-md border transition cursor-pointer ${
                          fabricMeters === m
                            ? 'bg-stone-900 text-white border-stone-900 font-bold'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200'
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Mode B: Customer Provided Their Own Fabric */
            <div className="p-4 bg-teal-50 rounded-xl border border-teal-300 text-xs space-y-3">
              <div className="flex items-center gap-2 text-teal-900 font-bold">
                <Scissors className="w-4 h-4 text-teal-700" />
                <span>
                  {language === 'fa' 
                    ? 'رخت توسط خود مشتری آورده شده است (تکه شخصی مشتری)' 
                    : 'Customer Provided Their Own Fabric'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    {language === 'fa' ? 'مشخصات / نوعیت یا رنگ رخت مشتری:' : 'Customer Fabric Details & Color:'}
                  </label>
                  <input
                    type="text"
                    value={fabricName}
                    onChange={e => setFabricName(e.target.value)}
                    placeholder="مثال: تکه نخی کرمی آورده شد..."
                    className="w-full px-3 py-2 bg-surface border border-teal-300 rounded-xl text-xs font-bold text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    {t.fabricUsed} ({t.meters}):
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.5"
                    value={fabricMeters}
                    onChange={e => setFabricMeters(Math.max(0.5, parseFloat(e.target.value) || 4))}
                    className="w-full px-3 py-2 bg-surface border border-teal-300 rounded-xl text-xs font-mono font-bold text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </div>
            </div>
          )}
        </section>
<section id="order-measurements" className="ui-panel tone-violet bg-surface p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between border-b border-stone-100 pb-3 gap-2">
            <div className="flex items-center gap-2 text-stone-900 font-extrabold text-sm">
              <span className="w-1.5 h-5 bg-teal-600 rounded-full inline-block" />
              <Scissors className="w-4 h-4 text-teal-600" />
              <span>{t.measurements}</span>
              <span className="px-2 py-0.5 bg-teal-50 text-teal-900 rounded-md text-xs font-bold border border-teal-200">
                {localizedActiveGarmentName}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono text-stone-500 font-semibold">
                {t.unitInches}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-stretch gap-2.5 lg:flex-row lg:items-start">
            {showGuide && (
              <MeasurementGuide
                vest={isVest}
                name={localizedActiveGarmentName}
                field={activeField?.labelEn || ''}
                caption={activeField ? (language === 'fa' ? activeField.labelFa : language === 'ps' ? activeField.labelPs : activeField.labelEn) : ''}
              />
            )}
            <div className="min-w-0 flex-1"><div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
            {filteredMeasurementFields.map(field => {
              const label = language === 'ps' 
                ? field.labelPs 
                : language === 'fa' 
                ? field.labelFa 
                : field.labelEn;

              const val = measurements[field.key] !== undefined ? String(measurements[field.key]) : '';

              return (
                <div 
                  key={field.id} onFocus={() => setFocusedField(field.id)} onClick={() => setFocusedField(field.id)}
                  className="p-3 bg-stone-50 rounded-xl border border-stone-200 hover:border-teal-400 transition space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-stone-800">
                    <span>{label}</span>
                    <span className="text-[10px] font-mono text-stone-400">{field.unit || 'in'}</span>
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      value={val}
                      onChange={e => {
                        const v = e.target.value;
                        setMeasurements(prev => ({ ...prev, [field.key]: v }));
                      }}
                      placeholder="0"
                      aria-label={label}
                      className="w-full px-2.5 py-1.5 bg-surface border border-stone-200 rounded-lg text-sm font-mono font-black text-center text-stone-900 focus:outline-hidden focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                    />
                  </div>

                  {/* Step +/- Adjustment Pills */}
                  <div className="measurement-adjustments flex items-center justify-center gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() => adjustMeasurement(field.key, -0.5)}
                      className="px-1.5 py-0.5 bg-stone-200 hover:bg-stone-300 rounded text-[10px] font-mono font-bold text-stone-700 cursor-pointer"
                    >
                      -0.5
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustMeasurement(field.key, -0.25)}
                      className="px-1.5 py-0.5 bg-stone-200 hover:bg-stone-300 rounded text-[10px] font-mono font-bold text-stone-700 cursor-pointer"
                    >
                      -0.25
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustMeasurement(field.key, 0.25)}
                      className="px-1.5 py-0.5 bg-stone-200 hover:bg-stone-300 rounded text-[10px] font-mono font-bold text-stone-700 cursor-pointer"
                    >
                      +0.25
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustMeasurement(field.key, 0.5)}
                      className="px-1.5 py-0.5 bg-stone-200 hover:bg-stone-300 rounded text-[10px] font-mono font-bold text-stone-700 cursor-pointer"
                    >
                      +0.5
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
          </div>
        </section>
<section id="order-design" className="ui-panel tone-rose bg-surface p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2 text-stone-900 font-extrabold text-sm">
              <span className="w-1.5 h-5 bg-teal-600 rounded-full inline-block" />
              <Sparkles className="w-4 h-4 text-teal-600" />
              <span>{t.designAndStyle}</span>
              <span className="px-2 py-0.5 bg-teal-50 text-teal-900 rounded-md text-xs font-bold border border-teal-200">
                {localizedActiveGarmentName}
              </span>
            </div>
            <span className="text-xs text-stone-500 font-bold">
              {filteredDesignCategories.length} {language === 'fa' ? 'گزینه دیزاین' : 'options'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredDesignCategories.map(cat => {
              const title = language === 'ps' 
                ? cat.titlePs 
                : language === 'fa' 
                ? cat.titleFa 
                : cat.titleEn;

              const currentVal = designSelections[cat.key] || '';

              return (
                <div key={cat.id} className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                  <label className="block text-xs font-bold text-stone-800">
                    {title}
                  </label>

                  <div className="flex flex-wrap gap-1.5">
                    {cat.options.map(opt => {
                      const optName = language === 'ps' 
                        ? opt.namePs 
                        : language === 'fa' 
                        ? opt.nameFa 
                        : opt.nameEn;

                      const isSelected = currentVal === optName;

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDesignSelections(prev => ({
                            ...prev,
                            [cat.key]: optName
                          }))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                            isSelected
                              ? 'bg-teal-600 text-white font-bold shadow-2xs'
                              : 'bg-surface border border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {optName}
                        </button>
                      );
                    })}
                  </div>

                  {cat.allowCustomInput && (
                    <input
                      type="text"
                      value={currentVal}
                      onChange={e => setDesignSelections(prev => ({
                        ...prev,
                        [cat.key]: e.target.value
                      }))}
                      placeholder={language === 'fa' ? 'یا تایپ دیزاین خاص...' : 'Or type custom style...'}
                      className="w-full px-3 py-1.5 bg-surface border border-stone-200 rounded-lg text-xs focus:outline-hidden focus:border-teal-600"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </section>
</div>
<aside className="space-y-3 min-w-0">
<section id="order-delivery" className="ui-panel tone-slate bg-surface p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-stone-900 font-extrabold text-sm border-b border-stone-100 pb-3">
            <span className="w-1.5 h-5 bg-teal-600 rounded-full inline-block" />
            <PackageCheck className="w-4 h-4 text-teal-600" />
            <span>{language === 'fa' ? 'وضعیت، تاریخ وعده و توضیحات' : 'Status, Expected Date & Notes'}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Order Status */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-2">
                {t.orderStatus}
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setStatus('pending')}
                  className={`p-2.5 rounded-xl text-xs font-bold transition flex flex-col items-center gap-1 cursor-pointer ${
                    status === 'pending'
                      ? 'bg-teal-100 text-teal-900 ring-2 ring-teal-500 font-extrabold'
                      : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <span>⏳</span>
                  <span>{t.statusPending}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatus('in_progress')}
                  className={`p-2.5 rounded-xl text-xs font-bold transition flex flex-col items-center gap-1 cursor-pointer ${
                    status === 'in_progress'
                      ? 'bg-blue-100 text-blue-900 ring-2 ring-blue-500 font-extrabold'
                      : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <span>✂️</span>
                  <span>{t.statusInProgress}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatus('ready')}
                  className={`p-2.5 rounded-xl text-xs font-bold transition flex flex-col items-center gap-1 cursor-pointer ${
                    status === 'ready'
                      ? 'bg-emerald-100 text-emerald-900 ring-2 ring-emerald-500 font-extrabold'
                      : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <span>✅</span>
                  <span>{t.statusReady}</span>
                </button>
              </div>
            </div>

            {/* Delivery Date */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {t.deliveryDate}
              </label>
              <input
                type="date"
                aria-label={t.deliveryDate}
                value={deliveryDate}
                onChange={e => setDeliveryDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold text-stone-900 focus:bg-surface focus:border-teal-600 outline-hidden"
              />

              {/* Quick Preset Buttons */}
              <div className="flex items-center gap-1.5 mt-2">
                <button
                  type="button"
                  onClick={() => setQuickDeliveryDays(3)}
                  className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 rounded-lg text-[11px] font-bold text-stone-700 cursor-pointer"
                >
                  +3 {language === 'fa' ? 'روز' : 'Days'}
                </button>
                <button
                  type="button"
                  onClick={() => setQuickDeliveryDays(5)}
                  className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 rounded-lg text-[11px] font-bold text-stone-700 cursor-pointer"
                >
                  +5 {language === 'fa' ? 'روز' : 'Days'}
                </button>
                <button
                  type="button"
                  onClick={() => setQuickDeliveryDays(7)}
                  className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 rounded-lg text-[11px] font-bold text-stone-700 cursor-pointer"
                >
                  +7 {language === 'fa' ? 'روز' : 'Days'}
                </button>
              </div>
            </div>
          </div>

          {/* Special Notes & Cabinet Slot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {t.specialNotes}
              </label>
              <textarea
                rows={2}
                value={specialInstructions}
                onChange={e => setSpecialInstructions(e.target.value)}
                placeholder={language === 'fa' ? 'مثال: کالر یی نرم باشد، دوخت زنجیری...' : 'e.g. Soft collar, special stitching...'}
                className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:bg-surface focus:border-teal-600 outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {language === 'fa' ? 'شماره الماری / رف نگهداری (اختیاری)' : 'Cabinet / Shelf Storage Slot'}
              </label>
              <input
                type="text"
                value={cabinetSlot}
                onChange={e => setCabinetSlot(e.target.value)}
                placeholder={language === 'fa' ? 'مثال: A-05 یا الماری 2' : 'e.g. A-05, Shelf 2'}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold text-stone-900 focus:bg-surface focus:border-teal-600 outline-hidden"
              />
            </div>
          </div>
        </section>
<section id="order-payment" className="ui-panel tone-sage bg-surface p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2 text-stone-900 font-black text-sm">
              <DollarSign className="w-4 h-4 text-teal-600" />
              <span>{t.paymentStatus}</span>
            </div>
            <span className={`text-[11px] font-bold px-3 py-1 rounded-full ${
              paymentStatus === 'paid' 
                ? 'bg-emerald-100 text-emerald-800' 
                : paymentStatus === 'partial' 
                ? 'bg-teal-100 text-teal-900'
                : 'bg-rose-100 text-rose-800'
            }`}>
              {t[paymentStatus]}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label>{language === 'en' ? 'Material cost' : language === 'fa' ? 'هزینه مواد' : 'د موادو لګښت'}<input className="block w-full rounded border p-1" type="number" min="0" step="0.01" value={materialCost} onChange={e=>setMaterialCost(e.target.value)}/></label>
            <label>{language === 'en' ? 'Labor cost' : language === 'fa' ? 'هزینه کار' : 'د کار لګښت'}<input className="block w-full rounded border p-1" type="number" min="0" step="0.01" value={laborCost} onChange={e=>setLaborCost(e.target.value)}/></label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {/* Total Amount */}
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                {t.totalAmount}
              </label>
              <div className="relative">
                <input
                  type="number"
                  aria-label={t.totalAmount}
                  value={totalAmount}
                  onChange={e => setTotalAmount(parseFloat(e.target.value) || 0)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-base font-mono font-black text-stone-900 focus:bg-surface focus:border-teal-600 outline-hidden"
                />
                <span className="absolute end-3 top-3 text-xs text-stone-500 font-bold">
                  {currencySymbol}
                </span>
              </div>
            </div>

            {/* Paid / Advance */}
            <div>
              <label className="block text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
                {t.paidAmount}
              </label>
              <div className="relative">
                <input
                  type="number"
                  aria-label={t.paidAmount}
                  value={paidAmount}
                  onChange={e => setPaidAmount(parseFloat(e.target.value) || 0)}
                  className="w-full px-3.5 py-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-base font-mono font-black text-emerald-900 focus:bg-surface focus:border-emerald-600 outline-hidden"
                />
                <span className="absolute end-3 top-3 text-xs text-emerald-600 font-bold">
                  {currencySymbol}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => setPaidAmount(totalAmount)}
                  className="text-[11px] text-emerald-700 hover:underline font-bold"
                >
                  {language === 'fa' ? 'تسویه کامل' : 'Mark full paid'}
                </button>
                <span className="text-stone-300">•</span>
                <button
                  type="button"
                  onClick={() => setPaidAmount(0)}
                  className="text-[11px] text-stone-500 hover:underline font-medium"
                >
                  {language === 'fa' ? 'بدون پیش‌پرداخت' : 'Zero advance'}
                </button>
              </div>
            </div>

            {/* Balance Remaining Display */}
            <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex flex-col justify-center">
              <span className="text-xs font-bold text-stone-700">
                {t.balanceRemaining}:
              </span>
              <span className={`font-mono text-xl font-black mt-0.5 ${balanceAmount > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {balanceAmount} <span className="text-xs font-normal text-stone-500">{currencySymbol}</span>
              </span>
            </div>
          </div>
        </section>
</aside>
</div>
<div className="order-save-bar no-print">
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="ui-button ui-button--primary w-full py-4 px-6 bg-teal-600 hover:bg-teal-700 active:scale-98 text-white font-black rounded-2xl text-base transition flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
          >
            {isSaving ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            <span>{isSaving ? (language === 'fa' ? 'در حال ثبت سفارش...' : 'Saving order...') : t.saveOrder}</span>
          </button>
        </div>
</div>
    </div>
  );
};
