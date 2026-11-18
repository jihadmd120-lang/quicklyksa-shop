export type Currency = 'SAR' | 'USD';

export type AffiliatePlatform = 'Amazon' | 'Noon' | 'Jarir' | 'AliExpress' | 'Other';

export type MediaKind = 'image' | 'video';

export interface MediaAttachment {
  id?: string;
  url: string;
  kind: MediaKind;
  alt?: string;
  caption?: string;
  posterUrl?: string;
  filename?: string;
  mimeType?: string;
  sizeBytes?: number;
  sourceType?: 'upload' | 'external' | 'builtin';
}

export interface MediaAsset {
  id: string;
  title: string;
  kind: MediaKind;
  url: string;
  alt: string;
  caption?: string;
  posterUrl?: string;
  filename?: string;
  mimeType?: string;
  sizeBytes?: number;
  sourceType: 'upload' | 'external' | 'builtin';
  createdAt: string;
}

export interface LabeledLink {
  id: string;
  label: string;
  url: string;
  openInNewTab?: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  price: number; // In SAR
  discountPrice?: number; // In SAR
  hasAuthorizedPrice?: boolean; // Must be true to show price/discount/stock for Amazon listings
  hasVerifiedRating?: boolean; // Must be true to show rating/reviewCount publicly
  category: string;
  categorySlug: string;
  stock: number;
  images: string[];
  imageAlts?: string[];
  video?: MediaAttachment;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isPublished: boolean;
  isNewArrival?: boolean;
  specs: Record<string, string>;
  tags: string[];
  createdAt: string;

  // Retailer & Optional Affiliate Fields
  productUrl?: string; // Clean direct retailer product URL
  affiliateUrl: string; // Optional affiliate tracking URL (starts empty on new items)
  affiliatePlatform: AffiliatePlatform;
  ctaLabel?: string; // Custom primary button label
  secondaryProductUrl?: string;
  secondaryAffiliateUrl?: string;
  secondaryPlatform?: AffiliatePlatform;
  secondaryCtaLabel?: string;
  extraLinks?: LabeledLink[];
  affiliateCoupon?: string;
  affiliateClicks?: number;
  primeEligible?: boolean;
  noonExpress?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  itemCount: number;
  order?: number;
  image?: string;
  isPublished?: boolean;
}

export type AdPlacement = 'top_banner' | 'mid_feed' | 'product_sidebar' | 'bottom_banner';
export type AdType = 'banner' | 'adsense';

export interface AdSlot {
  id: string;
  placement: AdPlacement;
  title: string;
  subtitle?: string;
  type: AdType;
  imageUrl?: string;
  media?: MediaAttachment;
  ctaText?: string;
  targetUrl?: string;
  badgeText?: string;
  scriptCode?: string; // For Google AdSense or safe HTML banner code
  isActive: boolean;
  impressions: number;
  clicks: number;
  dimensions?: string;
}

export interface RetailerLink {
  id: string;
  label: string;
  platform: AffiliatePlatform;
  url: string;
  affiliateUrl?: string;
  isPublished: boolean;
}

export type HomepageSectionType =
  | 'hero'
  | 'categories'
  | 'featured_products'
  | 'all_products'
  | 'buying_guides'
  | 'promo_banner'
  | 'text'
  | 'media_card';

export interface HomepageSection {
  id: string;
  type: HomepageSectionType;
  title: string;
  subtitle?: string;
  bodyText?: string;
  badgeText?: string;
  ctaText?: string;
  ctaUrl?: string;
  ctaView?: ActiveView;
  secondaryCtaText?: string;
  secondaryCtaView?: ActiveView;
  secondaryCtaUrl?: string;
  imageUrl?: string;
  media?: MediaAttachment;
  isPublished: boolean;
  order: number;
}

export interface BuyingGuideComparisonItem {
  name: string;
  bestFor: string;
  highlights: string;
  retailerName?: string;
  productUrl?: string;
  affiliateUrl?: string;
}

export interface GuideProductButton {
  id: string;
  productName: string;
  label?: string;
  productId?: string;
  productUrl?: string;
  affiliateUrl?: string;
  note?: string;
}

