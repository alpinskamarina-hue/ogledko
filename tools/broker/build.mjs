// Презентация «Огледко Pro» для брокеров: broker/<file>.pdf на трёх языках из tools/broker/content.mjs.
// Запуск из корня репозитория: node tools/broker/build.mjs [fonts.css] [outDir]
// fonts.css — необязательный @font-face (Unbounded/Manrope в base64); QR-коды tools/broker/qr-<lang>.svg (segno).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { P } from './content.mjs';

const ROOT = process.cwd();
const fonts = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : '';
const OUT = process.argv[3] || join(ROOT, 'broker');
const logo = readFileSync(join(ROOT, 'assets/icons/icon.svg'), 'utf8');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const qr = l => readFileSync(join(ROOT, 'tools/broker', `qr-${l}.svg`), 'utf8')
  .replace(/width="(\d+)" height="(\d+)"/, (_, w, h) => `viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges"`);
const X = (cx, cy, s = 3) => `M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`;
const stitch = Array.from({ length: 34 }, (_, i) => X(10 + i * 16, 8)).join('');
const st = c => `<svg class="st" viewBox="0 0 560 16" preserveAspectRatio="none"><path d="${stitch}" stroke="${c}" stroke-width="2" stroke-linecap="round"/></svg>`;
const cards = (a, cls = 'box') => a.map(([b, x]) => `<div class="${cls}"><b>${esc(b)}</b>${esc(x)}</div>`).join('');

function page(g, lang) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fonts}
@page{size:A4;margin:0}
*{box-sizing:border-box}body{margin:0;font:400 10pt/1.45 Manrope,Inter,'DejaVu Sans',sans-serif;color:#1c1712}
.pg{width:210mm;height:297mm;padding:0 0 12mm;position:relative;page-break-after:always;overflow:hidden;background:#fbf7f0}
.pg:last-child{page-break-after:auto}.in{padding:0 14mm}
h1,h2{font-family:Unbounded,Inter,sans-serif;font-weight:700;margin:0}
h2{font-size:13pt;margin:0 0 3.5mm;display:flex;align-items:center;gap:3mm}h2::before{content:"";width:2.6mm;height:2.6mm;background:#c8102e;transform:rotate(45deg);flex:none}
.hd{background:#14110d;color:#fff;padding:10mm 14mm 7mm;margin-bottom:7mm}
.lg{display:flex;align-items:center;gap:3mm;font:700 13pt Unbounded,sans-serif}.lg svg{width:10mm;height:10mm;border-radius:2.5mm}.lg i{font-style:normal;background:#c8102e;border-radius:1.5mm;padding:.6mm 2mm;font-size:9pt;margin-left:1mm}
.kick{color:#e9b9c0;font-weight:800;font-size:10pt;margin-top:6mm;text-transform:uppercase;letter-spacing:.06em}
.hd h1{font-size:23pt;line-height:1.15;margin-top:2.5mm;max-width:170mm}
.lead{color:#d9cfbf;font-size:11pt;margin-top:4mm;max-width:165mm}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin:6mm 0 5mm}
.stats div{border:1px solid #3a322a;border-radius:3mm;padding:3mm 4mm}.stats b{display:block;font:700 14pt Unbounded,sans-serif;color:#fff}.stats span{color:#b9ad9d;font-size:8.5pt}
svg.st{width:100%;height:14px;display:block}
.sec{margin-bottom:7mm}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:3mm}.g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:3mm}
.box{background:#fff;border:1px solid #e7dfd2;border-radius:3.5mm;padding:3.5mm 4.5mm;font-size:9.5pt;color:#4a4138}.box b{display:block;font-size:10.5pt;color:#1c1712;margin-bottom:1mm}
.pain{border-left:3px solid #c8102e}
.portal{background:#fff;border:1.5px solid #c8102e;border-radius:4mm;padding:5mm 6mm;margin-bottom:9mm}.portal p{margin:0;font-size:10.5pt}
.steps{counter-reset:s}.steps .box{padding-left:13mm;position:relative}.steps .box::before{counter-increment:s;content:counter(s);position:absolute;left:4mm;top:3.6mm;width:6.5mm;height:6.5mm;border-radius:50%;background:#c8102e;color:#fff;font:800 9.5pt Manrope,sans-serif;display:grid;place-items:center}
.offer{background:#c8102e;color:#fff;border-radius:5mm;padding:6mm 6mm 5mm;margin-bottom:9mm}.offer h2{color:#fff}.offer h2::before{background:#fff}
.offer .g3 div{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.28);border-radius:3.5mm;padding:4mm}
.offer .n{font:700 19pt Unbounded,sans-serif;display:block}.offer .t{font-weight:800;display:block;margin:1mm 0}.offer .d{font-size:9pt;color:#fbe1e4}
.cta{display:flex;gap:7mm;align-items:center;background:#14110d;color:#fff;border-radius:5mm;padding:6mm}
.cta .q{background:#fff;border-radius:3mm;padding:3mm;flex:none}.cta .q svg{width:30mm;height:30mm;display:block}
.cta h1{font-size:17pt}.cta .u{color:#e9b9c0;font:700 12pt Unbounded,sans-serif;margin:2mm 0}.cta p{margin:0;color:#d9cfbf;font-size:9.5pt}
.data{font-size:9pt;color:#6b6157;margin-top:4mm}
.ft{position:absolute;left:14mm;right:14mm;bottom:6mm;font-size:8pt;color:#8a7f73;display:flex;justify-content:space-between}
</style></head><body>
<div class="pg"><div class="hd"><div class="lg">${logo}${lang === 'en' ? 'Ogledko' : 'Огледко'}<i>Pro</i></div>
 <div class="kick">${esc(g.kicker)}</div><h1>${esc(g.title)}</h1><div class="lead">${esc(g.lead)}</div>
 <div class="stats">${g.stats.map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>${st('#c8102e')}</div>
 <div class="in"><div class="sec"><h2>${esc(g.pains[0])}</h2><div class="g2">${cards(g.pains[1], 'box pain')}</div></div>
 <div class="sec"><h2>${esc(g.feats[0])}</h2><div class="g3">${cards(g.feats[1])}</div></div></div>
 <div class="ft"><span>${esc(g.foot)}</span><span>1 / 2</span></div></div>
<div class="pg" style="padding-top:16mm"><div class="in">
 <div class="portal"><h2>${esc(g.portal[0])}</h2><p>${esc(g.portal[1])}</p></div>
 <div class="sec"><h2>${esc(g.how[0])}</h2><div class="g3 steps">${cards(g.how[1])}</div></div>
 <div class="offer"><h2>${esc(g.offer[0])}</h2><div class="g3">${g.offer[1].map(([n, t, d]) => `<div><span class="n">${esc(n)}</span><span class="t">${esc(t)}</span><span class="d">${esc(d)}</span></div>`).join('')}</div></div>
 <div class="cta"><div class="q">${qr(lang)}</div><div><h1>${esc(g.cta)}</h1><div class="u">${esc(g.url)}</div><p>${esc(g.ctaSub)}</p></div></div>
 <div class="data">${esc(g.data)}</div></div>
 <div class="ft"><span>${esc(g.foot)}</span><span>2 / 2</span></div></div>
</body></html>`;
}

const browser = await chromium.launch();
mkdirSync(OUT, { recursive: true });
for (const lang of ['bg', 'ru', 'en']) {
  const p = await browser.newPage();
  await p.setContent(page(P[lang], lang), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: join(OUT, P[lang].file), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await p.close();
  console.log(join(OUT, P[lang].file));
}
await browser.close();
