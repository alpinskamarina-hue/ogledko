#!/usr/bin/env node
/* Огледко · сборщик блога «Наръчник».
   Статьи: content/blog/<bg|ru|en>/<slug>.md  (Markdown + шапка между ---).
   Результат (коммитится в репозиторий, Vercel отдаёт как статику):
     /blog/…            болгарский (основной язык)
     /ru/blog/…, /en/blog/…
     /sitemap.xml, /robots.txt, <блог>/rss.xml
   Запуск:  node tools/blog/build.mjs            — только опубликованные статьи
            node tools/blog/build.mjs --drafts   — плюс черновики (draft: true), только для превью
   Зависимостей нет: Markdown разбирает вложенный marked (tools/blog/vendor). Инструкция: docs/BLOG.md */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { Marked, Renderer } from './vendor/marked.esm.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SITE = 'https://ogledko.app';
const DRAFTS = process.argv.includes('--drafts');
const LANGS = ['bg', 'ru', 'en'];
const BASE = { bg: '/blog/', ru: '/ru/blog/', en: '/en/blog/' };
const OUT = { bg: 'blog', ru: 'ru/blog', en: 'en/blog' };
const V = 1; // версия blog.css: повышать при изменении стилей

/* ---------- Тексты интерфейса ---------- */
const T = {
  bg: { blog: 'Наръчник', blogFull: 'Наръчник за имоти', tagline: 'Документи, такси, договори и съвети за покупка, продажба и наем на имот в България. Пишем ясно, проверяваме с брокери.',
    all: 'Всички', read: 'мин. четене', updated: 'Обновено', published: 'Публикувано', author: 'Автор', reviewed: 'Проверено от', toc: 'Съдържание', faq: 'Често задавани въпроси',
    related: 'Още по темата', back: 'Всички статии', empty: 'Първите статии идват скоро.', emptySub: 'Подготвяме ясни ръководства за документи, такси, наем и покупка на имот.',
    share: 'Изпратете на клиент', shareSub: 'Брокер ли сте? Изпратете статията на клиента си в Viber, WhatsApp или Telegram.', copy: 'Копирай връзката', copied: 'Копирано',
    ctaH: 'Брокер ли сте?', ctaP: 'Огледко отговаря на клиентите ви на три езика, записва огледи и води CRM, докато вие сте на оглед.', ctaB: 'Вземи ранен достъп', ctaD: 'Виж демото',
    how: 'Как работи', prices: 'Цени', login: 'Вход', start: 'Започни безплатно', startS: 'Започни', footer: 'ИИ секретар и CRM за брокери на имоти · Направено в България',
    draft: 'Чернова: не се публикува и не се вижда от Google.', home: 'Начало', rss: 'RSS', topic: 'Тема', articles: 'статии', defaultAuthor: 'Екипът на Огледко',
    callout: { tip: 'Съвет', note: 'Важно', warning: 'Внимание', broker: 'Съвет на брокера', example: 'Пример' }, dateLocale: 'bg-BG' },
  ru: { blog: 'Справочник', blogFull: 'Справочник по недвижимости в Болгарии', tagline: 'Документы, сборы, договоры и советы по покупке, продаже и аренде жилья в Болгарии. Пишем просто, проверяем с брокерами.',
    all: 'Все', read: 'мин. чтения', updated: 'Обновлено', published: 'Опубликовано', author: 'Автор', reviewed: 'Проверено', toc: 'Содержание', faq: 'Частые вопросы',
    related: 'Ещё по теме', back: 'Все статьи', empty: 'Первые статьи скоро.', emptySub: 'Готовим понятные инструкции про документы, сборы, аренду и покупку жилья.',
    share: 'Отправить клиенту', shareSub: 'Вы брокер? Отправьте статью клиенту в Viber, WhatsApp или Telegram.', copy: 'Скопировать ссылку', copied: 'Скопировано',
    ctaH: 'Вы брокер?', ctaP: 'Огледко отвечает вашим клиентам на трёх языках, записывает на показы и ведёт CRM, пока вы на показе.', ctaB: 'Получить ранний доступ', ctaD: 'Смотреть демо',
    how: 'Как работает', prices: 'Цены', login: 'Вход', start: 'Начать бесплатно', startS: 'Начать', footer: 'ИИ-секретарь и CRM для брокеров недвижимости · Сделано в Болгарии',
    draft: 'Черновик: не публикуется и не виден Google.', home: 'Главная', rss: 'RSS', topic: 'Тема', articles: 'статей', defaultAuthor: 'Команда Огледко',
    callout: { tip: 'Совет', note: 'Важно', warning: 'Внимание', broker: 'Совет брокера', example: 'Пример' }, dateLocale: 'ru-RU' },
  en: { blog: 'Guide', blogFull: 'Bulgarian property guide', tagline: 'Documents, fees, contracts and practical advice on buying, selling and renting property in Bulgaria. Plain words, checked with brokers.',
    all: 'All', read: 'min read', updated: 'Updated', published: 'Published', author: 'Author', reviewed: 'Reviewed by', toc: 'Contents', faq: 'Frequently asked questions',
    related: 'More on this topic', back: 'All articles', empty: 'The first articles are coming soon.', emptySub: 'We are preparing clear guides on documents, fees, renting and buying property.',
    share: 'Send to a client', shareSub: 'Are you a broker? Send this article to your client on Viber, WhatsApp or Telegram.', copy: 'Copy link', copied: 'Copied',
    ctaH: 'Are you a broker?', ctaP: 'Ogledko answers your clients in three languages, books viewings and keeps your CRM while you are out on a viewing.', ctaB: 'Get early access', ctaD: 'See the demo',
    how: 'How it works', prices: 'Pricing', login: 'Log in', start: 'Start free', startS: 'Start', footer: 'AI secretary and CRM for real estate brokers · Made in Bulgaria',
    draft: 'Draft: not published and hidden from Google.', home: 'Home', rss: 'RSS', topic: 'Topic', articles: 'articles', defaultAuthor: 'The Ogledko team',
    callout: { tip: 'Tip', note: 'Important', warning: 'Warning', broker: 'Broker’s tip', example: 'Example' }, dateLocale: 'en-GB' },
};

