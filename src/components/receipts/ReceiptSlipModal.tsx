import { RefundHistory } from '../accounts/RefundHistory';
import { flushSync } from 'react-dom';
import { normalizeDigits } from '../../lib/search';
import React, { useRef, useState, useEffect } from 'react';
import { 
  Order, 
  ShopSettings, 
  Language, 
  MeasurementField, 
  DesignCategory,
  ReceiptPaperFormat
} from '../../types';
import { translations } from '../../translations/i18n';
import { BarcodeView } from './BarcodeView';
import { QrCodeView } from './QrCodeView';
import { 
  Printer, 
  Download, 
  X, 
  Check, 
  Scissors, 
  Sparkles, 
  FileText,
  User,
  Calendar,
  Phone,
  MapPin,
  Clock,
  ArrowRightLeft,
  CheckCircle2,
  FileSpreadsheet
} from 'lucide-react';
import { printReceiptElement, downloadReceiptPdf } from '../../services/printService';

export type ReceiptSlipMode = 'tailor' | 'customer';
const SHOP_QR_URL = window.location.origin;

const LEGACY_MEASUREMENT_FIELDS: Record<string, {
  en: string;
  fa: string;
  ps: string;
  sortOrder: number;
}> = {
  qad: { en: 'Length (Qad)', fa: 'قد', ps: 'قد', sortOrder: 1 },
  shana: { en: 'Shoulder (Shana)', fa: 'شانه', ps: 'شانه', sortOrder: 2 },
  chati: { en: 'Chest (Chati)', fa: 'چاتی (سینه)', ps: 'چاتی (سینه)', sortOrder: 5 },
  baghal: { en: 'Armpit (Baghal)', fa: 'بغل', ps: 'بغل', sortOrder: 6 },
  kamar: { en: 'Waist (Kamar)', fa: 'کمر', ps: 'کمر', sortOrder: 7 },
  pacha: { en: 'Bottom (Pacha)', fa: 'پاچه', ps: 'پاچه', sortOrder: 10 },
};

const humanizeStoredKey = (key: string) => key
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  .replace(/[_-]+/g, ' ')
  .replace(/\b\w/g, character => character.toUpperCase());

interface ReceiptSlipModalProps {
  orders?: Order[];
  sheetsOnly?: boolean;
  order: Order;
  shopSettings: ShopSettings;
  measurementFields?: MeasurementField[];
  designCategories?: DesignCategory[];
  language: Language;
  initialMode?: ReceiptSlipMode;
  onClose: () => void;
}

const copy = {
  en: {
    contact: 'Contact',
    address: 'Address',
    bill: 'Bill No.',
    customer: 'Customer',
    garment: 'Garment',
    garments: 'Garments',
    quantity: 'Qty',
    orderDate: 'Order Date',
    returnDate: 'Return Date',
    deliveryDate: 'Delivery Date',
    totalBill: 'Total Amount',
    totalPaid: 'Total Paid',
    totalRemaining: 'Total Balance',
    specs: 'Specs / Design',
    shape: 'Style / Selection',
    measurements: 'Measurements',
    value: 'Value',
    tailorNotes: 'Tailor Notes',
    noMeasurements: 'No measurements recorded',
    noDesign: 'Standard Style',
    tailorSlipTitle: 'Tailor Production Slip',
    customerReceiptTitle: 'Customer Receipt',
    fabricSource: 'Fabric Source',
    fabricDetails: 'Fabric Details',
    customerFabric: 'Customer Own Fabric',
    shopFabric: 'Shop Fabric',
    phoneBarcode: 'Customer Barcode',
    billBarcode: 'Bill Barcode',
  },
  fa: {
    contact: 'شماره تماس',
    address: 'آدرس',
    bill: 'شماره بل',
    customer: 'مشتری',
    garment: 'لباس',
    garments: 'لباس‌ها',
    quantity: 'تعداد',
    orderDate: 'تاریخ ثبت',
    returnDate: 'تاریخ واپسی',
    deliveryDate: 'تاریخ تحویل',
    totalBill: 'جمله',
    totalPaid: 'جمله پرداخت',
    totalRemaining: 'جمله باقیات',
    specs: 'مشخصات',
    shape: 'شکل',
    measurements: 'اندازه‌ها',
    value: 'مقدار',
    tailorNotes: 'یادداشت خیاط',
    noMeasurements: 'اندازه‌ای ثبت نشده',
    noDesign: 'استایل ساده',
    tailorSlipTitle: 'برگه مشخصات و اندازه خیاط',
    customerReceiptTitle: 'قبض حساب مشتری',
    fabricSource: 'منبع رخت',
    fabricDetails: 'مشخصات تکه (پارچه)',
    customerFabric: 'تکه از خود مشتری',
    shopFabric: 'تکه از دکان',
    phoneBarcode: 'بارکود مشتری',
    billBarcode: 'بارکود بل',
  },
  ps: {
    contact: 'د اړیکې شمېره',
    address: 'پته',
    bill: 'د بِل شمېره',
    customer: 'پېرودونکی',
    garment: 'کالي',
    garments: 'کالي',
    quantity: 'تعداد',
    orderDate: 'د ثبت نېټه',
    returnDate: 'د واپسی نېټه',
    deliveryDate: 'د سپارلو نېټه',
    totalBill: 'جمله (ټول)',
    totalPaid: 'جمله پرداخت',
    totalRemaining: 'جمله باقیات',
    specs: 'ځانګړنې',
    shape: 'شکل / بڼه',
    measurements: 'اندازې',
    value: 'اندازه',
    tailorNotes: 'د خیاط یادښت',
    noMeasurements: 'اندازې نه دي ثبت شوي',
    noDesign: 'ساده سټایل',
    tailorSlipTitle: 'د خیاط کاري پاڼه او اندازې',
    customerReceiptTitle: 'د پیرودونکي رسید او بِل',
    fabricSource: 'د رخت سرچینه',
    fabricDetails: 'د رخت / ټوکر مشخصات',
    customerFabric: 'د مشتري خپل رخت',
    shopFabric: 'د دوکان رخت',
    phoneBarcode: 'د پیرودونکي بارکوډ',
    billBarcode: 'د بِل بارکوډ',
  },
} as const;

