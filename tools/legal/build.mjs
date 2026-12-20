/* Правни страници Огледко: /pravna/, /pravila/, /poveritelnost/, /biskvitki/, /obrabotka/, /ii/, /podizpalniteli/
   (български без приставка, руски и английски в <страница>/ru/ и <страница>/en/).
   Текст: content/legal/<език>/<страница>.md; данни за дружеството: tools/legal/company.json ({{NAME}}, {{EIK}} …).
   Запуск от корена: node tools/legal/build.mjs   (след правка на текста или на company.json, после commit). */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from '../blog/vendor/marked.esm.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = 'https://ogledko.app';
const LANGS = ['bg', 'ru', 'en'];
export const DOCS = ['pravna', 'pravila', 'poveritelnost', 'biskvitki', 'obrabotka', 'ii', 'podizpalniteli'];
const C = JSON.parse(readFileSync(join(ROOT, 'tools/legal/company.json'), 'utf8'));
const url = (slug, l) => l === 'bg' ? `/${slug}/` : `/${slug}/${l}/`;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const T = {
  bg: { skip: 'Към съдържанието', home: 'Начало', legal: 'Правна информация', upd: 'В сила от', toc: 'Съдържание', note: 'Въпроси по документите: ', tag: 'Огледко — имоти в България', missing: 'попълва се', top: 'Към началото', print: 'Печат' },
  ru: { skip: 'К содержанию', home: 'Главная', legal: 'Правовая информация', upd: 'Действует с', toc: 'Содержание', note: 'Вопросы по документам: ', tag: 'Огледко — недвижимость в Болгарии', missing: 'заполняется', top: 'Наверх', print: 'Печать' },
  en: { skip: 'Skip to content', home: 'Home', legal: 'Legal information', upd: 'Effective from', toc: 'Contents', note: 'Questions about these documents: ', tag: 'Ogledko — homes in Bulgaria', missing: 'to be filled in', top: 'Back to top', print: 'Print' },
};
const LOGO = `<svg width="25" height="25" viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M32 7L57 32L32 57L23 48L11 55L16 41L7 32Z"/><path d="M22.5 22.5l6 6M28.5 22.5l-6 6M35.5 22.5l6 6M41.5 22.5l-6 6M22.5 35.5l6 6M28.5 35.5l-6 6M35.5 35.5l6 6M41.5 35.5l-6 6" stroke-width="3.4"/></svg>`;

function fmtDate(d, l) { return new Date(d + 'T12:00:00Z').toLocaleDateString({ bg: 'bg-BG', ru: 'ru-RU', en: 'en-GB' }[l], { day: 'numeric', month: 'long', year: 'numeric' }); }
function vars(l) {
  const v = k => (typeof C[k] === 'object' && C[k] ? C[k][l] : C[k]) || '';
  const mark = s => s ? s : `@@MISSING@@`;
  const city = v('city');
  return {
    NAME: v('name'), FORM: v('form'), EIK: C.eik, VAT: v('vat'),
    ADDRESS: city ? `${v('street')}, ${city}` : `${v('street')}, @@MISSING@@`,
    MANAGER: mark(v('manager')), EMAIL: C.email ? `[${C.email}](mailto:${C.email})` : '@@MISSING@@', COURT: v('court'),
  };
}
function load(slug, l) {
  const raw = readFileSync(join(ROOT, 'content/legal', l, slug + '.md'), 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const fm = Object.fromEntries(m[1].split('\n').map(x => x.match(/^(\w+):\s*(.*)$/)).filter(Boolean).map(x => [x[1], x[2].trim()]));
  const V = vars(l);
  let md = m[2].replace(/\{\{(\w+)\}\}/g, (_, k) => V[k] ?? `{{${k}}}`);
  // Вътрешни връзки към правните страници → същия език
  md = md.replace(/\]\(\/(\w+)\/\)/g, (s, slug) => DOCS.includes(slug) ? `](${url(slug, l)})` : s);
  return { ...fm, md };
}
function render(md, l) {
  const toc = []; const marked = new Marked({ gfm: true });
  marked.use({ renderer: {
    heading({ tokens, depth, text }) {
      const html = this.parser.parseInline(tokens); const id = 'h' + (toc.length + 1);
      if (depth === 2) toc.push({ id, text: html.replace(/<[^>]+>/g, '').replace(/^\d+\.\s*/, '') });
      return `<h${depth} id="${depth === 2 ? id : ''}">${html}</h${depth}>\n`;
    },
    link({ href, tokens }) { const ext = /^https?:/.test(href); return `<a href="${esc(href)}"${ext ? ' rel="noopener" target="_blank"' : ''}>${this.parser.parseInline(tokens)}</a>`; },
  } });
  let html = marked.parse(md).replace(/<table>/g, '<div class="tbl"><table>').replace(/<\/table>/g, '</table></div>').replace(/@@MISSING@@/g, `<mark class="lg-ph">[${T[l].missing}]</mark>`);
  // www.xxx.bg → връзка
  html = html.replace(/(^|[\s(>])(www\.[a-z0-9-]+\.[a-z]{2,})(?=[\s,).<])/g, (s, a, d) => `${a}<a href="https://${d}" rel="noopener" target="_blank">${d}</a>`);
  return { html, toc };
}

