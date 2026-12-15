// „Връщане от Facebook/Telegram“ в кабинета Pro (/app/).
// Проблем: брокерът отваря група във Facebook/Telegram, публикува и после трудно намира пътя обратно
// към същия имот (телефонът често затваря Огледко и то се отваря на „Днес“).
// 1) Запомняме къде е бил (раздел, имот, вкладка „Реклама“, опашката групи) при всяко излизане от страницата
//    и при връщане до 30 мин (6 ч след отваряне на група) отваряме същото място.
// 2) Преди първите излизания към група Рада показва как се връща човек на този телефон (Android / iPhone / компютър).
// 3) При връщане Рада пита: „Публикувахте ли в групата?“ → Публикувах / Чака одобрение / Отвори пак — и показва следващата група.
// Текстовете са на български, i18n.js ги превежда по речника отдолу.
// API: OGRET.init({state, back}), OGRET.restore(), OGRET.go(url, info), OGRET.mark(info), OGRET.tip(), OGRET.ask(info, h), OGRET.clear()
(function () {
  const D = {
    'Как да се върнете в Огледко': ['Как вернуться в Огледко', 'How to get back to Ogledko'],
    'Публикувайте в групата.': ['Опубликуйте пост в группе.', 'Post in the group.'],
    'Натиснете „Назад“ ◁ на телефона (или плъзнете от ръба на екрана), докато видите Огледко.': ['Нажмите «Назад» ◁ на телефоне (или проведите от края экрана), пока не увидите Огледко.', 'Press Back ◁ on the phone (or swipe from the screen edge) until you see Ogledko.'],
    'Ако групата се отвори в прозорец над Огледко, натиснете ✕ горе вляво.': ['Если группа открылась в окне поверх Огледко, нажмите ✕ вверху слева.', 'If the group opens in a window over Ogledko, tap ✕ top left.'],
    'Натиснете „◀“ горе вляво на екрана или плъзнете надясно по чертичката най-долу.': ['Нажмите «◀» вверху слева или проведите вправо по полоске внизу экрана.', 'Tap “◀” at the top left or swipe right along the bar at the bottom of the screen.'],
    'Групата се отваря в нов раздел. Огледко остава в съседния раздел: щракнете на него.': ['Группа откроется в новой вкладке. Огледко остаётся в соседней вкладке: нажмите на неё.', 'The group opens in a new tab. Ogledko stays in the tab next to it: click it.'],
    'Тук ще ви попитам дали е публикувано и ще отворя следващата група.': ['Здесь я спрошу, получилось ли, и открою следующую группу.', 'Here I will ask if it worked and open the next group.'],
    'Запомням къде сте спрели: дори телефонът да затвори Огледко, ще се върнете на същия имот.': ['Я запомню, где вы остановились: даже если телефон закроет Огледко, вы вернётесь к тому же объекту.', 'I remember where you stopped: even if the phone closes Ogledko, you will come back to the same property.'],
    'Отвори': ['Открыть', 'Open'], 'Не показвай повече': ['Больше не показывать', 'Don\'t show again'], 'Разбрах': ['Понятно', 'Got it'],
    'Добре дошли обратно': ['С возвращением', 'Welcome back'],
    'Отворихте групата': ['Вы открывали группу', 'You opened the group'], 'за': ['для', 'for'],
    'Успяхте ли да публикувате?': ['Получилось опубликовать?', 'Did you manage to post?'],
    'Да, публикувах': ['Да, опубликовал', 'Yes, posted'], 'Чака одобрение': ['Ждёт одобрения', 'Awaiting approval'],
    'Отвори пак': ['Открыть ещё раз', 'Open again'], 'По-късно': ['Позже', 'Later'],
    'Как да се върна тук от Facebook?': ['Как вернуться сюда из Facebook?', 'How do I get back here from Facebook?'],
    'Върнахте се към': ['Вы вернулись к', 'You are back at'],
  };
  if (window.OG_ADD) OG_ADD(D);
  const T = s => (window.OG_T ? OG_T(s) : s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ua = navigator.userAgent;
  const IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const AND = /Android/i.test(ua);
  const K_NAV = 'og-ret-nav', K_OUT = 'og-ret-out', K_TIP = 'og-ret-tip';
  const NAV_TTL = 30 * 60e3, OUT_TTL = 6 * 3600e3;
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  let H = null, hiddenAt = 0;

  const face = () => { // Рада: същият образ като в помощника (assets/helper.js)
    const x = (cx, cy, s) => `M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`;
    const st = [[38, 79], [42, 83], [46, 87], [62, 79], [58, 83], [54, 87], [50, 91], [34, 84], [66, 84], [30, 90], [70, 90]].map(p => x(p[0], p[1], 1.6)).join('');
    const h = '#3b2620', r = '#c8102e';
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="ogr-c"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#ogr-c)"><circle cx="50" cy="50" r="50" fill="#f5c6c4"/><path d="M27 46Q24 74 31 84L69 84Q76 74 73 46Q72 22 50 21Q28 22 27 46Z" fill="${h}"/><rect x="43.5" y="58" width="13" height="16" rx="5" fill="#dcae8a"/><path d="M14 104Q16 76 50 72Q84 76 86 104Z" fill="#fffdf8"/><path d="${st}" stroke="${r}" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="50" cy="46" rx="16.5" ry="19" fill="#efc8a6"/><circle cx="44" cy="47" r="1.9" fill="#1b1a17"/><circle cx="56" cy="47" r="1.9" fill="#1b1a17"/><path d="M41 42.5Q44 41 47 42.5M53 42.5Q56 41 59 42.5" stroke="${h}" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="40" cy="53" r="3" fill="#f19a95" opacity=".55"/><circle cx="60" cy="53" r="3" fill="#f19a95" opacity=".55"/><path d="M45.5 55Q50 58.5 54.5 55" stroke="#7a091c" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="50" cy="20" r="8" fill="${h}"/><path d="M33 47Q32 25 50 25Q68 25 67 47Q63 33 52 31Q44 36 33 47Z" fill="${h}"/><circle cx="66" cy="39" r="2.2" fill="${r}"/><circle cx="68" cy="35" r="1.8" fill="#fff"/></g></svg>`;
  };
  const css = `#ogr,#ogr *{box-sizing:border-box}#ogr-bg{position:fixed;inset:0;z-index:2147482999;background:rgba(20,17,13,.35);opacity:0;transition:opacity .25s}#ogr-bg.on{opacity:1}
#ogr{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;max-width:440px;margin:0 auto;background:var(--surface,#fffdf8);color:var(--ink,#1b1a17);border:1px solid var(--line,#e6dccb);border-radius:18px;box-shadow:0 18px 50px rgba(27,26,23,.25);padding:16px;font:500 14px/1.45 Manrope,system-ui,sans-serif;transform:translateY(130%);transition:transform .35s cubic-bezier(.2,.8,.2,1)}
#ogr.on{transform:none}#ogr .ogr-hd{display:flex;gap:12px;align-items:flex-start}#ogr .ogr-av{width:46px;height:46px;border-radius:50%;flex:none;overflow:hidden}#ogr .ogr-av svg{width:100%;height:100%;display:block}
#ogr .ogr-who{font:700 12px Manrope,system-ui,sans-serif;color:var(--brand,#c8102e);letter-spacing:.04em;text-transform:uppercase;margin-bottom:2px}#ogr .ogr-t{font:700 16px/1.3 Unbounded,Manrope,system-ui,sans-serif;margin:0 0 4px}#ogr p{margin:0;color:var(--mute,#6b6458)}#ogr p b{color:var(--ink,#1b1a17)}
#ogr .ogr-x{margin-left:auto;border:0;background:none;color:var(--mute,#6b6458);font-size:22px;line-height:1;padding:0 2px;cursor:pointer}
#ogr ol{margin:12px 0 0;padding:0;list-style:none;counter-reset:s;display:grid;gap:9px}#ogr li{counter-increment:s;display:flex;gap:10px;align-items:flex-start}#ogr li:before{content:counter(s);flex:none;width:22px;height:22px;border-radius:50%;background:var(--brand,#c8102e);color:#fff;font:700 12px/22px Manrope,system-ui,sans-serif;text-align:center}
#ogr li small{display:block;color:var(--mute,#6b6458);margin-top:2px}#ogr .ogr-note{margin-top:12px;padding:9px 11px;border-radius:12px;background:color-mix(in srgb,var(--brand,#c8102e) 7%,transparent);font-size:13px}
#ogr .ogr-bt{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}#ogr .ogr-bt button{border:0;border-radius:12px;padding:12px;font:700 15px Manrope,system-ui,sans-serif;cursor:pointer}#ogr .ogr-bt .w{grid-column:1/-1}
#ogr .ogr-pri{background:var(--brand,#c8102e);color:#fff}#ogr .ogr-sec{background:color-mix(in srgb,var(--ink,#1b1a17) 7%,transparent);color:var(--ink,#1b1a17)}
#ogr .ogr-lnk{display:block;margin:10px auto 0;border:0;background:none;color:var(--mute,#6b6458);font:600 13px Manrope,system-ui,sans-serif;text-decoration:underline;cursor:pointer}`;

  function sheet(html, onClick) {
    close();
    if (!document.getElementById('ogr-css')) { const s = document.createElement('style'); s.id = 'ogr-css'; s.textContent = css; document.head.append(s); }
    const bg = document.createElement('div'); bg.id = 'ogr-bg';
    const el = document.createElement('div'); el.id = 'ogr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="ogr-hd"><div class="ogr-av">${face()}</div><div style="flex:1;min-width:0">${html.hd}</div><button class="ogr-x" data-ogr="x" aria-label="×">×</button></div>${html.body}`;
    document.body.append(bg, el);
    requestAnimationFrame(() => { bg.classList.add('on'); el.classList.add('on'); });
    const act = a => { if (onClick(a) !== false) close(); };
    bg.onclick = () => act('x');
    el.addEventListener('click', e => { const b = e.target.closest('[data-ogr]'); if (b) act(b.dataset.ogr); });
    return el;
  }
  function close() { ['ogr', 'ogr-bg'].forEach(id => { const n = document.getElementById(id); if (n) n.remove(); }); }

  function steps(net) {
    const n = net || 'Facebook';
    if (IOS) return [T('Публикувайте в групата.'), T('Натиснете „◀“ горе вляво на екрана или плъзнете надясно по чертичката най-долу.'), T('Тук ще ви попитам дали е публикувано и ще отворя следващата група.')];
    if (AND) return [T('Публикувайте в групата.'), `${esc(T('Натиснете „Назад“ ◁ на телефона (или плъзнете от ръба на екрана), докато видите Огледко.'))}<small>${esc(T('Ако групата се отвори в прозорец над Огледко, натиснете ✕ горе вляво.'))}</small>`, T('Тук ще ви попитам дали е публикувано и ще отворя следващата група.')];
    return [T('Групата се отваря в нов раздел. Огледко остава в съседния раздел: щракнете на него.'), T('Публикувайте в групата.'), T('Тук ще ви попитам дали е публикувано и ще отворя следващата група.')].map(s => s.replace('Facebook', n));
  }
  // Подсказка „как да се върнете“. С go — бутон „Отвори …“, който изпълнява go() (ново докосване, за да не блокира браузърът прозореца).
  function tip(net, go) {
    const li = steps(net).map(s => `<li><span>${/<small>/.test(s) ? s : esc(s)}</span></li>`).join('');
    sheet({
      hd: `<div class="ogr-who" data-noi18n>Рада</div><div class="ogr-t">${esc(T('Как да се върнете в Огледко'))}</div>`,
      body: `<ol>${li}</ol><div class="ogr-note">${esc(T('Запомням къде сте спрели: дори телефонът да затвори Огледко, ще се върнете на същия имот.'))}</div>
      <div class="ogr-bt">${go ? `<button class="ogr-pri w" data-ogr="go">${esc(T('Отвори'))} <span data-noi18n>${esc(net || 'Facebook')}</span></button><button class="ogr-lnk w" data-ogr="never">${esc(T('Не показвай повече'))}</button>` : `<button class="ogr-pri w" data-ogr="x">${esc(T('Разбрах'))}</button>`}</div>`
    }, a => { if (a === 'never' || a === 'go') { const t = get(K_TIP) || {}; t.n = (t.n || 0) + 1; if (a === 'never') t.off = 1; put(K_TIP, t); if (go) go(); } });
  }
  const tipNeeded = () => { const t = get(K_TIP) || {}; return !t.off && (t.n || 0) < 3; };

  function save() { if (!H || !H.state) return; const s = H.state(); if (s) put(K_NAV, { s, at: Date.now() }); }
  // Отбелязва излизане към група/мрежа. info: {pid, gid, group, net, title}
  function mark(info) { save(); put(K_OUT, Object.assign({}, info, { at: Date.now() })); }
  function go(url, info) {
    const open = () => { mark(info); window.open(url, '_blank', 'noopener'); };
    if (tipNeeded()) tip(info && info.net, open); else open();
  }
  // Към кое място да се върне кабинетът при зареждане (или null).
  function restore() {
    const n = get(K_NAV), o = get(K_OUT), now = Date.now();
    if (o && now - o.at > OUT_TTL) put(K_OUT, null);
    if (!n) return null;
    const ttl = o && now - o.at < OUT_TTL ? OUT_TTL : NAV_TTL;
    if (now - n.at > ttl) { put(K_NAV, null); return null; }
    return n.s;
  }
  // Питане след връщане от групата.
  function ask(o, h) {
    sheet({
      hd: `<div class="ogr-who" data-noi18n>Рада</div><div class="ogr-t">${esc(T('Добре дошли обратно'))}</div>`,
      body: `<p>${esc(T('Отворихте групата'))} <b data-noi18n>${esc(o.group || '')}</b>${o.net ? ` (<span data-noi18n>${esc(o.net)}</span>)` : ''} ${esc(T('за'))} <b data-noi18n>${esc(o.title || '')}</b>. ${esc(T('Успяхте ли да публикувате?'))}</p>
      <div class="ogr-bt"><button class="ogr-pri w" data-ogr="done">${esc(T('Да, публикувах'))}</button><button class="ogr-sec" data-ogr="pend">${esc(T('Чака одобрение'))}</button><button class="ogr-sec" data-ogr="again">${esc(T('Отвори пак'))}</button></div>
      <button class="ogr-lnk" data-ogr="x">${esc(T('По-късно'))}</button>`
    }, a => { put(K_OUT, null); if (a !== 'x' && h && h[a]) h[a](o); });
  }
  function back() {
    const o = get(K_OUT);
    if (!o || !H || !H.back) return;
    if (Date.now() - o.at < 2500 || Date.now() - o.at > OUT_TTL) return; // не е излизал наистина / твърде отдавна
    if (document.getElementById('ogr')) return;
    H.back(o);
  }
  function init(h) {
    H = h;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); save(); }
      else if (hiddenAt) setTimeout(back, 350);
    });
    addEventListener('pagehide', save);
    setTimeout(back, 900); // след презареждане (телефонът е затворил Огледко)
  }
  function clear() { put(K_NAV, null); put(K_OUT, null); }
  window.OGRET = { init, restore, go, mark, tip, ask, clear, save, close };
})();
