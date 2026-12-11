// Thin wrapper over GA4 (gtag is loaded in index.html). Never throws and never sends card text or photos.
// Event names follow GA4's recommended events where one fits (select_content, view_item, begin_checkout, purchase).
export const track = (name, params = {}) => {
  try { if (typeof window.gtag === 'function') window.gtag('event', name, { transport_type: 'beacon', ...params }); } catch { /* ignore */ }
};
const seen = new Set();
export const trackOnce = (name, params) => { if (!seen.has(name)) { seen.add(name); track(name, params); } };

import { PRICE_CENTS } from './pricing.js';
export const VALUE = PRICE_CENTS / 100;
export const ITEM = { item_id: 'popcard-design-pdf', item_name: 'Pop-out card design (print-at-home PDF)', price: VALUE, quantity: 1 };
