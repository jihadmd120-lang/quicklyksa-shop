import React from 'react';
import { BuyingGuide, Product } from '../types';
import { MediaRenderer } from '../components/MediaRenderer';
import { sanitizePublicUrl, resolveOutboundMerchantUrl, validateExternalHttpsUrl } from '../utils/urlAndMedia';
import { useLanguage } from '../context/LanguageContext';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  Calendar,
  Layers,
  Headphones,
  Gamepad2,
  Flame,
  Dumbbell,
  Wind,
  CupSoda,
  Utensils,
  Shirt,
  Footprints
} from 'lucide-react';

interface BuyingGuidesViewProps {
  guides: BuyingGuide[];
  products?: Product[];
  selectedGuideId?: string;
  onSelectGuide: (guideId: string) => void;
  onSelectProduct?: (productId: string) => void;
  onBackToList: () => void;
}

function getGuideEditorialTheme(guide: BuyingGuide, idx: number) {
  const indexLabel = String(idx + 1).padStart(2, '0');
  const signature = `${guide.title} ${guide.category || ''}`.toLowerCase();

  if (signature.includes('headphone') || signature.includes('audio')) {
    return {
      indexLabel,
      Icon: Headphones,
      gradient: 'from-slate-900 via-slate-900 to-emerald-950',
      accentText: 'text-emerald-300',
      kicker: 'Audio & Isolation'
    };
  }
  if (signature.includes('gaming') || signature.includes('controller')) {
    return {
      indexLabel,
      Icon: Gamepad2,
      gradient: 'from-slate-900 via-slate-900 to-indigo-950',
      accentText: 'text-indigo-300',
      kicker: 'Console, PC & Mobile'
    };
  }
  if (signature.includes('cast-iron') || signature.includes('pot')) {
    return {
      indexLabel,
      Icon: Flame,
      gradient: 'from-slate-900 via-stone-900 to-amber-950',
      accentText: 'text-amber-300',
      kicker: 'Cookware & Stovetop'
    };
  }
  if (signature.includes('dumbbell') || signature.includes('fitness')) {
    return {
      indexLabel,
      Icon: Dumbbell,
      gradient: 'from-slate-950 via-slate-900 to-emerald-950',
      accentText: 'text-emerald-300',
      kicker: 'Home Equipment'
    };
  }
  if (signature.includes('steam iron')) {
    return {
      indexLabel,
      Icon: Wind,
      gradient: 'from-slate-900 via-slate-900 to-sky-950',
      accentText: 'text-sky-300',
      kicker: 'Garment Care'
    };
  }
  if (signature.includes('blender')) {
    return {
      indexLabel,
      Icon: CupSoda,
      gradient: 'from-slate-900 via-slate-900 to-teal-950',
      accentText: 'text-teal-300',
      kicker: 'Kitchen Appliances'
    };
  }
  if (signature.includes('purifier')) {
    return {
      indexLabel,
      Icon: Wind,
      gradient: 'from-slate-900 via-slate-900 to-cyan-950',
      accentText: 'text-cyan-300',
      kicker: 'Home Air Quality'
    };
  }
  if (signature.includes('air fryer')) {
    return {
      indexLabel,
      Icon: Utensils,
      gradient: 'from-slate-900 via-stone-900 to-orange-950',
      accentText: 'text-amber-300',
      kicker: 'Saudi Kitchens'
    };
  }
  if (signature.includes('shirt') || signature.includes('button-down')) {
    return {
      indexLabel,
      Icon: Shirt,
      gradient: 'from-slate-900 via-slate-900 to-blue-950',
      accentText: 'text-sky-300',
      kicker: 'Apparel Fit Guide'
    };
  }
  if (signature.includes('shoe') || signature.includes('walking')) {
    return {
      indexLabel,
      Icon: Footprints,
      gradient: 'from-slate-900 via-slate-900 to-emerald-950',
      accentText: 'text-emerald-300',
      kicker: 'Footwear Sizing'
    };
  }
  return {
    indexLabel,
    Icon: BookOpen,
    gradient: 'from-slate-900 via-slate-900 to-emerald-950',
    accentText: 'text-emerald-300',
    kicker: 'Buying Guide'
  };
}