/* Рубрики: ключ в шапке статьи → адрес /blog/tema/<ключ>/, названия, иконка из assets/og-icons.js */
const CATS = {
  prodazhba:  { icon: 'deal',  bg: 'Продавам имот',      ru: 'Продажа',             en: 'Selling' },
  pokupka:    { icon: 'home',  bg: 'Купувам имот',       ru: 'Покупка',             en: 'Buying' },
  dokumenti:  { icon: 'doc',   bg: 'Документи и такси',  ru: 'Документы и сборы',   en: 'Documents and fees' },
  naem:       { icon: 'key',   bg: 'Наем',               ru: 'Аренда',              en: 'Renting' },
  chuzhdenci: { icon: 'globe', bg: 'За чужденци',        ru: 'Иностранцам',         en: 'For foreigners' },
  pazar:      { icon: 'stat',  bg: 'Пазар и цени',       ru: 'Рынок и цены',        en: 'Market and prices' },
  brokeri:    { icon: 'user',  bg: 'За брокери',         ru: 'Брокерам',            en: 'For brokers' },
  drugi:      { icon: 'guide', bg: 'Други',              ru: 'Разное',              en: 'Other' },
};

/* ---------- Иконки «Шев» из assets/og-icons.js ---------- */
const icoCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/og-icons.js'), 'utf8'), icoCtx);
const ico = (n, o) => icoCtx.window.OGI.svg(n, o);

