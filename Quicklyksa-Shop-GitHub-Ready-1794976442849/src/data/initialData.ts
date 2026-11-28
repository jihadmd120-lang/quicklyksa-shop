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

export const INITIAL_SETTINGS: StoreSettings = {
  "storeName": "Quicklyksa Shop",
  "tagline": "Curated Tech & Gadget Directory for Shoppers in Saudi Arabia",
  "primaryCurrency": "SAR",
  "usdToSarRate": 3.75,
  "supportPhone": "",
  "supportEmail": "fastwork93620@gmail.com",
  "address": "",
  "country": "Saudi Arabia",
  "amazonAssociateId": "",
  "noonPartnerCode": "",
  "announcementText": "",
  "announcementEnabled": false,
  "facebookUrl": "",
  "twitterUrl": "",
  "whatsappNumber": "",
  "aboutText": "Last updated: 17 November 2026\n\n## Independent Shopping Guide for Saudi Arabia\nQuicklyksa Shop is an independent shopping guide for people in Saudi Arabia. We publish buying guides, compare features, and link to product listings such as Amazon.sa so readers can decide what fits their needs. You can browse our full editorial library on the [Buying Guides](/buying-guides) page.\n\n## How We Research Products\nWhen we have not personally tested a product, our guides explain what specifications to compare and what details to verify directly on the retailer listing—such as model numbers, Saudi plug and voltage ratings, compatibility notes, sizing charts, and seller return rules.\n\n## Affiliate Links & Independence\nWe are building an affiliate-supported directory. If a link is marked as an affiliate link, Quicklyksa Shop may earn a commission on a qualifying purchase at no extra cost to you. Unless explicitly updated and disclosed, Quicklyksa Shop is not officially partnered with, sponsored by, or enrolled with Amazon, Noon, Jarir Bookstore, or any other retailer.\n\n## How Purchases Work\nReaders purchase directly from the linked external retailer. Quicklyksa Shop has no shopping cart or checkout, does not collect payment-card details, and does not hold stock or ship products.\n\n## Corrections & Support\nIf you notice an outdated product link or guide detail, visit our [Buying Guides](/buying-guides) or email us at fastwork93620@gmail.com.",
  "affiliateDisclosure": "Quicklyksa Shop is an independent shopping guide and directory. If a link is marked as an affiliate link, Quicklyksa Shop may earn a commission on a qualifying purchase at no extra cost to you. Currently, Quicklyksa Shop does not claim any official partnership or current affiliate program enrollment unless expressly stated here.",
  "footerBadges": [],
  "contactDetails": [],
  "promoTexts": [],
  "hideAdminFromNavbar": true,
  "amazonAssociateEnrolled": false,
  "amazonAssociateStatement": "As an Amazon Associate I earn from qualifying purchases.",
  "builtInPages": {
    "privacy": {
      "updatedAt": "2026-11-17T00:00:00Z",
      "isPublished": true,
      "title": "Privacy Policy",
      "eyebrow": "Legal & Privacy Notice",
      "subtitle": "Last Updated: 17 November 2026",
      "body": "Last updated: 17 November 2026\n\n## Overview & No Payment Collection\nQuicklyksa Shop is an independent shopping guide and product directory. We do not operate an online store, cart, or checkout, and we never ask for or collect payment-card numbers, bank details, or shipping addresses.\n\n## Information You Send by Email\nWhen you email fastwork93620@gmail.com using your mail application, we receive your email address, subject line, message content, and any attachments or contact details you choose to share. We use this information solely to read your inquiry, reply to you, or review guide and directory corrections.\n\n## Hosting, Security Logs & Analytics\nWhen you visit the site, our hosting and web-server infrastructure may process standard HTTP request data (such as IP address, requested path, timestamp, browser user-agent, and status code) for security, reliability, and troubleshooting. Quicklyksa Shop does not load third-party behavioral advertising or analytics scripts (such as Google Analytics or ad pixels). Simple numeric interaction counters built into the app track aggregate click or view totals without storing visitor profiles or personal identifiers.\n\n## Browser Storage, Preferences & Admin Cookies\nPublic visitors do not need an account. The site stores your light/dark display mode preference under \"quicklyksa_theme\" in your browser's local storage, along with cached directory content keys (\"quicklyksa_v2_*\") and any optional product comments you type locally in your browser. Currency switching (SAR/USD) is held temporarily in page memory only. An HTTP-only cookie (\"qk_admin_token\") and browser session storage are used exclusively when an authorized site administrator signs into the Admin Portal, not to track public visitors.\n\n## Embedded Media, Fonts & Third-Party Requests\nThe site loads web fonts from Google Fonts and may display locally hosted media as well as external images or embedded videos (such as YouTube or Vimeo players) added by the site administrator. When your browser loads external fonts, images, or video embeds, it connects directly to those external providers under their respective privacy policies.\n\n## Outbound Retailer & Affiliate Links\nClicking a merchant button (such as a link to Amazon.sa or another seller) takes you off Quicklyksa Shop. Any account login, cookies, browsing, checkout, or order handling on that external website is governed solely by that retailer's privacy policy. If a link is marked as an affiliate link, the destination URL may carry referral tracking parameters so the destination merchant or program can recognize qualifying referrals.\n\n## Managing Your Preferences & Rights\nYou can switch theme preference in the site header, clear local storage or cookies in your browser settings at any time, and choose whether to load external media, leave local comments, or follow outbound links. We keep email correspondence and operational server logs only as long as reasonably necessary to respond to requests, maintain security, and fulfill operational or legal obligations. Where applicable, you may email fastwork93620@gmail.com to request access to, correction of, or deletion of personal information you have sent us.\n\n## Contact\nPrivacy questions or data requests can be sent to fastwork93620@gmail.com.",
      "key": "privacy"
    },
    "about": {
      "isPublished": true,
      "subtitle": "Effective Date: 17 November 2026 · Independent Shopping Guide for Saudi Arabia",
      "body": "Last updated: 17 November 2026\n\n## Independent Shopping Guide for Saudi Arabia\nQuicklyksa Shop is an independent shopping guide for people in Saudi Arabia. We publish buying guides, compare features, and link to product listings such as Amazon.sa so readers can decide what fits their needs. You can browse our full editorial library on the [Buying Guides](/buying-guides) page.\n\n## How We Research Products\nWhen we have not personally tested a product, our guides explain what specifications to compare and what details to verify directly on the retailer listing—such as model numbers, Saudi plug and voltage ratings, compatibility notes, sizing charts, and seller return rules.\n\n## Affiliate Links & Independence\nWe are building an affiliate-supported directory. If a link is marked as an affiliate link, Quicklyksa Shop may earn a commission on a qualifying purchase at no extra cost to you. Unless explicitly updated and disclosed, Quicklyksa Shop is not officially partnered with, sponsored by, or enrolled with Amazon, Noon, Jarir Bookstore, or any other retailer.\n\n## How Purchases Work\nReaders purchase directly from the linked external retailer. Quicklyksa Shop has no shopping cart or checkout, does not collect payment-card details, and does not hold stock or ship products.\n\n## Corrections & Support\nIf you notice an outdated product link or guide detail, visit our [Buying Guides](/buying-guides) or email us at fastwork93620@gmail.com.",
      "title": "About Quicklyksa Shop",
      "updatedAt": "2026-11-17T00:00:00Z",
      "key": "about",
      "eyebrow": "About Quicklyksa Shop"
    },
    "affiliate-disclosure": {
      "body": "Quicklyksa Shop is an independent shopping guide and product directory for readers in Saudi Arabia. We do not sell products directly, operate a checkout, accept payments, or control merchant pricing or inventory.\n\nCurrently, Quicklyksa Shop is not officially partnered with, sponsored by, or enrolled with Amazon, Noon, Jarir Bookstore, or any other retailer unless explicitly updated here. Links added through our Admin Portal may point to standard public retailer product pages or, when clearly labeled as an affiliate link, an approved affiliate link.\n\nVisitor Notice:\n• Always verify the exact model, current price, availability, shipping options, and warranty terms directly on the retailer website before ordering.\n• Using a marked affiliate link never increases the price you pay to a retailer.\n• Any purchases, returns, cancellations, or warranty requests must be handled directly with the retailer where the order was placed.",
      "eyebrow": "Compliance & Transparency",
      "subtitle": "How Quicklyksa Shop operates and how external links work",
      "title": "Affiliate Disclosure",
      "key": "affiliate-disclosure",
      "isPublished": true
    },
    "terms": {
      "updatedAt": "2026-11-17T00:00:00Z",
      "isPublished": true,
      "title": "Terms & Conditions",
      "eyebrow": "Legal Terms & Conditions",
      "key": "terms",
      "body": "Last updated: 17 November 2026\n\n## Editorial Role & Directory Purpose\nQuicklyksa Shop provides independent editorial buying guides, feature comparisons, and links to external product listings for readers in Saudi Arabia. Content is provided for general informational assistance and does not constitute a direct offer to sell goods.\n\n## Affiliate Compensation Notice\nWe are building an affiliate-supported directory. Where an outbound link is explicitly marked as an affiliate link, Quicklyksa Shop may earn a commission on qualifying purchases at no additional cost to the buyer. We do not claim official partnership, sponsorship, or current enrollment in any retailer affiliate program unless expressly stated and verified.\n\n## Third-Party Retailers Handle Orders\nQuicklyksa Shop has no checkout, collects no payments, holds no inventory, and arranges no shipping. When you follow a link to a third-party retailer or marketplace seller (such as Amazon.sa), that merchant handles checkout, payment, delivery, cancellations, refunds, returns, and any warranty support under its own terms and applicable law.\n\n## Verify Product Details, Pricing & Availability\nProduct prices and stock availability can change at any time without notice. Before completing any purchase, always confirm the exact model number, specifications, current price, stock status, warranty terms, and delivery options directly on the seller's page. Quicklyksa Shop does not guarantee promotional discounts or delivery timelines without verified merchant substantiation.\n\n## Acceptable Use & Corrections\nYou may browse, read, and share links to our public pages and buying guides for personal, non-disruptive use. You agree not to interfere with site availability, attempt unauthorized access to administrative areas, or scrape or reproduce directory content systematically without permission. If you spot an inaccurate specification, broken link, or editorial issue, please report it to fastwork93620@gmail.com so we can review and update the page.\n\n## Statutory Consumer Rights Preserved\nNothing in these Terms & Conditions excludes, restricts, or modifies any mandatory consumer rights or remedies that cannot lawfully be waived under applicable law.\n\n## Contact\nQuestions or correction requests regarding these Terms & Conditions may be emailed to fastwork93620@gmail.com.",
      "subtitle": "Last Updated: 17 November 2026"
    }
  }
};

