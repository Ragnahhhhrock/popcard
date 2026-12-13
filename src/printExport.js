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

  const popups = makePopupSheet(design, false);

  return { outside, inside, popups, instructions: makeInstructionSheet(design, CARD.layers.length) };
}


export const MM_PER_UNIT = 135; // home-print scale: 1 card unit = 135 mm, so the folded card is 189 x 135 mm

/** Pop-up pieces with cut lines (solid) and fold lines (dashed). horizontal = pieces side by side (landscape page). */
export function makePopupSheet(design, horizontal = false) {
  const pieces = CARD.layers.map((L) => {
    const w = L.w * PX_PER_UNIT, tab = TAB * PX_PER_UNIT, a = L.a * PX_PER_UNIT, b = L.b * PX_PER_UNIT;
    return { L, w, h: tab + b + a + tab, tab, a, b };
  });
  const gap = 60, top = 80;
  const totalW = horizontal ? pieces.reduce((s, p) => s + p.w + gap, gap) : Math.max(...pieces.map((p) => p.w)) + gap * 2;
  const totalH = horizontal ? Math.max(...pieces.map((p) => p.h)) + gap + top : pieces.reduce((s, p) => s + p.h + gap, gap);
  return sheet(totalW, totalH, (ctx) => {
    let x = gap, y = horizontal ? top : gap;
    for (const p of pieces) {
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
      ctx.fillStyle = '#666';
      ctx.font = '22px sans-serif';
      const mm = (u) => Math.round(u * MM_PER_UNIT);
      ctx.fillText(`${p.L.name}  (distances from the spine)`, x, y - 40);
      ctx.fillText(`top tab to lid: ${mm(p.L.a)} mm   bottom tab to base: ${mm(p.L.b)} mm`, x, y - 14);
      if (horizontal) x += p.w + gap; else y += p.h + gap;
    }
  });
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

/** A4 portrait guide (150 dpi) for printing and making the card at home. High-contrast, prints fine in mono. */
export function makeInstructionSheet(design, pieceCount = 2) {
  const W = 1240, H = 1754, M = 90;
  const font = (w, px) => `${w} ${px}px "Baloo 2", system-ui, sans-serif`;
  return sheet(W, H, (ctx) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#14141f';
    ctx.font = font(800, 76);
    ctx.fillText('Make your pop-out card', M, 150);
    ctx.font = font(500, 34);
    ctx.fillText('Print, cut, fold, glue. About 20 minutes. Take your time and it will pop!', M, 205);

    // print settings box
    ctx.lineWidth = 5; ctx.fillStyle = '#ffd23f';
    roundRect(ctx, M, 240, W - M * 2, 250, 22); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14141f';
    ctx.font = font(800, 34);
    ctx.fillText('Print settings (important)', M + 28, 292);
    ctx.font = font(500, 31);
    [
      'Paper: A4, ideally 160 to 200 gsm card stock (plain paper works too).',
      'Scale: print at 100% or "Actual size". Do not "fit to page".',
      'Pages 2 and 3 go back to back: double-sided, flip on the LONG edge.',
      'No duplex? Print page 2, glue page 3 to its back with the fold lines lined up.',
    ].forEach((t, i) => ctx.fillText('•  ' + t, M + 28, 340 + i * 38));

    ctx.font = font(800, 32);
    ctx.fillText('You will need: scissors or craft knife, ruler, glue stick or tape, a flat surface.', M, 540);

    const steps = [
      ['Cut out the card', 'Cut round the outside of pages 2 and 3 (one sheet, printed both sides). Fold it in half along the dashed blue line, art facing out.'],
      ['Cut the pop-up pieces', `On page 4 cut round the solid red outline of each of the ${pieceCount} pieces. Cut off the red line.`],
      ['Fold each piece', 'Fold every piece along its dashed blue lines (use a ruler edge) into a Z: top tab, flat top, picture face, bottom tab.'],
      ['Glue the pieces in', 'Open the card to a right angle. Glue each top tab under the lid and each bottom tab onto the base, at the distances from the spine printed above each piece. Back piece first.'],
      ['Check and close', 'Close the card slowly. The pieces fold flat and spring up when opened. If one catches, peel it and move it a few millimetres.'],
    ];
    let y = 600;
    steps.forEach(([title, body], i) => {
      ctx.fillStyle = '#2b50ff';
      ctx.beginPath(); ctx.arc(M + 40, y + 6, 40, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#14141f'; ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = font(800, 48);
      ctx.textAlign = 'center'; ctx.fillText(String(i + 1), M + 40, y + 24); ctx.textAlign = 'left';
      ctx.fillStyle = '#14141f';
      ctx.font = font(800, 40);
      ctx.fillText(title, M + 110, y + 4);
      ctx.font = font(500, 31);
      wrap(ctx, body, M + 110, y + 46, W - M * 2 - 120, 40);
      y += 172;
    });

    // piece diagram
    ctx.font = font(800, 34);
    ctx.fillText('Each piece, before gluing', M, y + 10);
    const parts = [['glue tab', '#f1f1f1', 120], ['top (flat)', '#fff6e9', 220], ['picture face', '#ffd23f', 220], ['glue tab', '#f1f1f1', 120]];
    let x = M;
    parts.forEach(([label, fill, w], i) => {
      ctx.fillStyle = fill; ctx.lineWidth = 4; ctx.strokeStyle = '#e11d48';
      ctx.fillRect(x, y + 34, w, 90); ctx.strokeRect(x, y + 34, w, 90);
      ctx.fillStyle = '#14141f'; ctx.font = font(500, 26);
      ctx.fillText(label, x + 8, y + 156);
      if (i) { ctx.save(); ctx.setLineDash([14, 10]); ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y + 34); ctx.lineTo(x, y + 124); ctx.stroke(); ctx.restore(); }
      x += w;
    });
    ctx.fillStyle = '#14141f';
    ctx.font = font(500, 28);
    ctx.fillText('Solid red = cut.  Dashed blue = fold.', x + 40, y + 90);

    ctx.font = font(500, 24);
    ctx.fillText('Sharp tools and small parts: keep away from young children. For personal use. Questions? contact@30products30days.com', M, H - 50);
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
