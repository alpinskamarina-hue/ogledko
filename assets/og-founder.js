/* Огледко — значок «Основател» (первые 10 брокеров Pro). Вышитый ромб со звездой-розеткой.
   OGF.seal(n, {bare, lang}) — большой значок (SVG, растягивается на контейнер); bare — без ленты с номером (для мелких размеров).
   OGF.chip(n, lang) — маленькая плашка рядом с именем. OGF.t(lang) — подписи. */
(function () {
  const R = '#c8102e', K = '#1b1a17', L = '#fffdf8';
  const STAR = ['....1....', '...121...', '.1.121.1.', '..12221..', '112222211', '..12221..', '.1.121.1.', '...121...', '....1....'];
  const T = {
    bg: { n: 'Основател', tip: 'Един от първите 10 брокери на Огледко' },
    ru: { n: 'Основатель', tip: 'Один из первых 10 брокеров Огледко' },
    en: { n: 'Founder', tip: 'One of the first 10 Ogledko brokers' }
  };
  const lg = (l) => T[l] ? l : (T[window.OG_LANG] ? window.OG_LANG : 'bg');
  const nn = (n) => String(n).padStart(2, '0');
  const xs = (cx, cy, s, c) => { const h = s * .36; return `<path d="M${cx - h} ${cy - h}L${cx + h} ${cy + h}M${cx + h} ${cy - h}L${cx - h} ${cy + h}" stroke="${c}" stroke-width="${s * .2}" stroke-linecap="round"/>` };
  const star = (cx, cy, s) => { let o = ''; STAR.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') o += xs(cx + (x - 4) * s, cy + (y - 4) * s, s, ch === '1' ? R : K) })); return o };
  function seal(n, o) {
    o = o || {}; const l = lg(o.lang), bare = o.bare;
    let s = `<svg class="ogf-seal" viewBox="0 0 200 ${bare ? 192 : 200}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${T[l].n} №${nn(n)}" style="width:100%;height:100%;overflow:visible">`
      + `<path d="M100 6L190 96L100 186L10 96Z" fill="${R}"/><path d="M100 18L178 96L100 174L22 96Z" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="5 5"/><path d="M100 30L166 96L100 162L34 96Z" fill="${L}"/>` + star(100, 96, 9.6);
    if (!bare) s += `<g transform="translate(100 172)"><path d="M-88 -14h176l-11 14 11 14h-176l11-14z" fill="${K}"/><text y="4.5" text-anchor="middle" fill="#fff" font-family="Unbounded,Manrope,sans-serif" font-weight="700" font-size="11.5" letter-spacing=".6">${T[l].n.toUpperCase()} №${nn(n)}</text></g>`;
    return s + '</svg>';
  }
  const mini = () => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 1L39 20L20 39L1 20Z" fill="${R}"/><path d="M20 7L33 20L20 33L7 20Z" fill="${L}"/>${star(20, 20, 2.5)}</svg>`;
  function chip(n, lang) { const l = lg(lang); return `<span class="ogf-chip" data-noi18n title="${T[l].tip}">${mini()}${T[l].n} <b>№${nn(n)}</b></span>` }
  if (!document.getElementById('ogf-css')) {
    const st = document.createElement('style'); st.id = 'ogf-css';
    st.textContent = '.ogf-chip{display:inline-flex;align-items:center;gap:5px;background:#1b1a17;color:#fff;border-radius:99px;padding:2px 9px 2px 3px;font:700 11.5px/1.5 Manrope,system-ui,sans-serif;letter-spacing:.02em;vertical-align:middle;box-shadow:inset 0 0 0 1.5px #c8102e;white-space:nowrap}.ogf-chip b{color:#f5c6c4;font-weight:800}.ogf-chip svg{width:18px;height:18px;flex:none}';
    document.head.appendChild(st);
  }
  window.OGF = { seal, chip, t: (l) => T[lg(l)], nn };
})();
