/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Product,
  Category,
  AdSlot,
  StoreSettings,
  Currency,
  ActiveView,
  HomepageSection,
  RetailerLink,
  BuyingGuide,
  CustomPage,
  MediaAsset
} from './types';
import { storeService } from './services/storeService';
import { authService } from './services/authService';
import { sanitizePublicUrl } from './utils/urlAndMedia';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { StorefrontView } from './views/StorefrontView';
import { ShopView } from './views/ShopView';
import { ProductDetailView } from './views/ProductDetailView';
import { BuyingGuidesView } from './views/BuyingGuidesView';
import { StaticPages } from './views/StaticPages';
import { AdminDashboardView } from './views/AdminDashboardView';
import { AdminLoginModal } from './components/AdminLoginModal';
import { ChatbotWidget } from './components/ChatbotWidget';
import { applyPreviewDemo } from './utils/previewDemo';

interface ParsedRoute {
  view: ActiveView;
  productId?: string;
  guideId?: string;
  categorySlug?: string;
  customPageSlug?: string;
  wantsAdmin?: boolean;
}

function parseLocationRoute(customPages: CustomPage[] = []): ParsedRoute {
  if (typeof window === 'undefined') {
    return { view: 'home' };
  }

  const rawPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const lowerPath = rawPath.toLowerCase();
  const searchParams = new URLSearchParams(window.location.search);

  if (
    searchParams.get('admin') === 'true' ||
    window.location.hash === '#admin' ||
    lowerPath === '/admin'
  ) {
    return { view: 'admin', wantsAdmin: true };
  }

  if (lowerPath === '/' || lowerPath === '') {
    return { view: 'home' };
  }

  if (lowerPath === '/shop') {
    const cat = searchParams.get('category') || '';
    return { view: 'shop', categorySlug: cat };
  }

  if (lowerPath.startsWith('/shop/')) {
    const categorySlug = decodeURIComponent(rawPath.slice('/shop/'.length));
    return { view: 'shop', categorySlug };
  }

  if (lowerPath.startsWith('/product/')) {
    const productId = decodeURIComponent(rawPath.slice('/product/'.length));
    return { view: 'product-detail', productId };
  }

  if (lowerPath === '/buying-guides') {
    return { view: 'buying-guides' };
  }

  if (lowerPath.startsWith('/buying-guides/')) {
    const guideId = decodeURIComponent(rawPath.slice('/buying-guides/'.length));
    return { view: 'guide-detail', guideId };
  }

  if (lowerPath.startsWith('/pages/')) {
    const customPageSlug = decodeURIComponent(rawPath.slice('/pages/'.length));
    return { view: 'custom-page', customPageSlug };
  }

  if (lowerPath === '/about') return { view: 'about' };
  if (lowerPath === '/contact') return { view: 'contact' };
  if (lowerPath === '/faq') return { view: 'faq' };
  if (lowerPath === '/privacy') return { view: 'privacy' };
  if (lowerPath === '/terms') return { view: 'terms' };
  if (lowerPath === '/affiliate-disclosure') return { view: 'affiliate-disclosure' };

  // Check if path matches a custom page slug directly
  const bareSlug = lowerPath.slice(1);
  if (bareSlug && customPages.some(cp => cp.slug.toLowerCase() === bareSlug)) {
    return { view: 'custom-page', customPageSlug: bareSlug };
  }

  return { view: 'home' };
}

