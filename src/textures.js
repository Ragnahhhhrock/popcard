// 2D canvas artwork for every printable face of the card.
// The same functions feed the 3D preview (as textures) and the flat print export.

import { CARD } from './geometry.js';

export const PX_PER_UNIT = 1000; // texture resolution: 1 card unit = 1000px

export function faceSize(face) {
  switch (face) {
    case 'cover':
    case 'backCover':
    case 'insideTop':
    case 'insideBottom':
      return [CARD.W * PX_PER_UNIT, CARD.H * PX_PER_UNIT];
    case 'popScene':
      return [CARD.layers[0].w * PX_PER_UNIT, CARD.layers[0].a * PX_PER_UNIT];
    case 'popIcon':
      return [CARD.layers[1].w * PX_PER_UNIT, CARD.layers[1].a * PX_PER_UNIT];
    default:
      throw new Error(`Unknown face ${face}`);
  }
}

export function renderFace(face, design, canvas = document.createElement('canvas')) {
  const [w, h] = faceSize(face);
  canvas.width = Math.round(w);
  canvas.height = Math.round(h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  DRAW[face](ctx, w, h, design);
  return canvas;
}

const DRAW = {
  cover(ctx, w, h, d) {
    paper(ctx, w, h, d.colors.paper);
    pattern(ctx, w, h, d.pattern, d.colors.accent, 1);
    // inner frame
    ctx.strokeStyle = d.colors.accent;
    ctx.lineWidth = 10;
    roundRect(ctx, 40, 40, w - 80, h - 80, 36);
    ctx.stroke();

    if (d.coverPhoto) {
      const pw = w * 0.42, ph = h * 0.5;
      ctx.save();
      roundRect(ctx, (w - pw) / 2, h * 0.1, pw, ph, 28);
      ctx.clip();
      cover(ctx, d.coverPhoto, (w - pw) / 2, h * 0.1, pw, ph);
      ctx.restore();
    } else {
      emoji(ctx, d.popIcon, w / 2, h * 0.36, h * 0.36);
    }
    text(ctx, d.coverTitle, w / 2, h * 0.74, w * 0.85, `bold ${h * 0.11}px ${d.font}`, d.colors.ink);
    text(ctx, d.coverSubtitle, w / 2, h * 0.86, w * 0.8, `italic ${h * 0.055}px ${d.font}`, d.colors.accent);
  },

  backCover(ctx, w, h, d) {
    paper(ctx, w, h, d.colors.paper);
    emoji(ctx, d.popIcon, w / 2, h * 0.45, h * 0.12);
    text(ctx, 'Designed with PopCard', w / 2, h * 0.62, w, `${h * 0.035}px ${d.font}`, d.colors.ink + 'aa');
  },

  insideTop(ctx, w, h, d) {
    // The upright inside panel: the backdrop behind the pop-ups (top of image = card's top edge).
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, mix(d.colors.accent, '#ffffff', 0.55));
    g.addColorStop(1, mix(d.colors.paper, '#ffffff', 0.3));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    pattern(ctx, w, h, d.pattern, '#ffffff', 0.8);
  },

  insideBottom(ctx, w, h, d) {
    // The flat inside panel. Top of image is at the spine; the message sits near the front edge.
    paper(ctx, w, h, d.colors.paper);
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    g.addColorStop(0, mix(d.colors.accent, '#ffffff', 0.7));
    g.addColorStop(1, d.colors.paper);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h * 0.55);

    const top = h * (CARD.layers[1].b + CARD.layers[1].a * 0.0) / CARD.H + 40;
    const lines = wrap(ctx, d.message, w * 0.8, `${h * 0.05}px ${d.font}`);
    ctx.fillStyle = d.colors.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let y = Math.max(top, h * 0.6);
    for (const line of lines.slice(0, 4)) {
      ctx.fillText(line, w / 2, y);
      y += h * 0.06;
    }
    y += h * 0.015;
    ctx.font = `italic ${h * 0.042}px ${d.font}`;
    ctx.fillStyle = d.colors.accent;
    ctx.fillText(`${d.signoff} ${d.signature}`.trim(), w / 2, y);
  },

  popScene(ctx, w, h, d) {
    SCENE_DRAW[d.scene]?.(ctx, w, h, d);
  },

  popIcon(ctx, w, h, d) {
    // A "die-cut" sticker: the icon with a white border. Everything transparent is cut away.
    const size = Math.min(w, h) * 0.95;
    const tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    const t = tmp.getContext('2d');
    emoji(t, d.popIcon, w / 2, h / 2 + size * 0.04, size * 0.82);
    const border = size * 0.035;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.drawImage(tmp, Math.cos(a) * border, Math.sin(a) * border);
    }
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(tmp, 0, 0);
  },
};

