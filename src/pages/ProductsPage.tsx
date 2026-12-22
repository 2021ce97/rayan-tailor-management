import { confirmRemoval } from '../lib/confirmRemoval';
import React, { useState, useMemo } from 'react';
import { Product, ProductCategory, Language } from '../types';
import { translations } from '../translations/i18n';
import { storageService } from '../services/storage';
import { searchText, textIncludes } from '../lib/search';
import { 
  ShoppingBag, 
  Plus, 
  Search, 
  Tag, 
  DollarSign, 
  TrendingUp, 
  Package, 
  Edit3, 
  Trash2, 
  ShoppingCart, 
  Check, 
  X, 
  Filter, 
  ArrowUpRight,
  Clock,
  Layers,
  Sparkles,
  Watch,
  Footprints,
  Flame,
  AlertCircle,
  AlertTriangle
} from 'lucide-react';

interface ProductsViewProps {
  products: Product[];
  categories: ProductCategory[];
  currencySymbol: string;
  language: Language;
  onAddProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Product>;
  onUpdateProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onMakeSale: (product: Product) => void;
  onAddCategory: (categoryName: string) => Promise<ProductCategory>;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  categories,
  currencySymbol: propCurrencySymbol,
  language,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onMakeSale,
  onAddCategory
}) => {
  const currencySymbol = propCurrencySymbol || (language === 'ps' ? 'افغانۍ' : language === 'fa' ? 'افغانی' : 'AFN');
  const t = translations[language];

  // State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');

  const lowStockThreshold = storageService.getUiPreferences().productLowStockThreshold;

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Add/Edit Form State (NOTE: strictly NO selling price field as requested)
  const [formData, setFormData] = useState({
    name: '',
    category: 'Shoes',
    brand: '',
    sku: '',
    purchasePrice: '' as number | '',
    stockQuantity: '' as number | '',
    description: '',
    imageUrl: ''
  });

  // New category creation input
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const lowStockCount = products.filter(({ stockQuantity }) => stockQuantity > 0 && stockQuantity <= lowStockThreshold).length;

  // Filtered products
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = 
        textIncludes(p.name, searchTerm) ||
        textIncludes(p.sku, searchTerm) ||
        textIncludes(p.brand, searchTerm) ||
        textIncludes(p.category, searchTerm);

      const matchesCat = selectedCategory === 'all' || searchText(p.category) === searchText(selectedCategory);

      let matchesStock = true;
      const s = Number(p.stockQuantity) || 0;
      if (stockFilter === 'in_stock') matchesStock = s > lowStockThreshold;
      else if (stockFilter === 'low_stock') matchesStock = s > 0 && s <= lowStockThreshold;
      else if (stockFilter === 'out_of_stock') matchesStock = s <= 0;

      return matchesSearch && matchesCat && matchesStock;
    });
  }, [products, searchTerm, selectedCategory, stockFilter, lowStockThreshold]);

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingProduct(null);
    const randomSku = `PRD-${Math.floor(100 + Math.random() * 900)}`;
    setFormData({
      name: '',
      category: categories[0]?.name || 'Shoes',
      brand: '',
      sku: randomSku,
      purchasePrice: '' as number | '',
      stockQuantity: '' as number | '',
      description: '',
      imageUrl: ''
    });
    setIsAddModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (prod: Product) => {
    setEditingProduct(prod);
    setFormData({
      name: prod.name,
      category: prod.category,
      brand: prod.brand || '',
      sku: prod.sku || '',
      purchasePrice: prod.purchasePrice || '',
      stockQuantity: prod.stockQuantity || '',
      description: prod.description || '',
      imageUrl: prod.imageUrl || ''
    });
    setIsAddModalOpen(true);
  };

  // Save Product (Create or Update)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingProduct) {
      await onUpdateProduct({
        ...editingProduct,
        name: formData.name.trim(),
        category: formData.category,
        brand: formData.brand.trim() || undefined,
        sku: formData.sku.trim() || undefined,
        purchasePrice: Number(formData.purchasePrice) || 0,
        stockQuantity: Number(formData.stockQuantity) || 0,
        description: formData.description.trim() || undefined,
        imageUrl: formData.imageUrl.trim() || undefined,
        updatedAt: new Date().toISOString()
      });
    } else {
      await onAddProduct({
        name: formData.name.trim(),
        category: formData.category,
        brand: formData.brand.trim() || undefined,
        sku: formData.sku.trim() || undefined,
        purchasePrice: Number(formData.purchasePrice) || 0,
        stockQuantity: Number(formData.stockQuantity) || 0,
        description: formData.description.trim() || undefined,
        imageUrl: formData.imageUrl.trim() || undefined
      });
    }

    setIsAddModalOpen(false);
    setEditingProduct(null);
  };

  // Quick category icon helper
  const getCategoryIcon = (categoryName: string) => {
    const lower = searchText(categoryName);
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

  // Quick add category
  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;
    await onAddCategory(newCategoryName.trim());
    setNewCategoryName('');
    setIsAddingCategory(false);
  };

  const handleRestock = async (product: Product) => {
    const label = language === 'fa' ? 'تعداد برای افزایش موجودی' : language === 'ps' ? 'د موجودۍ زیاتولو لپاره تعداد' : 'Units to add to stock';
    const amount = Number(window.prompt(label));
    if (Number.isFinite(amount) && amount > 0) {
      await onUpdateProduct({
        ...product,
        stockQuantity: (Number(product.stockQuantity) || 0) + amount,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-ink tracking-tight flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent/20 flex items-center justify-center text-accent-hover">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <span>{t.productsInventory}</span>
          </h1>

        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={handleOpenAddModal}
            id="btn-add-new-product"
            className="ui-button ui-button--primary flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-extrabold shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.addProduct}</span>
          </button>
        </div>
      </div>

          {/* Category Chips Bar & Search */}
          <div className="bg-surface p-4 rounded-2xl border border-line shadow-xs space-y-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-stone-600 absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={t.searchProductPlaceholder}
                className="w-full ps-10 pe-9 py-2 bg-stone-50 border border-line rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-accent focus:bg-surface transition"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-stone-600 hover:text-stone-800 p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter Pills & Stock status pills with configurable threshold */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-ink text-white shadow-xs'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{t.allCategories} ({products.length})</span>
                </button>

                {categories.map(cat => {
                  const count = products.filter(p => searchText(p.category) === searchText(cat.name)).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.name)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                        searchText(selectedCategory) === searchText(cat.name)
                          ? 'bg-accent text-white shadow-xs font-black'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      }`}
                    >
                      {getCategoryIcon(cat.name)}
                      <span>{cat.name}</span>
                      <span className="text-[10px] opacity-75 font-mono">({count})</span>
                    </button>
                  );
                })}

                {/* Add Category quick toggle */}
                {!isAddingCategory ? (
                  <button
                    onClick={() => setIsAddingCategory(true)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-accent-hover hover:bg-teal-50 border border-dashed border-accent/50 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.addCategory}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={e => setNewCategoryName(e.target.value)}
                      placeholder="e.g. Perfume"
                      className="px-2.5 py-1 bg-stone-50 border border-stone-300 rounded-lg text-xs font-medium w-28 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={handleCreateCategory}
                      className="p-1 bg-accent text-white rounded-lg cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddingCategory(false)}
                      className="p-1 bg-stone-200 text-stone-600 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Stock Filter Pills & Configurable Threshold Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <button
                    onClick={() => setStockFilter('all')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      stockFilter === 'all'
                        ? 'bg-ink text-white shadow-xs'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {t.all}
                  </button>
                  <button
                    onClick={() => setStockFilter('in_stock')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      stockFilter === 'in_stock'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    {t.inStock}
                  </button>
                  <button
                    onClick={() => setStockFilter('low_stock')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                      stockFilter === 'low_stock'
                        ? 'bg-teal-500 text-white font-black shadow-xs'
                        : 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{t.lowStock} ({lowStockCount})</span>
                  </button>
                </div>

              </div>
            </div>
          </div>

          {/* Products Rows Layout */}
          {filteredProducts.length === 0 ? (
            <div className="bg-surface rounded-2xl border border-line p-12 text-center">
              <ShoppingBag className="w-12 h-12 text-stone-300 mx-auto mb-3" />
              <h3 className="font-extrabold text-stone-800 text-sm">{t.noProductsFound}</h3>
              <p className="text-xs text-stone-700 mt-1 max-w-sm mx-auto">
                {language === 'fa'
                  ? 'هنوز جنسی در این کتگوری اضافه نگردیده است. با دکمه بالا جنس جدید اضافه کنید.'
                  : 'No products found. Use the Add Product button above to add Shoes, Watches, or Perfumes.'}
              </p>
              <button
                onClick={handleOpenAddModal}
                className="ui-button ui-button--primary mt-4 px-4 py-2 bg-accent text-white font-bold text-xs rounded-xl hover:bg-accent-hover transition cursor-pointer"
              >
                {t.addProduct}
              </button>
            </div>
          ) : (
            <div className="ui-panel ui-data-list strong-list tone-violet bg-surface rounded-2xl border border-line shadow-xs overflow-hidden divide-y divide-stone-200">
              {/* Header Row for Large Screens */}
              <div className="ui-list-heading hidden lg:grid grid-cols-12 gap-3 px-5 py-3 bg-stone-50 text-[11px] font-bold text-stone-600 uppercase tracking-wider border-b border-stone-200">
                <div className="col-span-3">
                  {language === 'fa' ? 'محصول و کتگوری' : language === 'ps' ? 'توکی او کتګوري' : 'Product & Category'}
                </div>
                <div className="col-span-2">
                  {language === 'fa' ? 'کد / برند' : language === 'ps' ? 'کوډ / برنډ' : 'SKU / Brand'}
                </div>
                <div className="col-span-2 text-start">
                  {t.purchasePrice} ({currencySymbol})
                </div>
                <div className="col-span-2 text-start">
                  {t.inStock}
                </div>
                <div className="col-span-3 text-end">
                  {t.actions}
                </div>
              </div>

              {/* Individual Product Rows */}
              {filteredProducts.map(product => {
                const stock = Number(product.stockQuantity) || 0;
                const isLow = stock > 0 && stock <= lowStockThreshold;
                const isOut = stock <= 0;

                return (
                  <div
                    key={product.id}
                    id={`product-row-${product.id}`}
                    className={`ui-list-row p-4 lg:px-5 lg:py-3.5 hover:bg-stone-50/70 transition-colors flex flex-col lg:grid lg:grid-cols-12 gap-3 items-start lg:items-center ${
                      isLow ? 'bg-teal-50/30' : ''
                    }`}
                  >
                    {/* 1. Name & Category */}
                    <div className="w-full lg:col-span-3 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-accent-hover shrink-0">
                        {getCategoryIcon(product.category)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-stone-100 text-stone-700">
                            {product.category}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-sm text-ink leading-tight truncate">
                          {product.name}
                        </h3>
                        {product.description && (
                          <p className="text-[11px] text-stone-700 italic truncate max-w-[220px]" title={product.description}>
                            {product.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 2. SKU / Brand */}
                    <div className="w-full lg:col-span-2 text-xs text-stone-700">
                      {product.sku && (
                        <div className="font-mono font-bold text-stone-800 text-[11px]">
                          № {product.sku}
                        </div>
                      )}
                      {product.brand && (
                        <div className="text-[11px] text-stone-700 mt-0.5">
                          {language === 'fa' ? 'برند:' : 'Brand:'} <span className="font-semibold text-stone-800">{product.brand}</span>
                        </div>
                      )}
                    </div>

                    {/* 3. Purchase Price (Cost) */}
                    <div className="w-full lg:col-span-2 text-xs">
                      <span className="text-[10px] text-stone-700 block lg:hidden">{t.purchasePrice}:</span>
                      <span className="font-mono font-black text-ink text-sm">
                        {Number(product.purchasePrice).toLocaleString('en-US')} <span className="text-[11px] font-normal text-stone-700">{currencySymbol}</span>
                      </span>
                      <span className="text-[10px] text-stone-700 block mt-0.5">
                        {language === 'fa' ? '(قیمت خرید)' : '(Purchase Cost)'}
                      </span>
                    </div>

                    {/* 4. In Stock */}
                    <div className="w-full lg:col-span-2 text-xs space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-sm text-ink">
                          {stock} <span className="text-xs font-normal text-stone-700">{t.units}</span>
                        </span>
                        {isLow ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-teal-500 text-white border border-teal-600 shadow-xs animate-pulse">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{t.lowStockAlert || (language === 'fa' ? 'کمبود موجودی' : 'Low Stock')} (&le;{lowStockThreshold})</span>
                          </span>
                        ) : (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isOut
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {isOut ? t.outOfStock : t.inStock}
                          </span>
                        )}
                      </div>

                      {/* Quick stock +/- */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onUpdateProduct({ ...product, stockQuantity: Math.max(0, stock - 1) })}
                          className="px-1.5 py-0.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded text-[10px] font-mono font-bold cursor-pointer"
                          title="-1"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateProduct({ ...product, stockQuantity: stock + 1 })}
                          className="px-1.5 py-0.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded text-[10px] font-mono font-bold cursor-pointer"
                          title="+1"
                        >
                          +1
                        </button>
                      </div>
                    </div>

                    {/* 5. Row Actions (Sell / Edit / Delete) */}
                    <div className="w-full lg:col-span-3 row-action-group flex flex-wrap items-center justify-between lg:justify-end gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-stone-100">
                      {/* Sell Button - Decides selling price now! */}
                      <button
                        onClick={() => onMakeSale(product)}
                        disabled={stock <= 0}
                        className={`ui-button ui-button--primary py-1.5 px-3 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                          stock <= 0
                            ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>{t.sellProduct}</span>
                      </button>

                      {(isLow || isOut) && (
                        <button
                          type="button"
                          onClick={() => handleRestock(product)}
                          className="ui-button ui-button--secondary py-1.5 px-3 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer shadow-2xs bg-teal-500 hover:bg-teal-600 text-white"
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>{language === 'fa' ? 'افزایش موجودی' : language === 'ps' ? 'موجودي زیاته کړئ' : 'Restock'}</span>
                        </button>
                      )}

                      <div className="flex items-center gap-1 ms-auto lg:ms-0">
                        <button
                          onClick={() => handleOpenEditModal(product)}
                          title={t.edit}
                          className="ui-icon-button p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={async () => {
                            if (!await confirmRemoval(language, product.name)) return;
                            try { await onDeleteProduct(product.id); }
                            catch (error) { alert(error instanceof Error ? error.message : String(error)); }
                          }}
                          title={t.delete}
                          className="ui-icon-button ui-icon-button--danger p-1.5 text-stone-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
      {/* MODAL 1: Add / Edit Product (CRITICAL: Strictly NO Selling Price field requested) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-surface w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[calc(100dvh-1rem)] sm:max-h-[90vh]">
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-stone-100 bg-stone-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-accent/20 flex items-center justify-center text-accent-hover">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-extrabold text-base text-ink">
                    {editingProduct ? t.editProduct : t.addProduct}
                  </h2>
                  <p className="text-[11px] text-stone-700">
                    {language === 'fa' 
                      ? 'قیمت فروش هنگام عرضه و معامله جنس تعیین می‌شود' 
                      : 'Selling price will be decided when selling the product'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-stone-600 hover:text-stone-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="shop-form shop-form--product p-4 sm:p-6 space-y-4 overflow-y-auto">
              {/* Product Name */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {t.productName} *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. بوت چرمی اعلا / ساعت مچی / عطر شیخ"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-surface focus:border-accent outline-hidden"
                />
              </div>

              {/* Category */}
              <div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t.category} *
                  </label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-ink outline-hidden cursor-pointer"
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              {/* Purchase Price (Cost) & Initial Stock */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t.purchasePrice} ({currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={formData.purchasePrice}
                    onChange={e => {
                      const val = e.target.value;
                      setFormData({ ...formData, purchasePrice: val === '' ? '' : e.target.valueAsNumber });
                    }}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold text-ink focus:bg-surface focus:border-accent outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t.initialStock} *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.stockQuantity}
                    onChange={e => setFormData({ ...formData, stockQuantity: e.target.value === '' ? '' : e.target.valueAsNumber })}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold text-ink focus:bg-surface focus:border-accent outline-hidden"
                  />
                </div>
              </div>

              <details className="form-details">
                <summary>{t.optional} · {t.description}</summary>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t.brand} / {language === 'fa' ? 'سازنده' : 'Manufacturer'}
                  </label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={e => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g. Rolex, Bata, Dior"
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-surface focus:border-accent outline-hidden"
                  />
                </div>
              {/* SKU / Code */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {t.sku} ({language === 'fa' ? 'کد جنس' : 'Item Code'})
                </label>
                <input
                  type="text"
                  value={formData.sku}
                  onChange={e => setFormData({ ...formData, sku: e.target.value })}
                  placeholder="PRD-101"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-medium focus:bg-surface focus:border-accent outline-hidden"
                />
              </div>

              {/* Notes / Description */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {t.description} ({language === 'fa' ? 'توضیحات اختیاری: سایز، رنگ، جزئیات' : 'Optional details'})
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g. سایز 41 و 42، رنگ قهوه‌ای تیره..."
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-surface focus:border-accent outline-hidden"
                />
              </div>

              </details>

              {/* Modal Buttons */}
              <div className="form-actions">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="ui-button ui-button--secondary px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="ui-button ui-button--primary px-5 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-extrabold shadow-sm transition cursor-pointer"
                >
                  {editingProduct ? t.updateProduct : t.addProduct}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
