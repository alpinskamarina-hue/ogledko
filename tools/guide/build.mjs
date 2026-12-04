// PDF-гид для портала: guide/<file>.pdf на трёх языках из tools/guide/content.mjs.
// Запуск из корня репозитория: node tools/guide/build.mjs [fonts.css]
// fonts.css — необязательный файл с @font-face (Unbounded/Manrope в base64); без него берутся системные шрифты.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { G } from './content.mjs';
import { cover, COVER_CSS } from './covers.mjs';
const V = process.env.COVER || 'sea';
const EXTRA = { bg: { brand: 'Огледко', year4: 'Издание 2026', sea: 'Черно море', cities: ['Варна', 'Бургас', 'Несебър', 'Созопол'] }, ru: { brand: 'Огледко', year4: 'Издание 2026', sea: 'Чёрное море', cities: ['Варна', 'Бургас', 'Несебр', 'Созополь'] }, en: { brand: 'Ogledko', year4: '2026 edition', sea: 'Black Sea', cities: ['Varna', 'Burgas', 'Nesebar', 'Sozopol'] } };

const ROOT = process.cwd();
// Обложка: фото tools/guide/cover-beach.jpg (пляж и флаг, сгенерировано ИИ). COVER_IMG= (пусто) — рисованная сцена COVER=sea|flag|map.
const IMG_FILE = process.env.COVER_IMG ?? join(ROOT, 'tools/guide/cover-beach.jpg');
const IMG = IMG_FILE ? 'data:image/jpeg;base64,' + readFileSync(IMG_FILE).toString('base64') : '';
const fonts = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : '';
const logo = readFileSync(join(ROOT, 'assets/icons/icon.svg'), 'utf8');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ul = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const X = (cx, cy, s = 3) => `M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`;
const stitch = Array.from({ length: 34 }, (_, i) => X(10 + i * 16, 8)).join('');

function page(g, lang) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fonts}
@page{size:A4;margin:0}
*{box-sizing:border-box}body{margin:0;font:400 10.5pt/1.5 Manrope,Inter,'DejaVu Sans',sans-serif;color:#1c1712}
.pg{width:210mm;height:297mm;padding:16mm 16mm 14mm;position:relative;page-break-after:always;overflow:hidden;background:#fbf7f0}
.pg:last-child{page-break-after:auto}
h1,h2{font-family:Unbounded,Inter,sans-serif;font-weight:700;margin:0}
h2{font-size:15pt;margin:0 0 4mm;display:flex;align-items:center;gap:3mm}h2::before{content:"";width:3mm;height:3mm;background:#c8102e;transform:rotate(45deg);flex:none}
.sec{margin-bottom:8mm}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.box{background:#fff;border:1px solid #e7dfd2;border-radius:4mm;padding:4mm 5mm}.box b{display:block;font-size:11pt;margin-bottom:1mm}
.steps{counter-reset:s;display:grid;gap:3mm}.steps .box{padding-left:14mm;position:relative}.steps .box::before{counter-increment:s;content:counter(s);position:absolute;left:4mm;top:4mm;width:7mm;height:7mm;border-radius:50%;background:#c8102e;color:#fff;font:800 10pt Manrope,sans-serif;display:grid;place-items:center}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e7dfd2;border-radius:4mm;overflow:hidden}td{padding:3mm 5mm;border-bottom:1px dashed #e7dfd2}td:last-child{text-align:right;font-weight:800;white-space:nowrap}tr:last-child td{border:0;background:#fbe9ea;font-weight:800;color:#a50d26}
.note{font-size:9.5pt;color:#6b6157;margin-top:2mm}
ul{margin:0;padding-left:5mm}li{margin:1.2mm 0}
.chk li{list-style:none;margin-left:-5mm;padding-left:7mm;position:relative}.chk li::before{content:"";position:absolute;left:0;top:1.3mm;width:3.4mm;height:3.4mm;border:1.5px solid #c8102e;border-radius:1mm}
.us{background:#c8102e;color:#fff;border-radius:5mm;padding:6mm 7mm}.us h2{color:#fff}.us h2::before{background:#fff}.us p{margin:0;font-size:11.5pt}
.ft{position:absolute;left:16mm;right:16mm;bottom:8mm;font-size:8.5pt;color:#8a7f73;display:flex;justify-content:space-between}
${COVER_CSS}
</style></head><body>
${cover({ ...g, ...EXTRA[lang] }, logo, V, esc, IMG)}
<div class="pg">
 <div class="sec"><h2>${esc(g.who[0])}</h2><div class="grid" style="grid-template-columns:1fr 1fr 1fr">${g.who[1].map(([b, x]) => `<div class="box"><b>${esc(b)}</b>${esc(x)}</div>`).join('')}</div></div>
 <div class="sec"><h2>${esc(g.steps[0])}</h2><div class="steps">${g.steps[1].map(([b, x]) => `<div class="box"><b>${esc(b)}</b>${esc(x)}</div>`).join('')}</div></div>
 <div class="ft"><span>${esc(g.foot)}</span><span>2</span></div></div>
<div class="pg">
 <div class="sec"><h2>${esc(g.costs[0])}</h2><p style="margin:0 0 3mm;font-weight:700">${esc(g.costs[1])}</p><table>${g.costs[2].map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table><div class="note">${esc(g.costs[3])}</div></div>
 <div class="grid sec"><div class="box"><h2 style="font-size:12.5pt">${esc(g.docs[0])}</h2>${ul(g.docs[1])}</div><div class="box"><h2 style="font-size:12.5pt">${esc(g.remote[0])}</h2>${ul(g.remote[1])}</div></div>
 <div class="sec box"><h2 style="font-size:12.5pt">${esc(g.year[0])}</h2>${ul(g.year[1])}</div>
 <div class="ft"><span>${esc(g.foot)}</span><span>3</span></div></div>
<div class="pg">
 <div class="sec"><h2>${esc(g.check[0])}</h2><div class="box chk">${ul(g.check[1])}</div></div>
 <div class="us"><h2>${esc(g.us[0])}</h2><p>${esc(g.us[1])}</p></div>
 <div class="ft"><span>${esc(g.foot)}</span><span>4</span></div></div>
</body></html>`;
}

const browser = await chromium.launch();

const OUT = process.env.OUT || join(ROOT, 'guide');
mkdirSync(OUT, { recursive: true });
for (const lang of (process.env.LANGS || 'bg,ru,en').split(',')) {
  const p = await browser.newPage();
  await p.setContent(page(G[lang], lang), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: join(OUT, G[lang].file), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await p.close();
  console.log('guide/' + G[lang].file);
}
await browser.close();
writeFileSync(join(ROOT, 'guide', 'files.json'), JSON.stringify(Object.fromEntries(Object.entries(G).map(([l, g]) => [l, '/guide/' + g.file]))));