export const INITIAL_CATEGORIES: Category[] = [
  {
    "id": "cat-audio",
    "itemCount": 0,
    "slug": "audio-acoustics",
    "iconName": "Headphones",
    "name": "Audio & Acoustics",
    "order": 0,
    "description": "Studio headphones, wireless earbuds, and Bluetooth speakers",
    "isPublished": true
  },
  {
    "itemCount": 0,
    "iconName": "Watch",
    "name": "Smart Wearables",
    "slug": "smart-wearables",
    "id": "cat-wearables",
    "isPublished": true,
    "order": 1,
    "description": "GPS smartwatches, fitness bands, and health monitors"
  },
  {
    "order": 2,
    "name": "Desk & Peripherals",
    "slug": "desk-peripherals",
    "description": "Mechanical keyboards, ergonomic mice, and desk accessories",
    "iconName": "Keyboard",
    "isPublished": true,
    "id": "cat-peripherals",
    "itemCount": 0
  },
  {
    "id": "cat-power",
    "slug": "power-charging",
    "iconName": "Zap",
    "itemCount": 0,
    "name": "Power & Fast Charging",
    "isPublished": true,
    "description": "GaN chargers, magnetic power banks, and Type-C cables",
    "order": 3
  },
  {
    "description": "Controllers, streaming microphones, and desk lighting",
    "order": 4,
    "isPublished": true,
    "itemCount": 0,
    "iconName": "Compass",
    "name": "Gaming & Setup",
    "id": "cat-gaming",
    "slug": "gaming-setup"
  }
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    "images": [
      "https://m.media-amazon.com/images/I/618u1b2+kFL._AC_AIweblab1392912,T3_FMavif_SF1358,1358_PQ60_.jpg?aicid=detailPage-mediaBlock",
      "https://m.media-amazon.com/images/I/71Fw6vd86WL._AC_AIweblab1392912,T3_FMavif_SF1358,1358_PQ60_.jpg?aicid=detailPage-mediaBlock",
      "https://m.media-amazon.com/images/I/716S6pndKfL._AC_AIweblab1392912,T3_FMavif_SF1358,1358_PQ60_.jpg?aicid=detailPage-mediaBlock",
      "https://m.media-amazon.com/images/I/71JZ+bJpBDL._AC_AIweblab1392912,T3_FMavif_SF1358,1358_PQ60_.jpg?aicid=detailPage-mediaBlock",
      "https://m.media-amazon.com/images/I/71I82LFKtqL._AC_SL1500_.jpg",
      "https://m.media-amazon.com/images/I/612tSS8K1yL.SX522_.jpg"
    ],
    "tags": [],
    "description": "The Submi Gaming Chair in black has a high-back fabric design, a footrest, and a lumbar cushion. It’s an option for a gaming or home-office setup if you want a chair with built-in leg support. Before ordering, check the seat dimensions and make sure there’s enough room behind your desk to recline.\n\n-",
    "hasVerifiedRating": false,
    "isPublished": true,
    "category": "Gaming & Setup",
    "secondaryAffiliateUrl": "",
    "primeEligible": false,
    "secondaryProductUrl": "",
    "createdAt": "2026-11-19T18:49:32.410Z",
    "affiliateUrl": "https://www.amazon.sa/-/en/Submi-Computer-Footrest-Ergonomic-Recliner/dp/B0F67B9RQ7?pd_rd_w=50Fs5&content-id=amzn1.sym.789505be-f816-4c3a-ad2b-6e2a01abf628&pf_rd_p=789505be-f816-4c3a-ad2b-6e2a01abf628&pf_rd_r=XRCKWHC2N1BD4HKDP8F2&pd_rd_wg=1TyCm&pd_rd_r=6744c093-a489-4b1c-a771-e68c0fea9790&pd_rd_i=B0F67B9RQ7&th=1&ascsubtag=srctok-38554e5d8d14270d&btn_type=ss&btn_ref=srctok-38554e5d8d14270d&linkCode=ll2&tag=quicklyksasho-21&linkId=fd3dfe5cef367e96e01583a1f9d286d7&ref_=as_li_ss_tl",
    "productUrl": "https://link.amazon/B06QtCCpI",
    "hasAuthorizedPrice": false,
    "slug": "submi-gaming-chair-black",
    "secondaryPlatform": "Noon",
    "specs": {},
    "noonExpress": false,
    "id": "prod-1795101515683",
    "rating": 0,
    "affiliateClicks": 0,
    "shortDescription": "",
    "reviewCount": 0,
    "price": 0,
    "affiliateCoupon": "",
    "name": "Gaming Chair, Gaming Chairs for Adults, High Back Fabric Computer Chair with Footrest and Lumbar Support, Ergonomic Office Chairs for Home, Recliner, Wide Seat, Gift, 350LBS, Black",
    "affiliatePlatform": "Amazon",
    "extraLinks": [],
    "categorySlug": "gaming-setup",
    "isNewArrival": false,
    "stock": 0,
    "isFeatured": true
  },
  {
    "price": 0,
    "hasAuthorizedPrice": false,
    "affiliateUrl": "https://www.amazon.sa/dp/B0BS1QCFHX?th=1&linkCode=ll2&tag=quicklyksasho-21&linkId=dc5a169659166177ae651d379c9591a7&ref_=as_li_ss_tl",
    "secondaryProductUrl": "",
    "name": "Sony WH-CH720N Wireless Noise-Cancelling Headphones (Black)",
    "category": "Audio & Acoustics",
    "secondaryAffiliateUrl": "",
    "description": "Wireless over-ear headphones featuring active noise cancelling, an integrated microphone for calls, and Bluetooth wireless connectivity. Check the Amazon.sa product page for current pricing, seller details, and availability.",
    "stock": 0,
    "isPublished": true,
    "images": [
      "/images/wireless-headphones-neutral.svg",
      "https://m.media-amazon.com/images/I/61My1sTKUWL._AC_AIweblab1392912,T3_FMavif_SF1358,1358_PQ60_.jpg?aicid=detailPage-mediaBlock",
      "https://m.media-amazon.com/images/I/81ZItrs+cLL._AC_AIweblab1392912,T3_FMavif_SF1358,1358_PQ60_.jpg?aicid=detailPage-mediaBlock",
      "https://m.media-amazon.com/images/I/91hx2gnY0qL._AC_AIweblab1392912,T3_FMavif_SF1358,1358_PQ60_.jpg?aicid=detailPage-mediaBlock"
    ],
    "productUrl": "https://www.amazon.sa/dp/B0BS1QCFHX?th=1&linkCode=ll2&tag=quicklyksasho-21&linkId=dc5a169659166177ae651d379c9591a7&ref_=as_li_ss_tl",
    "affiliateCoupon": "",
    "affiliatePlatform": "Amazon",
    "shortDescription": "Wireless over-ear headphones with noise cancelling and a microphone.",
    "affiliateClicks": 0,
    "primeEligible": false,
    "tags": [
      "Sony",
      "WH-CH720N",
      "Wireless",
      "Noise Cancelling",
      "Headphones"
    ],
    "id": "prod-sony-wh-ch720n-black",
    "createdAt": "2026-11-16T10:00:00Z",
    "hasVerifiedRating": false,
    "categorySlug": "audio-acoustics",
    "isNewArrival": false,
    "isFeatured": true,
    "noonExpress": false,
    "rating": 0,
    "specs": {
      "Color": "Black",
      "Retailer": "Amazon.sa",
      "Microphone": "Built-in call microphone",
      "Noise Cancelling": "Active Noise Cancelling (ANC)",
      "Type": "Wireless Over-Ear Headphones"
    },
    "extraLinks": [],
    "reviewCount": 0,
    "slug": "sony-wh-ch720n-wireless-noise-cancelling-headphones-black"
  }
];

