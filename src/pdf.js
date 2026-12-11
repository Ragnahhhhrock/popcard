// Minimal PDF writer: each page is a list of JPEG images placed in millimetres. No dependencies.
// pages: [{ w, h, items: [{ jpeg: Uint8Array, px: [w, h], x, y, width, height }] }] (mm, y from top)
const MM = 72 / 25.4;
const enc = new TextEncoder();

export function makePdf(pages) {
  const chunks = [];
  const offsets = [];
  let len = 0;
  const push = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); len += b.length; };
  const obj = (n, body) => { offsets[n] = len; push(`${n} 0 obj\n`); push(body); push('\nendobj\n'); };

  // object numbering: 1 catalog, 2 pages, then per page: page, content, images...
  let next = 3;
  const plan = pages.map((p) => {
    const page = next++;
    const content = next++;
    const imgs = p.items.map(() => next++);
    return { page, content, imgs };
  });
  const total = next;

  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${plan.map((q) => `${q.page} 0 R`).join(' ')}] >>`);
  pages.forEach((p, i) => {
    const q = plan[i];
    const W = p.w * MM, H = p.h * MM;
    const xo = p.items.map((_, k) => `/Im${k} ${q.imgs[k]} 0 R`).join(' ');
    obj(q.page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W.toFixed(2)} ${H.toFixed(2)}] /Resources << /XObject << ${xo} >> >> /Contents ${q.content} 0 R >>`);
    const ops = p.items.map((it, k) => {
      const w = it.width * MM, h = it.height * MM;
      return `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${(it.x * MM).toFixed(2)} ${(H - (it.y + it.height) * MM).toFixed(2)} cm /Im${k} Do Q`;
    }).join('\n');
    obj(q.content, `<< /Length ${ops.length} >>\nstream\n${ops}\nendstream`);
    p.items.forEach((it, k) => {
      offsets[q.imgs[k]] = len;
      push(`${q.imgs[k]} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${it.px[0]} /Height ${it.px[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${it.jpeg.length} >>\nstream\n`);
      push(it.jpeg);
      push('\nendstream\nendobj\n');
    });
  });
  const xref = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let n = 1; n < total; n++) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(len);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

export function canvasToJpeg(canvas, quality = 0.92) {
  // flatten onto white so transparent areas print white
  const c = document.createElement('canvas');
  c.width = canvas.width; c.height = canvas.height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(canvas, 0, 0);
  const b64 = c.toDataURL('image/jpeg', quality).split(',')[1];
  const bin = atob(b64);
  const jpeg = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return { jpeg, px: [c.width, c.height] };
}
