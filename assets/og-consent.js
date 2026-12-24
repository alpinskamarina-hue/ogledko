/* Veksa — согласие на cookies и Google Analytics 4 (режим «basic»: до «Приемам» Google не загружается вообще).
   Подключать на публичных страницах после og-theme.js: <script src="/assets/og-consent.js?v=3" defer></script>
   Выбор хранится в localStorage 'og-consent' = {a:'granted'|'denied', t:ms}; через 12 месяцев спрашиваем снова.
   OG_CONSENT.open() — снова показать баннер (кнопка на /biskvitki/), OG_CONSENT.state() — 'granted'|'denied'|null,
   OG_CONSENT.event(name, params) — событие в GA4, только если посетитель согласился. */
(function () {
  if (window.OG_CONSENT) return;
  const GA = 'G-EMJB25GF1Q', KEY = 'og-consent', YEAR = 365 * 864e5;
  const off = /^\/(adm|shtab|ds)(\/|$)/.test(location.pathname) || /[?&]draft=1/.test(location.search) || /^veksa.*\.vercel\.app$/.test(location.hostname); // draft: preview of a listing inside the cabinet

  const T = {
    bg: { t: 'Бисквитки', b: 'Ползваме необходими бисквитки, за да работи сайтът. С ваше съгласие ползваме и Google Analytics, за да виждаме кои страници са полезни. Без реклама.', y: 'Приемам', n: 'Отказвам', m: 'Повече', u: '/biskvitki/' },
    ru: { t: 'Cookies', b: 'Мы используем необходимые cookies, чтобы сайт работал. С вашего согласия также Google Analytics, чтобы видеть, какие страницы полезны. Без рекламы.', y: 'Принять', n: 'Отказаться', m: 'Подробнее', u: '/biskvitki/ru/' },
    en: { t: 'Cookies', b: 'We use necessary cookies to make the site work. With your consent we also use Google Analytics to see which pages are useful. No advertising.', y: 'Accept', n: 'Decline', m: 'Learn more', u: '/biskvitki/en/' },
    de: { t: 'Cookies', b: 'Wir verwenden notwendige Cookies, damit die Seite funktioniert. Mit Ihrer Zustimmung nutzen wir auch Google Analytics, um zu sehen, welche Seiten hilfreich sind. Keine Werbung.', y: 'Akzeptieren', n: 'Ablehnen', m: 'Mehr erfahren', u: '/biskvitki/en/' },
    fr: { t: 'Cookies', b: 'Nous utilisons des cookies nécessaires au fonctionnement du site. Avec votre accord, nous utilisons aussi Google Analytics pour voir quelles pages sont utiles. Pas de publicité.', y: 'Accepter', n: 'Refuser', m: 'En savoir plus', u: '/biskvitki/en/' },
    he: { t: 'עוגיות', b: 'אנחנו משתמשים בעוגיות הכרחיות כדי שהאתר יעבוד. בהסכמתכם נשתמש גם ב-Google Analytics כדי לראות אילו דפים מועילים. בלי פרסומות.', y: 'מסכים', n: 'לא, תודה', m: 'מידע נוסף', u: '/biskvitki/en/' }
  };
  function lang() {
    const p = location.pathname.match(/\/(ru|en)(\/|$)/);
    if (p) return p[1];
    const h = (document.documentElement.lang || '').slice(0, 2);
    if (T[h]) return h;
    if (h && h !== 'bg') return 'en';
    try { const s = localStorage.getItem('ogledko-lang'); if (T[s]) return s; } catch (e) {}
    return 'bg';
  }
  function read() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && (v.a === 'granted' || v.a === 'denied') && Date.now() - v.t < YEAR) return v.a; } catch (e) {}
    return null;
  }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify({ a, t: Date.now() })); } catch (e) {} }

  let loaded = false;
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  function load() {
    if (loaded || off) return; loaded = true;
    window['ga-disable-' + GA] = false;
    window.gtag = gtag;
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    gtag('config', GA, { cookie_expires: 33696000, allow_google_signals: false, allow_ad_personalization_signals: false });
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
    document.head.appendChild(s);
  }
  function wipe() {
    window['ga-disable-' + GA] = true;
    if (loaded) gtag('consent', 'update', { analytics_storage: 'denied' });
    const host = location.hostname, doms = ['', host, '.' + host, '.' + host.split('.').slice(-2).join('.')];
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^_ga(_|$)/.test(n)).forEach(n => {
      doms.forEach(d => { document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : ''); });
    });
  }

  const CSS = `
.ogcc{position:fixed;left:16px;bottom:16px;z-index:2147483000;max-width:380px;box-sizing:border-box;padding:16px 16px 14px;border-radius:14px;
background:var(--surface,#ffffff);color:var(--ink,#1d1a16);border:1px solid var(--line,#e6dfd2);box-shadow:0 12px 34px rgba(11,17,32,.18);
font:14px/1.45 var(--font-body,Manrope,system-ui,-apple-system,Segoe UI,sans-serif);transform:translateY(12px);opacity:0;transition:.25s ease}
.ogcc.on{transform:none;opacity:1}
html[data-dark] .ogcc{background:var(--surface,#1f1b16);color:var(--ink,#f3ede3);border-color:var(--line,#3a332a)}
.ogcc h2{margin:0 0 6px;font:700 15px/1.3 var(--font-head,Unbounded,system-ui,sans-serif);display:flex;align-items:center;gap:8px}
.ogcc h2 svg{flex:none}
.ogcc p{margin:0 0 12px;opacity:.86}
.ogcc .r{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ogcc button{flex:1 1 0;min-width:110px;min-height:42px;border-radius:10px;font-family:inherit;font-size:14px;font-weight:600;line-height:1;cursor:pointer;padding:0 14px}
.ogcc .y{background:#1f5bd8;color:#fff;border:1px solid #1f5bd8}
.ogcc .y:hover{background:#1747b0}
.ogcc .n{background:transparent;color:inherit;border:1px solid currentColor}
.ogcc .n:hover{background:rgba(127,127,127,.12)}
.ogcc a{flex-basis:100%;margin-top:4px;color:inherit;font-size:13px;opacity:.75}
.ogcc button:focus-visible,.ogcc a:focus-visible{outline:2px solid #1f5bd8;outline-offset:2px}
@media (max-width:520px){.ogcc{left:10px;right:10px;bottom:10px;max-width:none}}
@media print{.ogcc{display:none}}
.og-cc-open{min-height:40px;padding:0 16px;border-radius:10px;border:1px solid #1f5bd8;background:transparent;color:#1f5bd8;font:inherit;font-weight:600;cursor:pointer}
.og-cc-open:hover{background:rgba(31,91,216,.08)}`;
  function css() { if (document.getElementById('ogcc-css')) return; const st = document.createElement('style'); st.id = 'ogcc-css'; st.textContent = CSS; document.head.appendChild(st); }
  const ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 9-9 9-9-9z"/><path stroke="#1f5bd8" stroke-linecap="round" d="M9.5 10.5l1.5 1.5M11 10.5l-1.5 1.5M13 13.5l1.5 1.5M14.5 13.5L13 15"/></svg>';

  let box = null;
  function close() { if (!box) return; const b = box; box = null; b.classList.remove('on'); setTimeout(() => b.remove(), 260); }
  function show() {
    if (off || box) return;
    css();
    const t = T[lang()];
    box = document.createElement('section');
    box.className = 'ogcc'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-live', 'polite'); box.setAttribute('aria-label', t.t);
    box.innerHTML = `<h2>${ICON}${t.t}</h2><p>${t.b}</p><div class="r"><button type="button" class="n">${t.n}</button><button type="button" class="y">${t.y}</button><a href="${t.u}">${t.m}</a></div>`;
    box.querySelector('.y').onclick = () => { save('granted'); load(); close(); };
    box.querySelector('.n').onclick = () => { save('denied'); wipe(); close(); };
    document.body.appendChild(box);
    requestAnimationFrame(() => requestAnimationFrame(() => box && box.classList.add('on')));
  }

  window.OG_CONSENT = {
    state: read,
    open: show,
    event(name, params) { if (read() === 'granted' && loaded) gtag('event', name, params || {}); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', css); else css();
  const st = read();
  if (st === 'granted') load();
  else if (st === 'denied') wipe();
  if (!st) {
    const go = () => setTimeout(show, 600);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
})();