function buildRoutePath(
  view: ActiveView,
  extraId?: string,
  products: Product[] = [],
  guides: BuyingGuide[] = []
): string {
  switch (view) {
    case 'home':
      return '/';
    case 'shop':
      return extraId ? `/shop/${encodeURIComponent(extraId)}` : '/shop';
    case 'product-detail': {
      if (!extraId) return '/shop';
      const matched = products.find(p => p.id === extraId || p.slug === extraId);
      return `/product/${encodeURIComponent(matched?.slug || extraId)}`;
    }
    case 'buying-guides':
      return '/buying-guides';
    case 'guide-detail': {
      if (!extraId) return '/buying-guides';
      const matched = guides.find(g => g.id === extraId || g.slug === extraId);
      return `/buying-guides/${encodeURIComponent(matched?.slug || extraId)}`;
    }
    case 'custom-page':
      return extraId ? `/pages/${encodeURIComponent(extraId)}` : '/';
    case 'admin':
      return '/admin';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'faq':
      return '/faq';
    case 'privacy':
      return '/privacy';
    case 'terms':
      return '/terms';
    case 'affiliate-disclosure':
      return '/affiliate-disclosure';
    default:
      return '/';
  }
}

export default function App() {
  // Store Data States
  const [products, setProducts] = useState<Product[]>(storeService.getProducts());
  // Public pages get the products through this (adds sample badges only in a local preview build).
  const publicProducts = React.useMemo(() => applyPreviewDemo(products), [products]);
  const [categories, setCategories] = useState<Category[]>(storeService.getCategories());
  const [homepageSections, setHomepageSections] = useState<HomepageSection[]>(
    storeService.getHomepageSections()
  );
  const [ads, setAds] = useState<AdSlot[]>(storeService.getAds());
  const [retailerLinks, setRetailerLinks] = useState<RetailerLink[]>(
    storeService.getRetailerLinks()
  );
  const [buyingGuides, setBuyingGuides] = useState<BuyingGuide[]>(
    storeService.getBuyingGuides()
  );
  const [customPages, setCustomPages] = useState<CustomPage[]>(storeService.getCustomPages());
  const [mediaLibrary, setMediaLibrary] = useState<MediaAsset[]>(
    storeService.getMediaLibrary()
  );
  const [settings, setSettings] = useState<StoreSettings>(storeService.getSettings());
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(
    authService.isAuthenticated()
  );

  // Initial parsed URL route
  const initialRoute = parseLocationRoute(storeService.getCustomPages());

  // Navigation & View States
  const [activeView, setActiveView] = useState<ActiveView>(
    initialRoute.view === 'admin' && !authService.isAuthenticated() ? 'home' : initialRoute.view
  );
  const [selectedProductId, setSelectedProductId] = useState<string>(initialRoute.productId || '');
  const [selectedGuideId, setSelectedGuideId] = useState<string>(initialRoute.guideId || '');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>(
    initialRoute.categorySlug || ''
  );
  const [selectedCustomPageSlug, setSelectedCustomPageSlug] = useState<string>(
    initialRoute.customPageSlug || ''
  );
  const [showAdminLoginModal, setShowAdminLoginModal] = useState<boolean>(false);

  // Preference States (Saudi Riyal Default)
  const [currency, setCurrency] = useState<Currency>('SAR');
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('quicklyksa_theme');
      if (stored) return stored === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Dark mode effect
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('quicklyksa_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('quicklyksa_theme', 'light');
    }
  }, [isDark]);

  // Verify admin session on startup & honor initial ?admin=true / /admin
  useEffect(() => {
    const unsubAuth = authService.subscribe(() => {
      setIsAdminAuthenticated(authService.isAuthenticated());
    });
    authService.verifyServerSession().then(valid => {
      setIsAdminAuthenticated(valid);
      if (valid) {
        storeService.refreshFromSharedStorage();
        if (initialRoute.wantsAdmin) {
          setActiveView('admin');
        }
      } else if (initialRoute.wantsAdmin) {
        setShowAdminLoginModal(true);
      }
    });
    return () => unsubAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe to storeService updates
  useEffect(() => {
    const unsubscribe = storeService.subscribe(() => {
      setProducts(storeService.getProducts());
      setCategories(storeService.getCategories());
      setHomepageSections(storeService.getHomepageSections());
      setAds(storeService.getAds());
      setRetailerLinks(storeService.getRetailerLinks());
      setBuyingGuides(storeService.getBuyingGuides());
      setCustomPages(storeService.getCustomPages());
      setMediaLibrary(storeService.getMediaLibrary());
      setSettings(storeService.getSettings());
    });
    return () => unsubscribe();
  }, []);

  // Apply dynamic favicon & meta description from settings
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const safeFavicon = sanitizePublicUrl(settings.faviconUrl, true);
    if (safeFavicon) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = safeFavicon;
    }

    if (settings.siteDescription?.trim()) {
      const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (metaDesc) {
        metaDesc.content = settings.siteDescription.trim();
      }
    }
  }, [settings.faviconUrl, settings.siteDescription]);

  // Sync browser history back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseLocationRoute(customPages);
      if (parsed.wantsAdmin) {
        if (authService.isAuthenticated()) {
          setIsAdminAuthenticated(true);
          setActiveView('admin');
        } else {
          setShowAdminLoginModal(true);
        }
        return;
      }
      setSelectedProductId(parsed.productId || '');
      setSelectedGuideId(parsed.guideId || '');
      setSelectedCategoryFilter(parsed.categorySlug || '');
      setSelectedCustomPageSlug(parsed.customPageSlug || '');
      setActiveView(parsed.view);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [customPages]);

  // Keyboard shortcut: Ctrl + Shift + A (or Cmd + Shift + A) to open Admin Console
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        if (authService.isAuthenticated()) {
          const nextView = activeView === 'admin' ? 'home' : 'admin';
          setActiveView(nextView);
          const nextPath = buildRoutePath(nextView);
          if (window.location.pathname !== nextPath) {
            window.history.pushState({}, '', nextPath);
          }
        } else {
          setShowAdminLoginModal(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView]);

  // Navigation Handler with Clean URLs & Authentication Gate
  const handleNavigate = useCallback(
    (view: ActiveView, extraId?: string) => {
      if (view === 'product-detail' && extraId) {
        setSelectedProductId(extraId);
      }

      if (view === 'guide-detail' && extraId) {
        setSelectedGuideId(extraId);
      }

      if (view === 'buying-guides') {
        setSelectedGuideId('');
      }

      if (view === 'shop') {
        setSelectedCategoryFilter(extraId || '');
      }

      if (view === 'custom-page' && extraId) {
        setSelectedCustomPageSlug(extraId);
      }

      if (view === 'admin') {
        if (authService.isAuthenticated()) {
          setIsAdminAuthenticated(true);
          setActiveView('admin');
          if (window.location.pathname !== '/admin') {
            window.history.pushState({}, '', '/admin');
          }
        } else {
          setShowAdminLoginModal(true);
          return;
        }
      } else {
        setActiveView(view);
        const targetPath = buildRoutePath(view, extraId, products, buyingGuides);
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', targetPath);
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [products, buyingGuides]
  );

  // Navigate from raw URL string (Header/Footer/CTA links)
  const handleNavigateRoute = useCallback(
    (rawUrl: string) => {
      const safe = sanitizePublicUrl(rawUrl);
      if (!safe) return;

      if (safe.startsWith('mailto:')) {
        window.location.href = safe;
        return;
      }

      if (!safe.startsWith('/')) {
        window.open(safe, '_blank', 'noopener,noreferrer');
        return;
      }

      const cleanPath = safe.replace(/\/+$/, '') || '/';
      const lower = cleanPath.toLowerCase();

      if (lower === '/') return handleNavigate('home');
      if (lower === '/shop') return handleNavigate('shop');
      if (lower.startsWith('/shop/')) {
        return handleNavigate('shop', decodeURIComponent(cleanPath.slice('/shop/'.length)));
      }
      if (lower.startsWith('/product/')) {
        return handleNavigate('product-detail', decodeURIComponent(cleanPath.slice('/product/'.length)));
      }
      if (lower === '/buying-guides') return handleNavigate('buying-guides');
      if (lower.startsWith('/buying-guides/')) {
        return handleNavigate(
          'guide-detail',
          decodeURIComponent(cleanPath.slice('/buying-guides/'.length))
        );
      }
      if (lower.startsWith('/pages/')) {
        return handleNavigate('custom-page', decodeURIComponent(cleanPath.slice('/pages/'.length)));
      }
      if (lower === '/about') return handleNavigate('about');
      if (lower === '/contact') return handleNavigate('contact');
      if (lower === '/faq') return handleNavigate('faq');
      if (lower === '/privacy') return handleNavigate('privacy');
      if (lower === '/terms') return handleNavigate('terms');
      if (lower === '/affiliate-disclosure') return handleNavigate('affiliate-disclosure');
      if (lower === '/admin') return handleNavigate('admin');

      // Fall back to matching custom page by bare slug
      const bare = lower.slice(1);
      if (bare && customPages.some(cp => cp.slug.toLowerCase() === bare)) {
        return handleNavigate('custom-page', bare);
      }

      handleNavigate('home');
    },
    [handleNavigate, customPages]
  );

  const currentCustomPage = customPages.find(
    cp => cp.slug.toLowerCase() === selectedCustomPageSlug.toLowerCase() || cp.id === selectedCustomPageSlug
  );

  // Update document title dynamically per route
  useEffect(() => {
    const storeName = settings.storeName || 'Quicklyksa Shop';
    if (activeView === 'buying-guides') {
      document.title = `Buying Guides | ${storeName}`;
      return;
    }
    if (activeView === 'guide-detail') {
      const g = buyingGuides.find(
        item => item.id === selectedGuideId || item.slug === selectedGuideId
      );
      document.title = g ? `${g.title} | ${storeName}` : `Buying Guides | ${storeName}`;
      return;
    }
    if (activeView === 'product-detail') {
      const p = products.find(
        item => item.id === selectedProductId || item.slug === selectedProductId
      );
      document.title = p ? `${p.name} | ${storeName}` : `${storeName}`;
      return;
    }
    if (activeView === 'custom-page') {
      document.title = currentCustomPage ? `${currentCustomPage.title} | ${storeName}` : storeName;
      return;
    }
    if (activeView === 'shop') {
      document.title = `Catalog | ${storeName}`;
      return;
    }
    if (activeView === 'contact') {
      document.title = `Contact | ${storeName}`;
      return;
    }
    document.title = `${storeName} - Saudi Arabia Shopping Directory & Buying Guides`;
  }, [
    activeView,
    selectedGuideId,
    selectedProductId,
    currentCustomPage,
    buyingGuides,
    products,
    settings.storeName
  ]);

  const handleAdminLoginSuccess = async () => {
    setIsAdminAuthenticated(true);
    setShowAdminLoginModal(false);
    await storeService.refreshFromSharedStorage();
    setActiveView('admin');
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminLogout = async () => {
    await authService.logout();
    setIsAdminAuthenticated(false);
    setActiveView('home');
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const publishedGuidesCount = buyingGuides.filter(g => g.isPublished).length;
  const currentProduct =
    products.find(p => p.id === selectedProductId || p.slug === selectedProductId) ||
    products.find(p => p.isPublished);

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors selection:bg-emerald-500 selection:text-white">
      {/* Top Navigation Bar */}
      <Navbar
        settings={settings}
        activeView={activeView}
        activePath={currentPath}
        onNavigate={handleNavigate}
        onNavigateRoute={handleNavigateRoute}
        currency={currency}
        onToggleCurrency={() => setCurrency(c => (c === 'SAR' ? 'USD' : 'SAR'))}
        isDark={isDark}
        onToggleDark={() => setIsDark(d => !d)}
        products={publicProducts}
        publishedGuidesCount={publishedGuidesCount}
      />

      {/* Main View Router */}
      <main className="flex-1">
        {activeView === 'home' && (
          <StorefrontView
            products={publicProducts}
            categories={categories}
            homepageSections={homepageSections}
            buyingGuides={buyingGuides}
            ads={ads}
            currency={currency}
            settings={settings}
            isAdmin={isAdminAuthenticated}
            onSelectProduct={id => handleNavigate('product-detail', id)}
            onSelectGuide={id => handleNavigate('guide-detail', id)}
            onNavigate={handleNavigate}
            onNavigateRoute={handleNavigateRoute}
            onFilterCategory={slug => {
              setSelectedCategoryFilter(slug);
              handleNavigate('shop', slug);
            }}
            onOpenAdminAds={isAdminAuthenticated ? () => handleNavigate('admin') : undefined}
          />
        )}

        {activeView === 'shop' && (
          <ShopView
            products={publicProducts}
            categories={categories}
            currency={currency}
            settings={settings}
            selectedCategorySlug={selectedCategoryFilter}
            onSelectProduct={id => handleNavigate('product-detail', id)}
          />
        )}

        {activeView === 'product-detail' && currentProduct && (
          <ProductDetailView
            product={currentProduct}
            allProducts={publicProducts}
            currency={currency}
            settings={settings}
            reviews={storeService.getReviewsForProduct(currentProduct.id)}
            onBack={() => handleNavigate('shop')}
            onSelectProduct={id => handleNavigate('product-detail', id)}
          />
        )}

        {(activeView === 'buying-guides' || activeView === 'guide-detail') && (
          <BuyingGuidesView
            guides={buyingGuides}
            products={publicProducts}
            selectedGuideId={activeView === 'guide-detail' ? selectedGuideId : undefined}
            onSelectGuide={id => handleNavigate('guide-detail', id)}
            onSelectProduct={id => handleNavigate('product-detail', id)}
            onBackToList={() => handleNavigate('buying-guides')}
          />
        )}

        {activeView === 'admin' && (
          isAdminAuthenticated && authService.isAuthenticated() ? (
            <div dir="ltr" lang="en">
              <AdminDashboardView
                products={products}
                categories={categories}
                homepageSections={homepageSections}
                ads={ads}
                retailerLinks={retailerLinks}
                buyingGuides={buyingGuides}
                customPages={customPages}
                mediaLibrary={mediaLibrary}
                settings={settings}
                currency={currency}
                onExitAdmin={() => handleNavigate('home')}
                onLogout={handleAdminLogout}
              />
            </div>
          ) : (
            <StorefrontView
              products={publicProducts}
              categories={categories}
              homepageSections={homepageSections}
              buyingGuides={buyingGuides}
              ads={ads}
              currency={currency}
              settings={settings}
              isAdmin={false}
              onSelectProduct={id => handleNavigate('product-detail', id)}
              onSelectGuide={id => handleNavigate('guide-detail', id)}
              onNavigate={handleNavigate}
              onNavigateRoute={handleNavigateRoute}
              onFilterCategory={slug => {
                setSelectedCategoryFilter(slug);
                handleNavigate('shop', slug);
              }}
            />
          )
        )}

        {[
          'about',
          'contact',
          'faq',
          'privacy',
          'terms',
          'affiliate-disclosure',
          'custom-page'
        ].includes(activeView) && (
          <StaticPages
            view={activeView}
            settings={settings}
            customPage={currentCustomPage}
            onNavigate={handleNavigate}
            onNavigateRoute={handleNavigateRoute}
          />
        )}
      </main>

      {/* Footer */}
      <Footer
        settings={settings}
        categories={categories}
        retailerLinks={retailerLinks}
        publishedGuidesCount={publishedGuidesCount}
        onNavigate={handleNavigate}
        onNavigateRoute={handleNavigateRoute}
        onFilterCategory={slug => setSelectedCategoryFilter(slug)}
      />

      {/* Floating AI Shopping Assistant Widget (Customer-facing pages only) */}
      <ChatbotWidget
        isAdminView={activeView === 'admin'}
        onNavigateRoute={handleNavigateRoute}
      />

      {/* Admin Authentication Modal */}
      <AdminLoginModal
        isOpen={showAdminLoginModal}
        onClose={() => setShowAdminLoginModal(false)}
        onSuccess={handleAdminLoginSuccess}
        settings={settings}
      />
    </div>
  );
}
