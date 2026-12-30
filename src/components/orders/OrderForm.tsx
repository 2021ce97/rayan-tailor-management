import {editPayment} from '../../lib/orderEdit';
import { ArrowLeft } from 'lucide-react';
import type { GarmentLine } from '../../lib/orderDrafts';
import { confirmRemoval } from '../../lib/confirmRemoval';
import { type OrderDraft, storeOrderDraft } from '../../lib/orderDrafts';
import { MeasurementGuide } from './MeasurementGuide';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Order, 
  OrderItem,
  Customer, 
  MeasurementField, 
  DesignCategory, 
  ShopSettings, 
  Language, 
  PaymentStatus,
  Fabric,
  GarmentTypeConfig
} from '../../types';
import { translations } from '../../translations/i18n';
import { storageService } from '../../services/storage';
import { getErrorMessage } from '../../lib/errors';
import { isLegacyOrderNumber, isManualOrderNumber, normalizeDigits, normalizeOrderNumber, searchText, textIncludes } from '../../lib/search';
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
  draft?: OrderDraft;
  draftOwner: string;
  initialOrder?: Order | null;
  orders: Order[];
  prefilledCustomer?: Customer | null;
  prefilledFabric?: Fabric | null;
  measurementFields: MeasurementField[];
  designCategories: DesignCategory[];
  shopSettings: ShopSettings;
  language: Language;
  onCustomerUpdated: () => void;
  onSave: (order: Order, shouldPrint: boolean) => Promise<void>;
  onCancel: () => void;
}

const normalizedPhoneDigits = (value: unknown): string =>
  normalizeDigits(value).replace(/\D/g, '');

