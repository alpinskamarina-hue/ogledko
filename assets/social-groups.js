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
    // Same rules as group_url_norm() in 079_group_suggestions.sql: no scheme/www/m., no ?query (Viber keeps it), a post link → its group.
    const x = u.replace(/^https?:\/\//i, '').replace(/^(www\.|m\.|web\.|mbasic\.)/i, '').replace(/[?#].*$/, (q) => /viber/i.test(u) ? q.replace(/#.*$/, '') : '')
      .replace(/^((facebook\.com|fb\.com)\/groups\/[^/]+).*$/i, '$1').replace(/^(t\.me|telegram\.me)\/(s\/)?([^/+][^/]*)\/.*$/i, 't.me/$3').replace(/\/+$/, '');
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
  // Languages a group posts in, from its free-text "lang" field ("BG", "RU, EN"...).
  const LANGS = ['bg', 'ru', 'en'];
  const langs = (g) => { const v = String((g && g.lang) || '').toLowerCase(); return LANGS.filter((l) => v.includes(l)); };
  const LNAME = { bg: 'български', ru: 'руски', en: 'английски' };
  const langLabel = (g) => langs(g).map((l) => LNAME[l]).join(', ');
  // Per-listing status in a group: posts[key] = posted_at (posted only), state[key] = {st, at} for opened/pending.
  function postMaps(rows) {
    const posts = {}, state = {};
    for (const x of rows || []) { const k = x.property_id + '|' + x.group_id, st = x.status || 'posted'; if (st === 'posted') posts[k] = x.posted_at; else state[k] = { st, at: x.posted_at }; }
    return { posts, state };
  }
  // Split a property's groups into: still to post, waiting for a group admin, posted in the last 7 days.
  function split(gs, pid, posts, state) {
    const now = Date.now(), o = { todo: [], pend: [], done: [] };
    for (const g of gs) { const k = pid + '|' + g.id, at = posts[k], x = state && state[k];
      if (at && now - new Date(at) <= 7 * 864e5) o.done.push(g); else if (!at && x && x.st === 'pending') o.pend.push(g); else o.todo.push(g); }
    return o;
  }
  const ddmm = (at) => new Date(at).toLocaleDateString('bg-BG', { day: '2-digit', month: '2-digit' });
  // Photos for posting: prefetched as files so the share sheet opens right on tap
  // (the browser forgets the tap if we download first).
  const FILES = {};
  const mobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function files(key, urls) {
    if (!FILES[key]) FILES[key] = Promise.all(urls.slice(0, 10).map(async (u, i) => {
      const b = await (await fetch(u)).blob();
      const ext = /png/.test(b.type) ? 'png' : /webp/.test(b.type) ? 'webp' : 'jpg';
      return new File([b], `imot-${i + 1}.${ext}`, { type: b.type || 'image/jpeg' });
    })).catch(e => { delete FILES[key]; throw e; });
    return FILES[key];
  }
  function canShareFiles(fs) { try { return mobile() && !!navigator.canShare && navigator.canShare({ files: fs }); } catch (_) { return false; } }
  async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch (_) { return false; } }
  // 'shared' | 'cancel' | 'nofiles'
  async function shareAll(fs, text) {
    const c = copy(text);
    if (!canShareFiles(fs)) { await c; return 'nofiles'; }
    try { await navigator.share({ files: fs, text }); await c; return 'shared'; }
    catch (e) { await c; return e && e.name === 'AbortError' ? 'cancel' : 'nofiles'; }
  }
  async function saveAll(fs) {
    for (const f of fs) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); await new Promise(r => setTimeout(r, 300)); }
  }
  const loadZip = () => window.JSZip ? Promise.resolve() : new Promise((ok, no) => { const x = document.createElement('script'); x.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; x.onload = ok; x.onerror = no; document.head.appendChild(x); });
  async function zipAll(fs, name) {
    try { await loadZip(); } catch (_) { return saveAll(fs); }
    const z = new JSZip(); fs.forEach(f => z.file(f.name, f));
    const b = await z.generateAsync({ type: 'blob' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (name || 'snimki') + '.zip'; document.body.append(a); a.click(); a.remove();
  }
  return { ALL, areas, areaOf, hubOf, where, label, NET, detect, href, forProperty, langs, langLabel, postMaps, split, ddmm, files, mobile, canShareFiles, shareAll, saveAll, zipAll, copy };
})();
