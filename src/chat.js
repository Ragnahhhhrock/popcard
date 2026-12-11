// The design conversation. Claude edits the card through one tool, `update_card`.
// When Claude isn't available (e.g. outside claude.ai), a small keyword designer stands in.

import { OCCASIONS, SCENES, PATTERNS, FONTS, designFromOccasion } from './templates.js';

const EDITABLE = ['occasion', 'coverTitle', 'coverSubtitle', 'message', 'signoff', 'signature',
  'popIcon', 'scene', 'pattern', 'font', 'colors'];

const INSTRUCTIONS = `You are PopCard's friendly card designer. The person describes the greeting card they want and you design it with them over an ongoing chat, by calling the update_card tool.

The card: a top-fold card. Cover (title, subtitle, big icon, background pattern). Inside: an upright panel with a backdrop scene, and a flat panel with the message and sign-off. Every card is a pop-up card: the backdrop scene and the main icon physically pop out in 3D when opened.

Rules:
- Make changes by calling update_card with only the fields that change. Do it right away for anything the person asks; don't ask permission.
- The occasion value is a template id; setting it loads that template's whole look (scene, icon, palette, fonts and wording), so pick the closest template first, then tweak. Templates: ${Object.entries(OCCASIONS).map(([k, o]) => `${k} (${o.label})`).join(', ')}.
- On a first description, design the whole card: pick occasion, write a short cover title and subtitle, a warm inside message (max ~25 words) in the person's voice, sign-off, emoji icon, scene, pattern, font and a harmonious palette.
- Use names and details they give. Never invent a sender's name; keep signature as is unless told.
- After editing, reply in 1-3 short sentences: what you changed and one idea they could try next.
- Plain text only, no markdown.

Allowed values: occasion ${Object.keys(OCCASIONS).join('|')}; scene ${Object.keys(SCENES).join('|')}; pattern ${Object.keys(PATTERNS).join('|')}; font ${FONTS.join('|')}; popIcon is exactly one emoji; colors are #rrggbb (paper = card background, accent, ink = text; keep good contrast between paper and ink).`;

const TOOL_SCHEMA = {
  type: 'object',
  properties: {
    occasion: { type: 'string', enum: Object.keys(OCCASIONS), description: 'Switching occasion does not reset other fields; set them too.' },
    coverTitle: { type: 'string', maxLength: 40 },
    coverSubtitle: { type: 'string', maxLength: 50 },
    message: { type: 'string', maxLength: 160 },
    signoff: { type: 'string', maxLength: 30 },
    signature: { type: 'string', maxLength: 30 },
    popIcon: { type: 'string', description: 'one emoji' },
    scene: { type: 'string', enum: Object.keys(SCENES) },
    pattern: { type: 'string', enum: Object.keys(PATTERNS) },
    font: { type: 'string', enum: FONTS },
    colors: {
      type: 'object',
      properties: { paper: { type: 'string' }, accent: { type: 'string' }, ink: { type: 'string' } },
    },
  },
};

/** Merge a patch into the design, ignoring anything invalid. Returns the list of fields changed. */
export function applyPatch(design, patch = {}) {
  const changed = [];
  for (const k of EDITABLE) {
    if (!(k in patch)) continue;
    const v = patch[k];
    if (k === 'colors') {
      for (const c of ['paper', 'accent', 'ink']) {
        if (/^#[0-9a-f]{6}$/i.test(v?.[c] || '')) { design.colors[c] = v[c]; changed.push(c); }
      }
    } else if (k === 'occasion' && OCCASIONS[v]) {
      design.occasion = v; changed.push(k);
    } else if (k === 'scene' && SCENES[v]) { design.scene = v; changed.push(k); }
    else if (k === 'pattern' && PATTERNS[v]) { design.pattern = v; changed.push(k); }
    else if (k === 'font' && FONTS.includes(v)) { design.font = v; changed.push(k); }
    else if (k === 'popIcon' && typeof v === 'string' && v.trim()) { design.popIcon = [...new Intl.Segmenter().segment(v.trim())][0].segment; changed.push(k); }
    else if (typeof v === 'string' && ['coverTitle', 'coverSubtitle', 'message', 'signoff', 'signature'].includes(k)) {
      design[k] = v.slice(0, 160); changed.push(k);
    }
  }
  return changed;
}

function summary(d) {
  const { coverPhoto, ...rest } = d;
  return JSON.stringify({ ...rest, hasCoverPhoto: !!coverPhoto });
}

export class Designer {
  constructor({ getDesign, onChange }) {
    this.getDesign = getDesign;
    this.onChange = onChange;
    this.history = []; // {role, content}
    this.sample = null;
    this.ready = (window.claude?.use ? window.claude.use('sample') : Promise.resolve(null))
      .then((s) => { this.sample = s; })
      .catch(() => {});
  }

  get usingClaude() { return !!this.sample; }

  /** Send one user message. onText streams Claude's reply text. */
  async send(text, { onText, signal } = {}) {
    this.history.push({ role: 'user', content: text });
    let reply;
    if (!this.sample) await Promise.race([this.ready, new Promise((r) => setTimeout(r, 4000))]);
    if (this.sample) {
      try {
        reply = await this.#askClaude(onText, signal);
      } catch (e) {
        if (e?.code === 'not_granted') this.sample = null;
        if (e?.code === 'rate_limited') reply = 'I’m getting a lot of requests right now. Give me a few seconds and try again.';
        else if (this.sample) reply = `Sorry, something went wrong (${e?.message || 'unknown error'}). Try again?`;
      }
    }
    if (!reply) {
      reply = localDesigner(text, this.getDesign(), this.onChange);
      onText?.({ text: reply });
    }
    this.history.push({ role: 'assistant', content: reply });
    return reply;
  }

  async #askClaude(onText, signal) {
    const msgs = this.history.slice(-16).map((m) => ({ ...m }));
    const last = msgs[msgs.length - 1];
    last.content = `${INSTRUCTIONS}\n\nCurrent card design (JSON): ${summary(this.getDesign())}\n\nThe person says: ${last.content}`;
    let changed = [];
    const res = await this.sample(msgs, {
      cache: false,
      signal,
      onText: ({ text }) => onText?.({ text }),
      tools: [{
        name: 'update_card',
        description: 'Change the card design. Pass only fields that change. Returns the full new design.',
        inputSchema: TOOL_SCHEMA,
        execute: (patch) => {
          const d = this.getDesign();
          if (patch.occasion && patch.occasion !== d.occasion) {
            // start from the occasion's template, then keep the person's own words
            const base = designFromOccasion(patch.occasion);
            Object.assign(d, { ...base, signature: d.signature, coverPhoto: d.coverPhoto });
          }
          changed = applyPatch(d, patch);
          this.onChange(changed);
          return { ok: true, changed, design: JSON.parse(summary(d)) };
        },
      }],
    });
    return (res.text || '').trim() || (changed.length ? 'Done! Take a look at the preview.' : 'What would you like to change?');
  }
}