export const OrderForm: React.FC<OrderFormProps> = ({
  draft,
  draftOwner,
  initialOrder,
  orders,
  prefilledCustomer,
  prefilledFabric,
  measurementFields,
  designCategories,
  shopSettings,
  language,
  onSave, onCustomerUpdated,
  onCancel,
}) => {
  const t = translations[language];

  // Available Fabrics in Inventory
  const [fabricsList] = useState<Fabric[]>(() => storageService.getFabrics());
  const [fabricSearchQuery, setFabricSearchQuery] = useState('');

  // Garment Types from Storage
  const [garmentTypes] = useState<GarmentTypeConfig[]>(() => storageService.getGarmentTypes());

  // Form State
  const [orderNumber, setOrderNumber] = useState<string>(draft?.values.orderNumber ?? (initialOrder?.orderNumber || ''));
  const [customerName, setCustomerName] = useState<string>(draft?.values.customerName ??
    (initialOrder?.customerName || prefilledCustomer?.name || '')
  );
  const [customerPhone, setCustomerPhone] = useState<string>(draft?.values.customerPhone ??
    (initialOrder?.customerPhone || prefilledCustomer?.phone || '')
  );
  const [customerWhatsApp, setCustomerWhatsApp] = useState<string>(draft?.values.customerWhatsApp ??
    (initialOrder?.customerWhatsApp || prefilledCustomer?.whatsapp || '')
  );
  const [customerId, setCustomerId] = useState<string>(draft?.values.customerId ??
    (initialOrder?.customerId || prefilledCustomer?.id || '')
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

  const priceLabel = language === 'en' ? 'Unit price' : language === 'fa' ? 'قیمت واحد' : 'د یوې جامې بیه';
  const lineTotal = (item: GarmentLine) => Math.round(((item.totalPrice ?? ((item.pricePerUnit ?? 0) * item.quantity)) + Number.EPSILON) * 100) / 100;
  const [garmentSelections, setGarmentSelections] = useState<GarmentLine[]>(() => {
    if (draft) return draft.values.garmentSelections.map(item => ({ pricePerUnit: draft.values.totalAmount && !draft.values.garmentSelections.some(line=>line.pricePerUnit != null) ? draft.values.totalAmount / Math.max(1,draft.values.garmentSelections.reduce((sum,line)=>sum+line.quantity,0)) : undefined, measurements: draft.values.measurements, designSelections: draft.values.designSelections, specialInstructions: draft.values.specialInstructions, ...item }));
    if (initialOrder?.items?.length) {
      return initialOrder.items.map((item, index) => {
        const config = garmentTypes.find(g =>
          g.key === item.garmentType || g.nameEn === item.garmentType || g.nameFa === item.garmentType || g.namePs === item.garmentType
        );
        return {
          ...item,
          pricePerUnit: item.pricePerUnit ?? (item.totalPrice != null ? item.totalPrice / Math.max(1,item.quantity) : undefined),
          id: item.id || `item_${index + 1}`,
          garmentType: config?.nameEn || item.garmentType,
          quantity: Math.max(1, Number(item.quantity) || 1),
        };
      });
    }
    return [{
      id: `item_${Date.now()}`,
      garmentType: defaultGarmentName(),
      measurements: initialOrder?.measurements || {},
      designSelections: initialOrder?.designSelections || {},
      specialInstructions: initialOrder?.specialInstructions,
      pricePerUnit: initialOrder ? initialOrder.totalAmount / Math.max(1,initialOrder.quantity || 1) : undefined,
      quantity: initialOrder ? Math.max(1, Number(initialOrder.quantity) || 1) : 0,
    }];
  });

  // Fabric Inventory Selection State
  const [isCustomerFabric, setIsCustomerFabric] = useState<boolean>(draft?.values.isCustomerFabric ??
    initialOrder?.isCustomerFabric ?? (!prefilledFabric && !initialOrder?.fabricId)
  );
  const [selectedFabricId, setSelectedFabricId] = useState<string>(draft?.values.selectedFabricId ??
    (initialOrder?.fabricId || prefilledFabric?.id || '')
  );
  const selectedFabric = fabricsList.find(f => f.id === selectedFabricId);
  const [fabricName, setFabricName] = useState<string>(draft?.values.fabricName ??
    (initialOrder?.fabricName || prefilledFabric?.name || '')
  );
  const [fabricColor, setFabricColor] = useState<string>(draft?.values.fabricColor ??
    (initialOrder?.fabricColor || prefilledFabric?.color || '')
  );
  const [fabricMeters, setFabricMeters] = useState<number | ''>((draft?.values.fabricMeters ?? initialOrder?.fabricMeters) || '');

  const [focusedField, setFocusedField] = useState<string>();
  const emptyLine = useRef<GarmentLine>({id:"", garmentType:"", quantity:0, measurements:{}, designSelections:{}});
  const [activeLineId, setActiveLineId] = useState(() => draft?.values.activeLineId || garmentSelections.find(item=>item.garmentType===draft?.values.garmentType)?.id || garmentSelections[0]?.id || '');
  const activeLine = garmentSelections.find(item => item.id === activeLineId) || garmentSelections[0] || emptyLine.current;
  const { garmentType, measurements = {}, designSelections = {}, specialInstructions = '' } = activeLine;
  const [editorOpen, setEditorOpen] = useState(false);
  const [historyIds, setHistoryIds] = useState<string[]>([]);
  const closeEditor = () => {
    setHistoryIds([]);
    setEditorOpen(false);
  };
  const updateLine = (changes: Partial<GarmentLine>) => setGarmentSelections(lines => lines.map(line => line.id === activeLine.id ? {...line,...changes} : line));
  const setMeasurements = (value: Record<string,string|number>) => updateLine({measurements:value});
  const setSpecialInstructions = (value:string) => updateLine({specialInstructions:value});
  const [deliveryDate, setDeliveryDate] = useState<string>(draft?.values.deliveryDate ??
    (initialOrder?.deliveryDate || new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10))
  );
  const [orderDate] = useState<string>(draft?.values.orderDate ??
    (initialOrder?.orderDate || new Date().toISOString().slice(0, 10))
  );

  // Pricing
  const savedPaid = Number(initialOrder?.paidAmount ?? 0);
  const [paidInput,setPaidInput]=useState<number|''>(()=> {
    if(initialOrder)return draft?.values.originalPaid===savedPaid ? draft.values.paidAmount : savedPaid;
    return draft?.values.paidAmount || '';
  });
  const totalAmount = garmentSelections.reduce((cents,item)=>cents+Math.round(lineTotal(item)*100),0)/100;
  const payment=editPayment(initialOrder,totalAmount,Number(paidInput));
  const {refundDue,paidAmount,balanceAmount,paymentStatus}=payment;
  const refundAttempt = useRef<{ key: string; id: string; refundedAt: string } | null>(null);
  const [returned, setReturned] = useState(false);
  useEffect(() => setReturned(false), [refundDue, paidInput, initialOrder?.id, customerId, garmentSelections]);


  const [draftId] = useState(() => draft?.id || initialOrder?.id || 'ord_' + crypto.randomUUID());
  const values = { orderNumber, customerName, customerPhone, customerWhatsApp, customerId, garmentType, activeLineId, garmentSelections, isCustomerFabric, selectedFabricId, fabricName, fabricColor, fabricMeters: Number(fabricMeters), measurements, designSelections, specialInstructions, deliveryDate, orderDate, totalAmount, paidAmount:Number(paidInput),originalPaid:savedPaid };
  const initialValues = useRef(JSON.stringify(values));
  const hasDraft = useRef(Boolean(draft));
  const [draftError, setDraftError] = useState(false);
  useEffect(() => {
    if (!hasDraft.current && JSON.stringify(values) === initialValues.current) return;
    hasDraft.current = true;
    setDraftError(!storeOrderDraft(draftOwner, {
      id: draftId, orderId: initialOrder?.id, updatedAt: new Date().toISOString(), values,
    }));
  }, [draft, draftId, draftOwner, initialOrder, orderNumber, customerName, customerPhone, customerWhatsApp, customerId, garmentType, garmentSelections, isCustomerFabric, selectedFabricId, fabricName, fabricColor, fabricMeters, measurements, designSelections, specialInstructions, deliveryDate, orderDate, totalAmount, paidInput, savedPaid]);



  const currencySymbol = shopSettings.currencySymbol || '؋';

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [refundConflict, setRefundConflict] = useState('');
  const [saveError, setSaveError] = useState<string>('');

  const normalizedOrderNumber = normalizeOrderNumber(orderNumber);
  const editingLegacyOrder = Boolean(initialOrder && isLegacyOrderNumber(initialOrder.orderNumber));
  const validOrderNumber = isManualOrderNumber(normalizedOrderNumber)
    || (editingLegacyOrder && isLegacyOrderNumber(normalizedOrderNumber));

  // Auto-suggest existing customers
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState<boolean>(false);
  const [query, setQuery] = useState('');
  const [newCustomer, setNewCustomer] = useState<Customer | null>(null);
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [customerError, setCustomerError] = useState('');
  const local = (en:string, fa:string, ps:string) => language === 'en' ? en : language === 'fa' ? fa : ps;
  const allCustomers = storageService.getCustomers();
  const matchingCustomers = useMemo(() => {
    const digits = normalizedPhoneDigits(query);
    return allCustomers.filter(customer => textIncludes(customer.name,query.trim()) ||
      (digits && normalizedPhoneDigits(customer.phone).includes(digits)));
  }, [query, allCustomers]);
  const matchedExistingCustomer = allCustomers.find(customer => customer.id === customerId);

  const openCustomerDialog = () => {
    const now = new Date().toISOString();
    const isPhone = /^[+()0-9 .-]+$/.test(normalizeDigits(query.trim()));
    setNewCustomer({
      id: 'cust_' + crypto.randomUUID(), name: isPhone ? '' : query.trim(),
      phone: isPhone ? normalizeDigits(query.trim()) : '', address: '', createdAt:now, updatedAt:now
    });
    setShowCustomerSuggestions(false);
    setCustomerError('');
  };

  const saveCustomer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newCustomer || savingCustomer) return;
    const customer = {...newCustomer, name:newCustomer.name.trim(), phone:normalizeDigits(newCustomer.phone.trim()), address:newCustomer.address?.trim()};
    const phone = normalizedPhoneDigits(customer.phone);
    if (!customer.name || !phone) {
      setCustomerError(local('Enter a name and phone number.', 'نام و شماره تماس را وارد کنید.', 'نوم او د تلیفون شمېره ولیکئ.'));
      return;
    }
    const duplicate = allCustomers.find(entry => normalizedPhoneDigits(entry.phone) === phone);
    if (duplicate) {
      setCustomerError(local('Phone already registered to ', 'این شماره ثبت شده است به نام ', 'دا شمېره له دې نوم سره ثبت ده ') + duplicate.name);
      return;
    }
    setSavingCustomer(true);
    try {
      await storageService.saveCustomerAsync(customer);
      onCustomerUpdated();
      selectCustomer(customer);
      setNewCustomer(null);
    } catch (error) {
      setCustomerError(error instanceof Error ? error.message : String(error));
    } finally {
      setSavingCustomer(false);
    }
  };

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
    setQuery('');

    if (!customerId && !activeLine.pricePerUnit && !Object.keys(measurements).length && cust.preferredGarmentType) {
      const preferredConfig = garmentTypes.find(g =>
        g.key === cust.preferredGarmentType || g.nameEn === cust.preferredGarmentType ||
        g.nameFa === cust.preferredGarmentType || g.namePs === cust.preferredGarmentType
      );
      const preferredGarment = preferredConfig?.nameEn || cust.preferredGarmentType;
      if (garmentSelections.length === 1 && !activeLine.quantity) updateLine({garmentType:preferredGarment});
    }
    setShowCustomerSuggestions(false);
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
    if (garmentSelections.length === 1 && !activeLine.quantity && !activeLine.wearer && !activeLine.specialInstructions && !Object.keys(measurements).length && !Object.keys(designSelections).length) {
      updateLine({garmentType:garment.nameEn});
      setEditorOpen(true);
      return;
    }
    const line = { id: crypto.randomUUID(), garmentType: garment.nameEn, quantity: 0, measurements:{}, designSelections:{} };
    setGarmentSelections(current => [...current, line]);
    setActiveLineId(line.id);
    setEditorOpen(true);
  };

  const updateGarmentQuantity = (id: string, nextQuantity: number) => {
    if (!Number.isSafeInteger(nextQuantity) || nextQuantity < 1 || nextQuantity > 2147483647) return;
    setGarmentSelections(current => current.map(item =>
      item.id === id ? { ...item, quantity: nextQuantity, totalPrice: undefined } : item
    ));
  };

  const clearGarmentQuantity = (id: string) => {
    setGarmentSelections(current => current.map(item => item.id === id ? { ...item, quantity: 0, totalPrice: undefined } : item));
  };

  const removeGarment = async (id: string, label: string) => {
    const question = local('Remove this garment from the bill?', 'این لباس از بل حذف شود؟', 'دا کالی له بل څخه لرې شي؟');
    if (!await confirmRemoval(language, label, question)) return;
    setSaveError('');
    const next = garmentSelections.filter(item => item.id !== id);
    setGarmentSelections(next);
    if (activeLine.id === id) setActiveLineId(next[0]?.id || '');
    if (!next.length) document.querySelector<HTMLSelectElement>('.garment-picker')?.focus();
  };

  // Filtered measurement fields
  const filteredMeasurementFields = useMemo(() => {
    return measurementFields
      .filter(field => field.garmentCategory === activeGarmentKey || field.garmentCategory === 'all')
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [measurementFields, activeGarmentKey]);

  const copyMeasurements = (sourceId: string) => {
    const source = garmentSelections.find(line => line.id === sourceId);
    if (!source?.measurements) return;
    const sourceValues = source.measurements;
    const next = {...measurements};
    for (const field of filteredMeasurementFields) {
      if (next[field.key] !== undefined && next[field.key] !== '') continue;
      const suffix = field.key.replace(field.garmentCategory + '_', '');
      const original = measurementFields.find(candidate =>
        sourceValues[candidate.key] !== undefined && sourceValues[candidate.key] !== '' &&
        (candidate.key === field.key || (['shoulder','collar','chest','waist','hip'].includes(suffix) && candidate.key.replace(candidate.garmentCategory + '_', '') === suffix))
      );
      if (original) next[field.key] = sourceValues[original.key];
    }
    updateLine({measurements:next, wearer:activeLine.wearer || source.wearer});
  };
  const activeField = filteredMeasurementFields.find(field => field.id === focusedField);

  // Filtered design categories
  const filteredDesignCategories = useMemo(() => {
    return designCategories
      .filter(category => category.garmentCategory === activeGarmentKey || category.garmentCategory === 'all')
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [designCategories, activeGarmentKey]);

  const previousEntries = useMemo(() => {
    if (!editorOpen || !customerId || initialOrder) return [];
    const names = [activeGarmentKey, garmentType, activeGarmentConfig?.nameFa, activeGarmentConfig?.namePs];
    if (activeGarmentKey === 'perahan_tunban') names.push('Perahan Tunban','Pirahan Tunban','Kamiz and tunban');
    if (activeGarmentKey === 'wescott') names.push('Waistcoat','Westcoat');
    const phone = normalizedPhoneDigits(customerPhone);
    const entries = orders.filter(order => order.customerId
      ? order.customerId === customerId
      : Boolean(phone && normalizedPhoneDigits(order.customerPhone) === phone))
      .sort((a,b) => (b.orderDate || b.createdAt || '').localeCompare(a.orderDate || a.createdAt || ''))
      .flatMap(order => {
        const lines = order.items?.length ? order.items : [{...order, wearer: ''}];
        return lines.flatMap((line,index) => {
          if (!names.some(name => name && searchText(name) === searchText(line.garmentType))) return [];
          const sizes = {...(lines.length === 1 ? order.measurements : {}), ...line.measurements};
          const styles = {...(lines.length === 1 ? order.designSelections : {}), ...line.designSelections};
          return [{
            id:order.id + '-' + index,
            title:['#'+order.orderNumber, order.orderDate, line.wearer || (index+1)].filter(Boolean).join(' · '),
            wearer:line.wearer || '', sizes, styles,
            notes:line.specialInstructions || (lines.length === 1 ? order.specialInstructions : '') || ''
          }];
        });
      });
    const profile = matchedExistingCustomer?.standardMeasurements;
    if (profile) {
      const sizes = Object.fromEntries(filteredMeasurementFields.filter(f=>profile[f.key] != null && profile[f.key] !== '').map(f=>[f.key,profile[f.key]]));
      if (Object.keys(sizes).length) entries.push({id:'profile', title:local('Customer profile','پروفایل مشتری','د پېرودونکي پېژندپاڼه'), wearer:'', sizes, styles:{}, notes:''});
    }
    return entries.filter(entry=>Object.keys(entry.sizes).length || Object.keys(entry.styles).length || entry.notes);
  }, [editorOpen, customerId, initialOrder, activeGarmentKey, garmentType, activeGarmentConfig, customerPhone, orders, matchedExistingCustomer, filteredMeasurementFields, language]);

  const selectedHistory = previousEntries.filter(entry => historyIds.includes(entry.id));
  const addHistoryLines = () => {
    if (!selectedHistory.length) return;
    const reuse = !activeLine.wearer && !specialInstructions &&
      !Object.values(measurements).some(value => value !== '') && !Object.values(designSelections).some(Boolean);
    const copies: GarmentLine[] = selectedHistory.map((entry, index) => ({
      ...(reuse && index === 0 ? activeLine : { id: crypto.randomUUID(), garmentType, quantity: 0 }),
      wearer: entry.wearer,
      measurements: { ...entry.sizes },
      designSelections: { ...entry.styles },
      specialInstructions: entry.notes,
    }));
    setGarmentSelections(lines => reuse
      ? lines.flatMap(line => line.id === activeLine.id ? copies : [line])
      : [...lines, ...copies]);
    setActiveLineId(copies[0].id);
    closeEditor();
  };

  const handleSelectShopFabric = (fab: Fabric) => {
    setSelectedFabricId(fab.id);
    setFabricName(fab.name);
    setFabricColor(fab.color);

  };


  const setQuickDeliveryDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setDeliveryDate(d.toISOString().slice(0, 10));
  };

  // Save handler
  const handleSave = async () => {
    if (refundConflict || isSaving) return;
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

    if (!garmentSelections.length) {
      setSaveError(local('Add a garment before saving.', 'پیش از ذخیره یک لباس اضافه کنید.', 'له ثبت مخکې یو کالی زیات کړئ.'));
      return;
    }
    if (garmentSelections.some(item => !item.quantity)) {
      setSaveError(language === 'fa' ? 'تعداد هر لباس را وارد کنید.' : language === 'ps' ? 'د هرې جامې شمېر ولیکئ.' : 'Enter a quantity for each garment.');
      return;
    }
    if (garmentSelections.some(item=>item.pricePerUnit == null || !Number.isFinite(item.pricePerUnit) || item.pricePerUnit < 0)) {
      setSaveError(language==='en'?'Enter a unit price for each garment.':language==='fa'?'قیمت واحد هر لباس را وارد کنید.':'د هرې جامې بیه ولیکئ.');
      return;
    }
    if (totalGarmentQuantity > 2147483647) {
      setSaveError(language === 'fa' ? 'تعداد لباس بیش از حد زیاد است.' : language === 'ps' ? 'د جامو شمېر ډېر زیات دی.' : 'The total garment quantity is too large.');
      return;
    }
    if(initialOrder && paidInput===''){
      setSaveError(local('Enter the paid amount, or 0 for unpaid.','مبلغ پرداختی یا صفر را وارد کنید.','ورکړل شوې پیسې یا صفر ولیکئ.'));
      return;
    }
    if (!payment.valid || !Number.isFinite(totalAmount)) {
      setSaveError(local('Check the paid amount and bill total. Use up to two decimal places.','مبلغ پرداختی و مجموع را بررسی کنید. حداکثر دو رقم اعشار.','ورکړه او ټول قیمت وګورئ. تر دوو اعشاري رقمونو پورې.'));
      return;
    }
    if (initialOrder && payment.corrected && savedPaid>totalAmount && !returned) {
      setSaveError(local('Confirm the advance correction below.','اصلاح پیش‌پرداخت را تأیید کنید.','د پیشکۍ سمون تایید کړئ.'));
      return;
    }
    if (refundDue && !returned) {
      setSaveError(local('Confirm the refund in Payment before saving.', 'بازپرداخت را در بخش پرداخت تأیید کنید.', 'د ورکړې په برخه کې د پیسو بېرته ورکول تایید کړئ.'));
      document.getElementById('refund-confirm')?.focus();
      return;
    }
    if (!Number.isFinite(totalAmount) || !Number.isFinite(paidAmount) || totalAmount < 0 || paidAmount < 0 || paidAmount > totalAmount) {
      setSaveError(language === 'en' ? 'Enter valid amounts. Paid cannot exceed the total.' : language === 'fa' ? 'مبلغ پرداختی نباید از مبلغ کل بیشتر باشد.' : 'ورکړه باید له ټول مبلغ څخه زیاته نه وي.');
      return;
    }
    if (!isCustomerFabric && (!selectedFabric || !(Number(fabricMeters)>0))) {
      setSaveError(local('Choose shop fabric and enter metres.','تکه دکان و مقدار متر را انتخاب کنید.','د دوکان رخت او متر وټاکئ.'));
      return;
    }
    setIsSaving(true);
    setSaveError('');
    try {
      const savedItems: OrderItem[] = garmentSelections.map(item => {
        const config = garmentTypes.find(g => g.nameEn === item.garmentType || g.nameFa === item.garmentType || g.namePs === item.garmentType || g.key === item.garmentType);
        const garmentKey = config?.key;
        const {measurements = {}, designSelections = {}, specialInstructions = ''} = item;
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
        // Keep historical fields on their original line when shop settings change.
        const original = initialOrder?.items?.find(previous => previous.id === item.id);
        return {
          id: item.id,
          wearer: item.wearer,
          garmentType: config?.nameEn || item.garmentType,
          quantity: item.quantity,
          pricePerUnit: item.pricePerUnit ?? 0,
          totalPrice: lineTotal(item),
          measurements: Object.fromEntries(Object.entries({...original?.measurements,...itemMeasurements}).filter(([key])=>measurements[key] !== '')) ,
          designSelections: {...original?.designSelections, ...itemDesignSelections},
          fabricNotes: original && fabricName === (initialOrder?.fabricName || '') && fabricColor === (initialOrder?.fabricColor || '')
            ? original.fabricNotes
            : [fabricName, fabricColor].filter(Boolean).join(' - ') || undefined,
          specialInstructions: specialInstructions || undefined,
        };
      });
      const garmentSummary = savedItems.map(item => item.garmentType).join(' + ');
      // Reuse the same refund identity if the previous response was lost.
      const key = JSON.stringify(values);
      if (refundDue && refundAttempt.current?.key !== key) {
        refundAttempt.current = { key, id: crypto.randomUUID(), refundedAt: new Date().toISOString() };
      }
      const orderData: Order = {
        id: draftId,
        orderNumber: normalizedOrderNumber,
        customerId: customerId || 'cust_' + draftId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerWhatsApp: customerWhatsApp.trim() || customerPhone.trim(),
        garmentType: garmentSummary,
        quantity: totalGarmentQuantity,
        fabricId: isCustomerFabric ? undefined : selectedFabricId,
        fabricName: isCustomerFabric ? (fabricName || 'رخت از خود مشتری') : fabricName,
        fabricColor: fabricColor,
        fabricMeters: Number(fabricMeters) || 0,
        isCustomerFabric: isCustomerFabric,
        measurements: savedItems[0].measurements,
        designSelections: savedItems[0].designSelections,
        specialInstructions: savedItems.length === 1 ? savedItems[0].specialInstructions : undefined,
        cabinetSlot: initialOrder?.cabinetSlot,
        items: savedItems,
        materialCost: initialOrder?.materialCost ?? null,
        laborCost: initialOrder?.laborCost ?? null,
        totalAmount: Number(totalAmount) || 0,
        paidAmount,
        deliveryPayments: initialOrder?.deliveryPayments,
        refunds: refundDue ? [...(initialOrder?.refunds ?? []), {
          id: refundAttempt.current!.id, amount: refundDue, refundedAt: refundAttempt.current!.refundedAt, paidBefore: savedPaid, totalBefore: initialOrder?.totalAmount, totalAfter: totalAmount
        }] : initialOrder?.refunds,
        balanceAmount,
        paymentStatus,
        status: initialOrder?.status || 'pending',
        completedDate: initialOrder?.completedDate,
        deliveredDate: initialOrder?.deliveredDate,
        orderDate,
        deliveryDate,
        createdAt: initialOrder?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await onSave(orderData, false);
    } catch (error) {
      const detail = getErrorMessage(error);
      if (error instanceof Error && ['RefundAlreadyRecorded', 'RefundConflict'].includes(error.name)) {
        setRefundConflict(error.name === 'RefundAlreadyRecorded'
          ? local('Refund already recorded. Do not pay again. Refresh to see the updated bill.', 'بازپرداخت قبلاً ثبت شده است. دوباره پول ندهید. صفحه را تازه کنید.', 'پیسې مخکې بېرته ثبت شوې دي. بیا پیسې مه ورکوئ. پاڼه تازه کړئ.')
          : local('Order changed. Reload and check the latest prices and payments before editing.', 'سفارش تغییر کرده است. پیش از پرداخت صفحه را تازه و بازپرداخت‌ها را بررسی کنید.', 'فرمایش بدل شوی. پاڼه تازه کړئ او له ورکړې مخکې بېرته ورکړې وګورئ.'));
        window.scrollTo(0, 0);
        return;
      }
      if (refundDue) {
        setSaveError(local('Save not confirmed. Reconnect and retry Save Order without returning money again.', 'ذخیره تأیید نشد. پس از اتصال دوباره ذخیره کنید. پول را دوباره پس ندهید.', 'ثبت تایید نه شو. له نښلېدو وروسته بیا ثبت کړئ. پیسې بیا مه ورکوئ.') + ' ' + detail);
        return;
      }
      setSaveError(language === 'fa' ? `سفارش در دیتابیس ذخیره نشد: ${detail}` : language === 'ps' ? `فرمایش په ډیټابیس کې خوندي نه شو: ${detail}` : `Order was not saved: ${detail}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl min-w-0 mx-auto pb-20 animate-in fade-in duration-200">
      {draftError && <p role="alert" className="mb-3 rounded-xl bg-amber-100 p-3 text-amber-950">{language === 'en' ? 'Browser storage is unavailable. Keep this page open until the order saves.' : language === 'fa' ? 'ذخیره موقت در مرورگر در دسترس نیست.' : 'په براوزر کې لنډمهاله زېرمه نشته.'}</p>}
      {refundConflict && <div role="alert" className="sticky top-0 z-40 mb-3 rounded-xl border border-rose-400 bg-rose-50 p-4 font-bold text-rose-900">{refundConflict}</div>}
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
            disabled={isSaving || !!refundConflict}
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
      <div className="order-form-layout">
<section id="order-customer" className="ui-panel tone-blue bg-surface p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2 text-stone-900 font-extrabold text-sm">
              <span className="w-1.5 h-5 bg-teal-600 rounded-full inline-block" />
              <User className="w-4 h-4 text-teal-600" />
              <h2>{t.customerInfo}</h2>
            </div>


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
              aria-label={t.orderNumber}
                  value={orderNumber}
              onChange={event => {
                const nextValue = normalizeDigits(event.target.value).replace(/\s/g, '').toUpperCase();
                setOrderNumber(editingLegacyOrder ? nextValue : nextValue.replace(/\D/g, ''));
                setSaveError('');
              }}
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
            <div className="bill-customer">
              <div className="bill-search" onBlur={event=>{
                if (!event.currentTarget.contains(event.relatedTarget)) setShowCustomerSuggestions(false);
              }}>
                <label htmlFor="bill-search">{local('Customer name or phone','نام یا شماره تماس مشتری','د پېرودونکي نوم یا شمېره')}</label>
                <input id="bill-search" autoComplete="off" type="search" value={query} placeholder={t.search}
                  onFocus={()=>setShowCustomerSuggestions(true)}
                  onChange={event=>{setQuery(event.target.value);setShowCustomerSuggestions(true);}}
                  onKeyDown={event=>{
                    if (event.key==='Escape') setShowCustomerSuggestions(false);
                    if (event.key==='Enter' && matchingCustomers.length===1) selectCustomer(matchingCustomers[0]);
                  }}/>
                {showCustomerSuggestions && <div className="bill-results">
                  {matchingCustomers.map(customer=><button type="button" key={customer.id} onClick={()=>selectCustomer(customer)}>
                    <strong>{customer.name}</strong><bdi>{customer.phone}</bdi>
                  </button>)}
                  {!matchingCustomers.length && <p>{t.noDataFound}</p>}
                </div>}
              </div>
              <button type="button" className="bill-add" onClick={openCustomerDialog}>+ {t.customer}</button>
              {customerName && <div className="bill-selection">
                <strong id="order-customer-name">{customerName}</strong>
                <bdi id="order-customer-phone">{customerPhone}</bdi>
                {customerId && <small>ID · <bdi>{customerId}</bdi></small>}
              </div>}
            </div>
            {newCustomer && <dialog className="bill-dialog" aria-labelledby="bill-create-title"
              ref={node=>{if(node && !node.open) node.showModal();}}
              onCancel={event=>{if(savingCustomer) event.preventDefault(); else setNewCustomer(null);}}>
              <form onSubmit={saveCustomer}>
                <header><h2 id="bill-create-title">{local('Add customer','ثبت مشتری جدید','نوی پېرودونکی ثبت کړئ')}</h2>
                  <button type="button" aria-label={t.cancel} disabled={savingCustomer} onClick={()=>setNewCustomer(null)}><X size={20}/></button>
                </header>
                <label>{t.customerName} *<input required value={newCustomer.name} onChange={e=>setNewCustomer({...newCustomer,name:e.target.value})}/></label>
                <label>{t.contactNumber} *<input required type="tel" dir="ltr" value={newCustomer.phone} onChange={e=>setNewCustomer({...newCustomer,phone:e.target.value})}/></label>
                <label>{local('Address','آدرس','پته')}<input value={newCustomer.address} onChange={e=>setNewCustomer({...newCustomer,address:e.target.value})}/></label>
                {customerError && <p role="alert">{customerError}</p>}
                <footer><button className="bill-add" disabled={savingCustomer}>{savingCustomer?t.loading:local('Save customer','ثبت مشتری','پېرودونکی ثبت کړئ')}</button>
                  <button type="button" disabled={savingCustomer} onClick={()=>setNewCustomer(null)}>{t.cancel}</button>
                </footer>
              </form>
            </dialog>}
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



            <select value="" className="garment-picker" aria-label={language === 'fa' ? 'افزودن نوع لباس' : language === 'ps' ? 'د جامې ډول زیات کړئ' : 'Add garment type'}
              onChange={event => {
                const selected = garmentTypes.find(garment => garment.key === event.target.value);
                if (selected) addOrActivateGarment(selected);
              }}>
              <option value="" disabled>{language === 'fa' ? 'افزودن نوع لباس' : language === 'ps' ? 'د جامې ډول زیات کړئ' : 'Add garment type'}</option>
              {garmentTypes.map(garment =>
                <option key={garment.key} value={garment.key}>{language === 'fa' ? garment.nameFa : language === 'ps' ? garment.namePs : garment.nameEn}</option>
              )}
            </select>

            {garmentSelections.length > 0 && <>
            <div className="garment-cards grid gap-2 sm:grid-cols-2">
              {garmentSelections.map(item => {
                const config = garmentTypes.find(g => g.nameEn === item.garmentType);
                const itemName = config ? (language === 'ps' ? config.namePs : language === 'fa' ? config.nameFa : config.nameEn) : item.garmentType;
                const garmentLabel = itemName + ' · ' + (item.wearer || garmentSelections.indexOf(item)+1);
                const removeLabel = local('Remove', 'حذف', 'لرې کول') + ' ' + garmentLabel;
                const isActive = item.id === activeLine.id;
                return (
                  <div key={item.id} className={`garment-line rounded-xl border p-2.5 transition ${isActive ? 'border-teal-400 bg-teal-50 ring-1 ring-teal-200' : 'border-stone-200 bg-surface'}`}>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <button type="button" onClick={() => { setActiveLineId(item.id); setEditorOpen(true); }} className="garment-open min-w-0 text-start cursor-pointer">
                        <span className="block break-words text-xs font-extrabold text-stone-900">{garmentLabel}</span>
                        <span className="text-[10px] text-stone-500">{isActive ? (language === 'en' ? 'Editing now' : language === 'fa' ? 'در حال ویرایش' : 'اوس سمول کېږي') : (language === 'en' ? 'Select to edit' : language === 'fa' ? 'برای ویرایش انتخاب کنید' : 'د سمون لپاره وټاکئ')}</span>
                      </button>
                      <button type="button" className="garment-remove" disabled={isSaving || !!refundConflict}
                        onClick={() => removeGarment(item.id, garmentLabel)} title={removeLabel} aria-label={removeLabel}>
                        <X size={18} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="line-quantity flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-stone-600">{t.quantity}</span>
                      <div className="garment-stepper">
                        <button type="button" disabled={item.quantity <= 1} onClick={() => updateGarmentQuantity(item.id, item.quantity - 1)}
                          aria-label={language === 'fa' ? 'کم کردن تعداد' : language === 'ps' ? 'شمېر کم کړئ' : 'Decrease quantity'}><Minus className="h-4 w-4" /></button>
                        <input type="text" inputMode="numeric" value={item.quantity || ''}
                          aria-label={itemName + ' ' + t.quantity}
                          onChange={event => {
                            const value = normalizeDigits(event.target.value);
                            if (value === '') clearGarmentQuantity(item.id);
                            else if (/^[0-9]+$/.test(value)) updateGarmentQuantity(item.id, Number(value));
                          }} />
                        <button type="button" onClick={() => updateGarmentQuantity(item.id, item.quantity + 1)}
                          aria-label={language === 'fa' ? 'زیاد کردن تعداد' : language === 'ps' ? 'شمېر زیات کړئ' : 'Increase quantity'}><Plus className="h-4 w-4" /></button>
                      </div>
                    </div>
                    <label className="line-price"><span>{priceLabel} ({currencySymbol})</span>
                      <input type="number" min="0" step="any" inputMode="decimal" aria-label={[priceLabel,itemName,item.wearer || garmentSelections.indexOf(item)+1].join(' · ')} value={item.pricePerUnit ?? ''} onChange={e=>{
                        const pricePerUnit = e.target.value === '' ? undefined : e.target.valueAsNumber;
                        setGarmentSelections(lines=>lines.map(line=>line.id===item.id ? {...line,pricePerUnit,totalPrice:undefined} : line));
                      }}/>
                    </label>
                    <div className="line-subtotal">{t.totalAmount} <strong>{lineTotal(item).toLocaleString()} {currencySymbol}</strong></div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg bg-sky-50 px-3 py-2 text-[11px] font-semibold text-sky-900 border border-sky-100">
              {language === 'en' ? 'Tap a garment name to edit measurements and design' : language === 'fa' ? 'برای ویرایش اندازه و دیزاین روی نام لباس بزنید' : 'د اندازو او ډیزاین د سمون لپاره د کالي پر نوم کلیک وکړئ'}
            </div>
            </>}
          </div>
        </section>
<div className="order-details">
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
                    {language === 'fa' ? 'انتخاب رخت:' : language === 'ps' ? 'رخت وټاکئ' : 'Select Fabric from Dropdown:'}
                  </label>
                  <select
                    required value={selectedFabricId}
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
                    <span className="font-mono font-black text-sm text-teal-700">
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
                    required step=".01" min=".01"
                    value={fabricMeters}
                    onChange={e => setFabricMeters(e.target.value === '' ? '' : e.target.valueAsNumber)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold text-stone-900 focus:bg-surface focus:border-teal-600 outline-hidden"
                  />
                  {/* Quick Meters chips */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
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
                    : language === 'ps' ? 'پېرودونکي خپل رخت راوړی' : 'Customer Provided Their Own Fabric'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    {language === 'fa' ? 'مشخصات / نوعیت یا رنگ رخت مشتری:' : language === 'ps' ? 'د رخت ډول او رنګ' : 'Customer Fabric Details & Color:'}
                  </label>
                  <input
                    type="text"
                    value={fabricName}
                    onChange={e => setFabricName(e.target.value)}
                    placeholder={local("e.g. cream cotton", "مثال: تکه نخی کرمی", "لکه کریمي پنبه يي ټوکر")}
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
                    onChange={e => setFabricMeters(e.target.value === '' ? '' : e.target.valueAsNumber)}
                    className="w-full px-3 py-2 bg-surface border border-teal-300 rounded-xl text-xs font-mono font-bold text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              </div>
            </div>
          )}
        </section>
{editorOpen && <dialog className="garment-editor" aria-label={localizedActiveGarmentName} ref={node=>{ if (node && !node.open) node.showModal(); }} onCancel={closeEditor} onKeyDown={e=>{if(e.key==="Enter" && e.target instanceof HTMLInputElement)e.preventDefault();}}><header><strong>{localizedActiveGarmentName} · {activeLine.wearer || garmentSelections.indexOf(activeLine)+1}</strong><button type="button" aria-label={language==='en'?'Back to bill':language==='fa'?'بازگشت به بل':'بل ته ستنېدل'} onClick={closeEditor}><ArrowLeft size={18}/></button></header>
{previousEntries.length > 0 && <section className="bill-history" key={activeLine.id}>
  <header>
    <strong>{local('Previous bills','بل‌های قبلی','مخکیني بلونه')}</strong>
    <button type="button" onClick={()=>updateLine({measurements:{},designSelections:{},specialInstructions:'',wearer:''})}>
      + {local('New measurements','اندازه جدید','نوې اندازې')}
    </button>
  </header>
  <div className="history-list">
    {previousEntries.map(entry=>{
      const sizeText = Object.entries(entry.sizes).map(([key,value])=>{
        const field=measurementFields.find(f=>f.key===key);
        return (field ? local(field.labelEn,field.labelFa,field.labelPs) : key) + ' ' + value;
      }).join(' · ');
      const styleText = Object.entries(entry.styles).map(([key,value])=>{
        const category=designCategories.find(c=>c.key===key);
        return (category ? local(category.titleEn,category.titleFa,category.titlePs) : key) + ' — ' + value;
      }).join(' · ');
      return <div key={entry.id} className="history-row">
        <label>
          <input type="checkbox" checked={historyIds.includes(entry.id)} aria-label={entry.title}
            onChange={event => {
              const checked = event.target.checked;
              setHistoryIds(ids => checked ? [...ids, entry.id] : ids.filter(id => id !== entry.id));
            }} />
        </label>
        <details>
        <summary>{entry.title}</summary>
        {sizeText && <p><b>{t.measurements}</b> {sizeText}</p>}
        {styleText && <p><b>{local('Design','دیزاین','ډیزاین')}</b> {styleText}</p>}
        {entry.notes && <p>{entry.notes}</p>}
        <div className="history-actions">
          <button type="button" onClick={()=>updateLine({measurements:{...entry.sizes},designSelections:{...entry.styles},specialInstructions:entry.notes,wearer:entry.wearer})}>{local('Use a copy','استفاده از کاپی','کاپي وکاروئ')}</button>
          {sizeText && <button type="button" onClick={()=>updateLine({measurements:{...entry.sizes},wearer:entry.wearer || activeLine.wearer})}>{local('Sizes only','فقط اندازه','یوازې اندازې')}</button>}
          {(styleText || entry.notes) && <button type="button" onClick={()=>updateLine({designSelections:{...entry.styles},specialInstructions:entry.notes})}>{local('Design only','فقط دیزاین','یوازې ډیزاین')}</button>}
        </div>
        </details>
      </div>;
    })}
  </div>
  {selectedHistory.length > 0 && <button type="button" className="history-add" onClick={addHistoryLines}>
    {local('Add to bill','افزودن به بل','بل ته زیاتول')} ({selectedHistory.length})
  </button>}
</section>}
<label>{language==='en'?'Wearer name (optional)':language==='fa'?'نام پوشنده (اختیاری)':'د اغوستونکي نوم (اختیاري)'}<input value={activeLine.wearer || ''} onChange={e=>updateLine({wearer:e.target.value})}/></label>
{garmentSelections.some(line=>line.id!==activeLine.id && Object.keys(line.measurements || {}).length>0) && <label>{language==='en'?'Copy matching measurements from':language==='fa'?'کاپی اندازه‌های مشترک از':'ورته اندازې کاپي کړئ'} <select value="" onChange={e=>copyMeasurements(e.target.value)}><option value="">—</option>{garmentSelections.map((line,i)=>line.id!==activeLine.id && Object.keys(line.measurements || {}).length>0 && <option key={line.id} value={line.id}>{i+1}. {line.wearer} · {line.garmentType}</option>)}</select></label>}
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

          <div className="measurement-layout">
            {showGuide && (
              <MeasurementGuide
                vest={isVest}
                name={localizedActiveGarmentName}
                field={activeField?.labelEn || ''}
                caption={activeField ? (language === 'fa' ? activeField.labelFa : language === 'ps' ? activeField.labelPs : activeField.labelEn) : ''}
              />
            )}
            <div className="measurement-grid">
            {filteredMeasurementFields.map(field => {
              const label = language === 'ps' 
                ? field.labelPs 
                : language === 'fa' 
                ? field.labelFa 
                : field.labelEn;

              const val = measurements[field.key] ?? '';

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
                        setMeasurements({ ...measurements, [field.key]: v });
                      }}
                      inputMode="decimal"
                      aria-label={label}
                      className="w-full px-2.5 py-1.5 bg-surface border border-stone-200 rounded-lg text-sm font-mono font-black text-center text-stone-900 focus:outline-hidden focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                    />
                  </div>

                </div>
              );
            })}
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

                  {cat.options.length > 0 && <select aria-label={title} className="w-full rounded-lg border p-2" value={currentVal} onChange={e=>updateLine({designSelections:{...designSelections,[cat.key]:e.target.value}})}>
                    <option value="">—</option>
                    {currentVal && !cat.options.some(opt=>[opt.nameEn,opt.nameFa,opt.namePs].includes(currentVal)) && <option>{currentVal}</option>}
                    {cat.options.map(opt=><option key={opt.id} value={[opt.nameEn,opt.nameFa,opt.namePs].includes(currentVal) ? currentVal : language==='ps'?opt.namePs:language==='fa'?opt.nameFa:opt.nameEn}>{language==='ps'?opt.namePs:language==='fa'?opt.nameFa:opt.nameEn}</option>)}
                  </select>}

                  {cat.allowCustomInput && (
                    <input
                      type="text"
                      value={currentVal}
                      onChange={e => updateLine({designSelections:{...designSelections,[cat.key]:e.target.value}})}
                      aria-label={title}
                      placeholder={cat.options.length ? (language === 'fa' ? 'مدل دلخواه' : language === 'ps' ? 'خپل ډیزاین' : 'Custom style') : undefined}
                      className="w-full px-3 py-1.5 bg-surface border border-stone-200 rounded-lg text-xs focus:outline-hidden focus:border-teal-600"
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-3">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {t.specialNotes}
              </label>
              <textarea
                rows={2}
                aria-label={t.specialNotes}
                value={specialInstructions}
                onChange={e => setSpecialInstructions(e.target.value)}
                placeholder={language === 'fa' ? 'مثال: کالر یی نرم باشد، دوخت زنجیری...' : 'e.g. Soft collar, special stitching...'}
                className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:bg-surface focus:border-teal-600 outline-hidden"
              />
          </div>
        </section>

</dialog>}
<section id="order-delivery" className="ui-panel tone-slate bg-surface p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-stone-900 font-extrabold text-sm border-b border-stone-100 pb-3">
            <span className="w-1.5 h-5 bg-teal-600 rounded-full inline-block" />
            <PackageCheck className="w-4 h-4 text-teal-600" />
            <span>{t.deliveryDate}</span>
          </div>

          <div>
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
                  <bdi dir="ltr">+3</bdi> {local('Days', 'روز', 'ورځې')}
                </button>
                <button
                  type="button"
                  onClick={() => setQuickDeliveryDays(5)}
                  className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 rounded-lg text-[11px] font-bold text-stone-700 cursor-pointer"
                >
                  <bdi dir="ltr">+5</bdi> {local('Days', 'روز', 'ورځې')}
                </button>
                <button
                  type="button"
                  onClick={() => setQuickDeliveryDays(7)}
                  className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 rounded-lg text-[11px] font-bold text-stone-700 cursor-pointer"
                >
                  <bdi dir="ltr">+7</bdi> {local('Days', 'روز', 'ورځې')}
                </button>
              </div>
            </div>
          </div>

        </section>
<section id="order-payment" className="ui-panel tone-sage bg-surface p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2 text-stone-900 font-black text-sm">
              <DollarSign className="w-4 h-4 text-teal-600" />
              <span>{language === 'en' ? 'Payment' : language === 'fa' ? 'پرداخت' : 'ورکړه'}</span>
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
                  readOnly value={garmentSelections.some(item=>item.pricePerUnit != null) ? totalAmount : ''}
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
                  min={payment.minimum} step="0.01" inputMode="decimal" value={paidInput} disabled={isSaving || !!refundConflict}
                  onChange={e=>{setPaidInput(e.target.value===''?'':e.target.valueAsNumber);setSaveError('')}}
                  className="w-full px-3.5 py-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-base font-mono font-black text-emerald-900 focus:bg-surface focus:border-emerald-600 outline-hidden"
                />
                <span className="absolute end-3 top-3 text-xs text-emerald-600 font-bold">
                  {currencySymbol}
                </span>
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
          {initialOrder && !refundConflict && <div className="mt-2 rounded-xl bg-teal-50 p-3 text-xs text-teal-950" aria-live="polite">
            {local('Enter the total already paid. This corrects the original advance. For a new payment use Business Accounts.','کل پرداخت‌شده را وارد کنید. پیش‌پرداخت اصلی اصلاح می‌شود. پرداخت جدید را در حساب‌های مالی ثبت کنید.','ټولې ورکړل شوې پیسې ولیکئ. اصلي پیشکي سمېږي. نوې ورکړه په مالي حسابونو کې ثبت کړئ.')}
            {payment.minimum>0 && <strong className="block">{local('Minimum after later payments','حداقل با پرداخت‌های بعدی','د وروستیو ورکړو لږ تر لږه اندازه')} · {payment.minimum} {currencySymbol}</strong>}
            {payment.corrected && paidInput!=='' && <strong className="block">{payment.valid ? local('Corrected advance','پیش‌پرداخت اصلاح‌شده','سمه شوې پیشکي')+' · '+payment.advance+' '+currencySymbol : local('Check the paid amount','پرداخت را بررسی کنید','ورکړه وګورئ')}</strong>}
          </div>}
          {refundConflict && <div className="p-3 font-bold text-rose-800">{refundConflict}</div>}
          {initialOrder && payment.corrected && payment.valid && savedPaid>totalAmount && <label className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm">
            <input type="checkbox" checked={returned} onChange={e=>{setReturned(e.target.checked);setSaveError('')}}/>
            {local('The old advance was incorrect. No cash was refunded.','پیش‌پرداخت قبلی اشتباه بود. پولی برگشت داده نشد.','پخوانۍ پیشکي ناسمه وه. پیسې بېرته نه دي ورکړل شوې.')}
          </label>}
          {!refundConflict && refundDue > 0 && garmentSelections.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950">
              <strong role="alert">{local('Refund due','مبلغ قابل بازپرداخت','بېرته ورکول کېدونکې پیسې')} <bdi>{refundDue} {currencySymbol}</bdi></strong>
              <p>{t.paidAmount} <bdi>{savedPaid}</bdi> → {local('Net paid after refund','پرداخت خالص پس از بازپرداخت','له بېرته ورکړې وروسته خالصې پیسې')} <bdi>{totalAmount} {currencySymbol}</bdi></p>
              <label className="flex items-center gap-2 mt-2 font-bold cursor-pointer">
                <input id="refund-confirm" type="checkbox" className="size-5 shrink-0" checked={returned}
                  onChange={e => { setReturned(e.target.checked); setSaveError(''); }} />
                {local('I returned the difference to the customer. Record it on save.', 'تفاوت را به مشتری پس دادم. هنگام ذخیره ثبت شود.', 'توپیر مې پېرودونکي ته بېرته ورکړ. د خوندي کولو پر مهال یې ثبت کړئ.')}
              </label>
            </div>
          )}
        </section>
</div>
</div>
<div className="order-save-bar no-print">
          <button
            type="button"
            disabled={isSaving || !!refundConflict}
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
  );
};
