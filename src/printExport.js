// Flat, print-ready artwork. A top-fold card prints as two spreads (outside / inside) plus a
// sheet of pop-up pieces with cut lines (solid) and fold lines (dashed).
import { CARD } from './geometry.js';
import { renderFace, PX_PER_UNIT } from './textures.js';

const TAB = 0.08; // glue tab depth, card units

export function makePrintFiles(design) {
  const W = CARD.W * PX_PER_UNIT, H = CARD.H * PX_PER_UNIT;

  const outside = sheet(W, H * 2, (ctx) => {
    ctx.drawImage(renderFace('cover', design), 0, 0);
    ctx.save(); // back cover prints upside down so it reads correctly after folding
    ctx.translate(W, H * 2);
    ctx.rotate(Math.PI);
    ctx.drawImage(renderFace('backCover', design), 0, 0);
    ctx.restore();
    foldLine(ctx, 0, H, W, H);
  });

  const inside = sheet(W, H * 2, (ctx) => {
    ctx.drawImage(renderFace('insideTop', design), 0, 0);
    ctx.drawImage(renderFace('insideBottom', design), 0, H);
    foldLine(ctx, 0, H, W, H);
  });

  const pieces = CARD.layers.map((L) => {
    const w = L.w * PX_PER_UNIT, tab = TAB * PX_PER_UNIT, a = L.a * PX_PER_UNIT, b = L.b * PX_PER_UNIT;
    return { L, w, h: tab + b + a + tab, tab, a, b };
  });
  const gap = 60;
  const popups = sheet(Math.max(...pieces.map((p) => p.w)) + gap * 2, pieces.reduce((s, p) => s + p.h + gap, gap), (ctx) => {
    let y = gap;
    for (const p of pieces) {
      const x = gap;
      // glue tab (lid) | top face | front face (art) | glue tab (base)
      ctx.fillStyle = '#f1f1f1';
      ctx.fillRect(x, y, p.w, p.tab);
      ctx.fillRect(x, y + p.tab + p.b + p.a, p.w, p.tab);
      ctx.fillStyle = design.colors.paper;
      ctx.fillRect(x, y + p.tab, p.w, p.b);
      ctx.drawImage(renderFace(p.L.name, design), x, y + p.tab + p.b);
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, p.w, p.h);
      foldLine(ctx, x, y + p.tab, x + p.w, y + p.tab);
      foldLine(ctx, x, y + p.tab + p.b, x + p.w, y + p.tab + p.b);
      foldLine(ctx, x, y + p.tab + p.b + p.a, x + p.w, y + p.tab + p.b + p.a);
      ctx.fillStyle = '#888';
      ctx.font = '22px sans-serif';
      ctx.fillText(`${p.L.name} · glue top tab to lid ${Math.round(p.L.a * 100)}% up, bottom tab to base ${Math.round(p.L.b * 100)}% out`, x, y - 14);
      y += p.h + gap;
    }
  });

  return { outside, inside, popups };
}

/** One PNG showing all three sheets side by side, for download / proofing. */
export function makeProofSheet(files) {
  const list = [files.outside, files.inside, files.popups].filter(Boolean);
  const pad = 40;
  const w = list.reduce((s, c) => s + c.width + pad, pad);
  const h = Math.max(...list.map((c) => c.height)) + pad * 2;
  return sheet(w, h, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    let x = pad;
    for (const c of list) {
      ctx.drawImage(c, x, pad);
      x += c.width + pad;
    }
  });
}

function sheet(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  const ctx = c.getContext('2d');
  draw(ctx);
  return c;
}

function foldLine(ctx, x0, y0, x1, y1) {
  ctx.save();
  ctx.setLineDash([18, 12]);
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}
