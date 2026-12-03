/* Картинки для превью ссылок (og:image 1200×630) по рубрикам: assets/blog/og-<рубрика>.png.
   Нужен Playwright с Chromium. Запуск: node tools/blog/og-images.cjs  (нужно только при новой рубрике) */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/og-icons.js'), 'utf8'), ctx);
const band = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(ROOT, 'assets/orn/band-l.svg')).toString('base64');
const CATS = { blog: ['guide', 'Наръчник за имоти'], prodazhba: ['deal', 'Продавам имот'], pokupka: ['home', 'Купувам имот'], dokumenti: ['doc', 'Документи и такси'],
  naem: ['key', 'Наем'], chuzhdenci: ['globe', 'За чужденци'], pazar: ['stat', 'Пазар и цени'], brokeri: ['user', 'За брокери'], drugi: ['guide', 'Наръчник'] };
const LOGO = '<svg width="44" height="44" viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"><path d="M32 7L57 32L32 57L23 48L11 55L16 41L7 32Z"/><path d="M22.5 22.5l6 6M28.5 22.5l-6 6M35.5 22.5l6 6M41.5 22.5l-6 6M22.5 35.5l6 6M28.5 35.5l-6 6M35.5 35.5l6 6M41.5 35.5l-6 6" stroke-width="3.4"/></svg>';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [k, [icon, name]] of Object.entries(CATS)) {
    await p.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@700&family=Manrope:wght@700&display=swap" rel="stylesheet"></head>
<body style="margin:0;width:1200px;height:630px;background:#efe6d6;position:relative;overflow:hidden;font-family:Manrope">
<div style="position:absolute;left:0;right:0;top:28px;height:50px;background:url(${band}) repeat-x center/auto 50px"></div>
<div style="position:absolute;left:0;right:0;bottom:28px;height:50px;background:url(${band}) repeat-x center/auto 50px"></div>
<div style="position:absolute;left:110px;top:50%;width:250px;height:250px;transform:translateY(-50%) rotate(45deg);background:#fffdf8;border:4px dashed rgba(200,16,46,.55);border-radius:44px;display:grid;place-items:center">
 <div style="transform:rotate(-45deg);color:#1b1a17">${ctx.window.OGI.svg(icon, { size: 120 })}</div></div>
<div style="position:absolute;left:470px;right:80px;top:50%;transform:translateY(-50%)">
 <div style="display:flex;align-items:center;gap:16px;font:700 38px Unbounded;color:#1b1a17"><span style="width:64px;height:64px;border-radius:18px;background:#c8102e;display:grid;place-items:center">${LOGO}</span>Огледко</div>
 <div style="font:700 60px/1.1 Unbounded;color:#c8102e;margin-top:30px">${name}</div>
 <div style="font:700 26px Manrope;color:#6b6458;margin-top:18px">Документи, такси, договори и съвети за имоти в България</div></div>
</body></html>`, { waitUntil: 'networkidle' });
    await p.screenshot({ path: path.join(ROOT, `assets/blog/og-${k}.png`) });
  }
  await b.close(); console.log('OK');
})();
