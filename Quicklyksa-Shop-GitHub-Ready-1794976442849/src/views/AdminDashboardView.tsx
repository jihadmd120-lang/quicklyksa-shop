import React, { useState, useEffect } from 'react';
import {
  Product,
  Category,
  AdSlot,
  StoreSettings,
  Currency,
  AffiliatePlatform,
  HomepageSection,
  RetailerLink,
  BuyingGuide,
  BuyingGuideComparisonItem,
  FooterBadge,
  ContactDetailItem,
  PromoTextItem,
  AdPlacement,
  AdType,
  CustomPage,
  MediaAsset,
  LabeledLink,
  GuideProductButton
} from '../types';
import { processAndUploadImage } from '../utils/imageUpload';
import {
  compareByDisplayOrder,
  compareByHomeOrder,
  getManualOrder,
  withManualOrder,
  getHomeOrder,
  withHomeOrder,
  hasTag,
  withTag,
  BEST_SELLER_TAG,
  DEAL_TAG,
  TRENDING_TAG,
  UNDER_50_TAG,
  UNDER_100_TAG,
  GIFT_TAG,
  displayCategoryName
} from '../utils/productOrder';
import {
  sanitizePublicUrl,
  validateExternalHttpsUrl,
  normalizeMediaAttachment,
  resolveMediaSrc
} from '../utils/urlAndMedia';
import { storeService, StorageMode } from '../services/storeService';
import { generateSourceCodeZip, triggerDownload, ExportZipMode } from '../services/exportService';
import { SiteBrandingTab } from '../components/admin/SiteBrandingTab';
import { HeaderFooterTab } from '../components/admin/HeaderFooterTab';
import { HomepagePagesTab } from '../components/admin/HomepagePagesTab';
import { MediaLibraryTab } from '../components/admin/MediaLibraryTab';
import { ChatbotSettingsTab } from '../components/admin/ChatbotSettingsTab';
import { MediaPickerField } from '../components/admin/MediaPickerField';
import {
  Package,
  FolderTree,
  Megaphone,
  Settings,
  Download,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Search,
  ExternalLink,
  RotateCcw,
  Save,
  HardDrive,
  LogOut,
  Upload,
  Image as ImageIcon,
  Star,
  ArrowUp,
  ArrowDown,
  BookOpen,
  Layout,
  Menu,
  AlertTriangle,
  Copy,
  Film,
  FolderGit2,
  Bot,
  GripVertical
} from 'lucide-react';

interface AdminDashboardViewProps {
  products: Product[];
  categories: Category[];
  homepageSections: HomepageSection[];
  ads: AdSlot[];
  retailerLinks: RetailerLink[];
  buyingGuides: BuyingGuide[];
  customPages: CustomPage[];
  mediaLibrary: MediaAsset[];
  settings: StoreSettings;
  currency: Currency;
  onExitAdmin: () => void;
  onLogout?: () => void;
}

type AdminTab =
  | 'site-branding'
  | 'header-footer'
  | 'homepage-pages'
  | 'categories'
  | 'products'
  | 'guides'
  | 'ads'
  | 'media'
  | 'chatbot';

