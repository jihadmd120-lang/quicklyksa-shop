import React, { useState } from 'react';
import {
  ContactDetailItem,
  CustomPage,
  FooterBadge,
  FooterLinkGroup,
  FooterLinkItem,
  HeaderCtaConfig,
  NavLinkTargetType,
  NavMenuItem,
  PromoTextItem,
  RetailerLink,
  StoreSettings
} from '../../types';
import {
  DEFAULT_FOOTER_GROUPS,
  DEFAULT_HEADER_CTA,
  DEFAULT_HEADER_NAV_ITEMS
} from '../../data/seedContent';
import { storeService } from '../../services/storeService';
import { sanitizePublicUrl } from '../../utils/urlAndMedia';
import {
  Plus,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Copy,
  Link2,
  Menu,
  Save,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

interface HeaderFooterTabProps {
  settings: StoreSettings;
  customPages: CustomPage[];
  retailerLinks: RetailerLink[];
  onOpenAddRetailer: () => void;
  onOpenEditRetailer: (link: RetailerLink) => void;
  onToggleRetailerPublish: (link: RetailerLink) => void;
  onDeleteRetailer: (link: RetailerLink) => void;
  onOpenAddBadge: () => void;
  onOpenEditBadge: (b: FooterBadge) => void;
  onToggleBadgeVisible: (b: FooterBadge) => void;
  onDeleteBadge: (b: FooterBadge) => void;
  onOpenAddContact: () => void;
  onOpenEditContact: (c: ContactDetailItem) => void;
  onToggleContactVisible: (c: ContactDetailItem) => void;
  onDeleteContact: (c: ContactDetailItem) => void;
  onOpenAddPromo: () => void;
  onOpenEditPromo: (p: PromoTextItem) => void;
  onTogglePromoVisible: (p: PromoTextItem) => void;
  onDeletePromo: (p: PromoTextItem) => void;
}

const ROUTE_PRESETS = [
  { label: 'Home (/)', url: '/' },
  { label: 'All Products (/shop)', url: '/shop' },
  { label: 'Buying Guides (/buying-guides)', url: '/buying-guides' },
  { label: 'Affiliate Disclosure (/affiliate-disclosure)', url: '/affiliate-disclosure' },
  { label: 'About Us (/about)', url: '/about' },
  { label: 'Contact (/contact)', url: '/contact' },
  { label: 'FAQ (/faq)', url: '/faq' },
  { label: 'Privacy Policy (/privacy)', url: '/privacy' },
  { label: 'Terms & Conditions (/terms)', url: '/terms' }
];

export const HeaderFooterTab: React.FC<HeaderFooterTabProps> = ({
  settings,
  customPages,
  retailerLinks,
  onOpenAddRetailer,
  onOpenEditRetailer,
  onToggleRetailerPublish,
  onDeleteRetailer,
  onOpenAddBadge,
  onOpenEditBadge,
  onToggleBadgeVisible,
  onDeleteBadge,
  onOpenAddContact,
  onOpenEditContact,
  onToggleContactVisible,
  onDeleteContact,
  onOpenAddPromo,
  onOpenEditPromo,
  onTogglePromoVisible,
  onDeletePromo
}) => {
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const navItems: NavMenuItem[] = [...(settings.headerNavItems || DEFAULT_HEADER_NAV_ITEMS)].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );
  const headerCta: HeaderCtaConfig = settings.headerCta || DEFAULT_HEADER_CTA;
  const footerGroups: FooterLinkGroup[] = [...(settings.footerGroups || DEFAULT_FOOTER_GROUPS)].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  // Header Nav modal
  const [isNavModalOpen, setIsNavModalOpen] = useState(false);
  const [editingNav, setEditingNav] = useState<NavMenuItem | null>(null);
  const [navForm, setNavForm] = useState<Partial<NavMenuItem>>({});
  const [navError, setNavError] = useState<string | null>(null);
  const [pendingDeleteNav, setPendingDeleteNav] = useState<NavMenuItem | null>(null);

  // Header CTA state
  const [ctaDraft, setCtaDraft] = useState<HeaderCtaConfig>({ ...headerCta });

  // Footer Group modal
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<FooterLinkGroup | null>(null);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupVisible, setGroupVisible] = useState(true);
  const [pendingDeleteGroup, setPendingDeleteGroup] = useState<FooterLinkGroup | null>(null);

  // Footer Link modal
  const [isFLinkModalOpen, setIsFLinkModalOpen] = useState(false);
  const [targetGroupId, setTargetGroupId] = useState<string>('');
  const [editingFLink, setEditingFLink] = useState<FooterLinkItem | null>(null);
  const [fLinkForm, setFLinkForm] = useState<Partial<FooterLinkItem>>({});
  const [fLinkError, setFLinkError] = useState<string | null>(null);
  const [pendingDeleteFLink, setPendingDeleteFLink] = useState<{
    groupId: string;
    link: FooterLinkItem;
  } | null>(null);

  const notify = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  // --- Header Nav Handlers ---
  const handleOpenAddNav = () => {
    setEditingNav(null);
    setNavForm({
      id: `nav-${Date.now()}`,
      label: '',
      targetType: 'route',
      url: '/shop',
      isVisible: true,
      isRequired: false,
      openInNewTab: false,
      order: navItems.length
    });
    setNavError(null);
    setIsNavModalOpen(true);
  };

  const handleOpenEditNav = (item: NavMenuItem) => {
    setEditingNav(item);
    setNavForm({ ...item });
    setNavError(null);
    setIsNavModalOpen(true);
  };

  const handleSaveNav = (e: React.FormEvent) => {
    e.preventDefault();
    const label = navForm.label?.trim() || '';
    const rawUrl = (navForm.url || '').trim();
    const safeUrl = sanitizePublicUrl(rawUrl);
    if (!label) {
      setNavError('Menu label is required.');
      return;
    }
    if (!safeUrl) {
      setNavError('Please provide a valid internal route (/...), https:// URL, or mailto: email.');
      return;
    }
    const nextItem: NavMenuItem = {
      id: editingNav?.id || navForm.id || `nav-${Date.now()}`,
      label,
      targetType: (navForm.targetType as NavLinkTargetType) || 'route',
      url: safeUrl,
      isVisible: navForm.isVisible !== undefined ? Boolean(navForm.isVisible) : true,
      isRequired: Boolean(editingNav?.isRequired),
      openInNewTab: Boolean(navForm.openInNewTab),
      order: editingNav?.order ?? navItems.length
    };
    const nextList = editingNav
      ? navItems.map(i => (i.id === editingNav.id ? nextItem : i))
      : [...navItems, nextItem];
    storeService.updateSettings({ headerNavItems: nextList });
    setIsNavModalOpen(false);
    notify('Header navigation updated.');
  };

  const handleMoveNav = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= navItems.length) return;
    const copy = [...navItems];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    const reordered = copy.map((item, i) => ({ ...item, order: i }));
    storeService.updateSettings({ headerNavItems: reordered });
  };

  const handleDuplicateNav = (item: NavMenuItem) => {
    const dup: NavMenuItem = {
      ...item,
      id: `nav-${Date.now()}`,
      label: `${item.label} (Copy)`,
      isRequired: false,
      order: navItems.length
    };
    storeService.updateSettings({ headerNavItems: [...navItems, dup] });
    notify('Menu item duplicated.');
  };

  const handleToggleNavVisible = (item: NavMenuItem) => {
    if (item.isRequired && item.isVisible) {
      notify('Required core navigation links cannot be hidden (edit their label or reorder instead).');
      return;
    }
    storeService.updateSettings({
      headerNavItems: navItems.map(i =>
        i.id === item.id ? { ...i, isVisible: !i.isVisible } : i
      )
    });
  };

  const handleResetHeader = () => {
    storeService.updateSettings({
      headerNavItems: DEFAULT_HEADER_NAV_ITEMS.map(i => ({ ...i })),
      headerCta: { ...DEFAULT_HEADER_CTA }
    });
    setCtaDraft({ ...DEFAULT_HEADER_CTA });
    notify('Header menu reset to defaults.');
  };

  const handleSaveHeaderCta = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = sanitizePublicUrl(ctaDraft.url) || '/buying-guides';
    storeService.updateSettings({
      headerCta: { ...ctaDraft, url: safeUrl }
    });
    notify('Header CTA button saved.');
  };

  // --- Footer Group Handlers ---
  const handleOpenAddGroup = () => {
    setEditingGroup(null);
    setGroupTitle('');
    setGroupVisible(true);
    setIsGroupModalOpen(true);
  };

  const handleOpenEditGroup = (grp: FooterLinkGroup) => {
    setEditingGroup(grp);
    setGroupTitle(grp.title);
    setGroupVisible(grp.isVisible);
    setIsGroupModalOpen(true);
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupTitle.trim()) return;
    const nextGroup: FooterLinkGroup = {
      id: editingGroup?.id || `fg-${Date.now()}`,
      title: groupTitle.trim(),
      isVisible: groupVisible,
      order: editingGroup?.order ?? footerGroups.length,
      links: editingGroup?.links || []
    };
    const nextList = editingGroup
      ? footerGroups.map(g => (g.id === editingGroup.id ? nextGroup : g))
      : [...footerGroups, nextGroup];
    storeService.updateSettings({ footerGroups: nextList });
    setIsGroupModalOpen(false);
    notify('Footer column saved.');
  };

  const handleMoveGroup = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= footerGroups.length) return;
    const copy = [...footerGroups];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    storeService.updateSettings({
      footerGroups: copy.map((g, i) => ({ ...g, order: i }))
    });
  };

  // --- Footer Link Handlers ---
  const handleOpenAddFLink = (groupId: string) => {
    setTargetGroupId(groupId);
    setEditingFLink(null);
    setFLinkForm({
      id: `fl-${Date.now()}`,
      label: '',
      targetType: 'route',
      url: '/about',
      isVisible: true,
      openInNewTab: false
    });
    setFLinkError(null);
    setIsFLinkModalOpen(true);
  };

  const handleOpenEditFLink = (groupId: string, link: FooterLinkItem) => {
    setTargetGroupId(groupId);
    setEditingFLink(link);
    setFLinkForm({ ...link });
    setFLinkError(null);
    setIsFLinkModalOpen(true);
  };

  const handleSaveFLink = (e: React.FormEvent) => {
    e.preventDefault();
    const label = fLinkForm.label?.trim() || '';
    const safeUrl = sanitizePublicUrl(fLinkForm.url);
    if (!label || !safeUrl) {
      setFLinkError('Valid label and URL (/..., https://, or mailto:) required.');
      return;
    }
    const nextGroups = footerGroups.map(grp => {
      if (grp.id !== targetGroupId) return grp;
      const existingLinks = grp.links || [];
      const nextLink: FooterLinkItem = {
        id: editingFLink?.id || fLinkForm.id || `fl-${Date.now()}`,
        label,
        targetType: (fLinkForm.targetType as NavLinkTargetType) || 'route',
        url: safeUrl,
        isVisible: fLinkForm.isVisible !== undefined ? Boolean(fLinkForm.isVisible) : true,
        openInNewTab: Boolean(fLinkForm.openInNewTab),
        order: editingFLink?.order ?? existingLinks.length
      };
      return {
        ...grp,
        links: editingFLink
          ? existingLinks.map(l => (l.id === editingFLink.id ? nextLink : l))
          : [...existingLinks, nextLink]
      };
    });
    storeService.updateSettings({ footerGroups: nextGroups });
    setIsFLinkModalOpen(false);
    notify('Footer link saved.');
  };

  const handleMoveFLink = (groupId: string, idx: number, dir: -1 | 1) => {
    const nextGroups = footerGroups.map(grp => {
      if (grp.id !== groupId) return grp;
      const links = [...(grp.links || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const target = idx + dir;
      if (target < 0 || target >= links.length) return grp;
      [links[idx], links[target]] = [links[target], links[idx]];
      return { ...grp, links: links.map((l, i) => ({ ...l, order: i })) };
    });
    storeService.updateSettings({ footerGroups: nextGroups });
  };

  const footerBadges = settings.footerBadges || [];
  const contactDetails = settings.contactDetails || [];
  const promoTexts = settings.promoTexts || [];

  return (
    <div className="space-y-6">
      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* 1. Unified Desktop & Mobile Header Navigation */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Menu className="w-4 h-4 text-emerald-600" />
              <span>Header Navigation (Desktop &amp; Mobile Synced)</span>
            </h2>
            <p className="text-xs text-slate-500">
              Both the desktop top bar and mobile drawer render directly from this list. Required routes stay protected while optional links can be added, reordered, hidden, or deleted.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetHeader}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Header</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddNav}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Nav Item</span>
            </button>
          </div>
        </div>

        {navItems.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3 text-xs">
            <p className="text-slate-500">No header items configured.</p>
            <button
              type="button"
              onClick={handleOpenAddNav}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Nav Item</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {navItems.map((item, idx) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{item.label}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
                      {item.targetType}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        item.isVisible
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {item.isVisible ? 'Visible' : 'Hidden'}
                    </span>
                    {item.isRequired && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                        Core Route
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 truncate mt-0.5">{item.url}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMoveNav(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                    title="Move Left / Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveNav(idx, 1)}
                    disabled={idx === navItems.length - 1}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                    title="Move Right / Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleNavVisible(item)}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    {item.isVisible ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateNav(item)}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                    title="Duplicate"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Duplicate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditNav(item)}
                    className="p-1.5 text-slate-500 hover:text-emerald-600 cursor-pointer"
                    title="Edit"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {!item.isRequired && (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteNav(item)}
                      className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Header Optional CTA Button */}
        <form
          onSubmit={handleSaveHeaderCta}
          className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white">
                Header Highlight CTA Button (Optional)
              </h4>
              <p className="text-[11px] text-slate-500">
                Displays a colored action button on the right side of the header (desktop &amp; mobile).
              </p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={Boolean(ctaDraft.isVisible)}
                onChange={e => setCtaDraft({ ...ctaDraft, isVisible: e.target.checked })}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>Show CTA Button</span>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={ctaDraft.label}
              onChange={e => setCtaDraft({ ...ctaDraft, label: e.target.value })}
              placeholder="Button Label"
              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            <select
              value={ctaDraft.targetType}
              onChange={e =>
                setCtaDraft({ ...ctaDraft, targetType: e.target.value as NavLinkTargetType })
              }
              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="route">Internal Route</option>
              <option value="external">External HTTPS</option>
              <option value="mailto">Mailto Email</option>
            </select>
            <input
              type="text"
              value={ctaDraft.url}
              onChange={e => setCtaDraft({ ...ctaDraft, url: e.target.value })}
              placeholder="/buying-guides or https://..."
              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Header CTA</span>
            </button>
          </div>
        </form>
      </div>

      {/* 2. Footer Link Groups & Columns */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Footer Columns &amp; Navigation Links
            </h2>
            <p className="text-xs text-slate-500">
              Manage footer groups and nested links (including custom pages, policy routes, external links, or mailto links). Staff Login stays accessible in the footer bar.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                storeService.updateSettings({
                  footerGroups: DEFAULT_FOOTER_GROUPS.map(g => ({
                    ...g,
                    links: g.links.map(l => ({ ...l }))
                  }))
                });
                notify('Footer link groups reset to defaults.');
              }}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Footer Groups</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddGroup}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Footer Group</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {footerGroups.map((group, gIdx) => {
            const links = [...(group.links || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            return (
              <div
                key={group.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {group.title}
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
                      {group.isVisible ? 'Visible' : 'Hidden'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => handleMoveGroup(gIdx, -1)}
                      disabled={gIdx === 0}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveGroup(gIdx, 1)}
                      disabled={gIdx === footerGroups.length - 1}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        storeService.updateSettings({
                          footerGroups: footerGroups.map(g =>
                            g.id === group.id ? { ...g, isVisible: !g.isVisible } : g
                          )
                        })
                      }
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                    >
                      {group.isVisible ? 'Hide Group' : 'Show Group'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditGroup(group)}
                      className="p-1.5 text-slate-500 hover:text-emerald-600 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteGroup(group)}
                      className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAddFLink(group.id)}
                      className="px-3 py-1 bg-slate-900 dark:bg-slate-800 text-white rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Link</span>
                    </button>
                  </div>
                </div>

                {links.length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic">No links in this group yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {links.map((lnk, lIdx) => (
                      <div
                        key={lnk.id}
                        className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {lnk.label}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500 truncate">
                            {lnk.url}
                          </span>
                          {!lnk.isVisible && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
                              Hidden
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveFLink(group.id, lIdx, -1)}
                            disabled={lIdx === 0}
                            className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveFLink(group.id, lIdx, 1)}
                            disabled={lIdx === links.length - 1}
                            className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextGroups = footerGroups.map(g =>
                                g.id === group.id
                                  ? {
                                      ...g,
                                      links: g.links.map(l =>
                                        l.id === lnk.id ? { ...l, isVisible: !l.isVisible } : l
                                      )
                                    }
                                  : g
                              );
                              storeService.updateSettings({ footerGroups: nextGroups });
                            }}
                            className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] cursor-pointer"
                          >
                            {lnk.isVisible ? 'Hide' : 'Show'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditFLink(group.id, lnk)}
                            className="p-1 text-slate-500 hover:text-emerald-600 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDeleteFLink({ groupId: group.id, link: lnk })
                            }
                            className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Retailer Directory Links (Footer Column) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Link2 className="w-4 h-4 text-emerald-600" />
              <span>Retailer Directory Links (Shown in Footer)</span>
            </h2>
            <p className="text-xs text-slate-500">
              Manage external retailer links displayed in the footer directory column. Optional affiliate URLs remain empty until added.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddRetailer}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Retailer Link</span>
          </button>
        </div>

        {retailerLinks.length === 0 ? (
          <p className="text-xs text-slate-500 p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center">
            No retailer links configured yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {retailerLinks.map(link => (
              <div
                key={link.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{link.label}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
                      {link.platform}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 truncate mt-0.5">{link.url}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleRetailerPublish(link)}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    {link.isPublished ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEditRetailer(link)}
                    className="p-1.5 text-slate-500 hover:text-emerald-600 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRetailer(link)}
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

      {/* 4. Announcement Notices, Footer Badges & Extra Contact Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Footer Badges */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Footer Badges</h3>
            <button
              type="button"
              onClick={onOpenAddBadge}
              className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {footerBadges.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No badges configured.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {footerBadges.map(b => (
                <div
                  key={b.id}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2"
                >
                  <span className="font-semibold truncate">{b.title}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleBadgeVisible(b)}
                      className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] cursor-pointer"
                    >
                      {b.isVisible ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEditBadge(b)}
                      className="p-1 text-slate-500 hover:text-emerald-600 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBadge(b)}
                      className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Contact Details */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Contact Items</h3>
            <button
              type="button"
              onClick={onOpenAddContact}
              className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {contactDetails.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No extra contact items added.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {contactDetails.map(c => (
                <div
                  key={c.id}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{c.label}</p>
                    <p className="text-[10px] font-mono text-slate-500 truncate">{c.value}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleContactVisible(c)}
                      className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] cursor-pointer"
                    >
                      {c.isVisible ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEditContact(c)}
                      className="p-1 text-slate-500 hover:text-emerald-600 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteContact(c)}
                      className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Promo Notices */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Announcement &amp; Footer Notices
            </h3>
            <button
              type="button"
              onClick={onOpenAddPromo}
              className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {promoTexts.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No announcement strips configured.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {promoTexts.map(p => (
                <div
                  key={p.id}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{p.text}</p>
                    <p className="text-[10px] font-mono text-slate-500">{p.location}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTogglePromoVisible(p)}
                      className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] cursor-pointer"
                    >
                      {p.isVisible ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEditPromo(p)}
                      className="p-1 text-slate-500 hover:text-emerald-600 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePromo(p)}
                      className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Header Nav Item Modal */}
      {isNavModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingNav ? 'Edit Header Menu Item' : 'Add Header Menu Item'}
            </h3>
            <form onSubmit={handleSaveNav} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Label *</label>
                <input
                  type="text"
                  required
                  value={navForm.label || ''}
                  onChange={e => setNavForm({ ...navForm, label: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Link Type</label>
                <select
                  value={navForm.targetType || 'route'}
                  onChange={e =>
                    setNavForm({ ...navForm, targetType: e.target.value as NavLinkTargetType })
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="route">Internal Route (/...)</option>
                  <option value="external">External Website (https://...)</option>
                  <option value="mailto">Email Link (mailto:...)</option>
                </select>
              </div>
              {(navForm.targetType || 'route') === 'route' && (
                <div>
                  <label className="block font-semibold mb-1">Quick Route Preset</label>
                  <select
                    value=""
                    onChange={e => {
                      if (e.target.value) setNavForm({ ...navForm, url: e.target.value });
                    }}
                    className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="">-- Pick a built-in or custom page route --</option>
                    {ROUTE_PRESETS.map(p => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                    {customPages.map(cp => (
                      <option key={cp.id} value={`/pages/${cp.slug}`}>
                        Custom Page: {cp.title} (/pages/{cp.slug})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1">URL / Destination *</label>
                <input
                  type="text"
                  required
                  value={navForm.url || ''}
                  onChange={e => setNavForm({ ...navForm, url: e.target.value })}
                  placeholder="/buying-guides or https://... or mailto:..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                />
              </div>
              {navError && <p className="text-rose-600 font-semibold">{navError}</p>}
              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={navForm.isVisible !== false}
                    onChange={e => setNavForm({ ...navForm, isVisible: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Visible in header &amp; mobile drawer</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(navForm.openInNewTab)}
                    onChange={e => setNavForm({ ...navForm, openInNewTab: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Open in new tab</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNavModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Menu Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer Group Modal */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingGroup ? 'Edit Footer Column' : 'Add Footer Column'}
            </h3>
            <form onSubmit={handleSaveGroup} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Column Heading *</label>
                <input
                  type="text"
                  required
                  value={groupTitle}
                  onChange={e => setGroupTitle(e.target.value)}
                  placeholder="e.g. Company & Policies"
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={groupVisible}
                  onChange={e => setGroupVisible(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Visible in footer</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer Link Modal */}
      {isFLinkModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingFLink ? 'Edit Footer Link' : 'Add Footer Link'}
            </h3>
            <form onSubmit={handleSaveFLink} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Link Label *</label>
                <input
                  type="text"
                  required
                  value={fLinkForm.label || ''}
                  onChange={e => setFLinkForm({ ...fLinkForm, label: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Target Type</label>
                <select
                  value={fLinkForm.targetType || 'route'}
                  onChange={e =>
                    setFLinkForm({ ...fLinkForm, targetType: e.target.value as NavLinkTargetType })
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="route">Internal Route</option>
                  <option value="external">External HTTPS</option>
                  <option value="mailto">Mailto Email</option>
                </select>
              </div>
              {(fLinkForm.targetType || 'route') === 'route' && (
                <select
                  value=""
                  onChange={e => {
                    if (e.target.value) setFLinkForm({ ...fLinkForm, url: e.target.value });
                  }}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  <option value="">-- Pick a route preset --</option>
                  {ROUTE_PRESETS.map(p => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                  {customPages.map(cp => (
                    <option key={cp.id} value={`/pages/${cp.slug}`}>
                      Custom Page: {cp.title}
                    </option>
                  ))}
                </select>
              )}
              <div>
                <label className="block font-semibold mb-1">URL *</label>
                <input
                  type="text"
                  required
                  value={fLinkForm.url || ''}
                  onChange={e => setFLinkForm({ ...fLinkForm, url: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                />
              </div>
              {fLinkError && <p className="text-rose-600 font-semibold">{fLinkError}</p>}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fLinkForm.isVisible !== false}
                  onChange={e => setFLinkForm({ ...fLinkForm, isVisible: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Visible in footer</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFLinkModalOpen(false)}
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

      {/* Confirmation Dialogs */}
      {(pendingDeleteNav || pendingDeleteGroup || pendingDeleteFLink) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
              <AlertTriangle className="w-4 h-4" />
              <span>Confirm Deletion</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              {pendingDeleteNav
                ? `Remove header menu item "${pendingDeleteNav.label}"?`
                : pendingDeleteGroup
                ? `Remove footer group "${pendingDeleteGroup.title}" and all its links?`
                : `Remove footer link "${pendingDeleteFLink?.link.label}"?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingDeleteNav(null);
                  setPendingDeleteGroup(null);
                  setPendingDeleteFLink(null);
                }}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pendingDeleteNav) {
                    storeService.updateSettings({
                      headerNavItems: navItems.filter(i => i.id !== pendingDeleteNav.id)
                    });
                    setPendingDeleteNav(null);
                  } else if (pendingDeleteGroup) {
                    storeService.updateSettings({
                      footerGroups: footerGroups.filter(g => g.id !== pendingDeleteGroup.id)
                    });
                    setPendingDeleteGroup(null);
                  } else if (pendingDeleteFLink) {
                    storeService.updateSettings({
                      footerGroups: footerGroups.map(g =>
                        g.id === pendingDeleteFLink.groupId
                          ? {
                              ...g,
                              links: g.links.filter(l => l.id !== pendingDeleteFLink.link.id)
                            }
                          : g
                      )
                    });
                    setPendingDeleteFLink(null);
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
