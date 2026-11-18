import {
  BuiltInPageContent,
  BuiltInPageKey,
  BuyingGuide,
  FaqItem,
  FooterLinkGroup,
  HeaderCtaConfig,
  MediaAsset,
  NavMenuItem,
  Product,
  SeedRegistry,
  StoreSettings
} from '../types';

export const SEED_VERSION = '2026.11.v2';
export const DEFAULT_SUPPORT_EMAIL = 'fastwork93620@gmail.com';

export const DEFAULT_AMAZON_ASSOCIATE_STATEMENT =
  'As an Amazon Associate I earn from qualifying purchases.';

export const DEFAULT_ABOUT_BODY = `Last updated: 17 November 2026

## Independent Shopping Guide for Saudi Arabia
Quicklyksa Shop is an independent shopping guide for people in Saudi Arabia. We publish buying guides, compare features, and link to product listings such as Amazon.sa so readers can decide what fits their needs. You can browse our full editorial library on the [Buying Guides](/buying-guides) page.

## How We Research Products
When we have not personally tested a product, our guides explain what specifications to compare and what details to verify directly on the retailer listing—such as model numbers, Saudi plug and voltage ratings, compatibility notes, sizing charts, and seller return rules.

## Affiliate Links & Independence
We are building an affiliate-supported directory. If a link is marked as an affiliate link, Quicklyksa Shop may earn a commission on a qualifying purchase at no extra cost to you. Unless explicitly updated and disclosed, Quicklyksa Shop is not officially partnered with, sponsored by, or enrolled with Amazon, Noon, Jarir Bookstore, or any other retailer.

## How Purchases Work
Readers purchase directly from the linked external retailer. Quicklyksa Shop has no shopping cart or checkout, does not collect payment-card details, and does not hold stock or ship products.

## Corrections & Support
If you notice an outdated product link or guide detail, visit our [Buying Guides](/buying-guides) or email us at fastwork93620@gmail.com.`;

export const DEFAULT_SITE_BRANDING = {
  storeName: 'Quicklyksa Shop',
  tagline: 'Curated Tech & Gadget Directory for Shoppers in Saudi Arabia',
  brandBadgeText: 'KSA Shopping Directory',
  siteDescription:
    'Quicklyksa Shop - Independent shopping guide, feature comparisons, and product directory for readers in Saudi Arabia.',
  contactHeading: 'Get in Touch',
  contactIntro:
    'Questions about buying guides, product links, or directory corrections? Email us directly using your mail app.',
  contactSupportNote:
    'Send questions, product update requests, or feedback directly to our support inbox at fastwork93620@gmail.com. Because Quicklyksa Shop is an independent shopping guide with no checkout and does not process payments or ship orders, please contact the external retailer directly for order tracking, shipping, returns, or warranty claims.',
  copyrightText: '© 2026 Quicklyksa Shop.',
  aboutText: DEFAULT_ABOUT_BODY,
  affiliateDisclosure:
    'Quicklyksa Shop is an independent shopping guide and directory. If a link is marked as an affiliate link, Quicklyksa Shop may earn a commission on a qualifying purchase at no extra cost to you. Currently, Quicklyksa Shop does not claim any official partnership or current affiliate program enrollment unless expressly stated here.'
};

export const DEFAULT_HEADER_NAV_ITEMS: NavMenuItem[] = [
  {
    id: 'nav-home',
    label: 'Home',
    targetType: 'route',
    url: '/',
    isVisible: true,
    isRequired: true,
    openInNewTab: false,
    order: 0
  },
  {
    id: 'nav-shop',
    label: 'All Products',
    targetType: 'route',
    url: '/shop',
    isVisible: true,
    isRequired: true,
    openInNewTab: false,
    order: 1
  },
  {
    id: 'nav-guides',
    label: 'Buying Guides',
    targetType: 'route',
    url: '/buying-guides',
    isVisible: true,
    isRequired: true,
    openInNewTab: false,
    order: 2
  },
  {
    id: 'nav-disclosure',
    label: 'Affiliate Disclosure',
    targetType: 'route',
    url: '/affiliate-disclosure',
    isVisible: true,
    isRequired: false,
    openInNewTab: false,
    order: 3
  },
  {
    id: 'nav-about',
    label: 'About Us',
    targetType: 'route',
    url: '/about',
    isVisible: true,
    isRequired: false,
    openInNewTab: false,
    order: 4
  },
  {
    id: 'nav-contact',
    label: 'Contact',
    targetType: 'route',
    url: '/contact',
    isVisible: true,
    isRequired: false,
    openInNewTab: false,
    order: 5
  }
];

export const DEFAULT_HEADER_CTA: HeaderCtaConfig = {
  isVisible: false,
  label: 'Browse Guides',
  targetType: 'route',
  url: '/buying-guides',
  openInNewTab: false
};

export const DEFAULT_FOOTER_GROUPS: FooterLinkGroup[] = [
  {
    id: 'fg-resources',
    title: 'Retailers & Guides',
    isVisible: true,
    order: 0,
    links: [
      {
        id: 'fl-guides',
        label: 'Buying Guides',
        targetType: 'route',
        url: '/buying-guides',
        isVisible: true,
        order: 0
      },
      {
        id: 'fl-disclosure',
        label: 'Affiliate Disclosure',
        targetType: 'route',
        url: '/affiliate-disclosure',
        isVisible: true,
        order: 1
      },
      {
        id: 'fl-faq',
        label: 'Frequently Asked Questions',
        targetType: 'route',
        url: '/faq',
        isVisible: true,
        order: 2
      }
    ]
  },
  {
    id: 'fg-company',
    title: 'Company & Policies',
    isVisible: true,
    order: 1,
    links: [
      {
        id: 'fl-about',
        label: 'About Quicklyksa Shop',
        targetType: 'route',
        url: '/about',
        isVisible: true,
        order: 0
      },
      {
        id: 'fl-contact',
        label: 'Contact',
        targetType: 'route',
        url: '/contact',
        isVisible: true,
        order: 1
      },
      {
        id: 'fl-privacy',
        label: 'Privacy Policy',
        targetType: 'route',
        url: '/privacy',
        isVisible: true,
        order: 2
      },
      {
        id: 'fl-terms',
        label: 'Terms & Conditions',
        targetType: 'route',
        url: '/terms',
        isVisible: true,
        order: 3
      }
    ]
  }
];

