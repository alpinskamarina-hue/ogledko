/* Огледко — тема: Авто / Светла / Тъмна.
   Подключать в <head> синхронно: сразу ставит data-theme из localStorage (без мигания).
   OG_THEMESEL(opt) → компактная кнопка с выпадающим меню (как выбор языка .ogd): иконка солнце/луна/авто.
   opt.left — меню открывается влево-вправо от левого края; opt.up — вверх.
   OG_THEMESEL.mount(el|selector, opt) — вставить в элемент (заменяет его).
   Работает и без i18n.js (портал, блог, живая ссылка). Ключ общий с OG_THEMEBAR в профиле. */
(function () {
  if (window.OG_THEMESEL) return;
  const TK = 'ogledko-theme', mq = matchMedia('(prefers-color-scheme: dark)');
  const get = () => { try { const v = localStorage.getItem(TK); return v === 'light' || v === 'dark' ? v : 'auto'; } catch (e) { return 'auto'; } };
  const isDark = v => v === 'dark' || (v === 'auto' && mq.matches);
  function apply(v) {
    const r = document.documentElement;
    if (v === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', v);
    if (isDark(v)) r.setAttribute('data-dark', ''); else r.removeAttribute('data-dark'); // для страниц со своими цветами
    document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', isDark(v) ? '#14110d' : '#c8102e'));
  }
  apply(get());
  // Размер на текста (Профил → Език и вид): 'l' = крупен. Ключ ogledko-fs.
  try { if (localStorage.getItem('ogledko-fs') === 'l') document.documentElement.setAttribute('data-fs', 'l'); } catch (e) {}
  if (!document.getElementById('og-fs-css')) { const st = document.createElement('style'); st.id = 'og-fs-css'; st.textContent = 'html[data-fs="l"] body{zoom:1.15}'; document.head.appendChild(st); }
  mq.addEventListener && mq.addEventListener('change', () => { apply(get()); sync(); });

  // Иконки в стиле «Шев» (сетка 24, линия 1.75, акцент-стежок красным)
  const A = d => `<path class="a" stroke="#c8102e" d="${d}"/>`;
  const IC = {
    auto: '<path d="M12 3.5L20.5 12 12 20.5 3.5 12z"/><path d="M12 3.5L20.5 12 12 20.5z" fill="currentColor" stroke="none"/>' + A('M5.6 17.4l1.4 1.4M7 17.4l-1.4 1.4'),
    light: '<path d="M12 7.5l4.5 4.5-4.5 4.5L7.5 12z"/>' + A('M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8'),
    dark: '<path d="M19.5 14.5A8 8 0 119.5 4.5a6.5 6.5 0 0010 10z"/>' + A('M16.3 4.3l2.4 2.4M18.7 4.3l-2.4 2.4')
  };
  const svg = k => `<svg class="ogth-i" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const NM = {
    bg: { auto: 'Автоматично', light: 'Светла', dark: 'Тъмна', t: 'Тема', s: 'както на устройството' },
    ru: { auto: 'Автоматически', light: 'Светлая', dark: 'Тёмная', t: 'Тема', s: 'как на устройстве' },
    en: { auto: 'Automatic', light: 'Light', dark: 'Dark', t: 'Theme', s: 'same as device' }
  };
  const lang = () => { const l = (window.OG_LANG || document.documentElement.lang || 'bg').slice(0, 2); return NM[l] ? l : 'bg'; };
  const OK = '<svg class="ogth-ok" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.5 3 3 6-7"/></svg>';

  function css() {
    if (document.getElementById('ogth-css')) return;
    const st = document.createElement('style'); st.id = 'ogth-css';
    st.textContent = `.ogth{position:relative;display:inline-flex;flex:none}
.ogth-b{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;padding:0;border-radius:12px;border:1px solid var(--line,#e7dcc8);background:var(--paper,var(--surface,#fff));color:var(--ink,#1b1a17);cursor:pointer;transition:border-color .15s,background .15s}
.ogth-b:hover,.ogth.open .ogth-b{border-color:var(--brand,#c8102e)}
.ogth-b:focus-visible{outline:2px solid var(--focus,#2a6fdb);outline-offset:2px}
.ogth-i{width:21px;height:21px;flex:none;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.ogth-i .a{stroke:var(--brand,#c8102e)}
.ogth-m{position:absolute;right:0;top:calc(100% + 8px);z-index:60;min-width:232px;padding:6px;border-radius:14px;background:var(--surface-2,#fff);border:1px solid var(--line,#e7dcc8);box-shadow:0 12px 32px rgba(27,26,23,.18);opacity:0;visibility:hidden;transform:translateY(-6px) scale(.98);transform-origin:top right;transition:opacity .16s,transform .16s,visibility 0s .16s}
.ogth.open .ogth-m{opacity:1;visibility:visible;transform:none;transition:opacity .16s,transform .16s}
.ogth.up .ogth-m{top:auto;bottom:calc(100% + 8px);transform-origin:bottom right}
.ogth.left .ogth-m{right:auto;left:0;transform-origin:top left}
.ogth-h{padding:6px 10px 4px;font:700 11px var(--font-text,Manrope),system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--mute,#6b6458)}
.ogth-m button{display:flex;align-items:center;gap:10px;width:100%;padding:10px;border:0;border-radius:10px;background:none;color:var(--ink,#1b1a17);font:600 14px var(--font-text,Manrope),system-ui,sans-serif;text-align:left;cursor:pointer}
.ogth-m button:hover,.ogth-m button:focus-visible{background:color-mix(in srgb,var(--brand,#c8102e) 9%,transparent);outline:0}
.ogth-m button span{flex:1;display:flex;flex-direction:column;line-height:1.25}
.ogth-m button small{font:500 12px var(--font-text,Manrope),system-ui,sans-serif;color:var(--mute,#6b6458)}
.ogth-m button.on{color:var(--brand,#c8102e)}
.ogth-ok{display:none;width:16px;height:16px;flex:none}
.ogth-m button.on .ogth-ok{display:block}
@media (prefers-reduced-motion:reduce){.ogth-m{transition:none}}
@media print{.ogth{display:none!important}}
@media (max-width:480px){.ogth+.ogd .ogd-b{gap:0;padding:0 9px;font-size:0}.ogth+.ogd .ogd-b .ogd-ch{display:none}}`;
    (document.head || document.documentElement).appendChild(st);
  }

  function html(opt = {}) {
    css();
    const cur = get(), n = NM[lang()];
    return `<div class="ogth${opt.up ? ' up' : ''}${opt.left ? ' left' : ''}" data-noi18n><button type="button" class="ogth-b" aria-haspopup="menu" aria-expanded="false" aria-label="${n.t}: ${n[cur]}" title="${n.t}: ${n[cur]}">${svg(cur)}</button>` +
      `<div class="ogth-m" role="menu" aria-label="${n.t}"><div class="ogth-h">${n.t}</div>` + ['auto', 'light', 'dark'].map(k =>
        `<button type="button" role="menuitemradio" aria-checked="${k === cur}" class="${k === cur ? 'on' : ''}" data-ogth="${k}">${svg(k)}<span>${n[k]}${k === 'auto' ? `<small>${n.s}</small>` : ''}</span>${OK}</button>`).join('') + '</div></div>';
  }

  function sync() {
    const cur = get(); apply(cur);
    document.querySelectorAll('.ogth').forEach(d => {
      const n = NM[lang()], b = d.querySelector('.ogth-b');
      b.innerHTML = svg(cur); b.setAttribute('aria-label', `${n.t}: ${n[cur]}`); b.title = `${n.t}: ${n[cur]}`;
      d.querySelectorAll('[data-ogth]').forEach(x => { const on = x.dataset.ogth === cur; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
    });
    document.querySelectorAll('.ogt [data-ogtheme]').forEach(x => { const on = x.dataset.ogtheme === cur; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
  }
  function set(v) {
    try { if (v === 'auto') localStorage.removeItem(TK); else localStorage.setItem(TK, v); } catch (e) {}
    apply(v); sync();
    try { dispatchEvent(new CustomEvent('og-theme', { detail: { theme: v, dark: isDark(v) } })); } catch (e) {}
  }
  // меню не должно уходить за край экрана (кнопка может стоять не у самого края)
  function fit(m) {
    m.style.right = m.style.left = '';
    const r = m.getBoundingClientRect(), W = document.documentElement.clientWidth;
    if (r.left < 8) m.style.right = (r.left - 8) + 'px';
    else if (r.right > W - 8) m.style.left = (W - 8 - r.right) + 'px';
  }
  function close(except) { document.querySelectorAll('.ogth.open').forEach(d => { if (d !== except) { d.classList.remove('open'); d.querySelector('.ogth-b').setAttribute('aria-expanded', 'false'); } }); }

  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-ogtheme]')) return setTimeout(sync); // переключатель в профиле
    const t = e.target.closest('.ogth-b, .ogth-m [data-ogth]');
    if (!t) return close();
    const d = t.closest('.ogth');
    if (t.classList.contains('ogth-b')) {
      close(d); const o = d.classList.toggle('open'); t.setAttribute('aria-expanded', o);
      if (o) fit(d.querySelector('.ogth-m'));
      if (o && e.detail === 0) (d.querySelector('.ogth-m .on') || d.querySelector('.ogth-m button')).focus();
      return;
    }
    close(); set(t.dataset.ogth); d.querySelector('.ogth-b').focus({ preventScroll: true });
  });
  document.addEventListener('keydown', e => {
    const d = document.querySelector('.ogth.open'); if (!d) return;
    if (e.key === 'Escape') { close(); d.querySelector('.ogth-b').focus(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const it = [...d.querySelectorAll('.ogth-m button')]; const i = it.indexOf(document.activeElement); it[(i + (e.key === 'ArrowDown' ? 1 : it.length - 1)) % it.length].focus(); }
  });
  addEventListener('storage', e => { if (e.key === TK) { apply(get()); sync(); } });

  window.OG_THEMESEL = html;
  window.OG_THEMESEL.set = set;
  window.OG_THEMESEL.get = get;
  window.OG_THEMESEL.mount = (el, opt) => { el = typeof el === 'string' ? document.querySelector(el) : el; if (el) el.outerHTML = html(opt); };
})();