/* ---------- Утилиты ---------- */
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sht',ъ:'a',ь:'y',ю:'yu',я:'ya',ё:'yo',ы:'y',э:'e' };
const slugify = s => String(s).toLowerCase().split('').map(c => TR[c] ?? c).join('').replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'section';
const write = (rel, content) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); };
const fmtDate = (d, lang) => new Date(d + 'T12:00:00Z').toLocaleDateString(T[lang].dateLocale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const stripHtml = h => h.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
const abs = u => !u ? '' : /^https?:/.test(u) ? u : SITE + (u.startsWith('/') ? u : '/' + u);
const warns = [];
const warn = (f, m) => warns.push(`  ! ${f}: ${m}`);

/* ---------- Шапка статьи: простой YAML (строки, списки, список вопросов faq) ---------- */
function unq(v) {
  v = v.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1).replace(/\\"/g, '"');
  if (v === 'true') return true; if (v === 'false') return false;
  if (v.startsWith('[') && v.endsWith(']')) return v.slice(1, -1).split(',').map(x => unq(x)).filter(x => x !== '');
  return v;
}
function parseFront(src, file) {
  const m = src.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: нет шапки между строками ---`);
  const data = {}; let key = null, item = null;
  for (const raw of m[1].split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const top = raw.match(/^([a-z_]+):\s*(.*)$/);
    if (top) { key = top[1]; item = null; data[key] = top[2].trim() === '' ? [] : unq(top[2]); continue; }
    const li = raw.match(/^\s*-\s+(.*)$/);
    if (li && key) {
      if (!Array.isArray(data[key])) data[key] = [];
      const kv = li[1].match(/^([a-z_]+):\s*(.*)$/);
      if (kv) { item = { [kv[1]]: unq(kv[2]) }; data[key].push(item); } else { item = null; data[key].push(unq(li[1])); }
      continue;
    }
    const sub = raw.match(/^\s+([a-z_]+):\s*(.*)$/);
    if (sub && item) { item[sub[1]] = unq(sub[2]); continue; }
    const cont = raw.match(/^\s+(\S.*)$/);
    if (cont && item) { const last = Object.keys(item).pop(); item[last] += ' ' + unq(cont[1]); continue; }
    warn(file, `не понял строку шапки: «${raw.trim()}»`);
  }
  return { data, body: m[2] };
}

/* ---------- Markdown → HTML ---------- */
function renderBody(md, file, lang) {
  const toc = []; const used = new Set();
  const marked = new Marked({ gfm: true });
  marked.use({ renderer: {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      if (depth === 1) { warn(file, 'заголовок # внутри текста: заголовок статьи берётся из title, в тексте начинайте с ##'); depth = 2; }
      let id = slugify(stripHtml(html)); while (used.has(id)) id += '-2'; used.add(id);
      if (depth === 2) toc.push({ id, text: stripHtml(html) });
      return `<h${depth} id="${id}"><a class="anc" href="#${id}" aria-hidden="true" tabindex="-1">#</a>${html}</h${depth}>\n`;
    },
    table(t) { return `<div class="tbl">${Renderer.prototype.table.call(this, t)}</div>\n`; },
    image({ href, title, text }) {
      const cap = title ? `<figcaption>${esc(title)}</figcaption>` : '';
      return `<figure><img src="${esc(href)}" alt="${esc(text)}" loading="lazy" decoding="async">${cap}</figure>`;
    },
    link({ href, title, tokens }) {
      const inner = this.parser.parseInline(tokens); const ext = /^https?:/.test(href) && !href.startsWith(SITE);
      return `<a href="${esc(href)}"${title ? ` title="${esc(title)}"` : ''}${ext ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>`;
    },
  } });
  let html = marked.parse(md);
  // Врезки: > [!TIP] / [!NOTE] / [!WARNING] / [!BROKER] / [!EXAMPLE] в первой строке цитаты
  html = html.replace(/<blockquote>\s*<p>\[!(TIP|NOTE|WARNING|BROKER|EXAMPLE)\]\s*([\s\S]*?)<\/blockquote>/g, (_, k, rest) => {
    const kind = k.toLowerCase(); return `<aside class="co co-${kind}"><strong class="co-t">${T[lang].callout[kind]}</strong><p>${rest}</aside>`;
  });
  html = html.replace(/<p>\s*<\/p>/g, '');
  return { html, toc };
}