export const INITIAL_HOMEPAGE_SECTIONS: HomepageSection[] = [
  {
    "badgeText": "Saudi Tech & Gadget Directory",
    "secondaryCtaView": "affiliate-disclosure",
    "ctaView": "shop",
    "ctaText": "Browse Catalog",
    "secondaryCtaText": "Disclosure Info",
    "isPublished": true,
    "title": "Curated Consumer Tech & Gadget Directory.",
    "imageUrl": "/images/hero.jpg",
    "id": "sec-hero",
    "type": "hero",
    "order": 0,
    "subtitle": "Browse electronics, desk gear, and accessories for shoppers in Saudi Arabia. Click any product to check current prices, availability, and seller terms directly on the retailer's page."
  },
  {
    "subtitle": "Browse products by category",
    "order": 1,
    "type": "categories",
    "isPublished": true,
    "id": "sec-categories",
    "title": "Curated Categories"
  },
  {
    "type": "featured_products",
    "isPublished": true,
    "id": "sec-featured",
    "title": "Featured Products",
    "subtitle": "Highlighted electronics and accessories",
    "order": 2
  },
  {
    "type": "all_products",
    "id": "sec-all-products",
    "order": 3,
    "subtitle": "Latest items added to the catalog",
    "isPublished": true,
    "title": "All Published Products"
  },
  {
    "title": "Buying Guides & Comparisons",
    "isPublished": true,
    "type": "buying_guides",
    "order": 4,
    "subtitle": "Original hardware comparisons and practical buying advice",
    "id": "sec-guides"
  }
];

