// Место объекта на портале ogledko.app: та же сортировка «Подходящие», что в index.html results() — среди объектов
// того же города, сделки, типа и числа комнат сначала сила объявления (assets/og-quality.js, до +10), затем Owner Plus, затем цена.
// Используют портал (lq) и вкладка «Портал» в кабинете (assets/og-portal-tab.js). Элементы — как отдаёт функция telegram ?portal=1.
(function () {
  const full = x => (x || '').length >= 200 ? (x || '').padEnd(300, '.') : x;
  function lq(p) {
    if (p._q != null) return p._q;
    if (!window.OGQ) return 0;
    const d = p.desc || {};
    const q = OGQ.score({ attrs: p.attrs || {}, house_floors: p.hfl, deal: p.deal, type: p.type, price: p.price, area: p.area, rooms: p.rooms, floor: p.floor, construction: p.constr, furniture: p.furn, district: p.district, lat: p.loc ? p.loc.lat : null, address: '-', desc_bg: full(d.bg), desc_ru: d.ru, desc_en: d.en, features: p.feat, equipment: p.eq }, { photos: p.nph || 0, eqGo: 1 });
    return p._q = Math.round(q.pct / 10);
  }
  const seg = (a, b) => a.city === b.city && a.deal === b.deal && a.type === b.type && (a.rooms ?? null) === (b.rooms ?? null);
  // place(all, item[, q]) → {n, of}; q — подставить силу объявления (10 = «если заполнить всё»)
  function place(all, it, q) {
    const v = x => x === it && q != null ? q : lq(x);
    const s = all.filter(x => seg(x, it)).sort((a, b) => v(b) - v(a) || (b.up || 0) - (a.up || 0) || (a.price ?? 0) - (b.price ?? 0) || (a === it ? -1 : b === it ? 1 : 0) * (q != null ? 1 : 0));
    return { n: s.indexOf(it) + 1, of: s.length };
  }
  window.OGPK = { lq, place, seg };
})();