export const DEFAULT_FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'Do I pay or purchase products directly on Quicklyksa Shop?',
    answer:
      'No. Quicklyksa Shop is an independent product directory and buying-guide website. We do not process payments, collect payment card numbers, or hold inventory. When you click an outbound link to an external retailer, you complete any purchase directly on that retailer website under their checkout, delivery, and return terms.',
    isPublished: true
  },
  {
    id: 'faq-2',
    question: 'Are product links on this site always affiliate links?',
    answer:
      'Not always. Product listings may contain direct standard retailer links or optional affiliate links added by the site administrator. When an affiliate link is used, Quicklyksa Shop may earn a small commission at no additional cost to you.',
    isPublished: true
  },
  {
    id: 'faq-3',
    question: 'Why do some Amazon.sa listings say "Check price on Amazon.sa"?',
    answer:
      'Prices and stock availability on external marketplaces change frequently. Unless an authorized live price source is configured for a listing, we direct you straight to Amazon.sa so you always see the current price, seller details, and availability at checkout.',
    isPublished: true
  },
  {
    id: 'faq-4',
    question: 'Who handles shipping, warranty, returns, and refunds?',
    answer:
      'All shipping, delivery timelines, warranty coverage, returns, and refunds are handled solely by the external retailer where you place your order. Please verify the retailer and warranty terms on the merchant product page before purchasing.',
    isPublished: true
  }
];

export const DEFAULT_BUILT_IN_PAGES: Record<BuiltInPageKey, BuiltInPageContent> = {
  about: {
    key: 'about',
    eyebrow: 'About Quicklyksa Shop',
    title: 'About Quicklyksa Shop',
    subtitle: 'Effective Date: 17 November 2026 · Independent Shopping Guide for Saudi Arabia',
    body: DEFAULT_ABOUT_BODY,
    isPublished: true,
    updatedAt: '2026-11-17T00:00:00Z'
  },
  contact: {
    key: 'contact',
    eyebrow: 'Contact',
    title: 'Get in Touch',
    subtitle: DEFAULT_SITE_BRANDING.contactIntro,
    body: DEFAULT_SITE_BRANDING.contactSupportNote,
    isPublished: true
  },
  faq: {
    key: 'faq',
    eyebrow: 'Help & Answers',
    title: 'Frequently Asked Questions',
    subtitle: 'Information about using Quicklyksa Shop and external retailer links',
    body: '',
    isPublished: true
  },
  'affiliate-disclosure': {
    key: 'affiliate-disclosure',
    eyebrow: 'Compliance & Transparency',
    title: 'Affiliate Disclosure',
    subtitle: 'How Quicklyksa Shop operates and how external links work',
    body: `Quicklyksa Shop is an independent shopping guide and product directory for readers in Saudi Arabia. We do not sell products directly, operate a checkout, accept payments, or control merchant pricing or inventory.\n\nCurrently, Quicklyksa Shop is not officially partnered with, sponsored by, or enrolled with Amazon, Noon, Jarir Bookstore, or any other retailer unless explicitly updated here. Links added through our Admin Portal may point to standard public retailer product pages or, when clearly labeled as an affiliate link, an approved affiliate link.\n\nVisitor Notice:\n• Always verify the exact model, current price, availability, shipping options, and warranty terms directly on the retailer website before ordering.\n• Using a marked affiliate link never increases the price you pay to a retailer.\n• Any purchases, returns, cancellations, or warranty requests must be handled directly with the retailer where the order was placed.`,
    isPublished: true
  },
  privacy: {
    key: 'privacy',
    eyebrow: 'Legal & Privacy Notice',
    title: 'Privacy Policy',
    subtitle: 'Last Updated: 17 November 2026',
    body: `Last updated: 17 November 2026

## Overview & No Payment Collection
Quicklyksa Shop is an independent shopping guide and product directory. We do not operate an online store, cart, or checkout, and we never ask for or collect payment-card numbers, bank details, or shipping addresses.

## Information You Send by Email
When you email fastwork93620@gmail.com using your mail application, we receive your email address, subject line, message content, and any attachments or contact details you choose to share. We use this information solely to read your inquiry, reply to you, or review guide and directory corrections.

## Hosting, Security Logs & Analytics
When you visit the site, our hosting and web-server infrastructure may process standard HTTP request data (such as IP address, requested path, timestamp, browser user-agent, and status code) for security, reliability, and troubleshooting. Quicklyksa Shop does not load third-party behavioral advertising or analytics scripts (such as Google Analytics or ad pixels). Simple numeric interaction counters built into the app track aggregate click or view totals without storing visitor profiles or personal identifiers.

## Browser Storage, Preferences & Admin Cookies
Public visitors do not need an account. The site stores your light/dark display mode preference under "quicklyksa_theme" in your browser's local storage, along with cached directory content keys ("quicklyksa_v2_*") and any optional product comments you type locally in your browser. Currency switching (SAR/USD) is held temporarily in page memory only. An HTTP-only cookie ("qk_admin_token") and browser session storage are used exclusively when an authorized site administrator signs into the Admin Portal, not to track public visitors.

## Embedded Media, Fonts & Third-Party Requests
The site loads web fonts from Google Fonts and may display locally hosted media as well as external images or embedded videos (such as YouTube or Vimeo players) added by the site administrator. When your browser loads external fonts, images, or video embeds, it connects directly to those external providers under their respective privacy policies.

## Outbound Retailer & Affiliate Links
Clicking a merchant button (such as a link to Amazon.sa or another seller) takes you off Quicklyksa Shop. Any account login, cookies, browsing, checkout, or order handling on that external website is governed solely by that retailer's privacy policy. If a link is marked as an affiliate link, the destination URL may carry referral tracking parameters so the destination merchant or program can recognize qualifying referrals.

## Managing Your Preferences & Rights
You can switch theme preference in the site header, clear local storage or cookies in your browser settings at any time, and choose whether to load external media, leave local comments, or follow outbound links. We keep email correspondence and operational server logs only as long as reasonably necessary to respond to requests, maintain security, and fulfill operational or legal obligations. Where applicable, you may email fastwork93620@gmail.com to request access to, correction of, or deletion of personal information you have sent us.

## Contact
Privacy questions or data requests can be sent to fastwork93620@gmail.com.`,
    isPublished: true,
    updatedAt: '2026-11-17T00:00:00Z'
  },
  terms: {
    key: 'terms',
    eyebrow: 'Legal Terms & Conditions',
    title: 'Terms & Conditions',
    subtitle: 'Last Updated: 17 November 2026',
    body: `Last updated: 17 November 2026

## Editorial Role & Directory Purpose
Quicklyksa Shop provides independent editorial buying guides, feature comparisons, and links to external product listings for readers in Saudi Arabia. Content is provided for general informational assistance and does not constitute a direct offer to sell goods.

## Affiliate Compensation Notice
We are building an affiliate-supported directory. Where an outbound link is explicitly marked as an affiliate link, Quicklyksa Shop may earn a commission on qualifying purchases at no additional cost to the buyer. We do not claim official partnership, sponsorship, or current enrollment in any retailer affiliate program unless expressly stated and verified.

## Third-Party Retailers Handle Orders
Quicklyksa Shop has no checkout, collects no payments, holds no inventory, and arranges no shipping. When you follow a link to a third-party retailer or marketplace seller (such as Amazon.sa), that merchant handles checkout, payment, delivery, cancellations, refunds, returns, and any warranty support under its own terms and applicable law.

## Verify Product Details, Pricing & Availability
Product prices and stock availability can change at any time without notice. Before completing any purchase, always confirm the exact model number, specifications, current price, stock status, warranty terms, and delivery options directly on the seller's page. Quicklyksa Shop does not guarantee promotional discounts or delivery timelines without verified merchant substantiation.

## Acceptable Use & Corrections
You may browse, read, and share links to our public pages and buying guides for personal, non-disruptive use. You agree not to interfere with site availability, attempt unauthorized access to administrative areas, or scrape or reproduce directory content systematically without permission. If you spot an inaccurate specification, broken link, or editorial issue, please report it to fastwork93620@gmail.com so we can review and update the page.

## Statutory Consumer Rights Preserved
Nothing in these Terms & Conditions excludes, restricts, or modifies any mandatory consumer rights or remedies that cannot lawfully be waived under applicable law.

## Contact
Questions or correction requests regarding these Terms & Conditions may be emailed to fastwork93620@gmail.com.`,
    isPublished: true,
    updatedAt: '2026-11-17T00:00:00Z'
  }
};

