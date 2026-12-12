import React, { useEffect, useState } from 'react';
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
  compareByHomeOrder,
  displayCategoryName,
  WINTER_SLUG,
  WINTER_DISPLAY_NAME,
  WINTER_DISPLAY_NAME_AR,
  hasTag,
  DEAL_TAG,
  UNDER_50_TAG,
  UNDER_100_TAG,
  GIFT_TAG,
  pickDailyDeals,
  msUntilNextKsaMidnight
} from '../utils/productOrder';

// Live "new deals in HH:MM:SS" countdown to the next daily refresh (midnight Saudi time).
const DealsCountdown: React.FC = () => {
  const [left, setLeft] = useState(() => msUntilNextKsaMidnight());
  useEffect(() => {
    const id = window.setInterval(() => setLeft(msUntilNextKsaMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const total = Math.floor(left / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const parts = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  return (
    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
      {parts.map((n, i) => (
        <React.Fragment key={i}>
          <span className="bg-red-600 text-white rounded px-1.5 py-0.5 text-xs sm:text-sm font-extrabold">{pad(n)}</span>
          {i < 2 && <span className="text-red-500 font-bold">:</span>}
        </React.Fragment>
      ))}
    </span>
  );
};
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
  // Homepage order is set by dragging products in Admin > Products > "Homepage order".
  const publishedProducts = [...products].filter(p => p.isPublished).sort(compareByHomeOrder);
  const winterCategory = categories.find(c => c.slug === WINTER_SLUG && c.isPublished !== false);
  const winterProducts = winterCategory
    ? publishedProducts.filter(p => p.categorySlug === WINTER_SLUG)
    : [];
  const featuredProducts = publishedProducts.filter(p => p.isFeatured);
  const publishedGuides = [...buyingGuides].filter(g => g.isPublished);
  // Keep the homepage simple: only categories that actually have published products are shown
  // (empty ones reappear by themselves as soon as a product is added to them).
  const visibleCategories = [...categories]
    .filter(c => c.isPublished !== false)
    .filter(c => products.some(p => p.isPublished && p.categorySlug === c.slug))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  // Homepage stays focused on products: the Buying Guides block is not shown here
  // (guides stay in the menu and footer), and the duplicate "All products" grid is
  // replaced by a "See all products" button when the featured grid already has products.
  const publishedSections = [...homepageSections]
    .filter(s => s.isPublished)
    .filter(s => s.type !== 'buying_guides')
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

  const goWinter = (e: React.MouseEvent) => {
    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
      e.preventDefault();
      onFilterCategory(WINTER_SLUG);
      onNavigate('shop', WINTER_SLUG);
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

        // Primary hero button goes to the winter discount campaign while it has products.
        const heroWinterCta = winterProducts.length > 0;
        // The old gadget-directory wording is replaced by the winter message (Jihad, Dec 2026).
        // Any new text typed in Admin > Homepage still shows as written.
        const isOldGadgetHero = /gadget directory/i.test(section.title || '');
        const heroTitle: React.ReactNode = isOldGadgetHero ? (
          <>
            <span className="block">Winter Deals in Saudi Arabia</span>
            <span className="block" lang="ar" dir="rtl" style={{ textAlign: 'start' }}>
              <bdi>عروض الشتاء في السعودية</bdi>
            </span>
          </>
        ) : (
          translateDefault(section.title)
        );
        const heroSubtitle = isOldGadgetHero
          ? 'Warm jackets, thermal wear, blankets & heaters at the best Amazon.sa discounts. جاكيتات، ملابس حرارية، بطانيات ودفايات بأفضل الخصومات.'
          : section.subtitle
          ? translateDefault(section.subtitle)
          : '';
        const heroBadge = isOldGadgetHero
          ? '❄️ Winter Sale · تخفيضات الشتاء'
          : section.badgeText
          ? translateDefault(section.badgeText)
          : '';
        const heroImageSrc = resolveMediaSrc(sectionMedia?.url) || '/images/hero.jpg';
        // With the old gadget banner, the picture is replaced by a collage of our own winter products.
        const collageProducts = isOldGadgetHero
          ? (winterProducts.length >= 4 ? winterProducts : publishedProducts).filter(p => p.images?.[0]).slice(0, 4)
          : [];
        const useCollage = collageProducts.length >= 4 && sectionMedia?.kind !== 'video';
        const renderCollage = (tileClass: string) => (
          <div className="absolute inset-0 grid grid-cols-4 gap-1.5 p-1.5 bg-gradient-to-br from-cyan-900 via-teal-800 to-emerald-700">
            {collageProducts.map(p => (
              <div key={p.id} className={`bg-white rounded-lg overflow-hidden flex items-center justify-center ${tileClass}`}>
                <img
                  src={p.images[0].replace('/src/assets/images/', '/images/')}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-1"
                />
              </div>
            ))}
            <span className="absolute bottom-1 end-2 text-5xl text-white/30 select-none" aria-hidden="true">❄</span>
          </div>
        );

        return (
          <section key={section.id} className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
            {/* Phone: compact hero, short title on top of the picture, winter button below */}
            <div className="sm:hidden rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950">
              <div className="relative aspect-[16/9] w-full bg-slate-950">
                {sectionMedia?.kind === 'video' ? (
                  <MediaRenderer media={sectionMedia} alt={section.title} aspectClassName="aspect-[16/9]" className="w-full h-full" />
                ) : useCollage ? (
                  renderCollage('mt-12')
                ) : (
                  <img
                    src={heroImageSrc}
                    alt={sectionMedia?.alt || section.title}
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={e => {
                      const target = e.currentTarget;
                      target.onerror = null;
                      target.src = '/images/hero_ecommerce_showcase_1794456086884.jpg';
                    }}
                  />
                )}
                {sectionMedia?.kind !== 'video' && (
                  <div className="absolute inset-x-0 top-0 p-3.5 pb-10 bg-gradient-to-b from-slate-950/90 via-slate-950/60 to-transparent">
                    <h1 className="text-[17px] font-extrabold leading-snug text-white line-clamp-2">
                      {heroTitle}
                    </h1>
                  </div>
                )}
              </div>
              <div className="p-3 space-y-2">
                {heroWinterCta ? (
                  <a
                    href={`/shop/${WINTER_SLUG}`}
                    onClick={goWinter}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm shadow"
                  >
                    <span>❄️ {WINTER_DISPLAY_NAME}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </a>
                ) : (
                  <a
                    href={heroCtaUrl || '/shop'}
                    target={heroIsExternal ? '_blank' : undefined}
                    rel={heroIsExternal ? 'noopener noreferrer' : undefined}
                    onClick={e => handleCtaNavigation(e, heroCtaUrl, section.ctaView || 'shop')}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
                  >
                    <span>{section.ctaText ? translateDefault(section.ctaText) : t('hero.browseCatalog')}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </a>
                )}
                <div className="flex items-center justify-center gap-4 text-[11px] text-slate-400">
                  <a
                    href="/buying-guides"
                    onClick={e => {
                      if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                        e.preventDefault();
                        onNavigate('buying-guides');
                      }
                    }}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>{t('hero.browseGuides')}</span>
                  </a>
                  {section.secondaryCtaText && (
                    <a
                      href={secondaryUrl || '/affiliate-disclosure'}
                      onClick={e =>
                        handleCtaNavigation(e, secondaryUrl, section.secondaryCtaView || 'affiliate-disclosure')
                      }
                      className="hover:text-white"
                    >
                      {translateDefault(section.secondaryCtaText)}
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="hidden sm:block relative rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white overflow-hidden shadow-xl border border-slate-800">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch lg:min-h-[420px]">
                {/* Copy & CTA */}
                <div className="lg:col-span-7 p-5 sm:p-12 lg:p-16 flex flex-col justify-center space-y-4 sm:space-y-6 z-10">
                  {heroBadge && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-emerald-300 text-xs font-semibold w-fit">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{heroBadge}</span>
                    </div>
                  )}

                  <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white text-balance leading-tight">
                    {heroTitle}
                  </h1>

                  {heroSubtitle && (
                    <p className="text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
                      {heroSubtitle}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    {heroWinterCta ? (
                      <a
                        href={`/shop/${WINTER_SLUG}`}
                        onClick={goWinter}
                        className="px-6 py-3.5 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl text-sm transition-all shadow-lg inline-flex items-center gap-2 cursor-pointer"
                      >
                        <span>❄️ {WINTER_DISPLAY_NAME}</span>
                        <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                      </a>
                    ) : (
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
                    )}

                    <a
                      href="/buying-guides"
                      onClick={e => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                          e.preventDefault();
                          onNavigate('buying-guides');
                        }
                      }}
                      className="px-3 py-2 text-slate-300 hover:text-white font-medium text-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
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

                </div>

                {/* Right Hero Media Stage (Image or Video) */}
                <div className="lg:col-span-5 relative min-h-[190px] sm:min-h-[280px] lg:min-h-full bg-slate-950 flex items-center justify-center">
                  {sectionMedia?.kind === 'video' ? (
                    <div className="w-full h-full p-4 lg:p-6 flex items-center justify-center">
                      <MediaRenderer
                        media={sectionMedia}
                        alt={section.title}
                        aspectClassName="aspect-video"
                        className="w-full rounded-xl shadow-2xl border border-white/10"
                      />
                    </div>
                  ) : useCollage ? (
                    <div className="absolute inset-0 grid grid-cols-2 gap-2 p-4 bg-gradient-to-br from-cyan-900 via-teal-800 to-emerald-700">
                      {collageProducts.map(p => (
                        <div key={p.id} className="bg-white rounded-xl overflow-hidden flex items-center justify-center">
                          <img
                            src={p.images[0].replace('/src/assets/images/', '/images/')}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain p-2"
                          />
                        </div>
                      ))}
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
                <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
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
          <section key={section.id} className="hidden sm:block max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
                        {translateDefault(displayCategoryName(cat.name, cat.slug))}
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
            <div className="flex items-center justify-between mb-3 sm:mb-6">
              <div>
                <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
                  {translateDefault(section.title)}
                </h2>
                {section.subtitle && !/electronics/i.test(section.subtitle) && (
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

            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
              {featuredProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={currency}
                  usdRate={settings.usdToSarRate}
                  onSelect={onSelectProduct}
                  variant="compact"
                />
              ))}
            </div>
          </section>
        );

      case 'all_products':
        if (featuredProducts.length > 0) {
          return (
            <div key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <a
                href="/shop"
                onClick={e => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    onNavigate('shop');
                  }
                }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold text-sm hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              >
                <span>See all products · كل المنتجات ({publishedProducts.length})</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </a>
            </div>
          );
        }
        return (
          <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-3 sm:mb-6">
              <div>
                <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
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
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
                {publishedProducts.map(product => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currency={currency}
                    usdRate={settings.usdToSarRate}
                    onSelect={onSelectProduct}
                    variant="compact"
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

  // Mobile category shortcuts (horizontal scroll) + the winter discount campaign block.
  // Desktop: winter block and deals come right after the hero banner. Phone: winter block first.
  const heroIndex = publishedSections.findIndex(sec => sec.type === 'hero');
  const heroOrder = heroIndex >= 0 ? (heroIndex + 1) * 10 : 0;

  const renderCampaignBlock = () => (
    <div
      style={{ ['--desk-order' as string]: heroOrder + 5 } as React.CSSProperties}
      className="order-[-1] lg:order-[var(--desk-order)] max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 space-y-3 sm:space-y-5">
      {visibleCategories.length > 0 && (
        <div className="sm:hidden -mx-3 px-3 pt-2 flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {[...visibleCategories]
            .sort((a, b) => (a.slug === WINTER_SLUG ? -1 : b.slug === WINTER_SLUG ? 1 : 0))
            .map(cat => {
              const hot = cat.slug === WINTER_SLUG;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    onFilterCategory(cat.slug);
                    onNavigate('shop', cat.slug);
                  }}
                  className={`shrink-0 w-[68px] flex flex-col items-center gap-1 text-[10px] leading-tight text-center cursor-pointer ${
                    hot ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span
                    className={`relative w-[52px] h-[52px] rounded-2xl flex items-center justify-center border ${
                      hot
                        ? 'bg-gradient-to-br from-cyan-700 to-emerald-500 border-emerald-400 text-white text-2xl'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {hot ? '❄️' : cat.image ? (
                      <img src={resolveMediaSrc(cat.image)} alt="" className="w-8 h-8 rounded-lg object-cover" />
                    ) : (
                      getCategoryIcon(cat.iconName)
                    )}
                    {hot && (
                      <span className="absolute -top-1.5 -end-2 bg-red-600 text-white text-[8px] font-extrabold px-1.5 py-0.5 rounded-md">
                        SALE
                      </span>
                    )}
                  </span>
                  <span className="line-clamp-2">
                    {hot ? 'Winter Discount' : translateDefault(cat.name)}
                  </span>
                </button>
              );
            })}
        </div>
      )}

      {winterCategory && winterProducts.length > 0 && (
        <>
          <a
            href={`/shop/${WINTER_SLUG}`}
            onClick={goWinter}
            className="relative block rounded-2xl overflow-hidden p-4 pe-24 sm:p-6 sm:pe-28 bg-gradient-to-r from-emerald-900 via-teal-700 to-cyan-700 text-white"
          >
            <span className="absolute end-20 -bottom-3 text-6xl opacity-20 select-none" aria-hidden="true">❄</span>
            <h2 className="text-lg sm:text-2xl font-extrabold leading-tight">{WINTER_DISPLAY_NAME}</h2>
            <p className="text-sm sm:text-base font-extrabold text-emerald-200 mt-0.5">
              <span lang="ar" dir="rtl" className="inline-block">أفضل عروض وخصومات الشتاء</span>
            </p>
            <p className="text-[11px] sm:text-sm text-emerald-50/90 mt-1">
              Heaters, thermal wear, blankets &amp; more · {winterProducts.length} deals
            </p>
            <span className="absolute top-3 end-3 rotate-6 bg-red-600 text-white rounded-full w-[68px] h-[68px] flex flex-col items-center justify-center font-black text-[10px] leading-none shadow-lg">
              <span className="text-lg">SALE</span>
              <span>تخفيضات</span>
            </span>
          </a>

          <section>
            <div className="flex items-end justify-between mb-2.5">
              <h2 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white">
                ❄️ {WINTER_DISPLAY_NAME}
                <span className="block text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5" lang="ar">
                  {WINTER_DISPLAY_NAME_AR}
                </span>
              </h2>
              <a
                href={`/shop/${WINTER_SLUG}`}
                onClick={goWinter}
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 whitespace-nowrap"
              >
                <span>See all</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </a>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
              {winterProducts.slice(0, 6).map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={currency}
                  usdRate={settings.usdToSarRate}
                  onSelect={onSelectProduct}
                  variant="compact"
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );

  const renderGridSection = (key: string, title: React.ReactNode, subtitle: string, items: Product[], extra?: React.ReactNode) =>
    items.length === 0 ? null : (
      <section key={key}>
        <div className="flex items-end justify-between gap-2 mb-2.5">
          <h2 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white">
            {title}
            <span className="block text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5" lang="ar">
              {subtitle}
            </span>
          </h2>
          {extra}
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
          {items.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              currency={currency}
              usdRate={settings.usdToSarRate}
              onSelect={onSelectProduct}
              variant="compact"
            />
          ))}
        </div>
      </section>
    );

  // Today's deals: products marked "Deal" first (if enough), otherwise the whole catalog; new set daily.
  const dealPool = publishedProducts.filter(p => hasTag(p, DEAL_TAG));
  const todaysDeals = pickDailyDeals(dealPool.length >= 6 ? dealPool : publishedProducts, 6);
  const under50 = publishedProducts.filter(p => hasTag(p, UNDER_50_TAG)).slice(0, 6);
  const under100 = publishedProducts.filter(p => hasTag(p, UNDER_100_TAG)).slice(0, 6);
  const giftIdeas = publishedProducts.filter(p => hasTag(p, GIFT_TAG)).slice(0, 6);

  const renderDealsBlock = () =>
    publishedProducts.length === 0 ? null : (
      <div
        style={{ order: heroOrder + 6 }}
        className="max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 space-y-6 sm:space-y-8"
      >
        {renderGridSection(
          'todays-deals',
          <>🔥 Today's Best Deals</>,
          'أفضل عروض اليوم',
          todaysDeals,
          <div className="text-end shrink-0">
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-1">New deals in · عروض جديدة بعد</p>
            <DealsCountdown />
          </div>
        )}
        {renderGridSection('under-50', <>💸 Under 50 SAR</>, 'أقل من ٥٠ ريال', under50)}
        {renderGridSection('under-100', <>💰 Under 100 SAR</>, 'أقل من ١٠٠ ريال', under100)}
        {renderGridSection('gift-ideas', <>🎁 Gift Ideas</>, 'أفكار هدايا', giftIdeas)}
      </div>
    );

  return (
    <div className="flex flex-col gap-7 sm:gap-10 pb-16">
      {/* Top Banner Advertisement (renders only if active & non-empty) */}
      {renderCampaignBlock()}
      {renderDealsBlock()}
      <div className="order-[-2] max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 empty:hidden">
        <AdContainer
          placement="top_banner"
          ads={ads}
          isAdmin={isAdmin}
          onOpenAdminAds={isAdmin ? onOpenAdminAds : undefined}
        />
      </div>

      {/* Dynamic Published Homepage Sections */}
      {publishedSections.map((section, idx) => (
        <div
          key={section.id}
          style={{ order: (idx + 1) * 10 }}
          className={`w-full empty:hidden ${section.type === 'categories' ? 'hidden sm:block' : ''}`}
        >
          {renderSection(section)}
          {idx === 2 && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-7 sm:mt-10">
              <AdContainer
                placement="mid_feed"
                ads={ads}
                isAdmin={isAdmin}
                onOpenAdminAds={isAdmin ? onOpenAdminAds : undefined}
              />
            </div>
          )}
        </div>
      ))}

      {/* Bottom Advertisement Slot */}
      <section className="order-[9999] max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 empty:hidden">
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
