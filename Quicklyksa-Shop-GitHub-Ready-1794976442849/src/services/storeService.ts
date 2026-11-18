import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  where,
  writeBatch,
  Unsubscribe
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  normalizeDocId,
  OperationType,
  sanitizeFirestoreData
} from '../firebase';
import {
  Product,
  Category,
  AdSlot,
  StoreSettings,
  Review,
  HomepageSection,
  RetailerLink,
  BuyingGuide,
  SeedRegistry,
  CustomPage,
  MediaAsset
} from '../types';
import {
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_ADS,
  INITIAL_RETAILER_LINKS,
  INITIAL_BUYING_GUIDES,
  INITIAL_SETTINGS,
  INITIAL_REVIEWS,
  INITIAL_CUSTOM_PAGES,
  INITIAL_MEDIA_LIBRARY,
  INITIAL_SEED_REGISTRY
} from '../data/initialData';
import {
  applyVersionedSeed,
  SEED_VERSION,
  SEED_PRODUCTS,
  SEED_BUYING_GUIDES,
  DEFAULT_SUPPORT_EMAIL
} from '../data/seedContent';
import { authService } from './authService';

const STORAGE_KEYS = {
  PRODUCTS: 'quicklyksa_v2_products',
  CATEGORIES: 'quicklyksa_v2_categories',
  SECTIONS: 'quicklyksa_v2_sections',
  ADS: 'quicklyksa_v2_ads',
  RETAILER_LINKS: 'quicklyksa_v2_retailer_links',
  BUYING_GUIDES: 'quicklyksa_v2_buying_guides',
  CUSTOM_PAGES: 'quicklyksa_v2_custom_pages',
  MEDIA_LIBRARY: 'quicklyksa_v2_media_library',
  SETTINGS: 'quicklyksa_v2_settings',
  REVIEWS: 'quicklyksa_v2_reviews',
  SEED_REGISTRY: 'quicklyksa_v2_seed_registry',
  LAST_SYNC: 'quicklyksa_v2_last_disk_sync'
};

export type StorageMode = 'checking' | 'firebase-cloud' | 'shared-server' | 'browser-local';

function getStoredItem<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw) as T;
  } catch (e) {
    console.warn(`Failed reading storage key "${key}":`, e);
    return defaultValue;
  }
}

function setStoredItem<T>(key: string, value: T): void {
  try {
    const serialized = JSON.stringify(value);
    if (serialized.length > 3 * 1024 * 1024) {
      console.warn(`Skipped caching oversized key "${key}" in localStorage.`);
      return;
    }
    localStorage.setItem(key, serialized);
  } catch (e) {
    console.error(`Failed setting storage key "${key}":`, e);
  }
}

function normalizeProductImages(p: Product): Product {
  return {
    ...p,
    images: (p.images && p.images.length > 0 ? p.images : ['/images/hero.jpg']).map(img =>
      typeof img === 'string' ? img.replace('/src/assets/images/', '/images/') : img
    )
  };
}

function clampStr(val: string | undefined, maxLen: number): string {
  if (!val) return '';
  return val.length > maxLen ? val.slice(0, maxLen) : val;
}

function prepareProductPayload(raw: Product): Record<string, unknown> {
  const p = normalizeProductImages(raw);
  const id = normalizeDocId(p.id, 'prod');
  return sanitizeFirestoreData({
    id,
    name: clampStr(p.name?.trim() || 'Untitled Product', 240),
    slug: clampStr(p.slug?.trim() || id, 240),
    description: clampStr(p.description || '', 10000),
    shortDescription: p.shortDescription !== undefined ? clampStr(p.shortDescription, 600) : undefined,
    price: Number.isFinite(Number(p.price)) && Number(p.price) >= 0 ? Number(p.price) : 0,
    discountPrice:
      p.discountPrice !== undefined && Number.isFinite(Number(p.discountPrice)) && Number(p.discountPrice) >= 0
        ? Number(p.discountPrice)
        : undefined,
    hasAuthorizedPrice: Boolean(p.hasAuthorizedPrice),
    hasVerifiedRating: Boolean(p.hasVerifiedRating),
    category: clampStr(p.category?.trim() || 'Audio & Acoustics', 120),
    categorySlug: clampStr(p.categorySlug?.trim() || 'audio-acoustics', 120),
    stock: Number.isFinite(Number(p.stock)) && Number(p.stock) >= 0 ? Number(p.stock) : 0,
    images: (p.images || []).slice(0, 12).map(img => clampStr(img, 600000)),
    imageAlts: p.imageAlts ? p.imageAlts.slice(0, 12).map(a => clampStr(a, 300)) : undefined,
    video: p.video,
    rating: Number.isFinite(Number(p.rating)) ? Math.min(5, Math.max(0, Number(p.rating))) : 0,
    reviewCount: Number.isFinite(Number(p.reviewCount)) && Number(p.reviewCount) >= 0 ? Number(p.reviewCount) : 0,
    isFeatured: Boolean(p.isFeatured),
    isPublished: Boolean(p.isPublished),
    isNewArrival: Boolean(p.isNewArrival),
    specs: p.specs || {},
    tags: (p.tags || []).slice(0, 30).map(t => clampStr(t, 80)),
    createdAt: clampStr(p.createdAt || new Date().toISOString(), 64),
    productUrl: p.productUrl !== undefined ? clampStr(p.productUrl, 2000) : undefined,
    affiliateUrl: clampStr(p.affiliateUrl || '', 2000),
    affiliatePlatform: p.affiliatePlatform || 'Amazon',
    ctaLabel: p.ctaLabel !== undefined ? clampStr(p.ctaLabel, 120) : undefined,
    secondaryProductUrl: p.secondaryProductUrl !== undefined ? clampStr(p.secondaryProductUrl, 2000) : undefined,
    secondaryAffiliateUrl: p.secondaryAffiliateUrl !== undefined ? clampStr(p.secondaryAffiliateUrl, 2000) : undefined,
    secondaryPlatform: p.secondaryPlatform || undefined,
    secondaryCtaLabel: p.secondaryCtaLabel !== undefined ? clampStr(p.secondaryCtaLabel, 120) : undefined,
    extraLinks: p.extraLinks ? p.extraLinks.slice(0, 20) : undefined,
    affiliateCoupon: p.affiliateCoupon !== undefined ? clampStr(p.affiliateCoupon, 64) : undefined,
    affiliateClicks: Number.isFinite(Number(p.affiliateClicks)) && Number(p.affiliateClicks) >= 0 ? Number(p.affiliateClicks) : 0,
    primeEligible: Boolean(p.primeEligible),
    noonExpress: Boolean(p.noonExpress)
  });
}

function prepareCategoryPayload(c: Category): Record<string, unknown> {
  const id = normalizeDocId(c.id, 'cat');
  return sanitizeFirestoreData({
    id,
    name: clampStr(c.name?.trim() || 'Category', 120),
    slug: clampStr(c.slug?.trim() || id, 120),
    description: clampStr(c.description || '', 600),
    iconName: clampStr(c.iconName || 'Tag', 60),
    itemCount: Number.isFinite(Number(c.itemCount)) && Number(c.itemCount) >= 0 ? Number(c.itemCount) : 0,
    order: Number.isFinite(Number(c.order)) && Number(c.order) >= 0 ? Number(c.order) : 0,
    image: c.image ? clampStr(c.image, 600000) : undefined,
    isPublished: c.isPublished !== undefined ? Boolean(c.isPublished) : true
  });
}

