import './style.css';
import { CardScene } from './cardScene.js';
import { designFromOccasion, OCCASIONS } from './templates.js';
import { renderFace } from './textures.js';
import { makePrintFiles } from './printExport.js';
import { getProducts, getQuote, placeOrder } from './order/client.js';
import { Designer } from './chat.js';
import { initDemo } from './demo.js';

{
  const $ = (id) => document.getElementById(id);
  const view = new CardScene($('viewport'));
  const design = designFromOccasion('birthday');
  const STORE = 'popcard:v1';
  const GREETING = 'Hi! Tell me about the card you want to make: who it’s for, the occasion, and anything they love. I’ll design it and you can keep refining it here.';

  // ---------- design state ----------

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (saved?.design) Object.assign(design, saved.design, { coverPhoto: null });
      return saved?.log || [];
    } catch { return []; }
  }
  function persist() {
    try {
      const { coverPhoto, ...d } = design;
      localStorage.setItem(STORE, JSON.stringify({ design: d, log: transcript.slice(-40) }));
    } catch { /* storage unavailable: fine */ }
  }

  let pending = 0;
  function refresh() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      view.setDesign(design);
      syncText();
      markTemplate();
      persist();
    });
  }


  // ---------- tabs ----------

  const TABS = { chat: ['tabChat', 'paneChat'], text: ['tabText', 'paneText'] };
  function showTab(name) {
    for (const [k, [t, p]] of Object.entries(TABS)) {
      $(t).setAttribute('aria-selected', String(k === name));
      $(p).hidden = k !== name;
    }
    if (name === 'chat') $('input').focus({ preventScroll: true });
  }
  for (const [k, [t]] of Object.entries(TABS)) $(t).addEventListener('click', () => showTab(k));

  // ---------- templates ----------

  let galleryBuilt = false;
  function buildGallery() {
    if (galleryBuilt) return;
    galleryBuilt = true;
    const tmp = document.createElement('canvas');
    $('gallery').innerHTML = Object.entries(OCCASIONS).map(([k, o]) =>
      `<button type="button" class="tpl" data-k="${k}"><span class="thumb"><canvas width="280" height="200"></canvas></span><span class="lbl">${o.label}</span></button>`).join('');
    for (const btn of $('gallery').querySelectorAll('.tpl')) {
      const d = designFromOccasion(btn.dataset.k);
      renderFace('cover', d, tmp);
      btn.querySelector('canvas').getContext('2d').drawImage(tmp, 0, 0, 280, 200);
    }
    markTemplate();
  }
  function markTemplate() {
    for (const b of $('gallery').querySelectorAll('.tpl')) b.classList.toggle('on', b.dataset.k === design.occasion);
  }
  $('gallery').addEventListener('click', (e) => {
    const b = e.target.closest('.tpl');
    if (b) applyTemplate(b.dataset.k);
  });
  function applyTemplate(key) {
    const { coverPhoto, signature } = design;
    Object.assign(design, designFromOccasion(key), { coverPhoto });
    if (signature && signature !== 'Your name') design.signature = signature;
    const label = OCCASIONS[key].label;
    addMsg('note', `Loaded the "${label}" template. Change the words in Edit text, or ask me for tweaks.`);
    designer.history.push({ role: 'assistant', content: `(The person loaded the "${label}" template.)` });
    showApp();
    refresh();
    replayOpen();
    showTab('text');
  }

  // ---------- text fields ----------

  const FIELDS = ['coverTitle', 'coverSubtitle', 'message', 'signoff', 'signature'];
  function syncText() {
    for (const f of FIELDS) {
      const el = $(`f_${f}`);
      if (document.activeElement !== el && el.value !== design[f]) el.value = design[f];
    }
  }
  for (const f of FIELDS) {
    $(`f_${f}`).addEventListener('input', (e) => { design[f] = e.target.value; refresh(); });
  }
  $('paneText').addEventListener('focusin', (e) => {
    if (e.target.id === 'f_coverTitle' || e.target.id === 'f_coverSubtitle') peekCover();
    else if (e.target.id.startsWith('f_')) { clearTimeout(timer); view.setAngle(95); angle.value = 95; }
  });
  $('paneText').addEventListener('submit', (e) => e.preventDefault());

  // ---------- chat ----------

  const log = $('log');
  const transcript = [];
  const designer = new Designer({
    getDesign: () => design,
    onChange: (changed) => {
      refresh();
      if (changed.some((c) => ['coverTitle', 'coverSubtitle', 'pattern'].includes(c)) && !changed.includes('message')) peekCover();
      else replayOpen();
    },
  });

  function addMsg(role, text) {
    const el = document.createElement('div');
    el.className = `msg ${role}`;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    if (role !== 'pending') transcript.push({ role, text });
    return el;
  }

  const STARTERS = [
    'A birthday card for my mum who loves gardening',
    'Christmas card for the whole family, cosy and red',
    'Get well soon card for a friend after surgery',
    'A thank-you card for my kid’s teacher with sunflowers',
  ];
  $('chips').innerHTML = STARTERS.map((s, i) => `<button type="button" data-i="${i}">${s}</button>`).join('');
  $('chips').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) send(STARTERS[+b.dataset.i]);
  });

  let busy = false;
  async function send(text) {
    text = text.trim();
    if (!text || busy) return;
    busy = true;
    $('sendBtn').disabled = true;
    $('chips').hidden = true;
    addMsg('user', text);
    const bubble = addMsg('pending', 'Designing…');
    try {
      const reply = await designer.send(text, {
        onText: ({ text: t }) => { bubble.textContent = t; log.scrollTop = log.scrollHeight; },
      });
      bubble.className = 'msg assistant';
      bubble.textContent = reply;
      transcript.push({ role: 'assistant', text: reply });
      persist();
    } finally {
      busy = false;
      $('sendBtn').disabled = false;
      $('input').focus();
    }
  }

  const input = $('input');
  const grow = () => { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 140)}px`; };
  input.addEventListener('input', grow);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('composer').requestSubmit(); }
  });
  $('composer').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = '';
    grow();
    send(v);
  });

  $('coverPhoto').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      design.coverPhoto = img;
      refresh();
      peekCover();
      addMsg('note', 'Added your photo to the cover.');
      designer.history.push({ role: 'assistant', content: '(The person added a photo to the cover.)' });
    };
    img.src = URL.createObjectURL(file);
  });

  // ---------- 3D controls ----------

  const angle = $('angle');
  const setPlay = (on) => { view.play(on); $('playBtn').textContent = on ? '❚❚ Pause' : '▶ Animate'; };
  angle.addEventListener('input', () => { setPlay(false); view.setAngle(+angle.value); });
  $('openBtn').addEventListener('click', () => { setPlay(false); angle.value = 95; view.setAngle(95); });
  $('closeBtn').addEventListener('click', () => { setPlay(false); angle.value = 0; view.setAngle(0); });
  $('playBtn').addEventListener('click', () => setPlay(!view.playing));
  view.onAngle = (a) => { angle.value = a; };

  let timer = 0;
  function replayOpen() {
    setPlay(false);
    clearTimeout(timer);
    view.setAngle(0);
    angle.value = 0;
    timer = setTimeout(() => { view.setAngle(95); angle.value = 95; }, 700);
  }
  function peekCover() {
    setPlay(false);
    clearTimeout(timer);
    view.setAngle(0);
    angle.value = 0;
  }

  // ---------- checkout ----------

  const dialog = $('checkout');
  const form = $('checkoutForm');
  let catalog;
  let quoteSeq = 0;

  function fillProducts() {
    const list = catalog.products;
    $('product').innerHTML = list.map((p) => `<option value="${p.id}">${p.name} · $${p.basePrice.toFixed(2)}</option>`).join('');
  }

  $('orderBtn').addEventListener('click', async () => {
    setPlay(false);
    view.setAngle(95, false);
    requestAnimationFrame(() => { $('orderPreview').src = view.snapshot(); });
    form.hidden = false;
    $('confirmation').hidden = true;
    $('orderError').textContent = '';
    dialog.showModal();
    if (!catalog) {
      catalog = await getProducts();
      $('shipping').innerHTML = Object.entries(catalog.shipping).map(([k, s]) => `<option value="${k}">${s.label}</option>`).join('');
      $('providerName').textContent = catalog.provider;
    }
    fillProducts();
    updateQuote();
  });

  function orderFields() {
    const { name, email, line1, city, state, postcode, countryCode } = Object.fromEntries(new FormData(form));
    return {
      productId: $('product').value,
      quantity: Number($('quantity').value),
      shippingMethod: $('shipping').value,
      address: { name, email, line1, city, state, postcode, countryCode },
    };
  }

  async function updateQuote() {
    const seq = ++quoteSeq;
    const box = $('quote');
    try {
      const q = await getQuote(orderFields());
      if (seq !== quoteSeq) return;
      const money = (n) => `$${n.toFixed(2)} ${q.currency}`;
      box.innerHTML = `
        <div class="line"><span>Cards</span><span>${money(q.items)}</span></div>
        <div class="line"><span>Shipping</span><span>${money(q.shipping)}</span></div>
        <div class="line total"><span>Total</span><span>${money(q.total)}</span></div>`;
    } catch (e) {
      if (seq === quoteSeq) box.textContent = e.message;
    }
  }
  for (const id of ['product', 'quantity', 'shipping', 'country']) $(id).addEventListener('change', updateQuote);

  form.addEventListener('submit', async (e) => {
    if (e.submitter?.value === 'cancel') return;
    e.preventDefault();
    if (!form.reportValidity()) return;
    const btn = $('placeOrder');
    btn.disabled = true;
    btn.textContent = 'Sending to the printer…';
    $('orderError').textContent = '';
    try {
      const files = makePrintFiles(design);
      const { coverPhoto, ...rest } = design;
      const res = await placeOrder({
        ...orderFields(),
        design: { ...rest, hasCoverPhoto: !!coverPhoto },
        files: Object.fromEntries(Object.entries(files).map(([k, c]) => [k, c.toDataURL('image/png')])),
      });
      if (res.checkoutUrl) { location.href = res.checkoutUrl; return; }
      $('orderId').textContent = res.id;
      $('orderStatus').textContent = String(res.status).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
      form.hidden = true;
      $('confirmation').hidden = false;
    } catch (err) {
      $('orderError').textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Place order';
    }
  });
  $('doneBtn').addEventListener('click', () => dialog.close());

  $('newBtn').addEventListener('click', () => {
    Object.assign(design, designFromOccasion('birthday'));
    log.innerHTML = '';
    transcript.length = 0;
    designer.history.length = 0;
    $('chips').hidden = false;
    addMsg('assistant', GREETING);
    refresh();
    replayOpen();
  });

  // ---------- homepage ----------

  const home = $('home');
  const appEl = $('app');
  function showApp() {
    if (!appEl.hidden) return;
    home.hidden = true;
    appEl.hidden = false;
    document.body.classList.add('in-app');
    window.scrollTo(0, 0);
    replayOpen();
  }
  function showHome() {
    appEl.hidden = true;
    home.hidden = false;
    document.body.classList.remove('in-app');
  }
  $('homeBtn').addEventListener('click', showHome);
  $('homeStart').addEventListener('click', () => { showApp(); $('input').focus(); });
  $('ctaStart').addEventListener('click', () => { showApp(); $('input').focus(); });
  $('homeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('homePrompt').value.trim();
    showApp();
    if (v) send(v);
  });
  $('homeChips').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    showApp();
    send(b.textContent);
  });
  $('ticker').innerHTML = Object.values(OCCASIONS).map((o) => `<span>${o.label}</span>`).join('');
  $('homeGrid').innerHTML = Object.entries(OCCASIONS).map(([k, o]) =>
    `<button class="hcard" data-k="${k}" style="background:${o.colors.paper}"><span class="dot" style="background:${o.colors.accent}"></span><b>${o.label}</b><small>Pop-out card</small></button>`).join('');
  $('homeGrid').addEventListener('click', (e) => {
    const b = e.target.closest('.hcard');
    if (b) { showApp(); applyTemplate(b.dataset.k); }
  });

  initDemo(() => { showApp(); $('input').focus(); });

  // ---------- start ----------

  const previous = restore();
  if (previous.length) {
    for (const m of previous) addMsg(m.role, m.text);
    for (const m of previous) if (m.role === 'user' || m.role === 'assistant') designer.history.push({ role: m.role, content: m.text });
    $('chips').hidden = true;
  } else {
    addMsg('assistant', GREETING);
  }
  buildGallery();
  syncText();
  view.setDesign(design);
  view.setAngle(0, false);
  if (previous.some((m) => m.role === 'user')) showApp();
  setTimeout(() => view.setAngle(95), 500);
}
