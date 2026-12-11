// Cloudflare Worker. Static files come from the assets binding; this only handles /api/*.
//   POST /api/checkout   creates a Stripe Checkout Session for the design PDF
//   GET  /api/verify     ?session=cs_... -> { paid: true|false } (asks Stripe, never trusts the client)
// Needs the STRIPE_SECRET_KEY Worker secret. Until it is set the endpoints answer 503
// "Payments are not switched on yet" and the page shows that message.
import { PRICE_CENTS, CURRENCY, PRODUCT_NAME } from '../src/pricing.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const SESSION_ID = /^cs_(live|test)_[A-Za-z0-9]{10,200}$/;

async function stripe(env, path, init = {}) {
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, ...(init.headers || {}) },
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error?.message || 'Payment provider error'), { status: 502 });
  return data;
}

async function checkout(req, env) {
  const origin = new URL(req.url).origin;
  const body = new URLSearchParams({
    mode: 'payment',
    success_url: `${origin}/?paid={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/?cancelled=1`,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': CURRENCY,
    'line_items[0][price_data][unit_amount]': String(PRICE_CENTS),
    'line_items[0][price_data][product_data][name]': PRODUCT_NAME,
    'line_items[0][price_data][product_data][description]': 'A4 PDF: assembly guide, card artwork and pop-up pieces. For printing and making at home.',
    'metadata[product]': 'popcard-design',
  });
  const session = await stripe(env, '/checkout/sessions', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
  return json({ url: session.url });
}

async function verify(url, env) {
  const id = url.searchParams.get('session') || '';
  if (!SESSION_ID.test(id)) return json({ paid: false }, 400);
  const s = await stripe(env, `/checkout/sessions/${id}`);
  return json({ paid: s.payment_status === 'paid' && s.metadata?.product === 'popcard-design' });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.hostname.startsWith('www.')) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname.startsWith('/api/')) {
      if (!env.STRIPE_SECRET_KEY) return json({ error: 'Payments are not switched on yet. Please check back soon.' }, 503);
      try {
        if (req.method === 'POST' && url.pathname === '/api/checkout') return await checkout(req, env);
        if (req.method === 'GET' && url.pathname === '/api/verify') return await verify(url, env);
      } catch (e) {
        return json({ error: e.message }, e.status || 500);
      }
      return json({ error: 'Not found' }, 404);
    }
    return env.ASSETS.fetch(req);
  },
};
