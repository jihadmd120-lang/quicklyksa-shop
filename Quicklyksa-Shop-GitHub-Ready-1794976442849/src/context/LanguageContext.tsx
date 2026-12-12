import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type PublicLang = 'en' | 'ar';

const LANG_STORAGE_KEY = 'quicklyksa_lang';

interface LanguageContextValue {
  lang: PublicLang;
  isRtl: boolean;
  setLang: (lang: PublicLang) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  translateDefault: (raw?: string) => string;
}

const EN_STRINGS = {
  // Navigation & Global Controls
  'nav.primaryLabel': 'Primary Navigation',
  'nav.mobileLabel': 'Mobile Navigation',
  'nav.searchPlaceholder': 'Search products...',
  'nav.matchingProducts': 'Matching Products',
  'nav.close': 'Close',
  'nav.noSearchResults': 'No products found for "{query}".',
  'nav.switchCurrencyTitle': 'Switch Currency (SAR / USD)',
  'nav.switchToLight': 'Switch to Light Mode',
  'nav.switchToDark': 'Switch to Dark Mode',
  'nav.storefront': 'Storefront',
  'nav.adminPortal': 'Admin Portal',
  'nav.openMenu': 'Open navigation menu',
  'nav.closeMenu': 'Close navigation menu',
  'nav.languageLabel': 'Language',
  'nav.switchLanguageAria': 'Switch language to العربية',

  // Hero & Homepage
  'hero.browseCatalog': 'Browse Catalog',
  'hero.browseGuides': 'Browse Buying Guides',
  'hero.markerIndependent': 'Independent Directory',
  'hero.markerDirectLinks': 'Direct Retailer Links',
  'hero.markerKsaFocus': 'Saudi Arabia Focus',
  'home.viewAll': 'View All',
  'home.seeAllProducts': 'See All Products',
  'home.openCatalogFilter': 'Open Catalog Filter',
  'home.itemSingular': 'Item',
  'home.itemPlural': 'Items',
  'home.showingSingle': 'Showing {count} published listing',
  'home.showingPlural': 'Showing {count} published listings',
  'home.catalogEmptyTitle': 'Catalog updates in progress',
  'home.catalogEmptyDesc':
    'Published products and comparisons added through the Admin Portal will appear here automatically.',
  'home.allGuidesCount': 'All Buying Guides ({count})',
  'home.guideNumberPrefix': 'Guide {num}',
  'home.readGuide': 'Read Guide',
  'home.adFallback': 'Advertisement',
  'home.manageAd': 'Manage Ad',
  'home.learnMore': 'Learn More',

  // Catalog / Shop View
  'shop.title': 'Tech & Gadget Catalog',
  'shop.displayingPrefix': 'Displaying',
  'shop.listingSingular': 'published listing',
  'shop.listingPlural': 'published listings',
  'shop.filters': 'Filters',
  'shop.sortLabel': 'Sort:',
  'shop.sortFeatured': 'Featured First',
  'shop.sortNewest': 'Recently Added',
  'shop.sortPriceAsc': 'Price: Low to High',
  'shop.sortPriceDesc': 'Price: High to Low',
  'shop.filterCatalog': 'Filter Catalog',
  'shop.reset': 'Reset',
  'shop.retailer': 'Retailer',
  'shop.allRetailers': 'All Retailers',
  'shop.amazonSa': 'Amazon.sa',
  'shop.noonKsa': 'Noon KSA',
  'shop.jarirBookstore': 'Jarir Bookstore',
  'shop.categories': 'Categories',
  'shop.allCategories': 'All Categories',
  'shop.maxPrice': 'Max Price',
  'shop.allPrices': 'All',
  'shop.sarUnit': 'SAR',
  'shop.emptyTitle': 'No matching products found',
  'shop.emptyNoPublished': 'No products are currently published in the catalog.',
  'shop.emptyTryAdjust': 'Try adjusting your category or retailer filters.',
  'shop.resetAllFilters': 'Reset All Filters',

  // Product Card & Product Detail
  'product.savePercent': 'Save {percent}%',
  'product.overviewSpecs': 'Product Overview & Specs',
  'product.viewDetails': 'View Details',
  'product.checkAmazonSa': 'Buy from Amazon',
  'product.viewOnNoon': 'View on Noon KSA',
  'product.viewListingNoon': 'View listing on Noon KSA',
  'product.viewOnPlatform': 'View on {platform}',
  'product.viewListingPlatform': 'View listing on {platform}',
  'product.compareOn': 'Compare on {platform}',
  'product.priceOnAmazonSa': 'Price on Amazon.sa',
  'product.checkPriceOnPlatform': 'Check price on {platform}',
  'product.checkRetailer': 'Check retailer',
  'product.availabilityMerchant': 'Availability on merchant site',
  'product.listedOn': 'Listed on {platform}',
  'product.merchantListing': 'Merchant listing',
  'product.affiliateLink': 'Affiliate link',
  'product.affiliateLinkAria': '{label} for {name} (Affiliate link)',
  'product.standardLinkAria': '{label} for {name}',
  'product.affiliateBannerDetail':
    'Affiliate link — we may earn a commission on qualifying purchases at no extra cost to you.',
  'product.backToCatalog': 'Back to Catalog',
  'product.share': 'Share',
  'product.linkCopied': 'Link Copied!',
  'product.video': 'Video',
  'product.copy': 'Copy',
  'product.copied': 'Copied!',
  'product.reviewsCount': '({count} reviews)',
  'product.merchantNotice':
    'Shipping speed, stock availability, final pricing, warranty coverage, and returns are governed by the external retailer where you complete your order.',
  'product.tabSpecs': 'Detailed Specifications',
  'product.tabComments': 'Visitor Comments ({count})',
  'product.commentsTitle': 'Visitor Comments',
  'product.commentsSubtitle': 'Share feedback or questions about this product',
  'product.writeComment': 'Write Comment',
  'product.cancel': 'Cancel',
  'product.addCommentHeading': 'Add Your Comment',
  'product.yourName': 'Your Name',
  'product.namePlaceholder': 'e.g. Tariq (Riyadh)',
  'product.ratingScore': 'Rating Score',
  'product.rating5': '5 - Excellent',
  'product.rating4': '4 - Very Good',
  'product.rating3': '3 - Average',
  'product.rating2': '2 - Below Par',
  'product.rating1': '1 - Not Recommended',
  'product.yourComments': 'Your Comments',
  'product.commentPlaceholder': 'Share your experience with this product...',
  'product.submitComment': 'Submit Comment',
  'product.noCommentsYet': 'No comments yet.',
  'product.verifiedBuyer': 'Verified Buyer',
  'product.moreInCategory': 'More in {category}',

  // Buying Guides
  'guides.editorialResources': 'Editorial Resources · {count} Guides',
  'guides.pageTitle': 'Buying Guides & Checklists',
  'guides.pageSubtitle':
    'Practical buying guides covering what to verify on Saudi retailer listings—from ANC headphones and electronics to cookware, appliances, and everyday apparel.',
  'guides.emptyTitle': 'No buying guides published yet',
  'guides.emptyDesc': 'Published buying guides and comparisons will appear here.',
  'guides.backToAll': 'Back to All Buying Guides',
  'guides.allGuides': 'All Buying Guides',
  'guides.checklistSubtitle': 'Independent consumer checklist for shoppers in Saudi Arabia',
  'guides.catalogSpotlight': 'Catalog Product Mentioned',
  'guides.viewProductDetails': 'View Product Details',
  'guides.affiliateGuideNote':
    'Affiliate link — Quicklyksa Shop may earn a commission on qualifying purchases.',
  'guides.mentionedProductsHeading': 'Mentioned Products & Merchant Links',
  'guides.detailsBtn': 'Details',
  'guides.featuredProduct': 'Featured Product',
  'guides.viewOnRetailer': 'View on Retailer',
  'guides.comparisonHeading': 'Quick Decision & Comparison Table',
  'guides.bestForPrefix': 'Best for:',
  'guides.colOption': 'Option',
  'guides.colBestFor': 'Best For',
  'guides.colKeyNotes': 'Key Notes',
  'guides.colRetailer': 'Retailer',
  'guides.checkRetailer': 'Check Retailer',
  'guides.footerVerifyHint': 'Always verify specs & voltage on the retailer listing.',
  'guides.englishArticleNotice': '',

  // Static & Policy Shell
  'static.draftTitle': 'This page is currently hidden or in draft mode. Visitors will see it once published in the Admin Portal.',
  'static.backHomepage': 'Back to Homepage',
  'static.backToStore': 'Back to {storeName}',
  'static.pageNotFound': 'Page Not Found',
  'static.aboutCardGuidesTitle': 'Buying Guides',
  'static.aboutCardGuidesDesc': 'Practical checklists written for shoppers in Saudi Arabia',
  'static.aboutCardCheckoutTitle': 'Retailer Checkout',
  'static.aboutCardCheckoutDesc': 'Purchases take place on the linked merchant site, not on {storeName}',
  'static.aboutCardSupportTitle': 'Support Email',
  'static.contactPhone': 'Phone',
  'static.contactLocation': 'Location',
  'static.contactLinks': 'Links',
  'static.contactDirectEyebrow': 'Direct Email Support',
  'static.contactHeadingPrefix': 'Contact {storeName} by Email',
  'static.contactSupportAddress': 'Support Address',
  'static.contactCopyEmail': 'Copy Email',
  'static.contactCopied': 'Copied',
  'static.contactEmailBtn': 'Email {email}',
  'static.contactInquirySubject': '{storeName} Inquiry',
  'static.privacyCalloutTitle': 'No Payment Data Collected',
  'static.privacyCalloutBody':
    '{storeName} does not operate a checkout, process payments, or collect credit/debit card or banking details. All transactions take place on external retailer websites under their own privacy policies.',
  'static.termsCalloutTitle': 'Important Notice',
  'static.termsCalloutBody':
    '{storeName} is an informational directory and does not sell products or process payments. Final prices, stock availability, shipping timelines, warranty coverage, and return policies are determined solely by the external retailer where you complete your order.',
  'static.englishContentNotice': '',

  // Footer
  'footer.categoriesHeading': 'Categories',
  'footer.allProducts': 'All Products',
  'footer.staffLogin': 'Staff Login',
  'footer.disclosureLabel': 'Disclosure:'
} as const;

