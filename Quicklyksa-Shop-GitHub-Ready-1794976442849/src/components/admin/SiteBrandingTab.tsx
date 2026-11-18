import React, { useState, useEffect } from 'react';
import { MediaAsset, SocialLinkItem, StoreSettings } from '../../types';
import {
  DEFAULT_AMAZON_ASSOCIATE_STATEMENT,
  DEFAULT_BUILT_IN_PAGES,
  DEFAULT_SITE_BRANDING,
  DEFAULT_SUPPORT_EMAIL
} from '../../data/seedContent';
import { storeService } from '../../services/storeService';
import { ExportZipMode } from '../../services/exportService';
import { sanitizePublicUrl } from '../../utils/urlAndMedia';
import { MediaPickerField } from './MediaPickerField';
import {
  CheckCircle2,
  Edit3,
  RotateCcw,
  Save,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
  Code2,
  Download,
  FolderGit2,
  Globe,
  Info
} from 'lucide-react';

interface SiteBrandingTabProps {
  settings: StoreSettings;
  mediaLibrary: MediaAsset[];
  onExportZip: (mode?: ExportZipMode) => void;
  isExporting: boolean;
  exportMode: ExportZipMode | null;
  exportSuccess: boolean;
  exportError: boolean;
}

type SingletonFieldKey =
  | 'storeName'
  | 'tagline'
  | 'brandBadgeText'
  | 'siteDescription'
  | 'supportEmail'
  | 'contactHeading'
  | 'contactIntro'
  | 'contactSupportNote'
  | 'copyrightText'
  | 'aboutText'
  | 'affiliateDisclosure';

interface SingletonFieldConfig {
  key: SingletonFieldKey;
  label: string;
  defaultValue: string;
  multiline?: boolean;
  canHide?: boolean;
  helper?: string;
}

const SINGLETON_FIELDS: SingletonFieldConfig[] = [
  {
    key: 'storeName',
    label: 'Site Name',
    defaultValue: DEFAULT_SITE_BRANDING.storeName,
    canHide: true,
    helper: 'Shown in the top navbar, footer brand block, and page titles.'
  },
  {
    key: 'tagline',
    label: 'Site Subtitle / Tagline',
    defaultValue: DEFAULT_SITE_BRANDING.tagline,
    canHide: true,
    helper: 'Displayed beneath the site name in the footer.'
  },
  {
    key: 'brandBadgeText',
    label: 'Header Subtitle Badge',
    defaultValue: DEFAULT_SITE_BRANDING.brandBadgeText,
    canHide: true,
    helper: 'Compact label beneath the site name in the header.'
  },
  {
    key: 'siteDescription',
    label: 'SEO / Site Description',
    defaultValue: DEFAULT_SITE_BRANDING.siteDescription,
    multiline: true,
    helper: 'Used in the page <meta name="description"> tag.'
  },
  {
    key: 'supportEmail',
    label: 'Public Support Email',
    defaultValue: DEFAULT_SUPPORT_EMAIL,
    canHide: true,
    helper: 'Clickable mailto address on the Contact page and in the Footer.'
  },
  {
    key: 'contactHeading',
    label: 'Contact Page Heading',
    defaultValue: DEFAULT_SITE_BRANDING.contactHeading,
    helper: 'Main heading on the left panel of the Contact page.'
  },
  {
    key: 'contactIntro',
    label: 'Contact Page Intro',
    defaultValue: DEFAULT_SITE_BRANDING.contactIntro,
    multiline: true
  },
  {
    key: 'contactSupportNote',
    label: 'Contact Support Explanation',
    defaultValue: DEFAULT_SITE_BRANDING.contactSupportNote,
    multiline: true
  },
  {
    key: 'copyrightText',
    label: 'Footer Copyright Notice',
    defaultValue: DEFAULT_SITE_BRANDING.copyrightText,
    canHide: true
  },
  {
    key: 'aboutText',
    label: 'About Us Summary Copy',
    defaultValue: DEFAULT_SITE_BRANDING.aboutText,
    multiline: true
  },
  {
    key: 'affiliateDisclosure',
    label: 'Affiliate Disclosure Statement',
    defaultValue: DEFAULT_SITE_BRANDING.affiliateDisclosure,
    multiline: true,
    helper: 'Rendered in the footer and highlight box on the Affiliate Disclosure page.'
  }
];

