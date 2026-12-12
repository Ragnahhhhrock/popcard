// Thin wrapper over GA4 (gtag is loaded in index.html). Never throws and never sends card text or photos.
// Event names follow GA4's recommended events where one fits (select_content, view_item, begin_checkout, purchase).
import { DONATION_CENTS } from './pricing.js';

export const track = (name, params = {}) => {
  try { if (typeof window.gtag === 'function') window.gtag('event', name, { transport_type: 'beacon', ...params }); } catch { /* ignore */ }
};
const seen = new Set();
export const trackOnce = (name, params) => { if (!seen.has(name)) { seen.add(name); track(name, params); } };

export const VALUE = DONATION_CENTS / 100;
export const ITEM = { item_id: 'popcard-coffee', item_name: 'Buy me a coffee (tip)', price: VALUE, quantity: 1 };
