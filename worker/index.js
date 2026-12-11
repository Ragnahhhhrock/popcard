// Cloudflare Worker. Static files are served by the assets binding; this only runs for /api/*.
// Order flow (all OFF until STRIPE_SECRET_KEY is set; until then /api/* answers 404 and the app
// uses its simulated order flow):
//   POST /api/orders          saves print files + order to R2, creates a Stripe Checkout Session
//   POST /api/stripe-webhook  on payment, sends the order to Prodigi (needs PRODIGI_API_KEY)
//   GET  /files/<name>        serves print files from R2 so Prodigi can download them
import { SHIPPING, CURRENCY, findProduct } from '../server/providers/catalog.js';
import { ProdigiProvider } from '../server/providers/prodigi.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

const ADDRESS = ['name', 'email', 'line1', 'city', 'postcode', 'countryCode'];

async function createCheckout(req, env) {
  const o = await req.json();
  const qty = Number(o.quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 500) return json({ error: 'Quantity must be 1–500' }, 400);
  const missing = ADDRESS.filter((k) => !String(o.address?.[k] || '').trim());
  if (missing.length) return json({ error: `Missing address fields: ${missing.join(', ')}` }, 400);
  const product = findProduct(o.productId);
  const ship = SHIPPING[o.shippingMethod] || SHIPPING.standard;
  const intl = o.address.countryCode !== 'AU';
  const shipping = +(intl ? ship.price * 1.8 : ship.price).toFixed(2);
  const reference = `PC-${Date.now().toString(36).toUpperCase()}`;
  const origin = new URL(req.url).origin;
  const files = {};
  for (const k of ['outside', 'inside', 'popups', 'instructions']) {
    const m = /^data:image\/png;base64,(.+)$/.exec(o.files?.[k] || '');
    if (!m) continue;
    const name = `${crypto.randomUUID()}.png`;
    await env.ORDERS.put(`files/${name}`, Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0)), { httpMetadata: { contentType: 'image/png' } });
    files[k] = name;
  }
  if (!files.outside) return json({ error: 'Print files missing' }, 400);
  await env.ORDERS.put(`orders/${reference}.json`, JSON.stringify({
    reference, productId: product.id, quantity: qty, shippingMethod: o.shippingMethod || 'standard', address: o.address, files,
  }));

  const f = new URLSearchParams({
    mode: 'payment',
    customer_email: o.address.email,
    client_reference_id: reference,
    success_url: `${origin}/?order=${reference}`,
    cancel_url: `${origin}/`,
    'line_items[0][quantity]': String(qty),
    'line_items[0][price_data][currency]': CURRENCY.toLowerCase(),
    'line_items[0][price_data][unit_amount]': String(Math.round(product.basePrice * 100)),
    'line_items[0][price_data][product_data][name]': product.name,
    'line_items[1][quantity]': '1',
    'line_items[1][price_data][currency]': CURRENCY.toLowerCase(),
    'line_items[1][price_data][unit_amount]': String(Math.round(shipping * 100)),
    'line_items[1][price_data][product_data][name]': `Shipping: ${ship.label}`,
    'metadata[reference]': reference,
    'metadata[productId]': product.id,
    'metadata[quantity]': String(qty),
    'metadata[shippingMethod]': o.shippingMethod || 'standard',
    'metadata[ship_to]': JSON.stringify(o.address).slice(0, 480),
  });
  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: f,
  });
  const session = await res.json();
  if (!res.ok) return json({ error: session.error?.message || 'Payment provider error' }, 502);
  return json({ id: reference, status: 'AwaitingPayment', checkoutUrl: session.url });
}

async function verifyStripe(raw, header, secret) {
  const parts = Object.fromEntries((header || '').split(',').map((p) => p.split('=')));
  if (!parts.t || !parts.v1 || Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${parts.t}.${raw}`));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return hex === parts.v1;
}

async function handleWebhook(req, env) {
  const raw = await req.text();
  if (!env.STRIPE_WEBHOOK_SECRET || !(await verifyStripe(raw, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET))) {
    return json({ error: 'Bad signature' }, 400);
  }
  const event = JSON.parse(raw);
  if (event.type !== 'checkout.session.completed') return json({ ok: true });
  const ref = event.data.object.metadata?.reference;
  const stored = ref && (await env.ORDERS.get(`orders/${ref}.json`));
  if (!stored) return json({ error: 'Unknown order' }, 404);
  const order = await stored.json();
  if (await env.ORDERS.head(`orders/${ref}.fulfilled`)) return json({ ok: true, duplicate: true });
  if (!env.PRODIGI_API_KEY) return json({ error: 'Printer not configured; order kept for manual fulfilment' }, 503); // Stripe retries
  const prodigi = new ProdigiProvider({
    apiKey: env.PRODIGI_API_KEY,
    env: env.PRODIGI_ENV || 'sandbox',
    skus: { 'popcard-5x7': env.PRODIGI_SKU_5X7, 'popcard-a5': env.PRODIGI_SKU_A5, sheet: env.PRODIGI_SKU_SHEET },
    assetUrl: (file) => `${new URL(req.url).origin}/files/${file}`,
  });
  const res = await prodigi.createOrder(order);
  await env.ORDERS.put(`orders/${ref}.fulfilled`, JSON.stringify(res));
  return json({ ok: true, prodigiOrder: res.id });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const { pathname } = url;
    if (url.hostname.startsWith('www.')) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }
    if (req.method === 'POST' && pathname === '/api/orders' && env.STRIPE_SECRET_KEY) {
      try { return await createCheckout(req, env); } catch (e) { return json({ error: e.message }, 400); }
    }
    if (env.STRIPE_SECRET_KEY && req.method === 'POST' && pathname === '/api/stripe-webhook') {
      try { return await handleWebhook(req, env); } catch (e) { return json({ error: e.message }, 500); }
    }
    if (req.method === 'GET' && /^\/files\/[\w-]+\.png$/.test(pathname)) {
      const obj = await env.ORDERS.get(`files${pathname.slice(6)}`);
      if (obj) return new Response(obj.body, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=3600' } });
    }
    // Anything else under /api falls through to the static 404, which the app treats as "use the simulated flow".
    return env.ASSETS.fetch(req);
  },
};