export type TranslationKey = keyof typeof EN_STRINGS;

const AR_STRINGS: Record<TranslationKey, string> = {
  // Navigation & Global Controls
  'nav.primaryLabel': 'التنقل الرئيسي',
  'nav.mobileLabel': 'قائمة الجوال',
  'nav.searchPlaceholder': 'ابحث عن المنتجات...',
  'nav.matchingProducts': 'المنتجات المطابقة',
  'nav.close': 'إغلاق',
  'nav.noSearchResults': 'لم يتم العثور على منتجات لـ "{query}".',
  'nav.switchCurrencyTitle': 'تبديل العملة (ريال سعودي / دولار أمريكي)',
  'nav.switchToLight': 'التبديل إلى الوضع النهاري',
  'nav.switchToDark': 'التبديل إلى الوضع الداكن',
  'nav.storefront': 'واجهة المتجر',
  'nav.adminPortal': 'لوحة الإدارة',
  'nav.openMenu': 'فتح قائمة التنقل',
  'nav.closeMenu': 'إغلاق قائمة التنقل',
  'nav.languageLabel': 'اللغة',
  'nav.switchLanguageAria': 'Switch language to English',

  // Hero & Homepage
  'hero.browseCatalog': 'تصفح المنتجات',
  'hero.browseGuides': 'تصفح أدلة الشراء',
  'hero.markerIndependent': 'دليل مستقل',
  'hero.markerDirectLinks': 'روابط مباشرة للمتاجر',
  'hero.markerKsaFocus': 'موجّه للمتسوقين في السعودية',
  'home.viewAll': 'عرض الكل',
  'home.seeAllProducts': 'عرض جميع المنتجات',
  'home.openCatalogFilter': 'فتح فلاتر الكتالوج',
  'home.itemSingular': 'منتج',
  'home.itemPlural': 'منتجات',
  'home.showingSingle': 'عرض {count} منتج منشور',
  'home.showingPlural': 'عرض {count} منتجات منشورة',
  'home.catalogEmptyTitle': 'جارٍ تحديث الكتالوج',
  'home.catalogEmptyDesc':
    'ستظهر المنتجات والمقارنات المنشورة عبر لوحة الإدارة هنا تلقائياً.',
  'home.allGuidesCount': 'جميع أدلة الشراء ({count})',
  'home.guideNumberPrefix': 'دليل {num}',
  'home.readGuide': 'اقرأ الدليل',
  'home.adFallback': 'إعلان',
  'home.manageAd': 'إدارة الإعلان',
  'home.learnMore': 'اعرف المزيد',

  // Catalog / Shop View
  'shop.title': 'كتالوج التقنية والأجهزة',
  'shop.displayingPrefix': 'عرض',
  'shop.listingSingular': 'منتج منشور',
  'shop.listingPlural': 'منتجات منشورة',
  'shop.filters': 'الفلاتر',
  'shop.sortLabel': 'ترتيب:',
  'shop.sortFeatured': 'المميز أولاً',
  'shop.sortNewest': 'الأحدث إضافة',
  'shop.sortPriceAsc': 'السعر: من الأقل إلى الأعلى',
  'shop.sortPriceDesc': 'السعر: من الأعلى إلى الأقل',
  'shop.filterCatalog': 'تصفية الكتالوج',
  'shop.reset': 'إعادة تعيين',
  'shop.retailer': 'المتجر',
  'shop.allRetailers': 'جميع المتاجر',
  'shop.amazonSa': 'أمازون السعودية',
  'shop.noonKsa': 'نون السعودية',
  'shop.jarirBookstore': 'مكتبة جرير',
  'shop.categories': 'الأقسام',
  'shop.allCategories': 'جميع الأقسام',
  'shop.maxPrice': 'الحد الأقصى للسعر',
  'shop.allPrices': 'الكل',
  'shop.sarUnit': 'ر.س',
  'shop.emptyTitle': 'لا توجد منتجات مطابقة',
  'shop.emptyNoPublished': 'لا توجد منتجات منشورة حالياً في الكتالوج.',
  'shop.emptyTryAdjust': 'جرّب تعديل خيارات القسم أو المتجر.',
  'shop.resetAllFilters': 'إعادة تعيين جميع الفلاتر',

  // Product Card & Product Detail
  'product.savePercent': 'وفّر {percent}%',
  'product.overviewSpecs': 'نظرة عامة والمواصفات',
  'product.viewDetails': 'عرض التفاصيل',
  'product.checkAmazonSa': 'اشترِ من أمازون',
  'product.viewOnNoon': 'عرض على Noon KSA',
  'product.viewListingNoon': 'عرض المنتج على Noon KSA',
  'product.viewOnPlatform': 'عرض على {platform}',
  'product.viewListingPlatform': 'عرض المنتج على {platform}',
  'product.compareOn': 'قارن على {platform}',
  'product.priceOnAmazonSa': 'السعر على Amazon.sa',
  'product.checkPriceOnPlatform': 'تحقق من السعر على {platform}',
  'product.checkRetailer': 'تحقق في المتجر',
  'product.availabilityMerchant': 'التوفر على موقع المتجر',
  'product.listedOn': 'مدرج في {platform}',
  'product.merchantListing': 'صفحة المتجر',
  'product.affiliateLink': 'رابط تسويق بالعمولة',
  'product.affiliateLinkAria': '{label} لمنتج {name} (رابط تسويق بالعمولة)',
  'product.standardLinkAria': '{label} لمنتج {name}',
  'product.affiliateBannerDetail':
    'رابط تسويق بالعمولة — قد نحصل على عمولة على المشتريات المؤهلة دون أي تكلفة إضافية عليك.',
  'product.backToCatalog': 'العودة إلى الكتالوج',
  'product.share': 'مشاركة',
  'product.linkCopied': 'تم نسخ الرابط!',
  'product.video': 'فيديو',
  'product.copy': 'نسخ',
  'product.copied': 'تم النسخ!',
  'product.reviewsCount': '({count} مراجعات)',
  'product.merchantNotice':
    'تخضع سرعة الشحن وتوفر المخزون والسعر النهائي والضمان وسياسة الإرجاع للمتجر الخارجي الذي تُتم فيه طلبك.',
  'product.tabSpecs': 'المواصفات التفصيلية',
  'product.tabComments': 'تعليقات الزوار ({count})',
  'product.commentsTitle': 'تعليقات الزوار',
  'product.commentsSubtitle': 'شارك تجربتك أو استفساراتك حول هذا المنتج',
  'product.writeComment': 'إضافة تعليق',
  'product.cancel': 'إلغاء',
  'product.addCommentHeading': 'أضف تعليقك',
  'product.yourName': 'الاسم',
  'product.namePlaceholder': 'مثال: طارق (الرياض)',
  'product.ratingScore': 'التقييم',
  'product.rating5': '5 - ممتاز',
  'product.rating4': '4 - جيد جداً',
  'product.rating3': '3 - متوسط',
  'product.rating2': '2 - أقل من المتوقع',
  'product.rating1': '1 - غير موصى به',
  'product.yourComments': 'تعليقك',
  'product.commentPlaceholder': 'شاركنا رأيك أو تجربتك مع المنتج...',
  'product.submitComment': 'إرسال التعليق',
  'product.noCommentsYet': 'لا توجد تعليقات بعد.',
  'product.verifiedBuyer': 'مشترٍ موثق',
  'product.moreInCategory': 'المزيد في {category}',

  // Buying Guides
  'guides.editorialResources': 'موارد إرشادية · {count} أدلة',
  'guides.pageTitle': 'أدلة الشراء وقوائم الفحص',
  'guides.pageSubtitle':
    'أدلة شراء عملية توضّح ما يجب فحصه في متاجر السعودية — من سماعات إلغاء الضوضاء والإلكترونيات إلى أدوات المطبخ والأجهزة المنزلية والملابس.',
  'guides.emptyTitle': 'لا توجد أدلة شراء منشورة بعد',
  'guides.emptyDesc': 'ستظهر أدلة الشراء والمقارنات المنشورة هنا.',
  'guides.backToAll': 'العودة إلى جميع أدلة الشراء',
  'guides.allGuides': 'جميع أدلة الشراء',
  'guides.checklistSubtitle': 'قائمة تحقق مستقلة للمتسوقين في المملكة العربية السعودية',
  'guides.catalogSpotlight': 'منتج مذكور في الدليل',
  'guides.viewProductDetails': 'عرض تفاصيل المنتج',
  'guides.affiliateGuideNote':
    'رابط تسويق بالعمولة — قد يحصل متجر Quicklyksa Shop على عمولة من المشتريات المؤهلة.',
  'guides.mentionedProductsHeading': 'المنتجات المذكورة وروابط المتاجر',
  'guides.detailsBtn': 'التفاصيل',
  'guides.featuredProduct': 'منتج مميز',
  'guides.viewOnRetailer': 'عرض لدى المتجر',
  'guides.comparisonHeading': 'جدول المقارنة والاختيار السريع',
  'guides.bestForPrefix': 'الأنسب لـ:',
  'guides.colOption': 'الخيار',
  'guides.colBestFor': 'الأنسب لـ',
  'guides.colKeyNotes': 'الملاحظات والمواصفات',
  'guides.colRetailer': 'الرابط / المتجر',
  'guides.checkRetailer': 'فحص المتجر',
  'guides.footerVerifyHint': 'تحقق دائماً من المواصفات والجهد الكهربائي في صفحة المتجر.',
  'guides.englishArticleNotice': 'ملاحظة: نص هذا الدليل والمواصفات متاح حالياً بلغته الإنجليزية الأصلية.',

  // Static & Policy Shell
  'static.draftTitle':
    'هذه الصفحة مخفية أو في وضع المسودة حالياً. ستظهر للزوار بمجرد نشرها من لوحة الإدارة.',
  'static.backHomepage': 'العودة إلى الرئيسية',
  'static.backToStore': 'العودة إلى {storeName}',
  'static.pageNotFound': 'الصفحة غير موجودة',
  'static.aboutCardGuidesTitle': 'أدلة الشراء',
  'static.aboutCardGuidesDesc': 'قوائم فحص عملية مكتوبة للمتسوقين في السعودية',
  'static.aboutCardCheckoutTitle': 'إتمام الشراء لدى التاجر',
  'static.aboutCardCheckoutDesc': 'تتم المشتريات عبر موقع التاجر المرتبط، وليس عبر {storeName}',
  'static.aboutCardSupportTitle': 'بريد الدعم',
  'static.contactPhone': 'الهاتف',
  'static.contactLocation': 'الموقع',
  'static.contactLinks': 'الروابط',
  'static.contactDirectEyebrow': 'الدعم المباشر عبر البريد الإلكتروني',
  'static.contactHeadingPrefix': 'تواصل مع {storeName} عبر البريد الإلكتروني',
  'static.contactSupportAddress': 'عنوان الدعم',
  'static.contactCopyEmail': 'نسخ البريد',
  'static.contactCopied': 'تم النسخ',
  'static.contactEmailBtn': 'مراسلة {email}',
  'static.contactInquirySubject': 'استفسار {storeName}',
  'static.privacyCalloutTitle': 'لا يتم جمع أي بيانات دفع',
  'static.privacyCalloutBody':
    'لا يشغّل موقع {storeName} سلة دفع ولا يعالج المدفوعات ولا يجمع بيانات البطاقات أو الحسابات البنكية. تتم جميع المعاملات على مواقع المتاجر الخارجية وفق سياسات الخصوصية الخاصة بها.',
  'static.termsCalloutTitle': 'تنبيه هام',
  'static.termsCalloutBody':
    'موقع {storeName} هو دليل معلوماتي لا يبيع المنتجات ولا يعالج المدفوعات. الأسعار النهائية وتوفر المخزون ومواعيد الشحن والضمان وسياسات الإرجاع يحددها المتجر الخارجي الذي تُتم فيه طلبك.',
  'static.englishContentNotice': 'ملاحظة: النص الكامل لهذه الصفحة معروض بلغته الإنجليزية الأصلية.',

  // Footer
  'footer.categoriesHeading': 'الأقسام',
  'footer.allProducts': 'جميع المنتجات',
  'footer.staffLogin': 'دخول الإدارة',
  'footer.disclosureLabel': 'إفصاح:'
};

