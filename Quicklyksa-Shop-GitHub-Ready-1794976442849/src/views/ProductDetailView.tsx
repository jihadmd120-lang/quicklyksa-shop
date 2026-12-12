import React, { useState } from 'react';
import { Product, Currency, StoreSettings, Review } from '../types';
import { formatPrice, calculateDiscountPercent } from '../utils/format';
import { sanitizePublicUrl, resolveOutboundMerchantUrl } from '../utils/urlAndMedia';
import { MediaRenderer } from '../components/MediaRenderer';
import { storeService } from '../services/storeService';
import { useLanguage } from '../context/LanguageContext';
import { displayCategoryName, compareByDisplayOrder } from '../utils/productOrder';
import { ProductCard } from '../components/ProductCard';
import {
  Star,
  ArrowLeft,
  Check,
  Share2,
  ExternalLink,
  Tag,
  Info,
  Film
} from 'lucide-react';

interface ProductDetailViewProps {
  product: Product;
  allProducts: Product[];
  currency: Currency;
  settings: StoreSettings;
  reviews: Review[];
  onBack: () => void;
  onSelectProduct: (productId: string) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  allProducts,
  currency,
  settings,
  reviews,
  onBack,
  onSelectProduct
}) => {
  const { lang, t, translateDefault } = useLanguage();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<'specs' | 'reviews'>('specs');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReviewName, setNewReviewName] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [copiedNotification, setCopiedNotification] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState(false);

  const productReviews = reviews.filter(r => r.productId === product.id);
  const isAmazonWithoutAuthorizedPrice =
    product.affiliatePlatform === 'Amazon' && !product.hasAuthorizedPrice;
  const showPriceInfo = !isAmazonWithoutAuthorizedPrice && product.price > 0;
  const discountPercent = showPriceInfo
    ? calculateDiscountPercent(product.price, product.discountPrice)
    : 0;

  const primaryResolution = resolveOutboundMerchantUrl(
    product.affiliateUrl,
    product.productUrl
  );
  const secondaryResolution = resolveOutboundMerchantUrl(
    product.secondaryAffiliateUrl,
    product.secondaryProductUrl
  );
  const primaryCtaText = product.ctaLabel?.trim()
    ? translateDefault(product.ctaLabel.trim())
    : product.affiliatePlatform === 'Amazon'
    ? t('product.checkAmazonSa')
    : product.affiliatePlatform === 'Noon'
    ? t('product.viewListingNoon')
    : t('product.viewListingPlatform', { platform: translateDefault(product.affiliatePlatform) });
  const secondaryCtaText = product.secondaryCtaLabel?.trim()
    ? translateDefault(product.secondaryCtaLabel.trim())
    : t('product.compareOn', {
        platform:
          product.secondaryPlatform === 'Amazon'
            ? 'Amazon.sa'
            : product.secondaryPlatform || 'Retailer'
      });

  const showRating =
    Boolean(product.hasVerifiedRating) &&
    product.rating > 0 &&
    productReviews.length > 0;

  // "You may also like": same category first, then other products, so visitors keep browsing.
  const otherPublished = allProducts.filter(p => p.isPublished && p.id !== product.id).sort(compareByDisplayOrder);
  const relatedProducts = [
    ...otherPublished.filter(p => p.categorySlug === product.categorySlug),
    ...otherPublished.filter(p => p.categorySlug !== product.categorySlug)
  ].slice(0, 6);

  const shareUrl = typeof window !== 'undefined' ? window.location.href.split('?')[0] : '';
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${product.name}\n${shareUrl}`)}`;

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewName.trim() || !newReviewComment.trim()) return;

    storeService.addReview({
      productId: product.id,
      userName: newReviewName.trim(),
      rating: newReviewRating,
      comment: newReviewComment.trim(),
      verifiedPurchase: false
    });

    setNewReviewName('');
    setNewReviewComment('');
    setShowReviewForm(false);
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2000);
  };

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCoupon(true);
    setTimeout(() => setCopiedCoupon(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Back Button & Share */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t('product.backToCatalog')}</span>
        </button>

        <button
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{copiedNotification ? t('product.linkCopied') : t('product.share')}</span>
        </button>
      </div>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Sticky Image / Video Gallery */}
        <div className="lg:col-span-7 space-y-4">
          {selectedImageIndex === -1 && product.video?.url ? (
            <div className="w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800">
              <MediaRenderer
                media={{ ...product.video, kind: 'video' }}
                alt={`${product.name} video`}
                aspectClassName="aspect-[4/3]"
              />
            </div>
          ) : (
            <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-900 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 relative">
              <img
                src={
                  (
                    product.images[selectedImageIndex] ||
                    product.images[0] ||
                    '/images/wireless-headphones-neutral.svg'
                  ).replace('/src/assets/images/', '/images/')
                }
                alt={product.imageAlts?.[selectedImageIndex] || product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
                onError={e => {
                  const target = e.currentTarget;
                  target.onerror = null;
                  target.src = '/images/wireless-headphones-neutral.svg';
                }}
              />
              {discountPercent > 0 && (
                <span className="absolute top-4 start-4 bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded shadow-md">
                  {t('product.savePercent', { percent: discountPercent })}
                </span>
              )}
            </div>
          )}

          {(product.images.length > 1 || Boolean(product.video?.url)) && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                    selectedImageIndex === idx
                      ? 'border-emerald-600 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl.replace('/src/assets/images/', '/images/')}
                    alt={product.imageAlts?.[idx] || `View ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={e => {
                      const target = e.currentTarget;
                      target.onerror = null;
                      target.src = '/images/wireless-headphones-neutral.svg';
                    }}
                  />
                </button>
              ))}
              {product.video?.url && (
                <button
                  type="button"
                  onClick={() => setSelectedImageIndex(-1)}
                  className={`relative w-24 h-20 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer bg-slate-900 text-white flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                    selectedImageIndex === -1
                      ? 'border-emerald-500 shadow-md'
                      : 'border-slate-700 opacity-80 hover:opacity-100'
                  }`}
                >
                  <Film className="w-5 h-5 text-emerald-400" />
                  <span>{t('product.video')}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Product Conversion & Retailer Link Module */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span className="font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                {translateDefault(displayCategoryName(product.category, product.categorySlug))}
              </span>
              {showRating && (
                <>
                  <span>·</span>
                  <div className="flex items-center gap-1 text-amber-500">
                    <Star className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400" />
                    <span className="font-bold">{product.rating}</span>
                    <span className="text-slate-400">
                      {t('product.reviewsCount', { count: productReviews.length })}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div dir={lang === 'ar' ? 'ltr' : undefined} lang={lang === 'ar' ? 'en' : undefined}>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight text-left rtl:text-left">
                {product.name}
              </h1>

              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2.5 leading-relaxed text-left rtl:text-left">
                {product.shortDescription || product.description}
              </p>
            </div>
          </div>

          {/* Pricing Box */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-100 dark:border-slate-800 flex items-baseline justify-between">
            {showPriceInfo ? (
              <>
                <div>
                  <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatPrice(product.discountPrice || product.price, currency, settings.usdToSarRate)}
                  </span>
                  {product.discountPrice && (
                    <span className="ms-3 text-sm line-through text-slate-400 font-mono tabular-nums">
                      {formatPrice(product.price, currency, settings.usdToSarRate)}
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500 font-mono">
                  {product.affiliatePlatform}
                </span>
              </>
            ) : (
              <div className="w-full flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {product.affiliatePlatform === 'Amazon'
                    ? t('product.checkAmazonSa')
                    : t('product.checkPriceOnPlatform', {
                        platform: translateDefault(product.affiliatePlatform)
                      })}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {t('product.merchantListing')}
                </span>
              </div>
            )}
          </div>

          {/* Coupon Code (if entered by admin) */}
          {product.affiliateCoupon && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
                <Tag className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-semibold">{product.affiliateCoupon}</span>
              </div>
              <button
                onClick={() => handleCopyCoupon(product.affiliateCoupon!)}
                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-mono font-bold text-[11px] cursor-pointer"
              >
                {copiedCoupon ? t('product.copied') : t('product.copy')}
              </button>
            </div>
          )}

          {/* Outbound Retailer / Optional Affiliate Buttons */}
          <div className="space-y-3 pt-2">
            {primaryResolution.url && (
              <div className="space-y-1.5">
                <a
                  href={primaryResolution.url}
                  target="_blank"
                  rel={
                    primaryResolution.isAffiliate
                      ? 'sponsored noopener noreferrer'
                      : 'noopener noreferrer'
                  }
                  aria-label={
                    primaryResolution.isAffiliate
                      ? t('product.affiliateLinkAria', { label: primaryCtaText, name: product.name })
                      : t('product.standardLinkAria', { label: primaryCtaText, name: product.name })
                  }
                  onClick={() => storeService.recordAffiliateClick(product.id)}
                  className={`w-full py-4 px-6 rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    product.affiliatePlatform === 'Amazon'
                      ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/20'
                      : product.affiliatePlatform === 'Noon'
                      ? 'bg-yellow-400 hover:bg-yellow-500 text-slate-950 shadow-yellow-500/20'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  <span>{primaryCtaText}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                {primaryResolution.isAffiliate && (
                  <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400 text-center">
                    {t('product.affiliateBannerDetail')}
                  </p>
                )}
              </div>
            )}

            {/* Share with friends on WhatsApp */}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-6 rounded-xl font-bold text-sm bg-[#25D366] hover:bg-[#1ebe5b] text-white flex items-center justify-center gap-2"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
              </svg>
              <span>Share on WhatsApp</span>
            </a>

            {/* Secondary store comparison button (if available) */}
            {secondaryResolution.url && (
              <div className="space-y-1">
                <a
                  href={secondaryResolution.url}
                  target="_blank"
                  rel={
                    secondaryResolution.isAffiliate
                      ? 'sponsored noopener noreferrer'
                      : 'noopener noreferrer'
                  }
                  aria-label={
                    secondaryResolution.isAffiliate
                      ? t('product.affiliateLinkAria', {
                          label: secondaryCtaText,
                          name: product.name
                        })
                      : t('product.standardLinkAria', {
                          label: secondaryCtaText,
                          name: product.name
                        })
                  }
                  onClick={() => storeService.recordAffiliateClick(product.id)}
                  className="w-full py-3 px-6 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-xs text-slate-800 dark:text-slate-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{secondaryCtaText}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {secondaryResolution.isAffiliate && (
                  <p className="text-[10px] font-medium text-amber-700 dark:text-amber-400 text-center">
                    {t('product.affiliateLink')}
                  </p>
                )}
              </div>
            )}

            {/* Extra Labeled Links */}
            {(product.extraLinks || [])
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
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-emerald-500 font-medium text-xs text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-between gap-2"
                  >
                    <span>{translateDefault(extra.label)}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </a>
                );
              })}
          </div>

          {/* Neutral Affiliate Disclosure callout */}
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-2">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p>{t('product.merchantNotice')}</p>
          </div>
        </div>
      </div>

      {/* Details & Specs Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
        <div className="flex gap-6 border-b border-slate-200 dark:border-slate-800 pb-4">
          <button
            onClick={() => setActiveTab('specs')}
            className={`text-sm font-bold pb-2 -mb-4 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'specs'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t('product.tabSpecs')}
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`text-sm font-bold pb-2 -mb-4 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'reviews'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t('product.tabComments', { count: productReviews.length })}
          </button>
        </div>

        <div className="pt-6">
          {activeTab === 'specs' ? (
            <div
              className="space-y-6"
              dir={lang === 'ar' ? 'ltr' : undefined}
              lang={lang === 'ar' ? 'en' : undefined}
            >
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed text-left">
                {product.description}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {Object.entries(product.specs || {}).map(([key, value]) => (
                  <div
                    key={key}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex justify-between text-xs"
                  >
                    <span className="font-semibold text-slate-500 dark:text-slate-400">{key}</span>
                    <span className="text-slate-900 dark:text-white font-medium text-right">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {t('product.commentsTitle')}
                  </h3>
                  <p className="text-xs text-slate-500">{t('product.commentsSubtitle')}</p>
                </div>
                <button
                  onClick={() => setShowReviewForm(!showReviewForm)}
                  className="px-4 py-2 bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {showReviewForm ? t('product.cancel') : t('product.writeComment')}
                </button>
              </div>

              {showReviewForm && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4"
                >
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    {t('product.addCommentHeading')}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('product.yourName')}
                      </label>
                      <input
                        type="text"
                        required
                        value={newReviewName}
                        onChange={e => setNewReviewName(e.target.value)}
                        placeholder={t('product.namePlaceholder')}
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('product.ratingScore')}
                      </label>
                      <select
                        value={newReviewRating}
                        onChange={e => setNewReviewRating(Number(e.target.value))}
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none"
                      >
                        <option value={5}>{t('product.rating5')}</option>
                        <option value={4}>{t('product.rating4')}</option>
                        <option value={3}>{t('product.rating3')}</option>
                        <option value={2}>{t('product.rating2')}</option>
                        <option value={1}>{t('product.rating1')}</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {t('product.yourComments')}
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={newReviewComment}
                      onChange={e => setNewReviewComment(e.target.value)}
                      placeholder={t('product.commentPlaceholder')}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    {t('product.submitComment')}
                  </button>
                </form>
              )}

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {productReviews.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    {t('product.noCommentsYet')}
                  </p>
                ) : (
                  productReviews.map(r => (
                    <div key={r.id} className="py-4 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {r.userName}
                          </span>
                          {r.verifiedPurchase && (
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
                              <Check className="w-3 h-3" />
                              {t('product.verifiedBuyer')}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono">{r.date}</span>
                      </div>
                      <div className="flex text-amber-400 text-xs">
                        {'★'.repeat(r.rating)}
                        {'☆'.repeat(5 - r.rating)}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {r.comment}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* You may also like */}
      {relatedProducts.length > 0 && (
        <div className="space-y-3 pt-6 border-t border-slate-200 dark:border-slate-800">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
            You may also like
            <span className="block text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5" lang="ar">
              قد يعجبك أيضاً
            </span>
          </h2>
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
            {relatedProducts.map(rel => (
              <ProductCard
                key={rel.id}
                product={rel}
                currency={currency}
                usdRate={settings.usdToSarRate}
                onSelect={onSelectProduct}
                variant="compact"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