export const BuyingGuidesView: React.FC<BuyingGuidesViewProps> = ({
  guides,
  products = [],
  selectedGuideId,
  onSelectGuide,
  onSelectProduct,
  onBackToList
}) => {
  const { lang, t, translateDefault } = useLanguage();
  const publishedGuides = guides.filter(g => g.isPublished);
  const activeGuideIndex = selectedGuideId
    ? publishedGuides.findIndex(g => g.id === selectedGuideId || g.slug === selectedGuideId)
    : -1;
  const activeGuide = activeGuideIndex >= 0 ? publishedGuides[activeGuideIndex] : undefined;

  if (activeGuide) {
    const theme = getGuideEditorialTheme(activeGuide, activeGuideIndex);
    const ThemeIcon = theme.Icon;
    const relatedProduct = activeGuide.relatedProductId
      ? products.find(p => p.id === activeGuide.relatedProductId && p.isPublished)
      : undefined;
    const relatedResolution = resolveOutboundMerchantUrl(
      relatedProduct?.affiliateUrl,
      relatedProduct?.productUrl
    );
    const relatedMerchantLabel = relatedProduct?.ctaLabel?.trim()
      ? translateDefault(relatedProduct.ctaLabel.trim())
      : relatedProduct?.affiliatePlatform === 'Amazon'
      ? t('product.checkAmazonSa')
      : t('product.viewOnPlatform', {
          platform: translateDefault(relatedProduct?.affiliatePlatform || 'Retailer')
        });

    const resolvedProductButtons = (activeGuide.productButtons || [])
      .map(btn => {
        const catalogProduct = btn.productId
          ? products.find(p => p.id === btn.productId && p.isPublished)
          : undefined;
        const affBtn = validateExternalHttpsUrl(btn.affiliateUrl);
        const affCat = validateExternalHttpsUrl(catalogProduct?.affiliateUrl);
        const regBtn = validateExternalHttpsUrl(btn.productUrl);
        const regCat = validateExternalHttpsUrl(catalogProduct?.productUrl);

        let url = '';
        let isAffiliate = false;
        if (affBtn) {
          url = affBtn;
          isAffiliate = true;
        } else if (affCat) {
          url = affCat;
          isAffiliate = true;
        } else if (regBtn) {
          url = regBtn;
          isAffiliate = false;
        } else if (regCat) {
          url = regCat;
          isAffiliate = false;
        }

        const displayName =
          btn.productName?.trim() || catalogProduct?.name || t('guides.featuredProduct');
        const isAmazonUrl =
          url.toLowerCase().includes('amazon.') ||
          catalogProduct?.affiliatePlatform === 'Amazon';
        const rawCta = btn.label?.trim() || catalogProduct?.ctaLabel?.trim();
        const ctaLabel = rawCta
          ? translateDefault(rawCta)
          : isAmazonUrl
          ? t('product.checkAmazonSa')
          : t('guides.viewOnRetailer');

        return {
          ...btn,
          displayName,
          ctaLabel,
          url,
          isAffiliate,
          catalogProduct
        };
      })
      .filter(item => Boolean(item.url || item.catalogProduct));

    const paragraphs = activeGuide.content
      .split(/\n\n+/)
      .map(block => block.trim())
      .filter(Boolean);

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 sm:space-y-8">
        <a
          href="/buying-guides"
          onClick={e => {
            if (!e.metaKey && !e.ctrlKey && e.button === 0) {
              e.preventDefault();
              onBackToList();
            }
          }}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t('guides.backToAll')}</span>
        </a>

        <article className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          {activeGuide.media?.url ? (
            <div className="w-full bg-slate-950 overflow-hidden">
              <MediaRenderer
                media={activeGuide.media}
                alt={activeGuide.title}
                aspectClassName={activeGuide.media.kind === 'video' ? 'aspect-video' : 'aspect-[21/9]'}
              />
            </div>
          ) : activeGuide.coverImage ? (
            <div className="aspect-[21/9] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <img
                src={activeGuide.coverImage}
                alt={activeGuide.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={e => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
          ) : (
            <div
              className={`bg-gradient-to-r ${theme.gradient} px-6 sm:px-10 py-6 border-b border-slate-800 flex items-center justify-between gap-4`}
            >
              <div className="space-y-1">
                <span className={`text-[11px] font-mono uppercase tracking-wider font-semibold ${theme.accentText}`}>
                  {t('home.guideNumberPrefix', { num: theme.indexLabel })} ·{' '}
                  {translateDefault(activeGuide.category || theme.kicker)}
                </span>
                <p className="text-xs text-slate-300">
                  {t('guides.checklistSubtitle')}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <ThemeIcon className={`w-6 h-6 ${theme.accentText}`} />
              </div>
            </div>
          )}

          <div className="p-5 sm:p-10 space-y-6">
            {lang === 'ar' && t('guides.englishArticleNotice') && (
              <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                {t('guides.englishArticleNotice')}
              </div>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                {activeGuide.category && (
                  <>
                    <span className="font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {translateDefault(activeGuide.category)}
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span className="inline-flex items-center gap-1 font-mono">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(activeGuide.updatedAt || activeGuide.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div
                dir={lang === 'ar' ? 'ltr' : undefined}
                lang={lang === 'ar' ? 'en' : undefined}
                className="space-y-3 text-left rtl:text-left"
              >
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight text-balance">
                  {activeGuide.title}
                </h1>

                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeGuide.summary}
                </p>
              </div>
            </div>

            {/* Article Body (Kept in original English LTR when Arabic content is unavailable) */}
            <div
              dir={lang === 'ar' ? 'ltr' : undefined}
              lang={lang === 'ar' ? 'en' : undefined}
              className="space-y-4 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-7 border-t border-slate-100 dark:border-slate-800 pt-6 text-left"
            >
              {paragraphs.map((block, pIdx) => (
                <p key={pIdx} className="whitespace-pre-line">
                  {block}
                </p>
              ))}
            </div>

            {/* Related Product Spotlight inside Guide (e.g., Sony WH-CH720N on Guide 1) */}
            {relatedProduct && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={(relatedProduct.images[0] || '/images/wireless-headphones-neutral.svg').replace(
                      '/src/assets/images/',
                      '/images/'
                    )}
                    alt={relatedProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold">
                      {t('guides.catalogSpotlight')}
                    </span>
                    <h2
                      className="text-sm font-bold text-slate-900 dark:text-white truncate"
                      dir={lang === 'ar' ? 'ltr' : undefined}
                      lang={lang === 'ar' ? 'en' : undefined}
                    >
                      {relatedProduct.name}
                    </h2>
                    <p
                      className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2"
                      dir={lang === 'ar' ? 'ltr' : undefined}
                      lang={lang === 'ar' ? 'en' : undefined}
                    >
                      {relatedProduct.shortDescription || relatedProduct.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={`/product/${encodeURIComponent(relatedProduct.slug || relatedProduct.id)}`}
                      onClick={e => {
                        if (onSelectProduct && !e.metaKey && !e.ctrlKey && e.button === 0) {
                          e.preventDefault();
                          onSelectProduct(relatedProduct.slug || relatedProduct.id);
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                    >
                      {activeGuide.ctaLabel
                        ? translateDefault(activeGuide.ctaLabel)
                        : t('guides.viewProductDetails')}
                    </a>
                    {relatedResolution.url && (
                      <a
                        href={relatedResolution.url}
                        target="_blank"
                        rel={
                          relatedResolution.isAffiliate
                            ? 'sponsored noopener noreferrer'
                            : 'noopener noreferrer'
                        }
                        aria-label={
                          relatedResolution.isAffiliate
                            ? t('product.affiliateLinkAria', {
                                label: relatedMerchantLabel,
                                name: relatedProduct.name
                              })
                            : t('product.standardLinkAria', {
                                label: relatedMerchantLabel,
                                name: relatedProduct.name
                              })
                        }
                        className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>{relatedMerchantLabel}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                  {relatedResolution.url && relatedResolution.isAffiliate && (
                    <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                      {t('guides.affiliateGuideNote')}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Named Product Buttons configured on this Buying Guide */}
            {resolvedProductButtons.length > 0 && (
              <div className="space-y-3 pt-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t('guides.mentionedProductsHeading')}
                </h2>
                <div className="grid grid-cols-1 gap-3">
                  {resolvedProductButtons.map(btn => (
                    <div
                      key={btn.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div
                        className="min-w-0 space-y-0.5"
                        dir={lang === 'ar' ? 'ltr' : undefined}
                        lang={lang === 'ar' ? 'en' : undefined}
                      >
                        <p className="text-sm font-bold text-slate-900 dark:text-white text-left">
                          {btn.displayName}
                        </p>
                        {btn.note?.trim() && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 text-left">
                            {btn.note.trim()}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col sm:items-end gap-1 shrink-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {btn.catalogProduct && (
                            <a
                              href={`/product/${encodeURIComponent(
                                btn.catalogProduct.slug || btn.catalogProduct.id
                              )}`}
                              onClick={e => {
                                if (
                                  onSelectProduct &&
                                  btn.catalogProduct &&
                                  !e.metaKey &&
                                  !e.ctrlKey &&
                                  e.button === 0
                                ) {
                                  e.preventDefault();
                                  onSelectProduct(
                                    btn.catalogProduct.slug || btn.catalogProduct.id
                                  );
                                }
                              }}
                              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                            >
                              {t('guides.detailsBtn')}
                            </a>
                          )}
                          {btn.url && (
                            <a
                              href={btn.url}
                              target="_blank"
                              rel={
                                btn.isAffiliate
                                  ? 'sponsored noopener noreferrer'
                                  : 'noopener noreferrer'
                              }
                              aria-label={
                                btn.isAffiliate
                                  ? t('product.affiliateLinkAria', {
                                      label: btn.ctaLabel,
                                      name: btn.displayName
                                    })
                                  : t('product.standardLinkAria', {
                                      label: btn.ctaLabel,
                                      name: btn.displayName
                                    })
                              }
                              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
                            >
                              <span>{btn.ctaLabel}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        {btn.url && btn.isAffiliate && (
                          <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                            {t('product.affiliateLink')}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Extra Labeled Links on Guide */}
            {activeGuide.extraLinks &&
              activeGuide.extraLinks.some(l => l.label.trim() && sanitizePublicUrl(l.url)) && (
                <div className="flex flex-wrap gap-2.5 pt-2">
                  {activeGuide.extraLinks
                    .filter(l => l.label.trim() && sanitizePublicUrl(l.url))
                    .map(extra => {
                      const safeHref = sanitizePublicUrl(extra.url);
                      const openExternal = extra.openInNewTab !== false && !safeHref.startsWith('/');
                      return (
                        <a
                          key={extra.id}
                          href={safeHref}
                          target={openExternal ? '_blank' : undefined}
                          rel={openExternal ? 'noopener noreferrer' : undefined}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                        >
                          <span dir="ltr" lang="en">{extra.label}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                        </a>
                      );
                    })}
                </div>
              )}

            {/* Comparison / Decision Table */}
            {activeGuide.comparisonItems && activeGuide.comparisonItems.length > 0 && (
              <div className="space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  <span>{t('guides.comparisonHeading')}</span>
                </h2>

                {/* Mobile Stacked Cards */}
                <div className="sm:hidden space-y-3">
                  {activeGuide.comparisonItems.map((item, idx) => {
                    const resolved = resolveOutboundMerchantUrl(item.affiliateUrl, item.productUrl);
                    const rowLabel = item.retailerName
                      ? translateDefault(item.retailerName)
                      : t('guides.checkRetailer');
                    return (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5 text-xs"
                      >
                        <div dir={lang === 'ar' ? 'ltr' : undefined} lang={lang === 'ar' ? 'en' : undefined} className="space-y-1 text-left">
                          <p className="font-bold text-slate-900 dark:text-white">{item.name}</p>
                          <p className="text-emerald-700 dark:text-emerald-400 font-medium">
                            {t('guides.bestForPrefix')} {item.bestFor}
                          </p>
                          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            {item.highlights}
                          </p>
                        </div>
                        {resolved.url && (
                          <div className="pt-1 flex flex-wrap items-center gap-2">
                            <a
                              href={resolved.url}
                              target="_blank"
                              rel={
                                resolved.isAffiliate
                                  ? 'sponsored noopener noreferrer'
                                  : 'noopener noreferrer'
                              }
                              aria-label={
                                resolved.isAffiliate
                                  ? t('product.affiliateLinkAria', {
                                      label: rowLabel,
                                      name: item.name
                                    })
                                  : t('product.standardLinkAria', {
                                      label: rowLabel,
                                      name: item.name
                                    })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px]"
                            >
                              <span>{rowLabel}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            {resolved.isAffiliate && (
                              <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                                {t('product.affiliateLink')}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop & Tablet Table */}
                <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase font-mono text-[10px]">
                      <tr>
                        <th className="p-3 text-start">{t('guides.colOption')}</th>
                        <th className="p-3 text-start">{t('guides.colBestFor')}</th>
                        <th className="p-3 text-start">{t('guides.colKeyNotes')}</th>
                        <th className="p-3 text-end">{t('guides.colRetailer')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {activeGuide.comparisonItems.map((item, idx) => {
                        const resolved = resolveOutboundMerchantUrl(
                          item.affiliateUrl,
                          item.productUrl
                        );
                        const rowLabel = item.retailerName
                          ? translateDefault(item.retailerName)
                          : t('guides.checkRetailer');
                        return (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td
                              className="p-3 font-semibold text-slate-900 dark:text-white text-left"
                              dir={lang === 'ar' ? 'ltr' : undefined}
                              lang={lang === 'ar' ? 'en' : undefined}
                            >
                              {item.name}
                            </td>
                            <td
                              className="p-3 text-slate-600 dark:text-slate-300 text-left"
                              dir={lang === 'ar' ? 'ltr' : undefined}
                              lang={lang === 'ar' ? 'en' : undefined}
                            >
                              {item.bestFor}
                            </td>
                            <td
                              className="p-3 text-slate-600 dark:text-slate-400 text-left"
                              dir={lang === 'ar' ? 'ltr' : undefined}
                              lang={lang === 'ar' ? 'en' : undefined}
                            >
                              {item.highlights}
                            </td>
                            <td className="p-3 text-end whitespace-nowrap">
                              {resolved.url ? (
                                <div className="inline-flex flex-col items-end gap-0.5">
                                  <a
                                    href={resolved.url}
                                    target="_blank"
                                    rel={
                                      resolved.isAffiliate
                                        ? 'sponsored noopener noreferrer'
                                        : 'noopener noreferrer'
                                    }
                                    aria-label={
                                      resolved.isAffiliate
                                        ? t('product.affiliateLinkAria', {
                                            label: rowLabel,
                                            name: item.name
                                          })
                                        : t('product.standardLinkAria', {
                                            label: rowLabel,
                                            name: item.name
                                          })
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px]"
                                  >
                                    <span>{rowLabel}</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                  {resolved.isAffiliate && (
                                    <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                                      {t('product.affiliateLink')}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Footer Back Navigation inside Article */}
            <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <a
                href="/buying-guides"
                onClick={e => {
                  if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                    e.preventDefault();
                    onBackToList();
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
              >
                <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                <span>{t('guides.allGuides')}</span>
              </a>
              <span className="text-[11px] text-slate-400">
                {t('guides.footerVerifyHint')}
              </span>
            </div>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
            {t('guides.editorialResources', { count: publishedGuides.length })}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            {t('guides.pageTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-2xl">
            {t('guides.pageSubtitle')}
          </p>
        </div>
      </div>

      {publishedGuides.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-2">
          <BookOpen className="w-8 h-8 mx-auto text-slate-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {t('guides.emptyTitle')}
          </h2>
          <p className="text-xs text-slate-500">
            {t('guides.emptyDesc')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {publishedGuides.map((guide, idx) => {
            const theme = getGuideEditorialTheme(guide, idx);
            const ThemeIcon = theme.Icon;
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
                className="group bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col text-start"
              >
                {guide.media?.kind === 'image' && guide.media.url ? (
                  <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <img
                      src={guide.media.url}
                      alt={guide.media.alt || guide.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={e => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                ) : guide.coverImage ? (
                  <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <img
                      src={guide.coverImage}
                      alt={guide.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={e => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                ) : (
                  <div
                    className={`px-5 py-4 bg-gradient-to-r ${theme.gradient} flex items-center justify-between border-b border-slate-800/40`}
                  >
                    <div className="space-y-0.5">
                      <span className={`text-[10px] font-mono uppercase tracking-wider font-bold ${theme.accentText}`}>
                        {t('home.guideNumberPrefix', { num: theme.indexLabel })}
                      </span>
                      <p className="text-[11px] text-slate-300 font-medium">
                        {translateDefault(guide.category || theme.kicker)}
                      </p>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center">
                      <ThemeIcon className={`w-4 h-4 ${theme.accentText}`} />
                    </div>
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {translateDefault(guide.category || 'Buying Guides')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">
                        {new Date(guide.updatedAt || guide.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div
                      dir={lang === 'ar' ? 'ltr' : undefined}
                      lang={lang === 'ar' ? 'en' : undefined}
                      className="space-y-2 text-left"
                    >
                      <h2 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                        {guide.title}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                        {guide.summary}
                      </p>
                    </div>
                  </div>

                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                    <span>{t('home.readGuide')}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
};
