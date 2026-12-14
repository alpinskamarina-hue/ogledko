// Огледко: shared helpers for the catalog of social groups (056_social_groups.sql).
// Used by the admin catalog (/adm/groups/) and the owner cabinet ("Публикувай в групи").
window.OGG = (() => {
  const ALL = 'Вся България';
  const areas = () => (window.OWN_AREAS || []).concat([[ALL, []]]);
  const areaOf = (city) => { for (const [a, cs] of (window.OWN_AREAS || [])) if (cs.includes(city)) return a; return null; };
  // "Where" is either an area name or a city name; store both columns so filters stay simple.
  const where = (v) => areas().some(([a]) => a === v) ? { area: v, city: null } : { area: areaOf(v), city: v };
  const label = (g) => g.city || g.area || ALL;
  const NET = { fb: ['Facebook', 'f'], mp: ['Marketplace', 'M'], tg: ['Telegram', '✈'], vb: ['Viber', 'V'], ig: ['Instagram', '◎'], other: ['Друго', '•'] };
  function detect(raw) {
    const u = String(raw || '').trim();
    if (!/^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/|$)/i.test(u)) return null;
    const x = u.replace(/^https?:\/\//i, '').replace(/^(www\.|m\.|web\.)/i, '').replace(/[?#].*$/, (q) => /viber/i.test(u) ? q : '').replace(/\/+$/, '');
    let n = 'other';
    if (/^(facebook\.com|fb\.com)\/marketplace/i.test(x)) n = 'mp';
    else if (/^(facebook\.com|fb\.com|fb\.me)\//i.test(x)) n = 'fb';
    else if (/^(t\.me|telegram\.me)\//i.test(x)) n = 'tg';
    else if (/viber\.com/i.test(x)) n = 'vb';
    else if (/^instagram\.com\//i.test(x)) n = 'ig';
    return { network: n, url: x };
  }
  const href = (url) => /^https?:\/\//i.test(url) ? url : 'https://' + url;
  // Small towns rarely have their own groups: their owners also get the groups of the nearest big city.
  const HUB = { 'Варна и областта': 'Варна', 'Северно крайбрежие': 'Варна', 'Бургас и областта': 'Бургас' };
  const hubOf = (city) => HUB[areaOf(city)] || null;
  // Groups an owner's property should be offered: same city, the nearest big city, same area without a city, or the whole country.
  function forProperty(list, p) {
    const area = areaOf(p.city), rent = p.deal === 'Наем', hub = hubOf(p.city);
    const rank = (g) => g.city === p.city ? 0 : g.city && g.city === hub ? 1 : g.area === ALL ? 3 : 2;
    return (list || []).filter((g) => g.enabled && g.alive !== false && (rent ? g.deal.includes('r') : g.deal.includes('s')) &&
      (g.city ? g.city === p.city || g.city === hub : g.area ? g.area === area || g.area === ALL : true))
      .sort((a, b) => rank(a) - rank(b) || (a.own - b.own) || (b.members || 0) - (a.members || 0));
  }
  return { ALL, areas, areaOf, hubOf, where, label, NET, detect, href, forProperty };
})();
