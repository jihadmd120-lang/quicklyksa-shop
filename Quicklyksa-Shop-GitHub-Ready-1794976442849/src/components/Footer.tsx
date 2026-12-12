import React, { useState } from 'react';
import { StoreSettings, ActiveView, Category, RetailerLink, FooterLinkGroup } from '../types';
import { DEFAULT_FOOTER_GROUPS, DEFAULT_SITE_BRANDING, DEFAULT_SUPPORT_EMAIL } from '../data/seedContent';
import { resolveMediaSrc, sanitizePublicUrl } from '../utils/urlAndMedia';
import { useLanguage } from '../context/LanguageContext';
import { displayCategoryName } from '../utils/productOrder';
import { MapPin, Phone, Mail, ExternalLink, Lock, Globe } from 'lucide-react';

interface FooterProps {
  settings: StoreSettings;
  categories?: Category[];
  retailerLinks?: RetailerLink[];
  publishedGuidesCount?: number;
  onNavigate: (view: ActiveView, extraId?: string) => void;
  onNavigateRoute?: (url: string) => void;
  onFilterCategory?: (slug: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  categories = [],
  retailerLinks = [],
  onNavigate,
  onNavigateRoute,
  onFilterCategory
}) => {
  const { lang, t, translateDefault } = useLanguage();
  const [logoFailed, setLogoFailed] = useState(false);

  const visibleBadges = (settings.footerBadges || []).filter(
    b => b.isVisible && b.title.trim()
  );

  const visibleContacts = (settings.contactDetails || []).filter(
    c => c.isVisible && c.value.trim()
  );

  const visibleFooterPromos = (settings.promoTexts || []).filter(
    p => p.location === 'footer' && p.isVisible && p.text.trim()
  );

  const publishedRetailers = retailerLinks.filter(
    r => r.isPublished && (r.affiliateUrl?.trim() || r.url?.trim())
  );

  const configuredSocials = (settings.socialLinks || []).filter(
    s => s.isVisible && s.label.trim() && sanitizePublicUrl(s.url)
  );
  // Always show the Quicklyksa Facebook Page unless a Facebook link is already set in admin.
  const FACEBOOK_PAGE_URL = 'https://www.facebook.com/profile.php?id=61597560446146';
  const visibleSocials = configuredSocials.some(s => /facebook\.com/i.test(s.url))
    ? configuredSocials
    : [
        { id: 'social-facebook-default', label: 'Facebook', url: FACEBOOK_PAGE_URL, isVisible: true },
        ...configuredSocials
      ];

  const supportEmail = settings.supportEmail?.trim() || DEFAULT_SUPPORT_EMAIL;
  const hidden = settings.hiddenFields || {};
  const logoSrc = !hidden.logoUrl && settings.logoUrl ? resolveMediaSrc(settings.logoUrl) : '';

  const configuredGroups: FooterLinkGroup[] =
    settings.footerGroups && settings.footerGroups.length > 0
      ? settings.footerGroups
      : DEFAULT_FOOTER_GROUPS;

  const visibleGroups = [...configuredGroups]
    .filter(g => g.isVisible && g.title.trim())
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const visibleCategories = categories.filter(c => c.isPublished !== false);

  const handleLinkClick = (e: React.MouseEvent, view: ActiveView, extraId?: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(view, extraId);
  };

  const handleConfiguredLinkClick = (
    e: React.MouseEvent,
    url: string,
    targetType: 'route' | 'external' | 'mailto',
    openInNewTab?: boolean
  ) => {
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

  const getBadgeToneClass = (tone?: string) => {
    switch (tone) {
      case 'emerald':
        return 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300';
      case 'indigo':
        return 'bg-indigo-950/60 border-indigo-700/60 text-indigo-300';
      case 'amber':
        return 'bg-amber-950/60 border-amber-700/60 text-amber-300';
      default:
        return 'bg-slate-800 border-slate-700 text-slate-300';
    }
  };

  const copyrightDisplay =
    !hidden.copyrightText &&
    (settings.copyrightText?.trim() ||
      `© ${new Date().getFullYear()} ${settings.storeName || DEFAULT_SITE_BRANDING.storeName}.`);

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 transition-colors">
      {/* Optional Dynamic Footer Promo Text Strip */}
      {visibleFooterPromos.length > 0 && (
        <div className="border-b border-slate-800/80 bg-slate-950/80 py-3 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-4 text-xs text-slate-300">
            {visibleFooterPromos.map(promo => (
              <span key={promo.id}>{promo.text}</span>
            ))}
          </div>
        </div>
      )}

      {/* Main Footer Directory */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
        {/* Brand Information */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center gap-2">
            {logoSrc && !logoFailed ? (
              <img
                src={logoSrc}
                alt={settings.logoAlt || settings.storeName}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-8 h-8 rounded-lg object-contain bg-slate-800 border border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-base shrink-0">
                {(settings.storeName || 'Q').trim().charAt(0).toUpperCase() || 'Q'}
              </div>
            )}
            <span className="text-lg font-bold text-white tracking-tight">
              {settings.storeName || DEFAULT_SITE_BRANDING.storeName}
            </span>
          </div>
          {/* old gadget-directory tagline is no longer shown */}
          {!hidden.tagline && settings.tagline?.trim() && !/gadget/i.test(settings.tagline) && (
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              {translateDefault(settings.tagline)}
            </p>
          )}

          {/* Direct Support Email & Dynamic Contact Details */}
          <div className="pt-2 space-y-1.5 text-xs text-slate-400">
            {!hidden.supportEmail && supportEmail && (
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <a
                  href={`mailto:${supportEmail}`}
                  className="text-emerald-400 hover:text-emerald-300 hover:underline font-medium"
                >
                  {supportEmail}
                </a>
              </div>
            )}

            {visibleContacts.map(item => (
              <div key={item.id} className="flex items-center gap-2">
                {item.type === 'phone' ? (
                  <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : item.type === 'email' ? (
                  <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : item.type === 'address' ? (
                  <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
                {item.type === 'email' ? (
                  <a
                    href={`mailto:${item.value}`}
                    className="hover:text-emerald-400 hover:underline"
                  >
                    {item.label ? `${item.label}: ` : ''}
                    {item.value}
                  </a>
                ) : item.type === 'link' && sanitizePublicUrl(item.value) ? (
                  <a
                    href={sanitizePublicUrl(item.value)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-emerald-400 hover:underline"
                  >
                    {item.label || item.value}
                  </a>
                ) : (
                  <span>
                    {item.label ? `${item.label}: ` : ''}
                    {item.value}
                  </span>
                )}
              </div>
            ))}

            {!hidden.supportPhone && settings.supportPhone?.trim() && (
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{settings.supportPhone}</span>
              </div>
            )}

            {!hidden.address && settings.address?.trim() && (
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{settings.address}</span>
              </div>
            )}
          </div>

          {/* Configurable Social Links */}
          {!hidden.socialLinks && visibleSocials.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {visibleSocials.map(social => (
                <a
                  key={social.id}
                  href={sanitizePublicUrl(social.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 transition-colors"
                >
                  <Globe className="w-3 h-3 text-emerald-400" />
                  <span>{social.label}</span>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Dynamic Categories Column */}
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
            {t('footer.categoriesHeading')}
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <a
                href="/shop"
                onClick={e => {
                  onFilterCategory?.('');
                  handleLinkClick(e, 'shop');
                }}
                className="hover:text-emerald-400 transition-colors text-slate-400"
              >
                {t('footer.allProducts')}
              </a>
            </li>
            {/* Only Winter Essentials is listed for now; other categories are hidden. */}
            {visibleCategories.filter(cat => cat.slug === 'winter-essentials').map(cat => (
              <li key={cat.id}>
                <a
                  href={`/shop/${encodeURIComponent(cat.slug)}`}
                  onClick={e => {
                    onFilterCategory?.(cat.slug);
                    handleLinkClick(e, 'shop', cat.slug);
                  }}
                  className="hover:text-emerald-400 transition-colors text-slate-400"
                >
                  {translateDefault(displayCategoryName(cat.name, cat.slug))}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Configurable Footer Link Groups */}
        {visibleGroups.map((group, groupIdx) => {
          const activeLinks = [...(group.links || [])]
            .filter(l => l.isVisible && l.label.trim() && sanitizePublicUrl(l.url))
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          return (
            <div key={group.id}>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
                {translateDefault(group.title)}
              </h4>
              <ul className="space-y-2 text-xs">
                {activeLinks.map(link => {
                  const safeUrl = sanitizePublicUrl(link.url);
                  if (!safeUrl) return null;
                  const isExternal = link.targetType === 'external' || link.openInNewTab;
                  return (
                    <li key={link.id}>
                      <a
                        href={safeUrl}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                        onClick={e =>
                          handleConfiguredLinkClick(
                            e,
                            safeUrl,
                            link.targetType,
                            link.openInNewTab
                          )
                        }
                        className="hover:text-emerald-400 transition-colors text-slate-300 inline-flex items-center gap-1"
                      >
                        <span>{translateDefault(link.label)}</span>
                        {link.targetType === 'external' && <ExternalLink className="w-3 h-3" />}
                      </a>
                    </li>
                  );
                })}
                {groupIdx === 0 &&
                  publishedRetailers.map(link => {
                    const href = sanitizePublicUrl(link.affiliateUrl?.trim() || link.url);
                    if (!href) return null;
                    return (
                      <li key={link.id}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-emerald-400 transition-colors text-slate-400 flex items-center gap-1"
                        >
                          <span>{translateDefault(link.label)}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </li>
                    );
                  })}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Footer Bottom Bar */}
      <div className="border-t border-slate-800 bg-black/40 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {copyrightDisplay && (
                <p className="text-xs text-slate-500">{copyrightDisplay}</p>
              )}
              <button
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                title="Staff Portal (Ctrl+Shift+A)"
              >
                <Lock className="w-3 h-3" />
                <span>{t('footer.staffLogin')}</span>
              </button>
            </div>

            {/* Dynamic Footer Badges */}
            {visibleBadges.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
                {visibleBadges.map(badge => (
                  <span
                    key={badge.id}
                    className={`px-2.5 py-1 border text-[10px] font-bold rounded ${getBadgeToneClass(badge.tone)}`}
                  >
                    {translateDefault(badge.title)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {(settings.affiliateDisclosure?.trim() ||
            (settings.amazonAssociateEnrolled && settings.amazonAssociateStatement?.trim())) && (
            <p className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-800/60 pt-3">
              <strong>{t('footer.disclosureLabel')}</strong>{' '}
              <span dir="ltr" lang="en">
                {settings.affiliateDisclosure}
                {settings.amazonAssociateEnrolled && settings.amazonAssociateStatement?.trim()
                  ? ` ${settings.amazonAssociateStatement.trim()}`
                  : ''}
              </span>
            </p>
          )}
        </div>
      </div>
    </footer>
  );
};
