// Раздел «Вопросы» портала: /voprosy/ (BG), /ru/voprosy/, /en/questions/ и статьи /voprosy/<slug>/.
// Страницы рисуются здесь из базы (RPC qa_public_list / qa_public_get, 103_voprosy.sql), готовым HTML: Google, Bing и ИИ-поиск
// читают текст и голоса брокеров без JavaScript. «Опубликовать» в Штабе = статья на сайте через ≤5 минут (кэш CDN).
// ?demo — примерные статьи из api/_q/demo.js (всегда noindex). ?sitemap=1 — карта раздела для robots.txt.
// Markdown статьи как в блоге (шапка между ---): title = вопрос, short = короткий ответ, description, category, audience (in|abroad|both),
// faq, reviewed_by/reviewed_at, sources, tags. «> [!GOLOS] подсказка» — место для голоса брокера, на сайте не показывается.
const SLUG = require('../assets/slug.js');
const DEMO = require('./_q/demo.js');

const SITE = 'https://ogledko.app';
const SB = 'https://grjsklkpunjvkdkelkpl.supabase.co';
const KEY = 'sb_publishable_YDsfWsPIasDTPFGsI93vmQ_ItzxsO8v';
const LANGS = ['bg', 'ru', 'en'];
const BASE = { bg: '/voprosy/', ru: '/ru/voprosy/', en: '/en/questions/' };
const PORTAL = { bg: '/', ru: '/ru/', en: '/en/' };
const V = 3; // версия voprosy.css