/**
 * Exact translations for known default/seeded labels only.
 * Any owner-customized string returns unchanged so admin edits are never clobbered.
 */
const KNOWN_DEFAULTS_AR: Record<string, string> = {
  // Branding & Taglines
  'Curated Tech & Gadget Directory for Shoppers in Saudi Arabia':
    'دليل مختار للتقنية والأجهزة للمتسوقين في السعودية',
  'KSA Shopping Directory': 'دليل التسوق في السعودية',
  'Get in Touch': 'تواصل معنا',
  'Questions about buying guides, product links, or directory corrections? Email us directly using your mail app.':
    'هل لديك أسئلة حول أدلة الشراء أو روابط المنتجات أو تصحيحات الدليل؟ راسلنا مباشرة عبر تطبيق البريد.',

  // Header Nav Defaults
  Home: 'الرئيسية',
  'All Products': 'جميع المنتجات',
  'Buying Guides': 'أدلة الشراء',
  'Affiliate Disclosure': 'إفصاح التسويق بالعمولة',
  'About Us': 'عن الموقع',
  Contact: 'تواصل معنا',
  'Browse Guides': 'تصفح الأدلة',

  // Footer Group & Link Defaults
  'Retailers & Guides': 'المتاجر والأدلة',
  'Company & Policies': 'الشركة والسياسات',
  'Frequently Asked Questions': 'الأسئلة الشائعة',
  'About Quicklyksa Shop': 'عن Quicklyksa Shop',
  'Privacy Policy': 'سياسة الخصوصية',
  'Terms & Conditions': 'الشروط والأحكام',
  'Amazon Saudi Arabia': 'أمازون السعودية',
  'Noon KSA': 'نون السعودية',

  // Categories
  'Audio & Acoustics': 'الصوتيات والسماعات',
  'Smart Wearables': 'الساعات والأجهزة الذكية',
  'Desk & Peripherals': 'المكتب والملحقات',
  'Power & Fast Charging': 'الشواحن والطاقة السريعة',
  'Gaming & Setup': 'الألعاب وإعداد المكتب',
  'Winter Essentials': 'مستلزمات الشتاء',
  'Best Winter Discount Deals': 'أفضل عروض وخصومات الشتاء',
  'Home & Kitchen': 'المنزل والمطبخ',
  'Fitness & Home': 'اللياقة والمنزل',
  'Home & Living': 'المنزل والمعيشة',
  'Apparel & Everyday': 'الملابس والاستخدام اليومي',
  'Footwear & Everyday': 'الأحذية والاستخدام اليومي',

  // Homepage Section Defaults
  'Curated Consumer Tech & Gadget Directory.': 'دليل مختار للتقنية والأجهزة الاستهلاكية.',
  "Browse electronics, desk gear, and accessories for shoppers in Saudi Arabia. Click any product to check current prices, availability, and seller terms directly on the retailer's page.":
    'تصفح الإلكترونيات ومعدات المكتب والملحقات للمتسوقين في السعودية. انقر على أي منتج للتحقق من السعر الحالي والتوفر وشروط البائع مباشرة في صفحة المتجر.',
  'Saudi Tech & Gadget Directory': 'دليل التقنية والأجهزة في السعودية',
  'Browse Catalog': 'تصفح الكتالوج',
  'Disclosure Info': 'معلومات الإفصاح',
  'Curated Categories': 'الأقسام المختارة',
  'Browse products by category': 'تصفح المنتجات حسب القسم',
  'Featured Products': 'المنتجات المميزة',
  'Highlighted electronics and accessories': 'أبرز الإلكترونيات والملحقات',
  'All Published Products': 'جميع المنتجات المنشورة',
  'Latest items added to the catalog': 'أحدث العناصر المضافة إلى الكتالوج',
  'Catalog curated from the Admin Portal': 'دليل مختار عبر لوحة الإدارة',
  'Buying Guides & Comparisons': 'أدلة الشراء والمقارنات',
  'Original hardware comparisons and practical buying advice':
    'مقارنات أجهزة ونصائح شراء عملية',

  // Page Titles & Eyebrows
  'Compliance & Transparency': 'الامتثال والشفافية',
  'How Quicklyksa Shop operates and how external links work':
    'كيف يعمل موقع Quicklyksa Shop وكيف تعمل الروابط الخارجية',
  'Legal & Privacy Notice': 'الإشعار القانوني والخصوصية',
  'Legal Terms & Conditions': 'الشروط والأحكام القانونية',
  'Help & Answers': 'المساعدة والأسئلة الشائعة',
  'Information about using Quicklyksa Shop and external retailer links':
    'معلومات حول استخدام Quicklyksa Shop وروابط المتاجر الخارجية',

  // Common CTA & Retailer Labels
  'Check price on Amazon.sa': 'تحقق من السعر على Amazon.sa',
  'View Sony WH-CH720N in Directory': 'عرض Sony WH-CH720N في الدليل',
  'View official specifications': 'عرض المواصفات الرسمية',
  'soundcore Official Specs': 'المواصفات الرسمية من soundcore',
  'Amazon.sa': 'أمازون السعودية',
  Amazon: 'أمازون',
  Noon: 'نون',
  Jarir: 'جرير',
  Advertisement: 'إعلان',
  Sponsored: 'ممول'
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  isRtl: false,
  setLang: () => {},
  toggleLang: () => {},
  t: key => EN_STRINGS[key],
  translateDefault: raw => raw || ''
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<PublicLang>(() => {
    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (stored === 'ar' || stored === 'en') return stored;
    }
    return 'en';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    }
  }, [lang]);

  const setLang = useCallback((nextLang: PublicLang) => {
    setLangState(nextLang);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState(prev => (prev === 'en' ? 'ar' : 'en'));
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const template = lang === 'ar' ? AR_STRINGS[key] : EN_STRINGS[key];
      if (!vars) return template;
      return template.replace(/\{(\w+)\}/g, (_, k) =>
        vars[k] !== undefined ? String(vars[k]) : `{${k}}`
      );
    },
    [lang]
  );

  const translateDefault = useCallback(
    (raw?: string) => {
      if (!raw) return '';
      if (lang === 'en') return raw;
      const trimmed = raw.trim();
      if (KNOWN_DEFAULTS_AR[trimmed]) {
        return KNOWN_DEFAULTS_AR[trimmed];
      }
      return raw;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isRtl: lang === 'ar',
        setLang,
        toggleLang,
        t,
        translateDefault
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