export const BUILTIN_MEDIA_ASSETS: MediaAsset[] = [
  {
    id: 'builtin-headphones-svg',
    title: 'Neutral Wireless Headphones Vector',
    kind: 'image',
    url: '/images/wireless-headphones-neutral.svg',
    alt: 'Neutral wireless over-ear headphones illustration',
    caption: 'Default Sony WH-CH720N product illustration',
    sourceType: 'builtin',
    createdAt: '2026-11-16T00:00:00Z'
  },
  {
    id: 'builtin-hero-jpg',
    title: 'Hero Tech Showcase',
    kind: 'image',
    url: '/images/hero.jpg',
    alt: 'Quicklyksa Shop homepage hero showcase',
    caption: 'Built-in hero backdrop',
    sourceType: 'builtin',
    createdAt: '2026-11-16T00:00:00Z'
  }
];

export const SEED_PRODUCTS: Product[] = [
  {
    id: 'prod-sony-wh-ch720n-black',
    name: 'Sony WH-CH720N Wireless Noise-Cancelling Headphones (Black)',
    slug: 'sony-wh-ch720n-wireless-noise-cancelling-headphones-black',
    description:
      'Wireless over-ear headphones featuring active noise cancelling, an integrated microphone for calls, and Bluetooth wireless connectivity. Check the Amazon.sa product page for current pricing, seller details, and availability.',
    shortDescription:
      'Wireless over-ear headphones with noise cancelling and a microphone.',
    price: 0,
    discountPrice: undefined,
    hasAuthorizedPrice: false,
    hasVerifiedRating: false,
    category: 'Audio & Acoustics',
    categorySlug: 'audio-acoustics',
    stock: 0,
    images: ['/images/wireless-headphones-neutral.svg'],
    rating: 0,
    reviewCount: 0,
    isFeatured: true,
    isPublished: true,
    isNewArrival: false,
    specs: {
      Type: 'Wireless Over-Ear Headphones',
      'Noise Cancelling': 'Active Noise Cancelling (ANC)',
      Microphone: 'Built-in call microphone',
      Color: 'Black',
      Retailer: 'Amazon.sa'
    },
    tags: ['Sony', 'WH-CH720N', 'Wireless', 'Noise Cancelling', 'Headphones'],
    createdAt: '2026-11-16T10:00:00Z',
    productUrl: 'https://www.amazon.sa/dp/B0BS1QCFHX',
    affiliateUrl: '',
    affiliatePlatform: 'Amazon',
    affiliateCoupon: '',
    affiliateClicks: 0,
    primeEligible: false,
    noonExpress: false
  }
];