// ---------- offline fallback ----------

const WORDS = {
  christmas: /christmas|xmas|festive|santa/i,
  getwell: /get well|better soon|sick|hospital|recover|surgery/i,
  birthday: /birthday|bday|b-day|turning \d+/i,
  newbaby: /\bbaby\b|newborn|new arrival/i,
  thankyou: /thank/i,
  anniversary: /anniversary|valentine|\blove\b|wedding/i,
  congrats: /congrat|graduat|new job|promotion|well done/i,
  mothersday: /mother|\bmum\b|\bmom\b/i,
  summer: /summer|beach|holiday|vacation/i,
  greeting: /hello|thinking of|just because/i,
};
const COLOR_WORDS = {
  red: '#d62839', pink: '#e0457b', orange: '#f07c1b', yellow: '#f2b705', gold: '#c9a227', green: '#2e8b57',
  teal: '#14897f', blue: '#2f6fd6', navy: '#1d3461', purple: '#7b4bb7', black: '#1b1b1b', silver: '#8d99ae',
};

function localDesigner(text, d, onChange) {
  const notes = [];
  const t = text.toLowerCase();
  const occ = Object.keys(WORDS).find((k) => WORDS[k].test(t));
  if (occ && occ !== d.occasion) {
    Object.assign(d, { ...designFromOccasion(occ), signature: d.signature, coverPhoto: d.coverPhoto });
    notes.push(`started a ${OCCASIONS[occ].label.toLowerCase()} card`);
  }
  const name = /\bfor ([A-Z][a-z]+)/.exec(text)?.[1];
  if (name) {
    d.coverTitle = /^birthday/.test(d.occasion) ? `Happy Birthday, ${name}!` : `${OCCASIONS[d.occasion].coverTitle}, ${name}`;
    notes.push(`added ${name} to the cover`);
  }
  const from = /\bfrom ([A-Z][a-z]+(?: (?:and|&) [A-Z][a-z]+)?)/.exec(text)?.[1];
  if (from) { d.signature = from; notes.push(`signed it from ${from}`); }
  const color = Object.keys(COLOR_WORDS).find((c) => new RegExp(`\\b${c}\\b`).test(t));
  if (color) { d.colors.accent = COLOR_WORDS[color]; notes.push(`switched the accent to ${color}`); }
  const emoji = text.match(/\p{Extended_Pictographic}/u)?.[0];
  if (emoji) { d.popIcon = emoji; notes.push(`used ${emoji} as the pop-out`); }
  const quoted = /"([^"]{3,160})"|“([^”]{3,160})”/.exec(text);
  if (quoted) { d.message = quoted[1] || quoted[2]; notes.push('updated the inside message'); }
  onChange(['all']);
  return notes.length
    ? `I ${notes.join(', ')}. (Offline designer: open this page in Claude for full chat design.)`
    : 'I couldn’t pick out a change there. Try naming an occasion, a colour, an emoji, "for Sam", "from Mal", or a message in quotes. (Offline designer: open this page in Claude for full chat design.)';
}
