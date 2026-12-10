import React, { useState } from 'react';
import { Product, Currency } from '../types';
import { formatPrice, calculateDiscountPercent } from '../utils/format';
import { storeService } from '../services/storeService';
import { resolveOutboundMerchantUrl } from '../utils/urlAndMedia';
import { useLanguage } from '../context/LanguageContext';
import { Star, ExternalLink, Eye, Headphones } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  currency: Currency;
  usdRate: number;
  onSelect: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  currency,
  usdRate,
  onSelect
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
              {translateDefault(product.category)}
            </span>
          </div>
        )}

        {/* Discount Badge (hidden when Amazon listing lacks authorized price) */}
        {discountPercent > 0 && (
          <span className="absolute top-2.5 start-2.5 bg-rose-600 text-white text-[11px] font-bold px-2 py-0.5 rounded shadow-sm">
            {t('product.savePercent', { percent: discountPercent })}
          </span>
        )}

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
            <span className="truncate">{translateDefault(product.category)}</span>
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
