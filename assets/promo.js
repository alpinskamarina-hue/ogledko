// Огледко Build: promotions. Same rules as dev_unit_promo / dev_promo_match (supabase/045_build_promos.sql):
// a promotion is live between starts_on and ends_on while active; it covers units by blocks / types / floors / sea view
// (or an explicit list of units); promotions do not stack, the biggest discount wins. Gifts have no discount.
(function () {
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const has = v => Array.isArray(v) && v.length > 0;
  function live(x, d) { d = d || today(); return x.active !== false && (x.starts_on || '') <= d && (!x.ends_on || x.ends_on >= d); }
  function state(x, d) { d = d || today(); if (x.active === false) return 'paused'; if ((x.starts_on || '') > d) return 'soon'; if (x.ends_on && x.ends_on < d) return 'ended'; return 'live'; }
  function match(x, u) {
    return (!has(x.units) || x.units.includes(u.id)) && (!has(x.buildings) || x.buildings.includes(u.building_id)) &&
      (!has(x.kinds) || x.kinds.includes(u.kind)) && (x.floor_min == null || u.floor >= x.floor_min) &&
      (x.floor_max == null || u.floor <= x.floor_max) && (!x.sea_only || u.sea_view);
  }
  function off(x, u) {
    if (u.price == null) return 0; const v = +x.value || 0;
    return Math.min(+u.price, Math.round(x.kind === 'pct' ? u.price * v / 100 : x.kind === 'eur' ? v : x.kind === 'm2' ? v * (+u.area || 0) : 0));
  }
  // scope: 'portal' | 'broker' | 'all'
  function best(list, u, scope, d) {
    if (!['free', 'reserved'].includes(u.status)) return null; let b = null;
    for (const x of list || []) {
      if (!live(x, d) || !match(x, u)) continue;
      if (scope === 'portal' && x.on_portal === false) continue;
      if (scope === 'broker' && x.for_brokers === false) continue;
      const o = off(x, u);
      if (!b || o > b.off || (o === b.off && (x.created_at || '') > (b.created_at || ''))) b = { ...x, off: o, price: u.price == null ? null : u.price - o };
    }
    return b;
  }
  const name = (x, lang) => (lang === 'ru' && x.name_ru) || (lang === 'en' && x.name_en) || x.name || '';
  const gift = (x, lang) => (lang === 'ru' && x.gift_ru) || (lang === 'en' && x.gift_en) || x.gift || '';
  // Short badge: «−5%», «−€3 000», «−€50/м²», «Подарък: паркомясто»
  function label(x, eur, lang, T) {
    const m2 = lang === 'en' ? 'm²' : 'м²', t = T || (s => s);
    if (x.kind === 'pct') return '−' + String(+x.value).replace('.', lang === 'en' ? '.' : ',') + '%';
    if (x.kind === 'eur') return '−' + eur(x.value);
    if (x.kind === 'm2') return '−' + eur(x.value) + '/' + m2;
    return t('Подарък') + ': ' + gift(x, lang);
  }
  window.OGP = { today, live, state, match, off, best, name, gift, label };
})();
