import React, { useState, useMemo, useEffect } from 'react';
import {
  compareByDisplayOrder,
  displayCategoryName,
  hasTag,
  DEAL_TAG,
  BEST_SELLER_TAG,
  WINTER_DISPLAY_NAME_AR
} from '../utils/productOrder';
import { calculateDiscountPercent } from '../utils/format';
import { Product, Category, Currency, StoreSettings } from '../types';
import { ProductCard } from '../components/ProductCard';
import { useLanguage } from '../context/LanguageContext';
import { Filter, SlidersHorizontal, RotateCcw } from 'lucide-react';

interface ShopViewProps {
  products: Product[];
  categories: Category[];
  currency: Currency;
  settings: StoreSettings;
  selectedCategorySlug?: string;
  onSelectProduct: (productId: string) => void;
}

const WINTER_SLUG = 'winter-essentials';
type SortKey = 'featured' | 'discount' | 'bestseller' | 'price-asc' | 'price-desc' | 'newest';


export const ShopView: React.FC<ShopViewProps> = ({
  products,
  categories,
  currency,
  settings,
  selectedCategorySlug = '',
  onSelectProduct
}) => {
  const { t, translateDefault } = useLanguage();
  const getAuthorizedDisplayPrice = (p: Product) => {
    if (p.affiliatePlatform === 'Amazon' && !p.hasAuthorizedPrice) return 0;
    return p.discountPrice || p.price || 0;
  };

  const maxCatalogPrice = useMemo(() => {
    const highest = products.reduce((max, p) => {
      const price = getAuthorizedDisplayPrice(p);
      return price > max ? price : max;
    }, 0);
    return Math.max(2000, Math.ceil(highest / 500) * 500);
  }, [products]);

  const [activeCategory, setActiveCategory] = useState<string>(selectedCategorySlug);
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(maxCatalogPrice);
  const [hasCustomPriceFilter, setHasCustomPriceFilter] = useState<boolean>(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false);

  useEffect(() => {
    setActiveCategory(selectedCategorySlug || '');
  }, [selectedCategorySlug]);

  useEffect(() => {
    if (!hasCustomPriceFilter) {
      setMaxPrice(maxCatalogPrice);
    }
  }, [maxCatalogPrice, hasCustomPriceFilter]);

  const publishedProducts = useMemo(
    () => products.filter(p => p.isPublished),
    [products]
  );

  const filteredProducts = useMemo(() => {
    return publishedProducts
      .filter(p => {
        if (activeCategory && p.categorySlug !== activeCategory) return false;
        if (selectedStore !== 'all' && p.affiliatePlatform !== selectedStore) return false;
        const price = getAuthorizedDisplayPrice(p);
        if (hasCustomPriceFilter && price > 0 && price > maxPrice) return false;
        return true;
      })
      .sort((a, b) => {
        const priceA = getAuthorizedDisplayPrice(a);
        const priceB = getAuthorizedDisplayPrice(b);
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        if (sortBy === 'price-asc') return priceA - priceB;
        if (sortBy === 'price-desc') return priceB - priceA;
        if (sortBy === 'newest') return dateB - dateA;
        if (sortBy === 'discount') {
          // Real discount % first (when an authorized price exists), then admin "Deal" flag.
          const score = (p: Product) =>
            (getAuthorizedDisplayPrice(p) > 0 ? calculateDiscountPercent(p.price, p.discountPrice) : 0) * 10 +
            (hasTag(p, DEAL_TAG) ? 1 : 0);
          const diff = score(b) - score(a);
          if (diff !== 0) return diff;
        }
        if (sortBy === 'bestseller') {
          const diff = Number(hasTag(b, BEST_SELLER_TAG)) - Number(hasTag(a, BEST_SELLER_TAG));
          if (diff !== 0) return diff;
        }
        return compareByDisplayOrder(a, b);
      });
  }, [publishedProducts, activeCategory, selectedStore, maxPrice, hasCustomPriceFilter, sortBy]);

  const handleResetFilters = () => {
    setActiveCategory('');
    setSelectedStore('all');
    setSortBy('featured');
    setHasCustomPriceFilter(false);
    setMaxPrice(maxCatalogPrice);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
      {/* Title & Filter Bar Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 pb-3 sm:pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {(() => {
              const activeCat = categories.find(c => c.slug === activeCategory);
              return activeCat
                ? translateDefault(displayCategoryName(activeCat.name, activeCat.slug))
                : t('shop.title');
            })()}
          </h1>
          {activeCategory === WINTER_SLUG && (
            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5" lang="ar">
              {WINTER_DISPLAY_NAME_AR}
            </p>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('shop.displayingPrefix')}{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {filteredProducts.length}
            </span>{' '}
            {filteredProducts.length === 1 ? t('shop.listingSingular') : t('shop.listingPlural')}
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <button
            onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
            className="md:hidden px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-1.5"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>{t('shop.filters')}</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 hidden sm:inline">{t('shop.sortLabel')}</span>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as SortKey)}
              className="text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 outline-none"
            >
              <option value="featured">{t('shop.sortFeatured')}</option>
              <option value="discount">Biggest discount · أكبر خصم</option>
              <option value="bestseller">Best Sellers · الأكثر مبيعاً</option>
              <option value="newest">{t('shop.sortNewest')}</option>
              <option value="price-asc">{t('shop.sortPriceAsc')}</option>
              <option value="price-desc">{t('shop.sortPriceDesc')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mobile sort / filter pills */}
      <div className="sm:hidden -mx-3 px-3 py-2 flex gap-2 overflow-x-auto no-scrollbar">
        {([
          ['featured', 'Top picks'],
          ['discount', 'Biggest discount'],
          ['bestseller', 'Best Seller'],
          ['price-asc', 'Price ↑'],
          ['newest', 'Newest']
        ] as [SortKey, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSortBy(key)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer ${
              sortBy === key
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
        <button
          onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
          className="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1 cursor-pointer"
        >
          <Filter className="w-3 h-3" />
          {t('shop.filters')}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 sm:gap-8 pt-2 sm:pt-6">
        {/* Sidebar Filters */}
        <div className={`md:block space-y-6 ${mobileFilterOpen ? 'block' : 'hidden'}`}>
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
                {t('shop.filterCatalog')}
              </span>
              <button
                onClick={handleResetFilters}
                className="text-[11px] text-slate-400 hover:text-emerald-600 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                {t('shop.reset')}
              </button>
            </div>

            {/* Filter by Retailer */}
            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-white mb-2.5">
                {t('shop.retailer')}
              </h4>
              <div className="space-y-1.5">
                {[
                  { id: 'all', label: t('shop.allRetailers') },
                  { id: 'Amazon', label: t('shop.amazonSa') }
                  // Noon KSA and Jarir Bookstore are deactivated for now (no listings yet).
                ].map(store => (
                  <button
                    key={store.id}
                    onClick={() => {
                      setSelectedStore(store.id);
                      // Amazon.sa opens the Winter Essentials collection.
                      if (store.id === 'Amazon' && categories.some(c => c.slug === WINTER_SLUG && c.isPublished !== false)) {
                        setActiveCategory(WINTER_SLUG);
                        const winterPath = `/shop/${WINTER_SLUG}`;
                        if (window.location.pathname !== winterPath) {
                          window.history.pushState({}, '', winterPath);
                        }
                      }
                    }}
                    className={`w-full text-start text-xs py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer ${
                      selectedStore === store.id
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    {store.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Categories */}
            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-white mb-2.5">
                {t('shop.categories')}
              </h4>
              <div className="space-y-1.5">
                {/* "All Categories" and other categories are hidden for now: only Winter Essentials is promoted. */}
                {false && <button
                  onClick={() => setActiveCategory('')}
                  className={`w-full text-start text-xs py-1.5 px-2.5 rounded-lg transition-colors flex items-center justify-between cursor-pointer ${
                    activeCategory === ''
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span>{t('shop.allCategories')}</span>
                  <span className="font-mono text-[11px]">{publishedProducts.length}</span>
                </button>}
                {categories.filter(cat => cat.isPublished !== false && cat.slug === WINTER_SLUG).map(cat => {
                  const catCount = publishedProducts.filter(p => p.categorySlug === cat.slug).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.slug)}
                      className={`w-full text-start text-xs py-1.5 px-2.5 rounded-lg transition-colors flex items-center justify-between cursor-pointer ${
                        activeCategory === cat.slug
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span>{translateDefault(displayCategoryName(cat.name, cat.slug))}</span>
                      <span className="font-mono text-[11px]">{catCount}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price Filter in SAR (hidden for now) */}
            <div className="hidden">
              <div className="flex justify-between items-center mb-2">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                  {t('shop.maxPrice')}
                </h4>
                <span className="text-xs font-mono font-bold text-emerald-600">
                  {hasCustomPriceFilter ? `${maxPrice.toLocaleString()} ${t('shop.sarUnit')}` : t('shop.allPrices')}
                </span>
              </div>
              <input
                type="range"
                min="50"
                max={maxCatalogPrice}
                step="25"
                value={maxPrice}
                onChange={e => {
                  setHasCustomPriceFilter(true);
                  setMaxPrice(Number(e.target.value));
                }}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
                <span>50 {t('shop.sarUnit')}</span>
                <span>{maxCatalogPrice.toLocaleString()} {t('shop.sarUnit')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Product Catalog Grid */}
        <div className="md:col-span-3">
          {filteredProducts.length > 0 ? (
            <>
              {/* Phone: compact rows, about 3 products per screen */}
              <div className="sm:hidden space-y-2.5">
                {filteredProducts.map(product => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currency={currency}
                    usdRate={settings.usdToSarRate}
                    onSelect={onSelectProduct}
                    variant="list"
                  />
                ))}
              </div>
              <div className="hidden sm:grid grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map(product => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currency={currency}
                    usdRate={settings.usdToSarRate}
                    onSelect={onSelectProduct}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t('shop.emptyTitle')}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
                {publishedProducts.length === 0
                  ? t('shop.emptyNoPublished')
                  : t('shop.emptyTryAdjust')}
              </p>
              {publishedProducts.length > 0 && (
                <button
                  onClick={handleResetFilters}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  {t('shop.resetAllFilters')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