const SCENE_DRAW = {
  hearts(ctx, w, h, d) {
    hills(ctx, w, h, mix(d.colors.accent, '#ffffff', 0.5), 0.84, 3);
    const cols = [d.colors.accent, '#ffffff', mix(d.colors.accent, '#ffffff', 0.35), '#ff9eb5'];
    [[0.12, 0.3, 0.1], [0.27, 0.14, 0.07], [0.42, 0.38, 0.06], [0.58, 0.12, 0.1], [0.74, 0.34, 0.07], [0.88, 0.18, 0.1], [0.5, 0.55, 0.05], [0.07, 0.62, 0.05], [0.93, 0.58, 0.06]]
      .forEach(([x, y, r], i) => {
        ctx.fillStyle = cols[i % cols.length];
        heart(ctx, x * w, y * h, r * h);
      });
  },
  nightSky(ctx, w, h, d) {
    // moon and stars float in the cut-away top; navy hills close the bottom
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.24, h * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = d.colors.ink;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = d.colors.accent;
    [[0.1, 0.2, 0.06], [0.28, 0.1, 0.04], [0.42, 0.3, 0.05], [0.6, 0.12, 0.06], [0.2, 0.42, 0.04], [0.52, 0.5, 0.04], [0.9, 0.5, 0.05]]
      .forEach(([x, y, r]) => star(ctx, x * w, y * h, r * h));
    hills(ctx, w, h, mix(d.colors.ink, '#ffffff', 0.12), 0.72, 3);
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc((0.08 + i * 0.095) * w, (0.8 + rand(i) * 0.12) * h, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  beach(ctx, w, h, d) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(w * 0.84, h * 0.2, h * 0.12, 0, Math.PI * 2);
    ctx.fill();
    hills(ctx, w, h, '#4fb3d9', 0.6, 4);
    hills(ctx, w, h, '#2d8fbf', 0.72, 3);
    hills(ctx, w, h, '#f2d8a0', 0.88, 2);
    // beach umbrella
    const ux = w * 0.22, uy = h * 0.5;
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(ux, uy);
    ctx.lineTo(ux - 12, h * 0.9);
    ctx.stroke();
    ctx.fillStyle = d.colors.accent;
    ctx.beginPath();
    ctx.arc(ux, uy, h * 0.17, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ux, uy, h * 0.17, Math.PI * 1.35, Math.PI * 1.65);
    ctx.lineTo(ux, uy);
    ctx.closePath();
    ctx.fill();
  },
  balloons(ctx, w, h, d) {
    hills(ctx, w, h, mix(d.colors.accent, '#ffffff', 0.35), 0.78, 3);
    const colors = [d.colors.accent, '#ffd166', '#6ecbf5', '#b388eb', '#7bd389'];
    const spots = [[0.12, 0.28], [0.25, 0.14], [0.78, 0.18], [0.9, 0.32], [0.66, 0.08]];
    spots.forEach(([x, y], i) => {
      const bx = x * w, by = y * h, r = h * 0.09;
      ctx.strokeStyle = '#666';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx, by + r);
      ctx.quadraticCurveTo(bx + 20, by + r + h * 0.2, bx, h * 0.8);
      ctx.stroke();
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.ellipse(bx, by, r * 0.85, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.beginPath();
      ctx.ellipse(bx - r * 0.3, by - r * 0.35, r * 0.18, r * 0.28, -0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  },
  snowHills(ctx, w, h, d) {
    // trees behind the hills
    for (let i = 0; i < 7; i++) {
      const x = (i + 0.5) / 7 * w, s = h * (0.25 + (i % 3) * 0.06);
      tree(ctx, x, h * 0.62, s, d.colors.ink);
    }
    hills(ctx, w, h, '#ffffff', 0.62, 2, '#dfe9f3');
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.arc(rand(i) * w, rand(i + 99) * h * 0.55, 4 + rand(i + 7) * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  garden(ctx, w, h, d) {
    for (let i = 0; i < 9; i++) {
      const x = (i + 0.5) / 9 * w;
      const top = h * (0.25 + rand(i) * 0.3);
      ctx.strokeStyle = '#3c8d4f';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x, top);
      ctx.stroke();
      flower(ctx, x, top, h * 0.07, i % 2 ? d.colors.accent : '#ffd166');
    }
    hills(ctx, w, h, '#7bc47f', 0.82, 2);
  },
  clouds(ctx, w, h, d) {
    // sun
    ctx.fillStyle = d.colors.accent;
    ctx.beginPath();
    ctx.arc(w * 0.82, h * 0.3, h * 0.16, 0, Math.PI * 2);
    ctx.fill();
    [[0.2, 0.35, 1], [0.55, 0.2, 0.8], [0.45, 0.6, 1.2], [0.85, 0.62, 0.9]].forEach(([x, y, s]) =>
      cloud(ctx, x * w, y * h, h * 0.12 * s));
    hills(ctx, w, h, '#9ad0f5', 0.85, 3);
  },
};

// ---------- drawing helpers ----------

function paper(ctx, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
}

function pattern(ctx, w, h, kind, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha * 0.35;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const n = 60;
  for (let i = 0; i < n; i++) {
    const x = rand(i) * w, y = rand(i + 500) * h, s = 8 + rand(i + 900) * 14;
    if (kind === 'confetti') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand(i + 3) * Math.PI);
      ctx.fillRect(-s, -s / 3, s * 2, s * 0.7);
      ctx.restore();
    } else if (kind === 'snow') {
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s);
        ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
        ctx.stroke();
      }
    } else if (kind === 'hearts') {
      heart(ctx, x, y, s * 0.9);
    } else if (kind === 'stars') {
      star(ctx, x, y, s * 0.8);
    } else if (kind === 'petals') {
      ctx.beginPath();
      ctx.ellipse(x, y, s, s / 2, rand(i + 4) * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (kind === 'rays') {
    ctx.globalAlpha = alpha * 0.18;
    for (let k = 0; k < 16; k += 2) {
      const a0 = (k / 16) * Math.PI * 2, a1 = ((k + 1) / 16) * Math.PI * 2, R = Math.hypot(w, h);
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.36);
      ctx.lineTo(w / 2 + Math.cos(a0) * R, h * 0.36 + Math.sin(a0) * R);
      ctx.lineTo(w / 2 + Math.cos(a1) * R, h * 0.36 + Math.sin(a1) * R);
      ctx.fill();
    }
  }
  ctx.restore();
}

function hills(ctx, w, h, color, base, bumps, shade) {
  ctx.fillStyle = shade || mix(color, '#000000', 0.08);
  wave(ctx, w, h, base - 0.06, bumps + 1, 0.6);
  ctx.fillStyle = color;
  wave(ctx, w, h, base, bumps, 0);
}

function wave(ctx, w, h, base, bumps, phase) {
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) {
    ctx.lineTo(x, h * base - Math.sin((x / w) * Math.PI * bumps + phase) * h * 0.08);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function tree(ctx, x, y, s, color) {
  ctx.fillStyle = mix(color, '#000000', 0.1);
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x - s * 0.35, y);
  ctx.lineTo(x + s * 0.35, y);
  ctx.closePath();
  ctx.fill();
}

function flower(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function cloud(ctx, x, y, r) {
  ctx.fillStyle = '#ffffff';
  [[0, 0, 1], [-1, 0.2, 0.7], [1, 0.2, 0.75], [-0.5, -0.4, 0.7], [0.5, -0.35, 0.65]].forEach(([dx, dy, s]) => {
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, r * s, 0, Math.PI * 2);
    ctx.fill();
  });
}

function heart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.7, y - r * 1.2, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.9);
  ctx.closePath();
  ctx.fill();
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function emoji(ctx, ch, x, y, size) {
  ctx.save();
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch, x, y);
  ctx.restore();
}

function text(ctx, str, x, y, maxW, font, color) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y, maxW);
  ctx.restore();
}

function wrap(ctx, str, maxW, font) {
  ctx.font = font;
  const words = String(str).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function cover(ctx, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  const iw = img.width * s, ih = img.height * s;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

export function mix(a, b, t) {
  const pa = hex(a), pb = hex(b);
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function hex(c) {
  const s = c.replace('#', '').slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
}

// deterministic pseudo-random so artwork is stable between renders
function rand(i) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}
