// Сборка языковых версий лендинга брокеров (Огледко Pro): /pro/ru/, /pro/en/, /pro/ru/ceni/, /pro/en/ceni/ из болгарских pro/index.html и pro/ceni/index.html,
// и языковых копий портала /ru/, /en/ из index.html (портал сам переводится в браузере, тут только язык, заголовок и canonical).
// Текст переводится тем же словарём, что и в браузере (assets/i18n.js + assets/i18n-landing.js), и сохраняется
// в HTML, чтобы поисковики и ИИ-ассистенты видели готовый русский/английский текст без JavaScript.
// Запуск из корня репозитория: node tools/lang/build.mjs   (нужен Playwright с Chromium)
// После правок лендинга, цен или словаря пересобрать и закоммитить ru/ и en/.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // глобальный Playwright
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';

const ROOT = process.cwd();
const SITE = 'https://ogledko.app';
const PAGES = [{ src: 'pro/index.html', sub: '' }, { src: 'pro/ceni/index.html', sub: 'ceni/' }];
const LOCALE = { bg: 'bg_BG', ru: 'ru_RU', en: 'en_GB' };

const TYPES = { '.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const srv = createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p === '/__blank') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end('<!doctype html><meta charset=utf-8><title>x</title><body></body>'); }
  try { const b = readFileSync(join(ROOT, p)); r.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
const port = srv.address().port;
const browser = await chromium.launch();

// Внутренние ссылки ведут на ту же языковую версию
function relink(href, lang) {
  if (!href || !href.startsWith('/') || href.startsWith('//')) return href;
  const [pathq, hash = ''] = href.split('#');
  const h = hash ? '#' + hash : '';
  if (pathq === '' ) return href;
  if (pathq === '/') return `/${lang}/${h}`;
  if (pathq === '/pro/') return `/pro/${lang}/${h}`;
  if (pathq === '/pro/ceni/') return `/pro/${lang}/ceni/${h}`;
  if (pathq.startsWith('/app/') || pathq.startsWith('/login/')) return pathq + (pathq.includes('?') ? '&' : '?') + 'lang=' + lang + h;
  return href;
}

for (const lang of ['ru', 'en']) {
  const page = await browser.newPage();
  await page.addInitScript(l => { window.OG_FORCE_LANG = l; }, lang);
  page.on('pageerror', e => console.error('pageerror', e.message));
  await page.goto(`http://localhost:${port}/__blank`);
  await page.addScriptTag({ url: '/assets/i18n.js' });
  await page.addScriptTag({ url: '/assets/i18n-landing.js' });
  for (const pg of PAGES) {
    const src = readFileSync(join(ROOT, pg.src), 'utf8');
    let html = await page.evaluate(([src]) => {
      const d = new DOMParser().parseFromString(src, 'text/html');
      d.title = window.OG_T(d.title);
      for (const m of d.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"]')) m.setAttribute('content', window.OG_T(m.getAttribute('content')));
      window.OG_WALK(d.body);
      return '<!doctype html>\n' + d.documentElement.outerHTML;
    }, [src]);
    const url = `/pro/${lang}/${pg.sub}`;
    html = html.replace(/<html lang="bg">/, `<html lang="${lang}">`)
      .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}${url}">`)
      .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITE}${url}">`)
      .replace(/<meta property="og:locale" content="[^"]*">/, `<meta property="og:locale" content="${LOCALE[lang]}">`)
      .replace('<!--lang-->', `<!--lang: собрано tools/lang/build.mjs из ${pg.src}, не править руками-->\n<script>window.OG_FORCE_LANG='${lang}';window.OG_PRE=1</script>`)
      .replace(/(<a\b[^>]*?\shref=")([^"]*)(")/g, (m, a, h, b) => a + relink(h.replace(/&amp;/g, '&'), lang).replace(/&/g, '&amp;') + b);
    const out = join(ROOT, url, 'index.html');
    mkdirSync(join(ROOT, url), { recursive: true });
    writeFileSync(out, html);
    const left = (html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').match(/>[^<]*[А-Яа-яЁё][^<]*</g) || []).length;
    console.log(`${url} ← ${pg.src}${lang === 'en' ? ` (строк с кириллицей: ${left})` : ''}`);
  }
  await page.close();
}
await browser.close(); srv.close();

// Портал: /ru/ и /en/ — копии index.html с выбранным языком (текст переводит сам портал), свой title/description/canonical
const PT = {
  ru: ['Огледко — недвижимость в Болгарии: поиск жилья словами, цена с расходами', 'Опишите, какое жильё ищете в Болгарии: Рада подберёт объекты брокеров, покажет итоговую цену с налогом и нотариусом, район и время для показа. На русском, английском и болгарском.'],
  en: ['Ogledko — property in Bulgaria: search in plain words, price with all costs', 'Describe the home you want in Bulgaria: Rada finds listings from local brokers and shows the total price with tax and notary, the area and free viewing times. In English, Russian and Bulgarian.'],
};
// FAQ портала (assets/portal-faq.js) → FAQPage JSON-LD в <head>: болгарский пишется в сам index.html, ru/en — в копии
await import(new URL('../../assets/portal-faq.js', import.meta.url));
const FAQ_RE = /<script type="application\/ld\+json" id="faqld">[\s\S]*?<\/script>/;
const faqLd = lang => `<script type="application/ld+json" id="faqld">${globalThis.OG_FAQ_LD(lang)}</script>`;
let portal = readFileSync(join(ROOT, 'index.html'), 'utf8');
portal = FAQ_RE.test(portal) ? portal.replace(FAQ_RE, faqLd('bg')) : portal.replace('<!--lang-->', faqLd('bg') + '\n<!--lang-->');
writeFileSync(join(ROOT, 'index.html'), portal);
for (const lang of ['ru', 'en']) {
  const html = portal.replace(FAQ_RE, faqLd(lang)).replace(/<html lang="bg">/, `<html lang="${lang}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${PT[lang][0]}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${PT[lang][1]}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${PT[lang][0]}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${PT[lang][1]}">`)
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}/${lang}/">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITE}/${lang}/">`)
    .replace(/<meta property="og:locale" content="[^"]*">/, `<meta property="og:locale" content="${LOCALE[lang]}">`)
    .replace('<!--lang-->', `<!--lang: собрано tools/lang/build.mjs из index.html, не править руками-->\n<script>window.OG_FORCE_LANG='${lang}'</script>`);
  mkdirSync(join(ROOT, lang), { recursive: true });
  writeFileSync(join(ROOT, lang, 'index.html'), html);
  console.log(`/${lang}/ ← index.html (портал)`);
}
