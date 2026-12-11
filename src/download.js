// Builds the print-at-home PDF: guide, outside, inside (A4 portrait) and the pop-up sheet (A4 landscape).
import { makePrintFiles, makePopupSheet, MM_PER_UNIT } from './printExport.js';
import { CARD } from './geometry.js';
import { PX_PER_UNIT } from './textures.js';
import { makePdf, canvasToJpeg } from './pdf.js';

const MM_PER_PX = MM_PER_UNIT / PX_PER_UNIT;
const A4 = { w: 210, h: 297 };

export function buildDesignPdf(design) {
  const f = makePrintFiles(design);
  const cardW = CARD.W * MM_PER_UNIT; // 189 mm
  const put = (canvas, x, y, w, h) => ({ ...canvasToJpeg(canvas), x, y, width: w, height: h });
  const centred = (canvas) => {
    const w = canvas.width * MM_PER_PX, h = canvas.height * MM_PER_PX;
    return put(canvas, (A4.w - w) / 2, (A4.h - h) / 2, w, h);
  };
  const popups = makePopupSheet(design, true);
  const pw = popups.width * MM_PER_PX, ph = popups.height * MM_PER_PX;
  const pages = [
    { ...A4, items: [put(f.instructions, 0, 0, A4.w, A4.h)] },
    { ...A4, items: [centred(f.outside)] },
    { ...A4, items: [centred(f.inside)] },
    { w: A4.h, h: A4.w, items: [put(popups, (A4.h - pw) / 2, (A4.w - ph) / 2, pw, ph)] },
  ];
  if (cardW > A4.w - 10 || pw > A4.h - 10) console.warn('PopCard: print layout exceeds A4 margins');
  return new Blob([makePdf(pages)], { type: 'application/pdf' });
}
