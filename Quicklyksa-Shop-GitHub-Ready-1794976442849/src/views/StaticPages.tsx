import React, { useState } from 'react';
import {
  StoreSettings,
  ActiveView,
  BuiltInPageKey,
  BuiltInPageContent,
  CustomPage
} from '../types';
import {
  DEFAULT_BUILT_IN_PAGES,
  DEFAULT_FAQ_ITEMS,
  DEFAULT_SITE_BRANDING,
  DEFAULT_SUPPORT_EMAIL
} from '../data/seedContent';
import { MediaRenderer } from '../components/MediaRenderer';
import { sanitizePublicUrl } from '../utils/urlAndMedia';
import { useLanguage } from '../context/LanguageContext';
import {
  Mail,
  Phone,
  MapPin,
  ChevronDown,
  ChevronUp,
  Info,
  AlertTriangle,
  ShieldCheck,
  Globe,
  Copy,
  Check,
  ArrowLeft,
  ArrowRight,
  ExternalLink
} from 'lucide-react';

interface StaticPagesProps {
  view: ActiveView;
  settings: StoreSettings;
  customPage?: CustomPage;
  onNavigate: (view: ActiveView) => void;
  onNavigateRoute?: (url: string) => void;
}

export const StaticPages: React.FC<StaticPagesProps> = ({
  view,
  settings,
  customPage,
  onNavigate,
  onNavigateRoute
}) => {
  const { lang, t, translateDefault } = useLanguage();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const supportEmail = settings.supportEmail?.trim() || DEFAULT_SUPPORT_EMAIL;
  const visibleContacts = (settings.contactDetails || []).filter(
    c => c.isVisible && c.value.trim()
  );
  const visibleSocials = (settings.socialLinks || []).filter(
    s => s.isVisible && s.label.trim() && sanitizePublicUrl(s.url)
  );

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(supportEmail);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const getBuiltInPage = (key: BuiltInPageKey): BuiltInPageContent => {
    const defaults = DEFAULT_BUILT_IN_PAGES[key];
    const override = settings.builtInPages?.[key];
    return {
      ...defaults,
      ...override,
      key
    };
  };

  const renderInlineContent = (text: string): React.ReactNode[] => {
    const tokenRegex = /(\[[^\]]+\]\([^)]+\)|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
    const parts = text.split(tokenRegex);
    return parts.map((part, idx) => {
      if (!part) return null;
      const mdMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (mdMatch) {
        const label = mdMatch[1];
        const rawHref = mdMatch[2].trim();
        const safeHref = sanitizePublicUrl(rawHref);
        if (!safeHref) return <React.Fragment key={idx}>{label}</React.Fragment>;
        const isInternal = safeHref.startsWith('/');
        return (
          <a
            key={idx}
            href={safeHref}
            target={isInternal ? undefined : '_blank'}
            rel={isInternal ? undefined : 'noopener noreferrer'}
            onClick={e => {
              if (
                isInternal &&
                onNavigateRoute &&
                !e.metaKey &&
                !e.ctrlKey &&
                !e.shiftKey &&
                !e.altKey &&
                e.button === 0
              ) {
                e.preventDefault();
                onNavigateRoute(safeHref);
              }
            }}
            className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
          >
            {label}
          </a>
        );
      }
      if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(part)) {
        return (
          <a
            key={idx}
            href={`mailto:${part}`}
            className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline break-all"
          >
            {part}
          </a>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const renderParagraphs = (text: string) => {
    const blocks = text
      .split(/\n{2,}/)
      .map(b => b.trim())
      .filter(Boolean);
    return (
      <div
        dir={lang === 'ar' ? 'ltr' : undefined}
        lang={lang === 'ar' ? 'en' : undefined}
        className="space-y-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed text-left"
      >
        {blocks.map((block, idx) => {
          const lines = block.split('\n');
          if (lines[0].startsWith('## ')) {
            const headingText = lines[0].replace(/^##\s+/, '').trim();
            const restText = lines.slice(1).join('\n').trim();
            return (
              <div key={idx} className="space-y-2 pt-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {headingText}
                </h2>
                {restText && (
                  <p className="whitespace-pre-line">{renderInlineContent(restText)}</p>
                )}
              </div>
            );
          }
          return (
            <p key={idx} className="whitespace-pre-line">
              {renderInlineContent(block)}
            </p>
          );
        })}
      </div>
    );
  };

  const renderEnglishNotice = () =>
    lang === 'ar' && t('static.englishContentNotice') ? (
      <div className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
        {t('static.englishContentNotice')}
      </div>
    ) : null;

  const renderUnpublishedNotice = (title: string) => (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">{translateDefault(title)}</h1>
      <p className="text-xs text-slate-500 max-w-md mx-auto">
        {t('static.draftTitle')}
      </p>
      <button
        onClick={() => onNavigate('home')}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
        <span>{t('static.backHomepage')}</span>
      </button>
    </div>
  );

  const activeFaqs = (
    settings.faqItems && settings.faqItems.length > 0 ? settings.faqItems : DEFAULT_FAQ_ITEMS
  ).filter(f => f.isPublished !== false && f.question.trim());

  const hidden = settings.hiddenFields || {};

  // Custom Page route
  if (view === 'custom-page') {
    if (!customPage || !customPage.isPublished) {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          {renderUnpublishedNotice(customPage ? customPage.title : t('static.pageNotFound'))}
        </div>
      );
    }

    const ctaHref = sanitizePublicUrl(customPage.ctaUrl);
    const ctaIsExternal = Boolean(ctaHref && !ctaHref.startsWith('/'));

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <button
              onClick={() => onNavigate('home')}
              className="text-xs font-semibold text-emerald-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{t('static.backToStore', { storeName: settings.storeName })}</span>
            </button>
            <div dir={lang === 'ar' ? 'ltr' : undefined} lang={lang === 'ar' ? 'en' : undefined} className="text-left">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {customPage.title}
              </h1>
              {customPage.subtitle && (
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  {customPage.subtitle}
                </p>
              )}
            </div>
          </div>

          {customPage.media && customPage.media.url && (
            <MediaRenderer
              media={customPage.media}
              alt={customPage.title}
              className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800"
              imgClassName="w-full max-h-96 object-cover"
              aspectClassName="aspect-video"
            />
          )}

          {renderEnglishNotice()}
          {customPage.content && renderParagraphs(customPage.content)}

          {customPage.ctaText && ctaHref && (
            <div className="pt-2">
              <a
                href={ctaHref}
                target={ctaIsExternal ? '_blank' : undefined}
                rel={ctaIsExternal ? 'noopener noreferrer' : undefined}
                onClick={e => {
                  if (!ctaIsExternal && ctaHref.startsWith('/') && onNavigateRoute) {
                    e.preventDefault();
                    onNavigateRoute(ctaHref);
                  }
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <span>{translateDefault(customPage.ctaText)}</span>
                {ctaIsExternal ? <ExternalLink className="w-4 h-4" /> : <ArrowRight className="w-4 h-4 rtl:rotate-180" />}
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* 1. Affiliate Disclosure Page */}
      {view === 'affiliate-disclosure' &&
        (() => {
          const page = getBuiltInPage('affiliate-disclosure');
          if (!page.isPublished) return renderUnpublishedNotice(page.title);
          return (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 space-y-6">
              <div className="space-y-2">
                {page.eyebrow && (
                  <span className="text-xs font-bold text-amber-500 uppercase tracking-wider">
                    {translateDefault(page.eyebrow)}
                  </span>
                )}
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {translateDefault(page.title)}
                </h1>
                {page.subtitle && (
                  <p className="text-xs text-slate-500">{translateDefault(page.subtitle)}</p>
                )}
              </div>

              {renderEnglishNotice()}

              {settings.affiliateDisclosure?.trim() && (
                <div
                  dir={lang === 'ar' ? 'ltr' : undefined}
                  lang={lang === 'ar' ? 'en' : undefined}
                  className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 leading-relaxed flex items-start gap-3 text-left"
                >
                  <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1.5">
                    <p className="font-semibold">{settings.affiliateDisclosure}</p>
                    {settings.amazonAssociateEnrolled && settings.amazonAssociateStatement?.trim() && (
                      <p className="font-semibold">{settings.amazonAssociateStatement.trim()}</p>
                    )}
                  </div>
                </div>
              )}

              {renderParagraphs(page.body)}
            </div>
          );
        })()}

      {/* 2. About Us */}
      {view === 'about' &&
        (() => {
          const page = getBuiltInPage('about');
          if (!page.isPublished) return renderUnpublishedNotice(page.title);
          const aboutBody =
            settings.builtInPages?.about?.body?.trim() ||
            settings.aboutText?.trim() ||
            page.body;
          return (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 space-y-6">
              <div className="space-y-2">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                  {translateDefault(page.eyebrow || `About ${settings.storeName}`)}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {translateDefault(page.title)}
                </h1>
                {page.subtitle && (
                  <p
                    className="text-xs text-slate-500 text-left rtl:text-right"
                    dir={lang === 'ar' ? 'ltr' : undefined}
                    lang={lang === 'ar' ? 'en' : undefined}
                  >
                    {page.subtitle}
                  </p>
                )}
              </div>

              {renderEnglishNotice()}
              {renderParagraphs(aboutBody)}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <a
                  href="/buying-guides"
                  onClick={e => {
                    if (
                      !e.metaKey &&
                      !e.ctrlKey &&
                      !e.shiftKey &&
                      !e.altKey &&
                      e.button === 0
                    ) {
                      e.preventDefault();
                      onNavigate('buying-guides');
                    }
                  }}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 hover:border-emerald-500 transition-colors block"
                >
                  <h4 className="text-base font-bold text-emerald-600">
                    {t('static.aboutCardGuidesTitle')}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    {t('static.aboutCardGuidesDesc')}
                  </p>
                </a>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                  <h4 className="text-base font-bold text-emerald-600">
                    {t('static.aboutCardCheckoutTitle')}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    {t('static.aboutCardCheckoutDesc', { storeName: settings.storeName })}
                  </p>
                </div>
                <a
                  href={`mailto:${supportEmail}`}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 hover:border-emerald-500 transition-colors block"
                >
                  <h4 className="text-base font-bold text-emerald-600">
                    {t('static.aboutCardSupportTitle')}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 break-all" dir="ltr">
                    {supportEmail}
                  </p>
                </a>
              </div>
            </div>
          );
        })()}

      {/* 3. Contact Us */}
      {view === 'contact' &&
        (() => {
          const page = getBuiltInPage('contact');
          if (!page.isPublished) return renderUnpublishedNotice(page.title);
          const heading = settings.contactHeading?.trim() || page.title || DEFAULT_SITE_BRANDING.contactHeading;
          const intro = settings.contactIntro?.trim() || page.subtitle || DEFAULT_SITE_BRANDING.contactIntro;
          const supportNote =
            settings.contactSupportNote?.trim() ||
            page.body ||
            DEFAULT_SITE_BRANDING.contactSupportNote;

          return (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              <div className="md:col-span-5 bg-slate-900 text-white rounded-2xl p-7 space-y-6">
                <div>
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    {translateDefault(page.eyebrow || 'Contact')}
                  </span>
                  <h1 className="text-xl font-bold text-white mt-1">{translateDefault(heading)}</h1>
                  {intro && (
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      {translateDefault(intro)}
                    </p>
                  )}
                </div>

                <div className="space-y-4 text-xs text-slate-300">
                  {!hidden.supportEmail && supportEmail && (
                    <div className="flex items-start gap-3">
                      <Mail className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-slate-400 block text-[11px]">
                          {t('static.aboutCardSupportTitle')}
                        </span>
                        <a
                          href={`mailto:${supportEmail}`}
                          dir="ltr"
                          className="font-semibold text-emerald-400 hover:text-emerald-300 hover:underline break-all"
                        >
                          {supportEmail}
                        </a>
                      </div>
                    </div>
                  )}

                  {visibleContacts.map(item => (
                    <div key={item.id} className="flex items-start gap-3">
                      {item.type === 'phone' ? (
                        <Phone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : item.type === 'email' ? (
                        <Mail className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : item.type === 'address' ? (
                        <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Globe className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="text-slate-400 block text-[11px]">{item.label}</span>
                        {item.type === 'email' ? (
                          <a
                            href={`mailto:${item.value}`}
                            className="font-semibold text-emerald-400 hover:underline break-all"
                          >
                            {item.value}
                          </a>
                        ) : item.type === 'link' && sanitizePublicUrl(item.value) ? (
                          <a
                            href={sanitizePublicUrl(item.value)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-emerald-400 hover:underline break-all"
                          >
                            {item.value}
                          </a>
                        ) : (
                          <span className="font-semibold text-white">{item.value}</span>
                        )}
                      </div>
                    </div>
                  ))}

                  {!hidden.supportPhone && settings.supportPhone?.trim() && (
                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400 block text-[11px]">
                          {t('static.contactPhone')}
                        </span>
                        <span className="font-semibold text-white font-mono">
                          {settings.supportPhone}
                        </span>
                      </div>
                    </div>
                  )}

                  {!hidden.address && settings.address?.trim() && (
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400 block text-[11px]">
                          {t('static.contactLocation')}
                        </span>
                        <span className="font-medium text-slate-300">{settings.address}</span>
                      </div>
                    </div>
                  )}
                </div>

                {!hidden.socialLinks && visibleSocials.length > 0 && (
                  <div className="pt-4 border-t border-slate-800 space-y-2">
                    <span className="text-[11px] text-slate-400 block">
                      {t('static.contactLinks')}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {visibleSocials.map(s => (
                        <a
                          key={s.id}
                          href={sanitizePublicUrl(s.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200 inline-flex items-center gap-1"
                        >
                          <Globe className="w-3 h-3 text-emerald-400" />
                          <span>{s.label}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="md:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-7 space-y-5">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                    {t('static.contactDirectEyebrow')}
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {t('static.contactHeadingPrefix', { storeName: settings.storeName })}
                  </h2>
                  <p
                    dir={lang === 'ar' ? 'ltr' : undefined}
                    lang={lang === 'ar' ? 'en' : undefined}
                    className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line text-left"
                  >
                    {supportNote}
                  </p>
                </div>

                {!hidden.supportEmail && supportEmail && (
                  <>
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="min-w-0">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 block">
                          {t('static.contactSupportAddress')}
                        </span>
                        <a
                          href={`mailto:${supportEmail}`}
                          dir="ltr"
                          className="text-sm sm:text-base font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 break-all"
                        >
                          {supportEmail}
                        </a>
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        {copiedEmail ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{t('static.contactCopied')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{t('static.contactCopyEmail')}</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={`mailto:${supportEmail}?subject=${encodeURIComponent(t('static.contactInquirySubject', { storeName: settings.storeName }))}`}
                        className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-sm"
                      >
                        <Mail className="w-4 h-4" />
                        <span>{t('static.contactEmailBtn', { email: supportEmail })}</span>
                      </a>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })()}

      {/* 4. FAQ */}
      {view === 'faq' &&
        (() => {
          const page = getBuiltInPage('faq');
          if (!page.isPublished) return renderUnpublishedNotice(page.title);
          return (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 space-y-6">
              <div>
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                  {translateDefault(page.eyebrow || 'Help & Answers')}
                </span>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {translateDefault(page.title)}
                </h1>
                {page.subtitle && (
                  <p className="text-xs text-slate-500 mt-1">{translateDefault(page.subtitle)}</p>
                )}
              </div>

              {renderEnglishNotice()}
              {page.body && renderParagraphs(page.body)}

              <div
                className="space-y-3 pt-2"
                dir={lang === 'ar' ? 'ltr' : undefined}
                lang={lang === 'ar' ? 'en' : undefined}
              >
                {activeFaqs.map((faq, index) => (
                  <div
                    key={faq.id}
                    className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden transition-all text-left"
                  >
                    <button
                      onClick={() => setOpenFaqIndex(openFaqIndex === index ? null : index)}
                      className="w-full p-4 text-left flex items-center justify-between gap-4 font-semibold text-xs text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      {openFaqIndex === index ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {openFaqIndex === index && (
                      <div className="px-4 pb-4 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3 leading-relaxed whitespace-pre-line">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

      {/* 5. Privacy Policy */}
      {view === 'privacy' &&
        (() => {
          const page = getBuiltInPage('privacy');
          if (!page.isPublished) return renderUnpublishedNotice(page.title);
          return (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 space-y-6 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                  {translateDefault(page.eyebrow || 'Legal & Privacy Notice')}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {translateDefault(page.title)}
                </h1>
                {page.subtitle && (
                  <p
                    className="text-xs text-slate-500 mt-1 text-left rtl:text-right"
                    dir={lang === 'ar' ? 'ltr' : undefined}
                    lang={lang === 'ar' ? 'en' : undefined}
                  >
                    {page.subtitle}
                  </p>
                )}
              </div>

              {renderEnglishNotice()}

              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-xs text-emerald-900 dark:text-emerald-200">
                    {t('static.privacyCalloutTitle')}
                  </h4>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-relaxed">
                    {t('static.privacyCalloutBody', { storeName: settings.storeName })}
                  </p>
                </div>
              </div>

              {renderParagraphs(page.body)}
            </div>
          );
        })()}

      {/* 6. Terms */}
      {view === 'terms' &&
        (() => {
          const page = getBuiltInPage('terms');
          if (!page.isPublished) return renderUnpublishedNotice(page.title);
          return (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 space-y-6 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                  {translateDefault(page.eyebrow || 'Legal Terms & Conditions')}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {translateDefault(page.title)}
                </h1>
                {page.subtitle && (
                  <p
                    className="text-xs text-slate-500 mt-1 text-left rtl:text-right"
                    dir={lang === 'ar' ? 'ltr' : undefined}
                    lang={lang === 'ar' ? 'en' : undefined}
                  >
                    {page.subtitle}
                  </p>
                )}
              </div>

              {renderEnglishNotice()}

              <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 space-y-2">
                <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-sm">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>{t('static.termsCalloutTitle')}</span>
                </div>
                <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                  {t('static.termsCalloutBody', { storeName: settings.storeName })}
                </p>
              </div>

              {renderParagraphs(page.body)}
            </div>
          );
        })()}
    </div>
  );
};