function prepareHomepageSectionPayload(s: HomepageSection): Record<string, unknown> {
  const id = normalizeDocId(s.id, 'sec');
  return sanitizeFirestoreData({
    id,
    type: s.type,
    title: clampStr(s.title || '', 300),
    subtitle: s.subtitle !== undefined ? clampStr(s.subtitle, 1000) : undefined,
    bodyText: s.bodyText !== undefined ? clampStr(s.bodyText, 5000) : undefined,
    badgeText: s.badgeText !== undefined ? clampStr(s.badgeText, 120) : undefined,
    ctaText: s.ctaText !== undefined ? clampStr(s.ctaText, 120) : undefined,
    ctaUrl: s.ctaUrl !== undefined ? clampStr(s.ctaUrl, 1000) : undefined,
    ctaView: s.ctaView !== undefined ? clampStr(s.ctaView, 64) : undefined,
    secondaryCtaText: s.secondaryCtaText !== undefined ? clampStr(s.secondaryCtaText, 120) : undefined,
    secondaryCtaView: s.secondaryCtaView !== undefined ? clampStr(s.secondaryCtaView, 64) : undefined,
    secondaryCtaUrl: s.secondaryCtaUrl !== undefined ? clampStr(s.secondaryCtaUrl, 1000) : undefined,
    imageUrl: s.imageUrl !== undefined ? clampStr(s.imageUrl, 600000) : undefined,
    media: s.media,
    isPublished: Boolean(s.isPublished),
    order: Number.isFinite(Number(s.order)) && Number(s.order) >= 0 ? Number(s.order) : 0
  });
}

function prepareBuyingGuidePayload(g: BuyingGuide): Record<string, unknown> {
  const id = normalizeDocId(g.id, 'guide');
  const now = new Date().toISOString();
  return sanitizeFirestoreData({
    id,
    title: clampStr(g.title?.trim() || 'Buying Guide', 300),
    slug: clampStr(g.slug?.trim() || id, 240),
    summary: clampStr(g.summary || '', 1000),
    content: clampStr(g.content || '', 40000),
    category: g.category !== undefined ? clampStr(g.category, 120) : undefined,
    coverImage: g.coverImage !== undefined ? clampStr(g.coverImage, 600000) : undefined,
    media: g.media,
    relatedProductId: g.relatedProductId !== undefined ? clampStr(g.relatedProductId, 128) : undefined,
    ctaLabel: g.ctaLabel !== undefined ? clampStr(g.ctaLabel, 160) : undefined,
    productButtons: g.productButtons ? g.productButtons.slice(0, 20) : undefined,
    extraLinks: g.extraLinks ? g.extraLinks.slice(0, 20) : undefined,
    comparisonItems: g.comparisonItems ? g.comparisonItems.slice(0, 20) : undefined,
    isPublished: Boolean(g.isPublished),
    createdAt: clampStr(g.createdAt || now, 64),
    updatedAt: clampStr(g.updatedAt || now, 64)
  });
}

function prepareAdPayload(a: AdSlot): Record<string, unknown> {
  const id = normalizeDocId(a.id, 'ad');
  return sanitizeFirestoreData({
    id,
    placement: a.placement,
    title: clampStr(a.title?.trim() || 'Banner', 200),
    subtitle: a.subtitle !== undefined ? clampStr(a.subtitle, 600) : undefined,
    type: a.type,
    imageUrl: a.imageUrl !== undefined ? clampStr(a.imageUrl, 600000) : undefined,
    media: a.media,
    ctaText: a.ctaText !== undefined ? clampStr(a.ctaText, 120) : undefined,
    targetUrl: a.targetUrl !== undefined ? clampStr(a.targetUrl, 2000) : undefined,
    badgeText: a.badgeText !== undefined ? clampStr(a.badgeText, 80) : undefined,
    scriptCode: a.scriptCode !== undefined ? clampStr(a.scriptCode, 10000) : undefined,
    isActive: Boolean(a.isActive),
    impressions: Number.isFinite(Number(a.impressions)) && Number(a.impressions) >= 0 ? Number(a.impressions) : 0,
    clicks: Number.isFinite(Number(a.clicks)) && Number(a.clicks) >= 0 ? Number(a.clicks) : 0,
    dimensions: a.dimensions !== undefined ? clampStr(a.dimensions, 120) : undefined
  });
}

function prepareRetailerLinkPayload(r: RetailerLink): Record<string, unknown> {
  const id = normalizeDocId(r.id, 'ret');
  return sanitizeFirestoreData({
    id,
    label: clampStr(r.label?.trim() || 'Retailer', 160),
    platform: r.platform || 'Amazon',
    url: clampStr(r.url?.trim() || 'https://www.amazon.sa', 2000),
    affiliateUrl: r.affiliateUrl !== undefined ? clampStr(r.affiliateUrl, 2000) : undefined,
    isPublished: r.isPublished !== undefined ? Boolean(r.isPublished) : true
  });
}

function prepareCustomPagePayload(cp: CustomPage): Record<string, unknown> {
  const id = normalizeDocId(cp.id, 'page');
  const now = new Date().toISOString();
  return sanitizeFirestoreData({
    id,
    title: clampStr(cp.title?.trim() || 'Page', 240),
    slug: clampStr(cp.slug?.trim() || id, 200),
    subtitle: cp.subtitle !== undefined ? clampStr(cp.subtitle, 500) : undefined,
    content: clampStr(cp.content || '', 40000),
    media: cp.media,
    ctaText: cp.ctaText !== undefined ? clampStr(cp.ctaText, 120) : undefined,
    ctaUrl: cp.ctaUrl !== undefined ? clampStr(cp.ctaUrl, 2000) : undefined,
    isPublished: Boolean(cp.isPublished),
    createdAt: clampStr(cp.createdAt || now, 64),
    updatedAt: clampStr(cp.updatedAt || now, 64)
  });
}

function prepareMediaAssetPayload(m: MediaAsset): Record<string, unknown> {
  const id = normalizeDocId(m.id, 'med');
  return sanitizeFirestoreData({
    id,
    title: clampStr(m.title?.trim() || 'Media Asset', 200),
    kind: m.kind === 'video' ? 'video' : 'image',
    url: clampStr(m.url, 600000),
    alt: clampStr(m.alt || m.title || 'Media', 300),
    caption: m.caption !== undefined ? clampStr(m.caption, 500) : undefined,
    posterUrl: m.posterUrl !== undefined ? clampStr(m.posterUrl, 2000) : undefined,
    filename: m.filename !== undefined ? clampStr(m.filename, 240) : undefined,
    mimeType: m.mimeType !== undefined ? clampStr(m.mimeType, 120) : undefined,
    sizeBytes: m.sizeBytes !== undefined && Number(m.sizeBytes) >= 0 ? Number(m.sizeBytes) : undefined,
    sourceType: m.sourceType || 'external',
    createdAt: clampStr(m.createdAt || new Date().toISOString(), 64)
  });
}