function page(slug, l, all) {
  const d = all[l][slug]; const t = T[l]; const { html, toc } = render(d.md, l);
  const home = l === 'bg' ? '/' : `/${l}/`;
  const alts = LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${SITE}${url(slug, x)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${SITE}${url(slug, 'bg')}">`;
  const sw = LANGS.map(x => `<a href="${url(slug, x)}${x === 'bg' ? '?lang=bg' : ''}" hreflang="${x}" lang="${x}"${x === l ? ' class="on" aria-current="true"' : ''}>${x.toUpperCase()}</a>`).join('');
  const nav = DOCS.map(s => `<li><a href="${url(s, l)}"${s === slug ? ' aria-current="page"' : ''}>${esc(all[l][s].short)}</a></li>`).join('');
  const crumbs = slug === 'pravna' ? [[t.home, home]] : [[t.home, home], [t.legal, url('pravna', l)]];
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: d.title, description: d.description, inLanguage: l, url: SITE + url(slug, l), dateModified: C.updated,
    publisher: { '@type': 'Organization', name: 'Огледко', legalName: C.name.en, url: SITE, taxID: C.eik, email: C.email || undefined } };
  return `<!doctype html>
<html lang="${l}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.title)} · Огледко</title>
<meta name="description" content="${esc(d.description)}">
<link rel="canonical" href="${SITE}${url(slug, l)}">
${alts}
<meta name="robots" content="index,follow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Огледко">
<meta property="og:title" content="${esc(d.title)} · Огледко">
<meta property="og:description" content="${esc(d.description)}">
<meta property="og:url" content="${SITE}${url(slug, l)}">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/icons/favicon-32.png">
<link rel="apple-touch-icon" href="/assets/icons/apple-180.png">
<meta name="theme-color" content="#c8102e">
<script src="/assets/og-theme.js?v=1"></script>
<script src="/assets/og-consent.js?v=2" defer></script>
${l === 'bg' ? `<script>(function(){try{if(/[?&]lang=bg/.test(location.search))return;var c=(document.cookie.match(/(?:^|; )og_lang=(\\w+)/)||[])[1],s=localStorage.getItem('ogledko-lang'),n=(navigator.language||'').slice(0,2),l=c||s||n;if(l==='ru'||l==='en')location.replace(location.pathname+l+'/'+location.hash)}catch(_){}})()</script>` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/tokens.css?v=2">
<link rel="stylesheet" href="/assets/og-stitch.css?v=1">
<link rel="stylesheet" href="/assets/blog.css?v=1">
<link rel="stylesheet" href="/assets/legal.css?v=1">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<body class="blog legal">
<a class="skip" href="#main">${t.skip}</a>
<header class="bh"><div class="w">
 <a class="logo" href="${home}"><i>${LOGO}</i>Огледко</a>
 <a class="bh-blog" href="${url('pravna', l)}">${esc(t.legal)}</a>
 <nav class="hnav" aria-label="Огледко">
  <span id="ogth"></span><script>OG_THEMESEL.mount('#ogth')</script>
  <span class="lang" role="group" aria-label="Language">${sw}</span>
 </nav>
</div></header>
<main id="main">
<article class="w art">
 <header class="phead">
  <nav class="crumbs" aria-label="breadcrumb">${crumbs.map(([n, u]) => `<a href="${u}">${esc(n)}</a>`).join('<i>/</i>')}<i>/</i><span aria-current="page">${esc(d.short)}</span></nav>
  <h1>${esc(d.title)}</h1>
  <p class="lead">${esc(d.description)}</p>
  <div class="pmeta"><span>${t.upd} <time datetime="${C.updated}">${fmtDate(C.updated, l)}</time></span><span><button type="button" class="lg-print" onclick="print()">${t.print}</button></span></div>
 </header>
 <div class="pgrid">
  <aside class="side">
   ${toc.length >= 3 ? `<details class="toc" open><summary>${t.toc}</summary><ol>${toc.map(h => `<li><a href="#${h.id}">${h.text}</a></li>`).join('')}</ol></details>` : ''}
   <nav class="lg-docs" aria-label="${esc(t.legal)}"><b>${esc(t.legal)}</b><ul>${nav}</ul></nav>
  </aside>
  <div class="prose">
${html}
  <p class="lg-q">${t.note}${C.email ? `<a href="mailto:${C.email}">${C.email}</a>` : `<mark class="lg-ph">[${t.missing}]</mark>`}</p>
  </div>
 </div>
</article>
</main>
<div class="band" aria-hidden="true"></div>
<footer class="bf"><div class="w">
 <a class="logo" href="${home}"><i>${LOGO}</i>Огледко</a>
 <span>© ${new Date(C.updated).getFullYear()} ${esc(C.name[l])} · ЕИК ${C.eik}</span>
 <span>${DOCS.filter(s => s !== 'pravna').slice(0, 3).map(s => `<a href="${url(s, l)}">${esc(all[l][s].short)}</a>`).join(' · ')} · <a href="${url('pravna', l)}">${esc(t.legal)}</a></span>
</div></footer>
`;
}

const all = Object.fromEntries(LANGS.map(l => [l, Object.fromEntries(DOCS.map(s => [s, load(s, l)]))]));
let n = 0, miss = 0;
for (const l of LANGS) for (const s of DOCS) {
  const out = join(ROOT, url(s, l).slice(1), 'index.html'); mkdirSync(dirname(out), { recursive: true });
  const h = page(s, l, all); writeFileSync(out, h); n++; miss += (h.match(/lg-ph/g) || []).length;
}
console.log(`Правни страници: ${n} файла${miss ? `, незаполнени полета: ${miss} (tools/legal/company.json)` : ''}.`);
