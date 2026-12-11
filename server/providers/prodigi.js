// Prodigi print API v4 adapter (https://www.prodigi.com/print-api/docs/reference/).
//
// Prodigi prints flat and folded greeting cards; it does not die-cut pop-ups. This adapter sends
// the card artwork as a folded greeting card. Swap PRODIGI_SKU_* for a pop-up capable SKU or
// route pop-up orders to a die-cut partner (see README, "Print-on-demand").
import { CURRENCY, findProduct } from './catalog.js';

const BASE = {
  sandbox: 'https://api.sandbox.prodigi.com/v4.0',
  live: 'https://api.prodigi.com/v4.0',
};

const SHIPPING_METHOD = { standard: 'Standard', express: 'Express' };

export class ProdigiProvider {
  name = 'prodigi';

  constructor({ apiKey, env = 'sandbox', skus, assetUrl }) {
    if (!apiKey) throw new Error('PRODIGI_API_KEY is required');
    this.apiKey = apiKey;
    this.base = BASE[env];
    this.skus = skus; // { 'popcard-5x7': 'GLOBAL-GRE-...' }
    this.assetUrl = assetUrl; // (orderFileName) => public https URL Prodigi can download
  }

  sku(productId) {
    findProduct(productId);
    const sku = this.skus[productId];
    if (!sku) throw Object.assign(new Error(`No Prodigi SKU configured for ${productId}`), { status: 500 });
    return sku;
  }

  async call(path, body) {
    const res = await fetch(this.base + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'X-API-Key': this.apiKey, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(json.outcome || `Prodigi ${res.status}`), { status: 502, detail: json });
    return json;
  }

  async quote({ productId, quantity, shippingMethod, address }) {
    const json = await this.call('/quotes', {
      shippingMethod: SHIPPING_METHOD[shippingMethod] || 'Standard',
      destinationCountryCode: address?.countryCode || 'AU',
      currencyCode: CURRENCY,
      items: [{ sku: this.sku(productId), copies: quantity, assets: [{ printArea: 'default' }] }],
    });
    const q = json.quotes?.[0];
    const items = Number(q?.costSummary?.items?.amount ?? 0);
    const shipping = Number(q?.costSummary?.shipping?.amount ?? 0);
    return { provider: this.name, currency: q?.costSummary?.totalCost?.currency || CURRENCY, items, shipping, total: items + shipping };
  }

  async createOrder({ productId, quantity, shippingMethod, address, files, reference }) {
    const json = await this.call('/orders', {
      merchantReference: reference,
      shippingMethod: SHIPPING_METHOD[shippingMethod] || 'Standard',
      recipient: {
        name: address.name,
        email: address.email,
        address: {
          line1: address.line1,
          line2: address.line2 || undefined,
          postalOrZipCode: address.postcode,
          countryCode: address.countryCode,
          townOrCity: address.city,
          stateOrCounty: address.state,
        },
      },
      items: [
        {
          sku: this.sku(productId),
          copies: quantity,
          sizing: 'fillPrintArea',
          assets: [{ printArea: 'default', url: this.assetUrl(files.outside) }],
        },
        // Kit parts: the pop-up cut sheet and the assembly guide, each a flat print, one per card.
        // Only sent when a flat-print SKU is configured (PRODIGI_SKU_SHEET).
        ...(this.skus.sheet
          ? ['popups', 'instructions']
              .filter((k) => files[k])
              .map((k) => ({
                sku: this.skus.sheet,
                copies: quantity,
                sizing: 'fillPrintArea',
                assets: [{ printArea: 'default', url: this.assetUrl(files[k]) }],
              }))
          : []),
      ],
    });
    return { id: json.order?.id, status: json.order?.status?.stage || 'InProgress' };
  }

  async getOrder(id) {
    const json = await this.call(`/orders/${encodeURIComponent(id)}`);
    return { id, status: json.order?.status?.stage };
  }
}
