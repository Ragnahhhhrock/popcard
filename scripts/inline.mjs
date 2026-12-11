// Builds dist/popcard.html: one self-contained file (JS and CSS inlined) for hosting as a single page.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const dir = 'dist';
let html = readFileSync(`${dir}/index.html`, 'utf8');
const assets = readdirSync(`${dir}/assets`);
for (const f of assets) {
  const body = readFileSync(`${dir}/assets/${f}`, 'utf8');
  if (f.endsWith('.css')) {
    html = html.replace(new RegExp(`<link rel="stylesheet"[^>]*${f}">`), () => `<style>\n${body}\n</style>`);
  } else if (f.endsWith('.js')) {
    html = html.replace(new RegExp(`<script type="module"[^>]*${f}"></script>`), '');
    html = html.replace('</body>', () => `<script type="module">\n${body.replace(/<\/script/g, '<\\/script')}\n</script>\n</body>`);
  }
}
writeFileSync(`${dir}/popcard.html`, html);
console.log(`dist/popcard.html ${(html.length / 1024).toFixed(0)} KB`);
