// Readable links for listings: /imot/<city>/<what>-<district>-<token>/ (BG), /ru/imot/…, /en/imot/…
// The token (12 hex from properties.share_token) stays at the end: it is the key, the words before it are only for people and search engines.
// Same code runs in the browser (window.OG_SLUG) and in api/p.js (require).
(function (g) {
  const TR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sht',ъ:'a',ь:'y',ю:'yu',я:'ya',ы:'y',э:'e',ё:'yo',і:'i',ї:'yi',є:'ye' };
  // Bulgarian streamlined transliteration (the one on road signs), lower-case, words joined by "-".
  const lat = s => String(s || '').toLowerCase().replace(/[а-яёіїє]/g, c => TR[c] ?? '')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const TYPE = { 'Апартамент': 'apartament', 'Студио': 'studio', 'Мезонет': 'mezonet', 'Къща': 'kashta', 'Вила': 'vila', 'Офис': 'ofis', 'Магазин': 'magazin', 'Парцел': 'partsel', 'Гараж': 'garazh', 'Паркомясто': 'parkomyasto', 'Земеделска земя': 'zemedelska-zemya', 'Етаж от къща': 'etazh-ot-kashta' };
  // «2-staen» is how Bulgarians write a two-room flat; other types by name.
  function what(p) {
    const r = parseInt(p.rooms, 10);
    const t = p.type === 'Апартамент' && r > 0 && r < 10 ? r + '-staen' : (TYPE[p.type] || lat(p.type) || 'imot');
    return (p.deal === 'Наем' ? 'naem-' : '') + t;
  }
  const PFX = { bg: '', ru: '/ru', en: '/en' };
  function prop(p, lang) {
    const tok = p.share_token || p.token || p.t || '';
    const city = lat(p.city) || 'bulgaria';
    const name = [what(p), lat(p.district)].filter(Boolean).join('-').slice(0, 60).replace(/-+$/, '');
    return (PFX[lang] ?? '') + '/imot/' + city + '/' + name + '-' + tok + '/';
  }
  const sel = (tok, lang) => (PFX[lang] ?? '') + '/podborka/' + tok + '/';
  // The token is the last "-"-part of the last path segment (old links: the whole segment).
  const token = seg => (String(seg || '').replace(/\/+$/, '').split('/').pop().split('-').pop().match(/^[a-z0-9]{6,32}$/i) || [''])[0];
  const api = { lat, what, prop, sel, token };
  if (typeof module === 'object' && module.exports) module.exports = api; else g.OG_SLUG = api;
})(typeof window !== 'undefined' ? window : globalThis);
