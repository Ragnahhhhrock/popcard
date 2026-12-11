// Minimal API server: quotes, orders, and hosting of print files for the provider to fetch.
// No dependencies, so it runs anywhere Node 20+ runs.
import { createServer } from 'node:http';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createProvider } from './providers/index.js';
import { PRODUCTS, SHIPPING, CURRENCY } from './providers/catalog.js';

const PORT = Number(process.env.PORT || 8787);
const FILES = join(process.cwd(), 'server', 'files');
const provider = createProvider();
await mkdir(FILES, { recursive: true });

const REQUIRED_ADDRESS = ['name', 'email', 'line1', 'city', 'postcode', 'countryCode'];

async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 40 * 1024 * 1024) throw Object.assign(new Error('Payload too large'), { status: 413 });
    chunks.push(c);
  }
  return JSON.parse(Buffer.concat(chunks).toString() || '{}');
}

function validate(o, { needAddress }) {
  const q = Number(o.quantity);
  if (!Number.isInteger(q) || q < 1 || q > 500) throw Object.assign(new Error('Quantity must be 1–500'), { status: 400 });
  if (needAddress) {
    const missing = REQUIRED_ADDRESS.filter((k) => !String(o.address?.[k] || '').trim());
    if (missing.length) throw Object.assign(new Error(`Missing address fields: ${missing.join(', ')}`), { status: 400 });
  }
  return { productId: o.productId, quantity: q, shippingMethod: o.shippingMethod || 'standard', address: o.address || {} };
}

async function saveDataUrl(dataUrl) {
  const m = /^data:image\/png;base64,(.+)$/.exec(dataUrl || '');
  if (!m) throw Object.assign(new Error('Print files must be PNG data URLs'), { status: 400 });
  const name = `${randomUUID()}.png`;
  await writeFile(join(FILES, name), Buffer.from(m[1], 'base64'));
  return name;
}

const routes = {
  'GET /api/products': async () => ({ products: PRODUCTS, shipping: SHIPPING, currency: CURRENCY, provider: provider.name }),
  'POST /api/quote': async (req) => provider.quote(validate(await body(req), { needAddress: false })),
  'POST /api/orders': async (req) => {
    const raw = await body(req);
    const order = validate(raw, { needAddress: true });
    const files = {};
    for (const k of ['outside', 'inside', 'popups']) if (raw.files?.[k]) files[k] = await saveDataUrl(raw.files[k]);
    const reference = `PC-${Date.now().toString(36).toUpperCase()}`;
    return provider.createOrder({ ...order, files, reference, design: raw.design });
  },
};

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'GET' && url.pathname.startsWith('/files/')) {
      const data = await readFile(join(FILES, basename(url.pathname)));
      res.writeHead(200, { 'Content-Type': 'image/png' });
      return res.end(data);
    }
    const orderMatch = /^\/api\/orders\/([\w-]+)$/.exec(url.pathname);
    const handler = orderMatch && req.method === 'GET'
      ? () => provider.getOrder(orderMatch[1])
      : routes[`${req.method} ${url.pathname}`];
    if (!handler) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Not found' }));
    }
    const result = await handler(req);
    res.writeHead(result ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result ?? { error: 'Not found' }));
  } catch (e) {
    res.writeHead(e.status || (e.code === 'ENOENT' ? 404 : 500), { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: e.message }));
  }
}).listen(PORT, () => console.log(`PopCard API on http://localhost:${PORT} using ${provider.name} provider`));
