// Single source of truth for the price (used by the page and the Worker). AUD, GST inclusive.
export const PRICE_CENTS = 595;
export const CURRENCY = 'aud';
export const PRODUCT_NAME = 'PopCard: pop-out card design (print-at-home PDF)';
export const priceLabel = () => `A$${(PRICE_CENTS / 100).toFixed(2)}`;