type DeleteTarget =
  | { type: 'product'; id: string; label: string }
  | { type: 'category'; id: string; label: string }
  | { type: 'ad'; id: string; label: string }
  | { type: 'retailer'; id: string; label: string }
  | { type: 'guide'; id: string; label: string }
  | { type: 'badge'; id: string; label: string }
  | { type: 'contact'; id: string; label: string }
  | { type: 'promo'; id: string; label: string }
  | null;

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  products,
  categories,
  homepageSections,
  ads,
  retailerLinks,
  buyingGuides,
  customPages,
  mediaLibrary,
  settings,
  onExitAdmin,
  onLogout
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('site-branding');
  const [productSearch, setProductSearch] = useState('');
  // Drag-to-reorder state for the Products list (mouse and touch).
  const [orderDraft, setOrderDraft] = useState<string[] | null>(null);
  const [dragProductId, setDragProductId] = useState<string | null>(null);
  // Which list is being arranged: whole shop, the homepage, or one category (by slug).
  const [arrangeView, setArrangeView] = useState<string>('all');
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [replacementCategoryId, setReplacementCategoryId] = useState<string>('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Sync status
  const [isSyncingDisk, setIsSyncingDisk] = useState(false);
  const [diskSyncSuccess, setDiskSyncSuccess] = useState(false);
  const [diskSyncErrorMsg, setDiskSyncErrorMsg] = useState<string | null>(
    storeService.getLastSyncError()
  );
  const [storageMode, setStorageMode] = useState<StorageMode>(storeService.getStorageMode());

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportMode, setExportMode] = useState<ExportZipMode | null>(null);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportError, setExportError] = useState(false);

  // Product modal state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [productSavedNotice, setProductSavedNotice] = useState(false);
  const [prodForm, setProdForm] = useState<Partial<Product>>({});
  const [prodSpecRows, setProdSpecRows] = useState<Array<{ key: string; value: string }>>([]);

  // Category modal state
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catIcon, setCatIcon] = useState('Sparkles');
  const [catImage, setCatImage] = useState('');
  const [catPublished, setCatPublished] = useState(true);

  // Ad Slot modal state
  const [isAdModalOpen, setIsAdModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<AdSlot | null>(null);
  const [adForm, setAdForm] = useState<Partial<AdSlot>>({});

  // Retailer Link modal state
  const [isRetailerModalOpen, setIsRetailerModalOpen] = useState(false);
  const [editingRetailer, setEditingRetailer] = useState<RetailerLink | null>(null);
  const [retailerForm, setRetailerForm] = useState<Partial<RetailerLink>>({});

  // Buying Guide modal state
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [editingGuide, setEditingGuide] = useState<BuyingGuide | null>(null);
  const [guideForm, setGuideForm] = useState<Partial<BuyingGuide>>({});

  // Footer Badge modal state
  const [isBadgeModalOpen, setIsBadgeModalOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState<FooterBadge | null>(null);
  const [badgeForm, setBadgeForm] = useState<Partial<FooterBadge>>({});

  // Contact Detail modal state
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<ContactDetailItem | null>(null);
  const [contactForm, setContactForm] = useState<Partial<ContactDetailItem>>({});

  // Promo Text modal state
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PromoTextItem | null>(null);
  const [promoForm, setPromoForm] = useState<Partial<PromoTextItem>>({});

  useEffect(() => {
    const unsub = storeService.subscribe(() => {
      setStorageMode(storeService.getStorageMode());
      setDiskSyncErrorMsg(storeService.getLastSyncError());
    });
    return () => unsub();
  }, []);

  const handleManualDiskSync = async () => {
    setIsSyncingDisk(true);
    setDiskSyncErrorMsg(null);
    try {
      const res = await storeService.syncToSourceFiles();
      setStorageMode(storeService.getStorageMode());
      if (res.success) {
        setDiskSyncSuccess(true);
        setTimeout(() => setDiskSyncSuccess(false), 4000);
      } else {
        setDiskSyncErrorMsg(
          res.message || 'Shared server storage unavailable — saved locally in this browser only.'
        );
      }
    } catch {
      setDiskSyncErrorMsg('Shared server storage unavailable — saved locally in this browser only.');
    } finally {
      setIsSyncingDisk(false);
    }
  };

  const handleExportZip = async (mode: ExportZipMode = 'full') => {
    setIsExporting(true);
    setExportMode(mode);
    setExportError(false);
    try {
      const blob = await generateSourceCodeZip(mode);
      const filename =
        mode === 'github'
          ? `Quicklyksa-Shop-GitHub-Ready-${Date.now()}.zip`
          : `Quicklyksa-Shop-Full-With-Dist-${Date.now()}.zip`;
      triggerDownload(blob, filename);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 4000);
    } catch {
      setExportError(true);
      setTimeout(() => setExportError(false), 5000);
    } finally {
      setIsExporting(false);
      setExportMode(null);
    }
  };

  // KPIs
  const totalAffiliateClicks = products.reduce((sum, p) => sum + (p.affiliateClicks || 0), 0);
  const publishedProductsCount = products.filter(p => p.isPublished).length;
  const publishedGuidesCount = buyingGuides.filter(g => g.isPublished).length;
  const activeAdsCount = ads.filter(a => a.isActive).length;

  // --- Product Handlers ---
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setImageUrlInput('');
    setImageUploadError(null);
    setProdForm({
      id: `prod-${Date.now()}`,
      name: '',
      slug: '',
      category: categories[0]?.name || 'Audio & Acoustics',
      categorySlug: categories[0]?.slug || 'audio-acoustics',
      price: 0,
      discountPrice: undefined,
      hasAuthorizedPrice: false,
      hasVerifiedRating: false,
      stock: 0,
      description: '',
      shortDescription: '',
      images: [],
      video: undefined,
      rating: 0,
      reviewCount: 0,
      isFeatured: false,
      isPublished: true,
      productUrl: '',
      affiliateUrl: '',
      affiliatePlatform: 'Amazon',
      ctaLabel: '',
      secondaryProductUrl: '',
      secondaryAffiliateUrl: '',
      secondaryPlatform: 'Noon',
      secondaryCtaLabel: '',
      extraLinks: [],
      affiliateCoupon: '',
      affiliateClicks: 0,
      specs: {},
      tags: [],
      createdAt: new Date().toISOString()
    });
    setProdSpecRows([]);
    setIsProductModalOpen(true);
  };

  const sortedProductsForAdmin = [...products].sort(compareByDisplayOrder);

  const viewProductsForAdmin =
    arrangeView === 'home'
      ? [...products].sort(compareByHomeOrder)
      : arrangeView === 'all'
      ? sortedProductsForAdmin
      : sortedProductsForAdmin.filter(p => p.categorySlug === arrangeView);

  const commitProductOrder = (ids: string[]) => {
    ids.forEach((id, idx) => {
      const prod = products.find(p => p.id === id);
      if (!prod) return;
      const order = (idx + 1) * 10;
      if (getManualOrder(prod) !== order) {
        storeService.saveProduct(withManualOrder(prod, order));
      }
    });
  };

  // Saves the order of the list currently being arranged.
  const commitViewOrder = (ids: string[]) => {
    if (arrangeView === 'home') {
      ids.forEach((id, idx) => {
        const prod = products.find(p => p.id === id);
        if (!prod) return;
        const order = (idx + 1) * 10;
        if (getHomeOrder(prod) !== order) {
          storeService.saveProduct(withHomeOrder(prod, order));
        }
      });
      return;
    }
    if (arrangeView === 'all') {
      commitProductOrder(ids);
      return;
    }
    // One category: put its products, in the new order, back into the places
    // they hold in the overall shop order, so other categories don't move.
    const globalIds = sortedProductsForAdmin.map(p => p.id);
    const inView = new Set(ids);
    let next = 0;
    const merged = globalIds.map(id => (inView.has(id) ? ids[next++] : id));
    commitProductOrder(merged);
  };

  const moveProductByStep = (id: string, step: number) => {
    const ids = viewProductsForAdmin.map(p => p.id);
    const from = ids.indexOf(id);
    const to = from + step;
    if (from < 0 || to < 0 || to >= ids.length) return;
    ids.splice(from, 1);
    ids.splice(to, 0, id);
    commitViewOrder(ids);
  };

  const handleDragHandleDown = (e: React.PointerEvent<HTMLElement>, id: string) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragProductId(id);
    setOrderDraft(viewProductsForAdmin.map(p => p.id));
  };

  const handleDragHandleMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragProductId || !orderDraft) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const row = el?.closest('tr[data-product-id]') as HTMLElement | null;
    const overId = row?.dataset.productId;
    if (!overId || overId === dragProductId) return;
    const next = [...orderDraft];
    const from = next.indexOf(dragProductId);
    const to = next.indexOf(overId);
    if (from < 0 || to < 0) return;
    next.splice(from, 1);
    next.splice(to, 0, dragProductId);
    setOrderDraft(next);
  };

  const handleDragHandleUp = () => {
    if (orderDraft) commitViewOrder(orderDraft);
    setOrderDraft(null);
    setDragProductId(null);
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setImageUrlInput('');
    setImageUploadError(null);
    setProdForm({
      ...prod,
      extraLinks: prod.extraLinks ? [...prod.extraLinks] : [],
      specs: prod.specs ? { ...prod.specs } : {}
    });
    setProdSpecRows(
      Object.entries(prod.specs || {}).map(([key, value]) => ({ key, value }))
    );
    setIsProductModalOpen(true);
  };

  const handleDuplicateProduct = (prod: Product) => {
    const now = new Date().toISOString();
    storeService.saveProduct({
      ...prod,
      id: `prod-${Date.now()}`,
      name: `${prod.name} (Copy)`,
      slug: `${prod.slug || prod.id}-copy-${Math.floor(Math.random() * 1000)}`,
      isPublished: false,
      affiliateClicks: 0,
      createdAt: now
    });
    setProductSavedNotice(true);
    setTimeout(() => setProductSavedNotice(false), 3000);
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingImage(true);
    setImageUploadError(null);
    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;
        const url = await processAndUploadImage(file);
        uploadedUrls.push(url);
        storeService.saveMediaAsset({
          id: `media-${Date.now()}-${i}`,
          title: file.name.replace(/\.[^.]+$/, '') || 'Product Image',
          kind: 'image',
          url,
          alt: prodForm.name || file.name,
          filename: file.name,
          mimeType: file.type,
          sourceType: 'upload',
          createdAt: new Date().toISOString()
        });
      }

      if (uploadedUrls.length > 0) {
        setProdForm(prev => {
          const existing = (prev.images || []).filter(
            img => img && img.trim() !== '' && (editingProduct || img !== '/images/hero.jpg')
          );
          return {
            ...prev,
            images: [...existing, ...uploadedUrls]
          };
        });
      }
    } catch (err: unknown) {
      setImageUploadError(
        err instanceof Error ? err.message : 'Could not upload image. Check session and file format.'
      );
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const safe = sanitizePublicUrl(imageUrlInput.trim(), true);
    if (!safe) {
      setImageUploadError('Please enter a valid https://, http://, or /images/ URL.');
      return;
    }
    setImageUploadError(null);
    setProdForm(prev => {
      const existing = (prev.images || []).filter(img => img && img.trim() !== '');
      return {
        ...prev,
        images: [...existing, safe]
      };
    });
    setImageUrlInput('');
  };

  const handleSetPrimaryImage = (index: number) => {
    setProdForm(prev => {
      const imgs = [...(prev.images || [])];
      if (index <= 0 || index >= imgs.length) return prev;
      const [chosen] = imgs.splice(index, 1);
      return { ...prev, images: [chosen, ...imgs] };
    });
  };

  const handleRemoveImage = (index: number) => {
    setProdForm(prev => ({
      ...prev,
      images: (prev.images || []).filter((_, i) => i !== index)
    }));
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodForm.name?.trim()) return;

    const slug =
      prodForm.slug?.trim() ||
      prodForm.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const cleanImages = (prodForm.images || []).map(img => img.trim()).filter(Boolean);
    const normalizedImages = (cleanImages.length > 0 ? cleanImages : ['/images/hero.jpg']).map(
      img => img.replace('/src/assets/images/', '/images/')
    );

    const matchedCategory = categories.find(
      c => c.name === prodForm.category || c.slug === prodForm.categorySlug
    );

    const validExtraLinks = (prodForm.extraLinks || []).filter(
      l => l.label.trim() && sanitizePublicUrl(l.url)
    );

    const cleanedSpecs: Record<string, string> = {};
    prodSpecRows.forEach(row => {
      const k = row.key.trim();
      const v = row.value.trim();
      if (k && v) {
        cleanedSpecs[k] = v;
      }
    });

    const productToSave: Product = {
      id: editingProduct?.id || prodForm.id || `prod-${Date.now()}`,
      name: prodForm.name.trim(),
      slug: slug || `prod-${Date.now()}`,
      description: prodForm.description || prodForm.shortDescription || '',
      shortDescription: prodForm.shortDescription || '',
      price: Number(prodForm.price) || 0,
      discountPrice: prodForm.discountPrice ? Number(prodForm.discountPrice) : undefined,
      hasAuthorizedPrice: Boolean(prodForm.hasAuthorizedPrice),
      hasVerifiedRating: Boolean(prodForm.hasVerifiedRating),
      category: matchedCategory?.name || prodForm.category || categories[0]?.name || 'General',
      categorySlug:
        matchedCategory?.slug || prodForm.categorySlug || categories[0]?.slug || 'general',
      stock: Number(prodForm.stock) || 0,
      images: normalizedImages,
      video: prodForm.video?.url ? prodForm.video : undefined,
      rating: Number(prodForm.rating) || 0,
      reviewCount: Number(prodForm.reviewCount) || 0,
      isFeatured: Boolean(prodForm.isFeatured),
      isPublished: prodForm.isPublished !== undefined ? Boolean(prodForm.isPublished) : true,
      productUrl: validateExternalHttpsUrl(prodForm.productUrl),
      affiliateUrl: validateExternalHttpsUrl(prodForm.affiliateUrl),
      affiliatePlatform: prodForm.affiliatePlatform || 'Amazon',
      ctaLabel: prodForm.ctaLabel?.trim() || undefined,
      secondaryProductUrl: validateExternalHttpsUrl(prodForm.secondaryProductUrl),
      secondaryAffiliateUrl: validateExternalHttpsUrl(prodForm.secondaryAffiliateUrl),
      secondaryPlatform: prodForm.secondaryPlatform || undefined,
      secondaryCtaLabel: prodForm.secondaryCtaLabel?.trim() || undefined,
      extraLinks: validExtraLinks,
      affiliateCoupon: prodForm.affiliateCoupon?.trim() || '',
      affiliateClicks: editingProduct?.affiliateClicks || 0,
      primeEligible: Boolean(prodForm.primeEligible),
      specs: cleanedSpecs,
      tags: prodForm.tags || [],
      createdAt: editingProduct?.createdAt || new Date().toISOString()
    };

    storeService.saveProduct(productToSave);
    setIsProductModalOpen(false);
    setProductSavedNotice(true);
    setTimeout(() => setProductSavedNotice(false), 4000);
  };

  // --- Category Handlers ---
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCatName('');
    setCatSlug('');
    setCatDesc('');
    setCatIcon('Sparkles');
    setCatImage('');
    setCatPublished(true);
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatSlug(cat.slug);
    setCatDesc(cat.description);
    setCatIcon(cat.iconName || 'Sparkles');
    setCatImage(cat.image || '');
    setCatPublished(cat.isPublished !== false);
    setIsCategoryModalOpen(true);
  };

  const handleDuplicateCategory = (cat: Category) => {
    storeService.saveCategory({
      ...cat,
      id: `cat-${Date.now()}`,
      name: `${cat.name} (Copy)`,
      slug: `${cat.slug}-copy-${Math.floor(Math.random() * 1000)}`,
      itemCount: 0,
      order: categories.length,
      isPublished: false
    });
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const slug =
      catSlug.trim() ||
      catName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    storeService.saveCategory({
      id: editingCategory?.id || `cat-${Date.now()}`,
      name: catName.trim(),
      slug: slug || `cat-${Date.now()}`,
      description: catDesc.trim(),
      iconName: catIcon,
      image: catImage.trim() || undefined,
      isPublished: catPublished,
      itemCount: editingCategory?.itemCount || 0,
      order: editingCategory?.order ?? categories.length
    });
    setIsCategoryModalOpen(false);
  };

  const handleMoveCategory = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    const ids = categories.map(c => c.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    storeService.reorderCategories(ids);
  };

  const handleRequestDeleteCategory = (cat: Category) => {
    const alternatives = categories.filter(c => c.id !== cat.id);
    setReplacementCategoryId(alternatives[0]?.id || '');
    setDeleteTarget({ type: 'category', id: cat.id, label: cat.name });
  };

  // --- Ad Slot Handlers ---
  const handleOpenAddAd = () => {
    setEditingAd(null);
    setAdForm({
      id: `ad-${Date.now()}`,
      placement: 'top_banner',
      title: '',
      subtitle: '',
      type: 'banner',
      targetUrl: '',
      ctaText: 'Learn More',
      imageUrl: '',
      media: undefined,
      badgeText: 'Notice',
      scriptCode: '',
      isActive: true,
      impressions: 0,
      clicks: 0,
      dimensions: 'Responsive'
    });
    setIsAdModalOpen(true);
  };

  const handleOpenEditAd = (ad: AdSlot) => {
    setEditingAd(ad);
    setAdForm({
      ...ad,
      media: normalizeMediaAttachment(ad.media, ad.imageUrl)
    });
    setIsAdModalOpen(true);
  };

  const handleDuplicateAd = (ad: AdSlot) => {
    storeService.saveAd({
      ...ad,
      id: `ad-${Date.now()}`,
      title: `${ad.title} (Copy)`,
      isActive: false,
      impressions: 0,
      clicks: 0
    });
  };

  const handleSaveAd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adForm.title?.trim()) return;
    const media = adForm.media?.url ? adForm.media : undefined;
    storeService.saveAd({
      id: editingAd?.id || adForm.id || `ad-${Date.now()}`,
      placement: (adForm.placement as AdPlacement) || 'top_banner',
      title: adForm.title.trim(),
      subtitle: adForm.subtitle?.trim() || '',
      type: (adForm.type as AdType) || 'banner',
      imageUrl: media?.kind === 'image' ? media.url : adForm.imageUrl?.trim() || '',
      media,
      ctaText: adForm.ctaText?.trim() || undefined,
      targetUrl: adForm.targetUrl ? sanitizePublicUrl(adForm.targetUrl) : '',
      badgeText: adForm.badgeText?.trim() || 'Banner',
      scriptCode: adForm.scriptCode || '',
      isActive: Boolean(adForm.isActive),
      impressions: editingAd?.impressions || 0,
      clicks: editingAd?.clicks || 0,
      dimensions: adForm.dimensions || 'Responsive'
    });
    setIsAdModalOpen(false);
  };

  // --- Retailer Link Handlers ---
  const handleOpenAddRetailer = () => {
    setEditingRetailer(null);
    setRetailerForm({
      id: `ret-${Date.now()}`,
      label: '',
      platform: 'Amazon',
      url: '',
      affiliateUrl: '',
      isPublished: true
    });
    setIsRetailerModalOpen(true);
  };

  const handleOpenEditRetailer = (link: RetailerLink) => {
    setEditingRetailer(link);
    setRetailerForm({ ...link });
    setIsRetailerModalOpen(true);
  };

  const handleSaveRetailer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!retailerForm.label?.trim() || !retailerForm.url?.trim()) return;
    storeService.saveRetailerLink({
      id: editingRetailer?.id || retailerForm.id || `ret-${Date.now()}`,
      label: retailerForm.label.trim(),
      platform: (retailerForm.platform as AffiliatePlatform) || 'Amazon',
      url: sanitizePublicUrl(retailerForm.url) || retailerForm.url.trim(),
      affiliateUrl: retailerForm.affiliateUrl ? sanitizePublicUrl(retailerForm.affiliateUrl) : '',
      isPublished: retailerForm.isPublished !== undefined ? Boolean(retailerForm.isPublished) : true
    });
    setIsRetailerModalOpen(false);
  };

  // --- Buying Guide Handlers ---
  const handleOpenAddGuide = () => {
    setEditingGuide(null);
    setGuideForm({
      id: `guide-${Date.now()}`,
      title: '',
      slug: '',
      category: categories[0]?.name || 'Tech Guides',
      summary: '',
      content: '',
      coverImage: '',
      media: undefined,
      productButtons: [],
      extraLinks: [],
      comparisonItems: [],
      isPublished: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    setIsGuideModalOpen(true);
  };

  const handleOpenEditGuide = (guide: BuyingGuide) => {
    setEditingGuide(guide);
    setGuideForm({
      ...guide,
      media: normalizeMediaAttachment(guide.media, guide.coverImage),
      productButtons: guide.productButtons ? guide.productButtons.map(b => ({ ...b })) : [],
      extraLinks: guide.extraLinks ? [...guide.extraLinks] : [],
      comparisonItems: guide.comparisonItems ? [...guide.comparisonItems] : []
    });
    setIsGuideModalOpen(true);
  };

  const handleDuplicateGuide = (guide: BuyingGuide) => {
    const now = new Date().toISOString();
    storeService.saveBuyingGuide({
      ...guide,
      id: `guide-${Date.now()}`,
      title: `${guide.title} (Copy)`,
      slug: `${guide.slug}-copy-${Math.floor(Math.random() * 1000)}`,
      isPublished: false,
      createdAt: now,
      updatedAt: now
    });
  };

  const handleAddProductButton = () => {
    const newBtn: GuideProductButton = {
      id: `btn-${Date.now()}`,
      productName: '',
      label: '',
      productId: '',
      productUrl: '',
      affiliateUrl: '',
      note: ''
    };
    setGuideForm(prev => ({
      ...prev,
      productButtons: [...(prev.productButtons || []), newBtn]
    }));
  };

  const handleUpdateProductButton = (
    idx: number,
    patch: Partial<GuideProductButton>
  ) => {
    setGuideForm(prev => {
      const list = [...(prev.productButtons || [])];
      list[idx] = { ...list[idx], ...patch };
      return { ...prev, productButtons: list };
    });
  };

  const handleRemoveProductButton = (idx: number) => {
    setGuideForm(prev => ({
      ...prev,
      productButtons: (prev.productButtons || []).filter((_, i) => i !== idx)
    }));
  };

  const handleAddComparisonRow = () => {
    const newRow: BuyingGuideComparisonItem = {
      name: '',
      bestFor: '',
      highlights: '',
      retailerName: 'Amazon.sa',
      productUrl: '',
      affiliateUrl: ''
    };
    setGuideForm(prev => ({
      ...prev,
      comparisonItems: [...(prev.comparisonItems || []), newRow]
    }));
  };

  const handleUpdateComparisonRow = (
    idx: number,
    field: keyof BuyingGuideComparisonItem,
    value: string
  ) => {
    setGuideForm(prev => {
      const rows = [...(prev.comparisonItems || [])];
      rows[idx] = { ...rows[idx], [field]: value };
      return { ...prev, comparisonItems: rows };
    });
  };

  const handleRemoveComparisonRow = (idx: number) => {
    setGuideForm(prev => ({
      ...prev,
      comparisonItems: (prev.comparisonItems || []).filter((_, i) => i !== idx)
    }));
  };

  const handleSaveGuide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guideForm.title?.trim()) return;
    const now = new Date().toISOString();
    const slug =
      guideForm.slug?.trim() ||
      guideForm.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const media = guideForm.media?.url ? guideForm.media : undefined;
    const validExtraLinks = (guideForm.extraLinks || []).filter(
      l => l.label.trim() && sanitizePublicUrl(l.url)
    );
    const cleanedProductButtons: GuideProductButton[] = (guideForm.productButtons || [])
      .filter(b => b.productName?.trim() || b.productId?.trim())
      .map(b => ({
        id: b.id || `btn-${Date.now()}`,
        productName: b.productName?.trim() || '',
        label: b.label?.trim() || '',
        productId: b.productId?.trim() || undefined,
        productUrl: validateExternalHttpsUrl(b.productUrl),
        affiliateUrl: validateExternalHttpsUrl(b.affiliateUrl),
        note: b.note?.trim() || ''
      }));
    const cleanedComparisonItems = (guideForm.comparisonItems || [])
      .filter(r => r.name.trim())
      .map(r => ({
        ...r,
        productUrl: validateExternalHttpsUrl(r.productUrl),
        affiliateUrl: validateExternalHttpsUrl(r.affiliateUrl)
      }));

    storeService.saveBuyingGuide({
      id: editingGuide?.id || guideForm.id || `guide-${Date.now()}`,
      title: guideForm.title.trim(),
      slug: slug || `guide-${Date.now()}`,
      category: guideForm.category?.trim() || 'Buying Guide',
      summary: guideForm.summary?.trim() || '',
      content: guideForm.content || '',
      coverImage: media?.kind === 'image' ? media.url : guideForm.coverImage?.trim() || '',
      media,
      relatedProductId: guideForm.relatedProductId?.trim() || undefined,
      ctaLabel: guideForm.ctaLabel?.trim() || undefined,
      productButtons: cleanedProductButtons,
      extraLinks: validExtraLinks,
      comparisonItems: cleanedComparisonItems,
      isPublished: guideForm.isPublished !== undefined ? Boolean(guideForm.isPublished) : true,
      createdAt: editingGuide?.createdAt || now,
      updatedAt: now
    });
    setIsGuideModalOpen(false);
  };

  // --- Footer Badges, Contacts, Promo Texts Handlers ---
  const footerBadges = settings.footerBadges || [];
  const contactDetails = settings.contactDetails || [];
  const promoTexts = settings.promoTexts || [];

  const handleSaveBadge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!badgeForm.title?.trim()) return;
    const nextItem: FooterBadge = {
      id: editingBadge?.id || badgeForm.id || `badge-${Date.now()}`,
      title: badgeForm.title.trim(),
      subtitle: badgeForm.subtitle?.trim() || '',
      tone: badgeForm.tone || 'slate',
      isVisible: badgeForm.isVisible !== undefined ? Boolean(badgeForm.isVisible) : true
    };
    const nextList = editingBadge
      ? footerBadges.map(b => (b.id === editingBadge.id ? nextItem : b))
      : [...footerBadges, nextItem];
    storeService.updateSettings({ footerBadges: nextList });
    setIsBadgeModalOpen(false);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.value?.trim()) return;
    const nextItem: ContactDetailItem = {
      id: editingContact?.id || contactForm.id || `cnt-${Date.now()}`,
      label: contactForm.label?.trim() || 'Contact',
      type: contactForm.type || 'email',
      value: contactForm.value.trim(),
      isVisible: contactForm.isVisible !== undefined ? Boolean(contactForm.isVisible) : true
    };
    const nextList = editingContact
      ? contactDetails.map(c => (c.id === editingContact.id ? nextItem : c))
      : [...contactDetails, nextItem];
    storeService.updateSettings({ contactDetails: nextList });
    setIsContactModalOpen(false);
  };

  const handleSavePromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoForm.text?.trim()) return;
    const nextItem: PromoTextItem = {
      id: editingPromo?.id || promoForm.id || `promo-${Date.now()}`,
      location: promoForm.location || 'announcement',
      text: promoForm.text.trim(),
      isVisible: promoForm.isVisible !== undefined ? Boolean(promoForm.isVisible) : true
    };
    const nextList = editingPromo
      ? promoTexts.map(p => (p.id === editingPromo.id ? nextItem : p))
      : [...promoTexts, nextItem];
    storeService.updateSettings({ promoTexts: nextList });
    setIsPromoModalOpen(false);
  };

  // Category delete dependency check
  const categoryInUseProducts =
    deleteTarget?.type === 'category'
      ? storeService.getProductsUsingCategory(deleteTarget.id)
      : [];
  const categoryAlternatives =
    deleteTarget?.type === 'category'
      ? categories.filter(c => c.id !== deleteTarget.id)
      : [];
  const canConfirmDelete =
    deleteTarget?.type !== 'category' ||
    categoryInUseProducts.length === 0 ||
    Boolean(replacementCategoryId && categoryAlternatives.some(a => a.id === replacementCategoryId));

  // --- Unified Delete Confirmation Handler ---
  const handleConfirmDelete = () => {
    if (!deleteTarget || !canConfirmDelete) return;
    switch (deleteTarget.type) {
      case 'product':
        storeService.deleteProduct(deleteTarget.id);
        break;
      case 'category':
        storeService.deleteCategory(
          deleteTarget.id,
          categoryInUseProducts.length > 0 ? replacementCategoryId : undefined
        );
        break;
      case 'ad':
        storeService.deleteAd(deleteTarget.id);
        break;
      case 'retailer':
        storeService.deleteRetailerLink(deleteTarget.id);
        break;
      case 'guide':
        storeService.deleteBuyingGuide(deleteTarget.id);
        break;
      case 'badge':
        storeService.updateSettings({
          footerBadges: footerBadges.filter(b => b.id !== deleteTarget.id)
        });
        break;
      case 'contact':
        storeService.updateSettings({
          contactDetails: contactDetails.filter(c => c.id !== deleteTarget.id)
        });
        break;
      case 'promo':
        storeService.updateSettings({
          promoTexts: promoTexts.filter(p => p.id !== deleteTarget.id)
        });
        break;
    }
    setDeleteTarget(null);
  };

  const handleConfirmReset = () => {
    storeService.resetToDefaults();
    setShowResetConfirm(false);
  };

  // Extra links helper for Product / Guide modals
  const updateExtraLinks = (
    current: LabeledLink[] | undefined,
    setter: (next: LabeledLink[]) => void,
    action: { type: 'add' } | { type: 'remove'; idx: number } | { type: 'edit'; idx: number; field: 'label' | 'url'; value: string }
  ) => {
    const list = [...(current || [])];
    if (action.type === 'add') {
      setter([...list, { id: `lnk-${Date.now()}`, label: '', url: '', openInNewTab: true }]);
    } else if (action.type === 'remove') {
      setter(list.filter((_, i) => i !== action.idx));
    } else {
      list[action.idx] = { ...list[action.idx], [action.field]: action.value };
      setter(list);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Admin Header Bar */}
      <div className="p-6 bg-slate-900 text-white rounded-2xl shadow-md border border-slate-800 space-y-5">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  storageMode === 'firebase-cloud' || storageMode === 'shared-server'
                    ? 'bg-emerald-400'
                    : 'bg-amber-400'
                }`}
              />
              <h1 className="text-xl font-bold tracking-tight">Quicklyksa Admin Portal</h1>
              {storageMode === 'firebase-cloud' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-800 text-[10px] font-mono font-medium text-emerald-300">
                  <HardDrive className="w-3 h-3 text-emerald-400" />
                  Firebase Cloud Sync Active
                </span>
              ) : storageMode === 'shared-server' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-800 text-[10px] font-mono font-medium text-emerald-300">
                  <HardDrive className="w-3 h-3 text-emerald-400" />
                  Shared Server Storage
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-950/80 border border-amber-700 text-[10px] font-mono font-medium text-amber-300">
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                  {storageMode === 'checking' ? 'Checking Storage...' : 'Browser-Local Mode Only'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Manage branding, header &amp; footer menus, homepage blocks, pages, categories, products, buying guides, ads, and media without code.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleManualDiskSync}
              disabled={isSyncingDisk}
              className="px-3.5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {isSyncingDisk
                  ? 'Syncing...'
                  : diskSyncSuccess
                  ? 'Synced to Cloud!'
                  : storageMode === 'firebase-cloud'
                  ? 'Sync to Cloud'
                  : 'Save to Server'}
              </span>
            </button>

            <button
              onClick={() => handleExportZip('github')}
              disabled={isExporting}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>{isExporting && exportMode === 'github' ? 'Packaging...' : 'GitHub .ZIP'}</span>
            </button>

            <button
              onClick={() => handleExportZip('full')}
              disabled={isExporting}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting && exportMode === 'full' ? 'Building...' : 'Full .ZIP'}</span>
            </button>

            <button
              onClick={() => setShowResetConfirm(true)}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>

            <button
              onClick={onExitAdmin}
              className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>View Live Site</span>
            </button>

            {onLogout && (
              <button
                onClick={onLogout}
                className="px-3.5 py-2 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Status Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-4 border-t border-slate-800 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase block">Products</span>
            <span className="font-bold font-mono text-white">
              {publishedProductsCount} / {products.length}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase block">Categories</span>
            <span className="font-bold font-mono text-white">{categories.length}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase block">Buying Guides</span>
            <span className="font-bold font-mono text-white">
              {publishedGuidesCount} / {buyingGuides.length}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase block">Custom Pages</span>
            <span className="font-bold font-mono text-white">{customPages.length}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase block">Active Ads</span>
            <span className="font-bold font-mono text-white">
              {activeAdsCount} / {ads.length}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase block">Media / Clicks</span>
            <span className="font-bold font-mono text-white">
              {mediaLibrary.length} · {totalAffiliateClicks}
            </span>
          </div>
        </div>
      </div>

      {/* Storage Notice Banner when running in browser-local mode or sync fails */}
      {((storageMode === 'browser-local') || diskSyncErrorMsg) && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">
              {diskSyncErrorMsg ? 'Cloud Sync Notice' : 'Browser-Local Storage Notice (Not Shared Across Visitors)'}
            </p>
            <p className="leading-relaxed">
              {diskSyncErrorMsg ||
                'No shared server write API was detected on this host. Edits made here are stored only in this browser unless signed in with Firebase Cloud Admin.'}
            </p>
          </div>
        </div>
      )}

      {/* 8-Tab Admin Navigation */}
      <div className="flex overflow-x-auto gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
        {[
          { id: 'site-branding', label: 'Site & Branding', icon: Settings },
          { id: 'header-footer', label: 'Header & Footer', icon: Menu },
          { id: 'homepage-pages', label: 'Homepage & Pages', icon: Layout },
          { id: 'categories', label: `Categories (${categories.length})`, icon: FolderTree },
          { id: 'products', label: `Products (${products.length})`, icon: Package },
          { id: 'guides', label: `Buying Guides (${buyingGuides.length})`, icon: BookOpen },
          { id: 'ads', label: `Ads & Banners (${ads.length})`, icon: Megaphone },
          { id: 'media', label: `Media (${mediaLibrary.length})`, icon: ImageIcon },
          { id: 'chatbot', label: 'AI Chatbot', icon: Bot }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SITE & BRANDING */}
      {activeTab === 'site-branding' && (
        <SiteBrandingTab
          settings={settings}
          mediaLibrary={mediaLibrary}
          onExportZip={handleExportZip}
          isExporting={isExporting}
          exportMode={exportMode}
          exportSuccess={exportSuccess}
          exportError={exportError}
        />
      )}

      {/* TAB 9: AI CHATBOT */}
      {activeTab === 'chatbot' && <ChatbotSettingsTab />}

      {/* TAB 2: HEADER & FOOTER */}
      {activeTab === 'header-footer' && (
        <HeaderFooterTab
          settings={settings}
          customPages={customPages}
          retailerLinks={retailerLinks}
          onOpenAddRetailer={handleOpenAddRetailer}
          onOpenEditRetailer={handleOpenEditRetailer}
          onToggleRetailerPublish={link =>
            storeService.saveRetailerLink({ ...link, isPublished: !link.isPublished })
          }
          onDeleteRetailer={link =>
            setDeleteTarget({ type: 'retailer', id: link.id, label: link.label })
          }
          onOpenAddBadge={() => {
            setEditingBadge(null);
            setBadgeForm({
              id: `badge-${Date.now()}`,
              title: '',
              subtitle: '',
              tone: 'slate',
              isVisible: true
            });
            setIsBadgeModalOpen(true);
          }}
          onOpenEditBadge={b => {
            setEditingBadge(b);
            setBadgeForm({ ...b });
            setIsBadgeModalOpen(true);
          }}
          onToggleBadgeVisible={badge =>
            storeService.updateSettings({
              footerBadges: footerBadges.map(b =>
                b.id === badge.id ? { ...b, isVisible: !b.isVisible } : b
              )
            })
          }
          onDeleteBadge={b => setDeleteTarget({ type: 'badge', id: b.id, label: b.title })}
          onOpenAddContact={() => {
            setEditingContact(null);
            setContactForm({
              id: `cnt-${Date.now()}`,
              label: 'Email',
              type: 'email',
              value: '',
              isVisible: true
            });
            setIsContactModalOpen(true);
          }}
          onOpenEditContact={c => {
            setEditingContact(c);
            setContactForm({ ...c });
            setIsContactModalOpen(true);
          }}
          onToggleContactVisible={item =>
            storeService.updateSettings({
              contactDetails: contactDetails.map(c =>
                c.id === item.id ? { ...c, isVisible: !c.isVisible } : c
              )
            })
          }
          onDeleteContact={c =>
            setDeleteTarget({ type: 'contact', id: c.id, label: `${c.label}: ${c.value}` })
          }
          onOpenAddPromo={() => {
            setEditingPromo(null);
            setPromoForm({
              id: `promo-${Date.now()}`,
              location: 'announcement',
              text: '',
              isVisible: true
            });
            setIsPromoModalOpen(true);
          }}
          onOpenEditPromo={p => {
            setEditingPromo(p);
            setPromoForm({ ...p });
            setIsPromoModalOpen(true);
          }}
          onTogglePromoVisible={item =>
            storeService.updateSettings({
              promoTexts: promoTexts.map(p =>
                p.id === item.id ? { ...p, isVisible: !p.isVisible } : p
              )
            })
          }
          onDeletePromo={p => setDeleteTarget({ type: 'promo', id: p.id, label: p.text })}
        />
      )}

      {/* TAB 3: HOMEPAGE & PAGES */}
      {activeTab === 'homepage-pages' && (
        <HomepagePagesTab
          homepageSections={homepageSections}
          settings={settings}
          customPages={customPages}
          mediaLibrary={mediaLibrary}
        />
      )}

      {/* TAB 4: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Categories</h2>
              <p className="text-xs text-slate-500">
                Add, rename, duplicate, hide/show, reorder, attach cover images, or safely delete with automatic product reassignment.
              </p>
            </div>
            <button
              onClick={handleOpenAddCategory}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          </div>

          {categories.length === 0 ? (
            <div className="p-10 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                No categories configured
              </p>
              <button
                onClick={handleOpenAddCategory}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Category</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {categories.map((c, idx) => {
                const count = storeService.getProductsUsingCategory(c.id).length;
                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {c.image && (
                        <img
                          src={resolveMediaSrc(c.image)}
                          alt={c.name}
                          className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                            {c.name}
                          </h3>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              c.isPublished !== false
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {c.isPublished !== false ? 'Visible' : 'Hidden'}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {count} {count === 1 ? 'product' : 'products'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono">Slug: {c.slug}</p>
                        {c.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            {c.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-xs">
                      <button
                        onClick={() => handleMoveCategory(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveCategory(idx, 1)}
                        disabled={idx === categories.length - 1}
                        className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          storeService.saveCategory({ ...c, isPublished: c.isPublished === false })
                        }
                        className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                      >
                        {c.isPublished !== false ? 'Hide' : 'Show'}
                      </button>
                      <button
                        onClick={() => handleDuplicateCategory(c)}
                        className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Duplicate</span>
                      </button>
                      <button
                        onClick={() => handleOpenEditCategory(c)}
                        className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 font-semibold text-emerald-600 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleRequestDeleteCategory(c)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Safe Delete Category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PRODUCTS */}
      {activeTab === 'products' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Products &amp; Retailer Links
              </h2>
              <p className="text-xs text-slate-500">
                Add, edit, duplicate, publish/hide, feature, attach images/videos, or configure custom CTA labels and external links.
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                Drag the ⋮⋮ handle (or use the arrows) to set the order. Choose what you are arranging below.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={e => setProductSearch(e.target.value)}
                  placeholder="Search products..."
                  className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <button
                onClick={handleOpenAddProduct}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
          </div>

          {/* Arrange: homepage / whole shop / one category */}
          <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 space-y-2">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Arrange order for: <span className="text-emerald-700 dark:text-emerald-400">drag products up or down</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'home', label: '🏠 Homepage' },
                { id: 'all', label: 'All products (shop)' },
                ...[...categories]
                  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                  .map(c => ({
                    id: c.slug,
                    label: `${displayCategoryName(c.name, c.slug)} (${
                      products.filter(p => p.categorySlug === c.slug).length
                    })`
                  }))
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setArrangeView(opt.id);
                    setOrderDraft(null);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    arrangeView === opt.id
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {arrangeView === 'home'
                ? 'Homepage: the products at the top of this list appear first on the homepage grid.'
                : arrangeView === 'all'
                ? 'Shop: the general order used on the All Products page and inside categories.'
                : 'This category: the order visitors see after tapping this category.'}{' '}
              Click "Sync to Cloud" after arranging so the live site gets the new order.
            </p>
          </div>

          {productSavedNotice && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                storageMode === 'shared-server'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {storageMode === 'shared-server'
                  ? 'Product saved and syncing to shared server storage.'
                  : 'Product saved in this browser only (static mode — not synced to shared storage).'}
              </span>
            </div>
          )}

          {products.length === 0 ? (
            <div className="p-10 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                No products in catalog yet
              </p>
              <button
                onClick={handleOpenAddProduct}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Product</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-400 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="p-3 w-16">Order</th>
                    <th className="p-3">Product</th>
                    <th className="p-3">Retailer</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Links</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(orderDraft
                    ? orderDraft
                        .map(id => products.find(p => p.id === id))
                        .filter((p): p is Product => Boolean(p))
                    : viewProductsForAdmin
                  )
                    .filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()))
                    .map((p, rowIdx, rows) => {
                      const activeUrl = p.affiliateUrl?.trim() || p.productUrl?.trim() || '';
                      const canReorder = !productSearch.trim();
                      return (
                        <tr
                          key={p.id}
                          data-product-id={p.id}
                          className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                            dragProductId === p.id ? 'bg-emerald-50 dark:bg-emerald-950/40 opacity-80' : ''
                          }`}
                        >
                          <td className="p-3 align-middle">
                            {canReorder && (
                              <div className="flex items-center gap-1">
                                <span
                                  onPointerDown={e => handleDragHandleDown(e, p.id)}
                                  onPointerMove={handleDragHandleMove}
                                  onPointerUp={handleDragHandleUp}
                                  onPointerCancel={handleDragHandleUp}
                                  style={{ touchAction: 'none' }}
                                  className="p-1.5 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing select-none"
                                  title="Drag to reorder"
                                >
                                  <GripVertical className="w-4 h-4" />
                                </span>
                                <div className="flex flex-col">
                                  <button
                                    onClick={() => moveProductByStep(p.id, -1)}
                                    disabled={rowIdx === 0}
                                    className="p-0.5 text-slate-400 hover:text-emerald-600 disabled:opacity-30 cursor-pointer"
                                    title="Move up"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={() => moveProductByStep(p.id, 1)}
                                    disabled={rowIdx === rows.length - 1}
                                    className="p-0.5 text-slate-400 hover:text-emerald-600 disabled:opacity-30 cursor-pointer"
                                    title="Move down"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="p-3 flex items-center gap-3">
                            <img
                              src={
                                p.images && p.images[0]
                                  ? p.images[0].replace('/src/assets/images/', '/images/')
                                  : '/images/hero.jpg'
                              }
                              alt={p.name}
                              className="w-11 h-11 object-cover rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0"
                              onError={e => {
                                e.currentTarget.src = '/images/hero.jpg';
                              }}
                            />
                            <div className="min-w-0 max-w-xs">
                              <p className="font-semibold text-slate-900 dark:text-white truncate">
                                {p.name}
                              </p>
                              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                <span className="truncate">{p.category}</span>
                                {p.video?.url && (
                                  <span className="inline-flex items-center gap-0.5 text-indigo-500 font-semibold">
                                    <Film className="w-3 h-3" /> Video
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3 font-semibold text-slate-700 dark:text-slate-300">
                            {p.affiliatePlatform}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                onClick={() =>
                                  storeService.saveProduct({ ...p, isPublished: !p.isPublished })
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                                  p.isPublished
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                }`}
                              >
                                {p.isPublished ? (
                                  <Eye className="w-3 h-3" />
                                ) : (
                                  <EyeOff className="w-3 h-3" />
                                )}
                                <span>{p.isPublished ? 'Published' : 'Hidden'}</span>
                              </button>
                              <button
                                onClick={() =>
                                  storeService.saveProduct({ ...p, isFeatured: !p.isFeatured })
                                }
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                                  p.isFeatured
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                }`}
                                title="Toggle Featured"
                              >
                                <Star className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="p-3">
                            {activeUrl ? (
                              <a
                                href={sanitizePublicUrl(activeUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-emerald-600 hover:underline flex items-center gap-1 text-[11px] font-mono"
                              >
                                <span>{p.affiliateUrl?.trim() ? 'Affiliate Link' : 'Retailer Link'}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span className="text-slate-400 text-[11px]">No link</span>
                            )}
                          </td>
                          <td className="p-3 text-right space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => handleDuplicateProduct(p)}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
                              title="Duplicate Product"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleOpenEditProduct(p)}
                              className="p-1.5 text-slate-500 hover:text-emerald-600 transition-colors cursor-pointer"
                              title="Edit Product"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() =>
                                setDeleteTarget({ type: 'product', id: p.id, label: p.name })
                              }
                              className="p-1.5 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                              title="Delete Product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: BUYING GUIDES */}
      {activeTab === 'guides' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Buying Guides &amp; Comparisons
              </h2>
              <p className="text-xs text-slate-500">
                Add, edit, duplicate, publish/hide, or attach cover images and videos to buying guides. Your 10 published guides remain untouched unless you modify or delete them.
              </p>
            </div>
            <button
              onClick={handleOpenAddGuide}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Buying Guide</span>
            </button>
          </div>

          {buyingGuides.length === 0 ? (
            <div className="p-10 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                No buying guides created yet
              </p>
              <button
                onClick={handleOpenAddGuide}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Buying Guide</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {buyingGuides.map(guide => (
                <div
                  key={guide.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          guide.isPublished
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {guide.isPublished ? 'Published' : 'Draft / Hidden'}
                      </span>
                      <span className="text-[11px] text-slate-500">{guide.category}</span>
                      {(guide.media?.url || guide.coverImage) && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                          {guide.media?.kind === 'video' ? 'Video' : 'Cover Image'}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-1">{guide.summary}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() =>
                        storeService.saveBuyingGuide({
                          ...guide,
                          isPublished: !guide.isPublished,
                          updatedAt: new Date().toISOString()
                        })
                      }
                      className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      {guide.isPublished ? 'Hide' : 'Publish'}
                    </button>
                    <button
                      onClick={() => handleDuplicateGuide(guide)}
                      className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
                      title="Duplicate Guide"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleOpenEditGuide(guide)}
                      className="p-1.5 text-slate-500 hover:text-emerald-600 cursor-pointer"
                      title="Edit Guide"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() =>
                        setDeleteTarget({ type: 'guide', id: guide.id, label: guide.title })
                      }
                      className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      title="Delete Guide"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: ADS & BANNERS */}
      {activeTab === 'ads' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Ads &amp; Promotional Banners
              </h2>
              <p className="text-xs text-slate-500">
                Manage image/video banners or safe embed slots across top, mid-feed, product sidebar, and bottom placements. Empty or hidden slots stay collapsed.
              </p>
            </div>
            <button
              onClick={handleOpenAddAd}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Ad / Banner</span>
            </button>
          </div>

          {ads.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
              <p className="text-xs text-slate-500">No ad slots configured yet.</p>
              <button
                onClick={handleOpenAddAd}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Ad / Banner</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ads.map(ad => (
                <div
                  key={ad.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          ad.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-white uppercase font-mono">
                        {ad.placement}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => storeService.saveAd({ ...ad, isActive: !ad.isActive })}
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-pointer"
                      >
                        {ad.isActive ? 'Hide' : 'Publish'}
                      </button>
                      <button
                        onClick={() => handleDuplicateAd(ad)}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
                        title="Duplicate Ad"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEditAd(ad)}
                        className="p-1.5 text-slate-500 hover:text-emerald-600 cursor-pointer"
                        title="Edit Ad"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() =>
                          setDeleteTarget({ type: 'ad', id: ad.id, label: ad.title })
                        }
                        className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                        title="Delete Ad"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{ad.title}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      Type: {ad.type} · {ad.isActive ? 'Published' : 'Hidden'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 8: MEDIA LIBRARY */}
      {activeTab === 'media' && <MediaLibraryTab mediaLibrary={mediaLibrary} />}

      {/* ==================== MODALS ==================== */}

      {/* Product Add/Edit Modal */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingProduct ? 'Edit Product' : 'Add Product'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={prodForm.name || ''}
                    onChange={e => setProdForm({ ...prodForm, name: e.target.value })}
                    placeholder="e.g. Sony WH-1000XM5 Wireless Headphones"
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">URL Slug (/product/&lt;slug&gt;)</label>
                  <input
                    type="text"
                    value={prodForm.slug || ''}
                    onChange={e => setProdForm({ ...prodForm, slug: e.target.value })}
                    placeholder="auto-generated-from-name"
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Category</label>
                  <select
                    value={prodForm.category}
                    onChange={e => {
                      const cat = categories.find(c => c.name === e.target.value);
                      setProdForm({
                        ...prodForm,
                        category: e.target.value,
                        categorySlug: cat?.slug || 'general'
                      });
                    }}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Primary Retailer</label>
                  <select
                    value={prodForm.affiliatePlatform || 'Amazon'}
                    onChange={e =>
                      setProdForm({
                        ...prodForm,
                        affiliatePlatform: e.target.value as AffiliatePlatform
                      })
                    }
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="Amazon">Amazon.sa</option>
                    <option value="Noon">Noon KSA</option>
                    <option value="Jarir">Jarir Bookstore</option>
                    <option value="AliExpress">AliExpress</option>
                    <option value="Other">Other Retailer</option>
                  </select>
                </div>
              </div>

              {/* Retailer & Optional Affiliate URLs */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="font-bold uppercase tracking-wider text-[11px] text-slate-600 dark:text-slate-300">
                  Retailer, CTA Labels &amp; Extra Links
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Direct Product HTTPS URL</label>
                    <input
                      type="url"
                      value={prodForm.productUrl || ''}
                      onChange={e => setProdForm({ ...prodForm, productUrl: e.target.value })}
                      placeholder="https://www.amazon.sa/dp/..."
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Optional Affiliate Tracking HTTPS URL (Priority over regular link)
                    </label>
                    <input
                      type="url"
                      value={prodForm.affiliateUrl || ''}
                      onChange={e => setProdForm({ ...prodForm, affiliateUrl: e.target.value })}
                      placeholder="https://amzn.to/... or full Amazon affiliate URL"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Accepts validated https:// merchant URLs including official short affiliate links (amzn.to, a.co). If an optional affiliate URL is provided, it takes priority, uses rel=&ldquo;sponsored&rdquo;, preserves exact tracking parameters, and adds an Affiliate link disclosure.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Primary CTA Button Label (Optional)</label>
                    <input
                      type="text"
                      value={prodForm.ctaLabel || ''}
                      onChange={e => setProdForm({ ...prodForm, ctaLabel: e.target.value })}
                      placeholder="Auto (e.g. Check price on Amazon.sa)"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Secondary CTA Button Label (Optional)</label>
                    <input
                      type="text"
                      value={prodForm.secondaryCtaLabel || ''}
                      onChange={e => setProdForm({ ...prodForm, secondaryCtaLabel: e.target.value })}
                      placeholder="Optional second retailer button"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Secondary Retailer URL (Optional)</label>
                    <input
                      type="url"
                      value={prodForm.secondaryProductUrl || ''}
                      onChange={e =>
                        setProdForm({ ...prodForm, secondaryProductUrl: e.target.value })
                      }
                      placeholder="https://www.noon.com/..."
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Optional Promo / Note</label>
                    <input
                      type="text"
                      value={prodForm.affiliateCoupon || ''}
                      onChange={e => setProdForm({ ...prodForm, affiliateCoupon: e.target.value })}
                      placeholder="Optional verified promo code"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>

                {/* Extra Labeled Links */}
                <div className="pt-2 space-y-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[11px]">Extra Labeled Links (Specs / Manual / Retailer)</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateExtraLinks(
                          prodForm.extraLinks,
                          next => setProdForm({ ...prodForm, extraLinks: next }),
                          { type: 'add' }
                        )
                      }
                      className="px-2 py-1 rounded bg-slate-800 text-white text-[10px] font-semibold cursor-pointer"
                    >
                      + Add Link
                    </button>
                  </div>
                  {(prodForm.extraLinks || []).map((lnk, idx) => (
                    <div key={lnk.id || idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Label"
                        value={lnk.label}
                        onChange={e =>
                          updateExtraLinks(
                            prodForm.extraLinks,
                            next => setProdForm({ ...prodForm, extraLinks: next }),
                            { type: 'edit', idx, field: 'label', value: e.target.value }
                          )
                        }
                        className="sm:col-span-2 p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <input
                        type="url"
                        placeholder="https://..."
                        value={lnk.url}
                        onChange={e =>
                          updateExtraLinks(
                            prodForm.extraLinks,
                            next => setProdForm({ ...prodForm, extraLinks: next }),
                            { type: 'edit', idx, field: 'url', value: e.target.value }
                          )
                        }
                        className="sm:col-span-2 p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateExtraLinks(
                            prodForm.extraLinks,
                            next => setProdForm({ ...prodForm, extraLinks: next }),
                            { type: 'remove', idx }
                          )
                        }
                        className="text-rose-500 justify-self-end p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price Controls */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(prodForm.hasAuthorizedPrice)}
                    onChange={e =>
                      setProdForm({ ...prodForm, hasAuthorizedPrice: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>
                    Display price publicly (for Amazon listings, manually entered prices remain hidden unless backed by an authorized price feed)
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Price (SAR)</label>
                    <input
                      type="number"
                      min="0"
                      value={prodForm.price ?? 0}
                      onChange={e => setProdForm({ ...prodForm, price: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Sale Price (SAR, optional)</label>
                    <input
                      type="number"
                      min="0"
                      value={prodForm.discountPrice || ''}
                      onChange={e =>
                        setProdForm({
                          ...prodForm,
                          discountPrice: e.target.value ? Number(e.target.value) : undefined
                        })
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Image Upload */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-emerald-600" />
                    <span>Product Images</span>
                  </label>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {(prodForm.images || []).filter(Boolean).length} image(s)
                  </span>
                </div>

                <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-emerald-400/70 bg-emerald-50/40 dark:bg-emerald-950/20 cursor-pointer text-center">
                  <Upload
                    className={`w-5 h-5 text-emerald-600 ${isUploadingImage ? 'animate-bounce' : ''}`}
                  />
                  <span className="font-bold text-emerald-700 dark:text-emerald-300 text-xs">
                    {isUploadingImage
                      ? 'Uploading...'
                      : 'Upload Product Photos (JPG, PNG, WEBP, GIF, SVG)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={isUploadingImage}
                    onChange={handleImageFileUpload}
                    className="hidden"
                  />
                </label>

                {imageUploadError && (
                  <p className="text-[11px] text-rose-600 font-semibold">{imageUploadError}</p>
                )}

                {prodForm.images && prodForm.images.filter(Boolean).length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {prodForm.images.filter(Boolean).map((img, idx) => (
                      <div
                        key={`${img}-${idx}`}
                        className="relative group rounded-lg overflow-hidden border aspect-square"
                      >
                        <img
                          src={img.replace('/src/assets/images/', '/images/')}
                          alt={`Item ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-1 bg-black/70 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                          {idx > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryImage(idx)}
                              className="text-[10px] text-amber-300 cursor-pointer"
                            >
                              <Star className="w-3 h-3 inline" /> Main
                            </button>
                          ) : (
                            <span className="text-[10px] text-emerald-300">Main</span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="text-[10px] text-rose-400 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={e => setImageUrlInput(e.target.value)}
                    placeholder="Or paste an image URL..."
                    className="flex-1 p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-3 py-2 bg-slate-800 text-white rounded-lg text-[11px] font-semibold cursor-pointer"
                  >
                    Add URL
                  </button>
                </div>
              </div>

              {/* Optional Product Video */}
              <MediaPickerField
                label="Optional Product Video (MP4 / WEBM / YouTube / Vimeo)"
                allowedKinds={['video']}
                mediaLibrary={mediaLibrary}
                value={prodForm.video}
                onChange={next => setProdForm({ ...prodForm, video: next })}
                helpText="Renders as a dedicated video tab in the product gallery with muted controls."
              />

              <div>
                <label className="block font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={prodForm.description || ''}
                  onChange={e => setProdForm({ ...prodForm, description: e.target.value })}
                  placeholder="Describe specs, compatibility, and highlights..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              {/* Technical Specifications (Key / Value) */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Specifications (Key / Value)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setProdSpecRows(prev => [...prev, { key: '', value: '' }])
                    }
                    className="px-2.5 py-1 rounded bg-slate-800 text-white text-[10px] font-semibold cursor-pointer"
                  >
                    + Add Spec Row
                  </button>
                </div>
                {prodSpecRows.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    No specification rows added yet.
                  </p>
                ) : (
                  prodSpecRows.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Spec Name (e.g. Battery Life)"
                        value={row.key}
                        onChange={e =>
                          setProdSpecRows(prev =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, key: e.target.value } : item
                            )
                          )
                        }
                        className="sm:col-span-2 p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        placeholder="Spec Value (e.g. Up to 35 hours with ANC)"
                        value={row.value}
                        onChange={e =>
                          setProdSpecRows(prev =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, value: e.target.value } : item
                            )
                          )
                        }
                        className="sm:col-span-2 p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setProdSpecRows(prev => prev.filter((_, i) => i !== idx))
                        }
                        className="text-rose-500 justify-self-end p-1 cursor-pointer"
                        title="Remove Specification"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(prodForm.isPublished)}
                    onChange={e => setProdForm({ ...prodForm, isPublished: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Published on Website</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(prodForm.isFeatured)}
                    onChange={e => setProdForm({ ...prodForm, isFeatured: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Featured on Homepage</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasTag(prodForm as Product, BEST_SELLER_TAG)}
                    onChange={e =>
                      setProdForm(withTag(prodForm as Product, BEST_SELLER_TAG, e.target.checked))
                    }
                    className="w-4 h-4 accent-amber-500"
                  />
                  <span>★ Best Seller badge</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasTag(prodForm as Product, DEAL_TAG)}
                    onChange={e => setProdForm(withTag(prodForm as Product, DEAL_TAG, e.target.checked))}
                    className="w-4 h-4 accent-red-600"
                  />
                  <span>🔥 Deal / Discount badge (عرض)</span>
                </label>
              </div>

              {/* Homepage badges & collections */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <p className="font-bold">Homepage sections &amp; badges</p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  {[
                    { tag: TRENDING_TAG, label: '🔥 Trending in KSA badge' },
                    { tag: UNDER_50_TAG, label: '💸 Under 50 SAR section' },
                    { tag: UNDER_100_TAG, label: '💰 Under 100 SAR section' },
                    { tag: GIFT_TAG, label: '🎁 Gift Ideas section' }
                  ].map(opt => (
                    <label key={opt.tag} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasTag(prodForm as Product, opt.tag)}
                        onChange={e => setProdForm(withTag(prodForm as Product, opt.tag, e.target.checked))}
                        className="w-4 h-4 accent-emerald-600"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(prodForm.hasVerifiedRating)}
                      onChange={e => setProdForm({ ...prodForm, hasVerifiedRating: e.target.checked })}
                      className="w-4 h-4 accent-amber-500"
                    />
                    <span>★ Show Amazon rating on the card (copy it from the Amazon page)</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3 max-w-sm">
                    <div>
                      <label className="block font-semibold mb-1">Stars (0–5)</label>
                      <input
                        type="number"
                        min="0"
                        max="5"
                        step="0.1"
                        value={prodForm.rating ?? 0}
                        onChange={e => setProdForm({ ...prodForm, rating: Math.min(5, Math.max(0, Number(e.target.value))) })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Number of ratings</label>
                      <input
                        type="number"
                        min="0"
                        value={prodForm.reviewCount ?? 0}
                        onChange={e => setProdForm({ ...prodForm, reviewCount: Math.max(0, Number(e.target.value)) })}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Add/Rename Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingCategory ? 'Rename / Edit Category' : 'Add Category'}
            </h3>
            <form onSubmit={handleSaveCategory} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Category Name *</label>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={e => setCatName(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={catSlug}
                    onChange={e => setCatSlug(e.target.value)}
                    placeholder="auto-from-name"
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={e => setCatDesc(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Icon Style</label>
                <select
                  value={catIcon}
                  onChange={e => setCatIcon(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="Headphones">Audio</option>
                  <option value="Watch">Wearables</option>
                  <option value="Keyboard">Peripherals</option>
                  <option value="Zap">Power</option>
                  <option value="Sparkles">General</option>
                </select>
              </div>
              <MediaPickerField
                label="Category Thumbnail Image (Optional)"
                allowedKinds={['image']}
                mediaLibrary={mediaLibrary}
                value={catImage ? { url: catImage, kind: 'image', alt: catName } : undefined}
                onChange={next => setCatImage(next?.url || '')}
                showAltCaption={false}
              />
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={catPublished}
                  onChange={e => setCatPublished(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Visible on public storefront</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ad Slot Modal */}
      {isAdModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingAd ? 'Edit Ad / Banner' : 'Add Ad / Banner'}
            </h3>
            <form onSubmit={handleSaveAd} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Placement</label>
                  <select
                    value={adForm.placement || 'top_banner'}
                    onChange={e =>
                      setAdForm({ ...adForm, placement: e.target.value as AdPlacement })
                    }
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="top_banner">top_banner</option>
                    <option value="mid_feed">mid_feed</option>
                    <option value="bottom_banner">bottom_banner</option>
                    <option value="product_sidebar">product_sidebar</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Badge Label</label>
                  <input
                    type="text"
                    value={adForm.badgeText || ''}
                    onChange={e => setAdForm({ ...adForm, badgeText: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={adForm.title || ''}
                  onChange={e => setAdForm({ ...adForm, title: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Subtitle (Optional)</label>
                <input
                  type="text"
                  value={adForm.subtitle || ''}
                  onChange={e => setAdForm({ ...adForm, subtitle: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Slot Mode</label>
                <select
                  value={adForm.type || 'banner'}
                  onChange={e => setAdForm({ ...adForm, type: e.target.value as AdType })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="banner">Rich Banner (Image/Video + CTA)</option>
                  <option value="adsense">Safe HTML / Embed Code</option>
                </select>
              </div>
              {adForm.type === 'adsense' ? (
                <div>
                  <label className="block font-semibold mb-1">HTML Snippet (scripts stripped for safety)</label>
                  <textarea
                    rows={4}
                    value={adForm.scriptCode || ''}
                    onChange={e => setAdForm({ ...adForm, scriptCode: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                  />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Target URL *</label>
                      <input
                        type="text"
                        value={adForm.targetUrl || ''}
                        onChange={e => setAdForm({ ...adForm, targetUrl: e.target.value })}
                        placeholder="/shop or https://..."
                        className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">CTA Button Text</label>
                      <input
                        type="text"
                        value={adForm.ctaText || ''}
                        onChange={e => setAdForm({ ...adForm, ctaText: e.target.value })}
                        placeholder="Explore"
                        className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>
                  <MediaPickerField
                    label="Banner Image or Video (Optional)"
                    mediaLibrary={mediaLibrary}
                    value={adForm.media}
                    onChange={next =>
                      setAdForm({
                        ...adForm,
                        media: next,
                        imageUrl: next?.kind === 'image' ? next.url : ''
                      })
                    }
                  />
                </>
              )}
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(adForm.isActive)}
                  onChange={e => setAdForm({ ...adForm, isActive: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Published publicly</span>
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAdModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Ad Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Retailer Link Modal */}
      {isRetailerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingRetailer ? 'Edit Retailer Link' : 'Add Retailer Link'}
            </h3>
            <form onSubmit={handleSaveRetailer} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Display Label *</label>
                <input
                  type="text"
                  required
                  value={retailerForm.label || ''}
                  onChange={e => setRetailerForm({ ...retailerForm, label: e.target.value })}
                  placeholder="e.g. Amazon Saudi Arabia"
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Platform</label>
                <select
                  value={retailerForm.platform || 'Amazon'}
                  onChange={e =>
                    setRetailerForm({
                      ...retailerForm,
                      platform: e.target.value as AffiliatePlatform
                    })
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="Amazon">Amazon</option>
                  <option value="Noon">Noon</option>
                  <option value="Jarir">Jarir</option>
                  <option value="AliExpress">AliExpress</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Standard Retailer URL *</label>
                <input
                  type="url"
                  required
                  value={retailerForm.url || ''}
                  onChange={e => setRetailerForm({ ...retailerForm, url: e.target.value })}
                  placeholder="https://www.amazon.sa/"
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Optional Affiliate URL (starts empty)</label>
                <input
                  type="url"
                  value={retailerForm.affiliateUrl || ''}
                  onChange={e => setRetailerForm({ ...retailerForm, affiliateUrl: e.target.value })}
                  placeholder="Leave blank until approved"
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(retailerForm.isPublished)}
                  onChange={e =>
                    setRetailerForm({ ...retailerForm, isPublished: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Published in Footer</span>
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsRetailerModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Buying Guide Modal */}
      {isGuideModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingGuide ? 'Edit Buying Guide' : 'Add Buying Guide'}
            </h3>
            <form onSubmit={handleSaveGuide} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Guide Title *</label>
                  <input
                    type="text"
                    required
                    value={guideForm.title || ''}
                    onChange={e => setGuideForm({ ...guideForm, title: e.target.value })}
                    placeholder="e.g. How to Choose a 100W GaN Charger"
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={guideForm.slug || ''}
                    onChange={e => setGuideForm({ ...guideForm, slug: e.target.value })}
                    placeholder="auto-generated-from-title"
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <input
                  type="text"
                  value={guideForm.category || ''}
                  onChange={e => setGuideForm({ ...guideForm, category: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Summary *</label>
                <textarea
                  rows={2}
                  required
                  value={guideForm.summary || ''}
                  onChange={e => setGuideForm({ ...guideForm, summary: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <MediaPickerField
                label="Cover Image or Embedded Video (Optional)"
                mediaLibrary={mediaLibrary}
                value={guideForm.media}
                onChange={next =>
                  setGuideForm({
                    ...guideForm,
                    media: next,
                    coverImage: next?.kind === 'image' ? next.url : ''
                  })
                }
              />

              <div>
                <label className="block font-semibold mb-1">Full Guide Content *</label>
                <textarea
                  rows={6}
                  required
                  value={guideForm.content || ''}
                  onChange={e => setGuideForm({ ...guideForm, content: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Linked Catalog Product (Optional)</label>
                  <select
                    value={guideForm.relatedProductId || ''}
                    onChange={e => setGuideForm({ ...guideForm, relatedProductId: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">None</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Product Detail Button Label (Optional)</label>
                  <input
                    type="text"
                    value={guideForm.ctaLabel || ''}
                    onChange={e => setGuideForm({ ...guideForm, ctaLabel: e.target.value })}
                    placeholder="View Product Details"
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              {/* Per-Guide Editable Named Product Buttons */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold">Named Product Buttons (Catalog or Custom HTTPS Links)</span>
                    <p className="text-[11px] text-slate-500">
                      Link a catalog listing or enter standalone merchant/affiliate HTTPS URLs per mentioned product.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddProductButton}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    + Add Product Button
                  </button>
                </div>
                {(guideForm.productButtons || []).map((btn, idx) => (
                  <div
                    key={btn.id || idx}
                    className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={btn.productId || ''}
                        onChange={e => {
                          const prod = products.find(p => p.id === e.target.value);
                          handleUpdateProductButton(idx, {
                            productId: e.target.value,
                            productName: btn.productName?.trim() || prod?.name || '',
                            productUrl: btn.productUrl?.trim() || prod?.productUrl || ''
                          });
                        }}
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                      >
                        <option value="">Standalone Custom Product Link</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>
                            Catalog: {p.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Product Name *"
                        value={btn.productName || ''}
                        onChange={e =>
                          handleUpdateProductButton(idx, { productName: e.target.value })
                        }
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                      />
                      <input
                        type="text"
                        placeholder="CTA Label (e.g. Buy on Amazon.sa)"
                        value={btn.label || ''}
                        onChange={e =>
                          handleUpdateProductButton(idx, { label: e.target.value })
                        }
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="url"
                        placeholder="Regular HTTPS URL (https://www.amazon.sa/dp/...)"
                        value={btn.productUrl || ''}
                        onChange={e =>
                          handleUpdateProductButton(idx, { productUrl: e.target.value })
                        }
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent font-mono text-[11px]"
                      />
                      <input
                        type="url"
                        placeholder="Optional Affiliate HTTPS URL (priority, e.g. https://amzn.to/...)"
                        value={btn.affiliateUrl || ''}
                        onChange={e =>
                          handleUpdateProductButton(idx, { affiliateUrl: e.target.value })
                        }
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent font-mono text-[11px]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Optional short note shown under product title"
                        value={btn.note || ''}
                        onChange={e =>
                          handleUpdateProductButton(idx, { note: e.target.value })
                        }
                        className="flex-1 p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveProductButton(idx)}
                        className="text-rose-500 p-1 cursor-pointer"
                        title="Remove Product Button"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Extra Labeled Links */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Extra Reference Links (Optional)</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateExtraLinks(
                        guideForm.extraLinks,
                        next => setGuideForm({ ...guideForm, extraLinks: next }),
                        { type: 'add' }
                      )
                    }
                    className="px-2 py-1 rounded bg-slate-800 text-white text-[10px] font-semibold cursor-pointer"
                  >
                    + Add Link
                  </button>
                </div>
                {(guideForm.extraLinks || []).map((lnk, idx) => (
                  <div key={lnk.id || idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Label"
                      value={lnk.label}
                      onChange={e =>
                        updateExtraLinks(
                          guideForm.extraLinks,
                          next => setGuideForm({ ...guideForm, extraLinks: next }),
                          { type: 'edit', idx, field: 'label', value: e.target.value }
                        )
                      }
                      className="sm:col-span-2 p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="url"
                      placeholder="https://..."
                      value={lnk.url}
                      onChange={e =>
                        updateExtraLinks(
                          guideForm.extraLinks,
                          next => setGuideForm({ ...guideForm, extraLinks: next }),
                          { type: 'edit', idx, field: 'url', value: e.target.value }
                        )
                      }
                      className="sm:col-span-2 p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateExtraLinks(
                          guideForm.extraLinks,
                          next => setGuideForm({ ...guideForm, extraLinks: next }),
                          { type: 'remove', idx }
                        )
                      }
                      className="text-rose-500 justify-self-end p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Comparison Items */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Comparison Items</span>
                  <button
                    type="button"
                    onClick={handleAddComparisonRow}
                    className="px-2.5 py-1 bg-slate-800 text-white rounded text-[11px] font-semibold cursor-pointer"
                  >
                    + Add Comparison Row
                  </button>
                </div>
                {(guideForm.comparisonItems || []).map((row, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Product / Option Name"
                        value={row.name}
                        onChange={e => handleUpdateComparisonRow(idx, 'name', e.target.value)}
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                      />
                      <input
                        type="text"
                        placeholder="Best For"
                        value={row.bestFor}
                        onChange={e => handleUpdateComparisonRow(idx, 'bestFor', e.target.value)}
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                      />
                      <input
                        type="text"
                        placeholder="Key Notes"
                        value={row.highlights}
                        onChange={e => handleUpdateComparisonRow(idx, 'highlights', e.target.value)}
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Retailer Name"
                        value={row.retailerName || ''}
                        onChange={e =>
                          handleUpdateComparisonRow(idx, 'retailerName', e.target.value)
                        }
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                      />
                      <input
                        type="url"
                        placeholder="Direct Retailer URL"
                        value={row.productUrl || ''}
                        onChange={e => handleUpdateComparisonRow(idx, 'productUrl', e.target.value)}
                        className="p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent font-mono text-[11px]"
                      />
                      <div className="flex gap-2 items-center">
                        <input
                          type="url"
                          placeholder="Optional Affiliate URL"
                          value={row.affiliateUrl || ''}
                          onChange={e =>
                            handleUpdateComparisonRow(idx, 'affiliateUrl', e.target.value)
                          }
                          className="flex-1 p-2 rounded border border-slate-300 dark:border-slate-700 bg-transparent font-mono text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveComparisonRow(idx)}
                          className="text-rose-500 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(guideForm.isPublished)}
                  onChange={e => setGuideForm({ ...guideForm, isPublished: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Published publicly</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsGuideModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Buying Guide
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer Badge Modal */}
      {isBadgeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingBadge ? 'Edit Footer Badge' : 'Add Footer Badge'}
            </h3>
            <form onSubmit={handleSaveBadge} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Badge Label *</label>
                <input
                  type="text"
                  required
                  value={badgeForm.title || ''}
                  onChange={e => setBadgeForm({ ...badgeForm, title: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Style Tone</label>
                <select
                  value={badgeForm.tone || 'slate'}
                  onChange={e =>
                    setBadgeForm({ ...badgeForm, tone: e.target.value as FooterBadge['tone'] })
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="slate">Neutral Slate</option>
                  <option value="emerald">Emerald</option>
                  <option value="indigo">Indigo</option>
                  <option value="amber">Amber</option>
                </select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(badgeForm.isVisible)}
                  onChange={e => setBadgeForm({ ...badgeForm, isVisible: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Visible on site</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBadgeModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Badge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contact Detail Modal */}
      {isContactModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingContact ? 'Edit Contact Detail' : 'Add Contact Detail'}
            </h3>
            <form onSubmit={handleSaveContact} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Type</label>
                <select
                  value={contactForm.type || 'email'}
                  onChange={e =>
                    setContactForm({
                      ...contactForm,
                      type: e.target.value as ContactDetailItem['type']
                    })
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="email">Email</option>
                  <option value="phone">Phone / WhatsApp</option>
                  <option value="address">Address</option>
                  <option value="link">Website / Link</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Label *</label>
                <input
                  type="text"
                  required
                  value={contactForm.label || ''}
                  onChange={e => setContactForm({ ...contactForm, label: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Value *</label>
                <input
                  type="text"
                  required
                  value={contactForm.value || ''}
                  onChange={e => setContactForm({ ...contactForm, value: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(contactForm.isVisible)}
                  onChange={e => setContactForm({ ...contactForm, isVisible: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Visible on site</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsContactModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Contact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Promo Text Modal */}
      {isPromoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingPromo ? 'Edit Promotional Text' : 'Add Promotional Text'}
            </h3>
            <form onSubmit={handleSavePromo} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Location</label>
                <select
                  value={promoForm.location || 'announcement'}
                  onChange={e =>
                    setPromoForm({
                      ...promoForm,
                      location: e.target.value as PromoTextItem['location']
                    })
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="announcement">Top Announcement Bar</option>
                  <option value="footer">Footer Strip</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Text *</label>
                <textarea
                  rows={2}
                  required
                  value={promoForm.text || ''}
                  onChange={e => setPromoForm({ ...promoForm, text: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(promoForm.isVisible)}
                  onChange={e => setPromoForm({ ...promoForm, isVisible: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Visible on site</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPromoModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Promo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Unified Delete Confirmation Modal (with Safe Category Reassignment) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Confirm Deletion
                </h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800 break-words">
              {deleteTarget.label}
            </p>

            {deleteTarget.type === 'category' && categoryInUseProducts.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-2 text-xs">
                <p className="font-bold text-amber-900 dark:text-amber-200">
                  {categoryInUseProducts.length} product
                  {categoryInUseProducts.length === 1 ? ' uses' : 's use'} this category.
                </p>
                {categoryAlternatives.length > 0 ? (
                  <div>
                    <label className="block font-semibold text-amber-900 dark:text-amber-200 mb-1">
                      Reassign affected products &amp; links to:
                    </label>
                    <select
                      value={replacementCategoryId}
                      onChange={e => setReplacementCategoryId(e.target.value)}
                      className="w-full p-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900"
                    >
                      {categoryAlternatives.map(alt => (
                        <option key={alt.id} value={alt.id}>
                          {alt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <p className="text-rose-700 dark:text-rose-300 font-semibold">
                    You must create another category first before deleting the only category used by products.
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!canConfirmDelete}
                onClick={handleConfirmDelete}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                {deleteTarget.type === 'category' && categoryInUseProducts.length > 0
                  ? 'Reassign & Delete'
                  : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Defaults Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Reset to Clean Defaults?
            </h3>
            <p className="text-xs text-slate-500">
              This restores the clean default catalog, categories, sections, 10 guides, and settings.
            </p>
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