function prepareSettingsPayload(
  s: StoreSettings,
  seedRegistry?: SeedRegistry
): Record<string, unknown> {
  const { adminEmail: _ae, adminPassword: _ap, ...publicSettings } = s;
  void _ae;
  void _ap;

  return sanitizeFirestoreData({
    storeName: clampStr(publicSettings.storeName?.trim() || 'Quicklyksa Shop', 140),
    tagline: clampStr(publicSettings.tagline || '', 300),
    brandBadgeText:
      publicSettings.brandBadgeText !== undefined
        ? clampStr(publicSettings.brandBadgeText, 120)
        : undefined,
    siteDescription:
      publicSettings.siteDescription !== undefined
        ? clampStr(publicSettings.siteDescription, 600)
        : undefined,
    logoUrl: publicSettings.logoUrl !== undefined ? clampStr(publicSettings.logoUrl, 600000) : undefined,
    logoAlt: publicSettings.logoAlt !== undefined ? clampStr(publicSettings.logoAlt, 200) : undefined,
    faviconUrl:
      publicSettings.faviconUrl !== undefined ? clampStr(publicSettings.faviconUrl, 600000) : undefined,
    primaryCurrency: publicSettings.primaryCurrency === 'USD' ? 'USD' : 'SAR',
    usdToSarRate:
      Number.isFinite(Number(publicSettings.usdToSarRate)) &&
      Number(publicSettings.usdToSarRate) > 0 &&
      Number(publicSettings.usdToSarRate) <= 50
        ? Number(publicSettings.usdToSarRate)
        : 3.75,
    supportPhone: clampStr(publicSettings.supportPhone || '', 60),
    supportEmail: clampStr(publicSettings.supportEmail?.trim() || DEFAULT_SUPPORT_EMAIL, 160),
    contactHeading:
      publicSettings.contactHeading !== undefined
        ? clampStr(publicSettings.contactHeading, 200)
        : undefined,
    contactIntro:
      publicSettings.contactIntro !== undefined
        ? clampStr(publicSettings.contactIntro, 600)
        : undefined,
    contactSupportNote:
      publicSettings.contactSupportNote !== undefined
        ? clampStr(publicSettings.contactSupportNote, 2000)
        : undefined,
    address: clampStr(publicSettings.address || '', 300),
    country: clampStr(publicSettings.country || 'Saudi Arabia', 100),
    copyrightText:
      publicSettings.copyrightText !== undefined
        ? clampStr(publicSettings.copyrightText, 200)
        : undefined,
    amazonAssociateId:
      publicSettings.amazonAssociateId !== undefined
        ? clampStr(publicSettings.amazonAssociateId, 80)
        : undefined,
    amazonAssociateEnrolled: Boolean(publicSettings.amazonAssociateEnrolled),
    amazonAssociateStatement:
      publicSettings.amazonAssociateStatement !== undefined
        ? clampStr(publicSettings.amazonAssociateStatement, 400)
        : undefined,
    noonPartnerCode:
      publicSettings.noonPartnerCode !== undefined
        ? clampStr(publicSettings.noonPartnerCode, 80)
        : undefined,
    announcementText: clampStr(publicSettings.announcementText || '', 500),
    announcementEnabled: Boolean(publicSettings.announcementEnabled),
    facebookUrl:
      publicSettings.facebookUrl !== undefined ? clampStr(publicSettings.facebookUrl, 500) : undefined,
    twitterUrl:
      publicSettings.twitterUrl !== undefined ? clampStr(publicSettings.twitterUrl, 500) : undefined,
    whatsappNumber:
      publicSettings.whatsappNumber !== undefined
        ? clampStr(publicSettings.whatsappNumber, 60)
        : undefined,
    aboutText:
      publicSettings.aboutText !== undefined ? clampStr(publicSettings.aboutText, 20000) : undefined,
    affiliateDisclosure: clampStr(publicSettings.affiliateDisclosure || '', 5000),
    headerNavItems: publicSettings.headerNavItems ? publicSettings.headerNavItems.slice(0, 30) : undefined,
    headerCta: publicSettings.headerCta,
    footerGroups: publicSettings.footerGroups ? publicSettings.footerGroups.slice(0, 10) : undefined,
    socialLinks: publicSettings.socialLinks ? publicSettings.socialLinks.slice(0, 20) : undefined,
    hiddenFields: publicSettings.hiddenFields,
    builtInPages: publicSettings.builtInPages,
    faqItems: publicSettings.faqItems ? publicSettings.faqItems.slice(0, 50) : undefined,
    footerBadges: publicSettings.footerBadges ? publicSettings.footerBadges.slice(0, 20) : undefined,
    contactDetails: publicSettings.contactDetails ? publicSettings.contactDetails.slice(0, 20) : undefined,
    promoTexts: publicSettings.promoTexts ? publicSettings.promoTexts.slice(0, 20) : undefined,
    hideAdminFromNavbar: publicSettings.hideAdminFromNavbar !== false,
    seedRegistry
  });
}

function stripServerFields<T extends Record<string, unknown>>(docData: T): T {
  const copy = { ...docData };
  delete copy.serverCreatedAt;
  delete copy.serverUpdatedAt;
  return copy;
}

class StoreService {
  private products: Product[] = [];
  private categories: Category[] = [];
  private homepageSections: HomepageSection[] = [];
  private ads: AdSlot[] = [];
  private retailerLinks: RetailerLink[] = [];
  private buyingGuides: BuyingGuide[] = [];
  private customPages: CustomPage[] = [];
  private mediaLibrary: MediaAsset[] = [];
  private settings: StoreSettings = INITIAL_SETTINGS;
  private reviews: Review[] = [];
  private seedRegistry: SeedRegistry = INITIAL_SEED_REGISTRY || {
    version: SEED_VERSION,
    seededGuideIds: [],
    seededProductIds: []
  };

  private listeners: Set<() => void> = new Set();
  private lastSourceSyncTime: string | null = null;
  private isSyncingToDisk: boolean = false;
  private lastSyncError: string | null = null;
  private storageMode: StorageMode = isFirebaseConfigured ? 'firebase-cloud' : 'checking';

  private cloudUnsubs: Unsubscribe[] = [];
  private cloudHasSettingsDoc = false;
  private cloudSeedPromise: Promise<void> | null = null;
  private attachedListenerScope: 'public' | 'admin' | null = null;

  constructor() {
    this.init();
  }

  public getStorageMode(): StorageMode {
    return this.storageMode;
  }

  public isSharedStorageAvailable(): boolean {
    return this.storageMode === 'firebase-cloud' || this.storageMode === 'shared-server';
  }