/* ---------- Загрузка статей ---------- */
const posts = [];
for (const lang of LANGS) {
  const dir = path.join(ROOT, 'content/blog', lang);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort()) {
    if (f.startsWith('_')) continue; // шаблоны и заметки
    const file = `content/blog/${lang}/${f}`;
    const { data, body } = parseFront(fs.readFileSync(path.join(dir, f), 'utf8'), file);
    if (data.draft === true && !DRAFTS) continue;
    for (const req of ['title', 'description', 'date', 'category']) if (!data[req]) throw new Error(`${file}: нет обязательного поля ${req}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) throw new Error(`${file}: date должен быть в виде 2026-12-31`);
    if (data.updated && !/^\d{4}-\d{2}-\d{2}$/.test(data.updated)) throw new Error(`${file}: updated должен быть в виде 2026-12-31`);
    if (!CATS[data.category]) throw new Error(`${file}: неизвестная рубрика «${data.category}». Есть: ${Object.keys(CATS).join(', ')}`);
    const slug = data.slug || f.replace(/\.md$/, '');
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`${file}: адрес (имя файла или slug) только латиница, цифры и дефис: ${slug}`);
    if (data.description.length > 170) warn(file, `description длиннее 160 знаков (${data.description.length}), Google обрежет`);
    if (data.title.length > 70) warn(file, `title длиннее 65 знаков (${data.title.length}), Google может обрезать`);
    const { html, toc } = renderBody(body, file, lang);
    const words = stripHtml(html).split(' ').length;
    posts.push({ ...data, lang, slug, file, html, toc, words, minutes: Math.max(1, Math.round(words / 200)),
      updated: data.updated || data.date, faq: Array.isArray(data.faq) ? data.faq.filter(q => q && q.q && q.a) : [],
      tags: Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : [],
      url: BASE[lang] + slug + '/', draft: data.draft === true });
  }
}
posts.sort((a, b) => (b.date + b.updated).localeCompare(a.date + a.updated));
const byLang = l => posts.filter(p => p.lang === l);
const twins = p => p.translation ? posts.filter(q => q.translation === p.translation && q.lang !== p.lang) : [];

/* ---------- Общие куски страницы ---------- */
const LOGO = `<svg width="25" height="25" viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M32 7L57 32L32 57L23 48L11 55L16 41L7 32Z"/><path d="M22.5 22.5l6 6M28.5 22.5l-6 6M35.5 22.5l6 6M41.5 22.5l-6 6M22.5 35.5l6 6M28.5 35.5l-6 6M35.5 35.5l6 6M41.5 35.5l-6 6" stroke-width="3.4"/></svg>`;
const FLAG = { bg: 'BG', ru: 'RU', en: 'EN' };
const ogImg = cat => `/assets/blog/og-${CATS[cat] ? cat : 'blog'}.png`;

function head({ lang, title, desc, url, image, type = 'website', alternates = [], noindex, ld = [], extra = '' }) {
  return `<!doctype html>
<html lang="${lang}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
${alternates.map(a => `<link rel="alternate" hreflang="${a.lang}" href="${SITE}${a.url}">`).join('\n')}
${noindex ? '<meta name="robots" content="noindex,nofollow">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Огледко">
<meta property="og:locale" content="${{ bg: 'bg_BG', ru: 'ru_RU', en: 'en_GB' }[lang]}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${abs(image)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="Огледко · ${esc(T[lang].blog)}" href="${SITE}${BASE[lang]}rss.xml">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/icons/favicon-32.png">
<link rel="apple-touch-icon" href="/assets/icons/apple-180.png">
<meta name="theme-color" content="#c8102e">
<script src="/assets/og-theme.js?v=1"></script>
<script src="/assets/og-consent.js?v=3" defer></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/tokens.css?v=2">
<link rel="stylesheet" href="/assets/og-stitch.css?v=1">
<link rel="stylesheet" href="/assets/blog.css?v=${V}">
${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
${extra}`;
}

function header(lang, langLinks) {
  const t = T[lang]; const home = lang === 'bg' ? '/pro/' : `/pro/${lang}/`; // блог для брокеров: «домой» = лендинг Огледко Pro
  const sw = LANGS.map(l => langLinks[l] ? `<a href="${langLinks[l]}" hreflang="${l}"${l === lang ? ' class="on" aria-current="true"' : ''}>${FLAG[l]}</a>` : '').join('');
  return `<a class="skip" href="#main">${lang === 'en' ? 'Skip to content' : lang === 'ru' ? 'К содержанию' : 'Към съдържанието'}</a>
<header class="bh"><div class="w">
 <a class="logo" href="${home}"><i>${LOGO}</i>Огледко</a>
 <a class="bh-blog" href="${BASE[lang]}">${esc(t.blog)}</a>
 <nav class="hnav" aria-label="Огледко"><a class="lnk" href="${home}#kak">${esc(t.how)}</a><a class="lnk" href="${home}ceni/">${esc(t.prices)}</a><a class="lnk" href="/login/">${esc(t.login)}</a>
  <span id="ogth"></span><script>OG_THEMESEL.mount('#ogth')</script>
  <span class="lang" role="group" aria-label="Language">${sw}</span>
  <a class="btn pri sm" href="/login/"><span class="lg">${esc(t.start)}</span><span class="sm">${esc(t.startS)}</span></a></nav>
</div></header>`;
}

function footer(lang) {
  const t = T[lang]; const home = lang === 'bg' ? '/pro/' : `/pro/${lang}/`;
  return `<div class="band" aria-hidden="true"></div>
<footer class="bf"><div class="w">
 <a class="logo" href="${home}"><i>${LOGO}</i>Огледко</a>
 <span>${esc(t.footer)}</span>
 <span><a href="${BASE[lang]}">${esc(t.blog)}</a> · <a href="${BASE[lang]}rss.xml">${t.rss}</a> · <a href="/login/">${esc(t.login)}</a> · <a href="${lang === 'bg' ? '/pravila/' : `/pravila/${lang}/`}">${{ bg: 'Общи условия', ru: 'Общие условия', en: 'Terms' }[lang]}</a> · <a href="${lang === 'bg' ? '/poveritelnost/' : `/poveritelnost/${lang}/`}">${{ bg: 'Поверителност', ru: 'Конфиденциальность', en: 'Privacy' }[lang]}</a></span>
</div></footer>`;
}

const cover = (p, big) => `<div class="cv cv-${p.category}${big ? ' big' : ''}" aria-hidden="true">${p.cover ? `<img src="${esc(p.cover)}" alt="" loading="${big ? 'eager' : 'lazy'}">` : `<span class="cv-ic">${ico(CATS[p.category].icon, { size: 48 })}</span>`}</div>`;

function card(p) {
  const t = T[p.lang];
  return `<article class="card">
 <a class="card-a" href="${p.url}">${cover(p)}
  <div class="card-b"><span class="og-tag">${ico(CATS[p.category].icon, { size: 14 })}${esc(CATS[p.category][p.lang])}</span>${p.draft ? ' <span class="og-tag og-tag--warn">draft</span>' : ''}
   <h3>${esc(p.title)}</h3><p>${esc(p.description)}</p>
   <small>${fmtDate(p.updated, p.lang)} · ${p.minutes} ${t.read}</small></div></a>
</article>`;
}

function chips(lang, list, active) {
  const t = T[lang]; const used = Object.keys(CATS).filter(c => list.some(p => p.category === c));
  if (!used.length) return '';
  return `<nav class="chips" aria-label="${esc(t.topic)}"><a href="${BASE[lang]}"${!active ? ' class="on" aria-current="page"' : ''}>${esc(t.all)}</a>${used.map(c =>
    `<a href="${BASE[lang]}tema/${c}/"${active === c ? ' class="on" aria-current="page"' : ''}>${ico(CATS[c].icon, { size: 16 })}${esc(CATS[c][lang])}</a>`).join('')}</nav>`;
}

const ORG = { '@type': 'Organization', name: 'Огледко', url: SITE + '/', logo: { '@type': 'ImageObject', url: SITE + '/assets/icons/apple-180.png' } };

/* ---------- Список статей (главная блога и рубрики) ---------- */
function listPage(lang, cat) {
  const t = T[lang]; const all = byLang(lang); const list = cat ? all.filter(p => p.category === cat) : all;
  const url = cat ? `${BASE[lang]}tema/${cat}/` : BASE[lang];
  const title = cat ? `${CATS[cat][lang]} · ${t.blog} · Огледко` : `${t.blogFull} · Огледко`;
  const desc = cat ? `${CATS[cat][lang]}: ${t.tagline}` : t.tagline;
  const langLinks = Object.fromEntries(LANGS.map(l => [l, byLang(l).length || l === lang ? (cat ? (byLang(l).some(p => p.category === cat) ? `${BASE[l]}tema/${cat}/` : BASE[l]) : BASE[l]) : null]));
  const alternates = LANGS.filter(l => byLang(l).length && (!cat || byLang(l).some(p => p.category === cat))).map(l => ({ lang: l, url: cat ? `${BASE[l]}tema/${cat}/` : BASE[l] }));
  if (alternates.length > 1) alternates.push({ lang: 'x-default', url: cat ? `${BASE.bg}tema/${cat}/` : BASE.bg });
  const crumbs = [{ name: t.home, url: lang === 'bg' ? '/pro/' : `/pro/${lang}/` }, { name: t.blog, url: BASE[lang] }].concat(cat ? [{ name: CATS[cat][lang], url }] : []);
  const ld = [{ '@context': 'https://schema.org', '@type': cat ? 'CollectionPage' : 'Blog', name: cat ? CATS[cat][lang] : t.blogFull, description: desc, url: SITE + url, inLanguage: lang, publisher: ORG,
      ...(cat ? {} : { blogPost: list.filter(p => !p.draft).slice(0, 20).map(p => ({ '@type': 'BlogPosting', headline: p.title, url: SITE + p.url, datePublished: p.date, dateModified: p.updated })) }) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + c.url })) }];
  const [first, ...rest] = list;
  const body = list.length ? `${first ? `<div class="feat">${card(first)}</div>` : ''}${rest.length ? `<div class="grid">${rest.map(card).join('\n')}</div>` : ''}`
    : `<div class="empty"><span class="empty-ic">${ico('guide', { size: 40 })}</span><h2>${esc(t.empty)}</h2><p>${esc(t.emptySub)}</p></div>`;
  return head({ lang, title, desc, url, image: ogImg(cat || 'blog'), alternates, noindex: !list.some(p => !p.draft), ld }) + `
<body class="blog">
${header(lang, langLinks)}
<main id="main">
<section class="bhero"><div class="w">
 <nav class="crumbs" aria-label="breadcrumb">${crumbs.map((c, i) => i < crumbs.length - 1 ? `<a href="${c.url}">${esc(c.name)}</a>` : `<span aria-current="page">${esc(c.name)}</span>`).join('<i>/</i>')}</nav>
 <h1>${esc(cat ? CATS[cat][lang] : t.blogFull)}</h1>
 <p class="lead">${esc(t.tagline)}</p>
 ${chips(lang, all, cat)}
</div></section>
<section class="blist"><div class="w">${body}</div></section>
${cta(lang)}
</main>
${footer(lang)}
`;
}