export const SEED_BUYING_GUIDES: BuyingGuide[] = [
  {
    id: 'guide-01-wireless-headphones',
    title: 'Wireless Over-Ear Headphones: What to Check Before Buying',
    slug: 'wireless-over-ear-headphones',
    category: 'Audio & Acoustics',
    relatedProductId: 'prod-sony-wh-ch720n-black',
    ctaLabel: 'View Sony WH-CH720N in Directory',
    productButtons: [
      {
        id: 'gpb-sony-wh-ch720n',
        productName: 'Sony WH-CH720N Wireless Noise-Cancelling Headphones (Black)',
        label: 'Check price on Amazon.sa',
        productId: 'prod-sony-wh-ch720n-black',
        productUrl: 'https://www.amazon.sa/dp/B0BS1QCFHX',
        affiliateUrl: '',
        note: 'Verify current price, seller, and specs on Amazon.sa'
      }
    ],
    extraLinks: [
      {
        id: 'gl-sony-wh-ch720n-specs',
        label: 'Sony WH-CH720N Official Specifications',
        url: 'https://www.sony-mea.com/en/electronics/support/wireless-headphones-bluetooth-headphones/wh-ch720n/specifications',
        openInNewTab: true
      },
      {
        id: 'gl-soundcore-space-one-specs',
        label: 'soundcore Space One (A3035) Official Specs',
        url: 'https://www.soundcore.com/products/space-one-a3035011?variant=44247740022974',
        openInNewTab: true
      }
    ],
    summary:
      'Compare active noise cancellation against passive seal, learn how glasses affect earcup comfort, and compare published specs for the Sony WH-CH720N and soundcore Space One (A3035).',
    content: `Choosing wireless over-ear headphones starts with understanding what kind of noise you want to reduce. Active noise cancellation (ANC) uses built-in microphones and processing to counter steady low-frequency sounds such as airplane cabin hum, air conditioners, and commuter traffic. Passive isolation, by contrast, relies purely on cushioned earcups blocking sharper sudden voices.

Fit matters just as much as electronics. Soft earpads need even clamping pressure to form a complete seal around your ears. If you wear glasses, thick temple arms can break that seal, allowing outside noise in and thin bass out. Look for supple memory-foam pads and check whether call microphone clarity is listed separately from ANC, because strong playback cancellation does not guarantee clear voice pickup outdoors in wind.

Manufacturer Specs Comparison (Sony WH-CH720N vs soundcore Space One A3035): Based strictly on published manufacturer specifications (measured under each brand's own test conditions; Quicklyksa Shop has not hands-on tested either headphone and does not rank their ANC effectiveness), the Sony WH-CH720N weighs approx. 192 g, rates battery runtime up to 35 hours with ANC on or 50 hours with ANC off, and supports SBC and AAC codecs. By comparison, the soundcore Space One (A3035) weighs approx. 265 g, rates battery runtime up to 40 hours with ANC on or 55 hours with ANC off, and supports SBC, AAC, and LDAC codecs. The Sony WH-CH720N is notably lighter on the head, whereas the soundcore Space One (A3035) may suit buyers wanting longer rated battery runtime or LDAC audio support on compatible devices.

What to check on a Saudi retailer listing: confirm Bluetooth version, USB-C charging cable inclusion, color code, and whether multipoint pairing is explicitly stated in the model specs before assuming two-device switching works seamlessly. Check current seller details and warranty notes directly on the merchant page.

Recommendation by use case:
• Lighter weight for daily commutes or flights: look at lightweight over-ear ANC models such as the Sony WH-CH720N (Black).
• Longer rated runtime or LDAC on compatible devices: compare specs on models such as the soundcore Space One (A3035).
• Shared office: prioritize comfortable earpads that seal well around eyewear plus reliable mic pickup.`,
    comparisonItems: [
      {
        name: 'Sony WH-CH720N (Black)',
        bestFor: 'Lighter daily weight & everyday ANC',
        highlights:
          'Manufacturer specs: approx. 192 g; up to 35h ANC on / 50h ANC off; codecs SBC / AAC (not hands-on tested)',
        retailerName: 'Check price on Amazon.sa',
        productUrl: 'https://www.amazon.sa/dp/B0BS1QCFHX'
      },
      {
        name: 'soundcore Space One (A3035)',
        bestFor: 'Longer rated runtime & LDAC on compatible devices',
        highlights:
          'Manufacturer specs: approx. 265 g; up to 40h ANC on / 55h ANC off; codecs SBC / AAC / LDAC (not hands-on tested)',
        retailerName: 'View official specifications',
        productUrl: 'https://www.soundcore.com/products/space-one-a3035011?variant=44247740022974',
        affiliateUrl: ''
      },
      {
        name: 'Active Noise Cancelling (ANC)',
        bestFor: 'Steady engine & AC hum',
        highlights: 'Counteracts low-frequency drone on flights and buses'
      },
      {
        name: 'Passive Cushion Isolation',
        bestFor: 'Quiet rooms & sudden speech',
        highlights: 'Depends on earpad seal; affected by glasses frames'
      }
    ],
    isPublished: true,
    createdAt: '2026-11-16T10:10:00Z',
    updatedAt: '2026-11-17T00:00:00Z'
  },
  {
    id: 'guide-02-gaming-controller',
    title: 'Buying a Gaming Controller for PS5, PC or Mobile',
    slug: 'buying-gaming-controller-ps5-pc-mobile',
    category: 'Gaming & Setup',
    summary:
      'Sort out native console compatibility, wired USB versus Bluetooth play, PC game input support, and mobile clip fit before placing an order.',
    content: `Not every gamepad works across every screen in your home, so verify platform rules before buying. On PlayStation 5, native PS5 games generally require an officially supported PS5 controller, while older PS4 titles may still accept PS4 pads. Checking which generation of games you actually play avoids frustrating compatibility surprises right out of the box.

Deciding between wired USB and Bluetooth wireless depends on where you sit. A wired USB-C connection at a desk avoids battery charging and pairing drops. Bluetooth wireless is far tidier from a living-room sofa, though platform features vary: advanced adaptive triggers and haptic feedback work fully on PS5 titles, whereas PC and mobile games may revert to basic vibration or standard button prompts.

On PC, confirm whether your favorite launcher games expect XInput or Steam Input and pick between symmetrical or offset thumbsticks for comfort. For mobile gaming, check phone clip width with your protective case still installed, choose between direct USB-C passthrough or Bluetooth, and confirm inside each mobile game that external controller support is enabled.

What to check on a Saudi retailer listing: verify the exact console compatibility badge, whether a USB cable is included in the box, and seller return rules.

Recommendation by use case:
• PS5 console play: pick a native PS5-compatible wireless pad.
• PC desk setups: wired USB or multi-mode wireless with XInput support.
• Mobile play: case-friendly telescopic USB-C or compact clip controller.`,
    comparisonItems: [
      {
        name: 'Native PS5 Wireless Controller',
        bestFor: 'PS5 games & haptics',
        highlights: 'Full PS5 game compatibility plus adaptive trigger features'
      },
      {
        name: 'Wired USB-C / PC Gamepad',
        bestFor: 'Desk PC play',
        highlights: 'No battery charging needed; straightforward XInput mapping'
      },
      {
        name: 'Telescopic / Clip Mobile Pad',
        bestFor: 'Phone gaming',
        highlights: 'Check case clearance and game-level controller support'
      }
    ],
    isPublished: true,
    createdAt: '2026-11-16T10:05:00Z',
    updatedAt: '2026-11-16T10:05:00Z'
  },
  {
    id: 'guide-03-enameled-cast-iron-pot',
    title: 'Enameled Cast-Iron Pot Buying Guide',
    slug: 'enameled-cast-iron-pot-buying-guide',
    category: 'Home & Kitchen',
    summary:
      'Compare shallow braisers and deep Dutch ovens, check induction and lid-knob temperature ratings, and protect glass cooktops and enamel glaze.',
    content: `An enameled cast-iron pot moves seamlessly from stovetop searing to slow oven baking, making it practical for stews, rice dishes, and roasted meats. Because cast iron is dense, consider filled weight before selecting a huge diameter: a large pot filled with broth and meat can be heavy to lift one-handed, so wide loop handles sized for thick oven mitts are essential.

Check lid fit closely—a snug, heavy lid traps steam effectively during long simmers. Also look at two critical hardware specs on the Saudi retailer listing: confirm the exact model is induction-compatible if you cook on induction, and inspect the lid knob material. Phenolic knobs often have lower maximum oven temperature limits than stainless-steel knobs.

Shape determines everyday utility. A wide, shallow pot gives ingredients room to brown without steaming in crowded layers, whereas a taller, deeper Dutch oven handles soups, stocks, and larger family stews cleanly. To keep the porcelain glaze smooth over time, stir with silicone, wooden, or heat-resistant nylon utensils instead of metal spoons, and always lift the heavy base straight up rather than sliding it across glass cooktops.

What to check on a Saudi retailer listing: exact capacity in liters, diameter in centimeters, lid-knob oven temperature rating, and induction base compatibility.

Recommendation by use case:
• Everyday browning and braised meats: wide shallow braiser.
• Family stews, soups, and rice dishes: deep round Dutch oven.`,
    comparisonItems: [
      {
        name: 'Deep Round Dutch Oven',
        bestFor: 'Stews, soups & family rice',
        highlights: 'High walls prevent splatters and hold generous liquid volume'
      },
      {
        name: 'Wide Shallow Braiser',
        bestFor: 'Browning & shallow sauces',
        highlights: 'Broad floor sears meat without overcrowding; heavy lid traps steam'
      },
      {
        name: 'Stainless Knob vs Phenolic',
        bestFor: 'High-heat oven roasting',
        highlights: 'Check exact knob heat limit in the product specifications'
      }
    ],
    isPublished: true,
    createdAt: '2026-11-16T10:00:00Z',
    updatedAt: '2026-11-16T10:00:00Z'
  },
  {
    id: 'guide-04-first-dumbbells',
    title: 'Buying Your First Set of Dumbbells',
    slug: 'buying-your-first-set-of-dumbbells',
    category: 'Fitness & Home',
    summary:
      'Compare fixed hex, adjustable, and coated dumbbells, verify per-piece versus pair weight labels, and check grip and storage details.',
    content: `Selecting your first dumbbells at home comes down to available storage space, budget, and how quickly you expect to change weights. Fixed hexagonal rubber-coated dumbbells are always ready to grab and sit stably on flat floors without rolling, though collecting multiple weight pairs occupies considerable floor or rack space.

Adjustable dumbbells combine multiple weight plates onto two handles, saving room in apartments while offering room for gradual weight progression as exercises get easier. The trade-off is extra time spent swapping collars or turning selector dials between sets. Light vinyl- or neoprene-coated dumbbells offer a smooth grip and gentle surface contact for straightforward routines at lighter starting loads.

Pay close attention to wording on Saudi marketplace listings: verify whether the listed kilogram figure refers to a single dumbbell or the combined weight of a pair. Confirm handle diameter comfort, light knurling or textured grip security, sturdy flat bases, and use a rubber mat to protect tile or wood flooring from scuffs.

What to check on a Saudi retailer listing: read "single piece vs pair" carefully in the title and box contents, check total package weight, and inspect collar locking type on adjustable sets.

Recommendation by use case:
• Quick grab-and-go sessions with minimal setup: one fixed hex pair in your starting weight.
• Compact apartments wanting weight progression: one adjustable dumbbell pair.`,
    comparisonItems: [
      {
        name: 'Fixed Hex Rubber Dumbbells',
        bestFor: 'Quick circuits & durability',
        highlights: 'Anti-roll flat sides, zero adjustment delay, takes more floor space'
      },
      {
        name: 'Adjustable Plate / Dial Pair',
        bestFor: 'Small rooms & progression',
        highlights: 'Covers multiple weight steps in one footprint; takes time to switch'
      },
      {
        name: 'Coated Neoprene / Vinyl Pair',
        bestFor: 'Lighter everyday routines',
        highlights: 'Easy-clean coating and softer contact near home floors'
      }
    ],
    isPublished: true,
    createdAt: '2026-11-16T09:55:00Z',
    updatedAt: '2026-11-16T09:55:00Z'
  },
  {
    id: 'guide-05-steam-iron',
    title: 'Steam Iron Buying Guide for Everyday Clothes',
    slug: 'steam-iron-buying-guide',
    category: 'Home & Living',
    summary:
      'Understand continuous steam vs burst settings, anti-drip and descaling features, fabric care safety, and Saudi voltage/plug checks.',
    content: `A reliable steam iron turns weekly laundry from a chore into a smooth routine, especially when pressing cotton shirts, thobes, and abayas. Look first at continuous steam output (measured in grams per minute) rather than only the headline steam-burst figure: steady continuous steam relaxes fibers across whole garments, while burst shots target stubborn collar and cuff creases.

Practical ergonomics matter during longer sessions. Check power cord length so you are not tethered tightly next to a wall socket, inspect water tank visibility and fill-spout size, and look for anti-drip protection that prevents water spotting on cooler fabric settings. In areas with mineral-rich water, a built-in anti-scale cartridge or self-clean valve keeps steam vents from clogging prematurely.

Always match soleplate temperature to individual garment care labels and drop to lower heat for synthetics, silk, or decorative trims before pressing.

What to check on a Saudi retailer listing: confirm 220–240V (50/60Hz) rated voltage and verify whether the box includes a standard three-pin Type G Saudi/UK plug rather than needing an external travel adapter.

Recommendation by use case:
• Occasional touch-ups for one person: compact iron that drains easily and stores neatly in a cupboard.
• Frequent household ironing: balanced mid-weight iron with generous tank capacity, long swivel cord, and steady continuous steam.`,
    comparisonItems: [
      {
        name: 'Compact Everyday Steam Iron',
        bestFor: 'Occasional solo touch-ups',
        highlights: 'Light weight, fast heat-up, simple emptying and closet storage'
      },
      {
        name: 'High-Output Household Iron',
        bestFor: 'Weekly family laundry',
        highlights: 'Strong continuous g/min steam, larger tank, comfortable handle'
      },
      {
        name: 'Descaling & Anti-Drip',
        bestFor: 'Longer upkeep & delicates',
        highlights: 'Reduces mineral buildup and water spots on low-heat fabrics'
      }
    ],
    isPublished: true,
    createdAt: '2026-11-16T09:50:00Z',
    updatedAt: '2026-11-16T09:50:00Z'
  },
  {
    id: 'guide-06-blender-comparison',
    title: 'Personal Blender or Full-Size Blender?',
    slug: 'personal-blender-or-full-size-blender',
    category: 'Home & Kitchen',
    summary:
      'Weigh single-serve smoothie cups against full-size jugs, inspect seals and ice capability specs, and follow essential hot-liquid safety rules.',
    content: `Choosing between a personal bullet-style blender and a full-size countertop pitcher starts with portion habits. Personal blenders blend directly inside compact cups that convert into grab-and-go drink bottles, keeping counter clutter low and post-smoothie cleanup quick. Full-size blenders use wide multi-serving jugs tailored to family batches, soups, sauces, and nut butters.

Before choosing either style, inspect maintenance details: check how easily you can reach around the blade collar to wash residue, verify whether silicone gasket rings pop out cleanly for drying, and check if spare cups or replacement seals are available. Never assume high headline motor wattage automatically handles dense ice or rock-hard frozen fruit—verify explicitly in the manufacturer's specifications that the exact model is rated for frozen ingredients.

Respect maximum fill lines and follow listed continuous operating cycles so bearings do not overheat. Most importantly, observe container heat safety: **never blend hot liquids inside a sealed personal blender cup unless the manufacturer explicitly rates that container for vented hot liquids**, as trapped steam builds pressure rapidly inside closed cups.

What to check on a Saudi retailer listing: confirm 220–240V electrical compatibility, three-pin Type G plug, cup or jar material (Tritan plastic vs glass), and frozen-ice rating.

Recommendation by use case:
• Quick solo morning smoothies: personal blender with extra travel lids.
• Multi-person kitchen prep, sauces, and batches: full-size vented pitcher blender.`,
    comparisonItems: [
      {
        name: 'Personal Single-Cup Blender',
        bestFor: 'Solo smoothies & small counters',
        highlights: 'Direct cup blending, fast rinse; not for hot liquids in sealed cups'
      },
      {
        name: 'Full-Size Jug Blender',
        bestFor: 'Family portions, sauces & batch prep',
        highlights: 'Larger capacity and vented lid caps; verify frozen-ice specs'
      }
    ],
    isPublished: true,
    createdAt: '2026-11-16T09:45:00Z',
    updatedAt: '2026-11-16T09:45:00Z'
  },
  {
    id: 'guide-07-air-purifier',
    title: 'Buying an Air Purifier for a Bedroom or Living Room',
    slug: 'buying-an-air-purifier',
    category: 'Home & Living',
    summary:
      'Match CADR ratings to room size, compare real operating noise levels, check ongoing filter costs in Saudi Arabia, and understand filter stages.',
    content: `An air purifier helps circulate indoor air through multi-stage filters to capture suspended particles and household odors. To choose the right size, check the Clean Air Delivery Rate (CADR) and recommended room coverage in square meters rather than judging by exterior cabinet size. CADR expresses in plain terms how much filtered air the unit moves per hour—larger living rooms demand higher airflow than compact bedrooms.

Do not evaluate noise based strictly on the ultra-quiet "sleep mode" decibel number. At minimal sleep speeds, airflow drops sharply; check decibel ratings at medium or auto operating speeds you will actually use during daytime hours. Also inspect filter design clearly: particulate filters (often HEPA-type media) trap airborne dust, sand, and pollen grains, whereas activated carbon layers adsorb household cooking smells and everyday volatile odors. Avoid listings making broad medical or health guarantees.

Running costs add up over time. Before buying any machine, search Saudi retailers to make sure genuine replacement filters for that exact model are in steady local stock and check their typical replacement price and interval.

What to check on a Saudi retailer listing: verify room area coverage in square meters, CADR figure, 220–240V Saudi plug compatibility, and replacement filter model number.

Recommendation by use case:
• Bedrooms: quiet medium-speed operation, dimmable display lights, matched bedroom CADR.
• Living rooms: higher CADR capacity plus substantial activated carbon filter media.`,
    comparisonItems: [
      {
        name: 'Compact Bedroom Purifier',
        bestFor: 'Bedrooms & home offices',
        highlights: 'Check noise on medium fan speed and option to turn off LED indicators'
      },
      {
        name: 'High-CADR Living Room Unit',
        bestFor: 'Open lounges & larger rooms',
        highlights: 'Higher hourly air exchange; pair particulate + carbon filter stages'
      }
    ],
    isPublished: true,
    createdAt: '2026-11-16T09:40:00Z',
    updatedAt: '2026-11-16T09:40:00Z'
  },
  {
    id: 'guide-08-air-fryer',
    title: 'Air Fryer Buying Guide for Saudi Kitchens',
    slug: 'air-fryer-buying-guide-saudi-kitchens',
    category: 'Home & Kitchen',
    summary:
      'Focus on usable flat basket area instead of liter labels, compare single vs dual baskets, and verify Saudi voltage and dishwasher-safe specs.',
    content: `When shopping for an air fryer, usable basket floor area matters more than big liter numbers printed on the box. Hot circulating air crisps food evenly only when items lie in a relatively flat layer without heavy stacking; a tall, narrow deep basket holds high volume on paper yet forces you to pile fries or chicken in thick layers.

Choose between single-basket drawers and dual-basket machines based on how you cook. Single-basket drawers fit larger whole portions cleanly and occupy less width beside your kettle or coffee corner. Dual-basket air fryers allow you to prepare two different foods at independent temperatures and finish both together, though they demand wider counter space and extra overhead clearance from upper cabinets for rear exhaust heat.

Cleaning convenience keeps the appliance in daily rotation. Removable non-stick crisper trays make degreasing simpler, though always check the manufacturer's manual to confirm whether only the crisper insert or the outer drawer is dishwasher safe.

What to check on a Saudi retailer listing: confirm 220–240V, 50/60Hz, Type G three-pin plug, interior basket floor dimensions in centimeters, and official care instructions.

Recommendation by use case:
• One to two people or tight counters: medium single-basket drawer with square footprint.
• Families cooking mains and sides together: dual-zone air fryer with sync-finish controls.`,
    comparisonItems: [
      {
        name: 'Square Single-Basket Air Fryer',
        bestFor: '1–3 people & larger whole items',
        highlights: 'Efficient flat cooking footprint with narrower counter width'
      },
      {
        name: 'Dual-Zone Two-Basket Model',
        bestFor: 'Families & two simultaneous dishes',
        highlights: 'Separate temps/timers; requires wider counter and rear vent clearance'
      }
    ],
    isPublished: true,
    createdAt: '2026-11-16T09:35:00Z',
    updatedAt: '2026-11-16T09:35:00Z'
  },
  {
    id: 'guide-09-mens-button-down-shirt',
    title: "How to Buy a Men's Button-Down Shirt Online",
    slug: 'how-to-buy-mens-button-down-shirt-online',
    category: 'Apparel & Everyday',
    summary:
      'Measure an existing well-fitting shirt flat instead of guessing S/M/L, distinguish tuck-in vs untucked hems, and check fabric blends and returns.',
    content: `Sizing letters such as S, M, or L vary widely across brands and regional cuts, making guesswork risky when ordering button-down shirts online. The most dependable method is taking a button-down shirt you already own that fits comfortably, buttoning it flat on a table, and measuring three dimensions: flat chest width (armpit to armpit), shoulder seam-to-seam width, and sleeve length from shoulder seam to cuff.

Match those numbers against the seller's exact garment chart while accounting for cut differences. Slim fits taper sharply through the waist and arms; regular fits leave balanced room at the chest and midsection; relaxed fits add shoulder and body drape. Look also at bottom hem shape and back length: shorter, gently curved hems are tailored to be worn untucked casually, while longer tails stay tucked neatly inside trousers when you sit or reach.

Check fabric composition closely for Saudi weather. Pure cotton and cotton-linen weaves breathe naturally, whereas small percentages of elastane add stretch for easier shoulder movement. Read care labels for shrinkage and ironing needs, and inspect seller return windows before checkout.

What to check on a Saudi retailer listing: garment-measurement table in centimeters, fabric blend percentage, cut description (slim/regular/relaxed), and seller return eligibility.

Recommendation by use case:
• Office and smart trousers: regular or tailored longer-tail cotton shirt.
• Casual warm-weather wear: breathable untucked-length cotton or linen-blend cut.`,
    comparisonItems: [
      {
        name: 'Slim vs Regular vs Relaxed',
        bestFor: 'Torso & shoulder comfort',
        highlights: 'Match pit-to-pit & shoulder cm from your own flat-measured shirt'
      },
      {
        name: 'Untucked vs Tuck-In Hem',
        bestFor: 'Styling & torso length',
        highlights: 'Casual untucked cuts sit higher; dressier cuts use longer tails'
      },
      {
        name: 'Cotton-Linen / Stretch Blend',
        bestFor: 'Warm climate mobility',
        highlights: 'Breathable weaves with light stretch; check care & return terms'
      }
    ],
    isPublished: true,
    createdAt: '2026-11-16T09:30:00Z',
    updatedAt: '2026-11-16T09:30:00Z'
  },
  {
    id: 'guide-10-walking-running-shoes',
    title: 'Choosing Walking or Running Shoes Online',
    slug: 'choosing-walking-or-running-shoes-online',
    category: 'Footwear & Everyday',
    summary:
      'Check cm size charts with your actual socks, verify toe space, heel lock, width, surface outsole, and seller exchange rules before ordering.',
    content: `Buying walking or running shoes online works best when you rely on objective measurements rather than assuming your usual number in another brand automatically translates. Stand flat on a sheet of paper late in the day wearing the exact thickness of socks you plan to wear, trace both feet, and measure heel-to-longest-toe length in centimeters. Use the larger foot's measurement against the brand's official EU/UK/US/cm conversion chart.

Leave roughly a thumb's width of space ahead of your longest toe so toes do not press against the front cap during longer walks or runs, while looking for a contoured heel collar that holds your heel securely without slipping up and down. Check forefoot width options (standard vs wide) if your feet feel squeezed along the sides, and avoid relying on footwear listings that promise medical relief or injury prevention.

Consider the primary surface you move on: smooth breathable uppers shine during indoor treadmill workouts, whereas outdoor paved walking benefits from thicker, full-coverage rubber outsoles that resist rough asphalt wear.

What to check on a Saudi retailer listing: exact brand centimeter chart, width indicator, seller return/size-exchange policy for unworn indoor try-ons, and authentic brand listing notes.

Recommendation by use case:
• Daily commuting and errands: versatile cushioned walking shoe with breathable upper.
• Treadmill runs: lighter ventilated running trainer.
• Outdoor paved walks: durable rubber outsole coverage with roomy toe box.`,
    comparisonItems: [
      {
        name: 'Daily Commute Walking Shoe',
        bestFor: 'Errands & all-day wear',
        highlights: 'Thumb-width toe room, breathable upper, easy indoor try-on return check'
      },
      {
        name: 'Treadmill Running Trainer',
        bestFor: 'Indoor gym belts',
        highlights: 'Ventilated mesh upper and flexible forefoot feel'
      },
      {
        name: 'Outdoor Paved Walking',
        bestFor: 'Sidewalks & park paths',
        highlights: 'Fuller rubber outsole tread and secure heel collar lockdown'
      }
    ],
    isPublished: true,
    createdAt: '2026-11-16T09:25:00Z',
    updatedAt: '2026-11-16T09:25:00Z'
  }
];

