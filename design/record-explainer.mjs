import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { readFileSync, readdirSync, renameSync } from 'node:fs';
const pages = 'data:image/png;base64,' + readFileSync('/root/shots/vidpages.png').toString('base64');
const b = await chromium.launch({ executablePath:'/usr/bin/google-chrome', args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport:{width:1280,height:720}, recordVideo:{ dir:'/root/shots/rec', size:{width:1280,height:720} }, acceptDownloads:true });
const p = await ctx.newPage();
await p.route('**/googletagmanager.com/**', r => r.abort());
await p.goto('http://localhost:5198/'); await p.waitForTimeout(1500);
await p.addStyleTag({ content: `
#cap{pointer-events:none;position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:99999;background:#ffd23f;color:#14141f;border:4px solid #14141f;border-radius:18px;box-shadow:6px 6px 0 #14141f;padding:10px 26px;font:800 30px "Baloo 2",system-ui,sans-serif;white-space:nowrap;transition:opacity .25s}
#cur{position:fixed;z-index:100000;width:26px;height:26px;border-radius:50%;background:#ff7a6b;border:3px solid #14141f;pointer-events:none;transform:translate(-50%,-50%);left:-50px;top:-50px}
#slide{position:fixed;inset:0;z-index:99998;background:#ffd23f;display:none;flex-direction:column;align-items:center;justify-content:center;gap:24px;font:800 52px "Baloo 2",system-ui,sans-serif;color:#14141f;text-align:center}
#slide img{max-width:88%;border:4px solid #14141f;border-radius:18px;box-shadow:8px 8px 0 #14141f;background:#fff6e9}
#slide small{font-size:30px;font-weight:600}` });
await p.evaluate((pages) => {
  document.body.insertAdjacentHTML('beforeend', '<div id="cap" style="opacity:0"></div><div id="cur"></div><div id="slide"></div>');
  document.addEventListener('mousemove', e => { const c = document.getElementById('cur'); c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; });
  window.__pages = pages;
}, pages);
const cap = (t) => p.evaluate((t) => { const c = document.getElementById('cap'); c.style.opacity = t ? 1 : 0; if (t) c.textContent = t; }, t);
const slide = (html) => p.evaluate((h) => { const s = document.getElementById('slide'); s.style.display = h ? 'flex' : 'none'; s.innerHTML = h || ''; }, html);
const move = async (sel) => { const bb = await p.locator(sel).first().boundingBox(); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 25 }); };
const click = async (sel) => { await move(sel); await p.waitForTimeout(250); await p.click(sel); };

// 1 hero
await p.mouse.move(640, 360); await cap('1. Describe the card you want'); await p.waitForTimeout(1500);
await move('#homePrompt'); await p.click('#homePrompt');
await p.keyboard.type('A get well soon card for my mum', { delay: 70 }); await p.waitForTimeout(700);
await click('#homeForm button');
await p.waitForTimeout(2500);
// 2 chat + 3D
await cap('2. Watch it pop up in 3D'); await p.waitForTimeout(2500);
await move('#viewport'); await p.mouse.down(); await p.mouse.move(800, 380, { steps: 25 }); await p.mouse.up(); await p.waitForTimeout(800);
await click('#playBtn'); await p.waitForTimeout(2500); await click('#playBtn');
await cap('Keep refining it in the chat'); await p.click('#tabChat').catch(()=>{}); await p.waitForTimeout(500);
await click('#input'); await p.keyboard.type('Make it purple, for Mum from Mal', { delay: 60 }); await p.keyboard.press('Enter'); await p.waitForTimeout(3000);
// 3 templates + text
await cap('Or start from a template'); await p.waitForTimeout(600);
const btns = p.locator('#gallery button'); await move('#gallery button >> nth=2'); await p.waitForTimeout(300); await btns.nth(2).click(); await p.waitForTimeout(2500);
await cap('3. Change the words'); await p.waitForTimeout(500);
await click('#tabText'); await p.waitForTimeout(600);
await click('#f_signature'); await p.keyboard.press('Control+a'); await p.keyboard.type('Love, Mal', { delay: 90 }); await p.waitForTimeout(2200);
// 4 download
await cap('4. Download your free PDF'); await p.waitForTimeout(500);
await click('#orderBtn'); await p.waitForTimeout(2200);
await click('#placeOrder'); await p.waitForTimeout(1800);
await cap(''); 
await slide(`<div>Print it, cut it, fold it, glue it</div><img src="${await p.evaluate(() => window.__pages)}"><small>A4 PDF: guide, card, pop-up pieces. About 20 minutes.</small>`);
await p.waitForTimeout(5000);
await slide(`<div>Design yours free at popcard.art</div><small>Pop-out cards you make yourself</small>`);
await p.waitForTimeout(3000);
await ctx.close(); await b.close();
const f = readdirSync('/root/shots/rec').filter(x => x.endsWith('.webm')).pop();
renameSync('/root/shots/rec/' + f, '/root/shots/explainer.webm'); console.log('saved');