  private async upsertFirestoreDoc(
    collectionName: string,
    docId: string,
    payload: Record<string, unknown>,
    immutableFields: string[] = ['id', 'createdAt']
  ): Promise<void> {
    if (!isFirebaseConfigured || !authService.isFirebaseAdminAuthenticated()) return;

    const cleanId = normalizeDocId(docId);
    const path = `${collectionName}/${cleanId}`;
    const ref = doc(db, collectionName, cleanId);

    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...payload,
          serverCreatedAt: serverTimestamp(),
          serverUpdatedAt: serverTimestamp()
        });
      } else {
        const existingData = snap.data() as Record<string, unknown>;
        const updatePayload: Record<string, unknown> = { ...payload };
        for (const imm of immutableFields) {
          delete updatePayload[imm];
        }
        delete updatePayload.serverCreatedAt;

        for (const existingKey of Object.keys(existingData)) {
          if (
            existingKey !== 'serverCreatedAt' &&
            existingKey !== 'serverUpdatedAt' &&
            !immutableFields.includes(existingKey) &&
            !(existingKey in updatePayload)
          ) {
            updatePayload[existingKey] = deleteField();
          }
        }
        updatePayload.serverUpdatedAt = serverTimestamp();
        await updateDoc(ref, updatePayload);
      }

      this.storageMode = 'firebase-cloud';
      this.lastSourceSyncTime = new Date().toISOString();
      this.lastSyncError = null;
      localStorage.setItem(STORAGE_KEYS.LAST_SYNC, this.lastSourceSyncTime);
      this.notify();
    } catch (error) {
      this.lastSyncError =
        error instanceof Error ? error.message : `Failed saving ${path} to Firestore.`;
      this.notify();
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  private async deleteFirestoreDoc(collectionName: string, docId: string): Promise<void> {
    if (!isFirebaseConfigured || !authService.isFirebaseAdminAuthenticated()) return;

    const cleanId = normalizeDocId(docId);
    const path = `${collectionName}/${cleanId}`;
    try {
      await deleteDoc(doc(db, collectionName, cleanId));
      this.lastSourceSyncTime = new Date().toISOString();
      this.lastSyncError = null;
      this.notify();
    } catch (error) {
      this.lastSyncError =
        error instanceof Error ? error.message : `Failed deleting ${path} from Firestore.`;
      this.notify();
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  private detachCloudListeners(): void {
    this.cloudUnsubs.forEach(unsub => unsub());
    this.cloudUnsubs = [];
    this.attachedListenerScope = null;
  }

  private attachCloudListeners(force = false): void {
    if (!isFirebaseConfigured) return;

    const isAdmin = authService.isFirebaseAdminAuthenticated();
    const nextScope: 'public' | 'admin' = isAdmin ? 'admin' : 'public';
    if (!force && this.attachedListenerScope === nextScope && this.cloudUnsubs.length > 0) {
      return;
    }

    this.detachCloudListeners();
    this.attachedListenerScope = nextScope;

    const attachCollection = <T>(
      colName: string,
      qRef: ReturnType<typeof query> | ReturnType<typeof collection>,
      onData: (items: T[]) => void
    ) => {
      const unsub = onSnapshot(
        qRef,
        snapshot => {
          // If Firestore is still empty before first admin initialization, preserve clean bundled defaults
          if (snapshot.empty && !this.cloudHasSettingsDoc) {
            return;
          }
          const items = snapshot.docs.map(d => stripServerFields(d.data() as Record<string, unknown>) as T);
          onData(items);
          this.storageMode = 'firebase-cloud';
          this.persistAllLocal();
          this.notify();
        },
        error => {
          handleFirestoreError(error, OperationType.LIST, colName);
        }
      );
      this.cloudUnsubs.push(unsub);
    };

    attachCollection<Product>(
      'products',
      isAdmin
        ? collection(db, 'products')
        : query(collection(db, 'products'), where('isPublished', '==', true)),
      items => {
        this.products = items.map(normalizeProductImages);
      }
    );

    attachCollection<Category>(
      'categories',
      isAdmin
        ? collection(db, 'categories')
        : query(collection(db, 'categories'), where('isPublished', '==', true)),
      items => {
        this.categories = items;
      }
    );

    attachCollection<HomepageSection>(
      'homepageSections',
      isAdmin
        ? collection(db, 'homepageSections')
        : query(collection(db, 'homepageSections'), where('isPublished', '==', true)),
      items => {
        this.homepageSections = items;
      }
    );

    attachCollection<BuyingGuide>(
      'buyingGuides',
      isAdmin
        ? collection(db, 'buyingGuides')
        : query(collection(db, 'buyingGuides'), where('isPublished', '==', true)),
      items => {
        this.buyingGuides = items;
      }
    );

    attachCollection<AdSlot>(
      'ads',
      isAdmin
        ? collection(db, 'ads')
        : query(collection(db, 'ads'), where('isActive', '==', true)),
      items => {
        this.ads = items;
      }
    );

    attachCollection<RetailerLink>(
      'retailerLinks',
      isAdmin
        ? collection(db, 'retailerLinks')
        : query(collection(db, 'retailerLinks'), where('isPublished', '==', true)),
      items => {
        this.retailerLinks = items;
      }
    );

    attachCollection<CustomPage>(
      'customPages',
      isAdmin
        ? collection(db, 'customPages')
        : query(collection(db, 'customPages'), where('isPublished', '==', true)),
      items => {
        this.customPages = items;
      }
    );

    if (isAdmin) {
      attachCollection<MediaAsset>('mediaLibrary', collection(db, 'mediaLibrary'), items => {
        this.mediaLibrary = items;
      });
    }

    const reviewsUnsub = onSnapshot(
      query(collection(db, 'reviews'), where('productId', '>=', '')),
      snapshot => {
        if (snapshot.empty && !this.cloudHasSettingsDoc) return;
        this.reviews = snapshot.docs.map(
          d => stripServerFields(d.data() as Record<string, unknown>) as unknown as Review
        );
        this.persistAllLocal();
        this.notify();
      },
      error => {
        handleFirestoreError(error, OperationType.LIST, 'reviews');
      }
    );
    this.cloudUnsubs.push(reviewsUnsub);

    const settingsUnsub = onSnapshot(
      doc(db, 'settings', 'public'),
      snap => {
        if (snap.exists()) {
          this.cloudHasSettingsDoc = true;
          const data = stripServerFields(snap.data() as Record<string, unknown>);
          const incomingRegistry = data.seedRegistry as SeedRegistry | undefined;
          delete data.seedRegistry;
          this.settings = { ...INITIAL_SETTINGS, ...(data as Partial<StoreSettings>) };
          if (incomingRegistry) {
            this.seedRegistry = incomingRegistry;
          }
          this.storageMode = 'firebase-cloud';
          this.persistAllLocal();
          this.notify();
        }
      },
      error => {
        handleFirestoreError(error, OperationType.GET, 'settings/public');
      }
    );
    this.cloudUnsubs.push(settingsUnsub);
  }

  public async seedCloudIfNeeded(): Promise<void> {
    if (!isFirebaseConfigured || !authService.isFirebaseAdminAuthenticated()) return;
    if (this.cloudSeedPromise) return this.cloudSeedPromise;

    this.cloudSeedPromise = (async () => {
      try {
        const settingsRef = doc(db, 'settings', 'public');
        const settingsSnap = await getDocFromServer(settingsRef);
        if (!settingsSnap.exists()) {
          await this.flushAllToFirestore(true);
        } else {
          this.cloudHasSettingsDoc = true;
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'settings/public');
      } finally {
        this.cloudSeedPromise = null;
      }
    })();

    return this.cloudSeedPromise;
  }

  private async flushAllToFirestore(onlyIfNewDocs = false): Promise<void> {
    if (!isFirebaseConfigured || !authService.isFirebaseAdminAuthenticated()) return;

    type PendingWrite = { col: string; id: string; data: Record<string, unknown>; immutable: string[] };
    const writes: PendingWrite[] = [
      ...this.products.map(p => ({
        col: 'products',
        id: normalizeDocId(p.id, 'prod'),
        data: prepareProductPayload(p),
        immutable: ['id', 'createdAt']
      })),
      ...this.categories.map(c => ({
        col: 'categories',
        id: normalizeDocId(c.id, 'cat'),
        data: prepareCategoryPayload(c),
        immutable: ['id']
      })),
      ...this.homepageSections.map(s => ({
        col: 'homepageSections',
        id: normalizeDocId(s.id, 'sec'),
        data: prepareHomepageSectionPayload(s),
        immutable: ['id']
      })),
      ...this.buyingGuides.map(g => ({
        col: 'buyingGuides',
        id: normalizeDocId(g.id, 'guide'),
        data: prepareBuyingGuidePayload(g),
        immutable: ['id', 'createdAt']
      })),
      ...this.ads.map(a => ({
        col: 'ads',
        id: normalizeDocId(a.id, 'ad'),
        data: prepareAdPayload(a),
        immutable: ['id']
      })),
      ...this.retailerLinks.map(r => ({
        col: 'retailerLinks',
        id: normalizeDocId(r.id, 'ret'),
        data: prepareRetailerLinkPayload(r),
        immutable: ['id']
      })),
      ...this.customPages.map(cp => ({
        col: 'customPages',
        id: normalizeDocId(cp.id, 'page'),
        data: prepareCustomPagePayload(cp),
        immutable: ['id', 'createdAt']
      })),
      ...this.mediaLibrary.map(m => ({
        col: 'mediaLibrary',
        id: normalizeDocId(m.id, 'med'),
        data: prepareMediaAssetPayload(m),
        immutable: ['id', 'createdAt']
      }))
    ];

    if (onlyIfNewDocs) {
      const CHUNK_SIZE = 350;
      const allBatchItems: Array<{ ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [
        ...writes.map(w => ({
          ref: doc(db, w.col, w.id),
          data: {
            ...w.data,
            serverCreatedAt: serverTimestamp(),
            serverUpdatedAt: serverTimestamp()
          }
        })),
        {
          ref: doc(db, 'settings', 'public'),
          data: {
            ...prepareSettingsPayload(this.settings, this.seedRegistry),
            serverCreatedAt: serverTimestamp(),
            serverUpdatedAt: serverTimestamp()
          }
        }
      ];

      for (let i = 0; i < allBatchItems.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        const chunk = allBatchItems.slice(i, i + CHUNK_SIZE);
        for (const item of chunk) {
          batch.set(item.ref, item.data);
        }
        try {
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
        }
      }
      this.cloudHasSettingsDoc = true;
      return;
    }

    for (const w of writes) {
      await this.upsertFirestoreDoc(w.col, w.id, w.data, w.immutable);
    }
    await this.upsertFirestoreDoc(
      'settings',
      'public',
      prepareSettingsPayload(this.settings, this.seedRegistry),
      []
    );
  }

  public async refreshFromSharedStorage(): Promise<void> {
    if (isFirebaseConfigured) {
      this.attachCloudListeners();
      if (authService.isFirebaseAdminAuthenticated()) {
        await this.seedCloudIfNeeded();
      }
      this.storageMode = 'firebase-cloud';
      this.notify();
      return;
    }

    try {
      const res = await fetch('/api/store-data', {
        cache: 'no-store',
        headers: authService.getAuthHeaders()
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const serverData = await res.json();
        if (serverData && Array.isArray(serverData.products)) {
          this.storageMode = 'shared-server';
          this.products = serverData.products.map(normalizeProductImages);
          this.categories = Array.isArray(serverData.categories)
            ? serverData.categories
            : this.categories;
          this.homepageSections = Array.isArray(serverData.homepageSections)
            ? serverData.homepageSections
            : INITIAL_HOMEPAGE_SECTIONS;
          this.ads = Array.isArray(serverData.ads) ? serverData.ads : this.ads;
          this.retailerLinks = Array.isArray(serverData.retailerLinks)
            ? serverData.retailerLinks
            : INITIAL_RETAILER_LINKS;
          this.buyingGuides = Array.isArray(serverData.buyingGuides)
            ? serverData.buyingGuides
            : INITIAL_BUYING_GUIDES;
          this.customPages = Array.isArray(serverData.customPages)
            ? serverData.customPages
            : INITIAL_CUSTOM_PAGES || [];
          this.mediaLibrary = Array.isArray(serverData.mediaLibrary)
            ? serverData.mediaLibrary
            : INITIAL_MEDIA_LIBRARY || [];
          this.settings = serverData.settings
            ? { ...INITIAL_SETTINGS, ...serverData.settings }
            : this.settings;
          this.reviews = Array.isArray(serverData.reviews) ? serverData.reviews : this.reviews;
          if (serverData.seedRegistry) {
            this.seedRegistry = serverData.seedRegistry;
          }
          this.lastSourceSyncTime = serverData.lastUpdated || new Date().toISOString();

          this.persistAllLocal();
          this.notify();
          return;
        }
      }
      this.storageMode = 'browser-local';
      this.notify();
    } catch {
      this.storageMode = 'browser-local';
      this.notify();
    }
  }

  private async init() {
    const rawProducts = getStoredItem<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS).map(
      normalizeProductImages
    );
    const rawCategories = getStoredItem<Category[]>(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
    const rawSections = getStoredItem<HomepageSection[]>(
      STORAGE_KEYS.SECTIONS,
      INITIAL_HOMEPAGE_SECTIONS
    );
    const rawAds = getStoredItem<AdSlot[]>(STORAGE_KEYS.ADS, INITIAL_ADS);
    const rawRetailers = getStoredItem<RetailerLink[]>(
      STORAGE_KEYS.RETAILER_LINKS,
      INITIAL_RETAILER_LINKS
    );
    const rawGuides = getStoredItem<BuyingGuide[]>(
      STORAGE_KEYS.BUYING_GUIDES,
      INITIAL_BUYING_GUIDES
    );
    const rawPages = getStoredItem<CustomPage[]>(
      STORAGE_KEYS.CUSTOM_PAGES,
      INITIAL_CUSTOM_PAGES || []
    );
    const rawMedia = getStoredItem<MediaAsset[]>(
      STORAGE_KEYS.MEDIA_LIBRARY,
      INITIAL_MEDIA_LIBRARY || []
    );
    const rawSettings = getStoredItem<StoreSettings>(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
    const rawReviews = getStoredItem<Review[]>(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
    const rawRegistry = getStoredItem<SeedRegistry>(
      STORAGE_KEYS.SEED_REGISTRY,
      INITIAL_SEED_REGISTRY || {
        version: SEED_VERSION,
        seededGuideIds: [],
        seededProductIds: []
      }
    );

    const { data: seeded, changed } = applyVersionedSeed({
      settings: rawSettings,
      categories: rawCategories,
      products: rawProducts,
      homepageSections: rawSections,
      ads: rawAds,
      retailerLinks: rawRetailers,
      buyingGuides: rawGuides,
      customPages: rawPages,
      mediaLibrary: rawMedia,
      reviews: rawReviews,
      seedRegistry: rawRegistry
    });

    this.products = seeded.products.map(normalizeProductImages);
    this.categories = seeded.categories;
    this.homepageSections = seeded.homepageSections;
    this.ads = seeded.ads;
    this.retailerLinks = seeded.retailerLinks;
    this.buyingGuides = seeded.buyingGuides;
    this.customPages = seeded.customPages || rawPages;
    this.mediaLibrary = seeded.mediaLibrary || rawMedia;
    this.settings = seeded.settings;
    this.reviews = seeded.reviews;
    this.seedRegistry = seeded.seedRegistry || rawRegistry;
    this.lastSourceSyncTime = localStorage.getItem(STORAGE_KEYS.LAST_SYNC);

    if (changed) {
      this.persistAllLocal();
    }

    if (isFirebaseConfigured) {
      await authService.waitForAuthReady();
      this.attachCloudListeners();
      if (authService.isFirebaseAdminAuthenticated()) {
        await this.seedCloudIfNeeded();
      }
      authService.subscribe(() => {
        this.attachCloudListeners();
        if (authService.isFirebaseAdminAuthenticated()) {
          void this.seedCloudIfNeeded();
        }
      });
    } else {
      await this.refreshFromSharedStorage();
    }
  }

  private persistAllLocal() {
    setStoredItem(STORAGE_KEYS.PRODUCTS, this.products);
    setStoredItem(STORAGE_KEYS.CATEGORIES, this.categories);
    setStoredItem(STORAGE_KEYS.SECTIONS, this.homepageSections);
    setStoredItem(STORAGE_KEYS.ADS, this.ads);
    setStoredItem(STORAGE_KEYS.RETAILER_LINKS, this.retailerLinks);
    setStoredItem(STORAGE_KEYS.BUYING_GUIDES, this.buyingGuides);
    setStoredItem(STORAGE_KEYS.CUSTOM_PAGES, this.customPages);
    setStoredItem(STORAGE_KEYS.MEDIA_LIBRARY, this.mediaLibrary);
    setStoredItem(STORAGE_KEYS.SETTINGS, this.settings);
    setStoredItem(STORAGE_KEYS.REVIEWS, this.reviews);
    setStoredItem(STORAGE_KEYS.SEED_REGISTRY, this.seedRegistry);
    if (this.lastSourceSyncTime) {
      localStorage.setItem(STORAGE_KEYS.LAST_SYNC, this.lastSourceSyncTime);
    }
  }

  public subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private notify() {
    this.listeners.forEach(cb => cb());
  }

  public async syncToSourceFiles(): Promise<{ success: boolean; message?: string }> {
    if (!authService.isAuthenticated()) {
      const msg = 'Admin authentication required for shared cloud writes.';
      this.lastSyncError = msg;
      this.notify();
      return { success: false, message: msg };
    }

    this.isSyncingToDisk = true;
    this.lastSyncError = null;
    this.notify();

    try {
      if (isFirebaseConfigured && authService.isFirebaseAdminAuthenticated()) {
        await this.flushAllToFirestore(false);
        this.storageMode = 'firebase-cloud';
        this.lastSourceSyncTime = new Date().toISOString();
        localStorage.setItem(STORAGE_KEYS.LAST_SYNC, this.lastSourceSyncTime);
        this.isSyncingToDisk = false;
        this.notify();
        return { success: true, message: 'Synced to Firebase Cloud Database.' };
      }

      const payload = {
        products: this.products,
        categories: this.categories,
        homepageSections: this.homepageSections,
        ads: this.ads,
        retailerLinks: this.retailerLinks,
        buyingGuides: this.buyingGuides,
        customPages: this.customPages,
        mediaLibrary: this.mediaLibrary,
        settings: this.settings,
        reviews: this.reviews,
        seedRegistry: this.seedRegistry
      };

      const res = await fetch('/api/sync-source', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders()
        },
        body: JSON.stringify(payload)
      });

      const contentType = res.headers.get('content-type') || '';

      if (res.status === 401) {
        this.lastSyncError = 'Admin session expired. Please sign in again.';
        this.isSyncingToDisk = false;
        this.notify();
        return { success: false, message: this.lastSyncError };
      }

      if (!res.ok || !contentType.includes('application/json')) {
        this.storageMode = isFirebaseConfigured ? 'firebase-cloud' : 'browser-local';
        throw new Error(
          res.status === 404 || !contentType.includes('application/json')
            ? 'Sign in with Google Admin to sync directly to Firebase Cloud.'
            : `Server returned status ${res.status}`
        );
      }

      const data = await res.json();
      this.storageMode = isFirebaseConfigured ? 'firebase-cloud' : 'shared-server';
      this.lastSourceSyncTime = data.timestamp || new Date().toISOString();
      if (this.lastSourceSyncTime) {
        localStorage.setItem(STORAGE_KEYS.LAST_SYNC, this.lastSourceSyncTime);
      }
      this.isSyncingToDisk = false;
      this.notify();
      return { success: true, message: data.message };
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Saved only in this browser — cloud storage unavailable.';
      this.lastSyncError = msg;
      this.isSyncingToDisk = false;
      this.notify();
      return { success: false, message: msg };
    }
  }

  private tryOptionalLocalPreviewSync(): void {
    if (isFirebaseConfigured && authService.isFirebaseAdminAuthenticated()) {
      // Optionally keep local Express preview JSON updated silently when available
      void authService.getAuthHeadersAsync().then(headers => {
        if (!headers.Authorization) return;
        fetch('/api/sync-source', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({
            products: this.products,
            categories: this.categories,
            homepageSections: this.homepageSections,
            ads: this.ads,
            retailerLinks: this.retailerLinks,
            buyingGuides: this.buyingGuides,
            customPages: this.customPages,
            mediaLibrary: this.mediaLibrary,
            settings: this.settings,
            reviews: this.reviews,
            seedRegistry: this.seedRegistry
          })
        }).catch(() => {});
      });
    } else if (!isFirebaseConfigured && authService.isAuthenticated()) {
      void this.syncToSourceFiles();
    }
  }

  public getLastSourceSyncTime(): string | null {
    return this.lastSourceSyncTime;
  }

  public isSyncing(): boolean {
    return this.isSyncingToDisk;
  }

  public getLastSyncError(): string | null {
    return this.lastSyncError;
  }

  // --- Products ---
  public getProducts(): Product[] {
    return [...this.products];
  }

  public getProductById(id: string): Product | undefined {
    return this.products.find(p => p.id === id || p.slug === id);
  }

  public saveProduct(product: Product): Product {
    const normalized = normalizeProductImages({
      ...product,
      id: normalizeDocId(product.id, 'prod')
    });
    const index = this.products.findIndex(p => p.id === normalized.id);
    if (index >= 0) {
      this.products[index] = { ...normalized };
    } else {
      this.products.unshift({ ...normalized });
    }
    setStoredItem(STORAGE_KEYS.PRODUCTS, this.products);
    this.notify();

    void this.upsertFirestoreDoc('products', normalized.id, prepareProductPayload(normalized), [
      'id',
      'createdAt'
    ]);
    this.tryOptionalLocalPreviewSync();
    return normalized;
  }

  public deleteProduct(id: string): void {
    this.products = this.products.filter(p => p.id !== id);
    setStoredItem(STORAGE_KEYS.PRODUCTS, this.products);
    this.notify();
    void this.deleteFirestoreDoc('products', id);
    this.tryOptionalLocalPreviewSync();
  }

  public recordAffiliateClick(productId: string): void {
    const prod = this.products.find(p => p.id === productId);
    if (prod) {
      prod.affiliateClicks = (prod.affiliateClicks || 0) + 1;
      setStoredItem(STORAGE_KEYS.PRODUCTS, this.products);
      this.notify();
    }
  }

  // --- Categories ---
  public getCategories(): Category[] {
    return [...this.categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  public getProductsUsingCategory(categoryIdOrSlug: string): Product[] {
    const cat = this.categories.find(
      c => c.id === categoryIdOrSlug || c.slug === categoryIdOrSlug
    );
    if (!cat) return [];
    return this.products.filter(
      p => p.categorySlug === cat.slug || p.category === cat.name
    );
  }

  public saveCategory(category: Category): Category {
    const cleanCat: Category = {
      ...category,
      id: normalizeDocId(category.id, 'cat'),
      isPublished: category.isPublished !== undefined ? Boolean(category.isPublished) : true
    };
    const index = this.categories.findIndex(c => c.id === cleanCat.id);
    const affectedProducts: Product[] = [];

    if (index >= 0) {
      const prevSlug = this.categories[index].slug;
      const prevName = this.categories[index].name;
      this.categories[index] = { ...cleanCat };
      if (prevSlug !== cleanCat.slug || prevName !== cleanCat.name) {
        this.products = this.products.map(p => {
          if (p.categorySlug === prevSlug) {
            const updated = { ...p, category: cleanCat.name, categorySlug: cleanCat.slug };
            affectedProducts.push(updated);
            return updated;
          }
          return p;
        });
        setStoredItem(STORAGE_KEYS.PRODUCTS, this.products);
      }
    } else {
      this.categories.push({
        ...cleanCat,
        order: cleanCat.order ?? this.categories.length
      });
    }
    setStoredItem(STORAGE_KEYS.CATEGORIES, this.categories);
    this.notify();

    void this.upsertFirestoreDoc('categories', cleanCat.id, prepareCategoryPayload(cleanCat), ['id']);
    affectedProducts.forEach(ap => {
      void this.upsertFirestoreDoc('products', ap.id, prepareProductPayload(ap), ['id', 'createdAt']);
    });
    this.tryOptionalLocalPreviewSync();
    return cleanCat;
  }

  public reorderCategories(orderedIds: string[]): void {
    const map = new Map<string, Category>(this.categories.map(c => [c.id, c]));
    const reordered: Category[] = [];
    orderedIds.forEach((id, idx) => {
      const cat = map.get(id);
      if (cat) {
        reordered.push({ ...cat, order: idx });
        map.delete(id);
      }
    });
    for (const remaining of map.values()) {
      reordered.push({ ...remaining, order: reordered.length });
    }
    this.categories = reordered;
    setStoredItem(STORAGE_KEYS.CATEGORIES, this.categories);
    this.notify();
    reordered.forEach(c => {
      void this.upsertFirestoreDoc('categories', c.id, prepareCategoryPayload(c), ['id']);
    });
    this.tryOptionalLocalPreviewSync();
  }

  public deleteCategory(id: string, replacementCategoryId?: string): void {
    const target = this.categories.find(c => c.id === id);
    if (!target) return;

    const affectedProducts: Product[] = [];
    let settingsChanged = false;

    if (replacementCategoryId) {
      const replacement = this.categories.find(c => c.id === replacementCategoryId && c.id !== id);
      if (replacement) {
        this.products = this.products.map(p => {
          if (p.categorySlug === target.slug || p.category === target.name) {
            const updated = { ...p, category: replacement.name, categorySlug: replacement.slug };
            affectedProducts.push(updated);
            return updated;
          }
          return p;
        });
        setStoredItem(STORAGE_KEYS.PRODUCTS, this.products);

        if (this.settings.headerNavItems) {
          this.settings.headerNavItems = this.settings.headerNavItems.map(item =>
            item.url === `/shop/${target.slug}`
              ? { ...item, url: `/shop/${replacement.slug}` }
              : item
          );
          setStoredItem(STORAGE_KEYS.SETTINGS, this.settings);
          settingsChanged = true;
        }
      }
    }

    this.categories = this.categories.filter(c => c.id !== id);
    setStoredItem(STORAGE_KEYS.CATEGORIES, this.categories);
    this.notify();

    void this.deleteFirestoreDoc('categories', id);
    affectedProducts.forEach(ap => {
      void this.upsertFirestoreDoc('products', ap.id, prepareProductPayload(ap), ['id', 'createdAt']);
    });
    if (settingsChanged) {
      void this.upsertFirestoreDoc(
        'settings',
        'public',
        prepareSettingsPayload(this.settings, this.seedRegistry),
        []
      );
    }
    this.tryOptionalLocalPreviewSync();
  }

  // --- Homepage Sections & Banners ---
  public getHomepageSections(): HomepageSection[] {
    return [...this.homepageSections].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  public saveHomepageSection(section: HomepageSection): HomepageSection {
    const cleanSec: HomepageSection = {
      ...section,
      id: normalizeDocId(section.id, 'sec')
    };
    const index = this.homepageSections.findIndex(s => s.id === cleanSec.id);
    if (index >= 0) {
      this.homepageSections[index] = { ...cleanSec };
    } else {
      this.homepageSections.push({
        ...cleanSec,
        order: cleanSec.order ?? this.homepageSections.length
      });
    }
    setStoredItem(STORAGE_KEYS.SECTIONS, this.homepageSections);
    this.notify();
    void this.upsertFirestoreDoc(
      'homepageSections',
      cleanSec.id,
      prepareHomepageSectionPayload(cleanSec),
      ['id']
    );
    this.tryOptionalLocalPreviewSync();
    return cleanSec;
  }

  public reorderHomepageSections(orderedIds: string[]): void {
    const map = new Map<string, HomepageSection>(this.homepageSections.map(s => [s.id, s]));
    const reordered: HomepageSection[] = [];
    orderedIds.forEach((id, idx) => {
      const sec = map.get(id);
      if (sec) {
        reordered.push({ ...sec, order: idx });
        map.delete(id);
      }
    });
    for (const remaining of map.values()) {
      reordered.push({ ...remaining, order: reordered.length });
    }
    this.homepageSections = reordered;
    setStoredItem(STORAGE_KEYS.SECTIONS, this.homepageSections);
    this.notify();
    reordered.forEach(sec => {
      void this.upsertFirestoreDoc(
        'homepageSections',
        sec.id,
        prepareHomepageSectionPayload(sec),
        ['id']
      );
    });
    this.tryOptionalLocalPreviewSync();
  }

  public deleteHomepageSection(id: string): void {
    this.homepageSections = this.homepageSections.filter(s => s.id !== id);
    setStoredItem(STORAGE_KEYS.SECTIONS, this.homepageSections);
    this.notify();
    void this.deleteFirestoreDoc('homepageSections', id);
    this.tryOptionalLocalPreviewSync();
  }

  // --- Advertisements ---
  public getAds(): AdSlot[] {
    return [...this.ads];
  }

  public getAdsByPlacement(placement: AdSlot['placement']): AdSlot[] {
    return this.ads.filter(a => a.placement === placement && a.isActive);
  }

  public saveAd(ad: AdSlot): AdSlot {
    const cleanAd: AdSlot = {
      ...ad,
      id: normalizeDocId(ad.id, 'ad')
    };
    const index = this.ads.findIndex(a => a.id === cleanAd.id);
    if (index >= 0) {
      this.ads[index] = { ...cleanAd };
    } else {
      this.ads.push({ ...cleanAd });
    }
    setStoredItem(STORAGE_KEYS.ADS, this.ads);
    this.notify();
    void this.upsertFirestoreDoc('ads', cleanAd.id, prepareAdPayload(cleanAd), ['id']);
    this.tryOptionalLocalPreviewSync();
    return cleanAd;
  }

  public deleteAd(id: string): void {
    this.ads = this.ads.filter(a => a.id !== id);
    setStoredItem(STORAGE_KEYS.ADS, this.ads);
    this.notify();
    void this.deleteFirestoreDoc('ads', id);
    this.tryOptionalLocalPreviewSync();
  }

  public recordAdImpression(id: string): void {
    const ad = this.ads.find(a => a.id === id);
    if (ad) {
      ad.impressions = (ad.impressions || 0) + 1;
      setStoredItem(STORAGE_KEYS.ADS, this.ads);
    }
  }

  public recordAdClick(id: string): void {
    const ad = this.ads.find(a => a.id === id);
    if (ad) {
      ad.clicks = (ad.clicks || 0) + 1;
      setStoredItem(STORAGE_KEYS.ADS, this.ads);
    }
  }

  // --- Retailer & Affiliate Links ---
  public getRetailerLinks(): RetailerLink[] {
    return [...this.retailerLinks];
  }

  public saveRetailerLink(link: RetailerLink): RetailerLink {
    const cleanLink: RetailerLink = {
      ...link,
      id: normalizeDocId(link.id, 'ret')
    };
    const index = this.retailerLinks.findIndex(r => r.id === cleanLink.id);
    if (index >= 0) {
      this.retailerLinks[index] = { ...cleanLink };
    } else {
      this.retailerLinks.push({ ...cleanLink });
    }
    setStoredItem(STORAGE_KEYS.RETAILER_LINKS, this.retailerLinks);
    this.notify();
    void this.upsertFirestoreDoc('retailerLinks', cleanLink.id, prepareRetailerLinkPayload(cleanLink), ['id']);
    this.tryOptionalLocalPreviewSync();
    return cleanLink;
  }

  public deleteRetailerLink(id: string): void {
    this.retailerLinks = this.retailerLinks.filter(r => r.id !== id);
    setStoredItem(STORAGE_KEYS.RETAILER_LINKS, this.retailerLinks);
    this.notify();
    void this.deleteFirestoreDoc('retailerLinks', id);
    this.tryOptionalLocalPreviewSync();
  }

  // --- Buying Guides & Comparisons ---
  public getBuyingGuides(): BuyingGuide[] {
    return [...this.buyingGuides].sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    );
  }

  public getBuyingGuideById(id: string): BuyingGuide | undefined {
    return this.buyingGuides.find(g => g.id === id || g.slug === id);
  }

  public saveBuyingGuide(guide: BuyingGuide): BuyingGuide {
    const cleanGuide: BuyingGuide = {
      ...guide,
      id: normalizeDocId(guide.id, 'guide')
    };
    const index = this.buyingGuides.findIndex(g => g.id === cleanGuide.id);
    if (index >= 0) {
      this.buyingGuides[index] = { ...cleanGuide };
    } else {
      this.buyingGuides.unshift({ ...cleanGuide });
    }
    setStoredItem(STORAGE_KEYS.BUYING_GUIDES, this.buyingGuides);
    this.notify();
    void this.upsertFirestoreDoc('buyingGuides', cleanGuide.id, prepareBuyingGuidePayload(cleanGuide), [
      'id',
      'createdAt'
    ]);
    this.tryOptionalLocalPreviewSync();
    return cleanGuide;
  }

  public deleteBuyingGuide(id: string): void {
    this.buyingGuides = this.buyingGuides.filter(g => g.id !== id);
    setStoredItem(STORAGE_KEYS.BUYING_GUIDES, this.buyingGuides);
    this.notify();
    void this.deleteFirestoreDoc('buyingGuides', id);
    this.tryOptionalLocalPreviewSync();
  }

  // --- Custom Pages ---
  public getCustomPages(): CustomPage[] {
    return [...this.customPages].sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    );
  }

  public getCustomPageBySlug(slug: string): CustomPage | undefined {
    return this.customPages.find(p => p.slug === slug || p.id === slug);
  }

  public saveCustomPage(page: CustomPage): CustomPage {
    const cleanPage: CustomPage = {
      ...page,
      id: normalizeDocId(page.id, 'page')
    };
    const index = this.customPages.findIndex(p => p.id === cleanPage.id);
    if (index >= 0) {
      this.customPages[index] = { ...cleanPage };
    } else {
      this.customPages.unshift({ ...cleanPage });
    }
    setStoredItem(STORAGE_KEYS.CUSTOM_PAGES, this.customPages);
    this.notify();
    void this.upsertFirestoreDoc('customPages', cleanPage.id, prepareCustomPagePayload(cleanPage), [
      'id',
      'createdAt'
    ]);
    this.tryOptionalLocalPreviewSync();
    return cleanPage;
  }

  public deleteCustomPage(id: string): void {
    this.customPages = this.customPages.filter(p => p.id !== id);
    setStoredItem(STORAGE_KEYS.CUSTOM_PAGES, this.customPages);
    this.notify();
    void this.deleteFirestoreDoc('customPages', id);
    this.tryOptionalLocalPreviewSync();
  }

  // --- Media Library ---
  public getMediaLibrary(): MediaAsset[] {
    return [...this.mediaLibrary].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }

  public saveMediaAsset(asset: MediaAsset): MediaAsset {
    const cleanAsset: MediaAsset = {
      ...asset,
      id: normalizeDocId(asset.id, 'med')
    };
    const index = this.mediaLibrary.findIndex(m => m.id === cleanAsset.id);
    if (index >= 0) {
      this.mediaLibrary[index] = { ...cleanAsset };
    } else {
      this.mediaLibrary.unshift({ ...cleanAsset });
    }
    setStoredItem(STORAGE_KEYS.MEDIA_LIBRARY, this.mediaLibrary);
    this.notify();
    void this.upsertFirestoreDoc('mediaLibrary', cleanAsset.id, prepareMediaAssetPayload(cleanAsset), [
      'id',
      'createdAt'
    ]);
    this.tryOptionalLocalPreviewSync();
    return cleanAsset;
  }

  public async deleteMediaAsset(id: string, removeFromDisk = false): Promise<void> {
    const target = this.mediaLibrary.find(m => m.id === id);
    this.mediaLibrary = this.mediaLibrary.filter(m => m.id !== id);
    setStoredItem(STORAGE_KEYS.MEDIA_LIBRARY, this.mediaLibrary);
    this.notify();
    void this.deleteFirestoreDoc('mediaLibrary', id);
    this.tryOptionalLocalPreviewSync();

    if (
      removeFromDisk &&
      target?.sourceType === 'upload' &&
      (target.url.startsWith('/images/uploads/') || target.url.startsWith('/videos/uploads/'))
    ) {
      try {
        await fetch('/api/upload-media', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            ...authService.getAuthHeaders()
          },
          body: JSON.stringify({ url: target.url })
        });
      } catch {
        // Non-fatal in cloud/static mode
      }
    }
  }

  // --- Settings ---
  public getSettings(): StoreSettings {
    return { ...this.settings };
  }

  public updateSettings(newSettings: Partial<StoreSettings>): StoreSettings {
    this.settings = { ...this.settings, ...newSettings };
    setStoredItem(STORAGE_KEYS.SETTINGS, this.settings);
    this.notify();
    void this.upsertFirestoreDoc(
      'settings',
      'public',
      prepareSettingsPayload(this.settings, this.seedRegistry),
      []
    );
    this.tryOptionalLocalPreviewSync();
    return this.settings;
  }

  // --- Reviews ---
  public getAllReviews(): Review[] {
    return [...this.reviews];
  }

  public getReviewsForProduct(productId: string): Review[] {
    return this.reviews.filter(r => r.productId === productId);
  }

  public addReview(reviewData: Omit<Review, 'id' | 'date'>): Review {
    const newReview: Review = {
      ...reviewData,
      id: `rev-${Date.now()}`,
      date: new Date().toISOString().split('T')[0]
    };
    this.reviews.unshift(newReview);
    setStoredItem(STORAGE_KEYS.REVIEWS, this.reviews);

    const prodReviews = this.reviews.filter(r => r.productId === reviewData.productId);
    const avgRating = prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length;
    const prod = this.products.find(p => p.id === reviewData.productId);
    if (prod) {
      prod.rating = Number(avgRating.toFixed(1));
      prod.reviewCount = prodReviews.length;
      prod.hasVerifiedRating = true;
      setStoredItem(STORAGE_KEYS.PRODUCTS, this.products);
    }

    if (isFirebaseConfigured && authService.isFirebaseAdminAuthenticated()) {
      void this.upsertFirestoreDoc(
        'reviews',
        newReview.id,
        sanitizeFirestoreData({
          ...newReview,
          verifiedPurchase: false
        }),
        ['id', 'productId']
      );
    }

    this.notify();
    return newReview;
  }

  public resetToDefaults(): void {
    const baseSettings: StoreSettings = {
      ...INITIAL_SETTINGS,
      supportEmail: INITIAL_SETTINGS.supportEmail || DEFAULT_SUPPORT_EMAIL
    };
    const { data: seeded } = applyVersionedSeed({
      settings: baseSettings,
      categories: [...INITIAL_CATEGORIES],
      products: [...INITIAL_PRODUCTS.filter(p => !SEED_PRODUCTS.some(sp => sp.id === p.id))],
      homepageSections: [...INITIAL_HOMEPAGE_SECTIONS],
      ads: [...INITIAL_ADS],
      retailerLinks: [...INITIAL_RETAILER_LINKS],
      buyingGuides: [],
      customPages: [],
      mediaLibrary: [],
      reviews: [...INITIAL_REVIEWS],
      seedRegistry: {
        version: SEED_VERSION,
        seededGuideIds: [],
        seededProductIds: []
      }
    });
    this.products = seeded.products.map(normalizeProductImages);
    this.categories = seeded.categories;
    this.homepageSections = seeded.homepageSections;
    this.ads = seeded.ads;
    this.retailerLinks = seeded.retailerLinks;
    this.buyingGuides = SEED_BUYING_GUIDES.map(g => ({ ...g }));
    this.customPages = [];
    this.mediaLibrary = [];
    this.settings = seeded.settings;
    this.reviews = seeded.reviews;
    this.seedRegistry = seeded.seedRegistry || {
      version: SEED_VERSION,
      seededGuideIds: SEED_BUYING_GUIDES.map(g => g.id),
      seededProductIds: SEED_PRODUCTS.map(p => p.id)
    };
    this.persistAllLocal();
    this.notify();
    if (isFirebaseConfigured && authService.isFirebaseAdminAuthenticated()) {
      void this.flushAllToFirestore(false);
    }
    this.tryOptionalLocalPreviewSync();
  }
}

export const storeService = new StoreService();