function cta(lang) {
  const t = T[lang]; const demo = lang === 'bg' ? '/app/?demo' : `/app/?demo&lang=${lang}`;
  return `<section class="bcta"><div class="w"><div class="bcta-in">
 <span class="eyebrow">${esc(t.ctaH)}</span>
 <p>${esc(t.ctaP)}</p>
 <div class="ctas"><a class="btn pri" href="/login/">${esc(t.ctaB)}</a><a class="btn sec" href="${demo}">${esc(t.ctaD)}</a></div>
</div></div></section>`;
}

/* ---------- Страница статьи ---------- */
function postPage(p) {
  const t = T[p.lang]; const tw = twins(p);
  const langLinks = Object.fromEntries(LANGS.map(l => [l, l === p.lang ? p.url : (tw.find(q => q.lang === l)?.url || (byLang(l).length ? BASE[l] : null))]));
  const alternates = tw.length ? [p, ...tw].map(q => ({ lang: q.lang, url: q.url })).concat([{ lang: 'x-default', url: ([p, ...tw].find(q => q.lang === 'bg') || p).url }]) : [];
  const crumbs = [{ name: t.home, url: p.lang === 'bg' ? '/pro/' : `/pro/${p.lang}/` }, { name: t.blog, url: BASE[p.lang] }, { name: CATS[p.category][p.lang], url: `${BASE[p.lang]}tema/${p.category}/` }];
  const image = p.cover ? abs(p.cover) : abs(ogImg(p.category));
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, image, datePublished: p.date, dateModified: p.updated,
      inLanguage: p.lang, mainEntityOfPage: SITE + p.url, url: SITE + p.url, wordCount: p.words, articleSection: CATS[p.category][p.lang],
      ...(p.tags.length ? { keywords: p.tags.join(', ') } : {}),
      author: p.author ? { '@type': 'Person', name: p.author } : ORG, publisher: ORG,
      ...(p.reviewed_by ? { reviewedBy: { '@type': 'Person', name: p.reviewed_by } } : {}) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.concat([{ name: p.title, url: p.url }]).map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + c.url })) },
  ];
  if (p.faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(q => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } })) });
  const related = byLang(p.lang).filter(q => q !== p && q.category === p.category).slice(0, 3);
  const more = related.length < 3 ? byLang(p.lang).filter(q => q !== p && !related.includes(q)).slice(0, 3 - related.length) : [];
  const meta = `<div class="pmeta">
  <span>${ico('date', { size: 16 })}${p.updated !== p.date ? `${t.updated} <time datetime="${p.updated}">${fmtDate(p.updated, p.lang)}</time>` : `<time datetime="${p.date}">${fmtDate(p.date, p.lang)}</time>`}</span>
  <span>${ico('clock', { size: 16 })}${p.minutes} ${t.read}</span>
  <span>${ico('user', { size: 16 })}${esc(p.author || t.defaultAuthor)}</span>
  ${p.reviewed_by ? `<span class="rev">${ico('check', { size: 16 })}${t.reviewed}: ${esc(p.reviewed_by)}${p.reviewed_at ? `, ${fmtDate(p.reviewed_at, p.lang)}` : ''}</span>` : ''}
 </div>`;
  const toc = p.toc.length >= 3 ? `<details class="toc" open><summary>${esc(t.toc)}</summary><ol>${p.toc.map(h => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}</ol></details>` : '';
  const faq = p.faq.length ? `<section class="faq" aria-labelledby="faq-h"><h2 id="faq-h">${esc(t.faq)}</h2>${p.faq.map(q => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join('')}</section>` : '';
  const shareUrl = SITE + p.url; const enc = encodeURIComponent; const msg = enc(p.title + ' ' + shareUrl);
  const share = `<section class="share" aria-labelledby="sh-h"><h2 id="sh-h">${ico('share', { size: 20 })}${esc(t.share)}</h2><p>${esc(t.shareSub)}</p>
  <div class="share-b"><a class="sb vb" href="viber://forward?text=${msg}">Viber</a><a class="sb wa" href="https://wa.me/?text=${msg}" target="_blank" rel="noopener">WhatsApp</a><a class="sb tg" href="https://t.me/share/url?url=${enc(shareUrl)}&amp;text=${enc(p.title)}" target="_blank" rel="noopener">Telegram</a><button class="sb cp" type="button" data-copy="${esc(shareUrl)}" data-done="${esc(t.copied)}">${ico('link', { size: 16 })}<span>${esc(t.copy)}</span></button></div></section>`;
  return head({ lang: p.lang, title: `${p.title} · Огледко`, desc: p.description, url: p.url, image, type: 'article', alternates, noindex: p.draft || p.noindex === true, ld,
    extra: `<meta property="article:published_time" content="${p.date}"><meta property="article:modified_time" content="${p.updated}"><meta property="article:section" content="${esc(CATS[p.category][p.lang])}">` }) + `
<body class="blog post">
${header(p.lang, langLinks)}
${p.draft ? `<div class="draftbar">${esc(t.draft)}</div>` : ''}
<main id="main">
<article class="w art">
 <header class="phead">
  <nav class="crumbs" aria-label="breadcrumb">${crumbs.map(c => `<a href="${c.url}">${esc(c.name)}</a>`).join('<i>/</i>')}</nav>
  <h1>${esc(p.title)}</h1>
  <p class="lead">${esc(p.description)}</p>
  ${meta}
 </header>
 ${cover(p, true)}
 <div class="pgrid">
  <aside class="side">${toc}</aside>
  <div class="prose">
${p.html}
${faq}
${share}
  </div>
 </div>
</article>
${related.concat(more).length ? `<section class="rel"><div class="w"><h2 class="og-hx">${esc(t.related)}</h2><div class="grid">${related.concat(more).map(card).join('\n')}</div><p class="back"><a href="${BASE[p.lang]}">${ico('back', { size: 16 })}${esc(t.back)}</a></p></div></section>` : ''}
${cta(p.lang)}
</main>
${footer(p.lang)}
<script>document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){var u=b.getAttribute('data-copy');function ok(){b.querySelector('span').textContent=b.getAttribute('data-done')}if(navigator.share&&matchMedia('(pointer:coarse)').matches){navigator.share({title:document.title,url:u}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(u).then(ok)}})})</script>
`;
}

