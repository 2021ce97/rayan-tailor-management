import { confirmRemoval } from '../lib/confirmRemoval';
import React, { useState, useMemo } from 'react';
import { 
  DesignCategory, 
  DesignOption, 
  MeasurementField, 
  GarmentTypeConfig,
  ShopSettings, 
  Language 
} from '../types';
import { translations } from '../translations/i18n';
import { storageService } from '../services/storage';
import { 
  Sparkles, 
  Scissors, 
  Plus, 
  Trash2, 
  Pencil, 
  Download, 
  Upload, 
  Check, 
  Building2, 
  X,
  Database,
  Shirt,
  Layers,
  Filter,
  CheckCircle2,
  AlertCircle,
  Printer,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { ReceiptSettingsPanel } from '../components/ReceiptSettingsPanel';

interface DesignSettingsViewProps {
  designCategories: DesignCategory[];
  measurementFields: MeasurementField[];
  shopSettings: ShopSettings;
  language: Language;
  activeSubTab?: 'design' | 'measurements' | 'garments' | 'shop' | 'receipt' | 'backup';
  onSubTabChange?: (sub: 'design' | 'measurements' | 'garments' | 'shop' | 'receipt' | 'backup') => void;
  onUpdateDesignCategories?: (cats: DesignCategory[]) => void;
  onUpdateMeasurementFields?: (fields: MeasurementField[]) => void;
  onUpdateShopSettings?: (settings: ShopSettings) => void;
  onDataReset?: () => void;
  // Alternative handler names for maximum backwards compatibility
  onCategoryUpdated?: () => void;
  onMeasurementFieldsUpdated?: () => void;
  onSettingsUpdated?: () => void;
  onDatabaseRestored?: () => void;
}

const measurementTemplates = [
  {
    id: 'shirt',
    nameEn: 'Perahan Tunban', nameFa: 'پیراهن تنبان', namePs: 'کمیس پرتوګ',
    fields: [
      ['length', 'Tunic length', 'قد پیراهن', 'د کمیس اوږدوالی'],
      ['shoulder', 'Shoulder', 'شانه', 'شانه'],
      ['sleeve', 'Sleeve length', 'قد آستین', 'د لستوڼي اوږدوالی'],
      ['collar', 'Neck', 'یخن', 'یخن'],
      ['chest', 'Chest', 'سینه', 'چاتي'],
      ['side', 'Underarm', 'بغل', 'بغل'],
      ['waist', 'Waist', 'کمر', 'کمر'],
      ['hem', 'Tunic hem', 'دامن', 'لمن'],
      ['trouser', 'Trouser length', 'قد تنبان', 'د پرتوګ اوږدوالی'],
      ['ankle', 'Trouser leg opening', 'پاچه تنبان', 'د پرتوګ پایڅه'],
    ],
  },
  {
    id: 'trouser',
    nameEn: 'Trouser / Tunban', nameFa: 'تنبان', namePs: 'پرتوګ',
    fields: [
      ['trouser_length', 'Trouser Length', 'قد تنبان', 'د پرتوګ اوږدوالی'], ['trouser_waist', 'Waist', 'کمر', 'ملا'],
      ['hip', 'Hip', 'باسن', 'کوناټي'], ['thigh', 'Thigh', 'ران', 'ورن'],
      ['knee', 'Knee', 'زانو', 'زنګون'], ['bottom', 'Bottom', 'پاچه', 'پایڅه'],
    ],
  },
  {
    id: 'waistcoat',
    nameEn: 'Waistcoat', nameFa: 'واسکت', namePs: 'واسکټ',
    fields: [
      ['length', 'Waistcoat length', 'قد واسکت', 'د واسکټ اوږدوالی'],
      ['shoulder', 'Shoulder', 'شانه', 'شانه'],
      ['collar', 'Neck', 'یخن', 'یخن'],
      ['chest', 'Chest', 'سینه', 'چاتي'],
      ['waist', 'Waist', 'کمر', 'کمر'],
      ['hip', 'Seat / hips', 'باسن', 'سورین'],
    ],
  },
] as const;

export const DesignSettingsView: React.FC<DesignSettingsViewProps> = ({
  designCategories,
  measurementFields,
  shopSettings,
  language,
  activeSubTab = 'design',
  onSubTabChange,
  onUpdateDesignCategories,
  onUpdateMeasurementFields,
  onUpdateShopSettings,
  onDataReset,
  onCategoryUpdated,
  onMeasurementFieldsUpdated,
  onSettingsUpdated,
  onDatabaseRestored,
}) => {
  const t = translations[language];

  // Active Tab: 'garments' | 'measurements' | 'design' | 'shop' | 'receipt' | 'backup'
  const [activeTab, setActiveTab] = useState<'garments' | 'measurements' | 'design' | 'shop' | 'receipt' | 'backup'>(
    (activeSubTab as any) || 'design'
  );

  React.useEffect(() => {
    if (activeSubTab) {
      setActiveTab(activeSubTab as any);
    }
  }, [activeSubTab]);

  const handleTabClick = (tab: 'garments' | 'measurements' | 'design' | 'shop' | 'receipt' | 'backup') => {
    setActiveTab(tab);
    if (onSubTabChange) onSubTabChange(tab as any);
  };

  // Garment Types Local State
  const [garmentTypes, setGarmentTypes] = useState<GarmentTypeConfig[]>(() => 
    storageService.getGarmentTypes()
  );

  // Active Garment Type selected for configuring measurements and designs
  const [activeGarmentKey, setActiveGarmentKey] = useState<string>(() => 
    garmentTypes[0]?.key || 'perahan_tunban'
  );

  // Categories Local State
  const [categories, setCategories] = useState<DesignCategory[]>(designCategories);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [newCatGarment, setNewCatGarment] = useState<string>(() => garmentTypes[0]?.key || 'perahan_tunban');
  const [newCatTitleFa, setNewCatTitleFa] = useState('');
  const [newCatTitlePs, setNewCatTitlePs] = useState('');
  const [newCatTitleEn, setNewCatTitleEn] = useState('');

  // Category Edit State
  const [editCatGarment, setEditCatGarment] = useState<string>('perahan_tunban');
  const [editCatTitleFa, setEditCatTitleFa] = useState('');
  const [editCatTitlePs, setEditCatTitlePs] = useState('');
  const [editCatTitleEn, setEditCatTitleEn] = useState('');

  // Option Adding / Editing State
  const [addingOptionForCatId, setAddingOptionForCatId] = useState<string | null>(null);
  const [newOptionNameFa, setNewOptionNameFa] = useState('');
  const [newOptionNamePs, setNewOptionNamePs] = useState('');
  const [newOptionNameEn, setNewOptionNameEn] = useState('');

  const [editingOption, setEditingOption] = useState<{
    catId: string;
    optId: string;
    nameFa: string;
    namePs: string;
    nameEn: string;
  } | null>(null);

  // Measurements Local State
  const [fields, setFields] = useState<MeasurementField[]>(measurementFields);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [newFieldGarment, setNewFieldGarment] = useState<string>('perahan_tunban');
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldFa, setNewFieldFa] = useState('');
  const [newFieldPs, setNewFieldPs] = useState('');
  const [newFieldEn, setNewFieldEn] = useState('');
  const [newFieldUnit, setNewFieldUnit] = useState<'in' | 'cm'>('in');

  // Field Edit State
  const [editFieldGarment, setEditFieldGarment] = useState<string>('perahan_tunban');
  const [editFieldFa, setEditFieldFa] = useState('');
  const [editFieldPs, setEditFieldPs] = useState('');
  const [editFieldEn, setEditFieldEn] = useState('');
  const [editFieldUnit, setEditFieldUnit] = useState<'in' | 'cm'>('in');

  // Garment Types Management State
  const [editingGarmentKey, setEditingGarmentKey] = useState<string | null>(null);
  const [newGarmentKey, setNewGarmentKey] = useState('');
  const [newGarmentFa, setNewGarmentFa] = useState('');
  const [newGarmentPs, setNewGarmentPs] = useState('');
  const [newGarmentEn, setNewGarmentEn] = useState('');

  const [editGarmentFa, setEditGarmentFa] = useState('');
  const [editGarmentPs, setEditGarmentPs] = useState('');
  const [editGarmentEn, setEditGarmentEn] = useState('');

  // Shop Profile State
  const [shop, setShop] = useState<ShopSettings>({ ...shopSettings });

  // Notification Toast
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [showAddMeasurement, setShowAddMeasurement] = useState(false);
  const [showAddDesignCategory, setShowAddDesignCategory] = useState(false);

  const showNotification = (msg: string) => {
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage(null), 3500);
  };

  // Sync incoming props
  React.useEffect(() => {
    setCategories(designCategories);
  }, [designCategories]);

  React.useEffect(() => {
    setFields(measurementFields);
  }, [measurementFields]);

  React.useEffect(() => {
    setShop({ ...shopSettings });
  }, [shopSettings]);

  // Helper to get localized name of garment type
  const getGarmentName = (key: string) => {
    if (key === 'all') {
      return language === 'fa' ? 'تمام لباس‌ها (عمومی)' : language === 'ps' ? 'ټول کالي (عمومي)' : 'All Garments (General)';
    }
    const found = garmentTypes.find(g => g.key === key || g.id === key);
    if (found) {
      return language === 'ps' ? found.namePs : language === 'fa' ? found.nameFa : found.nameEn;
    }
    return key;
  };

  // Filtered fields based on active selected garment - only fields of that particular garment are shown
  const filteredMeasurementFields = useMemo(() => {
    return fields
      .filter(f => f.garmentCategory === activeGarmentKey)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [fields, activeGarmentKey]);

  // Filtered design categories based on active selected garment - only designs of that particular garment are shown
  const filteredDesignCategories = useMemo(() => {
    return categories
      .filter(c => c.garmentCategory === activeGarmentKey)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [categories, activeGarmentKey]);

  // ================= GARMENT TYPES ACTIONS =================
  const handleAddGarmentType = async () => {
    if (!newGarmentFa.trim() && !newGarmentPs.trim() && !newGarmentEn.trim()) {
      alert(language === 'fa' ? 'لطفاً نام لباس را وارد نمایید' : 'Please enter garment name');
      return;
    }
    const key = (newGarmentKey.trim() || newGarmentEn.trim().toLowerCase().replace(/[^a-z0-9]/g, '_') || 'garment_' + Date.now());
    const nameFa = newGarmentFa.trim() || newGarmentPs.trim() || newGarmentEn.trim();
    const namePs = newGarmentPs.trim() || nameFa;
    const nameEn = newGarmentEn.trim() || nameFa;

    const newGarment: GarmentTypeConfig = {
      id: key,
      key,
      nameFa,
      namePs,
      nameEn,
      icon: '✂️',
      isStandard: false,
      sortOrder: garmentTypes.length + 1,
    };

    const updated = [...garmentTypes, newGarment];
    setGarmentTypes(updated);
    await storageService.saveGarmentTypes(updated);

    setNewGarmentKey('');
    setNewGarmentFa('');
    setNewGarmentPs('');
    setNewGarmentEn('');
    showNotification(t.savedSuccessfully);
  };

  const startEditGarment = (g: GarmentTypeConfig) => {
    setEditingGarmentKey(g.key);
    setEditGarmentFa(g.nameFa);
    setEditGarmentPs(g.namePs);
    setEditGarmentEn(g.nameEn);
  };

  const handleSaveGarmentEdit = async () => {
    if (!editingGarmentKey) return;
    const updated = garmentTypes.map(g => {
      if (g.key === editingGarmentKey) {
        return {
          ...g,
          nameFa: editGarmentFa.trim() || g.nameFa,
          namePs: editGarmentPs.trim() || g.namePs,
          nameEn: editGarmentEn.trim() || g.nameEn,
        };
      }
      return g;
    });

    setGarmentTypes(updated);
    await storageService.saveGarmentTypes(updated);
    setEditingGarmentKey(null);
    showNotification(t.savedSuccessfully);
  };

  const handleDeleteGarment = async (key: string) => {
    if (await confirmRemoval(language, garmentTypes.find(g => g.key === key)?.nameEn || key)) {
      const updated = garmentTypes.filter(g => g.key !== key);
      setGarmentTypes(updated);
      await storageService.saveGarmentTypes(updated);
      if (activeGarmentKey === key) {
        setActiveGarmentKey(updated[0]?.key || '');
      }
      showNotification(t.deletedSuccessfully);
    }
  };

  // ================= DESIGN CATEGORIES ACTIONS =================
  const handleAddCategory = async () => {
    if (!newCatTitleFa.trim() && !newCatTitlePs.trim() && !newCatTitleEn.trim()) {
      alert(language === 'fa' ? 'لطفاً نام دسته دیزاین را وارد نمایید' : 'Please enter category title');
      return;
    }

    const titleFa = newCatTitleFa.trim() || newCatTitlePs.trim() || newCatTitleEn.trim();
    const titlePs = newCatTitlePs.trim() || titleFa;
    const titleEn = newCatTitleEn.trim() || titleFa;
    const key = 'custom_' + Date.now();

    const newCat: DesignCategory = {
      id: 'cat_' + Date.now(),
      key,
      garmentCategory: newCatGarment,
      titleFa,
      titlePs,
      titleEn,
      allowCustomInput: true,
      sortOrder: categories.filter(category => category.garmentCategory === newCatGarment).length + 1,
      options: [
        { id: 'opt_1', nameFa: 'ساده', namePs: 'ساده', nameEn: 'Standard' },
      ],
    };

    const updated = [...categories, newCat];
    setCategories(updated);
    await storageService.saveDesignCategories(updated);
    if (onUpdateDesignCategories) onUpdateDesignCategories(updated);
    if (onCategoryUpdated) onCategoryUpdated();

    setNewCatTitleFa('');
    setNewCatTitlePs('');
    setNewCatTitleEn('');
    setShowAddDesignCategory(false);
    showNotification(t.savedSuccessfully);
  };

  const startEditCategory = (cat: DesignCategory) => {
    setEditingCategoryId(cat.id);
    setEditCatGarment(cat.garmentCategory || 'perahan_tunban');
    setEditCatTitleFa(cat.titleFa);
    setEditCatTitlePs(cat.titlePs);
    setEditCatTitleEn(cat.titleEn);
  };

  const handleSaveCategoryEdit = async () => {
    if (!editingCategoryId) return;
    const titleFa = editCatTitleFa.trim() || editCatTitlePs.trim() || editCatTitleEn.trim();
    const titlePs = editCatTitlePs.trim() || titleFa;
    const titleEn = editCatTitleEn.trim() || titleFa;

    const updated = categories.map(c => {
      if (c.id === editingCategoryId) {
        return {
          ...c,
          garmentCategory: editCatGarment,
          titleFa,
          titlePs,
          titleEn,
        };
      }
      return c;
    });

    setCategories(updated);
    await storageService.saveDesignCategories(updated);
    if (onUpdateDesignCategories) onUpdateDesignCategories(updated);
    if (onCategoryUpdated) onCategoryUpdated();
    setEditingCategoryId(null);
    showNotification(t.savedSuccessfully);
  };

  const handleDeleteCategory = async (catId: string) => {
    if (await confirmRemoval(language, categories.find(c => c.id === catId)?.titleEn || catId)) {
      const updated = categories.filter(c => c.id !== catId);
      setCategories(updated);
      await storageService.saveDesignCategories(updated);
      if (onUpdateDesignCategories) onUpdateDesignCategories(updated);
      if (onCategoryUpdated) onCategoryUpdated();
      showNotification(t.deletedSuccessfully);
    }
  };

  const moveDesignCategory = async (categoryId: string, direction: -1 | 1) => {
    const ordered = [...filteredDesignCategories];
    const currentIndex = ordered.findIndex(category => category.id === categoryId);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= ordered.length) return;

    [ordered[currentIndex], ordered[nextIndex]] = [ordered[nextIndex], ordered[currentIndex]];
    const positions = new Map(ordered.map((category, index) => [category.id, index + 1]));
    const updated = categories.map(category => positions.has(category.id)
      ? { ...category, sortOrder: positions.get(category.id) }
      : category
    );
    setCategories(updated);
    await storageService.saveDesignCategories(updated);
    if (onUpdateDesignCategories) onUpdateDesignCategories(updated);
    if (onCategoryUpdated) onCategoryUpdated();
  };

  const handleAddOptionToCategory = async (catId: string) => {
    if (!newOptionNameFa.trim() && !newOptionNamePs.trim() && !newOptionNameEn.trim()) {
      return;
    }

    const nameFa = newOptionNameFa.trim() || newOptionNamePs.trim() || newOptionNameEn.trim();
    const namePs = newOptionNamePs.trim() || nameFa;
    const nameEn = newOptionNameEn.trim() || nameFa;

    const newOpt: DesignOption = {
      id: 'opt_' + Date.now(),
      nameFa,
      namePs,
      nameEn,
    };

    const updated = categories.map(c => {
      if (c.id === catId) {
        return {
          ...c,
          options: [...c.options, newOpt],
        };
      }
      return c;
    });

    setCategories(updated);
    await storageService.saveDesignCategories(updated);
    if (onUpdateDesignCategories) onUpdateDesignCategories(updated);
    if (onCategoryUpdated) onCategoryUpdated();

    setNewOptionNameFa('');
    setNewOptionNamePs('');
    setNewOptionNameEn('');
    setAddingOptionForCatId(null);
    showNotification(t.savedSuccessfully);
  };

  const startEditOption = (catId: string, opt: DesignOption) => {
    setEditingOption({
      catId,
      optId: opt.id,
      nameFa: opt.nameFa,
      namePs: opt.namePs,
      nameEn: opt.nameEn,
    });
  };

  const handleSaveOptionEdit = async () => {
    if (!editingOption) return;
    const nameFa = editingOption.nameFa.trim() || editingOption.namePs.trim() || editingOption.nameEn.trim();
    const namePs = editingOption.namePs.trim() || nameFa;
    const nameEn = editingOption.nameEn.trim() || nameFa;

    const updated = categories.map(c => {
      if (c.id === editingOption.catId) {
        return {
          ...c,
          options: c.options.map(o => {
            if (o.id === editingOption.optId) {
              return { ...o, nameFa, namePs, nameEn };
            }
            return o;
          }),
        };
      }
      return c;
    });

    setCategories(updated);
    await storageService.saveDesignCategories(updated);
    if (onUpdateDesignCategories) onUpdateDesignCategories(updated);
    if (onCategoryUpdated) onCategoryUpdated();
    setEditingOption(null);
    showNotification(t.savedSuccessfully);
  };

  const handleDeleteOption = async (catId: string, optId: string) => {
    if (!await confirmRemoval(language, categories.find(c => c.id === catId)?.options.find(o => o.id === optId)?.nameEn || optId)) return;
    const updated = categories.map(c => {
      if (c.id === catId) {
        return {
          ...c,
          options: c.options.filter(o => o.id !== optId),
        };
      }
      return c;
    });

    setCategories(updated);
    await storageService.saveDesignCategories(updated);
    if (onUpdateDesignCategories) onUpdateDesignCategories(updated);
    if (onCategoryUpdated) onCategoryUpdated();
    showNotification(t.deletedSuccessfully);
  };

  // ================= MEASUREMENT FIELDS ACTIONS =================
  const handleAddField = async () => {
    if (!newFieldFa.trim() && !newFieldPs.trim() && !newFieldEn.trim()) {
      alert(language === 'fa' ? 'لطفاً نام اندازه را وارد کنید' : 'Please enter measurement label');
      return;
    }

    const labelFa = newFieldFa.trim() || newFieldPs.trim() || newFieldEn.trim();
    const labelPs = newFieldPs.trim() || labelFa;
    const labelEn = newFieldEn.trim() || labelFa;
    const key = newFieldKey.trim() || 'f_' + Date.now();

    const newF: MeasurementField = {
      id: 'field_' + Date.now(),
      key,
      garmentCategory: newFieldGarment,
      labelFa,
      labelPs,
      labelEn,
      unit: newFieldUnit,
      isStandard: false,
      sortOrder: fields.filter(field => field.garmentCategory === newFieldGarment).length + 1,
    };

    const updated = [...fields, newF];
    setFields(updated);
    await storageService.saveMeasurementFields(updated);
    if (onUpdateMeasurementFields) onUpdateMeasurementFields(updated);
    if (onMeasurementFieldsUpdated) onMeasurementFieldsUpdated();

    setNewFieldKey('');
    setNewFieldFa('');
    setNewFieldPs('');
    setNewFieldEn('');
    setShowAddMeasurement(false);
    showNotification(t.savedSuccessfully);
  };

  const applyMeasurementTemplate = async (templateId: string) => {
    const template = measurementTemplates.find(item => item.id === templateId);
    if (!template || !activeGarmentKey) return;
    const existingKeys = new Set(fields.filter(field => field.garmentCategory === activeGarmentKey).map(field => field.key));
    const additions: MeasurementField[] = template.fields
      .filter(([key]) => !existingKeys.has(`${activeGarmentKey}_${key}`))
      .map(([key, labelEn, labelFa, labelPs], index) => ({
        id: `field_${activeGarmentKey}_${key}_${Date.now()}_${index}`,
        key: `${activeGarmentKey}_${key}`,
        garmentCategory: activeGarmentKey,
        labelEn,
        labelFa,
        labelPs,
        unit: 'in',
        isStandard: false,
        sortOrder: fields.length + index + 1,
      }));
    if (!additions.length) {
      showNotification(language === 'fa' ? 'این قالب قبلاً اضافه شده است' : language === 'ps' ? 'دا قالب لا دمخه اضافه شوی' : 'This template is already applied');
      return;
    }
    const updated = [...fields, ...additions];
    setFields(updated);
    await storageService.saveMeasurementFields(updated);
    if (onUpdateMeasurementFields) onUpdateMeasurementFields(updated);
    if (onMeasurementFieldsUpdated) onMeasurementFieldsUpdated();
    showNotification(language === 'fa' ? 'قالب اندازه اضافه شد' : language === 'ps' ? 'د اندازې قالب اضافه شو' : 'Measurement template applied');
  };

  const startEditField = (field: MeasurementField) => {
    setEditingFieldId(field.id);
    setEditFieldGarment(field.garmentCategory || 'perahan_tunban');
    setEditFieldFa(field.labelFa);
    setEditFieldPs(field.labelPs);
    setEditFieldEn(field.labelEn);
    setEditFieldUnit((field.unit as any) || 'in');
  };

  const handleSaveFieldEdit = async () => {
    if (!editingFieldId) return;
    const labelFa = editFieldFa.trim() || editFieldPs.trim() || editFieldEn.trim();
    const labelPs = editFieldPs.trim() || labelFa;
    const labelEn = editFieldEn.trim() || labelFa;

    const updated = fields.map(f => {
      if (f.id === editingFieldId) {
        return {
          ...f,
          garmentCategory: editFieldGarment,
          labelFa,
          labelPs,
          labelEn,
          unit: editFieldUnit,
        };
      }
      return f;
    });

    setFields(updated);
    await storageService.saveMeasurementFields(updated);
    if (onUpdateMeasurementFields) onUpdateMeasurementFields(updated);
    if (onMeasurementFieldsUpdated) onMeasurementFieldsUpdated();
    setEditingFieldId(null);
    showNotification(t.savedSuccessfully);
  };

  const handleDeleteField = async (fieldId: string) => {
    if (await confirmRemoval(language, fields.find(f => f.id === fieldId)?.labelEn || fieldId)) {
      const updated = fields.filter(f => f.id !== fieldId);
      setFields(updated);
      await storageService.saveMeasurementFields(updated);
      if (onUpdateMeasurementFields) onUpdateMeasurementFields(updated);
      if (onMeasurementFieldsUpdated) onMeasurementFieldsUpdated();
      showNotification(t.deletedSuccessfully);
    }
  };

  const moveMeasurementField = async (fieldId: string, direction: -1 | 1) => {
    const ordered = [...filteredMeasurementFields];
    const currentIndex = ordered.findIndex(field => field.id === fieldId);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= ordered.length) return;

    [ordered[currentIndex], ordered[nextIndex]] = [ordered[nextIndex], ordered[currentIndex]];
    const positions = new Map(ordered.map((field, index) => [field.id, index + 1]));
    const updated = fields.map(field => positions.has(field.id)
      ? { ...field, sortOrder: positions.get(field.id) }
      : field
    );
    setFields(updated);
    await storageService.saveMeasurementFields(updated);
    if (onUpdateMeasurementFields) onUpdateMeasurementFields(updated);
    if (onMeasurementFieldsUpdated) onMeasurementFieldsUpdated();
  };

  // ================= SHOP PROFILE ACTIONS =================
  const handleSaveShopSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await storageService.saveShopSettings(shop);
    if (onUpdateShopSettings) onUpdateShopSettings(shop);
    if (onSettingsUpdated) onSettingsUpdated();
    showNotification(t.savedSuccessfully);
  };

  // ================= BACKUP ACTIONS =================
  const handleExportBackup = () => {
    const json = storageService.exportFullDatabase();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rayan_Tailor_Management_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification(language === 'fa' ? 'فایل پشتیبان با موفقیت دانلود شد' : 'Backup downloaded successfully');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content && storageService.importFullDatabase(content)) {
        if (onDataReset) onDataReset();
        if (onDatabaseRestored) onDatabaseRestored();
        showNotification(language === 'fa' ? 'اطلاعات با موفقیت بازیابی شد' : 'Backup restored successfully');
      } else {
        alert('Invalid backup file');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-surface p-5 rounded-2xl border border-line shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4 bg-accent rounded-full inline-block" />
            <h1 className="text-xl font-black text-ink tracking-tight">
              {t.designAndSettings}
            </h1>
          </div>

        </div>

        {/* Notification Toast */}
        {saveMessage && (
          <div className="px-4 py-2 bg-ink text-accent-soft text-xs font-bold rounded-xl shadow-md flex items-center gap-2 animate-in fade-in border border-accent">
            <Check className="w-4 h-4 text-accent" />
            <span>{saveMessage}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {[
          language === 'fa' ? 'لباس را انتخاب کنید' : language === 'ps' ? 'کالي وټاکئ' : 'Choose a garment',
          language === 'fa' ? 'اندازه‌ها را تنظیم کنید' : language === 'ps' ? 'اندازې تنظیم کړئ' : 'Set measurement fields',
          language === 'fa' ? 'گزینه‌های دیزاین را بسازید' : language === 'ps' ? 'د ډیزاین انتخابونه جوړ کړئ' : 'Add design choices',
        ].map((step, index) => (
          <div key={step} className="flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-950 text-[10px] text-teal-300">{index + 1}</span>
            <span>{step}</span>
          </div>
        ))}
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-2">
        <button
          onClick={() => handleTabClick('garments')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'garments'
              ? 'bg-ink text-accent-soft font-black shadow-xs'
              : 'bg-surface text-muted hover:bg-surface-muted border border-line'
          }`}
        >
          <Shirt className="w-4 h-4" />
          <span>{t.garmentCategories || 'انواع لباس / کالي'}</span>
          <span className="px-1.5 py-0.2 bg-teal-100 text-teal-800 rounded-full text-[10px] font-mono font-bold">
            {garmentTypes.length}
          </span>
        </button>

        <button
          onClick={() => handleTabClick('measurements')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'measurements'
              ? 'bg-ink text-accent-soft font-black shadow-xs'
              : 'bg-surface text-muted hover:bg-surface-muted border border-line'
          }`}
        >
          <Scissors className="w-4 h-4" />
          <span>{t.measurementSettings}</span>
          <span className="px-1.5 py-0.2 bg-teal-100 text-teal-800 rounded-full text-[10px] font-mono font-bold">
            {fields.length}
          </span>
        </button>

        <button
          onClick={() => handleTabClick('design')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'design'
              ? 'bg-ink text-accent-soft font-black shadow-xs'
              : 'bg-surface text-muted hover:bg-surface-muted border border-line'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{t.designTemplates}</span>
          <span className="px-1.5 py-0.2 bg-teal-100 text-teal-800 rounded-full text-[10px] font-mono font-bold">
            {categories.length}
          </span>
        </button>

        <button
          onClick={() => handleTabClick('shop')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'shop'
              ? 'bg-ink text-accent-soft font-black shadow-xs'
              : 'bg-surface text-muted hover:bg-surface-muted border border-line'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>{t.shopProfile}</span>
        </button>

        <button
          onClick={() => handleTabClick('receipt')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'receipt'
              ? 'bg-ink text-accent-soft font-black shadow-xs'
              : 'bg-surface text-muted hover:bg-surface-muted border border-line'
          }`}
        >
          <Printer className="w-4 h-4" />
          <span>{language === 'fa' ? 'تنظیمات رسید و پرینتر' : language === 'ps' ? 'د رسید او پرینټر ترتیبات' : 'Receipt Settings'}</span>
          <span className="px-1.5 py-0.2 bg-teal-100 text-teal-800 rounded-full text-[10px] font-mono font-bold uppercase">
            {shop.receiptFormat === 'a4' ? 'A4' : shop.receiptFormat === 'thermal58' ? '58mm' : '80mm'}
          </span>
        </button>

        <button
          onClick={() => handleTabClick('backup')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'backup'
              ? 'bg-ink text-accent-soft font-black shadow-xs'
              : 'bg-surface text-muted hover:bg-surface-muted border border-line'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>{t.backupAndRestore}</span>
        </button>
      </div>

      {/* ================= TAB 1: GARMENT CATEGORIES ================= */}
      {activeTab === 'garments' && (
        <div className="settings-section tone-blue space-y-6">
          {/* Add New Garment Category Box */}
          <div className="bg-surface p-5 rounded-2xl border border-line shadow-xs space-y-3">
            <h3 className="font-bold text-sm text-ink flex items-center gap-2">
              <span className="w-1 h-3.5 bg-accent rounded-full inline-block" />
              <Plus className="w-4 h-4 text-accent" />
              <span>{t.addGarmentType || 'افزودن نوع لباس جدید (Add Garment Type)'}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">دری (Dari)</label>
                <input
                  type="text"
                  value={newGarmentFa}
                  onChange={e => setNewGarmentFa(e.target.value)}
                  placeholder="مثال: پیراهن و تنبان"
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-semibold focus:outline-hidden focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">پښتو (Pashto)</label>
                <input
                  type="text"
                  value={newGarmentPs}
                  onChange={e => setNewGarmentPs(e.target.value)}
                  placeholder="مثال: کمیس او پرتوګ"
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-semibold focus:outline-hidden focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">English</label>
                <input
                  type="text"
                  value={newGarmentEn}
                  onChange={e => setNewGarmentEn(e.target.value)}
                  placeholder="e.g. Perahan Tunban / Kurta"
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-semibold focus:outline-hidden focus:border-accent"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleAddGarmentType}
                className="ui-button ui-button--primary px-5 py-2 bg-ink hover:bg-black text-accent-soft text-xs font-bold rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.addGarmentType || 'افزودن لباس'}</span>
              </button>
            </div>
          </div>

          {/* Existing Garment Types Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {garmentTypes.map(g => {
              const displayName = language === 'ps' ? g.namePs : language === 'fa' ? g.nameFa : g.nameEn;
              const isEditing = editingGarmentKey === g.key;
              const measCount = fields.filter(f => f.garmentCategory === g.key).length;
              const designCount = categories.filter(c => c.garmentCategory === g.key).length;

              return (
                <div key={g.key} className="bg-surface rounded-2xl border border-line p-4 space-y-3 shadow-xs">
                  {isEditing ? (
                    <div className="space-y-2 text-xs">
                      <div className="font-bold text-ink flex items-center justify-between">
                        <span>{language === 'fa' ? 'ویرایش مشخصات لباس' : 'Edit Garment'}</span>
                        <button onClick={() => setEditingGarmentKey(null)} className="text-stone-400 hover:text-stone-600">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-0.5">دری</label>
                        <input
                          type="text"
                          value={editGarmentFa}
                          onChange={e => setEditGarmentFa(e.target.value)}
                          className="w-full px-2 py-1 bg-surface-muted border border-line rounded text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-0.5">پښتو</label>
                        <input
                          type="text"
                          value={editGarmentPs}
                          onChange={e => setEditGarmentPs(e.target.value)}
                          className="w-full px-2 py-1 bg-surface-muted border border-line rounded text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-0.5">English</label>
                        <input
                          type="text"
                          value={editGarmentEn}
                          onChange={e => setEditGarmentEn(e.target.value)}
                          className="w-full px-2 py-1 bg-surface-muted border border-line rounded text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingGarmentKey(null)}
                          className="px-2.5 py-1 text-stone-600 hover:bg-stone-100 rounded text-xs"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveGarmentEdit}
                          className="px-3 py-1 bg-accent hover:bg-accent-hover text-white font-bold rounded text-xs shadow-xs"
                        >
                          {t.save}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div>
                            <h4 className="font-extrabold text-sm text-ink">{displayName}</h4>
                            <span className="text-[10px] text-stone-400 font-mono">key: {g.key}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => startEditGarment(g)}
                            className="ui-icon-button p-1.5 text-stone-400 hover:text-accent hover:bg-stone-100 rounded-lg transition"
                            title={t.edit}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteGarment(g.key)}
                            className="ui-icon-button ui-icon-button--danger p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title={t.delete}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-stone-100 text-[11px] text-stone-600">
                        <span className="px-2 py-0.5 bg-stone-100 rounded-md font-bold">
                          {measCount} {t.measurementSettings}
                        </span>
                        <span className="px-2 py-0.5 bg-stone-100 rounded-md font-bold">
                          {designCount} {t.designTemplates}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 2: MEASUREMENT SETTINGS ================= */}
      {activeTab === 'measurements' && (
        <div className="settings-section tone-clay space-y-6">
          {/* Garment Selection Bar - Select garment to see only its measurement fields */}
          <div className="bg-surface p-4 rounded-2xl border border-stone-200 shadow-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-stone-800">
                <Shirt className="w-4 h-4 text-teal-600" />
                <span>{language === 'fa' ? 'انتخاب نوع لباس جهت تنظیم فیلدهای اندازه:' : language === 'ps' ? 'د اندازو د تنظیم لپاره کالي وټاکئ:' : 'Select Garment to Configure Measurements:'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-lg">
                  {filteredMeasurementFields.length} {language === 'fa' ? 'اندازه برای این لباس' : language === 'ps' ? 'اندازې د دې کالي لپاره' : 'fields for this garment'}
                </span>
                <button type="button" onClick={() => setShowAddMeasurement(value => !value)} className="inline-flex items-center gap-1 rounded-lg bg-stone-950 px-3 py-1.5 text-[11px] font-bold text-teal-300 cursor-pointer">
                  {showAddMeasurement ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  {showAddMeasurement ? t.cancel : t.addMeasurementField}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {garmentTypes.map(g => {
                const name = language === 'ps' ? g.namePs : language === 'fa' ? g.nameFa : g.nameEn;
                const count = fields.filter(f => f.garmentCategory === g.key).length;
                const isSelected = activeGarmentKey === g.key;
                return (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => {
                      setActiveGarmentKey(g.key);
                      setNewFieldGarment(g.key);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? 'bg-teal-600 text-white shadow-xs ring-2 ring-teal-400'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200'
                    }`}
                  >
                    <span>{name}</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isSelected ? 'bg-black/20 text-white' : 'bg-stone-200 text-stone-700'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-black text-sky-950">{language === 'fa' ? 'قالب‌های آماده اندازه' : language === 'ps' ? 'د اندازې چمتو قالبونه' : 'Reusable measurement templates'}</h3>
                <p className="mt-0.5 text-[10px] text-sky-800">{language === 'fa' ? 'قالب را انتخاب کنید تا اندازه‌های معمول به لباس فعلی اضافه شود.' : language === 'ps' ? 'قالب وټاکئ؛ عامې اندازې به اوسني کالي ته اضافه شي.' : 'Apply common measurement fields to the selected garment in one click.'}</p>
              </div>
              <span className="rounded-lg bg-surface px-2 py-1 text-[10px] font-bold text-sky-800">{getGarmentName(activeGarmentKey)}</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {measurementTemplates.map(template => {
                const templateName = language === 'ps' ? template.namePs : language === 'fa' ? template.nameFa : template.nameEn;
                return (
                  <button key={template.id} type="button" onClick={() => applyMeasurementTemplate(template.id)} className="ui-button ui-button--secondary flex items-center justify-between rounded-xl border border-sky-200 bg-surface px-3 py-2 text-start text-xs font-bold text-stone-800 transition hover:border-sky-400 hover:bg-sky-50 cursor-pointer">
                    <span>{templateName}</span>
                    <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] text-sky-800">+{template.fields.length}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add New Measurement Field Box */}
          {showAddMeasurement && <div className="bg-teal-50/40 p-5 rounded-2xl border border-teal-200 shadow-xs space-y-3">
            <h3 className="font-bold text-sm text-ink flex items-center gap-2">
              <span className="w-1 h-3.5 bg-accent rounded-full inline-block" />
              <Plus className="w-4 h-4 text-accent" />
              <span>{t.addMeasurementField}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">
                  {t.garmentType || 'نوع لباس'}
                </label>
                <select
                  value={newFieldGarment}
                  onChange={e => setNewFieldGarment(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-bold focus:outline-hidden focus:border-accent"
                >
                  <option value="all">{language === 'fa' ? 'عمومی (تمام لباس‌ها)' : 'General (All Garments)'}</option>
                  {garmentTypes.map(g => (
                    <option key={g.key} value={g.key}>
                      {language === 'ps' ? g.namePs : language === 'fa' ? g.nameFa : g.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">دری (Dari)</label>
                <input
                  type="text"
                  value={newFieldFa}
                  onChange={e => setNewFieldFa(e.target.value)}
                  placeholder="مثال: قد / بغل / آستین"
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-semibold focus:outline-hidden focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">پښتو (Pashto)</label>
                <input
                  type="text"
                  value={newFieldPs}
                  onChange={e => setNewFieldPs(e.target.value)}
                  placeholder="مثال: قد / لستوڼی"
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-semibold focus:outline-hidden focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">English</label>
                <input
                  type="text"
                  value={newFieldEn}
                  onChange={e => setNewFieldEn(e.target.value)}
                  placeholder="e.g. Length / Chest"
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-semibold focus:outline-hidden focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">واحد / Unit</label>
                <select
                  value={newFieldUnit}
                  onChange={e => setNewFieldUnit(e.target.value as any)}
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-bold focus:outline-hidden focus:border-accent"
                >
                  <option value="in">انچ / Inch (in)</option>
                  <option value="cm">سانتی‌متر / Centimeter (cm)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleAddField}
                className="ui-button ui-button--primary px-5 py-2 bg-ink hover:bg-black text-accent-soft text-xs font-bold rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.addMeasurementField}</span>
              </button>
            </div>
          </div>}

          {/* Current Measurement Fields List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredMeasurementFields.map((f, fieldIndex) => {
              const label = language === 'ps' ? f.labelPs : language === 'fa' ? f.labelFa : f.labelEn;
              const isEditing = editingFieldId === f.id;
              const garmentName = getGarmentName(f.garmentCategory || 'all');

              return (
                <div 
                  key={f.id}
                  className="p-3.5 bg-surface rounded-xl border border-line shadow-xs space-y-2 hover:border-accent/50 transition"
                >
                  {isEditing ? (
                    <div className="space-y-2 text-xs">
                      <div className="font-bold text-ink flex items-center justify-between">
                        <span>{language === 'fa' ? 'ویرایش فیلد اندازه' : 'Edit Measurement'}</span>
                        <button onClick={() => setEditingFieldId(null)} className="text-stone-400 hover:text-stone-600">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-0.5">لباس مربوطه</label>
                        <select
                          value={editFieldGarment}
                          onChange={e => setEditFieldGarment(e.target.value)}
                          className="w-full px-2 py-1 bg-surface-muted border border-line rounded text-xs font-bold"
                        >
                          <option value="all">عمومی (همه)</option>
                          {garmentTypes.map(g => (
                            <option key={g.key} value={g.key}>
                              {language === 'ps' ? g.namePs : language === 'fa' ? g.nameFa : g.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-0.5">دری</label>
                        <input
                          type="text"
                          value={editFieldFa}
                          onChange={e => setEditFieldFa(e.target.value)}
                          className="w-full px-2 py-1 bg-surface-muted border border-line rounded text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-0.5">پښتو</label>
                        <input
                          type="text"
                          value={editFieldPs}
                          onChange={e => setEditFieldPs(e.target.value)}
                          className="w-full px-2 py-1 bg-surface-muted border border-line rounded text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-0.5">English</label>
                        <input
                          type="text"
                          value={editFieldEn}
                          onChange={e => setEditFieldEn(e.target.value)}
                          className="w-full px-2 py-1 bg-surface-muted border border-line rounded text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingFieldId(null)}
                          className="px-2.5 py-1 text-stone-600 hover:bg-stone-100 rounded text-xs"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveFieldEdit}
                          className="px-3 py-1 bg-accent hover:bg-accent-hover text-white font-bold rounded text-xs shadow-xs"
                        >
                          {t.save}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-extrabold text-xs text-ink block">{label}</span>
                          <span className="text-[10px] text-stone-400">{language === 'fa' ? 'واحد' : language === 'ps' ? 'واحد' : 'Unit'}: {f.unit || 'in'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveMeasurementField(f.id, -1)}
                            disabled={fieldIndex === 0}
                            className="p-1 text-stone-400 hover:text-teal-700 hover:bg-teal-50 rounded-md transition disabled:opacity-25 disabled:cursor-not-allowed"
                            title={language === 'fa' ? 'انتقال به بالا' : language === 'ps' ? 'پورته انتقال' : 'Move up'}
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveMeasurementField(f.id, 1)}
                            disabled={fieldIndex === filteredMeasurementFields.length - 1}
                            className="p-1 text-stone-400 hover:text-teal-700 hover:bg-teal-50 rounded-md transition disabled:opacity-25 disabled:cursor-not-allowed"
                            title={language === 'fa' ? 'انتقال به پایین' : language === 'ps' ? 'ښکته انتقال' : 'Move down'}
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => startEditField(f)}
                            className="p-1 text-stone-400 hover:text-accent hover:bg-stone-100 rounded-md transition"
                            title={t.edit}
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteField(f.id)}
                            className="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition"
                            title={t.delete}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="pt-1 flex items-center justify-between text-[10px]">
                        <span className="px-2 py-0.5 bg-teal-50 text-accent-hover border border-accent/30 rounded-md font-bold">
                          {garmentName}
                        </span>
                        <span className="text-stone-400 font-mono font-bold">{f.unit || 'in'}</span>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 3: DESIGN TEMPLATES ================= */}
      {activeTab === 'design' && (
        <div className="design-library space-y-4">
          {/* Garment Selection Bar - Select garment to see only its design categories */}
          <div className="design-toolbar space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-lg font-bold text-white">
                <Sparkles className="w-5 h-5 text-cyan-200" />
                <span>{language === 'fa' ? 'انتخاب نوع لباس جهت تنظیم طرح‌ها و دیزاین:' : language === 'ps' ? 'د ډیزاینونو د تنظیم لپاره کالي وټاکئ:' : 'Garment designs'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-lg">
                  {filteredDesignCategories.length} {language === 'fa' ? 'دسته دیزاین برای این لباس' : language === 'ps' ? 'ډیزاینونه د دې کالي لپاره' : 'design categories for this garment'}
                </span>
                <button type="button" onClick={() => setShowAddDesignCategory(value => !value)} className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-bold text-indigo-950 cursor-pointer">
                  {showAddDesignCategory ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  {showAddDesignCategory ? t.cancel : t.addCategory}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {garmentTypes.map(g => {
                const name = language === 'ps' ? g.namePs : language === 'fa' ? g.nameFa : g.nameEn;
                const count = categories.filter(c => c.garmentCategory === g.key).length;
                const isSelected = activeGarmentKey === g.key;
                return (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => {
                      setActiveGarmentKey(g.key);
                      setNewCatGarment(g.key);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? 'bg-cyan-200 text-indigo-950 ring-2 ring-cyan-200'
                        : 'bg-indigo-950 text-white hover:bg-indigo-800 border border-indigo-400'
                    }`}
                  >
                    <span>{name}</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isSelected ? 'bg-black/20 text-white' : 'bg-stone-200 text-stone-700'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add New Category Box */}
          {showAddDesignCategory && <div className="bg-teal-50/40 p-5 rounded-2xl border border-teal-200 shadow-xs space-y-3">
            <h3 className="font-bold text-sm text-ink flex items-center gap-2">
              <span className="w-1 h-3.5 bg-accent rounded-full inline-block" />
              <Plus className="w-4 h-4 text-accent" />
              <span>{t.addCategory}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">
                  {t.garmentType || 'نوع لباس'}
                </label>
                <select
                  value={newCatGarment}
                  onChange={e => setNewCatGarment(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-bold focus:outline-hidden focus:border-accent"
                >
                  <option value="all">{language === 'fa' ? 'عمومی (تمام لباس‌ها)' : 'General (All Garments)'}</option>
                  {garmentTypes.map(g => (
                    <option key={g.key} value={g.key}>
                      {language === 'ps' ? g.namePs : language === 'fa' ? g.nameFa : g.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">دری (Dari)</label>
                <input
                  type="text"
                  value={newCatTitleFa}
                  onChange={e => setNewCatTitleFa(e.target.value)}
                  placeholder="مثال: نوعیت یخن / جیب / پاچه"
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-semibold focus:outline-hidden focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">پښتو (Pashto)</label>
                <input
                  type="text"
                  value={newCatTitlePs}
                  onChange={e => setNewCatTitlePs(e.target.value)}
                  placeholder="مثال: د یخن ډول / جیب / پاچه"
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-semibold focus:outline-hidden focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">English</label>
                <input
                  type="text"
                  value={newCatTitleEn}
                  onChange={e => setNewCatTitleEn(e.target.value)}
                  placeholder="e.g. Collar Type / Pocket"
                  className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-semibold focus:outline-hidden focus:border-accent"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleAddCategory}
                className="ui-button ui-button--primary px-5 py-2 bg-ink hover:bg-black text-accent-soft text-xs font-bold rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.addCategory}</span>
              </button>
            </div>
          </div>}

          {/* Existing Categories & Options List */}
          <div className="design-category-grid">
            {filteredDesignCategories.map((category, categoryIndex) => {
              const catTitle = language === 'ps' 
                ? category.titlePs 
                : language === 'fa' 
                ? category.titleFa 
                : category.titleEn;

              const isEditingThisCategory = editingCategoryId === category.id;
              const garmentName = getGarmentName(category.garmentCategory || 'all');

              return (
                <details key={category.id} name="design-category" className="design-category">
                  <summary>
                    <span className="design-symbol"><Scissors size={21} /></span>
                    <span className="min-w-0 flex-1"><strong>{catTitle}</strong>
                      <small>{category.options.length} {language === 'fa' ? 'گزینه' : language === 'ps' ? 'غوراوي' : 'options'}</small>
                    </span>
                    <span aria-hidden="true" className="design-toggle">+</span>
                  </summary>
                  <div className="design-editor space-y-3">{/* Category Header or Edit Form */}
                  {isEditingThisCategory ? (
                    <div className="p-3 bg-surface-muted rounded-xl border border-accent/50 space-y-2.5">
                      <div className="text-xs font-bold text-ink flex items-center justify-between">
                        <span>{language === 'fa' ? 'ویرایش نام دسته دیزاین' : 'Edit Design Category'}</span>
                        <button
                          onClick={() => setEditingCategoryId(null)}
                          className="text-stone-400 hover:text-stone-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 mb-0.5">لباس مربوطه</label>
                          <select
                            value={editCatGarment}
                            onChange={e => setEditCatGarment(e.target.value)}
                            className="w-full px-2 py-1 bg-surface border border-line rounded text-xs font-bold"
                          >
                            <option value="all">عمومی (همه)</option>
                            {garmentTypes.map(g => (
                              <option key={g.key} value={g.key}>
                                {language === 'ps' ? g.namePs : language === 'fa' ? g.nameFa : g.nameEn}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 mb-0.5">دری</label>
                          <input
                            type="text"
                            value={editCatTitleFa}
                            onChange={e => setEditCatTitleFa(e.target.value)}
                            className="w-full px-2 py-1 bg-surface border border-line rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 mb-0.5">پښتو</label>
                          <input
                            type="text"
                            value={editCatTitlePs}
                            onChange={e => setEditCatTitlePs(e.target.value)}
                            className="w-full px-2 py-1 bg-surface border border-line rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 mb-0.5">English</label>
                          <input
                            type="text"
                            value={editCatTitleEn}
                            onChange={e => setEditCatTitleEn(e.target.value)}
                            className="w-full px-2 py-1 bg-surface border border-line rounded text-xs"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingCategoryId(null)}
                          className="px-2.5 py-1 text-stone-600 hover:bg-stone-200 rounded text-xs"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveCategoryEdit}
                          className="px-3 py-1 bg-accent hover:bg-accent-hover text-white font-bold rounded text-xs shadow-xs"
                        >
                          {t.save}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between border-b border-line pb-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-accent" />
                        <h4 className="font-bold text-sm text-ink">{catTitle}</h4>
                        <span className="text-[10px] px-2 py-0.5 bg-teal-50 text-accent-hover border border-accent/30 rounded-md font-bold">
                          {garmentName}
                        </span>
                        <span className="text-[10px] text-muted font-mono">({category.options.length})</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveDesignCategory(category.id, -1)}
                          disabled={categoryIndex === 0}
                          className="ui-icon-button p-1.5 text-stone-400 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
                          title={language === 'fa' ? 'انتقال به بالا' : language === 'ps' ? 'پورته انتقال' : 'Move up'}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveDesignCategory(category.id, 1)}
                          disabled={categoryIndex === filteredDesignCategories.length - 1}
                          className="ui-icon-button p-1.5 text-stone-400 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
                          title={language === 'fa' ? 'انتقال به پایین' : language === 'ps' ? 'ښکته انتقال' : 'Move down'}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => startEditCategory(category)}
                          className="ui-icon-button p-1.5 text-stone-400 hover:text-accent hover:bg-stone-100 rounded-lg transition cursor-pointer"
                          title={t.edit}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(category.id)}
                          className="ui-icon-button ui-icon-button--danger p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title={t.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Options Editing Modal/Row */}
                  {editingOption && editingOption.catId === category.id && (
                    <div className="p-3 bg-surface-muted rounded-xl border border-accent/50 space-y-2 text-xs">
                      <div className="text-[11px] font-bold text-ink flex items-center justify-between">
                        <span>{language === 'fa' ? 'ویرایش گزینه دیزاین' : 'Edit Design Option'}</span>
                        <button
                          onClick={() => setEditingOption(null)}
                          className="text-stone-400 hover:text-stone-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 mb-0.5">دری</label>
                          <input
                            type="text"
                            value={editingOption.nameFa}
                            onChange={e => setEditingOption({ ...editingOption, nameFa: e.target.value })}
                            className="w-full px-2 py-1 bg-surface border border-line rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 mb-0.5">پښتو</label>
                          <input
                            type="text"
                            value={editingOption.namePs}
                            onChange={e => setEditingOption({ ...editingOption, namePs: e.target.value })}
                            className="w-full px-2 py-1 bg-surface border border-line rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 mb-0.5">English</label>
                          <input
                            type="text"
                            value={editingOption.nameEn}
                            onChange={e => setEditingOption({ ...editingOption, nameEn: e.target.value })}
                            className="w-full px-2 py-1 bg-surface border border-line rounded text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingOption(null)}
                          className="px-2.5 py-1 text-stone-600 hover:bg-stone-200 rounded text-xs"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveOptionEdit}
                          className="px-3 py-1 bg-accent hover:bg-accent-hover text-white font-bold rounded text-xs shadow-xs"
                        >
                          {t.save}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Options Chips List */}
                  <div className="flex flex-wrap gap-1.5 min-h-[40px]">
                    {category.options.map(opt => {
                      const optName = language === 'ps' 
                        ? opt.namePs 
                        : language === 'fa' 
                        ? opt.nameFa 
                        : opt.nameEn;

                      return (
                        <span 
                          key={opt.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-surface-muted hover:bg-stone-200/80 rounded-lg text-xs font-semibold text-ink border border-line transition group/opt"
                        >
                          <span>{optName}</span>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => startEditOption(category.id, opt)}
                              className="text-stone-400 hover:text-accent transition cursor-pointer p-0.5"
                              title={t.edit}
                            >
                              <Pencil className="w-2.5 h-2.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteOption(category.id, opt.id)}
                              className="text-stone-400 hover:text-rose-600 transition cursor-pointer p-0.5"
                              title={t.delete}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </span>
                      );
                    })}
                  </div>

                  {/* Add Option Box */}
                  {addingOptionForCatId === category.id ? (
                    <div className="pt-2 border-t border-line space-y-2 text-xs">
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={newOptionNameFa}
                          onChange={e => setNewOptionNameFa(e.target.value)}
                          placeholder="دری (مثال: یخن قاق)"
                          className="px-2 py-1 bg-surface-muted border border-line rounded text-xs"
                        />
                        <input
                          type="text"
                          value={newOptionNamePs}
                          onChange={e => setNewOptionNamePs(e.target.value)}
                          placeholder="پښتو (مثال: قاق یخن)"
                          className="px-2 py-1 bg-surface-muted border border-line rounded text-xs"
                        />
                        <input
                          type="text"
                          value={newOptionNameEn}
                          onChange={e => setNewOptionNameEn(e.target.value)}
                          placeholder="English (e.g. Straight)"
                          className="px-2 py-1 bg-surface-muted border border-line rounded text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setAddingOptionForCatId(null)}
                          className="px-2.5 py-1 text-stone-500 hover:bg-stone-100 rounded text-xs"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddOptionToCategory(category.id)}
                          className="px-3 py-1 bg-ink hover:bg-black text-accent-soft font-bold rounded text-xs shadow-xs"
                        >
                          + {t.add}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-stone-100 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setAddingOptionForCatId(category.id)}
                        className="text-xs font-bold text-accent-hover hover:text-accent flex items-center gap-1 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t.addOption}</span>
                      </button>
                    </div>
                  )}
                </div></details>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 4: SHOP PROFILE ================= */}
      {activeTab === 'shop' && (
        <form onSubmit={handleSaveShopSettings} className="shop-form settings-section tone-sage bg-surface p-4 sm:p-6 rounded-2xl border border-line shadow-xs space-y-6">
          <div className="border-b border-line pb-3">
            <h3 className="font-bold text-sm text-ink">
              {t.shopProfile}
            </h3>
            <p className="text-xs text-muted mt-0.5">
              {language === 'fa' ? 'اطلاعاتی که در سربرگ بل و رسیدهای چاپ شده درج می‌شوند' : language === 'ps' ? 'هغه معلومات چې د چاپ شوي بِل او رسيد په سرليک کې ښکاري' : 'Details displayed on printed receipts and PDF slips'}
            </p>
          </div>

          {/* Shop Names in 3 Languages */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.shopName} (دری / Dari) *
              </label>
              <input
                type="text"
                value={shop.shopNameFa}
                onChange={e => setShop({ ...shop, shopNameFa: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.shopName} (پښتو / Pashto) *
              </label>
              <input
                type="text"
                value={shop.shopNamePs}
                onChange={e => setShop({ ...shop, shopNamePs: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.shopName} (English) *
              </label>
              <input
                type="text"
                value={shop.shopNameEn}
                onChange={e => setShop({ ...shop, shopNameEn: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-bold"
              />
            </div>
          </div>

          {/* Phone Numbers & WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.contactNumber} 1 *
              </label>
              <input
                type="text"
                value={shop.phone1}
                onChange={e => setShop({ ...shop, phone1: e.target.value })}
                placeholder=""
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.contactNumber} 2 ({t.optional})
              </label>
              <input
                type="text"
                value={shop.phone2 || ''}
                onChange={e => setShop({ ...shop, phone2: e.target.value })}
                placeholder=""
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                WhatsApp *
              </label>
              <input
                type="text"
                value={shop.whatsapp}
                onChange={e => setShop({ ...shop, whatsapp: e.target.value })}
                placeholder=""
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-mono font-bold"
              />
            </div>
          </div>

          {/* Shop Address */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.shopAddress} (دری / Dari)
              </label>
              <input
                type="text"
                value={shop.addressFa}
                onChange={e => setShop({ ...shop, addressFa: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.shopAddress} (پښتو / Pashto)
              </label>
              <input
                type="text"
                value={shop.addressPs}
                onChange={e => setShop({ ...shop, addressPs: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.shopAddress} (English)
              </label>
              <input
                type="text"
                value={shop.addressEn}
                onChange={e => setShop({ ...shop, addressEn: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs"
              />
            </div>
          </div>

          {/* Receipt Footer & Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.receiptFooter} (دری / Dari)
              </label>
              <input
                type="text"
                value={shop.receiptFooterFa || ''}
                onChange={e => setShop({ ...shop, receiptFooterFa: e.target.value })}
                placeholder="لطفاً هنگام تحویل بل را همراه داشته باشید..."
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.receiptFooter} (پښتو / Pashto)
              </label>
              <input
                type="text"
                value={shop.receiptFooterPs || ''}
                onChange={e => setShop({ ...shop, receiptFooterPs: e.target.value })}
                placeholder="مهرباني وکړئ د فرمایش د اخیستلو پر مهال دا بِل له ځان سره ولرئ..."
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.receiptFooter} (English)
              </label>
              <input
                type="text"
                value={shop.receiptFooterEn || ''}
                onChange={e => setShop({ ...shop, receiptFooterEn: e.target.value })}
                placeholder="Please bring this receipt when collecting your order..."
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.currency} (دری / Dari)
              </label>
              <input
                type="text"
                value={shop.currencyFa}
                onChange={e => setShop({ ...shop, currencyFa: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.currency} (پښتو / Pashto)
              </label>
              <input
                type="text"
                value={shop.currencyPs}
                onChange={e => setShop({ ...shop, currencyPs: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                {t.currency} (English)
              </label>
              <input
                type="text"
                value={shop.currencyEn}
                onChange={e => setShop({ ...shop, currencyEn: e.target.value })}
                className="w-full px-3 py-2 bg-surface-muted border border-line rounded-xl text-xs font-bold"
              />
            </div>
          </div>

          {/* Quick Receipt Format Selector in Shop Profile */}
          <div className="p-4 bg-surface-muted rounded-xl border border-line space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-accent" />
                <h4 className="text-xs font-bold text-ink">
                  {language === 'fa' ? 'فرمت پیش‌فرض چاپ رسید و بل' : language === 'ps' ? 'د بِل د چاپ بڼه' : 'Default Receipt Format'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => handleTabClick('receipt')}
                className="text-[11px] font-bold text-accent-hover hover:text-accent underline cursor-pointer"
              >
                {language === 'fa' ? 'مدیریت کامل تنظیمات رسید ←' : language === 'ps' ? 'د بِل بشپړ ترتیبات ←' : 'Open Detailed Receipt Settings →'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setShop({ ...shop, receiptFormat: 'thermal80' })}
                className={`p-3 rounded-lg border text-right sm:text-center transition cursor-pointer ${
                  (shop.receiptFormat || 'thermal80') === 'thermal80'
                    ? 'border-accent bg-surface text-ink font-bold shadow-xs'
                    : 'border-line bg-surface/60 text-muted'
                }`}
              >
                <div className="font-bold">{language === 'fa' ? 'حرارتی 80 میلی‌متر (POS)' : 'Thermal 80mm POS'}</div>
                <div className="text-[10px] text-stone-500 font-normal">رول استاندارد دکان</div>
              </button>

              <button
                type="button"
                onClick={() => setShop({ ...shop, receiptFormat: 'thermal58' })}
                className={`p-3 rounded-lg border text-right sm:text-center transition cursor-pointer ${
                  shop.receiptFormat === 'thermal58'
                    ? 'border-accent bg-surface text-ink font-bold shadow-xs'
                    : 'border-line bg-surface/60 text-muted'
                }`}
              >
                <div className="font-bold">{language === 'fa' ? 'حرارتی 58 میلی‌متر (کوچک)' : 'Thermal 58mm Mini'}</div>
                <div className="text-[10px] text-stone-500 font-normal">پرینتر جیبی / بلوتوث</div>
              </button>

              <button
                type="button"
                onClick={() => setShop({ ...shop, receiptFormat: 'a4' })}
                className={`p-3 rounded-lg border text-right sm:text-center transition cursor-pointer ${
                  shop.receiptFormat === 'a4'
                    ? 'border-accent bg-surface text-ink font-bold shadow-xs'
                    : 'border-line bg-surface/60 text-muted'
                }`}
              >
                <div className="font-bold">{language === 'fa' ? 'کاغذ رسمی A4' : 'Standard A4 Sheet'}</div>
                <div className="text-[10px] text-stone-500 font-normal">پرینتر دفتری / لیزری</div>
              </button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="ui-button ui-button--primary px-6 py-2.5 bg-accent hover:bg-accent-hover text-white font-black rounded-xl text-xs transition cursor-pointer shadow-xs"
            >
              {t.save}
            </button>
          </div>
        </form>
      )}

      {/* ================= TAB 5: RECEIPT SETTINGS ================= */}
      {activeTab === 'receipt' && (
        <ReceiptSettingsPanel
          shopSettings={shop}
          language={language}
          onUpdateShopSettings={(updated) => {
            setShop(updated);
            if (onUpdateShopSettings) onUpdateShopSettings(updated);
            showNotification(language === 'fa' ? 'تنظیمات رسید ذخیره شد' : 'Receipt settings saved');
          }}
          onSettingsUpdated={onSettingsUpdated}
        />
      )}

      {/* ================= TAB 6: BACKUP & RESTORE ================= */}
      {activeTab === 'backup' && (
        <div className="settings-section tone-rose bg-surface p-4 sm:p-6 rounded-2xl border border-line shadow-xs space-y-6">
          <div>
            <h3 className="font-bold text-sm text-ink">
              {t.backupAndRestore}
            </h3>
            <p className="text-xs text-muted mt-0.5">
              {t.backupDescription}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Export Backup */}
            <div className="p-5 bg-surface-muted rounded-2xl border border-line space-y-3 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-xs text-ink flex items-center gap-2">
                  <Download className="w-4 h-4 text-accent" />
                  <span>{t.exportBackup}</span>
                </h4>
                <p className="text-[11px] text-muted mt-1">
                  {language === 'fa' ? 'یک نسخه کامل از تمام سفارشات، مشتریان، رخت‌ها، محصولات و تنظیمات دانلود کنید.' : 'Download complete JSON database backup.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportBackup}
                className="w-full py-2.5 bg-ink hover:bg-black text-accent-soft text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>{t.exportBackup}</span>
              </button>
            </div>

            {/* Import Backup */}
            <div className="p-5 bg-surface-muted rounded-2xl border border-line space-y-3 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-xs text-ink flex items-center gap-2">
                  <Upload className="w-4 h-4 text-accent" />
                  <span>{t.importBackup}</span>
                </h4>
                <p className="text-[11px] text-muted mt-1">
                  {language === 'fa' ? 'فایل نسخه پشتیبان قبلی (JSON) را بارگذاری نمایید.' : 'Restore previous JSON database backup.'}
                </p>
              </div>

              <label className="w-full py-2.5 bg-surface border border-line hover:border-accent text-ink text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-xs text-center">
                <Upload className="w-4 h-4 text-accent" />
                <span>{t.importBackup}</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>

          </div>

        </div>
      )}
    </div>
  );
};
