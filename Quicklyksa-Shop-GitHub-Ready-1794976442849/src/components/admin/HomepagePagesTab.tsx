import React, { useState, useEffect } from 'react';
import {
  ActiveView,
  BuiltInPageContent,
  BuiltInPageKey,
  CustomPage,
  FaqItem,
  HomepageSection,
  HomepageSectionType,
  MediaAsset,
  StoreSettings
} from '../../types';
import { DEFAULT_BUILT_IN_PAGES, DEFAULT_FAQ_ITEMS } from '../../data/seedContent';
import { storeService } from '../../services/storeService';
import { sanitizePublicUrl, normalizeMediaAttachment } from '../../utils/urlAndMedia';
import { MediaPickerField } from './MediaPickerField';
import { MediaRenderer } from '../MediaRenderer';
import {
  Plus,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  Eye,
  RotateCcw,
  FileText,
  Layout,
  Save,
  CheckCircle2,
  HelpCircle,
  ExternalLink
} from 'lucide-react';

interface HomepagePagesTabProps {
  homepageSections: HomepageSection[];
  settings: StoreSettings;
  customPages: CustomPage[];
  mediaLibrary: MediaAsset[];
}

const BUILTIN_KEYS: { key: BuiltInPageKey; label: string; route: string }[] = [
  { key: 'about', label: 'About Us', route: '/about' },
  { key: 'contact', label: 'Contact', route: '/contact' },
  { key: 'faq', label: 'FAQ', route: '/faq' },
  { key: 'affiliate-disclosure', label: 'Affiliate Disclosure', route: '/affiliate-disclosure' },
  { key: 'privacy', label: 'Privacy Policy', route: '/privacy' },
  { key: 'terms', label: 'Terms & Conditions', route: '/terms' }
];