export const ReceiptSlipModal: React.FC<ReceiptSlipModalProps> = ({
  order,
  shopSettings,
  measurementFields = [],
  designCategories = [],
  language,
  initialMode = 'tailor', orders = [], sheetsOnly = false,
  onClose,
}) => {
  const t = translations[language];
  const dict = copy[language];

  // Active slip mode: workshop slip or customer receipt.
  const [activeMode, setActiveMode] = useState<ReceiptSlipMode>(initialMode);
  const [printFormat, setPrintFormat] = useState<ReceiptPaperFormat>(
    shopSettings.receiptFormat === 'thermal58' || shopSettings.receiptFormat === 'thermal80'
      ? 'a5'
      : shopSettings.receiptFormat || 'a5'
  );
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  // References for printable DOM elements
  const mainPrintRef = useRef<HTMLDivElement>(null);
  const allSheetsRef = useRef<HTMLDivElement>(null);
  const [exportOrder,setExportOrder] = useState<Order|null>(null);
  const [exportError,setExportError] = useState('');
  const exportRef = useRef<HTMLDivElement>(null);
  const tailorPrintRef = useRef<HTMLDivElement>(null);
  const customerPrintRef = useRef<HTMLDivElement>(null);

  // Shop details by language
  const localized = (en?: string, fa?: string, ps?: string) =>
    [language === 'ps' ? ps : language === 'fa' ? fa : en, en, fa, ps]
      .find(value => value?.trim())?.trim() || '';
  const shopName = localized(shopSettings.shopNameEn, shopSettings.shopNameFa, shopSettings.shopNamePs) || 'Rayan Tailor Management';
  const shopAddress = localized(shopSettings.addressEn, shopSettings.addressFa, shopSettings.addressPs);
  const footer = localized(shopSettings.receiptFooterEn, shopSettings.receiptFooterFa, shopSettings.receiptFooterPs);
  const phones = [...new Set([shopSettings.phone1?.trim(), shopSettings.phone2?.trim()].filter(Boolean))];
  const shopContact = <div className="min-w-0 text-center leading-tight [overflow-wrap:anywhere]">
    <h1 dir="auto" className="text-base font-black font-serif">{shopName}</h1>
    {phones.length > 0 && <div dir="ltr" className="font-mono text-[11px] font-bold">{phones.join(' · ')}</div>}
    {shopSettings.whatsapp?.trim() && <div dir="ltr" className="text-[10px]">WhatsApp · {shopSettings.whatsapp}</div>}
  </div>;
  const receiptNote = footer && <p dir="auto" className="mt-1 text-center text-[10px] font-bold whitespace-pre-line [overflow-wrap:anywhere]">{footer}</p>;

  const currencySymbol = language === 'ps'
    ? (shopSettings.currencyPs || 'افغانۍ')
    : language === 'fa'
    ? (shopSettings.currencyFa || 'افغانی')
    : (shopSettings.currencySymbol || shopSettings.currencyEn || 'AFN');

  const logoUrl = shopSettings.logoUrl || '/rayan-logo.jpg';
  const showLogo = shopSettings.receiptShowLogo !== false;
  const showBarcode = shopSettings.receiptShowBarcode !== false;
  const fabricSourceLabel = order.isCustomerFabric ? dict.customerFabric : dict.shopFabric;

  // Build print rows from the order snapshot first. Current settings supply labels and
  // ordering, but removed settings must never hide measurements from historical orders.
  const buildMeasurementEntries = (values: Order['measurements'] | undefined) => {
    const fieldByKey = new Map(measurementFields.map(field => [field.key, field]));
    return Object.entries(values || {})
      .map(([key, value], sourceIndex) => {
        const field = fieldByKey.get(key);
        const legacyField = LEGACY_MEASUREMENT_FIELDS[key];
        const label = field
          ? localized(field.labelEn, field.labelFa, field.labelPs) || humanizeStoredKey(key)
          : legacyField?.[language] || humanizeStoredKey(key);
        const sortOrder = field?.sortOrder ?? legacyField?.sortOrder ?? 10_000 + sourceIndex;
        return {
          key,
          label,
          value: value !== undefined && value !== '' && value !== null ? String(value) : '',
          sortOrder,
          sourceIndex,
        };
      })
      .filter(entry => Boolean(entry.value))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.sourceIndex - b.sourceIndex)
      .map(({ sortOrder: _sortOrder, sourceIndex: _sourceIndex, ...entry }) => entry);
  };

  const buildDesignEntries = (values: Order['designSelections'] | undefined) => {
    const categoryByKey = new Map(designCategories.map(category => [category.key, category]));
    return Object.entries(values || {})
      .map(([key, value], sourceIndex) => {
        const category = categoryByKey.get(key);
        const option = category?.options.find(
          item => item.nameEn === value || item.nameFa === value || item.namePs === value
        );
        const title = category
          ? localized(category.titleEn, category.titleFa, category.titlePs) || humanizeStoredKey(key)
          : humanizeStoredKey(key);
        const displayValue = option
          ? localized(option.nameEn, option.nameFa, option.namePs) || value
          : value;
        return {
          key,
          title,
          value: displayValue,
          sortOrder: category?.sortOrder ?? 10_000 + sourceIndex,
          sourceIndex,
        };
      })
      .filter(entry => entry.value !== undefined && entry.value !== '' && entry.value !== null)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.sourceIndex - b.sourceIndex)
      .map(({ sortOrder: _sortOrder, sourceIndex: _sourceIndex, ...entry }) => entry);
  };

  // Active values for older single-garment orders.
  const activeMeasurements = buildMeasurementEntries(order.measurements);

  const activeDesignItems = buildDesignEntries(order.designSelections);

  // Garment type translation
  const garmentKeys = ['perahanTunban', 'waistcoat', 'suit', 'coatKorti', 'kameezShalwar', 'kurta', 'otherGarment'] as const;
  const localizeGarmentType = (garmentType: string) => {
    if (/^(kamiz and tunban|perahan tunban|perahan_tunban)$/i.test(garmentType)) return t.perahanTunban;
    if (/^(waistcoat|wescott|westcoat)$/i.test(garmentType)) return t.waistcoat;
    const garmentKey = garmentKeys.find(key =>
      translations.en[key] === garmentType || translations.fa[key] === garmentType || translations.ps[key] === garmentType
    );
    return garmentKey ? t[garmentKey] : garmentType;
  };
  const receiptItems = order.items?.length
    ? order.items.map(item => {
        // Early versions created a single item shell while keeping the real values
        // on the order itself. Merge that snapshot only for a one-garment order;
        // multi-garment orders must remain isolated per item.
        const measurementSnapshot = order.items?.length === 1
          ? { ...(order.measurements || {}), ...(item.measurements || {}) }
          : item.measurements;
        const designSnapshot = order.items?.length === 1
          ? { ...(order.designSelections || {}), ...(item.designSelections || {}) }
          : item.designSelections;
        return {
          id: item.id,
          name: [localizeGarmentType(item.garmentType),item.wearer].filter(Boolean).join(' · '),
          notes: item.specialInstructions,
          quantity: item.quantity,
          unitPrice:item.pricePerUnit, amount:item.totalPrice,
          measurements: buildMeasurementEntries(measurementSnapshot),
          designs: buildDesignEntries(designSnapshot),
        };
      })
    : order.garmentType.split(/\s*\+\s*/).map((garmentType, index) => ({
        id: `legacy-${index}`,
        unitPrice:order.garmentType.includes('+') ? undefined : order.totalAmount / Math.max(1,order.quantity || 1),
        amount:order.garmentType.includes('+') ? undefined : order.totalAmount,
        notes: order.specialInstructions,
        name: localizeGarmentType(garmentType),
        quantity: index === 0 ? (order.quantity || 1) : 1,
        measurements: index === 0 ? activeMeasurements : [],
        designs: index === 0 ? activeDesignItems : [],
      }));

  const [sheetIndex,setSheetIndex] = useState(0);
  const sheet = receiptItems[sheetIndex] || receiptItems[0];
  // Formatting delivery date with time
  const formattedDeliveryDate = order.deliveryDate ? order.deliveryDate : '';
  const orderDateWithTime = order.orderDate || order.createdAt?.slice(0, 10) || new Date().toISOString().slice(0, 10);

  // Print Active Slip
  const handlePrint = async (targetElement?: HTMLElement | null) => {
    const el = targetElement || mainPrintRef.current;
    if (!el) return;

    await printReceiptElement(el, {
      title: `${shopName} - ${order.orderNumber} - ${activeMode.toUpperCase()}`,
      pageFormat: printFormat,
      dir: language === 'en' ? 'ltr' : 'rtl',
      onStart: () => setIsPrinting(true),
      onComplete: () => setIsPrinting(false),
      onError: (err) => {
        console.error('Print failed:', err);
        setIsPrinting(false);
      }
    });
  };

  // Download PDF
  const handleDownloadPdf = async (modeToDownload: ReceiptSlipMode = activeMode) => {
    if (modeToDownload === 'tailor' && printFormat === 'a6') return downloadSheets([order], sheetIndex);
    // Quick download buttons can be used from either preview tab.
    if (modeToDownload !== activeMode) {
      flushSync(() => setActiveMode(modeToDownload));
      await document.fonts.ready;
    }
    let targetEl: HTMLElement | null = null;
    let typeSuffix = 'Slip';

    if (modeToDownload === 'tailor') {
      targetEl = tailorPrintRef.current;
      typeSuffix = 'Tailor_Slip_' + (sheetIndex + 1);
    } else if (modeToDownload === 'customer') {
      targetEl = customerPrintRef.current;
      typeSuffix = 'Customer_Receipt';
    }

    if (!targetEl) return;

    const safeCustomer = (order.customerName || 'Customer').replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_');
    const filename = `${shopName.replace(/\s+/g, '_')}_${order.orderNumber}_${typeSuffix}_${printFormat.toUpperCase()}_${safeCustomer}`;

    await downloadReceiptPdf(targetEl, {
      filename,
      pageFormat: printFormat,
      onStart: () => setIsGeneratingPdf(true),
      onComplete: () => setIsGeneratingPdf(false),
      onError: (err) => {
        console.error('PDF error:', err);
        setIsGeneratingPdf(false);
        handlePrint(targetEl);
      }
    });
  };

  // ==========================================
  // RENDER: Tailor Work Slip Component
  // ==========================================
  const renderTailorSlip = (ref?: React.RefObject<HTMLDivElement | null>, selectedSheet = sheet) => (
    <div 
      ref={ref}
      data-paper={printFormat} className="tailor-slip-sheet bg-white text-[#1A1A1A] p-3 text-xs border-2 border-stone-950 font-sans shadow-xs relative select-text"
      style={{
        width: printFormat === 'a6' ? '99mm' : printFormat === 'a5' ? '138mm' : '100%',
        maxWidth: printFormat === 'a4' ? '180mm' : '100%',
        margin: '0 auto',
        boxSizing: 'border-box'
      }}
      dir={language === 'en' ? 'ltr' : 'rtl'}
    >
      {/* Reference-inspired monochrome header: code, identity and logo. */}
      <div className="grid grid-cols-[58px_1fr_58px] items-center gap-1 border-b-2 border-stone-950 pb-1 mb-1">
        <div className="flex h-14 items-center justify-center">
          <QrCodeView value={SHOP_QR_URL} size={54} label="Shop website QR code" />
        </div>
        {shopContact}
        <div className="flex h-12 items-center justify-center">
          {showLogo && <img src={logoUrl} alt={shopName} className="h-12 w-12 object-contain" />}
        </div>
      </div>
      {shopAddress && <p dir="auto" className="text-center text-[10px] font-semibold border-b border-stone-500 pb-1 mb-1 [overflow-wrap:anywhere]">{shopAddress}</p>}

      {/* 2. Order & Customer Info Strip */}
      <div className="grid grid-cols-2 border-2 border-stone-950 divide-x-2 divide-stone-950 text-[10px] font-bold bg-white mb-1">
        <div className="p-1 flex items-center justify-between">
          <span className="text-stone-700 text-[9.5px]">{dict.bill}:</span>
          <span className="font-mono font-black text-stone-950 text-xs">{normalizeDigits(order.orderNumber)}</span>
        </div>
        <div className="p-1 flex items-center justify-between">
          <span className="text-stone-700 text-[9.5px]">{dict.customer}:</span>
          <span className="font-black text-stone-950 min-w-0 [overflow-wrap:anywhere] text-xs">{order.customerName}</span>
        </div>
      </div>
      <div className="grid grid-cols-2 border-x-2 border-b-2 border-stone-950 divide-x-2 divide-stone-950 text-[10px] font-bold mb-1.5 -mt-1">
        <div className="p-1 flex items-center justify-between"><span className="text-stone-700">{dict.contact}:</span><span dir="ltr" className="font-mono">{order.customerPhone || '---'}</span></div>
        <div className="p-1 flex items-center justify-between"><span className="text-stone-700">{dict.returnDate}:</span><span className="font-mono">{formattedDeliveryDate || '---'}</span></div>
      </div>

      {/* One clear measurement block per garment, matching the paper workflow. */}
      <div className="space-y-1.5 mb-1.5">
        {[selectedSheet].map(item => {
          const rowCount = Math.max(item.measurements.length, item.designs.length);
          const rows = Array.from({ length: rowCount }, (_, index) => ({
            measurement: item.measurements[index],
            design: item.designs[index],
          }));
          return (
            <section key={item.id} className="border-2 border-stone-950 break-inside-avoid overflow-hidden">
              <div className="flex items-center justify-between border-b-2 border-stone-950 bg-stone-200 px-2 py-1 text-[10px] font-black">
                <span>{item.name}</span><span className="font-mono">{dict.quantity}: {item.quantity}</span>
              </div>
              {rows.length > 0 && <table className="w-full table-fixed border-collapse text-[10px]">
                <colgroup>
                  <col className="w-[23%]" /><col className="w-[14%]" /><col className="w-[25%]" /><col className="w-[38%]" />
                </colgroup>
                <thead>
                  <tr className="bg-stone-100 text-[8px] font-black">
                    <th className="border-e-2 border-b-2 border-stone-950 px-1 py-1 text-center">{dict.measurements}</th>
                    <th className="border-e-2 border-b-2 border-stone-950 px-1 py-1 text-center">{dict.value}</th>
                    <th className="border-e-2 border-b-2 border-stone-950 px-1 py-1 text-center">{dict.specs}</th>
                    <th className="border-b-2 border-stone-950 px-1 py-1 text-center">{dict.shape}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={`${item.id}-row-${index}`} className="h-7">
                      <td className="border-e-2 border-b border-stone-500 px-1.5 py-1 font-black text-stone-950">{row.measurement?.label || ''}</td>
                      <td className="border-e-2 border-b border-stone-500 px-1 py-1 text-center font-mono text-[13px] font-black leading-none"><bdi dir="ltr">{row.measurement?.value || ''}</bdi></td>
                      <td className="border-e-2 border-b border-stone-500 px-1.5 py-1 font-bold text-stone-800">{row.design?.title || ''}</td>
                      <td className="border-b border-stone-500 px-1.5 py-1 font-black text-stone-950"><bdi>{row.design ? String(row.design.value) : ''}</bdi></td>
                    </tr>
                  ))}
                </tbody>
              </table>}
            </section>
          );
        })}
      </div>

      {/* 4. Fabric source is always explicit for workshop handling. */}
      <div className="border-2 border-stone-950 bg-stone-50 text-[9.5px] font-semibold mb-1.5 overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-1.5 py-1">
          <span className="text-stone-700 font-bold">{dict.fabricSource}:</span>
          <span className={`px-2 py-0.5 rounded-sm font-black ${order.isCustomerFabric ? 'bg-amber-200 text-amber-950' : 'bg-emerald-100 text-emerald-950'}`}>
            {fabricSourceLabel}
          </span>
        </div>
        {(order.fabricColor || (order.fabricName && !(order.isCustomerFabric && order.fabricName === 'رخت از خود مشتری'))) && (
          <div className="border-t border-stone-400 px-1.5 py-1 flex items-center justify-between gap-2">
            <span className="text-stone-600">{dict.fabricDetails}:</span>
            <span className="font-bold text-stone-950 text-end">{order.fabricName || '---'} {order.fabricColor ? `(${order.fabricColor})` : ''}</span>
          </div>
        )}
      </div>

      {(selectedSheet.notes ?? (receiptItems.length === 1 ? order.specialInstructions : undefined))?.trim() && (
        <div className="border-2 border-stone-950 p-2 text-[10px] font-semibold text-stone-950 mb-1.5 leading-relaxed">
          <span className="font-black block text-[9px] mb-1">{dict.tailorNotes}:</span>
          <span>{selectedSheet.notes ?? (receiptItems.length === 1 ? order.specialInstructions : undefined)}</span>
        </div>
      )}

      {/* 7. Return Date & Order Date Strip */}
      <div className="border-2 border-stone-950 bg-stone-100 text-[10px] font-bold p-1 mb-1.5 flex justify-between items-center">
        <div className="flex items-center gap-1">
          <span className="text-stone-700">{dict.returnDate}:</span>
          <span className="font-mono font-black text-stone-950 text-[11px]">{formattedDeliveryDate}</span>
        </div>
        <div className="flex items-center gap-1 text-[9px] text-stone-700">
          <span>{dict.orderDate}:</span>
          <span className="font-mono font-bold text-stone-900">{orderDateWithTime}</span>
        </div>
      </div>

      {/* 8. Barcodes Row (Phone Barcode & Order Barcode) */}
      {showBarcode && (
        <div className="border-2 border-stone-950 p-1 flex justify-between items-center divide-x-2 divide-stone-950 bg-white mb-1.5">
          <div className="flex-1 text-center px-0.5">
            <BarcodeView 
              value={order.customerPhone || ''} 
              height={22} 
              width={1.05} 
              fontSize={8} 
            />
            <span className="text-[7.5px] text-stone-600 block">{dict.phoneBarcode}</span>
          </div>
          <div className="flex-1 text-center px-0.5">
            <BarcodeView 
              value={order.orderNumber} 
              height={22} 
              width={1.15} 
              fontSize={8} 
            />
            <span className="text-[7.5px] text-stone-600 block">{dict.billBarcode}</span>
          </div>
        </div>
      )}
      {receiptNote}
    </div>
  );

  // ==========================================
  // RENDER: Customer Receipt Component
  // ==========================================
  const renderCustomerReceipt = (ref?: React.RefObject<HTMLDivElement | null>) => (
    <div 
      ref={ref}
      className="customer-receipt-sheet bg-white text-[#1A1A1A] p-3 text-xs border-2 border-stone-950 font-sans shadow-xs relative select-text"
      style={{
        width: printFormat === 'a6' ? '99mm' : printFormat === 'a5' ? '138mm' : '100%',
        maxWidth: printFormat === 'a4' ? '180mm' : '100%',
        margin: '0 auto',
        boxSizing: 'border-box'
      }}
      dir={language === 'en' ? 'ltr' : 'rtl'}
    >
      {/* 1. Compact header with permanent website QR. */}
      <div className="grid grid-cols-[58px_1fr_58px] items-center gap-1 border-b-2 border-stone-950 pb-1 mb-1">
        <div className="flex h-14 items-center justify-center">
          <QrCodeView value={SHOP_QR_URL} size={54} label="Shop website QR code" />
        </div>
        {shopContact}
        <div className="flex h-12 items-center justify-center">
          {showLogo && <img src={logoUrl} alt={shopName} className="h-12 w-12 object-contain" />}
        </div>
      </div>
      <div className="mb-1.5 flex items-center justify-between border-b border-stone-500 px-1 pb-1 text-[8.5px] font-semibold">
        <span className="min-w-0 [overflow-wrap:anywhere]" dir="auto">{shopAddress}</span>
        <span className="ms-2 shrink-0 font-mono font-black">{dict.bill}: {order.orderNumber}</span>
      </div>

      {/* 2. Customer Barcode & Bill Barcode Row (Matching Photo 2) */}
      {showBarcode && (
        <div className="border-2 border-stone-950 p-1 flex justify-between items-center divide-x-2 divide-stone-950 bg-white mb-1.5">
          <div className="flex-1 text-center px-0.5">
            <BarcodeView 
              value={order.orderNumber} 
              height={22} 
              width={1.15} 
              fontSize={8} 
            />
            <span className="text-[7.5px] text-stone-600 block">{dict.billBarcode}</span>
          </div>
          <div className="flex-1 text-center px-0.5">
            <BarcodeView 
              value={order.customerPhone || ''} 
              height={22} 
              width={1.05} 
              fontSize={8} 
            />
            <span className="text-[7.5px] text-stone-600 block">{dict.phoneBarcode}</span>
          </div>
        </div>
      )}

      {/* 3. Customer & Garment Type Details Box */}
      <div className="border-2 border-stone-950 divide-y-2 divide-stone-950 bg-stone-50 text-[11px] font-bold mb-1.5">
        <div className="grid grid-cols-2 divide-x-2 divide-stone-950 p-1">
          <div className="flex items-center justify-between px-1">
            <span className="text-stone-700 text-[9.5px]">{dict.customer}:</span>
            <span className="font-black text-stone-950 min-w-0 [overflow-wrap:anywhere] text-xs">{order.customerName}</span>
          </div>
          <div className="flex items-center justify-between px-1">
            <span className="text-stone-700 text-[9.5px]">{dict.contact}:</span>
            <span dir="ltr" className="font-mono text-stone-950 font-bold text-xs">{normalizeDigits(order.customerPhone)}</span>
          </div>
        </div>
        <div className="bg-white px-2 py-1">
          <table className="w-full text-[10px] border-collapse"><thead><tr className="bg-stone-100">{[dict.garments,dict.quantity,language==='en'?'Unit price':language==='fa'?'قیمت واحد':'د یوې جامې بیه',t.totalAmount].map(label=><th key={label} className="border p-1 text-start">{label}</th>)}</tr></thead>
            <tbody>{receiptItems.map(item=><tr key={item.id}>{[item.name,item.quantity,item.unitPrice?.toLocaleString(undefined,{maximumFractionDigits:2}) ?? '—',item.amount?.toLocaleString(undefined,{maximumFractionDigits:2}) ?? '—'].map((value,i)=><td key={i} className="border p-1">{value}</td>)}</tr>)}</tbody></table>
        </div>
      </div>

      {/* 4. Dates Box */}
      <div className="grid grid-cols-2 border-2 border-stone-950 divide-x-2 divide-stone-950 bg-stone-100 text-[10px] font-bold p-1 mb-1.5">
        <div className="flex justify-between items-center px-1">
          <span className="text-stone-700">{dict.orderDate}:</span>
          <span className="font-mono font-bold text-stone-900">{orderDateWithTime}</span>
        </div>
        <div className="flex justify-between items-center px-1">
          <span className="text-stone-700">{dict.returnDate}:</span>
          <span className="font-mono font-black text-stone-950 text-xs">{formattedDeliveryDate}</span>
        </div>
      </div>

      {/* 5. Big Clear Financial Table (جمله, جمله پرداخت, جمله باقیات - Matching Photo 2) */}
      <div className="border-2 border-stone-950 divide-y-2 divide-stone-950 my-1.5">
        <div className="grid grid-cols-3 divide-x-2 divide-stone-950 bg-stone-200 text-center text-[10px] font-black uppercase py-0.5">
          <div>{dict.totalBill}</div>
          <div className="text-emerald-900">{dict.totalPaid}</div>
          <div className="text-rose-900">{dict.totalRemaining}</div>
        </div>
        <div className="grid grid-cols-3 divide-x-2 divide-stone-950 text-center py-1.5 font-bold">
          <div className="px-1">
            <span className="font-mono text-sm font-black text-stone-950 block">{order.totalAmount}</span>
            <span className="text-[8px] text-stone-500 font-normal">{currencySymbol}</span>
          </div>
          <div className="px-1 bg-emerald-50/70">
            <span className="font-mono text-sm font-black text-emerald-700 block">{order.paidAmount}</span>
            <span className="text-[8px] text-emerald-800 font-normal">{currencySymbol}</span>
          </div>
          <div className="px-1 bg-rose-50/70">
            <span className={`font-mono text-sm font-black block ${order.balanceAmount > 0 ? 'text-rose-600' : 'text-stone-800'}`}>
              {order.balanceAmount}
            </span>
            <span className="text-[8px] text-rose-800 font-normal">{currencySymbol}</span>
          </div>
        </div>
      </div>

      <RefundHistory refunds={order.refunds} language={language} currency={currencySymbol} />
      {/* 6. Fabric source and details are always included for the customer. */}
      <div className="border-2 border-stone-950 bg-stone-50 text-[9.5px] font-semibold mb-1.5 overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-1.5 py-1">
          <span className="text-stone-700 font-bold">{dict.fabricSource}:</span>
          <span className={`px-2 py-0.5 rounded-sm font-black ${order.isCustomerFabric ? 'bg-amber-200 text-amber-950' : 'bg-emerald-100 text-emerald-950'}`}>
            {fabricSourceLabel}
          </span>
        </div>
        {(order.fabricColor || (order.fabricName && !(order.isCustomerFabric && order.fabricName === 'رخت از خود مشتری'))) && (
          <div className="border-t border-stone-400 px-1.5 py-1 flex items-center justify-between gap-2">
            <span className="text-stone-600">{dict.fabricDetails}:</span>
            <span className="font-bold text-stone-950 text-end">{order.fabricName || '---'} {order.fabricColor ? `(${order.fabricColor})` : ''}</span>
          </div>
        )}
      </div>

      {/* 7. Footer Thank you Note & Attribution */}
      <div className="text-center pt-1.5 border-t border-dotted border-stone-300 text-[9px] text-stone-600">
        {receiptNote}
      </div>
    </div>
  );

  const downloadSheets = async (records: Order[], onlySheet?: number) => {
    setIsGeneratingPdf(true);
    setExportError('');
    try {
      const [{default:PDF},{toPng}] = await Promise.all([import('jspdf'),import('html-to-image')]);
      const pdf = new PDF({unit:'mm',format:printFormat});
      let page = 0;
      for (const record of records) {
        flushSync(()=>setExportOrder(record));
        await document.fonts.ready;
        const root = exportRef.current!;
        for(let attempt=0;attempt<50 && root.querySelector('[data-qr-loading="true"]');attempt++) await new Promise(resolve=>setTimeout(resolve,50));
        const sheets = Array.from<HTMLElement>(root.querySelectorAll<HTMLElement>('.tailor-slip-sheet'));
        for(const [index,node] of sheets.entries()){
          if (onlySheet !== undefined && index !== onlySheet) continue;
          const image = await toPng(node,{pixelRatio:2,backgroundColor:'#fff',style:{margin:'0',transform:'none'}});
          if(page++) pdf.addPage();
          const scale=Math.min((pdf.internal.pageSize.getWidth()-8)/node.offsetWidth,(pdf.internal.pageSize.getHeight()-8)/node.offsetHeight);
          pdf.addImage(image,'PNG',(pdf.internal.pageSize.getWidth()-node.offsetWidth*scale)/2,4,node.offsetWidth*scale,node.offsetHeight*scale);
        }
      }
      if (!page) throw Error(t.noDataFound);
      pdf.save(records.length===1 ? 'Tailor-'+records[0].orderNumber+(onlySheet === undefined ? '' : '-'+(onlySheet+1))+'.pdf' : 'All-tailor-orders.pdf');
    } catch(error) { setExportError(String(error)); }
    finally {setExportOrder(null);setIsGeneratingPdf(false);}
  };
  if(sheetsOnly) return <>{receiptItems.map(item=><div key={item.id}>{renderTailorSlip(undefined,item)}</div>)}</>;
  return (
    <div 
      data-print-format={printFormat} 
      className={`receipt-modal-shell fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto ${isPrinting ? 'is-printing' : ''}`}
    >
      <div 
        id="receipt-modal-container"
        className="bg-surface rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95 duration-200 border border-line"
      >
        {/* ==========================================
            TOP CONTROL BAR: Mode Tabs & Actions
           ========================================== */}
        <div className="receipt-actions px-4 py-3 bg-ink text-white border-b border-black no-print flex flex-col gap-2.5">
          <div className="flex flex-col min-[430px]:flex-row min-[430px]:items-center justify-between gap-2">
            {/* Title & Order info */}
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-4 bg-accent rounded-full inline-block" />
              <Scissors className="w-4 h-4 text-accent-soft" />
              <h2 className="text-sm font-black tracking-wide">
                {order.orderNumber} - {order.customerName}
              </h2>
            </div>

            {/* Quick actions: Print and Close */}
            <div className="flex items-center justify-between min-[430px]:justify-start gap-1.5 flex-wrap w-full min-[430px]:w-auto">
              {/* Print Button */}
              <button
                type="button"
                onClick={() => handlePrint()}
                id="print-slip-btn"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-accent-hover active:bg-accent-hover text-white font-black rounded-lg text-xs transition cursor-pointer shadow-xs"
                title={t.print}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t.print}</span>
              </button>

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                id="close-receipt-btn" aria-label={t.close}
                className="p-1.5 text-stone-300 hover:text-white rounded-lg hover:bg-surface/10 transition ml-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Sub-bar: Format Selector & Mode Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
            {/* Mode Switcher Tabs: Tailor Slip | Customer Bill */}
            <div className="flex items-center gap-1 bg-surface/10 rounded-xl p-1 border border-white/10 w-full sm:w-auto overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveMode('tailor')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                  activeMode === 'tailor'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <Scissors className="w-3 h-3" />
                <span>{t.tailorWorkSlip}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('customer')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                  activeMode === 'customer'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                <User className="w-3 h-3" />
                <span>{t.customerReceipt}</span>
              </button>
            </div>

            {/* Paper Size selector */}
            <div className="flex items-center justify-center gap-1 bg-surface/10 rounded-xl p-0.5 border border-white/10 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setPrintFormat('a6')}
                className={`px-2 py-1 text-[11px] font-black rounded-md transition cursor-pointer ${
                  printFormat === 'a6'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-stone-300 hover:text-white'
                }`}
                title="A6 Standard Sheet (105×148 mm)"
              >
                A6
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('a5')}
                className={`px-2 py-1 text-[11px] font-black rounded-md transition cursor-pointer ${
                  printFormat === 'a5'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-stone-300 hover:text-white'
                }`}
                title="A5 Standard Sheet (148×210 mm)"
              >
                A5
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('a4')}
                className={`px-2 py-1 text-[11px] font-black rounded-md transition cursor-pointer ${
                  printFormat === 'a4'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-stone-300 hover:text-white'
                }`}
                title="A4 Full Sheet"
              >
                A4
              </button>
            </div>
          </div>
        </div>

        {/* ==========================================
            PREVIEW AREA (Scrollable)
           ========================================== */}
        <div className="receipt-preview flex-1 overflow-y-auto p-4 sm:p-6 bg-surface-muted flex flex-col items-center justify-start gap-6">
          {activeMode==='tailor' && receiptItems.length>1 && <label>{t.tailorWorkSlip} <select value={sheetIndex} onChange={e=>setSheetIndex(Number(e.target.value))}>{receiptItems.map((item,index)=><option key={item.id} value={index}>{index+1}. {item.name} × {item.quantity}</option>)}</select></label>}
          {activeMode==='tailor' && receiptItems.length>1 && <>
            <button type="button" className="rounded-lg bg-teal-700 px-4 py-2 text-white" onClick={()=>handlePrint(allSheetsRef.current)}>{language==='en'?'Print all tailor sheets':language==='fa'?'چاپ همه برگه‌های خیاط':'د خیاط ټولې پاڼې چاپ کړئ'} ({receiptItems.length})</button>
            <div hidden><div ref={allSheetsRef}>{receiptItems.map(item=><div className="tailor-sheet-page" key={item.id}>{renderTailorSlip(undefined,item)}</div>)}</div></div>
          </>}
          {activeMode==='tailor' && <div className="combined-export">
            <button type="button" disabled={isGeneratingPdf} onClick={()=>downloadSheets([order])}>{language==='en'?'PDF · All sheets for this bill':language==='fa'?'PDF · همه برگه‌های این بل':'PDF · د دې بل ټولې پاڼې'}</button>
            {orders.length>1 && <button type="button" disabled={isGeneratingPdf} onClick={()=>downloadSheets(orders)}>{language==='en'?'PDF · All orders':language==='fa'?'PDF · همه سفارش‌ها':'PDF · ټول فرمایشونه'} ({orders.length})</button>}
            {exportError && <p role="alert">{exportError}</p>}
          </div>}
          {exportOrder && <div aria-hidden="true" className="export-sheets" ref={exportRef}><ReceiptSlipModal sheetsOnly order={exportOrder} shopSettings={{...shopSettings,receiptFormat:printFormat}} {...{language,measurementFields,designCategories,onClose}}/></div>}
          <div ref={mainPrintRef} className="print-main-wrapper flex flex-col gap-6 w-full items-center">
            {activeMode === 'tailor' && renderTailorSlip(tailorPrintRef)}
            {activeMode === 'customer' && renderCustomerReceipt(customerPrintRef)}
          </div>
        </div>

        {/* ==========================================
            FOOTER CONTROLS
           ========================================== */}
        <div className="receipt-modal-footer px-3 sm:px-5 py-3 bg-surface border-t border-line flex flex-col sm:flex-row sm:items-center justify-between no-print gap-3">
          {/* Quick specific PDF download triggers */}
          <div className="grid grid-cols-1 min-[430px]:grid-cols-2 gap-2 w-full sm:w-auto">
            <button
              type="button"
              disabled={isGeneratingPdf} onClick={() => handleDownloadPdf('tailor')}
              className="px-3 py-1.5 text-xs font-bold text-ink bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition cursor-pointer flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-accent" />
              <span>{t.downloadTailorPdf}</span>
            </button>
            <button
              type="button"
              disabled={isGeneratingPdf} onClick={() => handleDownloadPdf('customer')}
              className="px-3 py-1.5 text-xs font-bold text-ink bg-stone-100 hover:bg-stone-200 border border-stone-300 rounded-xl transition cursor-pointer flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-stone-700" />
              <span>{t.downloadCustomerPdf}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-bold text-muted hover:text-ink bg-surface-muted hover:bg-stone-200 rounded-xl transition cursor-pointer border border-line"
            >
              {t.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