const T = {
  bg: { sec: 'Въпроси', h1: 'Въпроси за покупка на жилище в България', sub: 'Отговарят брокери, които правят сделки всеки ден. Фактите са проверени, всяка статия има дата и име.',
    desc: 'Отговори на въпросите на купувачите на имоти в България: документи, такси, наем, райони. С коментари на практикуващи брокери.',
    ask: 'Напишете въпроса си, например: може ли чужденец да купи апартамент?', find: 'Търси', all: 'Всички въпроси', aud: { in: 'Купувам в България', abroad: 'Купувам от чужбина' },
    answered: n => n === 1 ? '1 брокер отговори' : n + ' брокери отговориха', upd: 'Обновено', min: 'мин', experts: 'Експерти на Наръчника', answers: n => n === 1 ? '1 отговор' : n + ' отговора',
    fresh: 'Нови въпроси', brk: 'Брокер ли сте?', brkP: 'Отговорете със своя глас на въпрос на купувач. Името, снимката и страницата ви ще са в статията и в Google.', brkB: 'Отговорете в Огледко Pro',
    short: 'Кратък отговор', voice: 'Гласът на брокера', case: 'Случай от практиката', page: 'Страницата на брокера', askB: 'Попитайте брокера', expert: 'Експерт', checkedF: 'Проверено', src: 'Източници', checkedV: 'провери фактите',
    tabA: 'Статия', tabV: 'Гласове на брокерите', tabF: 'Въпроси', toc: 'В статията', faq: 'Често задавани въпроси', rel: 'Подобни въпроси', allV: 'Всички гласове',
    noAns: 'Не намерихте отговор за вашия случай?', noAnsP: 'Попитайте Рада на портала или брокер, който работи в нужния град.', rada: 'Попитайте Рада', props: 'Вижте обяви',
    by: 'Отговарят', years: n => n + ' г. опит', speaks: 'говори', empty: 'Първите отговори идват скоро.', emptyP: 'Събираме въпросите на купувачите и ги даваме на брокери да отговорят.',
    sendQ: 'Не намирате своя въпрос? Изпратете го: брокерите ще отговорят в нова статия. Без име и телефон.', sendB: 'Изпрати въпроса', sentQ: 'Благодарим! Въпросът е при нас.', nores: 'Няма такъв въпрос още. Попитайте Рада, а ние ще го дадем на брокерите.', team: 'Екипът на Огледко', home: 'Огледко', props2: 'Всички обяви', nb: 'Ново строителство', own: 'За собственици', pro: 'За брокери', demo: 'Демо: примерни текстове, не са проверени и не се показват в Google.', dl: 'bg-BG' },
  ru: { sec: 'Вопросы', h1: 'Вопросы о покупке жилья в Болгарии', sub: 'Отвечают брокеры, которые каждый день проводят сделки. Факты проверены, у каждой статьи дата и имя.',
    desc: 'Ответы на вопросы покупателей недвижимости в Болгарии: документы, расходы, аренда, районы. С комментариями практикующих брокеров.',
    ask: 'Напишите вопрос, например: может ли иностранец купить квартиру?', find: 'Найти', all: 'Все вопросы', aud: { in: 'Покупаю в Болгарии', abroad: 'Покупаю из-за рубежа' },
    answered: n => n + ' ' + ru(n, 'брокер ответил', 'брокера ответили', 'брокеров ответили'), upd: 'Обновлено', min: 'мин', experts: 'Эксперты Наръчника', answers: n => n + ' ' + ru(n, 'ответ', 'ответа', 'ответов'),
    fresh: 'Новые вопросы', brk: 'Вы брокер?', brkP: 'Ответьте своим голосом на вопрос покупателя. Ваше имя, фото и страница будут в статье и в Google.', brkB: 'Ответить в Огледко Pro',
    short: 'Короткий ответ', voice: 'Голос брокера', case: 'Случай из практики', page: 'Страница брокера', askB: 'Спросить брокера', expert: 'Эксперт', checkedF: 'Проверено', src: 'Источники', checkedV: 'проверил факты',
    tabA: 'Статья', tabV: 'Голоса брокеров', tabF: 'Вопросы', toc: 'В статье', faq: 'Частые вопросы', rel: 'Похожие вопросы', allV: 'Все голоса',
    noAns: 'Не нашли ответ на свой случай?', noAnsP: 'Спросите Раду на портале или брокера, который работает в нужном городе.', rada: 'Спросить Раду', props: 'Смотреть объекты',
    by: 'Отвечают', years: n => 'опыт ' + n + ' ' + ru(n, 'год', 'года', 'лет'), speaks: 'говорит', empty: 'Первые ответы скоро.', emptyP: 'Собираем вопросы покупателей и отдаём брокерам, чтобы ответили.',
    sendQ: 'Не нашли свой вопрос? Отправьте его: брокеры ответят на него в новой статье. Без имени и телефона.', sendB: 'Отправить вопрос', sentQ: 'Спасибо! Вопрос у нас.', nores: 'Такого вопроса пока нет. Спросите Раду, а мы передадим его брокерам.', team: 'Команда Огледко', home: 'Огледко', props2: 'Все объекты', nb: 'Новостройки', own: 'Собственникам', pro: 'Для брокеров', demo: 'Демо: примерные тексты, не проверены и не показываются в Google.', dl: 'ru-RU' },
  en: { sec: 'Questions', h1: 'Questions about buying a home in Bulgaria', sub: 'Answered by brokers who close deals every day. Facts checked, every article has a date and a name.',
    desc: 'Answers to the questions of property buyers in Bulgaria: documents, costs, renting, areas. With comments from working brokers.',
    ask: 'Type your question, e.g. can a foreigner buy an apartment?', find: 'Search', all: 'All questions', aud: { in: 'Buying in Bulgaria', abroad: 'Buying from abroad' },
    answered: n => n === 1 ? '1 broker answered' : n + ' brokers answered', upd: 'Updated', min: 'min', experts: 'Guide experts', answers: n => n === 1 ? '1 answer' : n + ' answers',
    fresh: 'New questions', brk: 'Are you a broker?', brkP: 'Answer a buyer’s question in your own voice. Your name, photo and page appear in the article and in Google.', brkB: 'Answer in Ogledko Pro',
    short: 'Short answer', voice: 'Broker’s voice', case: 'From practice', page: 'Broker’s page', askB: 'Ask the broker', expert: 'Expert', checkedF: 'Checked', src: 'Sources', checkedV: 'checked the facts',
    tabA: 'Article', tabV: 'Brokers’ voices', tabF: 'Questions', toc: 'In this article', faq: 'Frequently asked questions', rel: 'Similar questions', allV: 'All voices',
    noAns: 'No answer for your case?', noAnsP: 'Ask Rada on the portal or a broker who works in the city you need.', rada: 'Ask Rada', props: 'See listings',
    by: 'Answered by', years: n => n + (n === 1 ? ' year' : ' years') + ' in the trade', speaks: 'speaks', empty: 'The first answers are coming soon.', emptyP: 'We collect buyers’ questions and give them to brokers to answer.',
    sendQ: 'Did not find your question? Send it: brokers will answer it in a new article. No name or phone needed.', sendB: 'Send the question', sentQ: 'Thank you! We have your question.', nores: 'No such question yet. Ask Rada and we will pass it to the brokers.', team: 'The Ogledko team', home: 'Ogledko', props2: 'All listings', nb: 'New builds', own: 'For owners', pro: 'For brokers', demo: 'Demo: sample texts, not checked and hidden from Google.', dl: 'en-GB' },
};
// Темы статьи словами покупателя (ключи как в блоге / kalina_articles.category)
const CAT = {
  pokupka: { bg: 'Покупка', ru: 'Покупка', en: 'Buying' }, prodazhba: { bg: 'Продажба', ru: 'Продажа', en: 'Selling' },
  dokumenti: { bg: 'Документи и такси', ru: 'Документы и расходы', en: 'Documents and costs' }, naem: { bg: 'Наем', ru: 'Аренда', en: 'Renting' },
  chuzhdenci: { bg: 'За чужденци', ru: 'Иностранцам', en: 'For foreigners' }, pazar: { bg: 'Пазар и райони', ru: 'Рынок и районы', en: 'Market and areas' },
  brokeri: { bg: 'За брокери', ru: 'Брокерам', en: 'For brokers' }, drugi: { bg: 'Други', ru: 'Другое', en: 'Other' },
};
function ru(n, a, b, c) { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
const sid = s => SLUG.lat(strip(s)).slice(0, 80) || 'razdel';
const norm = s => strip(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const fmt = (d, lg) => { try { return new Date(d).toLocaleDateString(T[lg].dl, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Sofia' }); } catch (_) { return String(d).slice(0, 10); } };
const ini = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const photo = p => p ? `${SB}/storage/v1/object/public/brokers/${String(p).split('/').map(encodeURIComponent).join('/')}` : '';
const yrs = b => b && b.since ? Math.max(1, new Date().getFullYear() - b.since) : 0;

/* ---------- Шапка статьи (как в блоге) ---------- */
function unq(v) {
  v = v.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1).replace(/\\"/g, '"');
  if (v === 'true') return true; if (v === 'false') return false;
  if (v.startsWith('[') && v.endsWith(']')) return v.slice(1, -1).split(',').map(x => unq(x)).filter(x => x !== '');
  return v;
}
function front(src) {
  const m = String(src || '').replace(/\r/g, '').match(/^\uFEFF?---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: String(src || '') };
  const data = {}; let key = null, item = null;
  for (const raw of m[1].split('\n')) {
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
    if (cont && item) { const last = Object.keys(item).pop(); item[last] += ' ' + unq(cont[1]); }
  }
  return { data, body: m[2] };
}

/* ---------- Markdown → HTML с голосами брокеров после своих разделов ---------- */
let MK = null;
async function marked() {
  if (!MK) MK = await import('./_q/marked.mjs');
  return MK;
}
const CO = { tip: { bg: 'Съвет', ru: 'Совет', en: 'Tip' }, note: { bg: 'Важно', ru: 'Важно', en: 'Important' }, warning: { bg: 'Внимание', ru: 'Внимание', en: 'Warning' }, example: { bg: 'Пример', ru: 'Пример', en: 'Example' }, broker: { bg: 'Съвет на брокера', ru: 'Совет брокера', en: 'Broker’s tip' } };
async function render(md, lg) {
  const { Marked, Renderer } = await marked();
  const toc = [], used = new Set();
  const mk = new Marked({ gfm: true });
  mk.use({ renderer: {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens); if (depth === 1) depth = 2;
      let id = sid(html); while (used.has(id)) id += '-2'; used.add(id);
      if (depth === 2) toc.push({ id, text: strip(html) });
      return `<h${depth} id="${id}">${html}</h${depth}>\n`;
    },
    table(t) { return `<div class="tbl">${Renderer.prototype.table.call(this, t)}</div>\n`; },
    image({ href, title, text }) { return `<figure><img src="${esc(href)}" alt="${esc(text)}" loading="lazy" decoding="async">${title ? `<figcaption>${esc(title)}</figcaption>` : ''}</figure>`; },
    link({ href, title, tokens }) {
      const inner = this.parser.parseInline(tokens), ext = /^https?:/.test(href) && !href.startsWith(SITE);
      return `<a href="${esc(href)}"${title ? ` title="${esc(title)}"` : ''}${ext ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>`;
    },
    html() { return ''; }, // сырой HTML из текста не пропускаем
  } });
  let html = mk.parse(String(md || '').replace(/^>\s*\[!GOLOS\][^\n]*(\n>[^\n]*)*/gim, ''));
  html = html.replace(/<blockquote>\s*<p>\[!(TIP|NOTE|WARNING|BROKER|EXAMPLE)\]\s*([\s\S]*?)<\/blockquote>/g, (_, k, rest) => {
    const kd = k.toLowerCase(); return `<aside class="co co-${kd}"><strong>${CO[kd][lg]}</strong><p>${rest}</aside>`;
  }).replace(/<p>\s*<\/p>/g, '');
  return { html, toc };
}
// Разрезаем текст на разделы по <h2> и ставим голоса в конец своего раздела (совпадение по заголовку или его адресу)
function weave(html, toc, voices, lg) {
  const parts = html.split(/(?=<h2 id=")/);
  const intro = parts[0].startsWith('<h2') ? '' : parts.shift();
  const left = [...voices], take = sec => { const out = []; for (let i = left.length - 1; i >= 0; i--) if (sec(left[i])) out.unshift(left.splice(i, 1)[0]); return out; };
  const top = take(v => !v.section);
  let out = intro + top.map(v => voiceHtml(v, lg)).join('');
  for (const p of parts) {
    const id = (p.match(/^<h2 id="([^"]+)"/) || [])[1]; const t = toc.find(x => x.id === id);
    const mine = take(v => t && (norm(v.section) === norm(t.text) || sid(v.section) === id));
    out += p + mine.map(v => voiceHtml(v, lg)).join('');
  }
  return out + left.map(v => voiceHtml(v, lg)).join(''); // раздел переименовали — голос в конце, но не теряем
}
function who(v) { return v.b || { name: v.name || null }; }
function av(v, cls = '') {
  const b = who(v), ph = photo(b.photo);
  return `<span class="qa-av ${cls}"${ph ? ` style="background-image:url('${esc(ph)}')"` : ''}>${ph ? '' : esc(ini(b.name))}<i></i></span>`;
}
let QSL = ''; // адрес текущей статьи: «Спросить брокера» → /b/<ник>/?q=<slug>#lf, заявка в CRM с источником «Наръчник»
const askUrl = h => `/b/${encodeURIComponent(h)}/${QSL ? '?q=' + encodeURIComponent(QSL) : ''}#lf`;
function voiceHtml(v, lg) {
  const t = T[lg], b = who(v), y = yrs(b), name = b.name || t.team;
  const meta = [b.city ? (lg === 'en' ? 'broker, ' : 'брокер, ') + b.city : '', y ? t.years(y) : '', b.langs && b.langs.length > 1 ? t.speaks + ' ' + b.langs.join(', ') : '', b.agency || ''].filter(Boolean).join(' · ');
  const link = b.handle ? `/b/${encodeURIComponent(b.handle)}/` : '';
  return `<figure class="qa-voice${v.kind === 'case' ? ' case' : ''}" itemscope itemtype="https://schema.org/Comment"><span class="k">${v.kind === 'case' ? t.case : t.voice}</span>${av(v, 'l')}<div>
<figcaption class="who" itemprop="author" itemscope itemtype="https://schema.org/Person"><b itemprop="name">${esc(name)}</b>${meta ? ' · ' + esc(meta) : ''}${b.expert ? ` · <span class="chk">◆ ${t.expert}</span>` : ''}${v.checked ? ` · <span class="chk">${t.checkedV}</span>` : ''}${link ? `<link itemprop="url" href="${SITE}${link}">` : ''}</figcaption>
<blockquote itemprop="text">${esc(v.body).replace(/\n+/g, '<br>')}</blockquote>${link ? `<div class="ft"><a href="${link}">${t.page} →</a><a href="${askUrl(b.handle)}">${t.askB}</a></div>` : ''}</div></figure>`;
}

/* ---------- Данные ---------- */
async function rpc(fn, args) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error(fn + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}
async function list(lg, demo) { return demo ? DEMO[lg] || [] : (await rpc('qa_public_list', { p_lang: lg })) || []; }
async function one(lg, slug, demo) {
  if (demo) { const a = (DEMO[lg] || []).find(x => x.slug === slug); return a ? { ...a, twins: [] } : null; }
  return rpc('qa_public_get', { p_lang: lg, p_slug: slug });
}
function prep(a, lg) {
  const { data, body } = front(a.md);
  const title = data.title || a.title, short = data.short || data.description || '';
  const words = strip(body).split(' ').length + a.voices.reduce((s, v) => s + v.body.split(/\s+/).length, 0);
  const brokers = []; for (const v of a.voices) { const k = (v.b && v.b.handle) || who(v).name; if (!brokers.some(x => x.k === k)) brokers.push({ k, v }); }
  return { ...a, fm: data, body, title, short, desc: data.description || short.slice(0, 155), minutes: Math.max(1, Math.round(words / 200)),
    brokers, url: BASE[lg] + a.slug + '/', aud: data.audience || a.audience || 'both', cat: data.category || a.category || 'drugi',
    faq: Array.isArray(data.faq) ? data.faq.filter(q => q && q.q && q.a) : [], at: a.at || a.published_at,
    cover: typeof data.image === 'string' && /^https?:\/\//.test(data.image) ? data.image : '', coverAlt: typeof data.image_alt === 'string' ? data.image_alt : '' };
}

/* ---------- Общие куски ---------- */
const LOGO = `<svg width="22" height="22" viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M32 7L57 32L32 57L23 48L11 55L16 41L7 32Z"/><path d="M22.5 22.5l6 6M28.5 22.5l-6 6M35.5 22.5l6 6M41.5 22.5l-6 6M22.5 35.5l6 6M28.5 35.5l-6 6M35.5 35.5l6 6M41.5 35.5l-6 6" stroke-width="3.4"/></svg>`;
function head({ lg, title, desc, url, alts = [], noindex, ld = [], type = 'website', image = '' }) {
  const loc = { bg: 'bg_BG', ru: 'ru_RU', en: 'en_GB' }[lg];
  const al = alts.length ? alts.map(x => `<link rel="alternate" hreflang="${x.lang}" href="${SITE}${x.url}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE}${(alts.find(x => x.lang === 'bg') || alts[0]).url}">` : '';
  return `<!doctype html>
<html lang="${lg}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">${al}
<meta name="robots" content="${noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large,max-snippet:-1'}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="Огледко"><meta property="og:locale" content="${loc}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${image ? esc(image) : SITE + '/assets/blog/og-blog.png'}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/icons/favicon-32.png"><link rel="apple-touch-icon" href="/assets/icons/apple-180.png">
<meta name="theme-color" content="#c8102e">
<script src="/assets/og-theme.js?v=1"></script>
<script src="/assets/og-consent.js?v=3" defer></script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/tokens.css?v=2">
<link rel="stylesheet" href="/assets/voprosy.css?v=${V}">
${ld.map(x => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('\n')}
<body>`;
}
function header(lg, langUrls) {
  const t = T[lg], P = lg === 'bg' ? '' : '?lang=' + lg;
  const langs = LANGS.map(l => `<a href="${esc(langUrls[l] || BASE[l])}"${l === lg ? ' class="on" aria-current="true"' : ''} hreflang="${l}">${l.toUpperCase()}</a>`).join('');
  return `<header class="qa-hd"><a class="logo" href="${PORTAL[lg]}"><span class="lm">${LOGO}</span>Огледко</a><nav><a href="${PORTAL[lg]}#all">${t.props2}</a><a href="/novo/${P}">${t.nb}</a><a class="on" href="${BASE[lg]}">${t.sec}</a></nav><span class="sp"></span><a class="br" href="/owner/${lg === 'bg' ? '' : lg + '/'}">${t.own}</a><a class="pro" href="/pro/${lg === 'bg' ? '' : lg + '/'}">${t.pro} <em>Pro</em></a><span id="qa-theme"></span><span class="qa-lg">${langs}</span></header>`;
}
const footer = lg => `<footer class="qa-ft"><a href="${PORTAL[lg]}">Огледко</a><a href="${BASE[lg]}">${T[lg].sec}</a><a href="/pro/${lg === 'bg' ? '' : lg + '/'}">Огледко Pro</a><a href="/owner/${lg === 'bg' ? '' : lg + '/'}">Огледко Owner</a><a href="/legal/">© ${new Date().getFullYear()} Огледко</a></footer>
<script>window.OG_THEMESEL&&OG_THEMESEL.mount&&OG_THEMESEL.mount('#qa-theme');</script>`;
const demoBar = (lg, demo) => demo ? `<div class="qa-demo">${T[lg].demo}</div>` : '';
const audTag = (a, lg) => a.aud === 'abroad' ? `<span class="qa-tag r">${T[lg].aud.abroad}</span>` : a.aud === 'in' ? `<span class="qa-tag">${T[lg].aud.in}</span>` : '';
const avs = (a, n = 4) => `<span class="qa-avs">${a.brokers.slice(0, n).map(x => av(x.v, 's')).join('')}</span>`;

/* ---------- Список ---------- */
function listPage(lg, items, demo) {
  const t = T[lg], q = demo ? '?demo' : '';
  const cats = [...new Set(items.map(a => a.cat))];
  const chips = `<button class="on" data-f="">${t.all} · ${items.length}</button>` + ['in', 'abroad'].map(k => { const n = items.filter(a => a.aud === k || a.aud === 'both').length; return n ? `<button data-f="a:${k}">${t.aud[k]} · ${n}</button>` : ''; }).join('')
    + cats.map(c => `<button data-f="c:${c}">${esc((CAT[c] || CAT.drugi)[lg])} · ${items.filter(a => a.cat === c).length}</button>`).join('');
  const card = a => { const v = a.voices[0], b = v ? who(v) : null;
    return `<article class="qa-card" data-a="${a.aud}" data-c="${a.cat}" data-s="${esc(norm(a.title + ' ' + a.short + ' ' + (a.fm.tags || []).join(' ')))}">${a.cover ? `<a class="th" href="${a.url}${q}" tabindex="-1" aria-hidden="true"><img src="${esc(a.cover)}" alt="" loading="lazy" decoding="async"></a>` : ''}<div class="tx">${audTag(a, lg)}<span class="qa-tag">${esc((CAT[a.cat] || CAT.drugi)[lg])}</span>
<h2><a href="${a.url}${q}">${esc(a.title)}</a></h2><p>${esc(a.short)}</p><div class="mt">${avs(a)}<span>${t.answered(a.brokers.length)} · ${t.upd} ${fmt(a.at, lg)} · ${a.minutes} ${t.min}</span></div></div>
${v ? `<a class="vq" href="${a.url}${q}"><span class="w">${av(v, 's')}<span><b>${esc(b.name || t.team)}</b><small>${esc([b.city, yrs(b) ? t.years(yrs(b)) : ''].filter(Boolean).join(' · '))}</small></span></span>«${esc(v.body.length > 170 ? v.body.slice(0, 165).replace(/\s+\S*$/, '') + '…' : v.body)}»</a>` : ''}</article>`; };
  const ex = new Map(); for (const a of items) for (const x of a.brokers) { const b = who(x.v); const k = b.handle || b.name; const e = ex.get(k) || { v: x.v, n: 0 }; e.n++; ex.set(k, e); }
  const exHtml = [...ex.values()].sort((a, b) => b.n - a.n).slice(0, 6).map(e => { const b = who(e.v); const tag = b.handle ? 'a' : 'div';
    return `<${tag} class="ex"${b.handle ? ` href="/b/${encodeURIComponent(b.handle)}/"` : ''}>${av(e.v)}<span><b>${esc(b.name || t.team)}</b><small>${esc([b.city, t.answers(e.n)].filter(Boolean).join(' · '))}</small></span></${tag}>`; }).join('');
  const ld = [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: t.h1, description: t.desc, url: SITE + BASE[lg], inLanguage: lg,
    mainEntity: { '@type': 'ItemList', itemListElement: items.slice(0, 50).map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + a.url, name: a.title })) } }];
  const alts = LANGS.map(l => ({ lang: l, url: BASE[l] }));
  return head({ lg, title: `${t.h1} · Огледко`, desc: t.desc, url: BASE[lg], alts, noindex: demo || !items.length, ld }) + header(lg, BASE) + demoBar(lg, demo) + `
<main class="qa-list"><section class="qa-hero"><h1>${t.h1}</h1><p>${t.sub}</p>
<form class="qa-ask" role="search" onsubmit="return false"><input id="qa-q" type="search" placeholder="${esc(t.ask)}" aria-label="${esc(t.ask)}" autocomplete="off"><button type="submit">${t.find}</button></form>
${items.length ? `<div class="qa-chips">${chips}</div>` : ''}
<div class="qa-send" hidden><p>${t.sendQ}</p><button type="button" class="qa-btn">${t.sendB}</button></div></section>
${items.length ? `<div class="qa-grid"><div id="qa-cards">${items.map(card).join('')}<div class="qa-nores" hidden><p>${t.nores}</p><a class="qa-btn" href="${PORTAL[lg]}">${t.rada}</a></div></div>
<aside class="qa-side">${exHtml ? `<div class="qa-box"><h3>${t.experts}</h3>${exHtml}</div>` : ''}
<div class="qa-box"><h3>${t.fresh}</h3><ol class="qa-ol">${items.slice(0, 5).map(a => `<li><a href="${a.url}${q}">${esc(a.title)}</a></li>`).join('')}</ol></div>
<div class="qa-cta"><b>${t.brk}</b><p>${t.brkP}</p><a href="/pro/${lg === 'bg' ? '' : lg + '/'}">${t.brkB}</a></div></aside></div>`
    : `<div class="qa-empty"><b>${t.empty}</b><p>${t.emptyP}</p><a class="qa-btn" href="${PORTAL[lg]}">${t.props}</a></div>`}
</main>${footer(lg)}
<script>(function(){var q=document.getElementById('qa-q'),f='',cs=[].slice.call(document.querySelectorAll('.qa-card')),nr=document.querySelector('.qa-nores');
var sd=document.querySelector('.qa-send'),sb=sd&&sd.querySelector('button'),sent=0;
function showSend(){if(sd)sd.hidden=sent||!q||q.value.trim().length<8}
sb&&sb.addEventListener('click',function(){var v=q.value.trim();if(v.length<8)return;sb.disabled=true;if(${demo?1:0}){sent=1;sd.innerHTML='<p><b>${t.sentQ}</b></p>';return}fetch('${SB}/functions/v1/telegram?pub=1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({act:'qa_ask',q:v,lang:'${lg}'})}).then(function(r){return r.json()}).then(function(j){if(j&&j.ok){sent=1;sd.innerHTML='<p><b>${t.sentQ}</b></p>'}else sb.disabled=false}).catch(function(){sb.disabled=false})});
function run(){var w=(q&&q.value||'').toLowerCase().replace(/[^\\p{L}\\p{N}]+/gu,' ').trim().split(' ').filter(function(x){return x.length>2}),n=0;
cs.forEach(function(c){var ok=!f||(f[0]==='a'?(c.dataset.a===f.slice(2)||c.dataset.a==='both'):c.dataset.c===f.slice(2));if(ok&&w.length)ok=w.some(function(x){return c.dataset.s.indexOf(x.slice(0,Math.max(4,x.length-2)))>=0});c.hidden=!ok;if(ok)n++});if(nr)nr.hidden=n>0||!cs.length;showSend(w.length&&cs.length?n:0)}
q&&q.addEventListener('input',run);document.querySelector('.qa-ask').addEventListener('submit',function(){run();showSend(cs.length&&q.value.trim()?[].filter.call(cs,function(c){return!c.hidden}).length:0)});document.querySelectorAll('.qa-chips button').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.qa-chips button').forEach(function(x){x.classList.toggle('on',x===b)});f=b.dataset.f;run()})})})();</script>`;
}

/* ---------- Статья ---------- */
async function articlePage(lg, a, all, demo) {
  QSL = a.slug || '';
  const t = T[lg], q = demo ? '?demo' : '';
  const { html, toc } = await render(a.body, lg);
  const body = weave(html, toc, a.voices, lg);
  const names = a.brokers.map(x => `<b>${esc(who(x.v).name || t.team)}</b>`).join(', ');
  const rev = a.fm.reviewed_by ? `<div class="qa-chk">◆ ${t.checkedF}: ${esc(a.fm.reviewed_by)}${a.fm.reviewed_at ? ' · ' + fmt(a.fm.reviewed_at, lg) : ''}${Array.isArray(a.fm.sources) && a.fm.sources.length ? ` · ${t.src}: ${a.fm.sources.map(esc).join(', ')}` : ''}</div>` : '';
  const faq = a.faq.length ? `<section id="faq"><h2>${t.faq}</h2>${a.faq.map(x => `<details class="qa-faq"><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join('')}</section>` : '';
  const rel = all.filter(x => x.slug !== a.slug).map(x => ({ x, s: (x.cat === a.cat ? 2 : 0) + (x.aud === a.aud ? 1 : 0) })).sort((p, r) => r.s - p.s).slice(0, 4).map(p => p.x);
  const alts = [{ lang: lg, url: a.url }, ...(a.twins || []).filter(x => BASE[x.lang]).map(x => ({ lang: x.lang, url: BASE[x.lang] + x.slug + '/' }))];
  const langUrls = Object.fromEntries(alts.map(x => [x.lang, x.url]));
  const persons = a.brokers.map(x => { const b = who(x.v); return { '@type': 'Person', name: b.name || t.team, ...(b.handle ? { url: `${SITE}/b/${encodeURIComponent(b.handle)}/` } : {}), ...(b.city ? { address: { '@type': 'PostalAddress', addressLocality: b.city, addressCountry: 'BG' } } : {}), jobTitle: lg === 'en' ? 'Real estate broker' : 'Брокер на недвижими имоти', ...(photo(b.photo) ? { image: photo(b.photo) } : {}) }; });
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.desc, inLanguage: lg, ...(a.cover ? { image: [a.cover] } : {}), mainEntityOfPage: SITE + a.url,
      datePublished: a.published_at || a.at, dateModified: a.at, author: persons.length ? persons : [{ '@type': 'Organization', name: 'Огледко', url: SITE }],
      publisher: { '@type': 'Organization', name: 'Огледко', url: SITE, logo: { '@type': 'ImageObject', url: SITE + '/assets/icons/apple-180.png' } },
      ...(a.fm.reviewed_by ? { reviewedBy: { '@type': 'Person', name: a.fm.reviewed_by } } : {}), about: { '@type': 'Thing', name: (CAT[a.cat] || CAT.drugi)[lg] },
      comment: a.voices.map(v => ({ '@type': 'Comment', text: v.body, author: { '@type': 'Person', name: who(v).name || t.team } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Огледко', item: SITE + PORTAL[lg] }, { '@type': 'ListItem', position: 2, name: t.sec, item: SITE + BASE[lg] }, { '@type': 'ListItem', position: 3, name: a.title, item: SITE + a.url }] },
  ];
  if (a.faq.length || a.short) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [...(a.short ? [{ q: a.title, a: a.short }] : []), ...a.faq].map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) });
  const first = a.brokers.find(x => who(x.v).handle);
  return head({ lg, title: `${a.title} · Огледко`, desc: a.desc, url: a.url, alts: alts.length > 1 ? alts : [], noindex: demo, ld, type: 'article', image: a.cover }) + header(lg, langUrls) + demoBar(lg, demo) + `
<main class="qa-art"><article><nav class="qa-crumb"><a href="${PORTAL[lg]}">Огледко</a> › <a href="${BASE[lg]}${q}">${t.sec}</a> › ${esc((CAT[a.cat] || CAT.drugi)[lg])}</nav>
<h1>${esc(a.title)}</h1>
<div class="qa-by">${avs(a)}<span>${t.by} ${names}</span><span>·</span><span>${t.upd} <time datetime="${esc(String(a.at).slice(0, 10))}">${fmt(a.at, lg)}</time></span>${a.fm.reviewed_by ? `<span class="qa-tag g">◆ ${t.checkedF}</span>` : ''}</div>
${a.cover ? `<figure class="qa-cover"><img src="${esc(a.cover)}" alt="${esc(a.coverAlt || a.title)}" width="1344" height="756" fetchpriority="high" decoding="async"></figure>` : ''}
${a.short ? `<div class="qa-short"><span class="k">${t.short}</span><p>${esc(a.short)}</p></div>` : ''}
<nav class="qa-tabs"><a class="on" href="#statya">${t.tabA}</a><a href="#golosa">${t.tabV}<em>${a.voices.length}</em></a>${a.faq.length ? `<a href="#faq">${t.tabF}<em>${a.faq.length}</em></a>` : ''}</nav>
<div class="qa-body" id="statya">${body}</div>${rev}
<section id="golosa" class="qa-all"><h2>${t.allV}</h2>${a.brokers.map(x => { const b = who(x.v), n = a.voices.filter(v => (v.b && v.b.handle ? v.b.handle : who(v).name) === x.k).length, tag = b.handle ? 'a' : 'div';
    return `<${tag} class="ex"${b.handle ? ` href="/b/${encodeURIComponent(b.handle)}/"` : ''}>${av(x.v)}<span><b>${esc(b.name || t.team)}</b><small>${esc([b.city, yrs(b) ? t.years(yrs(b)) : '', t.answers(n)].filter(Boolean).join(' · '))}</small></span></${tag}>`; }).join('')}</section>
${faq}
<a class="qa-btn o qa-props" href="${PORTAL[lg]}#all">${t.props} →</a>
</article>
<aside class="qa-aside">${toc.length > 2 ? `<div class="qa-box qa-toc"><h3>${t.toc}</h3>${toc.map(x => `<a href="#${x.id}">${esc(x.text)}</a>`).join('')}</div>` : ''}
<div class="qa-box"><b class="h">${t.noAns}</b><p>${t.noAnsP}</p>${first ? `<a class="qa-btn" href="${askUrl(who(first.v).handle)}">${t.askB}</a>` : ''}<a class="qa-btn o" href="${PORTAL[lg]}">${t.rada}</a></div>
${rel.length ? `<div class="qa-box"><h3>${t.rel}</h3><ol class="qa-ol">${rel.map(x => `<li><a href="${x.url}${q}">${esc(x.title)}</a></li>`).join('')}</ol></div>` : ''}
<div class="qa-cta"><b>${t.brk}</b><p>${t.brkP}</p><a href="/pro/${lg === 'bg' ? '' : lg + '/'}">${t.brkB}</a></div></aside></main>
<div class="qa-mbar"><a href="${PORTAL[lg]}">${t.rada}</a>${first ? `<a class="p" href="${askUrl(who(first.v).handle)}">${t.askB}</a>` : `<a class="p" href="${PORTAL[lg]}#all">${t.props}</a>`}</div>
${footer(lg)}`;
}

module.exports = async (req, res) => {
  const q = req.query || {};
  const lg = LANGS.includes(q.lang) ? q.lang : 'bg';
  const demo = q.demo !== undefined;
  try {
    // Предпросмотр из Штаба: неопубликованная статья в настоящем шаблоне. Только POST JSON, ответ JSON {html} — Штаб показывает его в песочнице (iframe без скриптов)
    if (q.preview) {
      res.setHeader('cache-control', 'no-store');
      if (req.method !== 'POST' || !/application\/json/.test(req.headers['content-type'] || '')) return res.status(405).json({ error: 'POST JSON' });
      const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const pl = LANGS.includes(b.lang) ? b.lang : 'bg', md = String(b.md || '');
      if (!md.trim() || md.length > 120000) return res.status(400).json({ error: 'md' });
      const voices = (Array.isArray(b.voices) ? b.voices : []).slice(0, 30).map(v => ({ section: String(v.section || ''), kind: v.kind === 'case' ? 'case' : 'voice', body: String(v.body || '').slice(0, 2000), checked: !!v.checked, name: v.name || null, b: v.b && typeof v.b === 'object' ? v.b : null, at: v.at || null }));
      const now = new Date().toISOString(), slug = String(b.slug || 'chernova').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'chernova';
      const a = prep({ md, title: String(b.title || ''), slug, lang: pl, category: b.category, audience: b.audience, voices, twins: [], at: now, published_at: now }, pl);
      const all = (await list(pl, false).catch(() => [])).map(x => prep(x, pl));
      let html = await articlePage(pl, a, all, false);
      html = html.replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex,nofollow">');
      return res.status(200).json({ html });
    }
    if (q.sitemap) {
      const urls = [];
      for (const l of LANGS) { const items = await list(l, false).catch(() => []); if (items.length) urls.push(`<url><loc>${SITE}${BASE[l]}</loc></url>`); for (const a of items) urls.push(`<url><loc>${SITE}${BASE[l]}${esc(a.slug)}/</loc><lastmod>${esc(String(a.at).slice(0, 10))}</lastmod></url>`); }
      res.setHeader('content-type', 'application/xml; charset=utf-8'); res.setHeader('cache-control', 'public, s-maxage=600, stale-while-revalidate=86400');
      return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
    }
    const items = (await list(lg, demo)).map(a => prep(a, lg));
    let html;
    if (q.slug) {
      const raw = await one(lg, String(q.slug).toLowerCase().replace(/[^a-z0-9-]/g, ''), demo);
      if (!raw) { res.setHeader('cache-control', 'public, s-maxage=60'); res.setHeader('content-type', 'text/html; charset=utf-8'); return res.status(404).send(head({ lg, title: T[lg].sec + ' · Огледко', desc: T[lg].desc, url: BASE[lg], noindex: true }) + header(lg, BASE) + `<main class="qa-list"><div class="qa-empty"><b>404</b><p><a href="${BASE[lg]}">${T[lg].all}</a></p></div></main>` + footer(lg)); }
      html = await articlePage(lg, prep(raw, lg), items, demo);
    } else html = listPage(lg, items, demo);
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.setHeader('cache-control', demo ? 'no-store' : 'public, s-maxage=300, stale-while-revalidate=86400');
    return res.status(200).send(html);
  } catch (e) {
    console.error('voprosy', e);
    res.setHeader('cache-control', 'no-store'); res.setHeader('content-type', 'text/html; charset=utf-8');
    return res.status(503).send(head({ lg, title: T[lg].sec + ' · Огледко', desc: T[lg].desc, url: BASE[lg], noindex: true }) + header(lg, BASE) + `<main class="qa-list"><div class="qa-empty"><b>${T[lg].empty}</b></div></main>` + footer(lg));
  }
};
module.exports._t = { render, weave, front, prep, listPage, articlePage, DEMO };
