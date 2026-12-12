import { Product } from '../types';

// Manual display order set by dragging products in Admin > Products.
// Stored as a reserved tag ("__order:00010") because the product document schema
// (and its Firestore rules) only allow the existing fields.
const ORDER_TAG_PREFIX = '__order:';

export const getManualOrder = (p: Product): number | undefined => {
  const tag = (p.tags || []).find(t => t.startsWith(ORDER_TAG_PREFIX));
  if (!tag) return undefined;
  const n = Number(tag.slice(ORDER_TAG_PREFIX.length));
  return Number.isFinite(n) ? n : undefined;
};

export const withManualOrder = (p: Product, order: number): Product => ({
  ...p,
  tags: [
    ...(p.tags || []).filter(t => !t.startsWith(ORDER_TAG_PREFIX)),
    `${ORDER_TAG_PREFIX}${String(order).padStart(5, '0')}`
  ]
});

export const isOrderTag = (tag: string) => tag.startsWith(ORDER_TAG_PREFIX);

// Default order on the Winter Essentials page when nothing was arranged by hand:
// warm clothing first, then blankets, heaters, kitchen, everything else, and
// camping/headlamp items last. A keyword's position in its list is its rank.
const WINTER_ORDER: { group: number; keywords: string[] }[] = [
  { group: 6, keywords: ['headlamp', 'head lamp', 'lantern', 'tent', 'camping'] },
  { group: 0, keywords: ['glove', 'sock', 'beanie', 'jacket', 'puffer', 'hoodie', 'thermal underwear', 'thermal set', 'slipper'] },
  { group: 1, keywords: ['blanket', 'sherpa', 'heated cape', 'throw'] },
  { group: 2, keywords: ['heater', 'hand warmer', 'warmer'] },
  { group: 3, keywords: ['flask', 'thermos', 'kettle', 'coffee', 'tea', 'grill', 'bottle'] }
];

export const winterRank = (name: string = ''): number => {
  const n = name.toLowerCase();
  for (const { group, keywords } of WINTER_ORDER) {
    const idx = keywords.findIndex(k => n.includes(k));
    if (idx !== -1) return group * 100 + idx;
  }
  return 5 * 100;
};

// "Featured First" ordering: manual order wins, then the winter grouping, then featured, then newest.
export const compareByDisplayOrder = (a: Product, b: Product): number => {
  const oa = getManualOrder(a);
  const ob = getManualOrder(b);
  if (oa !== undefined && ob !== undefined && oa !== ob) return oa - ob;
  if (oa !== undefined && ob === undefined) return -1;
  if (ob !== undefined && oa === undefined) return 1;
  if (a.categorySlug === 'winter-essentials' && b.categorySlug === 'winter-essentials') {
    const ra = winterRank(a.name);
    const rb = winterRank(b.name);
    if (ra !== rb) return ra - rb;
  }
  if (Boolean(b.isFeatured) !== Boolean(a.isFeatured)) return b.isFeatured ? 1 : -1;
  return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
};

// ---------------------------------------------------------------------------
// Homepage order: a separate manual order set in Admin > Products > "Homepage".
// Stored as "__home:00010" so it never changes the category/shop order.
const HOME_TAG_PREFIX = '__home:';

export const getHomeOrder = (p: Product): number | undefined => {
  const tag = (p.tags || []).find(t => t.startsWith(HOME_TAG_PREFIX));
  if (!tag) return undefined;
  const n = Number(tag.slice(HOME_TAG_PREFIX.length));
  return Number.isFinite(n) ? n : undefined;
};

export const withHomeOrder = (p: Product, order: number): Product => ({
  ...p,
  tags: [
    ...(p.tags || []).filter(t => !t.startsWith(HOME_TAG_PREFIX)),
    `${HOME_TAG_PREFIX}${String(order).padStart(5, '0')}`
  ]
});

// Homepage: products arranged on the Homepage list come first (in that order),
// then everything else in the normal shop order.
export const compareByHomeOrder = (a: Product, b: Product): number => {
  const ha = getHomeOrder(a);
  const hb = getHomeOrder(b);
  if (ha !== undefined && hb !== undefined && ha !== hb) return ha - hb;
  if (ha !== undefined && hb === undefined) return -1;
  if (hb !== undefined && ha === undefined) return 1;
  return compareByDisplayOrder(a, b);
};

// Display badges toggled in the product editor, stored as reserved tags.
export const BEST_SELLER_TAG = '__badge:bestseller';
export const DEAL_TAG = '__badge:deal';

export const hasTag = (p: Product, tag: string) => (p.tags || []).includes(tag);
export const withTag = (p: Product, tag: string, on: boolean): Product => ({
  ...p,
  tags: on
    ? [...(p.tags || []).filter(t => t !== tag), tag]
    : (p.tags || []).filter(t => t !== tag)
});

// Any internal tag (order/badges) that must never be shown to visitors or searched.
export const isInternalTag = (tag: string) => tag.startsWith('__');

export const WINTER_SLUG = 'winter-essentials';
export const WINTER_DISPLAY_NAME = 'Best Winter Discount Deals';
export const WINTER_DISPLAY_NAME_AR = 'أفضل عروض الشتاء';

// The winter campaign category keeps its URL (/shop/winter-essentials, used by the live ad)
// but is shown with the new discount name everywhere on the site.
export const displayCategoryName = (name: string = '', slug: string = ''): string => {
  if (slug === WINTER_SLUG || name.trim().toLowerCase() === 'winter essentials') {
    return WINTER_DISPLAY_NAME;
  }
  return name;
};

// Extra badges / homepage collections chosen in the product editor.
export const TRENDING_TAG = '__badge:trending';
export const UNDER_50_TAG = '__collection:under50';
export const UNDER_100_TAG = '__collection:under100';
export const GIFT_TAG = '__collection:gift';

// "Today's best deals": a different set every day (changes at midnight Saudi time),
// so returning visitors see something new. Deterministic: everyone sees the same set that day.
export const KSA_OFFSET_MS = 3 * 60 * 60 * 1000;
export const ksaDayNumber = (now: number = Date.now()) =>
  Math.floor((now + KSA_OFFSET_MS) / 86400000);
export const msUntilNextKsaMidnight = (now: number = Date.now()) =>
  86400000 - ((now + KSA_OFFSET_MS) % 86400000);

export const pickDailyDeals = (pool: Product[], count: number, day: number = ksaDayNumber()): Product[] => {
  if (pool.length <= count) return pool;
  // Simple seeded shuffle (mulberry32) keyed by the day number.
  let seed = day >>> 0;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const arr = [...pool];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, count);
};
