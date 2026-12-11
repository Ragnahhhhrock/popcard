import './style.css';
import { CardScene } from './cardScene.js';
import { designFromOccasion, OCCASIONS } from './templates.js';
import { renderFace } from './textures.js';
import { buildDesignPdf } from './download.js';
import { priceLabel } from './pricing.js';
import { track, trackOnce, ITEM, VALUE } from './analytics.js';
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
    track('select_content', { content_type: 'template', item_id: key });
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
    track('chat_prompt', { turn: transcript.filter((t) => t.role === 'user').length + 1 });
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
      track('photo_added');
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
  angle.addEventListener('input', () => { trackOnce('preview_turn'); setPlay(false); view.setAngle(+angle.value); });
  $('openBtn').addEventListener('click', () => { setPlay(false); angle.value = 95; view.setAngle(95); });
  $('closeBtn').addEventListener('click', () => { setPlay(false); angle.value = 0; view.setAngle(0); });
  $('playBtn').addEventListener('click', () => { trackOnce('preview_animate'); setPlay(!view.playing); });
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

  // ---------- buy and download ----------

  const dialog = $('checkout');
  const PAID = 'popcard:paid'; // { session, hash } for the design that was paid for
  const PENDING = 'popcard:pending'; // design (with cover photo) kept across the Stripe redirect
  $('priceTag').textContent = priceLabel();
  $('placeOrder').textContent = `Pay ${priceLabel()} and download`;
  $('orderBtn').textContent = 'Download PDF';

  const hashOf = (d) => {
    const { coverPhoto, ...rest } = d;
    const s = JSON.stringify({ ...rest, photo: coverPhoto ? `${coverPhoto.naturalWidth}x${coverPhoto.naturalHeight}` : '' });
    let x = 5381;
    for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0;
    return String(x);
  };

  function photoToDataUrl(img) {
    const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  }

  function stashDesign() {
    const { coverPhoto, ...rest } = design;
    const data = { design: rest, photo: null, hash: hashOf(design) };
    try { if (coverPhoto) data.photo = photoToDataUrl(coverPhoto); } catch { /* skip photo */ }
    try { sessionStorage.setItem(PENDING, JSON.stringify(data)); } catch {
      data.photo = null;
      try { sessionStorage.setItem(PENDING, JSON.stringify(data)); } catch { /* storage full: design still in localStorage */ }
    }
  }

  function savePdf() {
    const blob = buildDesignPdf(design);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'popcard-pop-out-card.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  const readPaid = () => { try { return JSON.parse(localStorage.getItem(PAID) || 'null'); } catch { return null; } };

  async function isPaid(session) {
    const r = await fetch(`/api/verify?session=${encodeURIComponent(session)}`);
    return r.ok && (await r.json()).paid === true;
  }

  function openDialog(done) {
    if (!done) track('view_item', { currency: 'AUD', value: VALUE, items: [ITEM] });
    setPlay(false);
    view.setAngle(95, false);
    requestAnimationFrame(() => { $('orderPreview').src = view.snapshot(); });
    $('checkoutForm').hidden = done;
    $('confirmation').hidden = !done;
    $('orderError').textContent = '';
    if (!dialog.open) dialog.showModal();
  }

  $('orderBtn').addEventListener('click', () => openDialog(false));

  $('checkoutForm').addEventListener('submit', async (e) => {
    if (e.submitter?.value === 'cancel') return;
    e.preventDefault();
    const btn = $('placeOrder');
    btn.disabled = true;
    $('orderError').textContent = '';
    try {
      const paid = readPaid();
      if (paid && paid.hash === hashOf(design) && (await isPaid(paid.session))) {
        track('pdf_download', { method: 'redownload' });
        savePdf();
        $('checkoutForm').hidden = true;
        $('confirmation').hidden = false;
        return;
      }
      stashDesign();
      track('begin_checkout', { currency: 'AUD', value: VALUE, items: [ITEM] });
      const res = await fetch('/api/checkout', { method: 'POST' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) throw new Error(body.error || 'Could not start the payment. Please try again.');
      location.href = body.url;
    } catch (err) {
      track('checkout_error');
      $('orderError').textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });

  $('downloadAgain').addEventListener('click', () => { track('pdf_download', { method: 'download_again' }); savePdf(); });
  $('doneBtn').addEventListener('click', () => dialog.close());

  // Back from Stripe: restore the design, check the payment with the server, then download.
  async function handleReturn() {
    const params = new URLSearchParams(location.search);
    const session = params.get('paid');
    if (!session && !params.has('cancelled')) return;
    history.replaceState(null, '', location.pathname);
    showApp();
    if (!session) { track('checkout_cancelled'); return; }
    try {
      const pending = JSON.parse(sessionStorage.getItem(PENDING) || 'null');
      if (pending) {
        Object.assign(design, pending.design, { coverPhoto: null });
        if (pending.photo) {
          const img = new Image();
          await new Promise((ok) => { img.onload = ok; img.onerror = ok; img.src = pending.photo; });
          if (img.naturalWidth) design.coverPhoto = img;
        }
        refresh();
      }
      if (!(await isPaid(session))) { openDialog(false); $('orderError').textContent = 'We could not confirm that payment yet. If you were charged, email hello@popcard.art.'; return; }
      const firstTime = readPaid()?.session !== session;
      localStorage.setItem(PAID, JSON.stringify({ session, hash: hashOf(design) }));
      if (firstTime) track('purchase', { transaction_id: session, currency: 'AUD', value: VALUE, items: [ITEM] });
      track('pdf_download', { method: 'after_purchase' });
      sessionStorage.removeItem(PENDING);
      openDialog(true);
      savePdf();
    } catch {
      openDialog(false);
      $('orderError').textContent = 'Something went wrong confirming your payment. If you were charged, email hello@popcard.art.';
    }
  }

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
  $('homeStart').addEventListener('click', () => { track('start_design', { source: 'header' }); showApp(); $('input').focus(); });
  $('ctaStart').addEventListener('click', () => { track('start_design', { source: 'footer_cta' }); showApp(); $('input').focus(); });
  $('homeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('homePrompt').value.trim();
    track('start_design', { source: 'hero_prompt', has_prompt: !!v });
    showApp();
    if (v) send(v);
  });
  $('homeChips').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    track('start_design', { source: 'hero_chip' });
    showApp();
    send(b.textContent);
  });
  $('ticker').innerHTML = Object.values(OCCASIONS).map((o) => `<span>${o.label}</span>`).join('');
  $('homeGrid').innerHTML = Object.entries(OCCASIONS).map(([k, o]) =>
    `<button class="hcard" data-k="${k}" style="background:${o.colors.paper}"><span class="dot" style="background:${o.colors.accent}"></span><b>${o.label}</b><small>Pop-out card</small></button>`).join('');
  $('homeGrid').addEventListener('click', (e) => {
    const b = e.target.closest('.hcard');
    if (b) { track('start_design', { source: 'home_template' }); showApp(); applyTemplate(b.dataset.k); }
  });

  initDemo(() => { track('start_design', { source: 'demo_cta' }); showApp(); $('input').focus(); });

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
  handleReturn();
}
