// Animated flag language switch (BG / RU / EN). OGFLAGS.html(current, urls) returns the markup;
// clicking a flag sets the og_lang cookie and goes to urls[lang]. A button with the current flag opens
// a small menu with all three (flag + language name). Each flag is cut into strips that wave.
(function () {
  const svg = s => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 18" preserveAspectRatio="none">${s}</svg>`)}")`;
  const F = {
    bg: svg('<rect width="26" height="6" fill="#fff"/><rect y="6" width="26" height="6" fill="#00966e"/><rect y="12" width="26" height="6" fill="#d62612"/>'),
    ru: svg('<rect width="26" height="6" fill="#fff"/><rect y="6" width="26" height="6" fill="#0039a6"/><rect y="12" width="26" height="6" fill="#d52b1e"/>'),
    en: svg('<rect width="26" height="18" fill="#012169"/><path d="M0 0L26 18M26 0L0 18" stroke="#fff" stroke-width="3.6"/><path d="M0 0L26 18M26 0L0 18" stroke="#c8102e" stroke-width="1.4"/><path d="M13 0V18M0 9H26" stroke="#fff" stroke-width="6"/><path d="M13 0V18M0 9H26" stroke="#c8102e" stroke-width="3.4"/>')
  };
  const NAME = { bg: 'Български', ru: 'Русский', en: 'English' }, ORDER = ['bg', 'ru', 'en'];
  const css = `
.ogf{display:flex;gap:2px;align-items:center;padding:3px;border-radius:999px;background:var(--surface-2,#f4efe6);border:1px solid var(--line)}
.ogf a,.ogfm a{display:flex;align-items:center;gap:6px;padding:5px 8px;border-radius:999px;font:800 12px var(--font-text);color:var(--mute);text-decoration:none;transition:background .2s,color .2s}
.ogf a.on,.ogfm a.on{background:var(--surface);color:var(--ink);box-shadow:var(--sh-1)}
.ogf a:hover,.ogfm a:hover{color:var(--ink)}
.ogfl{display:flex;width:24px;height:16px;flex:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.2))}
.ogfl b{flex:1;height:100%;display:block;background-size:24px 16px;animation:ogfw 1.6s ease-in-out infinite;animation-play-state:paused}
.ogfl b:first-child{border-radius:3px 0 0 3px}.ogfl b:last-child{border-radius:0 3px 3px 0}
.on .ogfl b,a:hover .ogfl b,.ogfb .ogfl b{animation-play-state:running}
@keyframes ogfw{0%,100%{transform:translateY(-1.1px);filter:brightness(1.06)}50%{transform:translateY(1.1px);filter:brightness(.88)}}
@media (prefers-reduced-motion:reduce){.ogfl b{animation:none!important}}
.ogfw{position:relative}.ogfw>.ogf{display:none}.ogfb{display:flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:6px 10px;color:var(--ink);font:800 12px var(--font-text);cursor:pointer}.ogfb i{font-style:normal;color:var(--mute);font-size:10px;transition:transform .2s}.ogfw.open .ogfb i{transform:rotate(180deg)}
.ogfm{position:absolute;right:0;top:calc(100% + 8px);display:none;flex-direction:column;gap:4px;min-width:160px;background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:6px;box-shadow:var(--sh-3);z-index:60}
.ogfm a{padding:8px 10px;font-size:14px;border-radius:12px;opacity:0;animation:ogfd .4s cubic-bezier(.3,1.4,.5,1) forwards}
.ogfm a:nth-child(2){animation-delay:.06s}.ogfm a:nth-child(3){animation-delay:.12s}
.ogfw.open .ogfm{display:flex}
@keyframes ogfd{from{opacity:0;transform:translateY(-8px) scale(.92)}to{opacity:1;transform:none}}
@media (max-width:860px){.ogfb span.c{display:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const flag = k => `<span class="ogfl">${Array.from({ length: 8 }, (_, i) => `<b style="background-image:${F[k].replace(/"/g, '&quot;')};background-position:${-i * 3}px 0;animation-delay:${-i * .14}s"></b>`).join('')}</span>`;
  const link = (k, cur, urls, full) => `<a href="${urls[k]}" data-oglang="${k}" class="${k === cur ? 'on' : ''}" hreflang="${k}" lang="${k}" aria-label="${NAME[k]}">${flag(k)}${full ? NAME[k] : k.toUpperCase()}</a>`;
  function html(cur, urls) {
    return `<div class="ogfw"><div class="ogf" role="navigation" aria-label="Language">${ORDER.map(k => link(k, cur, urls)).join('')}</div>`
      + `<button class="ogfb" type="button" aria-label="Language" aria-haspopup="true" data-ogfb>${flag(cur)}<span class="c">${cur.toUpperCase()}</span><i>▾</i></button>`
      + `<div class="ogfm">${[cur, ...ORDER.filter(k => k !== cur)].map(k => link(k, cur, urls, 1)).join('')}</div></div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ogfb]');
    document.querySelectorAll('.ogfw.open').forEach(w => { if (!b || w !== b.parentNode) w.classList.remove('open'); });
    if (b) { b.parentNode.classList.toggle('open'); return; }
    const a = e.target.closest('[data-oglang]');
    if (a) {
      const l = a.dataset.oglang;
      document.cookie = 'og_lang=' + l + ';path=/;max-age=31536000;samesite=lax';
      try { localStorage.setItem('ogledko-lang', l); } catch (_) {}
      if (window.OGFLAGS.onpick) { e.preventDefault(); window.OGFLAGS.onpick(l, a.href); }
    }
  });
  window.OGFLAGS = { html, onpick: null };
})();
