import React from 'react';
import {
  Product,
  Category,
  AdSlot,
  Currency,
  StoreSettings,
  ActiveView,
  HomepageSection,
  BuyingGuide
} from '../types';
import { ProductCard } from '../components/ProductCard';
import { AdContainer } from '../components/AdContainer';
import { MediaRenderer } from '../components/MediaRenderer';
import { sanitizePublicUrl, normalizeMediaAttachment, resolveMediaSrc } from '../utils/urlAndMedia';
import { useLanguage } from '../context/LanguageContext';
import {
  ArrowRight,
  Sparkles,
  Zap,
  Headphones,
  Watch,
  Keyboard,
  BookOpen,
  ExternalLink,
  Gamepad2,
  Flame,
  Dumbbell,
  Wind,
  CupSoda,
  Utensils,
  Shirt,
  Footprints
} from 'lucide-react';

interface StorefrontViewProps {
  products: Product[];
  categories: Category[];
  homepageSections: HomepageSection[];
  buyingGuides: BuyingGuide[];
  ads: AdSlot[];
  currency: Currency;
  settings: StoreSettings;
  isAdmin?: boolean;
  onSelectProduct: (productId: string) => void;
  onSelectGuide: (guideId: string) => void;
  onNavigate: (view: ActiveView, extraId?: string) => void;
  onNavigateRoute?: (url: string) => void;
  onFilterCategory: (slug: string) => void;
  onOpenAdminAds?: () => void;
}

