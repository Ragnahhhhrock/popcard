// Cloudflare Worker. Static files are served by the assets binding; this only runs for /api/*.
// POST /api/orders creates a Stripe Checkout Session. It is OFF until STRIPE_SECRET_KEY is set
// as a Worker secret; until then it answers 404 and the app uses its simulated order flow.
import { PRODUCTS, SHIPPING, CURRENCY, findProduct } from '../server/providers/catalog.js';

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
    // Anything else under /api falls through to the static 404, which the app treats as "use the simulated flow".
    return env.ASSETS.fetch(req);
  },
};