/* ---------- RSS ---------- */
function rss(lang) {
  const t = T[lang]; const list = byLang(lang).filter(p => !p.draft).slice(0, 30);
  const x = s => esc(s).replace(/&quot;/g, '"');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Огледко · ${x(t.blogFull)}</title>
<link>${SITE}${BASE[lang]}</link>
<atom:link href="${SITE}${BASE[lang]}rss.xml" rel="self" type="application/rss+xml"/>
<description>${x(t.tagline)}</description>
<language>${lang}</language>
${list.map(p => `<item><title>${x(p.title)}</title><link>${SITE}${p.url}</link><guid isPermaLink="true">${SITE}${p.url}</guid><pubDate>${new Date(p.date + 'T08:00:00Z').toUTCString()}</pubDate><category>${x(CATS[p.category][lang])}</category><description>${x(p.description)}</description></item>`).join('\n')}
</channel>
</rss>
`;
}

/* ---------- Сборка ---------- */
// старые страницы блога удаляем целиком (чтобы удалённая статья не осталась на сайте)
for (const l of LANGS) fs.rmSync(path.join(ROOT, OUT[l]), { recursive: true, force: true });

// Лендинг и цены на трёх языках (версии /ru/ и /en/ собирает tools/lang/build.mjs)
// Портал на главной (/, /ru/, /en/), Огледко Pro (/pro/, /pro/ru/, /pro/en/), цены Pro, Owner (/owner/…) и Build (/build/…)
const langUrl = (p, l) => l === 'bg' ? p : p === '/' ? `/${l}/` : p.replace(/^\/(pro|owner|build)\//, `/$1/${l}/`);
const landAlt = p => ['bg', 'ru', 'en'].map(l => ({ lang: l, url: langUrl(p, l) })).concat([{ lang: 'x-default', url: p }]);
const urls = [];
for (const [p, pri] of [['/', '1.0'], ['/pro/', '0.9'], ['/owner/', '0.8'], ['/build/', '0.8'], ['/pro/ceni/', '0.6']]) for (const l of ['bg', 'ru', 'en']) urls.push({ loc: langUrl(p, l), pri: l === 'bg' ? pri : String(Math.max(0.5, +pri - 0.1).toFixed(1)), alt: landAlt(p) });
// Правни страници (tools/legal/build.mjs): /<страница>/, /<страница>/ru/, /<страница>/en/
for (const s of ['pravna', 'pravila', 'poveritelnost', 'biskvitki', 'obrabotka', 'ii', 'podizpalniteli']) {
  const alt = ['bg', 'ru', 'en'].map(l => ({ lang: l, url: l === 'bg' ? `/${s}/` : `/${s}/${l}/` })).concat([{ lang: 'x-default', url: `/${s}/` }]);
  for (const a of alt.slice(0, 3)) urls.push({ loc: a.url, pri: '0.3', alt });
}
for (const lang of LANGS) {
  const list = byLang(lang);
  if (!list.length && lang !== 'bg') continue; // пустой язык не создаём, кроме основного
  write(`${OUT[lang]}/index.html`, listPage(lang));
  write(`${OUT[lang]}/rss.xml`, rss(lang));
  if (list.some(p => !p.draft)) urls.push({ loc: BASE[lang], last: list.filter(p => !p.draft)[0].updated, pri: '0.8' });
  for (const c of Object.keys(CATS)) {
    const inCat = list.filter(p => p.category === c); if (!inCat.length) continue;
    write(`${OUT[lang]}/tema/${c}/index.html`, listPage(lang, c));
    if (inCat.some(p => !p.draft)) urls.push({ loc: `${BASE[lang]}tema/${c}/`, last: inCat.filter(p => !p.draft)[0].updated, pri: '0.5' });
  }
  for (const p of list) {
    write(`${OUT[lang]}/${p.slug}/index.html`, postPage(p));
    if (!p.draft && p.noindex !== true) urls.push({ loc: p.url, last: p.updated, pri: '0.7', alt: twins(p).length ? [p, ...twins(p)] : null });
  }
}
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map(u => `<url><loc>${SITE}${u.loc}</loc>${u.last ? `<lastmod>${u.last}</lastmod>` : ''}<priority>${u.pri}</priority>${u.alt ? u.alt.map(a => `<xhtml:link rel="alternate" hreflang="${a.lang}" href="${SITE}${a.url}"/>`).join('') : ''}</url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *
Allow: /
Disallow: /app/
Disallow: /api/
Disallow: /login/
Disallow: /ds/

Sitemap: ${SITE}/sitemap.xml
Sitemap: ${SITE}/voprosy/sitemap.xml
`);

const pub = posts.filter(p => !p.draft).length, dr = posts.length - pub;
console.log(`Блог собран: ${pub} опубликовано${dr ? `, ${dr} черновиков (--drafts)` : ''}; ${LANGS.map(l => `${l}: ${byLang(l).length}`).join(', ')}; в sitemap ${urls.length} адресов.`);
if (warns.length) console.log('Замечания:\n' + warns.join('\n'));
