// Talks to the PopCard API. When no API server is running (e.g. a static deploy of the
// prototype), it falls back to the same mock provider in the browser so the flow still works.
import { MockProvider } from '../../server/providers/mock.js';
import { PRODUCTS, SHIPPING, CURRENCY } from '../../server/providers/catalog.js';

let offline = null;

async function api(path, body) {
  if (!offline) {
    try {
      const res = await fetch(path, {
        method: body ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      });
      if (res.status !== 404 && (res.headers.get('content-type') || '').includes('json')) {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
        return json;
      }
    } catch (e) {
      if (!(e instanceof TypeError)) throw e; // real API error: surface it
    }
    offline = new MockProvider();
    console.info('[PopCard] API not reachable, using in-browser mock print provider');
  }
  if (path === '/api/products') return { products: PRODUCTS, shipping: SHIPPING, currency: CURRENCY, provider: 'our print partner (simulated)' };
  if (path === '/api/quote') return offline.quote(body);
  if (path === '/api/orders') return offline.createOrder(body);
  throw new Error(`Unknown path ${path}`);
}

export const getProducts = () => api('/api/products');
export const getQuote = (order) => api('/api/quote', order);
export const placeOrder = (order) => api('/api/orders', order);
