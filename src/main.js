import './style.css';
import { CardScene } from './cardScene.js';
import { designFromOccasion, OCCASIONS } from './templates.js';
import { renderFace } from './textures.js';
import { buildDesignPdf } from './download.js';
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

  // ---------- free download + optional coffee tip ----------

  const dialog = $('checkout');
  $('orderBtn').textContent = 'Download PDF';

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

  function openDialog(done) {
    if (!done) track('view_item', { item_id: 'popcard-design-pdf', value: 0, currency: 'AUD' });
    setPlay(false);
    view.setAngle(95, false);
    requestAnimationFrame(() => { $('orderPreview').src = view.snapshot(); });
    $('checkoutForm').hidden = done;
    $('confirmation').hidden = !done;
    $('orderError').textContent = '';
    $('coffeeError').textContent = '';
    if (!dialog.open) dialog.showModal();
  }

  $('orderBtn').addEventListener('click', () => openDialog(false));

  $('checkoutForm').addEventListener('submit', (e) => {
    if (e.submitter?.value === 'cancel') return;
    e.preventDefault();
    try {
      savePdf();
      track('pdf_download', { method: 'free' });
      $('checkoutForm').hidden = true;
      $('confirmation').hidden = false;
    } catch {
      $('orderError').textContent = 'Sorry, we could not build the PDF. Please try again.';
    }
  });

  $('downloadAgain').addEventListener('click', () => { track('pdf_download', { method: 'download_again' }); savePdf(); });
  $('doneBtn').addEventListener('click', () => dialog.close());

  async function coffee(source, errEl) {
    track('begin_checkout', { currency: 'AUD', value: VALUE, items: [ITEM], source });
    try {
      const res = await fetch('/api/donate', { method: 'POST' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) throw new Error(body.error || 'Could not start the payment. Please try again.');
      location.href = body.url;
    } catch (err) {
      track('checkout_error', { source });
      if (errEl) errEl.textContent = err.message; else alert(err.message);
    }
  }
  $('coffeeBtn').addEventListener('click', () => coffee('footer'));
  $('coffeeBtn2').addEventListener('click', () => coffee('dialog', $('coffeeError')));

  // Back from Stripe after a tip: ask the server whether it was paid, then say thanks.
  async function handleReturn() {
    const session = new URLSearchParams(location.search).get('thanks');
    if (!session) return;
    history.replaceState(null, '', location.pathname);
    try {
      const r = await fetch(`/api/verify?session=${encodeURIComponent(session)}`);
      if (r.ok && (await r.json()).paid === true) {
        track('purchase', { transaction_id: session, currency: 'AUD', value: VALUE, items: [ITEM] });
        const t = document.createElement('div');
        t.className = 'thanks-toast';
        t.textContent = '☕ Thank you so much! That really helps.';
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 6000);
      }
    } catch { /* thanks is a nicety; ignore failures */ }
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

  $('explainerVideo').addEventListener('play', () => trackOnce('video_play', { video_title: 'How PopCard works' }));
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