export interface SeedableStoreData {
  settings: StoreSettings;
  categories: any[];
  products: Product[];
  homepageSections: any[];
  ads: any[];
  retailerLinks: any[];
  buyingGuides: BuyingGuide[];
  reviews: any[];
  seedRegistry?: SeedRegistry;
  lastUpdated?: string;
  [key: string]: any;
}

const PLACEHOLDER_EMAIL_PATTERN =
  /^(|contact@quicklyksa\.com|contact@quicklybd\.com|support@quicklyksa\.com|support@quickly\.com)$/i;

/**
 * Idempotently seeds missing versioned content without ever overwriting or restoring
 * items that an administrator has already edited, unpublished, or deleted.
 */
export function applyVersionedSeed<T extends SeedableStoreData>(
  raw: T
): { data: T; changed: boolean } {
  let changed = false;

  const currentRegistry: SeedRegistry = raw.seedRegistry
    ? {
        version: raw.seedRegistry.version || SEED_VERSION,
        seededGuideIds: Array.isArray(raw.seedRegistry.seededGuideIds)
          ? [...raw.seedRegistry.seededGuideIds]
          : [],
        seededProductIds: Array.isArray(raw.seedRegistry.seededProductIds)
          ? [...raw.seedRegistry.seededProductIds]
          : []
      }
    : {
        version: SEED_VERSION,
        seededGuideIds: [],
        seededProductIds: []
      };

  const existingProducts = Array.isArray(raw.products) ? [...raw.products] : [];
  const existingProductIds = new Set(existingProducts.map(p => p.id));
  const trackedProductIds = new Set(currentRegistry.seededProductIds);

  for (const seedProduct of SEED_PRODUCTS) {
    const alreadyExists = existingProductIds.has(seedProduct.id);
    const alreadySeededPreviously = trackedProductIds.has(seedProduct.id);

    if (!alreadyExists && !alreadySeededPreviously) {
      existingProducts.unshift({ ...seedProduct });
      existingProductIds.add(seedProduct.id);
      trackedProductIds.add(seedProduct.id);
      changed = true;
    } else if (alreadyExists && !alreadySeededPreviously) {
      trackedProductIds.add(seedProduct.id);
      changed = true;
    }
  }

  const existingGuides = Array.isArray(raw.buyingGuides) ? [...raw.buyingGuides] : [];
  const existingGuideIds = new Set(existingGuides.map(g => g.id));
  const trackedGuideIds = new Set(currentRegistry.seededGuideIds);
  const isUpgradingSeedVersion = !raw.seedRegistry || raw.seedRegistry.version !== SEED_VERSION;

  for (const seedGuide of SEED_BUYING_GUIDES) {
    const alreadyExists = existingGuideIds.has(seedGuide.id);
    const alreadySeededPreviously = trackedGuideIds.has(seedGuide.id);

    if (!alreadyExists && !alreadySeededPreviously) {
      existingGuides.push({
        ...seedGuide,
        productButtons: seedGuide.productButtons
          ? seedGuide.productButtons.map(b => ({ ...b }))
          : undefined,
        extraLinks: seedGuide.extraLinks
          ? seedGuide.extraLinks.map(l => ({ ...l }))
          : undefined,
        comparisonItems: seedGuide.comparisonItems
          ? seedGuide.comparisonItems.map(item => ({ ...item }))
          : []
      });
      existingGuideIds.add(seedGuide.id);
      trackedGuideIds.add(seedGuide.id);
      changed = true;
    } else if (alreadyExists && !alreadySeededPreviously) {
      trackedGuideIds.add(seedGuide.id);
      changed = true;
    }

    const targetIdx = existingGuides.findIndex(g => g.id === seedGuide.id);
    if (targetIdx >= 0) {
      const currentGuide = existingGuides[targetIdx];

      // Hydrate newly added productButtons field on seeded guide ONLY when undefined
      if (seedGuide.productButtons && seedGuide.productButtons.length > 0 && currentGuide.productButtons === undefined) {
        existingGuides[targetIdx] = {
          ...existingGuides[targetIdx],
          productButtons: seedGuide.productButtons.map(b => ({ ...b }))
        };
        changed = true;
      }

      // Hydrate newly added extraLinks field on seeded guide ONLY when undefined during upgrade
      if (
        isUpgradingSeedVersion &&
        seedGuide.extraLinks &&
        seedGuide.extraLinks.length > 0 &&
        existingGuides[targetIdx].extraLinks === undefined
      ) {
        existingGuides[targetIdx] = {
          ...existingGuides[targetIdx],
          extraLinks: seedGuide.extraLinks.map(l => ({ ...l }))
        };
        changed = true;
      }

      // One-time v1 -> v2 upgrade for headphone guide specs comparison (never overrides later admin edits/deletions)
      if (isUpgradingSeedVersion && seedGuide.id === 'guide-01-wireless-headphones') {
        const g = existingGuides[targetIdx];
        const rows = Array.isArray(g.comparisonItems) ? [...g.comparisonItems] : [];
        const hasSpaceOneRow = rows.some(r => /space\s*one|a3035/i.test(r.name || ''));
        const seedSonyRow = seedGuide.comparisonItems?.[0];
        const seedSpaceOneRow = seedGuide.comparisonItems?.[1];

        let updatedRows = rows;
        let rowsChanged = false;
        if (!hasSpaceOneRow && seedSpaceOneRow) {
          const sonyIdx = rows.findIndex(r => /wh-ch720n/i.test(r.name || ''));
          if (sonyIdx >= 0) {
            if (
              seedSonyRow &&
              rows[sonyIdx].highlights === 'Lightweight over-ear wireless design, ANC & built-in microphone'
            ) {
              rows[sonyIdx] = { ...rows[sonyIdx], bestFor: seedSonyRow.bestFor, highlights: seedSonyRow.highlights };
            }
            updatedRows = [
              ...rows.slice(0, sonyIdx + 1),
              { ...seedSpaceOneRow },
              ...rows.slice(sonyIdx + 1)
            ];
          } else {
            updatedRows = [{ ...seedSpaceOneRow }, ...rows];
          }
          rowsChanged = true;
        }

        const hasSpaceOneInContent = /space\s*one|a3035/i.test(g.content || '');
        const specsParagraph =
          "Manufacturer Specs Comparison (Sony WH-CH720N vs soundcore Space One A3035): Based strictly on published manufacturer specifications (measured under each brand's own test conditions; Quicklyksa Shop has not hands-on tested either headphone and does not rank their ANC effectiveness), the Sony WH-CH720N weighs approx. 192 g, rates battery runtime up to 35 hours with ANC on or 50 hours with ANC off, and supports SBC and AAC codecs. By comparison, the soundcore Space One (A3035) weighs approx. 265 g, rates battery runtime up to 40 hours with ANC on or 55 hours with ANC off, and supports SBC, AAC, and LDAC codecs. The Sony WH-CH720N is notably lighter on the head, whereas the soundcore Space One (A3035) may suit buyers wanting longer rated battery runtime or LDAC audio support on compatible devices.";

        let nextContent = g.content;
        let contentChanged = false;
        if (!hasSpaceOneInContent) {
          const marker = 'What to check on a Saudi retailer listing:';
          if (g.content.includes(marker)) {
            nextContent = g.content.replace(marker, `${specsParagraph}\n\n${marker}`);
          } else {
            nextContent = `${g.content}\n\n${specsParagraph}`;
          }
          contentChanged = true;
        }

        if (rowsChanged || contentChanged) {
          existingGuides[targetIdx] = {
            ...g,
            content: nextContent,
            comparisonItems: updatedRows
          };
          changed = true;
        }
      }
    }
  }

  // Ensure initial support email is populated only if empty or old placeholder
  const currentSupportEmail = (raw.settings?.supportEmail || '').trim();
  let nextSettings = raw.settings;
  if (PLACEHOLDER_EMAIL_PATTERN.test(currentSupportEmail)) {
    nextSettings = {
      ...raw.settings,
      supportEmail: DEFAULT_SUPPORT_EMAIL
    };
    changed = true;
  }

  const nextRegistry: SeedRegistry = {
    version: SEED_VERSION,
    seededGuideIds: Array.from(trackedGuideIds),
    seededProductIds: Array.from(trackedProductIds)
  };

  if (
    !raw.seedRegistry ||
    raw.seedRegistry.version !== SEED_VERSION ||
    nextRegistry.seededGuideIds.length !== (raw.seedRegistry?.seededGuideIds?.length || 0) ||
    nextRegistry.seededProductIds.length !== (raw.seedRegistry?.seededProductIds?.length || 0)
  ) {
    changed = true;
  }

  return {
    changed,
    data: {
      ...raw,
      settings: nextSettings,
      products: existingProducts,
      buyingGuides: existingGuides,
      customPages: Array.isArray(raw.customPages) ? raw.customPages : [],
      mediaLibrary: Array.isArray(raw.mediaLibrary) ? raw.mediaLibrary : [],
      seedRegistry: nextRegistry
    }
  };
}
