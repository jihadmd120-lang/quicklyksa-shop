import React, { useEffect, useRef } from 'react';
import { AdSlot, AdPlacement } from '../types';
import { storeService } from '../services/storeService';
import { sanitizeBannerHtml, sanitizePublicUrl } from '../utils/urlAndMedia';
import { MediaRenderer } from './MediaRenderer';
import { useLanguage } from '../context/LanguageContext';
import { ExternalLink, Sparkles } from 'lucide-react';

interface AdContainerProps {
  placement: AdPlacement;
  ads: AdSlot[];
  isAdmin?: boolean;
  onOpenAdminAds?: () => void;
  className?: string;
}

export const AdContainer: React.FC<AdContainerProps> = ({
  placement,
  ads,
  isAdmin = false,
  onOpenAdminAds,
  className = ''
}) => {
  const { t, translateDefault } = useLanguage();
  const activeAd = ads.find(a => a.placement === placement && a.isActive);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasTrackedImpression = useRef(false);

  const safeTargetUrl = activeAd ? sanitizePublicUrl(activeAd.targetUrl) : '';
  const hasMedia = Boolean(
    activeAd && (activeAd.media?.url?.trim() || activeAd.imageUrl?.trim())
  );

  const hasValidContent = Boolean(
    activeAd &&
      ((activeAd.type === 'adsense' && activeAd.scriptCode?.trim()) ||
        (activeAd.type === 'banner' &&
          (safeTargetUrl || hasMedia || activeAd.title?.trim())))
  );

  useEffect(() => {
    if (activeAd && hasValidContent && !hasTrackedImpression.current) {
      storeService.recordAdImpression(activeAd.id);
      hasTrackedImpression.current = true;
    }
  }, [activeAd, hasValidContent]);

  // Hide empty or unpublished ad slots from public visitors
  if (!activeAd || !hasValidContent) return null;

  const handleAdClick = () => {
    storeService.recordAdClick(activeAd.id);
  };

  const getContainerStyle = () => {
    switch (placement) {
      case 'top_banner':
        return 'min-h-[70px] md:min-h-[88px] max-w-5xl mx-auto my-3';
      case 'mid_feed':
        return 'min-h-[120px] max-w-6xl mx-auto my-8';
      case 'bottom_banner':
        return 'min-h-[90px] max-w-5xl mx-auto my-6';
      case 'product_sidebar':
        return 'min-h-[250px] w-full my-4';
      default:
        return 'min-h-[80px] my-4';
    }
  };

  const isVideoAd = activeAd.media?.kind === 'video' && activeAd.media.url?.trim();
  const ctaText = activeAd.ctaText?.trim() || t('home.learnMore');

  return (
    <div
      ref={containerRef}
      className={`relative rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3 overflow-hidden transition-all text-center ${getContainerStyle()} ${className}`}
      data-ad-placement={placement}
    >
      {/* Quiet Ad Disclosure Label */}
      <div className="flex items-center justify-between gap-2 mb-1.5 px-1 text-[11px] text-slate-600 dark:text-slate-400">
        <span className="flex items-center gap-1 font-mono tracking-wider uppercase">
          <Sparkles className="w-3 h-3 text-amber-500" />
          {activeAd.badgeText ? translateDefault(activeAd.badgeText) : t('home.adFallback')}
        </span>
        {isAdmin && onOpenAdminAds && (
          <button
            onClick={onOpenAdminAds}
            className="hover:text-slate-700 dark:hover:text-slate-300 underline underline-offset-2 transition-colors cursor-pointer"
          >
            {t('home.manageAd')}
          </button>
        )}
      </div>

      {activeAd.type === 'adsense' && activeAd.scriptCode ? (
        <div
          className="w-full overflow-hidden rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-700 dark:text-slate-300"
          dangerouslySetInnerHTML={{ __html: sanitizeBannerHtml(activeAd.scriptCode) }}
        />
      ) : isVideoAd ? (
        <div className="bg-slate-900 text-white rounded-lg p-4 space-y-3 text-start">
          <MediaRenderer
            media={activeAd.media}
            alt={activeAd.title}
            aspectClassName="aspect-video max-h-64"
            className="rounded-lg overflow-hidden"
          />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm md:text-base font-bold text-white">{activeAd.title}</h4>
              {activeAd.subtitle && (
                <p className="text-xs text-slate-300 mt-0.5">{activeAd.subtitle}</p>
              )}
            </div>
            {safeTargetUrl && (
              <a
                href={safeTargetUrl}
                onClick={handleAdClick}
                target={safeTargetUrl.startsWith('/') ? undefined : '_blank'}
                rel={safeTargetUrl.startsWith('/') ? undefined : 'noopener noreferrer'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-md text-xs font-bold transition-colors shrink-0"
              >
                <span>{ctaText}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      ) : (
        <a
          href={safeTargetUrl || '#'}
          onClick={e => {
            if (!safeTargetUrl) e.preventDefault();
            else handleAdClick();
          }}
          target={safeTargetUrl && !safeTargetUrl.startsWith('/') ? '_blank' : undefined}
          rel={safeTargetUrl && !safeTargetUrl.startsWith('/') ? 'noopener noreferrer' : undefined}
          className="group block relative bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-lg p-4 shadow-sm hover:shadow transition-all"
        >
          {activeAd.media?.url || activeAd.imageUrl ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-start">
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={activeAd.media?.url || activeAd.imageUrl}
                  alt={activeAd.media?.alt || activeAd.title}
                  referrerPolicy="no-referrer"
                  className="w-20 h-14 object-cover rounded-md shrink-0 bg-slate-800"
                />
                <div className="min-w-0">
                  <h4 className="text-sm md:text-base font-bold text-white group-hover:text-amber-200 transition-colors truncate">
                    {activeAd.title}
                  </h4>
                  {activeAd.subtitle && (
                    <p className="text-xs text-slate-300 mt-0.5 line-clamp-2">
                      {activeAd.subtitle}
                    </p>
                  )}
                </div>
              </div>
              {safeTargetUrl && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-md text-xs font-medium text-white transition-colors shrink-0">
                  {ctaText}
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-start">
              <div>
                <h4 className="text-sm md:text-base font-bold text-white group-hover:text-amber-200 transition-colors">
                  {activeAd.title}
                </h4>
                {activeAd.subtitle && (
                  <p className="text-xs text-slate-300 mt-0.5">{activeAd.subtitle}</p>
                )}
              </div>
              {safeTargetUrl && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-md text-xs font-medium text-white transition-colors shrink-0">
                  {ctaText}
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
          )}
        </a>
      )}
    </div>
  );
};
