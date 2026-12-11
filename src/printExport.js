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

  return { outside, inside, popups, instructions: makeInstructionSheet(design, pieces.length) };
}

/** One PNG showing all three sheets side by side, for download / proofing. */
export function makeProofSheet(files) {
  const list = [files.outside, files.inside, files.popups, files.instructions].filter(Boolean);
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

/** A4 portrait assembly guide (150 dpi) mailed in the kit. Plain, high-contrast, printable in colour or mono. */
export function makeInstructionSheet(design, pieceCount = 3) {
  const W = 1240, H = 1754, M = 90;
  return sheet(W, H, (ctx) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#14141f';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '800 76px "Baloo 2", system-ui, sans-serif';
    ctx.fillText('Pop it up! Assembly guide', M, 150);
    ctx.font = '500 34px "Baloo 2", system-ui, sans-serif';
    ctx.fillText('Some assembly required: about 15 minutes. Take your time and it will pop!', M, 205);

    // tools box
    ctx.lineWidth = 5; ctx.fillStyle = '#ffd23f';
    roundRect(ctx, M, 240, W - M * 2, 120, 22); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14141f';
    ctx.font = '800 32px "Baloo 2", system-ui, sans-serif';
    ctx.fillText('You will need', M + 28, 288);
    ctx.font = '500 32px "Baloo 2", system-ui, sans-serif';
    ctx.fillText('Scissors or craft knife  •  Ruler  •  Glue stick or tape  •  Flat surface', M + 28, 336);

    const steps = [
      ['Fold the card', 'Fold your card along the dashed blue line on the printed card. Press the crease flat with a ruler.'],
      ['Cut out the pop-up pieces', `Cut around the solid red outline of each of the ${pieceCount} pieces on the pop-up sheet. Cut off the red line.`],
      ['Fold each piece', 'Fold every piece along its dashed blue lines (use a ruler edge) so it makes a Z shape: a top tab, a flat top, the picture face and a bottom tab.'],
      ['Glue the pieces in', 'Open the card to a right angle. Glue the top tab of a piece under the lid and its bottom tab on the base, at the position printed beside it. Do the back piece first, then the middle, then the front.'],
      ['Check and close', 'Close the card slowly. The pieces should fold flat and spring up when opened. If one catches, peel it and move it a few millimetres.'],
    ];
    let y = 430;
    steps.forEach(([title, body], i) => {
      ctx.fillStyle = '#2b50ff';
      ctx.beginPath(); ctx.arc(M + 40, y + 6, 40, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#14141f'; ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '800 48px "Baloo 2", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.fillText(String(i + 1), M + 40, y + 24); ctx.textAlign = 'left';
      ctx.fillStyle = '#14141f';
      ctx.font = '800 40px "Baloo 2", system-ui, sans-serif';
      ctx.fillText(title, M + 110, y + 4);
      ctx.font = '500 31px "Baloo 2", system-ui, sans-serif';
      wrap(ctx, body, M + 110, y + 46, W - M * 2 - 120, 40);
      y += 190;
    });

    // piece diagram
    const dy = y + 10;
    ctx.font = '800 34px "Baloo 2", system-ui, sans-serif';
    ctx.fillText('Each piece, before gluing', M, dy);
    const parts = [['glue tab', '#f1f1f1'], ['top (flat)', '#fff6e9'], ['picture face', '#ffd23f'], ['glue tab', '#f1f1f1']];
    let x = M;
    parts.forEach(([label, fill], i) => {
      const w = i === 1 || i === 2 ? 220 : 120;
      ctx.fillStyle = fill; ctx.lineWidth = 4; ctx.strokeStyle = '#e11d48';
      ctx.fillRect(x, dy + 24, w, 100); ctx.strokeRect(x, dy + 24, w, 100);
      ctx.fillStyle = '#14141f'; ctx.font = '500 26px "Baloo 2", system-ui, sans-serif';
      ctx.fillText(label, x + 8, dy + 150);
      if (i) { ctx.save(); ctx.setLineDash([14, 10]); ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, dy + 24); ctx.lineTo(x, dy + 124); ctx.stroke(); ctx.restore(); }
      x += w;
    });
    ctx.fillStyle = '#14141f';
    ctx.font = '500 28px "Baloo 2", system-ui, sans-serif';
    ctx.fillText('Solid red = cut.  Dashed blue = fold.', x + 40, dy + 80);

    ctx.font = '500 26px "Baloo 2", system-ui, sans-serif';
    ctx.fillText('Small parts and sharp tools: keep away from young children. Need help? hello@popcard.art', M, H - 60);
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrap(ctx, text, x, y, maxW, lh) {
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = word; } else line = t;
  }
  if (line) ctx.fillText(line, x, y);
}