function getGuideEditorialArt(guide: BuyingGuide, index: number) {
  const num = String(index + 1).padStart(2, '0');
  const titleLower = `${guide.title} ${guide.category || ''}`.toLowerCase();
  if (titleLower.includes('headphone') || titleLower.includes('audio')) {
    return { num, Icon: Headphones, accent: 'from-slate-900 to-emerald-950 text-emerald-300' };
  }
  if (titleLower.includes('gaming') || titleLower.includes('controller')) {
    return { num, Icon: Gamepad2, accent: 'from-slate-900 to-indigo-950 text-indigo-300' };
  }
  if (titleLower.includes('cast-iron') || titleLower.includes('pot')) {
    return { num, Icon: Flame, accent: 'from-slate-900 to-amber-950 text-amber-300' };
  }
  if (titleLower.includes('dumbbell') || titleLower.includes('fitness')) {
    return { num, Icon: Dumbbell, accent: 'from-slate-900 to-slate-800 text-emerald-300' };
  }
  if (titleLower.includes('iron') || titleLower.includes('purifier')) {
    return { num, Icon: Wind, accent: 'from-slate-900 to-sky-950 text-sky-300' };
  }
  if (titleLower.includes('blender')) {
    return { num, Icon: CupSoda, accent: 'from-slate-900 to-teal-950 text-teal-300' };
  }
  if (titleLower.includes('air fryer') || titleLower.includes('kitchen')) {
    return { num, Icon: Utensils, accent: 'from-slate-900 to-orange-950 text-amber-300' };
  }
  if (titleLower.includes('shirt') || titleLower.includes('apparel')) {
    return { num, Icon: Shirt, accent: 'from-slate-900 to-slate-800 text-sky-300' };
  }
  if (titleLower.includes('shoe') || titleLower.includes('walking')) {
    return { num, Icon: Footprints, accent: 'from-slate-900 to-emerald-950 text-emerald-300' };
  }
  return { num, Icon: BookOpen, accent: 'from-slate-900 to-slate-800 text-emerald-300' };
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  products,
  categories,
  homepageSections,
  buyingGuides,
  ads,
  currency,
  settings,
  isAdmin = false,
  onSelectProduct,
  onSelectGuide,
  onNavigate,
  onNavigateRoute,
  onFilterCategory,
  onOpenAdminAds
}) => {
  const { lang, t, translateDefault } = useLanguage();
  const sortNewest = (a: Product, b: Product) =>
    new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();

  const publishedProducts = [...products].filter(p => p.isPublished).sort(sortNewest);
  const featuredProducts = publishedProducts.filter(p => p.isFeatured);
  const publishedGuides = [...buyingGuides].filter(g => g.isPublished);
  const visibleCategories = [...categories]
    .filter(c => c.isPublished !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const publishedSections = [...homepageSections]
    .filter(s => s.isPublished)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const getCategoryDealCount = (slug: string) =>
    publishedProducts.filter(p => p.categorySlug === slug).length;

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'Headphones':
        return <Headphones className="w-5 h-5 text-emerald-600" />;
      case 'Watch':
        return <Watch className="w-5 h-5 text-indigo-600" />;
      case 'Keyboard':
        return <Keyboard className="w-5 h-5 text-amber-600" />;
      case 'Zap':
        return <Zap className="w-5 h-5 text-rose-600" />;
      default:
        return <Sparkles className="w-5 h-5 text-slate-600" />;
    }
  };

  const handleCtaNavigation = (
    e: React.MouseEvent,
    url?: string,
    fallbackView: ActiveView = 'shop'
  ) => {
    const safeUrl = sanitizePublicUrl(url);
    if (safeUrl) {
      if (safeUrl.startsWith('/') && onNavigateRoute && !e.metaKey && !e.ctrlKey && e.button === 0) {
        e.preventDefault();
        onNavigateRoute(safeUrl);
        return;
      }
      if (!safeUrl.startsWith('/')) {
        return; // Allow normal external link click
      }
    }
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      onNavigate(fallbackView);
    }
  };

  const renderSection = (section: HomepageSection) => {
    const sectionMedia = normalizeMediaAttachment(section.media, section.imageUrl);

    switch (section.type) {
      case 'hero': {
        const heroCtaUrl = sanitizePublicUrl(section.ctaUrl);
        const heroIsExternal = Boolean(heroCtaUrl && !heroCtaUrl.startsWith('/'));
        const secondaryUrl = sanitizePublicUrl(section.secondaryCtaUrl);
        const secondaryIsExternal = Boolean(secondaryUrl && !secondaryUrl.startsWith('/'));

        return (
          <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white overflow-hidden shadow-xl border border-slate-800">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[420px]">
                {/* Copy & CTA */}
                <div className="lg:col-span-7 p-8 sm:p-12 lg:p-16 flex flex-col justify-center space-y-6 z-10">
                  {section.badgeText && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-emerald-300 text-xs font-semibold w-fit">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{translateDefault(section.badgeText)}</span>
                    </div>
                  )}

                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white text-balance leading-tight">
                    {translateDefault(section.title)}
                  </h1>

                  {section.subtitle && (
                    <p className="text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
                      {translateDefault(section.subtitle)}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <a
                      href={heroCtaUrl || '/shop'}
                      target={heroIsExternal ? '_blank' : undefined}
                      rel={heroIsExternal ? 'noopener noreferrer' : undefined}
                      onClick={e => handleCtaNavigation(e, heroCtaUrl, section.ctaView || 'shop')}
                      className="px-6 py-3.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-sm transition-all shadow-lg hover:shadow-emerald-500/20 inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>{section.ctaText ? translateDefault(section.ctaText) : t('hero.browseCatalog')}</span>
                      {heroIsExternal ? (
                        <ExternalLink className="w-4 h-4" />
                      ) : (
                        <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                      )}
                    </a>

                    <a
                      href="/buying-guides"
                      onClick={e => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                          e.preventDefault();
                          onNavigate('buying-guides');
                        }
                      }}
                      className="px-5 py-3.5 bg-white/15 hover:bg-white/25 border border-white/20 text-white font-semibold rounded-xl text-sm transition-all backdrop-blur-sm inline-flex items-center gap-2 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-emerald-300" />
                      <span>{t('hero.browseGuides')}</span>
                    </a>

                    {section.secondaryCtaText && (
                      <a
                        href={secondaryUrl || '/affiliate-disclosure'}
                        target={secondaryIsExternal ? '_blank' : undefined}
                        rel={secondaryIsExternal ? 'noopener noreferrer' : undefined}
                        onClick={e =>
                          handleCtaNavigation(
                            e,
                            secondaryUrl,
                            section.secondaryCtaView || 'affiliate-disclosure'
                          )
                        }
                        className="px-4 py-3.5 text-slate-300 hover:text-white font-medium text-xs sm:text-sm underline-offset-4 hover:underline transition-colors"
                      >
                        {translateDefault(section.secondaryCtaText)}
                      </a>
                    )}
                  </div>

                  {/* Neutral directory markers */}
                  <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-400">
                    <div>{t('hero.markerIndependent')}</div>
                    <div>·</div>
                    <div>{t('hero.markerDirectLinks')}</div>
                    <div>·</div>
                    <div>{t('hero.markerKsaFocus')}</div>
                  </div>
                </div>

                {/* Right Hero Media Stage (Image or Video) */}
                <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-full bg-slate-950 flex items-center justify-center">
                  {sectionMedia?.kind === 'video' ? (
                    <div className="w-full h-full p-4 lg:p-6 flex items-center justify-center">
                      <MediaRenderer
                        media={sectionMedia}
                        alt={section.title}
                        aspectClassName="aspect-video"
                        className="w-full rounded-xl shadow-2xl border border-white/10"
                      />
                    </div>
                  ) : (
                    <>
                      <img
                        src={resolveMediaSrc(sectionMedia?.url) || '/images/hero.jpg'}
                        alt={sectionMedia?.alt || section.title}
                        className="absolute inset-0 w-full h-full object-cover object-center lg:object-right"
                        onError={e => {
                          const target = e.currentTarget;
                          target.onerror = null;
                          target.src = '/images/hero_ecommerce_showcase_1794456086884.jpg';
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r rtl:lg:bg-gradient-to-l from-slate-950 via-slate-950/40 to-transparent" />
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'promo_banner': {
        const promoUrl = sanitizePublicUrl(section.ctaUrl);
        const promoIsExternal = Boolean(promoUrl && !promoUrl.startsWith('/'));
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-slate-900 dark:bg-slate-900 border border-slate-800 text-white p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 flex-1 min-w-0">
                {sectionMedia && (
                  <div className="w-full sm:w-44 shrink-0 rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                    <MediaRenderer
                      media={sectionMedia}
                      alt={section.title}
                      imgClassName="w-full h-28 object-cover"
                      aspectClassName="aspect-video"
                      showCaption={false}
                    />
                  </div>
                )}
                <div className="space-y-1.5 max-w-2xl">
                  {section.badgeText && (
                    <span className="inline-block text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                      {section.badgeText}
                    </span>
                  )}
                  <h2 className="text-xl font-bold text-white">{section.title}</h2>
                  {section.subtitle && (
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {section.subtitle}
                    </p>
                  )}
                  {section.bodyText && (
                    <p className="text-xs text-slate-400 leading-relaxed pt-1">
                      {section.bodyText}
                    </p>
                  )}
                </div>
              </div>
                  {section.ctaText && (
                <a
                  href={promoUrl || `/${section.ctaView || 'shop'}`}
                  target={promoIsExternal ? '_blank' : undefined}
                  rel={promoIsExternal ? 'noopener noreferrer' : undefined}
                  onClick={e => handleCtaNavigation(e, promoUrl, section.ctaView || 'shop')}
                  className="px-5 py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-xs transition-colors flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <span>{translateDefault(section.ctaText)}</span>
                  {promoIsExternal ? (
                    <ExternalLink className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  )}
                </a>
              )}
            </div>
          </section>
        );
      }

      case 'text': {
        const textCtaUrl = sanitizePublicUrl(section.ctaUrl);
        const textIsExternal = Boolean(textCtaUrl && !textCtaUrl.startsWith('/'));
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-4">
              {section.badgeText && (
                <span className="inline-block text-[11px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">
                  {translateDefault(section.badgeText)}
                </span>
              )}
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {translateDefault(section.title)}
                </h2>
                {section.subtitle && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">
                    {translateDefault(section.subtitle)}
                  </p>
                )}
              </div>
              {section.bodyText && (
                <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line max-w-4xl">
                  {section.bodyText}
                </div>
              )}
              {section.ctaText && (
                <div className="pt-1">
                  <a
                    href={textCtaUrl || '/shop'}
                    target={textIsExternal ? '_blank' : undefined}
                    rel={textIsExternal ? 'noopener noreferrer' : undefined}
                    onClick={e => handleCtaNavigation(e, textCtaUrl, section.ctaView || 'shop')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    <span>{translateDefault(section.ctaText)}</span>
                    {textIsExternal ? (
                      <ExternalLink className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    )}
                  </a>
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'media_card': {
        const cardCtaUrl = sanitizePublicUrl(section.ctaUrl);
        const cardIsExternal = Boolean(cardCtaUrl && !cardCtaUrl.startsWith('/'));
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12 items-center">
              <div className="lg:col-span-6 p-6 sm:p-8 space-y-4">
                {section.badgeText && (
                  <span className="inline-block text-[11px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">
                    {translateDefault(section.badgeText)}
                  </span>
                )}
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  {translateDefault(section.title)}
                </h2>
                {section.subtitle && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {translateDefault(section.subtitle)}
                  </p>
                )}
                {section.bodyText && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                    {section.bodyText}
                  </p>
                )}
                {section.ctaText && (
                  <div className="pt-2">
                    <a
                      href={cardCtaUrl || '/shop'}
                      target={cardIsExternal ? '_blank' : undefined}
                      rel={cardIsExternal ? 'noopener noreferrer' : undefined}
                      onClick={e => handleCtaNavigation(e, cardCtaUrl, section.ctaView || 'shop')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      <span>{translateDefault(section.ctaText)}</span>
                      {cardIsExternal ? (
                        <ExternalLink className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                      )}
                    </a>
                  </div>
                )}
              </div>
              {sectionMedia && (
                <div className="lg:col-span-6 bg-slate-100 dark:bg-slate-950 p-4 sm:p-6">
                  <MediaRenderer
                    media={sectionMedia}
                    alt={section.title}
                    className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800"
                    imgClassName="w-full h-72 object-cover"
                    aspectClassName="aspect-video"
                  />
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'categories':
        if (visibleCategories.length === 0) return null;
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {translateDefault(section.title)}
                </h2>
                {section.subtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {translateDefault(section.subtitle)}
                  </p>
                )}
              </div>
              <a
                href="/shop"
                onClick={e => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    onNavigate('shop');
                  }
                }}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
              >
                <span>{t('home.viewAll')}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {visibleCategories.map(cat => {
                const count = getCategoryDealCount(cat.slug);
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      onFilterCategory(cat.slug);
                      onNavigate('shop', cat.slug);
                    }}
                    className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 hover:shadow-md transition-all text-start flex flex-col justify-between group cursor-pointer"
                  >
                    {cat.image ? (
                      <img
                        src={resolveMediaSrc(cat.image)}
                        alt={cat.name}
                        className="w-10 h-10 rounded-lg object-cover mb-3 border border-slate-200 dark:border-slate-700"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        {getCategoryIcon(cat.iconName)}
                      </div>
                    )}
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {translateDefault(cat.name)}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                        {count} {count === 1 ? t('home.itemSingular') : t('home.itemPlural')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );

      case 'featured_products':
        if (featuredProducts.length === 0) return null;
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {translateDefault(section.title)}
                </h2>
                {section.subtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {translateDefault(section.subtitle)}
                  </p>
                )}
              </div>
              <a
                href="/shop"
                onClick={e => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    onNavigate('shop');
                  }
                }}
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-emerald-600 flex items-center gap-1"
              >
                <span>{t('home.seeAllProducts')}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={currency}
                  usdRate={settings.usdToSarRate}
                  onSelect={onSelectProduct}
                />
              ))}
            </div>
          </section>
        );

      case 'all_products':
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {translateDefault(section.title)}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {publishedProducts.length > 0
                    ? publishedProducts.length === 1
                      ? t('home.showingSingle', { count: publishedProducts.length })
                      : t('home.showingPlural', { count: publishedProducts.length })
                    : section.subtitle
                    ? translateDefault(section.subtitle)
                    : translateDefault('Catalog curated from the Admin Portal')}
                </p>
              </div>
              {publishedProducts.length > 0 && (
                <a
                  href="/shop"
                  onClick={e => {
                    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                      e.preventDefault();
                      onNavigate('shop');
                    }
                  }}
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-emerald-600 flex items-center gap-1"
                >
                  <span>{t('home.openCatalogFilter')}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </a>
              )}
            </div>

            {publishedProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {publishedProducts.map(product => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currency={currency}
                    usdRate={settings.usdToSarRate}
                    onSelect={onSelectProduct}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {t('home.catalogEmptyTitle')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  {t('home.catalogEmptyDesc')}
                </p>
              </div>
            )}
          </section>
        );

      case 'buying_guides':
        if (publishedGuides.length === 0) return null;
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6 gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-600" />
                  <span>{translateDefault(section.title)}</span>
                </h2>
                {section.subtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {translateDefault(section.subtitle)}
                  </p>
                )}
              </div>
              <a
                href="/buying-guides"
                onClick={e => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    onNavigate('buying-guides');
                  }
                }}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-1 whitespace-nowrap"
              >
                <span>{t('home.allGuidesCount', { count: publishedGuides.length })}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {publishedGuides.slice(0, 3).map((guide, index) => {
                const art = getGuideEditorialArt(guide, index);
                const GuideIcon = art.Icon;
                const href = `/buying-guides/${encodeURIComponent(guide.slug || guide.id)}`;
                return (
                  <a
                    key={guide.id}
                    href={href}
                    onClick={e => {
                      if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                        e.preventDefault();
                        onSelectGuide(guide.slug || guide.id);
                      }
                    }}
                    className="group bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-md transition-all flex flex-col justify-between text-start"
                  >
                    <div
                      className={`px-5 py-3.5 bg-gradient-to-r ${art.accent} flex items-center justify-between border-b border-slate-800/40`}
                    >
                      <span className="text-[11px] font-mono uppercase tracking-wider font-semibold">
                        {t('home.guideNumberPrefix', { num: art.num })} ·{' '}
                        {translateDefault(guide.category || 'Buying Guides')}
                      </span>
                      <GuideIcon className="w-4 h-4 opacity-90" />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div
                        className="space-y-2"
                        dir={lang === 'ar' ? 'ltr' : undefined}
                        lang={lang === 'ar' ? 'en' : undefined}
                      >
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug text-left">
                          {guide.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed text-left">
                          {guide.summary}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                        <span>{t('home.readGuide')}</span>
                        <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-10 pb-16">
      {/* Top Banner Advertisement (renders only if active & non-empty) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <AdContainer
          placement="top_banner"
          ads={ads}
          isAdmin={isAdmin}
          onOpenAdminAds={isAdmin ? onOpenAdminAds : undefined}
        />
      </div>

      {/* Dynamic Published Homepage Sections */}
      {publishedSections.map((section, idx) => (
        <React.Fragment key={section.id}>
          {renderSection(section)}
          {idx === 2 && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <AdContainer
                placement="mid_feed"
                ads={ads}
                isAdmin={isAdmin}
                onOpenAdminAds={isAdmin ? onOpenAdminAds : undefined}
              />
            </div>
          )}
        </React.Fragment>
      ))}

      {/* Bottom Advertisement Slot */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <AdContainer
          placement="bottom_banner"
          ads={ads}
          isAdmin={isAdmin}
          onOpenAdminAds={isAdmin ? onOpenAdminAds : undefined}
        />
      </section>
    </div>
  );
};
