import React, { useState } from 'react';
import { Product, Currency } from '../types';
import { formatPrice, calculateDiscountPercent } from '../utils/format';
import { storeService } from '../services/storeService';
import { resolveOutboundMerchantUrl } from '../utils/urlAndMedia';
import { useLanguage } from '../context/LanguageContext';
import { Star, ExternalLink, Eye, Headphones } from 'lucide-react';
import { BEST_SELLER_TAG, DEAL_TAG, TRENDING_TAG, hasTag, displayCategoryName } from '../utils/productOrder';

interface ProductCardProps {
  product: Product;
  currency: Currency;
  usdRate: number;
  onSelect: (productId: string) => void;
  /** default = full card, compact = small homepage tile, list = mobile category row */
  variant?: 'default' | 'compact' | 'list';
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  currency,
  usdRate,
  onSelect,
  variant = 'default'
}) => {
  const { t, translateDefault } = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);

  const isAmazonWithoutAuthorizedPrice =
    product.affiliatePlatform === 'Amazon' && !product.hasAuthorizedPrice;

  const showPriceInfo =
    !isAmazonWithoutAuthorizedPrice && product.price > 0;

  const discountPercent = showPriceInfo
    ? calculateDiscountPercent(product.price, product.discountPrice)
    : 0;

  const { url: targetUrl, isAffiliate } = resolveOutboundMerchantUrl(
    product.affiliateUrl,
    product.productUrl
  );

  const productHref = `/product/${encodeURIComponent(product.slug || product.id)}`;

  const handleOutboundClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (targetUrl) {
      storeService.recordAffiliateClick(product.id);
    }
  };

  const getPlatformStyle = () => {
    switch (product.affiliatePlatform) {
      case 'Amazon':
        return 'bg-amber-500 hover:bg-amber-600 text-slate-950';
      case 'Noon':
        return 'bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-bold';
      case 'Jarir':
        return 'bg-rose-600 hover:bg-rose-700 text-white';
      default:
        return 'bg-emerald-600 hover:bg-emerald-700 text-white';
    }
  };

  const getPlatformLabel = () => {
    if (product.ctaLabel?.trim()) {
      return translateDefault(product.ctaLabel.trim());
    }
    if (!targetUrl) {
      return t('product.viewDetails');
    }
    if (product.affiliatePlatform === 'Amazon') {
      return t('product.checkAmazonSa');
    }
    if (product.affiliatePlatform === 'Noon') {
      return t('product.viewOnNoon');
    }
    return t('product.viewOnPlatform', { platform: translateDefault(product.affiliatePlatform) });
  };

  const showRating =
    Boolean(product.hasVerifiedRating) &&
    product.rating > 0 &&
    product.reviewCount > 0;

  const primaryImage =
    product.images && product.images[0]
      ? product.images[0].replace('/src/assets/images/', '/images/')
      : '/images/wireless-headphones-neutral.svg';

  const isBestSeller = hasTag(product, BEST_SELLER_TAG);
  const isDeal = hasTag(product, DEAL_TAG);
  const isTrending = hasTag(product, TRENDING_TAG);

  // One-line Amazon rating (only when "Show rating" is ticked in Admin).
  const formatCount = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n));
  const renderRatingLine = (size: 'sm' | 'md') => {
    if (!showRating) return null;
    const full = Math.round(product.rating);
    return (
      <div className={`flex items-center gap-1 ${size === 'sm' ? 'text-[10px]' : 'text-[11px]'} leading-none`}>
        <span className="text-amber-400 tracking-tight">
          {'★'.repeat(full)}
          <span className="text-slate-300 dark:text-slate-600">{'★'.repeat(Math.max(0, 5 - full))}</span>
        </span>
        <span className="font-semibold text-slate-700 dark:text-slate-300">{product.rating.toFixed(1)}</span>
        <span className="text-slate-400">({formatCount(product.reviewCount)})</span>
      </div>
    );
  };

  const renderTrending = (size: 'sm' | 'md') =>
    isTrending ? (
      <span
        className={`absolute z-10 bg-slate-950/85 text-orange-300 font-bold ${
          size === 'sm'
            ? 'top-1.5 end-1.5 text-[8.5px] px-1 py-0.5 rounded'
            : 'bottom-1.5 end-1.5 text-[10px] px-1.5 py-0.5 rounded-md'
        }`}
      >
        🔥 Trending
      </span>
    ) : null;
  const categoryLabel = translateDefault(displayCategoryName(product.category, product.categorySlug));

  const openProduct = (e: React.MouseEvent) => {
    if (!e.metaKey && !e.ctrlKey && e.button === 0) {
      e.preventDefault();
      onSelect(product.slug || product.id);
    }
  };

  // Red discount badge (real % when an authorized price exists, otherwise the admin "Deal" flag).
  const renderDealBadge = (size: 'sm' | 'md') => {
    const cls =
      size === 'sm'
        ? 'text-[10px] px-1.5 py-0.5 rounded-md'
        : 'text-xs px-2 py-0.5 rounded-md';
    if (discountPercent > 0) {
      return (
        <span className={`absolute top-1.5 start-1.5 z-10 bg-red-600 text-white font-extrabold shadow ${cls}`}>
          -{discountPercent}%
        </span>
      );
    }
    if (isDeal) {
      return (
        <span className={`absolute top-1.5 start-1.5 z-10 bg-red-600 text-white font-extrabold shadow ${cls}`}>
          Deal · عرض
        </span>
      );
    }
    return null;
  };

  const renderBestSeller = (size: 'sm' | 'md') =>
    isBestSeller ? (
      <span
        className={`absolute bottom-1.5 start-1.5 z-10 bg-amber-400 text-slate-950 font-bold shadow ${
          size === 'sm' ? 'text-[9px] px-1.5 py-0.5 rounded' : 'text-[10px] px-2 py-0.5 rounded-md'
        }`}
      >
        ★ Best Seller
      </span>
    ) : null;

  const renderImage = (imgClass: string) =>
    !imgFailed ? (
      <img
        src={primaryImage}
        alt={product.name}
        loading="lazy"
        referrerPolicy="no-referrer"
        className={imgClass}
        onError={() => setImgFailed(true)}
      />
    ) : (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
        <Headphones className="w-7 h-7 text-emerald-400" />
      </div>
    );

  const renderPriceLine = (big: boolean) =>
    showPriceInfo ? (
      <div className="flex items-baseline gap-1 flex-wrap">
        <span className={`${big ? 'text-base' : 'text-[12px]'} font-extrabold tabular-nums text-slate-900 dark:text-white`}>
          {formatPrice(product.discountPrice || product.price, currency, usdRate)}
        </span>
        {product.discountPrice ? (
          <span className={`${big ? 'text-xs' : 'text-[10px]'} line-through text-slate-400 tabular-nums`}>
            {formatPrice(product.price, currency, usdRate)}
          </span>
        ) : null}
      </div>
    ) : (
      <p className={`${big ? 'text-xs' : 'text-[10px]'} font-semibold text-emerald-600 dark:text-emerald-400`}>
        {product.affiliatePlatform === 'Amazon' ? 'Price on Amazon.sa' : t('product.checkRetailer')}
      </p>
    );

  if (variant === 'compact') {
    return (
      <a
        href={productHref}
        onClick={openProduct}
        className="group flex flex-col bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800/80 overflow-hidden hover:shadow-md hover:border-emerald-500 transition-all text-start"
      >
        <div className="relative aspect-square w-full bg-white overflow-hidden">
          {renderImage('w-full h-full object-contain p-1 group-hover:scale-105 transition-transform duration-300')}
          {renderDealBadge('sm')}
          {renderBestSeller('sm')}
        </div>
        <div className="p-1.5 sm:p-2 flex flex-col gap-1 flex-1">
          <h3 className="text-[11px] sm:text-xs font-semibold leading-snug text-slate-900 dark:text-white line-clamp-2 min-h-[2.5em]">
            {product.name}
          </h3>
          {renderRatingLine('sm')}
          {isTrending && <p className="text-[9.5px] font-bold text-orange-400 leading-none">🔥 Trending in KSA</p>}
          {renderPriceLine(false)}
        </div>
      </a>
    );
  }

  if (variant === 'list') {
    return (
      <div
        onClick={() => onSelect(product.slug || product.id)}
        className="flex gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800/80 p-2.5 cursor-pointer text-start"
      >
        <a
          href={productHref}
          onClick={openProduct}
          className="relative w-[118px] h-[118px] shrink-0 rounded-xl bg-white overflow-hidden block border border-slate-100 dark:border-slate-800"
        >
          {renderImage('w-full h-full object-contain p-1')}
          {renderDealBadge('md')}
          {renderBestSeller('sm')}
        </a>
        <div className="flex-1 min-w-0 flex flex-col">
          <h3 className="text-[13px] font-semibold leading-snug text-slate-900 dark:text-white line-clamp-2">
            <a href={productHref} onClick={openProduct}>
              {product.name}
            </a>
          </h3>
          {showRating ? (
            <div className="mt-1">{renderRatingLine('md')}</div>
          ) : (
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{categoryLabel}</p>
          )}
          {isTrending && <p className="text-[10px] font-bold text-orange-400 mt-0.5">🔥 Trending in KSA</p>}
          <div className="mt-1">{renderPriceLine(true)}</div>
          {targetUrl ? (
            <a
              href={targetUrl}
              target="_blank"
              rel={isAffiliate ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
              onClick={handleOutboundClick}
              className={`mt-auto px-3 py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm ${getPlatformStyle()}`}
            >
              <span>{getPlatformLabel()}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span className="mt-auto text-xs font-semibold text-emerald-600">{t('product.viewDetails')}</span>
          )}
          {targetUrl && isAffiliate && (
            <span className="text-[9px] text-slate-400 text-center mt-0.5">Affiliate link · رابط تسويقي</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => onSelect(product.slug || product.id)}
      className="group flex flex-col bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800/80 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer text-start"
    >
      {/* Product Image Stage */}
      <a
        href={productHref}
        onClick={e => {
          if (!e.metaKey && !e.ctrlKey && e.button === 0) {
            e.preventDefault();
            onSelect(product.slug || product.id);
          }
        }}
        className="relative aspect-[4/3] w-full bg-slate-900 dark:bg-slate-800/60 overflow-hidden block"
      >
        {!imgFailed ? (
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain object-center bg-white group-hover:scale-105 transition-transform duration-300"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-900 to-slate-800 text-slate-300 p-4">
            <Headphones className="w-10 h-10 text-emerald-400" />
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 text-center">
              {translateDefault(displayCategoryName(product.category, product.categorySlug))}
            </span>
          </div>
        )}

        {/* Discount / Deal and Best Seller badges */}
        {renderDealBadge('md')}
        {renderBestSeller('md')}
        {renderTrending('md')}

        {/* Store tag on top end */}
        <span className="absolute top-2.5 end-2.5 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-mono font-semibold px-2 py-0.5 rounded">
          {product.affiliatePlatform}
        </span>

        {/* Quick View Hover Overlay */}
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
          <span className="bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white px-3 py-1.5 rounded-lg text-xs font-medium shadow-md flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            {t('product.overviewSpecs')}
          </span>
        </div>
      </a>

      {/* Card Content & Metadata */}
      <div className="p-4 flex flex-col flex-1 justify-between">
        <div>
          {/* Clean Metadata */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="truncate">{categoryLabel}</span>
            {showRating && (
              <>
                <span aria-hidden="true">·</span>
                <span className="flex items-center gap-0.5 text-amber-500 font-medium">
                  <Star className="w-3 h-3 fill-amber-400 stroke-amber-400" />
                  {product.rating}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">({product.reviewCount})</span>
              </>
            )}
          </div>

          {/* Product Title */}
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
            <a
              href={productHref}
              onClick={e => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onSelect(product.slug || product.id);
                }
              }}
            >
              {product.name}
            </a>
          </h3>

          {/* Optional Promo code */}
          {product.affiliateCoupon && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-mono mt-1 truncate">
              {product.affiliateCoupon}
            </p>
          )}
        </div>

        {/* Price & Retailer Outbound Button */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            {showPriceInfo ? (
              <>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatPrice(product.discountPrice || product.price, currency, usdRate)}
                  </span>
                  {product.discountPrice && (
                    <span className="text-xs line-through text-slate-400 font-mono tabular-nums">
                      {formatPrice(product.price, currency, usdRate)}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-400">
                  {t('product.listedOn', { platform: translateDefault(product.affiliatePlatform) })}
                </p>
              </>
            ) : (
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {product.affiliatePlatform === 'Amazon'
                    ? t('product.priceOnAmazonSa')
                    : t('product.checkRetailer')}
                </p>
                <p className="text-[10px] text-slate-400">{t('product.availabilityMerchant')}</p>
              </div>
            )}
          </div>

          {/* Direct Product / Optional Affiliate Link Button */}
          {targetUrl && (
            <div className="flex flex-col items-end gap-1 shrink-0">
              <a
                href={targetUrl}
                target="_blank"
                rel={isAffiliate ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
                onClick={handleOutboundClick}
                aria-label={
                  isAffiliate
                    ? t('product.affiliateLinkAria', {
                        label: getPlatformLabel(),
                        name: product.name
                      })
                    : t('product.standardLinkAria', {
                        label: getPlatformLabel(),
                        name: product.name
                      })
                }
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer ${getPlatformStyle()}`}
                title={getPlatformLabel()}
              >
                <span>{getPlatformLabel()}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {isAffiliate && (
                <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                  {t('product.affiliateLink')}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
