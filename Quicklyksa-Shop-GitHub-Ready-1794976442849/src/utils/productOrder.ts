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