export const SiteBrandingTab: React.FC<SiteBrandingTabProps> = ({
  settings,
  mediaLibrary,
  onExportZip,
  isExporting,
  exportMode,
  exportSuccess,
  exportError
}) => {
  const [form, setForm] = useState<StoreSettings>({ ...settings });
  const [editingFields, setEditingFields] = useState<Record<string, boolean>>({});
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Social Link Modal state
  const [isSocialModalOpen, setIsSocialModalOpen] = useState(false);
  const [editingSocial, setEditingSocial] = useState<SocialLinkItem | null>(null);
  const [socialForm, setSocialForm] = useState<Partial<SocialLinkItem>>({});
  const [socialError, setSocialError] = useState<string | null>(null);
  const [pendingDeleteSocial, setPendingDeleteSocial] = useState<SocialLinkItem | null>(null);

  useEffect(() => {
    setForm({
      ...settings,
      supportEmail: settings.supportEmail || DEFAULT_SUPPORT_EMAIL
    });
  }, [settings]);

  const showSaved = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(null), 3000);
  };

  const handleSaveField = (fieldKey: SingletonFieldKey) => {
    const val = (form[fieldKey] as string | undefined) ?? '';
    const patch: Partial<StoreSettings> = { [fieldKey]: val };
    if (fieldKey === 'aboutText') {
      const existingAbout = settings.builtInPages?.about || DEFAULT_BUILT_IN_PAGES.about;
      patch.builtInPages = {
        ...(settings.builtInPages || {}),
        about: {
          ...existingAbout,
          key: 'about',
          body: val,
          updatedAt: new Date().toISOString()
        }
      };
    }
    storeService.updateSettings(patch);
    setEditingFields(prev => ({ ...prev, [fieldKey]: false }));
    showSaved(`Saved "${fieldKey}" setting.`);
  };

  const handleResetField = (cfg: SingletonFieldConfig) => {
    setForm(prev => ({ ...prev, [cfg.key]: cfg.defaultValue }));
    const patch: Partial<StoreSettings> = { [cfg.key]: cfg.defaultValue };
    if (cfg.key === 'aboutText') {
      const existingAbout = settings.builtInPages?.about || DEFAULT_BUILT_IN_PAGES.about;
      patch.builtInPages = {
        ...(settings.builtInPages || {}),
        about: {
          ...existingAbout,
          key: 'about',
          body: cfg.defaultValue,
          updatedAt: new Date().toISOString()
        }
      };
    }
    storeService.updateSettings(patch);
    setEditingFields(prev => ({ ...prev, [cfg.key]: false }));
    showSaved(`Reset "${cfg.label}" to default.`);
  };

  const handleToggleHideField = (key: string) => {
    const nextHidden = {
      ...(form.hiddenFields || {}),
      [key]: !(form.hiddenFields || {})[key]
    };
    setForm(prev => ({ ...prev, hiddenFields: nextHidden }));
    storeService.updateSettings({ hiddenFields: nextHidden });
  };

  const handleSaveAllSecurityAndAdvanced = (e: React.FormEvent) => {
    e.preventDefault();
    storeService.updateSettings({
      logoUrl: form.logoUrl?.trim() || '',
      logoAlt: form.logoAlt?.trim() || '',
      faviconUrl: form.faviconUrl?.trim() || '',
      usdToSarRate: Number(form.usdToSarRate) || 3.75,
      amazonAssociateId: form.amazonAssociateId?.trim() || '',
      amazonAssociateEnrolled: Boolean(form.amazonAssociateEnrolled),
      amazonAssociateStatement:
        form.amazonAssociateStatement?.trim() || DEFAULT_AMAZON_ASSOCIATE_STATEMENT,
      hideAdminFromNavbar: form.hideAdminFromNavbar
    });
    showSaved('Saved logo, favicon, currency, and security settings.');
  };

  // Social Links CRUD
  const socialLinks = settings.socialLinks || [];

  const handleOpenAddSocial = () => {
    setEditingSocial(null);
    setSocialForm({
      id: `soc-${Date.now()}`,
      label: '',
      url: '',
      isVisible: true
    });
    setSocialError(null);
    setIsSocialModalOpen(true);
  };

  const handleOpenEditSocial = (item: SocialLinkItem) => {
    setEditingSocial(item);
    setSocialForm({ ...item });
    setSocialError(null);
    setIsSocialModalOpen(true);
  };

  const handleSaveSocial = (e: React.FormEvent) => {
    e.preventDefault();
    const label = socialForm.label?.trim() || '';
    const safeUrl = sanitizePublicUrl(socialForm.url);
    if (!label) {
      setSocialError('Please enter a label.');
      return;
    }
    if (!safeUrl) {
      setSocialError('Please enter a valid https://, http://, or mailto: URL.');
      return;
    }
    const nextItem: SocialLinkItem = {
      id: editingSocial?.id || socialForm.id || `soc-${Date.now()}`,
      label,
      url: safeUrl,
      isVisible: socialForm.isVisible !== undefined ? Boolean(socialForm.isVisible) : true
    };
    const nextList = editingSocial
      ? socialLinks.map(s => (s.id === editingSocial.id ? nextItem : s))
      : [...socialLinks, nextItem];
    storeService.updateSettings({ socialLinks: nextList });
    setIsSocialModalOpen(false);
    showSaved('Social link saved.');
  };

  const handleDuplicateSocial = (item: SocialLinkItem) => {
    const copy: SocialLinkItem = {
      ...item,
      id: `soc-${Date.now()}`,
      label: `${item.label} (Copy)`
    };
    storeService.updateSettings({ socialLinks: [...socialLinks, copy] });
  };

  const handleMoveSocial = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= socialLinks.length) return;
    const next = [...socialLinks];
    [next[idx], next[target]] = [next[target], next[idx]];
    storeService.updateSettings({ socialLinks: next });
  };

  return (
    <div className="space-y-6">
      {savedBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* 1. Singleton Site & Branding Settings with Edit / Save / Reset / Show-Hide */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Site Identity &amp; Branding Controls
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Each field supports Edit, Save, Reset to default, and optional Show/Hide on the public storefront.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {SINGLETON_FIELDS.map(cfg => {
            const isEditing = Boolean(editingFields[cfg.key]);
            const isHidden = Boolean((form.hiddenFields || {})[cfg.key]);
            const currentVal = (form[cfg.key] as string | undefined) ?? cfg.defaultValue;

            return (
              <div
                key={cfg.key}
                className={`p-4 rounded-xl border bg-slate-50 dark:bg-slate-950 space-y-2.5 text-xs ${
                  cfg.multiline ? 'lg:col-span-2' : ''
                } ${
                  isHidden
                    ? 'border-amber-300 dark:border-amber-800/60 opacity-80'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{cfg.label}</span>
                    {isHidden && (
                      <span className="ml-2 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[10px] font-mono">
                        Hidden publicly
                      </span>
                    )}
                    {cfg.helper && (
                      <p className="text-[11px] text-slate-500 mt-0.5">{cfg.helper}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {cfg.canHide && (
                      <button
                        type="button"
                        onClick={() => handleToggleHideField(cfg.key)}
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        title={isHidden ? 'Show publicly' : 'Hide publicly'}
                      >
                        {isHidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{isHidden ? 'Show' : 'Hide'}</span>
                      </button>
                    )}

                    {!isEditing ? (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingFields(prev => ({ ...prev, [cfg.key]: true }))
                        }
                        className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-600 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSaveField(cfg.key)}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Save className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleResetField(cfg)}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-amber-600 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      title="Reset this field to default"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  cfg.multiline ? (
                    <textarea
                      rows={3}
                      value={currentVal}
                      onChange={e => setForm({ ...form, [cfg.key]: e.target.value })}
                      className="w-full p-2.5 rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none"
                    />
                  ) : (
                    <input
                      type={cfg.key === 'supportEmail' ? 'email' : 'text'}
                      value={currentVal}
                      onChange={e => setForm({ ...form, [cfg.key]: e.target.value })}
                      className="w-full p-2.5 rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none"
                    />
                  )
                ) : (
                  <p className="text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 whitespace-pre-line break-words">
                    {currentVal || <span className="text-slate-400 italic">Empty</span>}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Logo, Favicon, Currency & Admin Security */}
      <form
        onSubmit={handleSaveAllSecurityAndAdvanced}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6"
      >
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Logo, Favicon, Currency &amp; Security
          </h2>
          <p className="text-xs text-slate-500">
            Upload or pick a brand logo and favicon, adjust USD/SAR display rate, and manage admin credentials.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2">
            <MediaPickerField
              label="Site Logo Image"
              allowedKinds={['image']}
              mediaLibrary={mediaLibrary}
              value={
                form.logoUrl
                  ? { url: form.logoUrl, kind: 'image', alt: form.logoAlt || form.storeName }
                  : undefined
              }
              onChange={next =>
                setForm({
                  ...form,
                  logoUrl: next?.url || '',
                  logoAlt: next?.alt || form.logoAlt
                })
              }
              helpText="Shown in top Navbar & Footer instead of the initial letter badge."
            />
            <div className="flex items-center justify-between text-xs px-1">
              <button
                type="button"
                onClick={() => handleToggleHideField('logoUrl')}
                className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 inline-flex items-center gap-1 cursor-pointer"
              >
                {form.hiddenFields?.logoUrl ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{form.hiddenFields?.logoUrl ? 'Logo hidden (click to show)' : 'Hide uploaded logo'}</span>
              </button>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setForm({ ...form, logoUrl: '', logoAlt: '' });
                    storeService.updateSettings({ logoUrl: '', logoAlt: '' });
                  }}
                  className="text-[11px] font-semibold text-amber-600 hover:underline cursor-pointer"
                >
                  Reset Logo to Letter Mark
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <MediaPickerField
              label="Browser Favicon Icon"
              allowedKinds={['image']}
              mediaLibrary={mediaLibrary}
              value={
                form.faviconUrl
                  ? { url: form.faviconUrl, kind: 'image', alt: 'Favicon' }
                  : undefined
              }
              onChange={next => setForm({ ...form, faviconUrl: next?.url || '' })}
              showAltCaption={false}
              helpText="Recommended PNG, SVG, or square icon image for browser tabs."
            />
            {form.faviconUrl && (
              <button
                type="button"
                onClick={() => {
                  setForm({ ...form, faviconUrl: '' });
                  storeService.updateSettings({ faviconUrl: '' });
                }}
                className="text-[11px] font-semibold text-amber-600 hover:underline px-1 cursor-pointer"
              >
                Reset Favicon
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              USD to SAR Rate (1 USD = ? SAR)
            </label>
            <input
              type="number"
              step="0.01"
              value={form.usdToSarRate}
              onChange={e => setForm({ ...form, usdToSarRate: Number(e.target.value) })}
              className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Optional Amazon Associate ID
            </label>
            <input
              type="text"
              value={form.amazonAssociateId || ''}
              onChange={e => setForm({ ...form, amazonAssociateId: e.target.value })}
              placeholder="Leave blank unless active"
              className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
          </div>
        </div>

        {/* Optional Amazon Associates Required Statement (Off until owner is enrolled) */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.amazonAssociateEnrolled)}
              onChange={e =>
                setForm({ ...form, amazonAssociateEnrolled: e.target.checked })
              }
              className="mt-0.5 w-4 h-4 rounded accent-emerald-600"
            />
            <div>
              <span className="font-bold text-slate-900 dark:text-white">
                Amazon Associates Program Enrolled (Disabled by Default)
              </span>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Leave unchecked unless your account is officially approved. When enabled, the required Amazon Associate disclosure displays in the Footer and Affiliate Disclosure page.
              </p>
            </div>
          </label>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Amazon Associate Disclosure Wording
            </label>
            <input
              type="text"
              value={
                form.amazonAssociateStatement ?? DEFAULT_AMAZON_ASSOCIATE_STATEMENT
              }
              onChange={e =>
                setForm({ ...form, amazonAssociateStatement: e.target.value })
              }
              className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        </div>

        {/* Admin Security */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Admin Portal Security &amp; Login Path
              </h4>
              <p className="text-[11px] text-slate-500">
                Admin access is secured by Firebase Authentication (Google Sign-In for authorized admin email <code className="font-mono">jihadmd120@gmail.com</code>). The footer &ldquo;Staff Login&rdquo; path and <code className="font-mono">Ctrl+Shift+A</code> shortcut always remain available.
              </p>
            </div>
          </div>

          <label className="flex items-start gap-3 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={form.hideAdminFromNavbar !== false}
              onChange={e => setForm({ ...form, hideAdminFromNavbar: e.target.checked })}
              className="mt-0.5 w-4 h-4 rounded accent-emerald-600"
            />
            <div>
              <span className="font-bold text-slate-900 dark:text-white">
                Hide &quot;Admin Portal&quot; Button from Public Navbar (Stealth Mode)
              </span>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Access anytime via Footer &ldquo;Staff Login&rdquo;, <code>?admin=true</code>, or <code>Ctrl+Shift+A</code>.
              </p>
            </div>
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Logo, Favicon &amp; Security</span>
          </button>
        </div>
      </form>

      {/* 3. Social Links Manager */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-600" />
              <span>Social &amp; External Community Links</span>
            </h2>
            <p className="text-xs text-slate-500">
              Shown in the Footer brand column and Contact sidebar when visible.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleHideField('socialLinks')}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {form.hiddenFields?.socialLinks ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{form.hiddenFields?.socialLinks ? 'Show All' : 'Hide All'}</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddSocial}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Social Link</span>
            </button>
          </div>
        </div>

        {socialLinks.length === 0 ? (
          <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2 text-xs text-slate-500">
            <p>No social links added yet.</p>
            <button
              type="button"
              onClick={handleOpenAddSocial}
              className="px-3.5 py-2 bg-emerald-600 text-white rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Social Link</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {socialLinks.map((item, idx) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{item.label}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
                      {item.isVisible ? 'Visible' : 'Hidden'}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 truncate mt-0.5">{item.url}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMoveSocial(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveSocial(idx, 1)}
                    disabled={idx === socialLinks.length - 1}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      storeService.updateSettings({
                        socialLinks: socialLinks.map(s =>
                          s.id === item.id ? { ...s, isVisible: !s.isVisible } : s
                        )
                      })
                    }
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    {item.isVisible ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateSocial(item)}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditSocial(item)}
                    className="p-1.5 text-slate-500 hover:text-emerald-600 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteSocial(item)}
                    className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Backup & Static Export Package Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 text-[11px] font-semibold">
              <Code2 className="w-3.5 h-3.5" />
              <span>Export &amp; Deployment Notes</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Download Project Package (.ZIP)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Use <strong>GitHub-Ready .ZIP</strong> to download clean source code only (no <code>dist/</code> or build artifacts) — ready to unzip and upload straight to GitHub so Netlify can auto-build it. Use <strong>Full .ZIP (With dist/)</strong> if you want the pre-built static folder for manual Netlify Drop.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onExportZip('github')}
              disabled={isExporting}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <FolderGit2 className="w-4 h-4" />
              <span>
                {isExporting && exportMode === 'github'
                  ? 'Packaging GitHub .ZIP...'
                  : 'Download GitHub-Ready .ZIP'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onExportZip('full')}
              disabled={isExporting}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>
                {isExporting && exportMode === 'full'
                  ? 'Building Full .ZIP...'
                  : 'Download Full .ZIP (With dist/)'}
              </span>
            </button>
          </div>
        </div>
        {exportSuccess && (
          <p className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Archive downloaded!
          </p>
        )}
        {exportError && (
          <p className="text-xs font-bold text-rose-500 flex items-center gap-1.5">
            <Info className="w-4 h-4" />
            Export failed. Please verify admin authentication and try again.
          </p>
        )}
      </div>

      {/* Social Link Modal */}
      {isSocialModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingSocial ? 'Edit Social Link' : 'Add Social Link'}
            </h3>
            <form onSubmit={handleSaveSocial} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Label *</label>
                <input
                  type="text"
                  required
                  value={socialForm.label || ''}
                  onChange={e => setSocialForm({ ...socialForm, label: e.target.value })}
                  placeholder="e.g. X / Twitter, Instagram, YouTube"
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">URL *</label>
                <input
                  type="text"
                  required
                  value={socialForm.url || ''}
                  onChange={e => setSocialForm({ ...socialForm, url: e.target.value })}
                  placeholder="https://..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                />
              </div>
              {socialError && <p className="text-rose-600 font-semibold">{socialError}</p>}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={socialForm.isVisible !== false}
                  onChange={e => setSocialForm({ ...socialForm, isVisible: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Visible on site</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSocialModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Social Confirmation */}
      {pendingDeleteSocial && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Delete Social Link?
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Remove &ldquo;{pendingDeleteSocial.label}&rdquo; ({pendingDeleteSocial.url})?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteSocial(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  storeService.updateSettings({
                    socialLinks: socialLinks.filter(s => s.id !== pendingDeleteSocial.id)
                  });
                  setPendingDeleteSocial(null);
                }}
                className="px-4 py-2 bg-rose-600 text-white font-bold rounded-lg cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
