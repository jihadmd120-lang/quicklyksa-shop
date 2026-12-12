import { Product } from '../types';
import { BEST_SELLER_TAG, DEAL_TAG, TRENDING_TAG, UNDER_50_TAG, UNDER_100_TAG, GIFT_TAG } from './productOrder';

// Local preview only: when the site is built with VITE_PREVIEW_DEMO=1, a few sample badges,
// collections and ratings are added in the browser so the new sections can be seen before
// they are filled in Admin. The live build never sets this flag, so it does nothing there.
const ENABLED = import.meta.env.VITE_PREVIEW_DEMO === '1';

export const applyPreviewDemo = (products: Product[]): Product[] => {
  if (!ENABLED) return products;
  return products.map((p, i) => {
    const tags = [...(p.tags || [])];
    if (i % 4 === 0) tags.push(DEAL_TAG);
    if (i % 5 === 1) tags.push(BEST_SELLER_TAG);
    if (i % 6 === 2) tags.push(TRENDING_TAG);
    if (i % 3 === 0) tags.push(UNDER_50_TAG);
    if (i % 3 === 1) tags.push(UNDER_100_TAG);
    if (i % 4 === 3) tags.push(GIFT_TAG);
    return {
      ...p,
      tags,
      hasVerifiedRating: true,
      rating: [4.6, 4.3, 4.5, 4.1, 4.7][i % 5],
      reviewCount: [1243, 386, 2901, 157, 812][i % 5]
    };
  });
};
