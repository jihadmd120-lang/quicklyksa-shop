import { Currency } from '../types';

export function formatPrice(amountSar: number, currency: Currency, usdRate: number = 3.75): string {
  if (currency === 'USD') {
    const usd = (amountSar / usdRate).toFixed(2);
    return `$${usd}`;
  }
  // Saudi Riyal formatting
  return `${amountSar.toLocaleString('en-US')} SAR`;
}

export function formatPriceArabic(amountSar: number): string {
  return `${amountSar.toLocaleString('en-US')} ر.س`;
}

export function calculateDiscountPercent(originalPrice: number, discountPrice?: number): number {
  if (!discountPrice || discountPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
}
