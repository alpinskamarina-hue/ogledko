// Предложение „Сложете приложението на телефона“ в кабинетите Pro (/app/), Owner (/owner/app/) и Build (/build/app/).
// Рада се появява отдолу, след като кабинетът се отвори. Android/Chrome: бутон „Инсталирай“ (beforeinstallprompt);
// iPhone/iPad: стъпки „Сподели → Добави към началния екран“; иначе: подсказка за менюто ⋮.
// Не се показва, ако приложението вече е отворено като инсталирано, в демо или след „По-късно“ (7 дни, после 30).
// Ръчно: OGINSTALL.show(true). Текстовете са на български, i18n.js ги превежда по речника отдолу.
(function () {
  const D = {
    'Сложете': ['Поставьте', 'Add'], 'на телефона': ['на телефон', 'to your phone'],
    'Ще се отваря с едно докосване, на цял екран, като истинско приложение.': ['Будет открываться одним касанием, на весь экран, как настоящее приложение.', 'It will open with one tap, full screen, like a real app.'],
    'Инсталирай': ['Установить', 'Install'], 'По-късно': ['Позже', 'Later'], 'Разбрах': ['Понятно', 'Got it'],
    'Натиснете': ['Нажмите', 'Tap'], 'Сподели': ['Поделиться', 'Share'], 'долу в Safari': ['внизу в Safari', 'at the bottom of Safari'],
    'Изберете „Добави към началния екран“': ['Выберите «На экран „Домой“»', 'Choose “Add to Home Screen”'],
    'Натиснете „Добави“': ['Нажмите «Добавить»', 'Tap “Add”'],
    'Отворете менюто': ['Откройте меню', 'Open the menu'], 'горе вдясно': ['справа вверху', 'top right'],
    'Изберете „Инсталиране на приложението“ или „Добавяне към началния екран“': ['Выберите «Установить приложение» или «Добавить на главный экран»', 'Choose “Install app” or “Add to Home screen”'],
    'Готово! Огледко е на началния екран.': ['Готово! Огледко на главном экране.', 'Done! Ogledko is on your home screen.'],
  };
  if (window.OG_ADD) OG_ADD(D);
  const T = s => (window.OG_T ? OG_T(s) : s);
  const P = location.pathname;
  const APP = P.startsWith('/owner/') ? 'owner' : P.startsWith('/build/') ? 'build' : 'pro';
  const NM = { pro: 'Pro', owner: 'Owner', build: 'Build' }[APP];
  const K = 'og-inst-' + APP;
  const get = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch (_) { return {}; } };
  const put = o => { try { localStorage.setItem(K, JSON.stringify(Object.assign(get(), o))); } catch (_) {} };
  const ua = navigator.userAgent;
  const IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const MOBILE = IOS || /Android/i.test(ua) || matchMedia('(pointer:coarse)').matches;
  const STANDALONE = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true;
  const DEMO = /[?&]demo\b/.test(location.search) || !!window.OG_DEMO;
  let dp = null, el = null;

  addEventListener('beforeinstallprompt', e => { e.preventDefault(); dp = e; });
  addEventListener('appinstalled', () => { put({ done: 1 }); thanks(); });

  const logo = `<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M32 7L57 32L32 57L23 48L11 55L16 41L7 32Z"/><path d="M22.5 22.5l6 6M28.5 22.5l-6 6M35.5 22.5l6 6M41.5 22.5l-6 6M22.5 35.5l6 6M28.5 35.5l-6 6M35.5 35.5l6 6M41.5 35.5l-6 6" stroke-width="3.2"/></svg>`;
  const share = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>`;
  const dots = `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`;
  function face() { // Рада: същият образ като в помощника (assets/helper.js)
    const x = (cx, cy, s) => `M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`;
    const st = [[38, 79], [42, 83], [46, 87], [62, 79], [58, 83], [54, 87], [50, 91], [34, 84], [66, 84], [30, 90], [70, 90]].map(p => x(p[0], p[1], 1.6)).join('');
    const h = '#3b2620', r = '#c8102e';
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="ogi-c"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#ogi-c)"><circle cx="50" cy="50" r="50" fill="#f5c6c4"/><path d="M27 46Q24 74 31 84L69 84Q76 74 73 46Q72 22 50 21Q28 22 27 46Z" fill="${h}"/><rect x="43.5" y="58" width="13" height="16" rx="5" fill="#dcae8a"/><path d="M14 104Q16 76 50 72Q84 76 86 104Z" fill="#fffdf8"/><path d="${st}" stroke="${r}" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="50" cy="46" rx="16.5" ry="19" fill="#efc8a6"/><circle cx="44" cy="47" r="1.9" fill="#1b1a17"/><circle cx="56" cy="47" r="1.9" fill="#1b1a17"/><path d="M41 42.5Q44 41 47 42.5M53 42.5Q56 41 59 42.5" stroke="${h}" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="40" cy="53" r="3" fill="#f19a95" opacity=".55"/><circle cx="60" cy="53" r="3" fill="#f19a95" opacity=".55"/><path d="M45.5 55Q50 58.5 54.5 55" stroke="#7a091c" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="50" cy="20" r="8" fill="${h}"/><path d="M33 47Q32 25 50 25Q68 25 67 47Q63 33 52 31Q44 36 33 47Z" fill="${h}"/><circle cx="66" cy="39" r="2.2" fill="${r}"/><circle cx="68" cy="35" r="1.8" fill="#fff"/></g></svg>`;
  }
  const css = `#ogi,#ogi *{box-sizing:border-box}#ogi{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;max-width:430px;margin:0 auto;background:var(--card,#fffdf8);color:var(--ink,#1b1a17);border:1px solid var(--line,#e6dccb);border-radius:18px;box-shadow:0 18px 50px rgba(27,26,23,.22);padding:16px;font:500 14px/1.45 Manrope,system-ui,sans-serif;transform:translateY(130%);transition:transform .35s cubic-bezier(.2,.8,.2,1)}
#ogi.on{transform:none}#ogi .ogi-hd{display:flex;gap:12px;align-items:flex-start}#ogi .ogi-av{width:46px;height:46px;border-radius:50%;flex:none;overflow:hidden}#ogi .ogi-av svg{width:100%;height:100%;display:block}
#ogi .ogi-who{font:700 12px Manrope,system-ui,sans-serif;color:var(--brand,#c8102e);letter-spacing:.04em;text-transform:uppercase;margin-bottom:2px}#ogi .ogi-t{font:700 16px/1.3 Unbounded,Manrope,system-ui,sans-serif;margin:0 0 4px}#ogi p{margin:0;color:var(--mute,#6b6458)}
#ogi .ogi-x{margin-left:auto;border:0;background:none;color:var(--mute,#6b6458);font-size:22px;line-height:1;padding:0 2px;cursor:pointer}
#ogi .ogi-pv{display:flex;align-items:center;gap:14px;margin:14px 0 2px;padding:10px 12px;border-radius:14px;background:color-mix(in srgb,var(--brand,#c8102e) 7%,transparent)}
#ogi .ogi-ic{flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;font:600 12px Manrope,system-ui,sans-serif;color:var(--ink,#1b1a17)}#ogi .ogi-ic i{margin:0;width:48px;height:48px;border-radius:12px;background:#c8102e;display:grid;place-items:center;box-shadow:0 3px 8px rgba(200,16,46,.3)}#ogi .ogi-ic i svg{width:30px;height:30px}
#ogi ol{margin:12px 0 0;padding:0;list-style:none;counter-reset:s;display:grid;gap:8px}#ogi li{counter-increment:s;display:flex;gap:10px;align-items:center}#ogi li:before{content:counter(s);flex:none;width:22px;height:22px;border-radius:50%;background:var(--brand,#c8102e);color:#fff;font:700 12px/22px Manrope,system-ui,sans-serif;text-align:center}
#ogi li svg{width:18px;height:18px;vertical-align:-4px;color:#0a84ff}#ogi .ogi-bt{display:flex;gap:8px;margin-top:14px}#ogi .ogi-bt button{flex:1;border:0;border-radius:12px;padding:12px;font:700 15px Manrope,system-ui,sans-serif;cursor:pointer}
#ogi .ogi-pri{background:var(--brand,#c8102e);color:#fff}#ogi .ogi-sec{background:color-mix(in srgb,var(--ink,#1b1a17) 7%,transparent);color:var(--ink,#1b1a17)}`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function body() {
    const pv = `<div class="ogi-pv"><div class="ogi-ic"><i>${logo}</i><span data-noi18n>${NM}</span></div><p>${esc(T('Ще се отваря с едно докосване, на цял екран, като истинско приложение.'))}</p></div>`;
    if (dp) return pv + `<div class="ogi-bt"><button class="ogi-pri" data-ogi="go">${esc(T('Инсталирай'))}</button><button class="ogi-sec" data-ogi="later">${esc(T('По-късно'))}</button></div>`;
    const steps = IOS
      ? [`${esc(T('Натиснете'))} ${share} <b>${esc(T('Сподели'))}</b> ${esc(T('долу в Safari'))}`, esc(T('Изберете „Добави към началния екран“')), esc(T('Натиснете „Добави“'))]
      : [`${esc(T('Отворете менюто'))} ${dots} ${esc(T('горе вдясно'))}`, esc(T('Изберете „Инсталиране на приложението“ или „Добавяне към началния екран“'))];
    return pv + `<ol>${steps.map(s => `<li><span>${s}</span></li>`).join('')}</ol><div class="ogi-bt"><button class="ogi-sec" data-ogi="later">${esc(T('По-късно'))}</button></div>`;
  }
  function show(force) {
    if (el || STANDALONE()) return;
    if (!force) { const s = get(); if (s.done || DEMO || (s.until && Date.now() < s.until) || !(dp || MOBILE)) return; }
    if (!document.getElementById('ogi-css')) { const st = document.createElement('style'); st.id = 'ogi-css'; st.textContent = css; document.head.appendChild(st); }
    el = document.createElement('div'); el.id = 'ogi'; el.setAttribute('role', 'dialog'); el.setAttribute('data-noi18n', '');
    el.innerHTML = `<div class="ogi-hd"><div class="ogi-av">${face()}</div><div><div class="ogi-who">Рада</div><div class="ogi-t">${esc(T('Сложете'))} <span>Огледко ${NM}</span> ${esc(T('на телефона'))}</div></div><button class="ogi-x" data-ogi="later" aria-label="×">×</button></div>${body()}`;
    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-ogi]'); if (!b) return;
      if (b.dataset.ogi === 'later') { const n = (get().n || 0) + 1; put({ n, until: Date.now() + (n >= 2 ? 30 : 7) * 864e5 }); hide(); return; }
      if (b.dataset.ogi === 'go' && dp) { const p = dp; dp = null; p.prompt(); const r = await p.userChoice.catch(() => ({})); if (r && r.outcome === 'accepted') { put({ done: 1 }); thanks(); } else hide(); }
    });
    document.body.appendChild(el); requestAnimationFrame(() => requestAnimationFrame(() => el && el.classList.add('on')));
  }
  function hide() { if (!el) return; const e = el; el = null; e.classList.remove('on'); setTimeout(() => e.remove(), 400); }
  function thanks() {
    if (!el) return;
    el.querySelectorAll('.ogi-pv,ol,.ogi-bt').forEach(n => n.remove());
    el.insertAdjacentHTML('beforeend', `<p style="margin-top:10px">${esc(T('Готово! Огледко е на началния екран.'))}</p>`); setTimeout(hide, 2500);
  }
  // Показваме, когато кабинетът вече е отворен (не по време на зареждане и не в първоначалната анкета).
  const vis = id => { const n = document.getElementById(id); return n && getComputedStyle(n).display !== 'none'; };
  let tries = 0;
  function wait() {
    if (STANDALONE() || DEMO || get().done) return;
    if (vis('shell') && !vis('onb')) { setTimeout(() => show(false), 5000); return; }
    if (++tries < 120) setTimeout(wait, 1500);
  }
  addEventListener('load', () => setTimeout(wait, 1500));
  window.OGINSTALL = { show: () => show(true), hide };
})();