export interface BuyingGuide {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  category?: string;
  coverImage?: string;
  media?: MediaAttachment;
  relatedProductId?: string;
  ctaLabel?: string;
  productButtons?: GuideProductButton[];
  extraLinks?: LabeledLink[];
  comparisonItems?: BuyingGuideComparisonItem[];
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SeedRegistry {
  version: string;
  seededGuideIds: string[];
  seededProductIds: string[];
}

export interface FooterBadge {
  id: string;
  title: string;
  subtitle?: string;
  tone?: 'emerald' | 'indigo' | 'amber' | 'slate';
  isVisible: boolean;
}

export interface ContactDetailItem {
  id: string;
  label: string;
  type: 'email' | 'phone' | 'address' | 'link';
  value: string;
  isVisible: boolean;
}

export interface PromoTextItem {
  id: string;
  location: 'announcement' | 'footer';
  text: string;
  isVisible: boolean;
}

export type NavLinkTargetType = 'route' | 'external' | 'mailto';

export interface NavMenuItem {
  id: string;
  label: string;
  targetType: NavLinkTargetType;
  url: string;
  isVisible: boolean;
  isRequired?: boolean;
  openInNewTab?: boolean;
  order: number;
}

export interface HeaderCtaConfig {
  isVisible: boolean;
  label: string;
  targetType: NavLinkTargetType;
  url: string;
  openInNewTab?: boolean;
}

export interface FooterLinkItem {
  id: string;
  label: string;
  targetType: NavLinkTargetType;
  url: string;
  isVisible: boolean;
  openInNewTab?: boolean;
  order: number;
}

export interface FooterLinkGroup {
  id: string;
  title: string;
  isVisible: boolean;
  order: number;
  links: FooterLinkItem[];
}

export interface SocialLinkItem {
  id: string;
  label: string;
  url: string;
  isVisible: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  isPublished: boolean;
}

export type BuiltInPageKey =
  | 'about'
  | 'contact'
  | 'faq'
  | 'affiliate-disclosure'
  | 'privacy'
  | 'terms';

export interface BuiltInPageContent {
  key: BuiltInPageKey;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  body: string;
  isPublished: boolean;
  updatedAt?: string;
}

export interface CustomPage {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  content: string;
  media?: MediaAttachment;
  ctaText?: string;
  ctaUrl?: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  brandBadgeText?: string;
  siteDescription?: string;
  logoUrl?: string;
  logoAlt?: string;
  faviconUrl?: string;
  primaryCurrency: Currency;
  usdToSarRate: number;
  supportPhone: string;
  supportEmail: string;
  contactHeading?: string;
  contactIntro?: string;
  contactSupportNote?: string;
  address: string;
  country: string;
  copyrightText?: string;
  amazonAssociateId?: string;
  amazonAssociateEnrolled?: boolean;
  amazonAssociateStatement?: string;
  noonPartnerCode?: string;
  announcementText: string;
  announcementEnabled: boolean;
  facebookUrl?: string;
  twitterUrl?: string;
  whatsappNumber?: string;
  aboutText?: string;
  affiliateDisclosure: string;

  // Header, Footer, Social & Page customization
  headerNavItems?: NavMenuItem[];
  headerCta?: HeaderCtaConfig;
  footerGroups?: FooterLinkGroup[];
  socialLinks?: SocialLinkItem[];
  hiddenFields?: Record<string, boolean>;
  builtInPages?: Partial<Record<BuiltInPageKey, BuiltInPageContent>>;
  faqItems?: FaqItem[];

  // Manageable footer badges, contact details & promo texts
  footerBadges?: FooterBadge[];
  contactDetails?: ContactDetailItem[];
  promoTexts?: PromoTextItem[];

  // Admin Security & Privacy
  adminEmail?: string;
  adminPassword?: string;
  hideAdminFromNavbar?: boolean;
}

export interface Review {
  id: string;
  productId: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
  verifiedPurchase: boolean;
}

export type ActiveView =
  | 'home'
  | 'shop'
  | 'product-detail'
  | 'buying-guides'
  | 'guide-detail'
  | 'admin'
  | 'about'
  | 'contact'
  | 'faq'
  | 'privacy'
  | 'terms'
  | 'affiliate-disclosure'
  | 'custom-page';
