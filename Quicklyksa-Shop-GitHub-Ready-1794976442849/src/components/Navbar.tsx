import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Search, Moon, Sun, Menu, X, ShieldCheck, XCircle, ExternalLink, Languages, ArrowLeft } from 'lucide-react';
import { Currency, StoreSettings, ActiveView, Product, NavMenuItem } from '../types';
import { DEFAULT_HEADER_NAV_ITEMS, DEFAULT_SITE_BRANDING } from '../data/seedContent';
import { formatPrice } from '../utils/format';
import { resolveMediaSrc, sanitizePublicUrl } from '../utils/urlAndMedia';
import { useLanguage } from '../context/LanguageContext';
import { displayCategoryName, isInternalTag, WINTER_DISPLAY_NAME, compareByHomeOrder } from '../utils/productOrder';

interface NavbarProps {
  settings: StoreSettings;
  activeView: ActiveView;
  activePath?: string;
  onNavigate: (view: ActiveView, extraId?: string) => void;
  onNavigateRoute?: (url: string) => void;
  currency: Currency;
  onToggleCurrency: () => void;
  isDark: boolean;
  onToggleDark: () => void;
  products: Product[];
  publishedGuidesCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  settings,
  activeView,
  activePath = '/',
  onNavigate,
  onNavigateRoute,
  currency,
  onToggleCurrency,
  isDark,
  onToggleDark,
  products
}) => {
  const { lang, setLang, toggleLang, t, translateDefault } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!mobileSearchOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => mobileSearchInputRef.current?.focus(), 30);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(timer);
    };
  }, [mobileSearchOpen]);
  const [logoFailed, setLogoFailed] = useState(false);

  const publishedProducts = products.filter(p => p.isPublished);

  // Every typed word must appear somewhere in the product's name, category, description or tags.
  const searchWords = searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matchingProducts = searchWords.length
    ? publishedProducts.filter(p => {
        const haystack = [
          p.name,
          p.category,
          displayCategoryName(p.category, p.categorySlug),
          p.shortDescription || '',
          p.description || '',
          ...(p.tags || []).filter(tag => !isInternalTag(tag))
        ]
          .join(' ')
          .toLowerCase();
        return searchWords.every(w => haystack.includes(w));
      })
      // Products whose title contains the words come before description-only matches.
      .sort((a, b) => {
        const score = (p: Product) => searchWords.filter(w => p.name.toLowerCase().includes(w)).length;
        return score(b) - score(a);
      })
    : [];
  const filteredProducts = matchingProducts.slice(0, 5);
  // Shown as soon as the search opens (and when nothing matches): the homepage's top products.
  const suggestedProducts = [...publishedProducts].sort(compareByHomeOrder).slice(0, 8);

  const POPULAR_SEARCHES: { q: string; label: string }[] = [
    { q: 'heater', label: '🔥 Heater دفاية' },
    { q: 'jacket', label: 'Jacket جاكيت' },
    { q: 'blanket', label: 'Blanket بطانية' },
    { q: 'thermal', label: 'Thermal حراري' },
    { q: 'gloves', label: 'Gloves قفازات' },
    { q: 'humidifier', label: 'Humidifier' }
  ];

  const renderMobileResult = (prod: Product) => {
                      const showPrice =
                        !(prod.affiliatePlatform === 'Amazon' && !prod.hasAuthorizedPrice) && prod.price > 0;
                      return (
                        <a
                          key={prod.id}
                          href={`/product/${encodeURIComponent(prod.slug || prod.id)}`}
                          onClick={e => {
                            e.preventDefault();
                            handleSelectProduct(prod);
                          }}
                          className="py-2.5 flex items-center gap-3 text-start"
                        >
                          <img
                            src={(prod.images[0] || '/images/wireless-headphones-neutral.svg').replace(
                              '/src/assets/images/',
                              '/images/'
                            )}
                            alt={prod.name}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 object-contain rounded-lg bg-white border border-slate-100 dark:border-slate-800 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                              {prod.name}
                            </p>
                            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                              {showPrice
                                ? formatPrice(prod.discountPrice || prod.price, currency, settings.usdToSarRate)
                                : 'Amazon.sa'}
                            </p>
                          </div>
                        </a>
                      );
  };

  const closeMobileSearch = () => {
    setMobileSearchOpen(false);
    setSearchQuery('');
  };

  const handleSelectProduct = (product: Product) => {
    setShowSearchResults(false);
    setMobileSearchOpen(false);
    setSearchQuery('');
    setMobileMenuOpen(false);
    onNavigate('product-detail', product.slug || product.id);
  };

  // Single unified header menu config used by BOTH desktop & mobile menus
  const rawNavItems: NavMenuItem[] = [
    ...(settings.headerNavItems && settings.headerNavItems.length > 0
      ? settings.headerNavItems
      : DEFAULT_HEADER_NAV_ITEMS)
  ];

  // Promoted campaign category: always placed right after Home unless an admin item already links to it.
  const WINTER_URL = '/shop/winter-essentials';
  if (!rawNavItems.some(item => item.url.trim().toLowerCase() === WINTER_URL)) {
    rawNavItems.push({
      id: 'nav-winter',
      label: WINTER_DISPLAY_NAME,
      targetType: 'route',
      url: WINTER_URL,
      isVisible: true,
      openInNewTab: false,
      order: 0.5
    });
  }

  // Shorter label for the winter campaign in the menu so the header doesn't overflow.
  const navLabel = (label: string) =>
    displayCategoryName(label) === WINTER_DISPLAY_NAME ? 'Winter Discounts' : label;

  const visibleNavItems = [...rawNavItems]
    .filter(item => item.isVisible && item.label.trim() && item.url.trim())
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const headerCta = settings.headerCta;
  const showHeaderCta = Boolean(
    headerCta?.isVisible && headerCta.label?.trim() && sanitizePublicUrl(headerCta.url)
  );

  const handleMenuItemClick = (
    e: React.MouseEvent,
    url: string,
    targetType: NavMenuItem['targetType'],
    openInNewTab?: boolean,
    closeMobile = false
  ) => {
    if (closeMobile) {
      setMobileMenuOpen(false);
    }
    if (targetType === 'external' || targetType === 'mailto' || openInNewTab) {
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (url.startsWith('/')) {
      e.preventDefault();
      if (onNavigateRoute) {
        onNavigateRoute(url);
      } else {
        window.history.pushState({}, '', url);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    }
  };

  const isNavItemActive = (url: string) => {
    if (url === '/' && activeView === 'home') return true;
    if (url === '/shop' && activeView === 'shop') return true;
    if (url === '/buying-guides' && (activeView === 'buying-guides' || activeView === 'guide-detail')) {
      return true;
    }
    if (url !== '/' && activePath.toLowerCase() === url.toLowerCase()) return true;
    return false;
  };

  const visibleAnnouncements = (settings.promoTexts || []).filter(
    t => t.location === 'announcement' && t.isVisible && t.text.trim()
  );

  const announcementDisplay =
    visibleAnnouncements.length > 0
      ? visibleAnnouncements[0].text
      : settings.announcementEnabled && settings.announcementText
      ? settings.announcementText
      : '';

  const hidden = settings.hiddenFields || {};
  const logoSrc = !hidden.logoUrl && settings.logoUrl ? resolveMediaSrc(settings.logoUrl) : '';
  const showSubtitle = !hidden.brandBadgeText;
  const brandBadge =
    settings.brandBadgeText !== undefined
      ? settings.brandBadgeText
      : DEFAULT_SITE_BRANDING.brandBadgeText;

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      {/* Optional Announcement Strip */}
      {announcementDisplay && (
        <div className="bg-slate-900 dark:bg-black text-slate-200 text-xs py-1.5 px-4 text-center tracking-wide font-medium">
          {announcementDisplay}
        </div>
      )}

      {/* Main Top Bar (3-Zone Contract) */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 md:gap-6">
        {/* Zone 1: Brand Wordmark & Logo */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <a
            href="/"
            onClick={e => handleMenuItemClick(e, '/', 'route', false)}
            className="flex items-center gap-2 group text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md min-w-0"
          >
            {logoSrc && !logoFailed ? (
              <img
                src={logoSrc}
                alt={settings.logoAlt || settings.storeName || 'Site Logo'}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-contain bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-base sm:text-lg shadow-sm group-hover:bg-emerald-700 transition-colors shrink-0">
                {(settings.storeName || 'Q').trim().charAt(0).toUpperCase() || 'Q'}
              </div>
            )}
            <div className="flex flex-col min-w-0">
              {!hidden.storeName && (
                <span className="text-sm sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate">
                  {settings.storeName || DEFAULT_SITE_BRANDING.storeName}
                </span>
              )}
              {showSubtitle && brandBadge && (
                <span className="text-[9px] sm:text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold -mt-0.5 whitespace-nowrap truncate">
                  {translateDefault(brandBadge)}
                </span>
              )}
            </div>
          </a>
        </div>

        {/* Zone 2: Desktop Navigation Links (Unified Config) */}
        <nav
          aria-label={t('nav.primaryLabel')}
          className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {visibleNavItems.map(item => {
            const safeUrl = sanitizePublicUrl(item.url);
            if (!safeUrl) return null;
            const isExternal = item.targetType === 'external' || item.openInNewTab;
            const active = isNavItemActive(safeUrl);
            const isGuidesHighlight = safeUrl === '/buying-guides';
            const isPromo = safeUrl.toLowerCase() === WINTER_URL;
            return (
              <a
                key={item.id}
                href={safeUrl}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                onClick={e =>
                  handleMenuItemClick(e, safeUrl, item.targetType, item.openInNewTab, false)
                }
                className={`transition-colors whitespace-nowrap hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 ${
                  active
                    ? isGuidesHighlight
                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                      : 'text-slate-950 dark:text-white font-semibold'
                    : isPromo
                    ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                    : ''
                }`}
              >
                <span>{translateDefault(navLabel(item.label))}</span>
                {item.targetType === 'external' && <ExternalLink className="w-3 h-3 opacity-60" />}
              </a>
            );
          })}
        </nav>

        {/* Search Input Box */}
        {/* Outer box keeps its place in the header; the inner box widens over the menu while searching. */}
        <div className="relative hidden md:block flex-1 max-w-xs xl:max-w-sm h-[34px]">
          <div
            className={`absolute end-0 top-0 transition-all duration-200 ${
              searchFocused || (showSearchResults && searchQuery.trim().length > 0)
                ? 'w-[min(26rem,calc(100vw-2rem))] z-50'
                : 'w-full'
            }`}
          >
          <div className="relative">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setShowSearchResults(true);
              }}
              onFocus={() => {
                setShowSearchResults(true);
                setSearchFocused(true);
              }}
              onBlur={() => setSearchFocused(false)}
              placeholder={t('nav.searchPlaceholder')}
              aria-label={t('nav.searchPlaceholder')}
              className="w-full bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:text-sm ps-9 pe-8 py-2 focus:py-2.5 rounded-lg border border-transparent focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 dark:focus:border-slate-700 focus:bg-white dark:focus:bg-slate-950 outline-none transition-all placeholder:text-slate-600 dark:placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label={t('nav.close')}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <XCircle className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Instant Search Dropdown */}
          {showSearchResults && searchQuery.trim().length > 0 && (
            <div className="absolute start-0 end-0 top-full mt-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden z-50">
              <div className="p-2 border-b border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-400 uppercase tracking-wider flex justify-between">
                <span>{t('nav.matchingProducts')}</span>
                <button
                  onClick={() => setShowSearchResults(false)}
                  className="hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {t('nav.close')}
                </button>
              </div>
              {filteredProducts.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredProducts.map(prod => {
                    const showPrice =
                      !(prod.affiliatePlatform === 'Amazon' && !prod.hasAuthorizedPrice) &&
                      prod.price > 0;
                    return (
                      <a
                        key={prod.id}
                        href={`/product/${encodeURIComponent(prod.slug || prod.id)}`}
                        onClick={e => {
                          e.preventDefault();
                          handleSelectProduct(prod);
                        }}
                        className="w-full p-2.5 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-start"
                      >
                        <img
                          src={(prod.images[0] || '/images/wireless-headphones-neutral.svg').replace(
                            '/src/assets/images/',
                            '/images/'
                          )}
                          alt={prod.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 object-cover rounded bg-slate-100 dark:bg-slate-800 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                            {prod.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {translateDefault(prod.affiliatePlatform)} · {translateDefault(displayCategoryName(prod.category, prod.categorySlug))}
                          </p>
                        </div>
                        <span className="text-xs font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                          {showPrice
                            ? formatPrice(prod.discountPrice || prod.price, currency, settings.usdToSarRate)
                            : 'Amazon.sa'}
                        </span>
                      </a>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 text-center text-xs text-slate-500">
                  {t('nav.noSearchResults', { query: searchQuery })}
                </div>
              )}
            </div>
          )}
          </div>
        </div>

        {/* Zone 3: Header CTA, Language Selector, Currency, Theme & Mobile Menu Actions */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          {showHeaderCta && headerCta && (
            <a
              href={sanitizePublicUrl(headerCta.url)}
              target={
                headerCta.targetType === 'external' || headerCta.openInNewTab ? '_blank' : undefined
              }
              rel={
                headerCta.targetType === 'external' || headerCta.openInNewTab
                  ? 'noopener noreferrer'
                  : undefined
              }
              onClick={e =>
                handleMenuItemClick(
                  e,
                  sanitizePublicUrl(headerCta.url),
                  headerCta.targetType,
                  headerCta.openInNewTab,
                  false
                )
              }
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
            >
              <span>{translateDefault(headerCta.label)}</span>
              {headerCta.targetType === 'external' && <ExternalLink className="w-3 h-3" />}
            </a>
          )}

          {/* Dedicated English / العربية Language Selector (Separate from Currency & Theme) */}
          <button
            type="button"
            data-testid="language-toggle"
            onClick={toggleLang}
            aria-label={t('nav.switchLanguageAria')}
            title={t('nav.switchLanguageAria')}
            className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-emerald-500 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Languages className="hidden sm:block w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{lang === 'en' ? 'العربية' : 'English'}</span>
          </button>

          {/* SAR / USD switch removed: Saudi shoppers only need SAR */}
          <button
            hidden
            onClick={onToggleCurrency}
            title={t('nav.switchCurrencyTitle')}
            className="px-1.5 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-mono font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-slate-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            {currency === 'SAR' ? 'SAR ر.س' : '$ USD'}
          </button>

          <button
            onClick={onToggleDark}
            title={isDark ? t('nav.switchToLight') : t('nav.switchToDark')}
            aria-label={isDark ? t('nav.switchToLight') : t('nav.switchToDark')}
            className="p-1.5 sm:p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {!settings.hideAdminFromNavbar && (
            <button
              onClick={() => onNavigate(activeView === 'admin' ? 'home' : 'admin')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeView === 'admin'
                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold'
                  : 'bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{activeView === 'admin' ? t('nav.storefront') : t('nav.adminPortal')}</span>
            </button>
          )}

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            className="lg:hidden p-1.5 sm:p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile search bar: tap opens a large full-screen search */}
      {activeView !== 'admin' && (
        <div className="md:hidden px-3 pb-2.5">
          <button
            type="button"
            onClick={() => setMobileSearchOpen(true)}
            className="w-full h-10 flex items-center gap-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[13px] text-start cursor-pointer"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="truncate">
              Search products… <span lang="ar">ابحث عن منتج</span>
            </span>
          </button>
        </div>
      )}

      {/* Rendered into <body> so the sticky blurred header doesn't clip the full-screen layer */}
      {mobileSearchOpen && createPortal(
        <div className="md:hidden fixed inset-0 z-[60] bg-white dark:bg-slate-950 flex flex-col">
          <div className="flex items-center gap-2 p-3 border-b border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={closeMobileSearch}
              aria-label={t('nav.close')}
              className="p-2 -ms-1 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
            </button>
            <div className="relative flex-1">
              <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-500" />
              <input
                ref={mobileSearchInputRef}
                type="text"
                enterKeyHint="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search… ابحث"
                aria-label={t('nav.searchPlaceholder')}
                className="w-full h-[52px] ps-11 pe-10 rounded-2xl bg-slate-50 dark:bg-slate-900 border-2 border-emerald-500 ring-4 ring-emerald-500/15 text-base text-slate-900 dark:text-white outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    mobileSearchInputRef.current?.focus();
                  }}
                  aria-label={t('nav.close')}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-8">
            {!searchQuery.trim() ? (
              <>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-4 mb-2.5">
                  Popular · <span lang="ar">الأكثر بحثاً</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_SEARCHES.map(item => (
                    <button
                      key={item.q}
                      type="button"
                      onClick={() => setSearchQuery(item.q)}
                      className="px-3 py-2 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-[13px] text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                {suggestedProducts.length > 0 && (
                  <>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-5 mb-1">
                      Popular products · <span lang="ar">منتجات رائجة</span>
                    </p>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {suggestedProducts.map(renderMobileResult)}
                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-4 mb-1">
                  {matchingProducts.length} results · <span lang="ar">نتيجة</span>
                </p>
                {matchingProducts.length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {matchingProducts.slice(0, 30).map(renderMobileResult)}
                  </div>
                ) : (
                  <>
                    <div className="py-6 text-center text-sm text-slate-500">
                      {t('nav.noSearchResults', { query: searchQuery })}
                    </div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      You may like · <span lang="ar">قد يعجبك</span>
                    </p>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {suggestedProducts.map(renderMobileResult)}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Mobile Drawer (Uses exact same Unified Config as Desktop) */}
      {mobileMenuOpen && (
        <nav
          aria-label={t('nav.mobileLabel')}
          className="lg:hidden bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-4 py-4 space-y-3"
        >
          <div className="relative mb-3">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              aria-label={t('nav.searchPlaceholder')}
              className="w-full bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs ps-9 pe-3 py-2 rounded-lg outline-none"
            />
          </div>

          {searchQuery.trim().length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filteredProducts.length > 0 ? (
                filteredProducts.map(prod => (
                  <a
                    key={prod.id}
                    href={`/product/${encodeURIComponent(prod.slug || prod.id)}`}
                    onClick={e => {
                      e.preventDefault();
                      handleSelectProduct(prod);
                    }}
                    className="p-2.5 flex items-center gap-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-900"
                  >
                    <span className="font-medium text-slate-900 dark:text-white truncate flex-1">
                      {prod.name}
                    </span>
                    <span className="text-[11px] text-emerald-600 shrink-0">Amazon.sa</span>
                  </a>
                ))
              ) : (
                <div className="p-3 text-xs text-slate-500">
                  {t('nav.noSearchResults', { query: searchQuery })}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col space-y-2 text-sm font-medium">
            {visibleNavItems.map(item => {
              const safeUrl = sanitizePublicUrl(item.url);
              if (!safeUrl) return null;
              const isExternal = item.targetType === 'external' || item.openInNewTab;
              return (
                <a
                  key={item.id}
                  href={safeUrl}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  onClick={e =>
                    handleMenuItemClick(e, safeUrl, item.targetType, item.openInNewTab, true)
                  }
                  className={`text-start py-1.5 inline-flex items-center justify-between ${
                    isNavItemActive(safeUrl)
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:text-emerald-600'
                  }`}
                >
                  <span>{translateDefault(navLabel(item.label))}</span>
                  {item.targetType === 'external' && <ExternalLink className="w-3.5 h-3.5 opacity-60" />}
                </a>
              );
            })}

            {/* Mobile Language Selector inside Drawer */}
            <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('nav.languageLabel')}</span>
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    setLang('en');
                    setMobileMenuOpen(false);
                  }}
                  className={`px-3 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                    lang === 'en'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLang('ar');
                    setMobileMenuOpen(false);
                  }}
                  className={`px-3 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                    lang === 'ar'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  العربية
                </button>
              </div>
            </div>

            {showHeaderCta && headerCta && (
              <a
                href={sanitizePublicUrl(headerCta.url)}
                target={
                  headerCta.targetType === 'external' || headerCta.openInNewTab
                    ? '_blank'
                    : undefined
                }
                rel={
                  headerCta.targetType === 'external' || headerCta.openInNewTab
                    ? 'noopener noreferrer'
                    : undefined
                }
                onClick={e =>
                  handleMenuItemClick(
                    e,
                    sanitizePublicUrl(headerCta.url),
                    headerCta.targetType,
                    headerCta.openInNewTab,
                    true
                  )
                }
                className="mt-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-center text-xs font-bold"
              >
                {translateDefault(headerCta.label)}
              </a>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};