export const INITIAL_ADS: AdSlot[] = [
  {
    "scriptCode": "",
    "imageUrl": "",
    "title": "Bottom Banner Slot",
    "badgeText": "Advertisement",
    "subtitle": "",
    "isActive": false,
    "id": "ad-bot-01",
    "dimensions": "728x90 / Responsive Footer",
    "impressions": 0,
    "placement": "bottom_banner",
    "clicks": 0,
    "type": "banner",
    "targetUrl": ""
  },
  {
    "scriptCode": "",
    "title": "Mid-Feed Banner Slot",
    "subtitle": "",
    "impressions": 0,
    "type": "banner",
    "imageUrl": "",
    "badgeText": "Sponsored",
    "clicks": 0,
    "dimensions": "1200x120 Banner",
    "targetUrl": "",
    "id": "ad-mid-01",
    "placement": "mid_feed",
    "isActive": false
  },
  {
    "title": "Top Banner Slot",
    "scriptCode": "",
    "subtitle": "",
    "id": "ad-top-01",
    "clicks": 0,
    "targetUrl": "",
    "type": "banner",
    "imageUrl": "",
    "placement": "top_banner",
    "dimensions": "728x90 Leaderboard / Responsive",
    "badgeText": "Advertisement",
    "isActive": false,
    "impressions": 0
  }
];

export const INITIAL_RETAILER_LINKS: RetailerLink[] = [
  {
    "url": "https://www.amazon.sa/",
    "affiliateUrl": "",
    "platform": "Amazon",
    "isPublished": true,
    "label": "Amazon Saudi Arabia",
    "id": "ret-amazon"
  },
  {
    "affiliateUrl": "",
    "url": "https://www.noon.com/saudi-en/",
    "platform": "Noon",
    "isPublished": true,
    "id": "ret-noon",
    "label": "Noon KSA"
  }
];

