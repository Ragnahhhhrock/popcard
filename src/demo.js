// Homepage demo: a scripted chat where each prompt rewrites the card's words and colours.
// Loops while on screen; holds a finished still frame when the browser prefers reduced motion.

const BOT = [
  'Done! A cake pop-out, balloons and a sweet message for Sam.',
  'Ha! Funnier message, coming up.',
  'Purple with stars, done. Looking good!',
];
const SCRIPT = [
  { prompt: 'A birthday card for Sam, who loves cake', title: 'Happy Birthday,\nSam!', l1: 'Hope your day is as sweet', l2: 'as your favourite cake.', sign: 'Love, Alex' },
  { prompt: 'Make it funnier', title: 'Happy Birthday,\nSam. Again.', l1: 'Another year older, still', l2: 'obsessed with cake. No judgement.', sign: 'Love, Alex' },
  { prompt: 'Now make it purple with stars', title: 'You’re a star,\nSam!', l1: 'Here’s to a birthday that', l2: 'sparkles brighter than the cake.', sign: 'Love, Alex', theme: true },
];
const CONFETTI = ['#ff6b6b', '#ffd23f', '#2b50ff', '#7ee0c3', '#ff8fc2', '#b9a7ff'];
const LOOP = 25500;

export function initDemo(onStart) {
  const demo = document.getElementById('demo');
  if (!demo) return;
  const $ = (id) => document.getElementById(id);
  const log = $('dLog'), typing = $('dTyping'), title = $('dTitle'), cover = $('dCover'), empty = $('dEmpty');
  const l1 = $('dL1'), l2 = $('dL2'), sign = $('dSign'), toast = $('dToast'), conf = $('dConf'), cta = $('dCta'), prog = $('demoProg');
  const hl = demo.querySelector('.hl');
  const steps = [...document.querySelectorAll('.step')];
  let timers = [];
  let running = false;

  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const setStep = (i) => steps.forEach((s, j) => s.classList.toggle('on', j === i));
  const flash = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };
  const typeText = (set, text, start, per) => { for (let k = 0; k <= text.length; k++) at(start + k * per, () => set(text.slice(0, k))); };
  function bubble(kind, text) {
    const b = document.createElement('div');
    b.className = `bub ${kind}`;
    if (kind === 'dots') b.innerHTML = '<i></i><i></i><i></i>';
    else b.textContent = text;
    log.appendChild(b);
    while (log.children.length > 4) log.firstChild.remove();
    return b;
  }
  function setCard(step, tTitle, tMsg, fast) {
    const per = fast ? 18 : 26;
    typeText((v) => { title.textContent = v; }, step.title, tTitle, per + 8);
    flash(cover, 'flash');
    at(tMsg, () => { flash(hl, 'flash'); l1.textContent = ''; l2.textContent = ''; sign.textContent = ''; });
    typeText((v) => { l1.textContent = v; }, step.l1, tMsg + 50, per);
    typeText((v) => { l2.textContent = v; }, step.l2, tMsg + 50 + step.l1.length * per, per);
    at(tMsg + 100 + (step.l1.length + step.l2.length) * per, () => { sign.textContent = step.sign; });
  }
  function burst() {
    conf.innerHTML = '';
    for (let k = 0; k < 44; k++) {
      const i = document.createElement('i');
      const ang = Math.random() * Math.PI * 2, dist = 140 + Math.random() * 240;
      i.style.cssText = `background:${CONFETTI[k % CONFETTI.length]};--dx:${Math.cos(ang) * dist}px;--dy:${Math.sin(ang) * dist - 60}px;--rot:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 0.15}s`;
      conf.appendChild(i);
    }
    at(2000, () => { conf.innerHTML = ''; });
  }
  function reset() {
    demo.classList.remove('open', 't1', 'stars-on');
    log.innerHTML = '';
    typing.textContent = '';
    title.textContent = ''; l1.textContent = ''; l2.textContent = ''; sign.textContent = '';
    cover.classList.remove('on', 'flash');
    empty.classList.remove('off');
    toast.classList.remove('on');
    cta.classList.remove('on');
    conf.innerHTML = '';
  }

  function run() {
    stop();
    reset();
    setStep(0);
    prog.style.transition = 'none';
    prog.style.width = '0';
    void prog.offsetWidth;
    prog.style.transition = `width ${LOOP / 1000 - 0.3}s linear`;
    prog.style.width = '100%';

    let t = 700;
    SCRIPT.forEach((step, i) => {
      const send = t + step.prompt.length * 42 + 350;
      setStep0(t, 0);
      typeText((v) => { typing.textContent = v; }, step.prompt, t, 42);
      at(send, () => { typing.textContent = ''; bubble('user', step.prompt); });
      let dots;
      at(send + 350, () => { dots = bubble('dots'); });
      at(send + 1150, () => { if (dots) dots.remove(); bubble('bot', BOT[i]); });
      const apply = send + 1350;
      at(apply, () => {
        setStep(1);
        empty.classList.add('off');
        if (step.theme) { demo.classList.add('t1', 'stars-on'); }
        if (i === 0) cover.classList.add('on');
      });
      if (i === 0) {
        at(apply + 900, () => demo.classList.add('open'));
        setCard(step, apply + 150, apply + 1900, false);
        t = apply + 1900 + 1700 + 700;
      } else if (step.theme) {
        setCard(step, apply + 500, apply + 900, true);
        t = apply + 900 + 1500 + 600;
      } else {
        setCard(step, apply + 200, apply + 500, true);
        t = apply + 500 + 1500 + 700;
      }
    });
    // finale
    at(t, () => { setStep(2); burst(); toast.classList.add('on'); });
    at(t + 900, () => cta.classList.add('on'));
    at(LOOP - 600, () => { toast.classList.remove('on'); });
    at(LOOP, run);
  }
  function setStep0(ms, i) { at(ms, () => setStep(i)); }

  cta.addEventListener('click', () => onStart?.());

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const last = SCRIPT[SCRIPT.length - 1];
    demo.classList.add('open', 't1', 'stars-on');
    empty.classList.add('off');
    cover.classList.add('on');
    title.textContent = last.title; l1.textContent = last.l1; l2.textContent = last.l2; sign.textContent = last.sign;
    bubble('user', last.prompt); bubble('bot', BOT[2]);
    toast.classList.add('on'); cta.classList.add('on');
    setStep(2);
    return;
  }
  // before it scrolls into view: show a finished first frame instead of an empty window
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; run(); }
    else if (!e.isIntersecting && running) { running = false; stop(); }
  }, { threshold: 0.35 }).observe(demo);
}