export const HomepagePagesTab: React.FC<HomepagePagesTabProps> = ({
  homepageSections,
  settings,
  customPages,
  mediaLibrary
}) => {
  const [notice, setNotice] = useState<string | null>(null);

  // Section modal
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<HomepageSection | null>(null);
  const [sectionForm, setSectionForm] = useState<Partial<HomepageSection>>({});
  const [previewSection, setPreviewSection] = useState<HomepageSection | null>(null);
  const [pendingDeleteSection, setPendingDeleteSection] = useState<HomepageSection | null>(null);

  // Built-in page editor state
  const [activeBuiltInKey, setActiveBuiltInKey] = useState<BuiltInPageKey>('about');
  const currentBuiltIn: BuiltInPageContent = {
    ...DEFAULT_BUILT_IN_PAGES[activeBuiltInKey],
    ...(settings.builtInPages?.[activeBuiltInKey] || {}),
    key: activeBuiltInKey
  };
  const [builtInDraft, setBuiltInDraft] = useState<BuiltInPageContent>(currentBuiltIn);

  useEffect(() => {
    setBuiltInDraft({
      ...DEFAULT_BUILT_IN_PAGES[activeBuiltInKey],
      ...(settings.builtInPages?.[activeBuiltInKey] || {}),
      key: activeBuiltInKey
    });
  }, [activeBuiltInKey, settings.builtInPages]);

  const selectBuiltInPage = (key: BuiltInPageKey) => {
    setActiveBuiltInKey(key);
    setBuiltInDraft({
      ...DEFAULT_BUILT_IN_PAGES[key],
      ...(settings.builtInPages?.[key] || {}),
      key
    });
  };

  // FAQ Item modal
  const faqItems: FaqItem[] =
    settings.faqItems && settings.faqItems.length > 0 ? settings.faqItems : DEFAULT_FAQ_ITEMS;
  const [isFaqModalOpen, setIsFaqModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FaqItem | null>(null);
  const [faqForm, setFaqForm] = useState<Partial<FaqItem>>({});
  const [pendingDeleteFaq, setPendingDeleteFaq] = useState<FaqItem | null>(null);

  // Custom Page modal
  const [isPageModalOpen, setIsPageModalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<CustomPage | null>(null);
  const [pageForm, setPageForm] = useState<Partial<CustomPage>>({});
  const [pendingDeletePage, setPendingDeletePage] = useState<CustomPage | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  // --- Homepage Section Handlers ---
  const handleOpenAddSection = () => {
    setEditingSection(null);
    setSectionForm({
      id: `sec-${Date.now()}`,
      type: 'promo_banner',
      title: '',
      subtitle: '',
      bodyText: '',
      badgeText: '',
      ctaText: 'Browse Catalog',
      ctaView: 'shop',
      ctaUrl: '',
      imageUrl: '',
      media: undefined,
      isPublished: true,
      order: homepageSections.length
    });
    setIsSectionModalOpen(true);
  };

  const handleOpenEditSection = (sec: HomepageSection) => {
    setEditingSection(sec);
    setSectionForm({
      ...sec,
      media: normalizeMediaAttachment(sec.media, sec.imageUrl)
    });
    setIsSectionModalOpen(true);
  };

  const handleSaveSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionForm.title?.trim()) return;
    const media = sectionForm.media?.url ? sectionForm.media : undefined;
    storeService.saveHomepageSection({
      id: editingSection?.id || sectionForm.id || `sec-${Date.now()}`,
      type: (sectionForm.type as HomepageSectionType) || 'promo_banner',
      title: sectionForm.title.trim(),
      subtitle: sectionForm.subtitle?.trim() || '',
      bodyText: sectionForm.bodyText?.trim() || '',
      badgeText: sectionForm.badgeText?.trim() || '',
      ctaText: sectionForm.ctaText?.trim() || '',
      ctaView: (sectionForm.ctaView as ActiveView) || 'shop',
      ctaUrl: sectionForm.ctaUrl ? sanitizePublicUrl(sectionForm.ctaUrl) : '',
      secondaryCtaText: sectionForm.secondaryCtaText?.trim() || '',
      secondaryCtaView: (sectionForm.secondaryCtaView as ActiveView) || undefined,
      secondaryCtaUrl: sectionForm.secondaryCtaUrl
        ? sanitizePublicUrl(sectionForm.secondaryCtaUrl)
        : '',
      imageUrl: media?.kind === 'image' ? media.url : sectionForm.imageUrl?.trim() || '',
      media,
      isPublished: sectionForm.isPublished !== undefined ? Boolean(sectionForm.isPublished) : true,
      order: editingSection?.order ?? homepageSections.length
    });
    setIsSectionModalOpen(false);
    flash('Homepage section saved.');
  };

  const handleDuplicateSection = (sec: HomepageSection) => {
    storeService.saveHomepageSection({
      ...sec,
      id: `sec-${Date.now()}`,
      title: `${sec.title} (Copy)`,
      type: sec.type === 'hero' ? 'promo_banner' : sec.type,
      order: homepageSections.length
    });
    flash('Homepage block duplicated.');
  };

  const handleMoveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= homepageSections.length) return;
    const ids = homepageSections.map(s => s.id);
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    storeService.reorderHomepageSections(ids);
  };

  // --- Built-in Pages Handlers ---
  const handleSaveBuiltInPage = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: BuiltInPageContent = {
      ...builtInDraft,
      key: activeBuiltInKey,
      updatedAt: new Date().toISOString()
    };
    const nextBuiltInPages = {
      ...(settings.builtInPages || {}),
      [activeBuiltInKey]: updated
    };
    const patch: Partial<StoreSettings> = { builtInPages: nextBuiltInPages };
    if (activeBuiltInKey === 'about') {
      patch.aboutText = updated.body;
    }
    storeService.updateSettings(patch);
    flash(`Saved "${updated.title}" page.`);
  };

  const handleResetBuiltInPage = () => {
    const def = { ...DEFAULT_BUILT_IN_PAGES[activeBuiltInKey] };
    setBuiltInDraft(def);
    const nextBuiltInPages = {
      ...(settings.builtInPages || {}),
      [activeBuiltInKey]: def
    };
    const patch: Partial<StoreSettings> = { builtInPages: nextBuiltInPages };
    if (activeBuiltInKey === 'about') {
      patch.aboutText = def.body;
    }
    storeService.updateSettings(patch);
    flash(`Reset "${def.title}" to default copy.`);
  };

  // --- FAQ Handlers ---
  const handleSaveFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqForm.question?.trim() || !faqForm.answer?.trim()) return;
    const nextItem: FaqItem = {
      id: editingFaq?.id || faqForm.id || `faq-${Date.now()}`,
      question: faqForm.question.trim(),
      answer: faqForm.answer.trim(),
      isPublished: faqForm.isPublished !== undefined ? Boolean(faqForm.isPublished) : true
    };
    const nextList = editingFaq
      ? faqItems.map(f => (f.id === editingFaq.id ? nextItem : f))
      : [...faqItems, nextItem];
    storeService.updateSettings({ faqItems: nextList });
    setIsFaqModalOpen(false);
    flash('FAQ item saved.');
  };

  const handleMoveFaq = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= faqItems.length) return;
    const copy = [...faqItems];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    storeService.updateSettings({ faqItems: copy });
  };

  // --- Custom Pages Handlers ---
  const handleOpenAddPage = () => {
    setEditingPage(null);
    setPageForm({
      id: `page-${Date.now()}`,
      title: '',
      slug: '',
      subtitle: '',
      content: '',
      media: undefined,
      ctaText: '',
      ctaUrl: '',
      isPublished: true
    });
    setIsPageModalOpen(true);
  };

  const handleOpenEditPage = (p: CustomPage) => {
    setEditingPage(p);
    setPageForm({ ...p });
    setIsPageModalOpen(true);
  };

  const handleSavePage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageForm.title?.trim()) return;
    const now = new Date().toISOString();
    const rawSlug =
      pageForm.slug?.trim() ||
      pageForm.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const cleanSlug = rawSlug.toLowerCase().replace(/[^a-z0-9-]+/g, '-') || `page-${Date.now()}`;
    storeService.saveCustomPage({
      id: editingPage?.id || pageForm.id || `page-${Date.now()}`,
      title: pageForm.title.trim(),
      slug: cleanSlug,
      subtitle: pageForm.subtitle?.trim() || '',
      content: pageForm.content || '',
      media: pageForm.media?.url ? pageForm.media : undefined,
      ctaText: pageForm.ctaText?.trim() || '',
      ctaUrl: pageForm.ctaUrl ? sanitizePublicUrl(pageForm.ctaUrl) : '',
      isPublished: pageForm.isPublished !== undefined ? Boolean(pageForm.isPublished) : true,
      createdAt: editingPage?.createdAt || now,
      updatedAt: now
    });
    setIsPageModalOpen(false);
    flash(`Saved custom page /pages/${cleanSlug}`);
  };

  const handleDuplicatePage = (p: CustomPage) => {
    const now = new Date().toISOString();
    storeService.saveCustomPage({
      ...p,
      id: `page-${Date.now()}`,
      title: `${p.title} (Copy)`,
      slug: `${p.slug}-copy-${Math.floor(Math.random() * 1000)}`,
      isPublished: false,
      createdAt: now,
      updatedAt: now
    });
    flash('Custom page duplicated as draft.');
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 1. Ordered Homepage Sections */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layout className="w-4 h-4 text-emerald-600" />
              <span>Homepage Layout Sections &amp; Hero</span>
            </h2>
            <p className="text-xs text-slate-500">
              Add text blocks, media cards, promo banners, or grid sections. Reorder, hide/show, preview, duplicate, or attach images and videos.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAddSection}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Homepage Block</span>
          </button>
        </div>

        {homepageSections.length === 0 ? (
          <div className="p-10 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3 text-xs">
            <p className="font-semibold text-slate-700 dark:text-slate-300">No homepage sections yet.</p>
            <button
              type="button"
              onClick={handleOpenAddSection}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Block</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {homepageSections.map((sec, idx) => (
              <div
                key={sec.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[10px] font-mono font-bold uppercase">
                      {sec.type}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        sec.isPublished
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {sec.isPublished ? 'Published' : 'Hidden'}
                    </span>
                    {(sec.media?.url || sec.imageUrl) && (
                      <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-mono">
                        {sec.media?.kind === 'video' ? 'Has Video' : 'Has Image'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {sec.title}
                  </h3>
                  {sec.subtitle && <p className="text-xs text-slate-500 line-clamp-1">{sec.subtitle}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMoveSection(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveSection(idx, 1)}
                    disabled={idx === homepageSections.length - 1}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSection(sec)}
                    className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      storeService.saveHomepageSection({ ...sec, isPublished: !sec.isPublished })
                    }
                    className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    {sec.isPublished ? 'Hide' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateSection(sec)}
                    className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditSection(sec)}
                    className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 font-semibold text-emerald-600 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteSection(sec)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                    title="Delete Section"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Built-in Pages Editor (About, Contact, FAQ, Disclosure, Privacy, Terms) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>Built-In Site Pages &amp; FAQ Editor</span>
            </h2>
            <p className="text-xs text-slate-500">
              Edit headings, text body, publish status, and FAQ items for all built-in pages.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {BUILTIN_KEYS.map(item => (
            <button
              key={item.key}
              type="button"
              onClick={() => selectBuiltInPage(item.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                activeBuiltInKey === item.key
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSaveBuiltInPage} className="space-y-3 text-xs pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Eyebrow Label</label>
              <input
                type="text"
                value={builtInDraft.eyebrow || ''}
                onChange={e => setBuiltInDraft({ ...builtInDraft, eyebrow: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Page Title *</label>
              <input
                type="text"
                required
                value={builtInDraft.title}
                onChange={e => setBuiltInDraft({ ...builtInDraft, title: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Subtitle / Intro</label>
            <input
              type="text"
              value={builtInDraft.subtitle || ''}
              onChange={e => setBuiltInDraft({ ...builtInDraft, subtitle: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Main Page Body Copy</label>
            <textarea
              rows={7}
              value={builtInDraft.body || ''}
              onChange={e => setBuiltInDraft({ ...builtInDraft, body: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 leading-relaxed"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={builtInDraft.isPublished !== false}
                onChange={e => setBuiltInDraft({ ...builtInDraft, isPublished: e.target.checked })}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>Published publicly (uncheck to place in draft mode)</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetBuiltInPage}
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Page Copy</span>
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Page</span>
              </button>
            </div>
          </div>
        </form>

        {/* FAQ Q&A Sub-Manager */}
        {activeBuiltInKey === 'faq' && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-emerald-600" />
                <span>FAQ Questions &amp; Answers ({faqItems.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditingFaq(null);
                  setFaqForm({
                    id: `faq-${Date.now()}`,
                    question: '',
                    answer: '',
                    isPublished: true
                  });
                  setIsFaqModalOpen(true);
                }}
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add FAQ</span>
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {faqItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-white">{item.question}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{item.answer}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMoveFaq(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveFaq(idx, 1)}
                      disabled={idx === faqItems.length - 1}
                      className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        storeService.updateSettings({
                          faqItems: faqItems.map(f =>
                            f.id === item.id ? { ...f, isPublished: !f.isPublished } : f
                          )
                        })
                      }
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-pointer"
                    >
                      {item.isPublished ? 'Hide' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFaq(item);
                        setFaqForm({ ...item });
                        setIsFaqModalOpen(true);
                      }}
                      className="p-1.5 text-slate-500 hover:text-emerald-600 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteFaq(item)}
                      className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Custom Pages Manager (/pages/:slug) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Custom Content Pages
            </h2>
            <p className="text-xs text-slate-500">
              Create custom pages hosted cleanly at <code>/pages/&lt;slug&gt;</code>, then add them to your Header or Footer menu.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAddPage}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Custom Page</span>
          </button>
        </div>

        {customPages.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2 text-xs">
            <p className="text-slate-500">No custom pages created yet.</p>
            <button
              type="button"
              onClick={handleOpenAddPage}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Custom Page</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5 text-xs">
            {customPages.map(page => (
              <div
                key={page.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">
                      {page.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        page.isPublished
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {page.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-500">/pages/{page.slug}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <a
                    href={`/pages/${encodeURIComponent(page.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold inline-flex items-center gap-1"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      storeService.saveCustomPage({
                        ...page,
                        isPublished: !page.isPublished,
                        updatedAt: new Date().toISOString()
                      })
                    }
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    {page.isPublished ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicatePage(page)}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditPage(page)}
                    className="p-1.5 text-slate-500 hover:text-emerald-600 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDeletePage(page)}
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

      {/* Homepage Section Add/Edit Modal */}
      {isSectionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingSection ? 'Edit Homepage Block' : 'Add Homepage Block'}
            </h3>
            <form onSubmit={handleSaveSection} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Block Type</label>
                <select
                  value={sectionForm.type || 'promo_banner'}
                  onChange={e =>
                    setSectionForm({ ...sectionForm, type: e.target.value as HomepageSectionType })
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="promo_banner">Promotional Banner (With optional Image/Video)</option>
                  <option value="hero">Hero Showcase (Main Top Banner)</option>
                  <option value="text">Text Block / Editorial Statement</option>
                  <option value="media_card">Media Highlight Card (Copy + Image/Video)</option>
                  <option value="categories">Categories Grid</option>
                  <option value="featured_products">Featured Products Grid</option>
                  <option value="all_products">All Published Products Grid</option>
                  <option value="buying_guides">Buying Guides Grid</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={sectionForm.title || ''}
                  onChange={e => setSectionForm({ ...sectionForm, title: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Subtitle</label>
                <textarea
                  rows={2}
                  value={sectionForm.subtitle || ''}
                  onChange={e => setSectionForm({ ...sectionForm, subtitle: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              {['text', 'media_card', 'promo_banner'].includes(sectionForm.type || '') && (
                <div>
                  <label className="block font-semibold mb-1">Body Copy (Optional)</label>
                  <textarea
                    rows={4}
                    value={sectionForm.bodyText || ''}
                    onChange={e => setSectionForm({ ...sectionForm, bodyText: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Badge Text (Optional)</label>
                  <input
                    type="text"
                    value={sectionForm.badgeText || ''}
                    onChange={e => setSectionForm({ ...sectionForm, badgeText: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Primary CTA Label (Optional)</label>
                  <input
                    type="text"
                    value={sectionForm.ctaText || ''}
                    onChange={e => setSectionForm({ ...sectionForm, ctaText: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">CTA URL (Optional — /shop, /pages/..., or https://...)</label>
                  <input
                    type="text"
                    value={sectionForm.ctaUrl || ''}
                    onChange={e => setSectionForm({ ...sectionForm, ctaUrl: e.target.value })}
                    placeholder="/shop or https://..."
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Fallback View Route</label>
                  <select
                    value={sectionForm.ctaView || 'shop'}
                    onChange={e =>
                      setSectionForm({ ...sectionForm, ctaView: e.target.value as ActiveView })
                    }
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="shop">Catalog (/shop)</option>
                    <option value="buying-guides">Buying Guides (/buying-guides)</option>
                    <option value="about">About Us (/about)</option>
                    <option value="contact">Contact (/contact)</option>
                    <option value="affiliate-disclosure">Affiliate Disclosure</option>
                  </select>
                </div>
              </div>

              {['hero', 'promo_banner', 'media_card'].includes(sectionForm.type || '') && (
                <MediaPickerField
                  label="Section Image or Video"
                  mediaLibrary={mediaLibrary}
                  value={sectionForm.media}
                  onChange={next =>
                    setSectionForm({
                      ...sectionForm,
                      media: next,
                      imageUrl: next?.kind === 'image' ? next.url : ''
                    })
                  }
                  helpText="Upload an image or video, pick from Media Library, or enter an HTTPS/YouTube/Vimeo URL."
                />
              )}

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={sectionForm.isPublished !== false}
                  onChange={e => setSectionForm({ ...sectionForm, isPublished: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Published on Homepage</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSectionModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Block
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Section Preview Modal */}
      {previewSection && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono uppercase text-[11px] text-emerald-600 font-bold">
                Preview: {previewSection.type}
              </span>
              <button
                type="button"
                onClick={() => setPreviewSection(null)}
                className="px-3 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="p-5 rounded-xl bg-slate-900 text-white space-y-3">
              {previewSection.badgeText && (
                <span className="text-[10px] font-mono uppercase text-emerald-300 block">
                  {previewSection.badgeText}
                </span>
              )}
              <h4 className="text-lg font-bold">{previewSection.title}</h4>
              {previewSection.subtitle && (
                <p className="text-slate-300 text-xs">{previewSection.subtitle}</p>
              )}
              {previewSection.bodyText && (
                <p className="text-slate-400 text-xs whitespace-pre-line">
                  {previewSection.bodyText}
                </p>
              )}
              {(previewSection.media?.url || previewSection.imageUrl) && (
                <MediaRenderer
                  media={normalizeMediaAttachment(previewSection.media, previewSection.imageUrl)}
                  alt={previewSection.title}
                  className="rounded-lg overflow-hidden max-w-sm"
                  imgClassName="w-full max-h-48 object-cover"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* FAQ Add/Edit Modal */}
      {isFaqModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingFaq ? 'Edit FAQ Item' : 'Add FAQ Item'}
            </h3>
            <form onSubmit={handleSaveFaq} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Question *</label>
                <input
                  type="text"
                  required
                  value={faqForm.question || ''}
                  onChange={e => setFaqForm({ ...faqForm, question: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Answer *</label>
                <textarea
                  rows={4}
                  required
                  value={faqForm.answer || ''}
                  onChange={e => setFaqForm({ ...faqForm, answer: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={faqForm.isPublished !== false}
                  onChange={e => setFaqForm({ ...faqForm, isPublished: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Published publicly</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFaqModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save FAQ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Page Add/Edit Modal */}
      {isPageModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingPage ? 'Edit Custom Page' : 'Create Custom Page'}
            </h3>
            <form onSubmit={handleSavePage} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Page Title *</label>
                  <input
                    type="text"
                    required
                    value={pageForm.title || ''}
                    onChange={e => setPageForm({ ...pageForm, title: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">URL Slug (/pages/&lt;slug&gt;)</label>
                  <input
                    type="text"
                    value={pageForm.slug || ''}
                    onChange={e => setPageForm({ ...pageForm, slug: e.target.value })}
                    placeholder="auto-generated-from-title"
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Subtitle (Optional)</label>
                <input
                  type="text"
                  value={pageForm.subtitle || ''}
                  onChange={e => setPageForm({ ...pageForm, subtitle: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <MediaPickerField
                label="Featured Image or Video (Optional)"
                mediaLibrary={mediaLibrary}
                value={pageForm.media}
                onChange={next => setPageForm({ ...pageForm, media: next })}
              />
              <div>
                <label className="block font-semibold mb-1">Page Content *</label>
                <textarea
                  rows={7}
                  required
                  value={pageForm.content || ''}
                  onChange={e => setPageForm({ ...pageForm, content: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Optional CTA Button Text</label>
                  <input
                    type="text"
                    value={pageForm.ctaText || ''}
                    onChange={e => setPageForm({ ...pageForm, ctaText: e.target.value })}
                    placeholder="e.g. Browse Buying Guides"
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Optional CTA Link</label>
                  <input
                    type="text"
                    value={pageForm.ctaUrl || ''}
                    onChange={e => setPageForm({ ...pageForm, ctaUrl: e.target.value })}
                    placeholder="/buying-guides or https://..."
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={pageForm.isPublished !== false}
                  onChange={e => setPageForm({ ...pageForm, isPublished: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Published publicly</span>
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPageModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Page
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialogs */}
      {(pendingDeleteSection || pendingDeleteFaq || pendingDeletePage) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Confirm Deletion</h3>
            <p className="text-slate-600 dark:text-slate-300">
              {pendingDeleteSection
                ? `Remove homepage section "${pendingDeleteSection.title}"?`
                : pendingDeleteFaq
                ? `Remove FAQ item "${pendingDeleteFaq.question}"?`
                : `Delete custom page "${pendingDeletePage?.title}"?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingDeleteSection(null);
                  setPendingDeleteFaq(null);
                  setPendingDeletePage(null);
                }}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pendingDeleteSection) {
                    storeService.deleteHomepageSection(pendingDeleteSection.id);
                    setPendingDeleteSection(null);
                  } else if (pendingDeleteFaq) {
                    storeService.updateSettings({
                      faqItems: faqItems.filter(f => f.id !== pendingDeleteFaq.id)
                    });
                    setPendingDeleteFaq(null);
                  } else if (pendingDeletePage) {
                    storeService.deleteCustomPage(pendingDeletePage.id);
                    setPendingDeletePage(null);
                  }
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