export const INITIAL_BUYING_GUIDES: BuyingGuide[] = [
  {
    "ctaLabel": "View Sony WH-CH720N in Directory",
    "createdAt": "2026-11-16T10:10:00Z",
    "slug": "wireless-over-ear-headphones",
    "productButtons": [
      {
        "affiliateUrl": "",
        "productId": "prod-sony-wh-ch720n-black",
        "label": "Check price on Amazon.sa",
        "id": "gpb-sony-wh-ch720n",
        "note": "Verify current price, seller, and specs on Amazon.sa",
        "productUrl": "https://www.amazon.sa/dp/B0BS1QCFHX",
        "productName": "Sony WH-CH720N Wireless Noise-Cancelling Headphones (Black)"
      }
    ],
    "extraLinks": [
      {
        "url": "https://www.sony-mea.com/en/electronics/support/wireless-headphones-bluetooth-headphones/wh-ch720n/specifications",
        "id": "gl-sony-wh-ch720n-specs",
        "label": "Sony WH-CH720N Official Specifications",
        "openInNewTab": true
      },
      {
        "id": "gl-soundcore-space-one-specs",
        "url": "https://www.soundcore.com/products/space-one-a3035011?variant=44247740022974",
        "label": "soundcore Space One (A3035) Official Specs",
        "openInNewTab": true
      }
    ],
    "summary": "Compare active noise cancellation against passive seal, learn how glasses affect earcup comfort, and compare published specs for the Sony WH-CH720N and soundcore Space One (A3035).",
    "content": "Choosing wireless over-ear headphones starts with understanding what kind of noise you want to reduce. Active noise cancellation (ANC) uses built-in microphones and processing to counter steady low-frequency sounds such as airplane cabin hum, air conditioners, and commuter traffic. Passive isolation, by contrast, relies purely on cushioned earcups blocking sharper sudden voices.\n\nFit matters just as much as electronics. Soft earpads need even clamping pressure to form a complete seal around your ears. If you wear glasses, thick temple arms can break that seal, allowing outside noise in and thin bass out. Look for supple memory-foam pads and check whether call microphone clarity is listed separately from ANC, because strong playback cancellation does not guarantee clear voice pickup outdoors in wind.\n\nManufacturer Specs Comparison (Sony WH-CH720N vs soundcore Space One A3035): Based strictly on published manufacturer specifications (measured under each brand's own test conditions; Quicklyksa Shop has not hands-on tested either headphone and does not rank their ANC effectiveness), the Sony WH-CH720N weighs approx. 192 g, rates battery runtime up to 35 hours with ANC on or 50 hours with ANC off, and supports SBC and AAC codecs. By comparison, the soundcore Space One (A3035) weighs approx. 265 g, rates battery runtime up to 40 hours with ANC on or 55 hours with ANC off, and supports SBC, AAC, and LDAC codecs. The Sony WH-CH720N is notably lighter on the head, whereas the soundcore Space One (A3035) may suit buyers wanting longer rated battery runtime or LDAC audio support on compatible devices.\n\nWhat to check on a Saudi retailer listing: confirm Bluetooth version, USB-C charging cable inclusion, color code, and whether multipoint pairing is explicitly stated in the model specs before assuming two-device switching works seamlessly. Check current seller details and warranty notes directly on the merchant page.\n\nRecommendation by use case:\n• Daily commute or flights: choose over-ear ANC models with lightweight headbands, such as the Sony WH-CH720N (Black).\n• Shared office: prioritize comfortable earpads that seal well around eyewear plus reliable mic pickup.\n• Home listening: passive closed-back comfort and easy wired backup support often matter most.",
    "category": "Audio & Acoustics",
    "relatedProductId": "prod-sony-wh-ch720n-black",
    "title": "Wireless Over-Ear Headphones: What to Check Before Buying",
    "comparisonItems": [
      {
        "retailerName": "Check price on Amazon.sa",
        "bestFor": "Lighter daily weight & everyday ANC",
        "name": "Sony WH-CH720N (Black)",
        "highlights": "Manufacturer specs: approx. 192 g; up to 35h ANC on / 50h ANC off; codecs SBC / AAC (not hands-on tested)",
        "productUrl": "https://www.amazon.sa/dp/B0BS1QCFHX"
      },
      {
        "highlights": "Manufacturer specs: approx. 265 g; up to 40h ANC on / 55h ANC off; codecs SBC / AAC / LDAC (not hands-on tested)",
        "affiliateUrl": "",
        "productUrl": "https://www.soundcore.com/products/space-one-a3035011?variant=44247740022974",
        "bestFor": "Longer rated runtime & LDAC on compatible devices",
        "retailerName": "View official specifications",
        "name": "soundcore Space One (A3035)"
      },
      {
        "name": "Active Noise Cancelling (ANC)",
        "bestFor": "Steady engine & AC hum",
        "highlights": "Counteracts low-frequency drone on flights and buses"
      },
      {
        "highlights": "Depends on earpad seal; affected by glasses frames",
        "name": "Passive Cushion Isolation",
        "bestFor": "Quiet rooms & sudden speech"
      }
    ],
    "isPublished": true,
    "updatedAt": "2026-11-17T00:00:00Z",
    "id": "guide-01-wireless-headphones"
  },
  {
    "updatedAt": "2026-11-16T10:05:00Z",
    "summary": "Sort out native console compatibility, wired USB versus Bluetooth play, PC game input support, and mobile clip fit before placing an order.",
    "isPublished": true,
    "id": "guide-02-gaming-controller",
    "comparisonItems": [
      {
        "highlights": "Full PS5 game compatibility plus adaptive trigger features",
        "name": "Native PS5 Wireless Controller",
        "bestFor": "PS5 games & haptics"
      },
      {
        "name": "Wired USB-C / PC Gamepad",
        "bestFor": "Desk PC play",
        "highlights": "No battery charging needed; straightforward XInput mapping"
      },
      {
        "name": "Telescopic / Clip Mobile Pad",
        "bestFor": "Phone gaming",
        "highlights": "Check case clearance and game-level controller support"
      }
    ],
    "title": "Buying a Gaming Controller for PS5, PC or Mobile",
    "createdAt": "2026-11-16T10:05:00Z",
    "category": "Gaming & Setup",
    "content": "Not every gamepad works across every screen in your home, so verify platform rules before buying. On PlayStation 5, native PS5 games generally require an officially supported PS5 controller, while older PS4 titles may still accept PS4 pads. Checking which generation of games you actually play avoids frustrating compatibility surprises right out of the box.\n\nDeciding between wired USB and Bluetooth wireless depends on where you sit. A wired USB-C connection at a desk avoids battery charging and pairing drops. Bluetooth wireless is far tidier from a living-room sofa, though platform features vary: advanced adaptive triggers and haptic feedback work fully on PS5 titles, whereas PC and mobile games may revert to basic vibration or standard button prompts.\n\nOn PC, confirm whether your favorite launcher games expect XInput or Steam Input and pick between symmetrical or offset thumbsticks for comfort. For mobile gaming, check phone clip width with your protective case still installed, choose between direct USB-C passthrough or Bluetooth, and confirm inside each mobile game that external controller support is enabled.\n\nWhat to check on a Saudi retailer listing: verify the exact console compatibility badge, whether a USB cable is included in the box, and seller return rules.\n\nRecommendation by use case:\n• PS5 console play: pick a native PS5-compatible wireless pad.\n• PC desk setups: wired USB or multi-mode wireless with XInput support.\n• Mobile play: case-friendly telescopic USB-C or compact clip controller.",
    "slug": "buying-gaming-controller-ps5-pc-mobile"
  },
  {
    "content": "An enameled cast-iron pot moves seamlessly from stovetop searing to slow oven baking, making it practical for stews, rice dishes, and roasted meats. Because cast iron is dense, consider filled weight before selecting a huge diameter: a large pot filled with broth and meat can be heavy to lift one-handed, so wide loop handles sized for thick oven mitts are essential.\n\nCheck lid fit closely—a snug, heavy lid traps steam effectively during long simmers. Also look at two critical hardware specs on the Saudi retailer listing: confirm the exact model is induction-compatible if you cook on induction, and inspect the lid knob material. Phenolic knobs often have lower maximum oven temperature limits than stainless-steel knobs.\n\nShape determines everyday utility. A wide, shallow pot gives ingredients room to brown without steaming in crowded layers, whereas a taller, deeper Dutch oven handles soups, stocks, and larger family stews cleanly. To keep the porcelain glaze smooth over time, stir with silicone, wooden, or heat-resistant nylon utensils instead of metal spoons, and always lift the heavy base straight up rather than sliding it across glass cooktops.\n\nWhat to check on a Saudi retailer listing: exact capacity in liters, diameter in centimeters, lid-knob oven temperature rating, and induction base compatibility.\n\nRecommendation by use case:\n• Everyday browning and braised meats: wide shallow braiser.\n• Family stews, soups, and rice dishes: deep round Dutch oven.",
    "category": "Home & Kitchen",
    "title": "Enameled Cast-Iron Pot Buying Guide",
    "updatedAt": "2026-11-16T10:00:00Z",
    "summary": "Compare shallow braisers and deep Dutch ovens, check induction and lid-knob temperature ratings, and protect glass cooktops and enamel glaze.",
    "id": "guide-03-enameled-cast-iron-pot",
    "createdAt": "2026-11-16T10:00:00Z",
    "slug": "enameled-cast-iron-pot-buying-guide",
    "comparisonItems": [
      {
        "name": "Deep Round Dutch Oven",
        "bestFor": "Stews, soups & family rice",
        "highlights": "High walls prevent splatters and hold generous liquid volume"
      },
      {
        "bestFor": "Browning & shallow sauces",
        "highlights": "Broad floor sears meat without overcrowding; heavy lid traps steam",
        "name": "Wide Shallow Braiser"
      },
      {
        "bestFor": "High-heat oven roasting",
        "highlights": "Check exact knob heat limit in the product specifications",
        "name": "Stainless Knob vs Phenolic"
      }
    ],
    "isPublished": true
  },
  {
    "title": "Buying Your First Set of Dumbbells",
    "summary": "Compare fixed hex, adjustable, and coated dumbbells, verify per-piece versus pair weight labels, and check grip and storage details.",
    "createdAt": "2026-11-16T09:55:00Z",
    "content": "Selecting your first dumbbells at home comes down to available storage space, budget, and how quickly you expect to change weights. Fixed hexagonal rubber-coated dumbbells are always ready to grab and sit stably on flat floors without rolling, though collecting multiple weight pairs occupies considerable floor or rack space.\n\nAdjustable dumbbells combine multiple weight plates onto two handles, saving room in apartments while offering room for gradual weight progression as exercises get easier. The trade-off is extra time spent swapping collars or turning selector dials between sets. Light vinyl- or neoprene-coated dumbbells offer a smooth grip and gentle surface contact for straightforward routines at lighter starting loads.\n\nPay close attention to wording on Saudi marketplace listings: verify whether the listed kilogram figure refers to a single dumbbell or the combined weight of a pair. Confirm handle diameter comfort, light knurling or textured grip security, sturdy flat bases, and use a rubber mat to protect tile or wood flooring from scuffs.\n\nWhat to check on a Saudi retailer listing: read \"single piece vs pair\" carefully in the title and box contents, check total package weight, and inspect collar locking type on adjustable sets.\n\nRecommendation by use case:\n• Quick grab-and-go sessions with minimal setup: one fixed hex pair in your starting weight.\n• Compact apartments wanting weight progression: one adjustable dumbbell pair.",
    "category": "Fitness & Home",
    "id": "guide-04-first-dumbbells",
    "isPublished": true,
    "comparisonItems": [
      {
        "name": "Fixed Hex Rubber Dumbbells",
        "highlights": "Anti-roll flat sides, zero adjustment delay, takes more floor space",
        "bestFor": "Quick circuits & durability"
      },
      {
        "highlights": "Covers multiple weight steps in one footprint; takes time to switch",
        "name": "Adjustable Plate / Dial Pair",
        "bestFor": "Small rooms & progression"
      },
      {
        "highlights": "Easy-clean coating and softer contact near home floors",
        "name": "Coated Neoprene / Vinyl Pair",
        "bestFor": "Lighter everyday routines"
      }
    ],
    "updatedAt": "2026-11-16T09:55:00Z",
    "slug": "buying-your-first-set-of-dumbbells"
  },
  {
    "id": "guide-05-steam-iron",
    "content": "A reliable steam iron turns weekly laundry from a chore into a smooth routine, especially when pressing cotton shirts, thobes, and abayas. Look first at continuous steam output (measured in grams per minute) rather than only the headline steam-burst figure: steady continuous steam relaxes fibers across whole garments, while burst shots target stubborn collar and cuff creases.\n\nPractical ergonomics matter during longer sessions. Check power cord length so you are not tethered tightly next to a wall socket, inspect water tank visibility and fill-spout size, and look for anti-drip protection that prevents water spotting on cooler fabric settings. In areas with mineral-rich water, a built-in anti-scale cartridge or self-clean valve keeps steam vents from clogging prematurely.\n\nAlways match soleplate temperature to individual garment care labels and drop to lower heat for synthetics, silk, or decorative trims before pressing.\n\nWhat to check on a Saudi retailer listing: confirm 220–240V (50/60Hz) rated voltage and verify whether the box includes a standard three-pin Type G Saudi/UK plug rather than needing an external travel adapter.\n\nRecommendation by use case:\n• Occasional touch-ups for one person: compact iron that drains easily and stores neatly in a cupboard.\n• Frequent household ironing: balanced mid-weight iron with generous tank capacity, long swivel cord, and steady continuous steam.",
    "slug": "steam-iron-buying-guide",
    "isPublished": true,
    "updatedAt": "2026-11-16T09:50:00Z",
    "category": "Home & Living",
    "title": "Steam Iron Buying Guide for Everyday Clothes",
    "comparisonItems": [
      {
        "name": "Compact Everyday Steam Iron",
        "highlights": "Light weight, fast heat-up, simple emptying and closet storage",
        "bestFor": "Occasional solo touch-ups"
      },
      {
        "name": "High-Output Household Iron",
        "bestFor": "Weekly family laundry",
        "highlights": "Strong continuous g/min steam, larger tank, comfortable handle"
      },
      {
        "highlights": "Reduces mineral buildup and water spots on low-heat fabrics",
        "name": "Descaling & Anti-Drip",
        "bestFor": "Longer upkeep & delicates"
      }
    ],
    "summary": "Understand continuous steam vs burst settings, anti-drip and descaling features, fabric care safety, and Saudi voltage/plug checks.",
    "createdAt": "2026-11-16T09:50:00Z"
  },
  {
    "summary": "Weigh single-serve smoothie cups against full-size jugs, inspect seals and ice capability specs, and follow essential hot-liquid safety rules.",
    "comparisonItems": [
      {
        "bestFor": "Solo smoothies & small counters",
        "name": "Personal Single-Cup Blender",
        "highlights": "Direct cup blending, fast rinse; not for hot liquids in sealed cups"
      },
      {
        "highlights": "Larger capacity and vented lid caps; verify frozen-ice specs",
        "name": "Full-Size Jug Blender",
        "bestFor": "Family portions, sauces & batch prep"
      }
    ],
    "updatedAt": "2026-11-16T09:45:00Z",
    "isPublished": true,
    "category": "Home & Kitchen",
    "createdAt": "2026-11-16T09:45:00Z",
    "id": "guide-06-blender-comparison",
    "title": "Personal Blender or Full-Size Blender?",
    "content": "Choosing between a personal bullet-style blender and a full-size countertop pitcher starts with portion habits. Personal blenders blend directly inside compact cups that convert into grab-and-go drink bottles, keeping counter clutter low and post-smoothie cleanup quick. Full-size blenders use wide multi-serving jugs tailored to family batches, soups, sauces, and nut butters.\n\nBefore choosing either style, inspect maintenance details: check how easily you can reach around the blade collar to wash residue, verify whether silicone gasket rings pop out cleanly for drying, and check if spare cups or replacement seals are available. Never assume high headline motor wattage automatically handles dense ice or rock-hard frozen fruit—verify explicitly in the manufacturer's specifications that the exact model is rated for frozen ingredients.\n\nRespect maximum fill lines and follow listed continuous operating cycles so bearings do not overheat. Most importantly, observe container heat safety: **never blend hot liquids inside a sealed personal blender cup unless the manufacturer explicitly rates that container for vented hot liquids**, as trapped steam builds pressure rapidly inside closed cups.\n\nWhat to check on a Saudi retailer listing: confirm 220–240V electrical compatibility, three-pin Type G plug, cup or jar material (Tritan plastic vs glass), and frozen-ice rating.\n\nRecommendation by use case:\n• Quick solo morning smoothies: personal blender with extra travel lids.\n• Multi-person kitchen prep, sauces, and batches: full-size vented pitcher blender.",
    "slug": "personal-blender-or-full-size-blender"
  },
  {
    "summary": "Match CADR ratings to room size, compare real operating noise levels, check ongoing filter costs in Saudi Arabia, and understand filter stages.",
    "id": "guide-07-air-purifier",
    "updatedAt": "2026-11-16T09:40:00Z",
    "comparisonItems": [
      {
        "name": "Compact Bedroom Purifier",
        "bestFor": "Bedrooms & home offices",
        "highlights": "Check noise on medium fan speed and option to turn off LED indicators"
      },
      {
        "name": "High-CADR Living Room Unit",
        "bestFor": "Open lounges & larger rooms",
        "highlights": "Higher hourly air exchange; pair particulate + carbon filter stages"
      }
    ],
    "slug": "buying-an-air-purifier",
    "category": "Home & Living",
    "createdAt": "2026-11-16T09:40:00Z",
    "content": "An air purifier helps circulate indoor air through multi-stage filters to capture suspended particles and household odors. To choose the right size, check the Clean Air Delivery Rate (CADR) and recommended room coverage in square meters rather than judging by exterior cabinet size. CADR expresses in plain terms how much filtered air the unit moves per hour—larger living rooms demand higher airflow than compact bedrooms.\n\nDo not evaluate noise based strictly on the ultra-quiet \"sleep mode\" decibel number. At minimal sleep speeds, airflow drops sharply; check decibel ratings at medium or auto operating speeds you will actually use during daytime hours. Also inspect filter design clearly: particulate filters (often HEPA-type media) trap airborne dust, sand, and pollen grains, whereas activated carbon layers adsorb household cooking smells and everyday volatile odors. Avoid listings making broad medical or health guarantees.\n\nRunning costs add up over time. Before buying any machine, search Saudi retailers to make sure genuine replacement filters for that exact model are in steady local stock and check their typical replacement price and interval.\n\nWhat to check on a Saudi retailer listing: verify room area coverage in square meters, CADR figure, 220–240V Saudi plug compatibility, and replacement filter model number.\n\nRecommendation by use case:\n• Bedrooms: quiet medium-speed operation, dimmable display lights, matched bedroom CADR.\n• Living rooms: higher CADR capacity plus substantial activated carbon filter media.",
    "title": "Buying an Air Purifier for a Bedroom or Living Room",
    "isPublished": true
  },
  {
    "createdAt": "2026-11-16T09:35:00Z",
    "title": "Air Fryer Buying Guide for Saudi Kitchens",
    "id": "guide-08-air-fryer",
    "slug": "air-fryer-buying-guide-saudi-kitchens",
    "content": "When shopping for an air fryer, usable basket floor area matters more than big liter numbers printed on the box. Hot circulating air crisps food evenly only when items lie in a relatively flat layer without heavy stacking; a tall, narrow deep basket holds high volume on paper yet forces you to pile fries or chicken in thick layers.\n\nChoose between single-basket drawers and dual-basket machines based on how you cook. Single-basket drawers fit larger whole portions cleanly and occupy less width beside your kettle or coffee corner. Dual-basket air fryers allow you to prepare two different foods at independent temperatures and finish both together, though they demand wider counter space and extra overhead clearance from upper cabinets for rear exhaust heat.\n\nCleaning convenience keeps the appliance in daily rotation. Removable non-stick crisper trays make degreasing simpler, though always check the manufacturer's manual to confirm whether only the crisper insert or the outer drawer is dishwasher safe.\n\nWhat to check on a Saudi retailer listing: confirm 220–240V, 50/60Hz, Type G three-pin plug, interior basket floor dimensions in centimeters, and official care instructions.\n\nRecommendation by use case:\n• One to two people or tight counters: medium single-basket drawer with square footprint.\n• Families cooking mains and sides together: dual-zone air fryer with sync-finish controls.",
    "isPublished": true,
    "updatedAt": "2026-11-16T09:35:00Z",
    "comparisonItems": [
      {
        "name": "Square Single-Basket Air Fryer",
        "highlights": "Efficient flat cooking footprint with narrower counter width",
        "bestFor": "1–3 people & larger whole items"
      },
      {
        "name": "Dual-Zone Two-Basket Model",
        "highlights": "Separate temps/timers; requires wider counter and rear vent clearance",
        "bestFor": "Families & two simultaneous dishes"
      }
    ],
    "summary": "Focus on usable flat basket area instead of liter labels, compare single vs dual baskets, and verify Saudi voltage and dishwasher-safe specs.",
    "category": "Home & Kitchen"
  },
  {
    "category": "Apparel & Everyday",
    "createdAt": "2026-11-16T09:30:00Z",
    "content": "Sizing letters such as S, M, or L vary widely across brands and regional cuts, making guesswork risky when ordering button-down shirts online. The most dependable method is taking a button-down shirt you already own that fits comfortably, buttoning it flat on a table, and measuring three dimensions: flat chest width (armpit to armpit), shoulder seam-to-seam width, and sleeve length from shoulder seam to cuff.\n\nMatch those numbers against the seller's exact garment chart while accounting for cut differences. Slim fits taper sharply through the waist and arms; regular fits leave balanced room at the chest and midsection; relaxed fits add shoulder and body drape. Look also at bottom hem shape and back length: shorter, gently curved hems are tailored to be worn untucked casually, while longer tails stay tucked neatly inside trousers when you sit or reach.\n\nCheck fabric composition closely for Saudi weather. Pure cotton and cotton-linen weaves breathe naturally, whereas small percentages of elastane add stretch for easier shoulder movement. Read care labels for shrinkage and ironing needs, and inspect seller return windows before checkout.\n\nWhat to check on a Saudi retailer listing: garment-measurement table in centimeters, fabric blend percentage, cut description (slim/regular/relaxed), and seller return eligibility.\n\nRecommendation by use case:\n• Office and smart trousers: regular or tailored longer-tail cotton shirt.\n• Casual warm-weather wear: breathable untucked-length cotton or linen-blend cut.",
    "summary": "Measure an existing well-fitting shirt flat instead of guessing S/M/L, distinguish tuck-in vs untucked hems, and check fabric blends and returns.",
    "id": "guide-09-mens-button-down-shirt",
    "comparisonItems": [
      {
        "name": "Slim vs Regular vs Relaxed",
        "highlights": "Match pit-to-pit & shoulder cm from your own flat-measured shirt",
        "bestFor": "Torso & shoulder comfort"
      },
      {
        "name": "Untucked vs Tuck-In Hem",
        "bestFor": "Styling & torso length",
        "highlights": "Casual untucked cuts sit higher; dressier cuts use longer tails"
      },
      {
        "name": "Cotton-Linen / Stretch Blend",
        "highlights": "Breathable weaves with light stretch; check care & return terms",
        "bestFor": "Warm climate mobility"
      }
    ],
    "isPublished": true,
    "title": "How to Buy a Men's Button-Down Shirt Online",
    "slug": "how-to-buy-mens-button-down-shirt-online",
    "updatedAt": "2026-11-16T09:30:00Z"
  },
  {
    "title": "Choosing Walking or Running Shoes Online",
    "slug": "choosing-walking-or-running-shoes-online",
    "content": "Buying walking or running shoes online works best when you rely on objective measurements rather than assuming your usual number in another brand automatically translates. Stand flat on a sheet of paper late in the day wearing the exact thickness of socks you plan to wear, trace both feet, and measure heel-to-longest-toe length in centimeters. Use the larger foot's measurement against the brand's official EU/UK/US/cm conversion chart.\n\nLeave roughly a thumb's width of space ahead of your longest toe so toes do not press against the front cap during longer walks or runs, while looking for a contoured heel collar that holds your heel securely without slipping up and down. Check forefoot width options (standard vs wide) if your feet feel squeezed along the sides, and avoid relying on footwear listings that promise medical relief or injury prevention.\n\nConsider the primary surface you move on: smooth breathable uppers shine during indoor treadmill workouts, whereas outdoor paved walking benefits from thicker, full-coverage rubber outsoles that resist rough asphalt wear.\n\nWhat to check on a Saudi retailer listing: exact brand centimeter chart, width indicator, seller return/size-exchange policy for unworn indoor try-ons, and authentic brand listing notes.\n\nRecommendation by use case:\n• Daily commuting and errands: versatile cushioned walking shoe with breathable upper.\n• Treadmill runs: lighter ventilated running trainer.\n• Outdoor paved walks: durable rubber outsole coverage with roomy toe box.",
    "createdAt": "2026-11-16T09:25:00Z",
    "id": "guide-10-walking-running-shoes",
    "isPublished": true,
    "summary": "Check cm size charts with your actual socks, verify toe space, heel lock, width, surface outsole, and seller exchange rules before ordering.",
    "category": "Footwear & Everyday",
    "comparisonItems": [
      {
        "bestFor": "Errands & all-day wear",
        "highlights": "Thumb-width toe room, breathable upper, easy indoor try-on return check",
        "name": "Daily Commute Walking Shoe"
      },
      {
        "bestFor": "Indoor gym belts",
        "name": "Treadmill Running Trainer",
        "highlights": "Ventilated mesh upper and flexible forefoot feel"
      },
      {
        "name": "Outdoor Paved Walking",
        "bestFor": "Sidewalks & park paths",
        "highlights": "Fuller rubber outsole tread and secure heel collar lockdown"
      }
    ],
    "updatedAt": "2026-11-16T09:25:00Z"
  }
];

export const INITIAL_REVIEWS: Review[] = [];

export const INITIAL_CUSTOM_PAGES: CustomPage[] = [];

export const INITIAL_MEDIA_LIBRARY: MediaAsset[] = [];

export const INITIAL_SEED_REGISTRY: SeedRegistry = {
  "version": "2026.11.v2",
  "seededGuideIds": [
    "guide-01-wireless-headphones",
    "guide-02-gaming-controller",
    "guide-03-enameled-cast-iron-pot",
    "guide-04-first-dumbbells",
    "guide-05-steam-iron",
    "guide-06-blender-comparison",
    "guide-07-air-purifier",
    "guide-08-air-fryer",
    "guide-09-mens-button-down-shirt",
    "guide-10-walking-running-shoes"
  ],
  "seededProductIds": [
    "prod-sony-wh-ch720n-black"
  ]
};
