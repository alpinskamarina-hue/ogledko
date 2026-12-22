// Огледко: продвижение объекта в группах FB/Telegram — один модуль для Pro (/app/) и Owner (/owner/app/).
// Пазар (в България / в чужбина / навсякъде) и държави → план на сегодня (по одной группе) → весь каталог (страна → город) → «через админа».
// Тексты интерфейса на болгарском в <span>: их переводит словарь assets/i18n.js. Макети: ds/mock-promo-flow.html, ds/mock-groups-match.html.
// Таблицы: social_groups (082 place_id, broker_access/owner_access), social_posts, properties.promo_aud и group_asks (085),
// properties.promo_market и social_groups.types/segment (111); държавите са от geo_places.
window.OGPR = (() => {
  let H = null;
  const S = { view: null, pid: null, q: null, f: 'all', hid: false, edit: {}, asks: null, busy: null, open: {}, today: {}, todayAt: 0, langs: null };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sp = (t) => `<span>${esc(t)}</span>`;
  const raw = (t) => `<span data-noi18n>${esc(t)}</span>`;
  const num = (n) => Number(n || 0).toLocaleString('bg-BG');

  // ---------- audiences ----------
  // in: people living in Bulgaria; out: people living abroad (place tree of 082_groups_world.sql).
  const AUD = {
    city: { f: '📍', l: 'и областта' }, bg: { f: '🇧🇬', l: 'Цяла България' },
    ru: { f: '💬', l: 'Рускоговорящи в България' }, exp: { f: '🌍', l: 'Чужденци в България' },
  };
  const IN = Object.keys(AUD);
  // Countries come from the catalog (geo_places); these four are the fallback while it loads or if it fails.
  const PL = { de: { f: '🇩🇪', l: 'Германия' }, gb: { f: '🇬🇧', l: 'Великобритания' }, il: { f: '🇮🇱', l: 'Израел' }, fr: { f: '🇫🇷', l: 'Франция' } };
  let CO = ['de', 'gb', 'il', 'fr'];
  async function loadPlaces() {
    try {
      const { data } = await H.sb.from('geo_places').select('id,kind,name_bg,name_ru,name_en,flag,sort').in('kind', ['country', 'city']).order('sort').limit(1000);
      const xs = (data || []).filter((x) => OGG.ctry({ place_id: x.id }) !== 'bg'); if (!xs.length) return;
      const tr = {};
      for (const x of xs) { PL[x.id] = { f: x.flag || '✈', l: x.name_bg }; tr[x.name_bg] = [x.name_ru, x.name_en]; }
      CO = xs.filter((x) => x.kind === 'country').map((x) => x.id);
      if (window.OG_ADD) OG_ADD(tr);
    } catch (_) {}
  }
  const ctry = (g) => g.place_id ? OGG.ctry(g) : g.country === 'DE' ? 'de' : 'bg';
  function audOf(g) {
    const c = ctry(g), l = OGG.langs(g);
    if (c !== 'bg') return c;
    const foreign = OGG.abroad(g) || (l.length && !l.includes('bg'));
    if (foreign) return l.includes('ru') && !l.includes('en') && !l.includes('de') ? 'ru' : 'exp';
    return g.city || (g.area && g.area !== OGG.ALL) ? 'city' : 'bg';
  }
  const cname = (c) => PL[c] ? sp(PL[c].l) : raw(c.toUpperCase());
  const sea = (p) => !!OGG.areaOf(p.city);
  const sale = (p) => p.deal !== 'Наем';

  // ---------- market: in Bulgaria / abroad / everywhere ----------
  // properties.promo_market = the person's choice (null = Rada's), promo_aud = audiences in Bulgaria + countries.
  const recM = (p) => sea(p) && sale(p) && [null, 'flat', 'house'].includes(OGG.typeOf(p)) ? 'all' : 'bg';
  const savedAud = (p) => Array.isArray(p.promo_aud) && p.promo_aud.length ? p.promo_aud : null;
  function selM(p) {
    if (['bg', 'out', 'all'].includes(p.promo_market)) return p.promo_market;
    const a = savedAud(p); if (!a) return recM(p); // a choice made before 111: read the market from the audiences
    const i = a.some((k) => IN.includes(k)), o = a.some((k) => !IN.includes(k));
    return i && o ? 'all' : o ? 'out' : 'bg';
  }
  // Suitable groups per country, for the chips and the default choice.
  function perCountry(p) { const n = {}; for (const g of all(p)) { const c = ctry(g); if (c !== 'bg') n[c] = (n[c] || 0) + 1; } return n; }
  function defC(p) {
    const n = perCountry(p), a = (sea(p) ? ['de', 'gb', 'il'] : ['de', 'gb']).filter((c) => n[c]);
    return a.length ? a : Object.keys(n).sort((x, y) => n[y] - n[x]).slice(0, 3);
  }
  const selC = (p) => p.promo_market || savedAud(p) ? (p.promo_aud || []).filter((k) => !IN.includes(k)) : defC(p);
  const selIn = (p) => { const a = (savedAud(p) || []).filter((k) => IN.includes(k)); return a.length ? a : IN; };
  const selAud = (p) => { const m = selM(p); return (m === 'out' ? [] : selIn(p)).concat(m === 'bg' ? [] : selC(p)); };
  async function saveM(p, market, ins, cs) {
    const prev = { promo_market: p.promo_market, promo_aud: p.promo_aud }, o = { promo_market: market, promo_aud: ins.concat(cs) };
    Object.assign(p, o); H.rerender();
    if (!await H.saveAud(p, o)) { Object.assign(p, prev); H.rerender(); }
  }

  // ---------- groups of a listing, with status ----------
  const asks = () => S.asks || {};
  function lt(g) { const a = asks()[g.id], x = OGG.light(g, H.owner); if (x === 'y' && a && a.status === 'allowed') return 'g'; if (x === 'y' && a && a.status === 'refused') return 'r'; return x; }
  function all(p) {
    const L = H.list() || [], o = { owner: H.owner }, seen = {};
    return OGG.forProperty(L, p, o).concat(OGG.forProperty(L, p, Object.assign({ abroad: true }, o))).filter((g) => !seen[g.id] && (seen[g.id] = 1));
  }
  // What this listing got from the group in 90 days: v = visitors, l = leads (113_group_results.sql; without it only the views).
  function got(p, g) {
    const r = S.res && S.res[g.id], m = r && r.mine && r.mine[p.id], v = (H.views(p.id) || {})[OGG.src(g)] || 0;
    return S.res ? { v: m ? m.v : 0, l: m ? m.l : 0 } : { v, l: 0 };
  }
  // A post is repeated only where it worked for this listing: a lead, or at least WIN visitors. Without the numbers every group may repeat.
  const WIN = 5;
  const worked = (p, g) => { if (!S.res || g.own) return true; const m = got(p, g); return m.l > 0 || m.v >= WIN; };
  // Nobody has posted there from Ogledko in 90 days.
  const isNew = (g) => !!S.res && !g.own && !(S.res[g.id] && S.res[g.id].posts);
  function st(p, g) {
    const k = p.id + '|' + g.id, at = H.posts()[k], x = (H.state() || {})[k];
    if (x && x.st === 'rejected') return 'rej';
    if (at && Date.now() - new Date(at) <= OGG.days(g) * 864e5) return 'done';
    if (!at && x && x.st === 'pending') return 'pend';
    if (at) return worked(p, g) ? 'due' : 'old';
    return x && x.st === 'opened' ? 'open' : 'todo';
  }
  // Groups the plan skips: a high risk of a ban, two or more rejects from other users, a price the listing lacks.
  const risky = (g) => g.risk === 'high' || ((H.rej() || {})[g.id] || 0) >= 2;
  const blocked = (p, g) => g.price_req && (p.price == null || p.price === '');
  function items(p, every) {
    const sel = new Set(selAud(p));
    return all(p).map((g) => ({ g, a: audOf(g), lt: lt(g), st: st(p, g) })).filter((x) => x.lt !== 'r' && (every || sel.has(x.a)));
  }
  // ---------- score 0-100: how well a group fits the listing ----------
  // place 30, about such property 30, size and activity 15, results 25, minus up to 30 for rejects and a risk of a ban.
  const REC = 14, MIN = 35, FRESH = 3; // recommended groups per listing, the lowest score that gets there, places for untried groups
  const SEEK = { flat: 'тук търсят апартаменти', house: 'тук търсят къщи', plot: 'тук търсят парцели', com: 'тук търсят офиси и магазини', park: 'тук търсят гаражи' };
  const live = (g) => g.activity == null || (g.activity_at && Date.now() - new Date(g.activity_at) > 90 * 864e5) ? null : g.activity;
  const ALIVE = ['затихнала група', 'пишат рядко', 'активна група', 'много активна група'];
  function score(p, g) {
    const bg = ctry(g) === 'bg', t = OGG.typeOf(p), m = g.members || 0, me = got(p, g), v = me.v;
    const area = g.area && g.area !== OGG.ALL, typed = !!(t && Array.isArray(g.types) && g.types.includes(t)), own = !!g.own;
    const [place, where] = g.city ? (g.city === p.city ? [30, 'градът на имота'] : [22, 'най-близкият голям град']) : area ? [bg ? 18 : 30, 'областта на имота']
      : bg ? [12, 'цяла България'] : [g.kind === 're' ? 22 : 12, 'живеят в чужбина'];
    const fit = typed || g.segment ? 30 : g.kind === 're' || own ? 22 : g.kind === 'flea' ? 8 : 14;
    // Activity (114_group_facts.sql) weighs more than size. Unknown = judged by the size, at most as an active group.
    const big = m ? Math.min(1, Math.max(0, Math.log10(m / 300) / Math.log10(100000 / 300))) : 0.33, act = live(g);
    const size = Math.round(15 * (0.4 * big + 0.6 * (act == null ? Math.min(big, 0.67) : act / 3)));
    // Results of all users in 90 days: visitors per post, a lead counts as 25 visitors. No posts yet = an average mark that fades as posts come.
    const posted = H.posts()[p.id + '|' + g.id] ? 1 : 0, all = S.res ? S.res[g.id] || { posts: 0, views: 0, leads: 0 } : null;
    const res = Math.round(25 * Math.min(1, ((all ? all.views + 25 * all.leads : v) + 36) / ((all ? all.posts : posted) + 3) / 24));
    const rej = (H.rej() || {})[g.id] || 0, risk = own ? 0 : -Math.min(30, rej * 10 + (g.risk === 'high' ? 30 : g.risk === 'mid' ? 8 : 0));
    const n = me.l ? [me.l, me.l === 1 ? 'заявка за този имот' : 'заявки за този имот'] : all && all.leads >= 2 ? [all.leads, 'заявки за 90 дни'] : v ? [v, 'прегледа'] : null;
    const why = n ? null : typed ? SEEK[t] : g.segment === 'high' ? 'за скъпи имоти' : g.segment === 'low' ? 'за изгодни имоти' : g.kind === 're' || own ? 'група за имоти' : g.kind === 'flea' ? 'обяви за всичко' : act === 3 ? ALIVE[3] : m >= 20000 ? 'голяма общност' : 'общност';
    return { sum: Math.max(0, Math.min(100, place + fit + size + res + risk)), where, why, n, v, l: me.l, all, rej, posted,
      parts: [['Място', place, 30], ['Подходящ имот', fit, 30], ['Размер и активност', size, 15], ['Резултат', res, 25]].concat(risk ? [['Риск и откази', risk, 30]] : []) };
  }
  const reason = (s) => `${sp(s.where)} · ${s.trial ? sp('нова група, пробваме') : s.why ? sp(s.why) : `${raw(String(s.n[0]))} ${sp(s.n[1])}`}`;
  // Recommended groups: up to 14 that may be posted to, best first. Groups with a live post of this listing keep their place (up to 9),
  // so the progress does not jump; "everywhere" keeps about 8 groups in Bulgaria and 6 abroad.
  function rec(p) {
    const L = items(p).filter((x) => x.lt === 'g' && x.st !== 'rej' && !risky(x.g) && !blocked(p, x.g) && (live(x.g) !== 0 || ['done', 'pend'].includes(x.st))).map((x) => Object.assign(x, { s: score(p, x.g) }))
      .sort((a, b) => b.s.sum - a.s.sum || (b.g.members || 0) - (a.g.members || 0));
    const used = (x) => x.st === 'done' || x.st === 'pend', out = L.filter(used).slice(0, 9), left = L.filter((x) => !used(x) && x.st !== 'old' && x.s.sum >= MIN), abroad = (x) => ctry(x.g) !== 'bg';
    if (selM(p) === 'all') for (const x of left) { const f = abroad(x); if (out.length < REC && out.filter((y) => abroad(y) === f).length < (f ? 6 : 8)) out.push(x); }
    for (const x of left) if (out.length < REC && !out.includes(x)) out.push(x);
    // Keep FRESH places for groups nobody has tried, so that proven groups do not close the list for ever.
    const fr = (x) => !used(x) && isNew(x.g);
    for (const x of left.filter((y) => fr(y) && !out.includes(y))) {
      if (out.filter(fr).length >= FRESH) break;
      let i = -1; out.forEach((y, k) => { if (!used(y) && y.st !== 'open' && !fr(y) && abroad(y) === abroad(x) && (i < 0 || y.s.sum <= out[i].s.sum)) i = k; });
      if (i >= 0) out[i] = x;
    }
    return out.sort((a, b) => b.s.sum - a.s.sum || (b.g.members || 0) - (a.g.members || 0));
  }
  // Why a group is closed until tomorrow: my own post today, a colleague's, or the limit shared by all users.
  function full(g) {
    if (g.own && !g.daily_max) return null; // our own channel
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const mine = (o, f) => { for (const k in o || {}) if (k.endsWith('|' + g.id) && f(o[k])) return true; return false; };
    if (mine(H.posts(), (at) => new Date(at) >= t0) || mine(H.state(), (x) => x.st === 'pending' && new Date(x.at) >= t0)) return 'me';
    const x = S.today[g.id]; if (!x) return null;
    return x.team ? 'team' : x.n >= OGG.quota(g) ? 'all' : null;
  }
  const FULL = { me: 'Днес вече публикувахте тук', team: 'Днес тук публикува ваш колега', all: 'Днес тук вече има достатъчно обяви от Огледко' };
  // The plan for one listing: recommended groups not posted yet (or due again), best score first. plan = can go today, later = wait for tomorrow.
  const plan = (p) => trial(queue(p).filter((x) => !full(x.g)));
  const later = (p) => queue(p).filter((x) => full(x.g));
  // Today, tomorrow and after: tomorrow starts with the groups that were full today.
  function byDays(p) { const a = plan(p), n = left(), rest = later(p).concat(a.slice(n)); return { now: a.slice(0, n), tom: rest.slice(0, pace().max), rest: rest.slice(pace().max) }; }
  // One place of five goes to a group nobody has tried yet: when a day has none, its last place of the same market is given to one.
  function trial(L) {
    const L2 = L.slice(), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const P0 = H.posts(), had = Object.keys(P0).some((k) => { const id = k.split('|')[1], r = S.res && S.res[id]; return new Date(P0[k]) >= t0 && S.res && (!r || r.posts <= 1); });
    for (let i = 0, n = left() || pace().max; i < L2.length; i += n, n = pace().max) {
      const day = L2.slice(i, i + n); let x = day.find((y) => isNew(y.g));
      if (!x && !(i === 0 && left() && had)) {
        const last = i + day.length - 1, same = (y) => (ctry(y.g) === 'bg') === (ctry(L2[last].g) === 'bg');
        const rest = L2.slice(last + 1).filter((y) => isNew(y.g)); x = rest.find(same) || rest[0];
        if (x) { L2.splice(L2.indexOf(x), 1); L2.splice(last, 0, x); }
      }
      if (x) x.s = Object.assign({}, x.s, { trial: true });
    }
    return L2;
  }
  function queue(p) {
    const O = { open: 0, todo: 1, due: 1 }, L = rec(p).filter((x) => x.st in O).sort((a, b) => O[a.st] - O[b.st]); // the sort is stable: the score order stays
    if (selM(p) !== 'all') return L;
    // Everywhere: of every five posts three go to Bulgaria and two abroad, while both have groups left.
    const i = L.filter((x) => ctry(x.g) === 'bg'), o = L.filter((x) => ctry(x.g) !== 'bg'), out = [];
    while (i.length || o.length) for (const s of 'iioio') { const x = (s === 'i' ? i : o).shift() || (s === 'i' ? o : i).shift(); if (x) out.push(x); }
    return out;
  }
  // Groups of the chosen market that do not fit the listing, by reason: { why: [groups] }.
  function offs(p) {
    const m = selM(p), cs = selC(p), by = {};
    for (const g of H.list() || []) {
      if (!g.enabled || g.alive === false) continue;
      const c = ctry(g); if (c === 'bg' ? m === 'out' : m === 'bg' || !cs.includes(c)) continue;
      const w = OGG.whyNot(g, p, H.owner); if (w) (by[w] = by[w] || []).push(g);
    }
    return Object.entries(by).sort((a, b) => b[1].length - a[1].length);
  }
  function prog(p) {
    const xs = items(p);
    if (!xs.length) return null;
    // progress counts the recommended groups; without them (all through admins) every suitable one. all = suitable groups.
    const r = rec(p), base = r.length ? r : xs, c = (s) => base.filter((x) => x.st === s).length;
    const old = r.length ? 0 : c('old'); // everything is posted and nothing is worth repeating: still published
    return { n: base.length, rec: r.length, all: xs.length, done: c('done') + old, pend: c('pend'), due: c('due'), adm: xs.filter((x) => x.lt === 'y').length, plan: plan(p).length, later: later(p).length, todo: base.length - c('done') - old - c('pend') };
  }
  const pace = () => OGG.pace(H.posts(), H.state());
  const left = () => Math.max(0, pace().max - pace().today);

  // ---------- data ----------
  async function loadAsks() {
    if (S.asks) return;
    S.asks = {};
    await Promise.all([loadPlaces(), loadToday(60), loadLangs(), loadRes()]);
    try { const { data } = await H.sb.from('group_asks').select('group_id,status,at'); for (const x of data || []) S.asks[x.group_id] = x; } catch (_) {}
  }
  // Languages in which buyers opened my listings on the portal in 90 days (088_portal_mine.sql).
  async function loadLangs() { try { const { data } = await H.sb.rpc('portal_mine', { days: 90 }); S.langs = Array.isArray(data) ? data : null; } catch (_) {} }
  // What every group brought all users in 90 days, only numbers (113_group_results.sql). null = no numbers, the old rules work.
  async function loadRes() { try { const { data, error } = await H.sb.rpc('group_results'); if (!error && Array.isArray(data)) { S.res = {}; for (const x of data) S.res[x.group_id] = x; } } catch (_) {} }
  // Posts of all users today; read again when older than `age` seconds. True when the numbers were refreshed.
  async function loadToday(age) {
    if (Date.now() - S.todayAt < age * 1000) return false;
    S.todayAt = Date.now();
    try { const { data, error } = await H.sb.rpc('group_today'); if (error || !Array.isArray(data)) return false; S.today = {}; for (const x of data) S.today[x.group_id] = x; return true; } catch (_) { return false; }
  }
  // A group may fill up while the person is posting elsewhere: take it out of the queue.
  function prune() {
    const q = S.q; if (!q || q.single) return;
    const gs = H.list() || [], was = q.list.length;
    q.list = q.list.filter((it, i) => { if (i < q.i || (i === q.i && q.opened)) return true; const g = gs.find((x) => x.id === it.gid), f = g && full(g); return !f || f === 'me'; });
    if (q.list.length < was) H.toast('Групата се напълни за днес, оставяме я за утре.');
  }
  async function setAsk(gid, status) {
    const row = { owner_id: H.uid(), group_id: gid, status, at: new Date().toISOString() };
    const { error } = await H.sb.from('group_asks').upsert(row, { onConflict: 'owner_id,group_id' });
    if (error) { H.toast('Грешка: ' + error.message); return false; }
    S.asks[gid] = row; return true;
  }

  // ---------- UI pieces ----------
  const CSS = `.opr .ocd{background:var(--surface,#fff);border:1px solid var(--line);border-radius:16px;padding:12px;margin:10px 0 0}
.opr .ocap{font:800 11px Manrope,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin:18px 2px 4px}
.opr .orw{display:flex;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}.opr .orw:first-child{border-top:0}
.opr .orw .otx{flex:1;min-width:0}.opr .orw .otx b{display:block;font-size:15px;overflow-wrap:anywhere}.opr .orw .otx small{display:block;font-size:12.5px;color:var(--mute);margin-top:2px;line-height:1.35}
.opr .odot{width:10px;height:10px;border-radius:50%;flex:none;background:var(--line-strong,#ccc)}.opr .odot.g{background:var(--ok)}.opr .odot.y{background:var(--warn)}.opr .odot.d{background:var(--ok);box-shadow:0 0 0 3px color-mix(in srgb,var(--ok) 25%,transparent)}
.opr .oic{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;font:800 13px Manrope,sans-serif;color:#fff;flex:none;background:var(--ink)}.opr .oic.fb,.opr .oic.mp{background:#1877f2}.opr .oic.tg{background:#2aabee}
.opr .oic.og{background:var(--brand-fill)}.opr .oic.alo{background:#f39200;font-size:11px}
.opr .oflag{font-size:22px;line-height:1;width:30px;text-align:center;flex:none}
.opr input.osw{appearance:none;-webkit-appearance:none;display:block;width:44px;height:26px;min-height:0;border-radius:99px;background:var(--line-strong,#ccc);position:relative;flex:none;cursor:pointer;border:0;margin:0;padding:0;box-shadow:none;transition:none}
.opr input.osw::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .15s}.opr input.osw:checked{background:var(--brand-fill)}.opr input.osw:checked::after{left:21px}
.opr .orada{display:flex;gap:10px;align-items:flex-start;background:var(--brand-soft,#fbe7ea);border-radius:14px;padding:10px 12px;margin:10px 0 0;font-size:14px;line-height:1.45}
.opr .orada i{width:28px;height:28px;border-radius:50%;background:var(--brand-fill);color:#fff;font:800 12px Manrope;display:grid;place-items:center;font-style:normal;flex:none}
.opr .obar{height:6px;border-radius:9px;background:var(--line);overflow:hidden;margin:8px 0 4px;display:flex}.opr .obar i{display:block;height:100%}.opr .obar .g{background:var(--ok)}.opr .obar .y{background:var(--warn)}
.opr .osteps{display:flex;gap:4px;margin:8px 0 2px}.opr .osteps i{flex:1;height:5px;border-radius:9px;background:var(--line)}.opr .osteps i.d{background:var(--ok)}.opr .osteps i.c{background:var(--brand-fill)}
.opr .ochips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 4px}.opr .ochips button{font:700 13px Manrope,sans-serif;padding:7px 11px;border-radius:99px;border:1px solid var(--line-strong);background:var(--surface,#fff);color:var(--ink);cursor:pointer;min-height:36px}.opr .ochips button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.opr .otree{display:flex;justify-content:space-between;gap:8px;font-weight:800;font-size:14px;margin:16px 2px 0}.opr .otree span.n{color:var(--mute);font-weight:600}
.opr .otag{font-size:12px;font-weight:800;padding:3px 9px;border-radius:99px;white-space:nowrap;border:1px solid currentColor}.opr .otag.ok{color:var(--ok)}.opr .otag.w{color:var(--warn)}.opr .otag.k{color:var(--mute)}
.opr textarea{width:100%;min-height:170px;margin-top:8px;box-sizing:border-box;font:14px/1.45 Manrope,system-ui,sans-serif;border:1px solid var(--line-strong);border-radius:12px;padding:10px;background:var(--bg);color:var(--ink)}
.opr .oacts{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.opr .oacts>button{flex:1 1 140px}.opr .oacts>button.w{flex:1 1 100%}
.opr .s{font-size:13px;color:var(--mute);line-height:1.45}.opr h1{margin:6px 0 4px}.opr .bk{margin-bottom:4px}
.opr .link{background:none;border:0;padding:0;color:var(--brand);font:inherit;font-weight:700;cursor:pointer;text-decoration:underline}
.opr details>summary{cursor:pointer;font-size:13px;color:var(--mute)}.opr .olock{opacity:.6}
.opr .omk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:10px}.opr .omk button{display:block;text-align:center;white-space:normal;background:var(--bg);color:var(--ink);border:1px solid var(--line-strong);border-radius:12px;padding:9px 4px;min-height:60px;font:700 14px/1.25 Manrope,sans-serif;cursor:pointer}
.opr .omk small{display:block;font-weight:500;font-size:12.5px;color:var(--mute);margin-top:2px}.opr .omk .on{background:var(--brand-fill);border-color:var(--brand-fill);color:#fff}.opr .omk .on small{color:#fff}
.opr .octs{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.opr .octs button{font:700 14px Manrope,sans-serif;padding:0 12px;min-height:44px;border-radius:99px;border:1px solid var(--line-strong);background:var(--surface,#fff);color:var(--ink);cursor:pointer}
.opr .octs .on{background:var(--ink);color:var(--bg);border-color:var(--ink)}.opr .octs [disabled]{color:var(--mute);border-style:dashed;font-weight:500;cursor:default}
.opr .otp2{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.opr .omk button:focus-visible,.opr .octs button:focus-visible,.opr .link:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.opr .oscr{border-top:1px solid var(--line);padding:10px 0}.opr .oscr:first-child{border-top:0}.opr .oscr>summary{display:flex;gap:10px;align-items:center;list-style:none;color:inherit;min-height:44px}.opr .oscr>summary::-webkit-details-marker{display:none}
.opr .oscr .otx{flex:1;min-width:0}.opr .oscr .otx b{display:block;font-size:15px;overflow-wrap:anywhere}.opr .oscr .otx small{display:block;font-size:12.5px;color:var(--mute);margin-top:2px;line-height:1.35}
.opr .oscr>summary:focus-visible{outline:2px solid var(--focus);outline-offset:2px;border-radius:8px}.opr .osum{font:700 17px Unbounded,Manrope,sans-serif;min-width:30px;text-align:right;color:var(--ink)}
.opr .obrk{display:grid;grid-template-columns:auto 1fr 28px;gap:6px 10px;align-items:center;font-size:13px;margin:10px 0 8px}.opr .obrk i{display:block;height:6px;border-radius:9px;background:var(--line);overflow:hidden}.opr .obrk u{display:block;height:100%;background:var(--ok)}.opr .obrk u.neg{background:var(--danger)}.opr .obrk em{font-style:normal;font-weight:700;text-align:right}
.opr .okpi{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.opr .okpi div{background:var(--bg);border-radius:12px;padding:8px 4px;text-align:center}.opr .okpi b{display:block;font:700 19px Unbounded,Manrope,sans-serif}.opr .okpi span{font-size:12px;color:var(--mute)}`;
  function css() { if (document.getElementById('opr-css')) return; const s = document.createElement('style'); s.id = 'opr-css'; s.textContent = CSS; document.head.append(s); }
  const B = (k) => (H && H.btn && H.btn[k]) || (k === 'pri' ? 'pri' : 'sec');
  const net = (g) => `<span class="oic ${esc(g.network)}" data-noi18n>${esc((OGG.NET[g.network] || OGG.NET.other)[1])}</span>`;
  const gname = (g) => raw(g.name || g.url);
  const flag = (k) => ((AUD[k] || PL[k] || {}).f) || '✈';

  function radaText(p) {
    if (!sale(p)) return 'Наем търсят хората, които вече са тук. Предлагам да търсим в България.';
    const t = OGG.typeOf(p);
    if (t === 'plot') return 'Парцели купуват най-вече местните. Предлагам да търсим в България.';
    if (recM(p) === 'all') return t === 'house' ? 'Къщи на морето купуват и местни, и чужденци. Предлагам да търсим навсякъде.' : 'Апартаменти на морето купуват и местни, и чужденци. Предлагам да търсим навсякъде.';
    return 'Купувачите за такъв имот са най-вече тук. Предлагам да търсим в България.';
  }
  // Buyers open my listings in this city on the portal in some language: offer the country, if it has suitable groups and is not chosen.
  const LC = { en: 'gb', he: 'il', cs: 'cz', el: 'gr', sv: 'se', da: 'dk', et: 'ee' }, MIN_VIEWS = 5;
  function hint(p, m, cs, n) {
    if (m === 'bg' || !S.langs) return '';
    const sum = {};
    for (const x of S.langs) { const q = H.prop(x.property_id); if (q && q.city === p.city && q.deal === p.deal) for (const l in x.langs || {}) sum[l] = (sum[l] || 0) + x.langs[l]; }
    const best = Object.entries(sum).map(([l, v]) => [LC[l] || l, v, l]).filter(([c, v, l]) => !['bg', 'ru', '?'].includes(l) && v >= MIN_VIEWS && n[c] && !cs.includes(c)).sort((a, b) => b[1] - a[1])[0];
    return best ? `<div class="s" style="margin-top:10px">${sp('Обявите ви в този град гледат в портала и на')} ${raw(best[2].toUpperCase())} (${raw(String(best[1]))}). <button class="link" data-opr-c="${esc(best[0])}" data-opr-p="${esc(p.id)}">${sp('Добави:')} ${cname(best[0])}</button></div>` : '';
  }
  const MK = { bg: ['В България', 'всички, които са тук', 'Търсим в България'], out: ['В чужбина', 'по държави', 'Търсим в чужбина'], all: ['Навсякъде', 'и тук, и там', 'Търсим навсякъде'] };
  // Where we look for buyers: three buttons and the countries; one line once the person has chosen.
  function market(p) {
    const m = selM(p), cs = selC(p), id = esc(p.id), open = S.open[p.id] ?? !p.promo_market;
    const lost = m === 'out' ? [] : IN.filter((k) => !selIn(p).includes(k));
    if (!open) return `<div class="ocd"><div class="otp2"><b style="font-size:16px">${sp(MK[m][2])}</b><button class="link" data-opr-open="1" data-opr-p="${id}">${sp('Промени')}</button></div>${m === 'bg' ? '' : `<div class="s">${cs.map(cname).join(', ') || sp('Не са избрани държави')}</div>`}</div>`;
    const r = recM(p), n = perCountry(p), known = CO.concat(Object.keys(n).filter((c) => !CO.includes(c)));
    const chips = known.filter((c) => n[c]).map((c) => { const on = cs.includes(c); return `<button class="${on ? 'on' : ''}" aria-pressed="${on}" data-opr-c="${esc(c)}" data-opr-p="${id}">${flag(c)} ${cname(c)} ${on ? '✓' : n[c]}</button>`; })
      .concat(known.filter((c) => !n[c]).slice(0, 4).map((c) => `<button disabled>${flag(c)} <span>${cname(c)}: ${sp('още няма групи')}</span></button>`));
    return `<div class="ocd"><b style="font-size:16px">${sp(sale(p) ? 'Къде търсим купувач' : 'Къде търсим наемател')}</b>
 <div class="omk">${Object.keys(MK).map((k) => `<button class="${m === k ? 'on' : ''}" aria-pressed="${m === k}" data-opr-m="${k}" data-opr-p="${id}">${sp(MK[k][0])}<small>${sp(MK[k][1])}</small></button>`).join('')}</div>
 <div class="orada"><i>Р</i><div>${m === r ? '' : sp('Вие избрахте друго.') + ' '}${sp(radaText(p))}${m === r ? '' : ` <button class="link" data-opr-m="${r}" data-opr-p="${id}">${sp('Върни')}</button>`}</div></div>
 ${hint(p, m, cs, n)}${m === 'bg' ? '' : `<div class="s" style="margin-top:12px">${sp('Държави')}</div><div class="octs">${chips.join('')}</div>`}
 ${lost.length ? `<div class="s" style="margin-top:10px">${sp('Изключени в България:')} ${lost.map((k) => k === 'city' ? raw(p.city) : sp(AUD[k].l)).join(', ')} · <button class="link" data-opr-m="${m}" data-opr-p="${id}">${sp('Включи ги')}</button></div>` : ''}
 <button class="link" style="margin-top:10px;min-height:32px" data-opr-open="0" data-opr-p="${id}">${sp('Готово, скрий')}</button></div>`;
  }
  const none = (p) => selM(p) === 'out' ? 'В избраните държави няма групи за такъв имот. Добавете държава или търсете в България.' : 'За този имот още няма подходящи групи.';

  // Card on the promotion tab: the market, today's groups, one main button.
  function card(p) {
    css();
    const x = prog(p);
    if (!x) return `<div class="opr">${market(p)}<div class="ocd"><b>${sp('Групи във Facebook и Telegram')}</b><div class="s">${sp(none(p))}</div><div class="oacts"><button class="${B('sec')}" data-opr-v="all" data-opr-p="${p.id}">${sp('Кои не подходиха')}</button></div></div></div>`;
    const n = Math.min(left(), x.plan), W = (v) => Math.round(v / x.n * 100);
    const langs = new Set(); for (const it of plan(p).slice(0, n || 5)) langs.add(OGG.postLang(it.g));
    return `<div class="opr">${market(p)}<div class="ocd" style="border-color:var(--brand)">
 <div class="otp2"><b style="font-size:16px">${sp('Групи за днес')}</b>${n ? `<span class="s">≈ ${n * 2} ${sp('мин.')}</span>` : ''}</div>
 <div class="s">${n ? `${n} / ${x.n} ${sp('групи')}${langs.size ? ' · ' + raw([...langs].map((l) => l.toUpperCase()).join(', ')) : ''}` : x.plan ? sp('Достатъчно за днес. Продължете утре: така Facebook не блокира профила.') : x.later ? sp('За днес групите са заети. Продължаваме утре.') : x.rec && x.done + x.pend >= x.n ? sp('Всички препоръчани групи са готови. Ще повторим само там, където обявата е сработила.') : sp('Няма свободни групи днес. Добавете държави или пишете на админите.')}</div>
 <div class="obar"><i class="g" style="width:${W(x.done)}%"></i><i class="y" style="width:${W(x.pend)}%"></i></div>
 <div class="s">${x.done} ${sp('публикувано')}${x.pend ? ` · ${x.pend} ${sp('чакат одобрение')}` : ''}${x.due ? ` · ${x.due} ${sp('за повторение')}` : ''} · ${x.plan + x.later} ${sp('предстоят')}</div>
 ${x.later ? `<div class="s">${x.later} ${sp('чакат за утре: днес там вече има обяви от Огледко')}</div>` : ''}
 <div class="oacts">${n ? `<button class="${B('pri')} w" data-opr-run="${p.id}"><span>${sp('Започни:')} ${n} ${sp('групи')}</span></button>` : x.plan ? `<button class="${B('sec')} w" data-opr-run="${p.id}" data-opr-force>${sp('Продължи въпреки това')}</button>` : ''}
 <button class="${B('sec')} w" data-opr-v="${x.rec ? 'rec' : 'all'}" data-opr-p="${p.id}"><span>${sp(x.rec ? 'Препоръчани групи' : 'Подходящи групи')} · ${x.rec || x.all}</span></button></div></div>
 ${dayRow(p)}${adminRow(p)}${langRow(p)}</div>`;
  }
  function dayRow(p) {
    const d = byDays(p); if (!d.tom.length) return '';
    return `<div class="ocd"><div class="orw" data-opr-v="days" data-opr-p="${p.id}" style="cursor:pointer"><span class="odot"></span><div class="otx"><b>${sp('План по дни')}</b><small>${sp('Утре:')} ${d.tom.length}${d.rest.length ? ` · ${sp('после:')} ${d.rest.length}` : ''}</small></div><span class="s">›</span></div></div>`;
  }
  function vDays(p) {
    const d = byDays(p);
    const row = (x) => { const f = full(x.g); return `<div class="orw"><span class="oflag">${flag(ctry(x.g) === 'bg' ? 'bg' : ctry(x.g))}</span><div class="otx"><b>${gname(x.g)}</b><small>${reason(x.s)}</small>${f ? `<small style="color:var(--warn)">${sp(FULL[f])}</small>` : ''}</div><span class="otag k">${raw(OGG.postLang(x.g).toUpperCase())}</span></div>`; };
    const sec = (t, L, none) => L.length || none ? `<div class="otree"><span>${sp(t)}</span><span class="n">${L.length}</span></div><div class="ocd" style="margin-top:4px">${L.map(row).join('') || `<span class="s">${sp(none)}</span>`}</div>` : '';
    return `${back('Реклама')}<h1>${sp('План по дни')}</h1><p class="s" style="margin:0">${sp('До 5 групи на ден. В една група от Огледко излизат само няколко обяви на ден, за да не я дразним.')}</p>
 ${sec('Днес', d.now, pace().over ? 'Достатъчно за днес. Продължете утре: така Facebook не блокира профила.' : 'За днес групите са заети. Продължаваме утре.')}${sec('Утре', d.tom)}${sec('След това', d.rest)}`;
  }
  // Recommended groups with the score and its parts.
  function vRec(p) {
    const L = rec(p), d = byDays(p), old = items(p).filter((x) => x.st === 'old').length, tr = new Set(d.now.concat(d.tom).filter((x) => x.s.trial).map((x) => x.g.id));
    for (const x of L) if (tr.has(x.g.id)) x.s.trial = true;
    const has = (l, x) => l.some((y) => y.g.id === x.g.id), all = items(p).length;
    const row = (x) => {
      const g = x.g, s = x.s, f = full(g), now = has(d.now, x), tom = has(d.tom, x), can = ['todo', 'due', 'open'].includes(x.st);
      const tag = x.st === 'done' ? `<span class="otag ok">✓ ${raw(OGG.ddmm(H.posts()[p.id + '|' + g.id]))}</span>` : x.st === 'pend' ? '<span class="otag w">⏳</span>' : now ? `<span class="otag ok">${sp('днес')}</span>` : tom ? `<span class="otag k">${sp('утре')}</span>` : '';
      const note = [g.members ? `${raw(num(g.members))} ${sp('участници')}` : '', live(g) != null ? sp(ALIVE[live(g)]) : '', `${sp('Текст на')} ${raw(OGG.postLang(g).toUpperCase())}`, s.v ? `${raw(String(s.v))} ${sp('прегледа на този имот')}` : s.posted ? sp('още няма прегледи оттук') : '', s.rej ? `${sp('откази:')} ${raw(String(s.rej))}` : '', f ? sp(FULL[f]) : ''].filter(Boolean).join(' · ');
      const a = s.all, res = !a ? '' : a.posts ? `${sp('Всички обяви от Огледко за 90 дни:')} ${raw(String(a.posts))} · ${sp('прегледи:')} ${raw(String(a.views))} · ${sp('заявки:')} ${raw(String(a.leads))}` : sp('Тук още няма обяви от Огледко: оценка по средата.');
      return `<details class="oscr"><summary><span class="oflag">${flag(ctry(g))}</span><span class="otx"><b>${gname(g)}</b><small>${reason(s)}</small></span>${tag}<span class="osum" data-noi18n>${s.sum}</span></summary>
<div class="obrk">${s.parts.map(([l, v, mx]) => `${sp(l)}<i><u class="${v < 0 ? 'neg' : ''}" style="width:${Math.round(Math.abs(v) / mx * 100)}%"></u></i><em data-noi18n>${v < 0 ? '−' + -v : v}</em>`).join('')}</div>
${res ? `<div class="s" style="margin-bottom:4px">${res}</div>` : ''}<div class="s">${note}</div>${can && !f ? `<div class="oacts"><button class="${B('sec')}" data-opr-one="${g.id}">${sp(x.st === 'due' ? 'Вдигни отново' : 'Отвори')}</button></div>` : ''}</details>`;
    };
    const sec = (t, xs) => xs.length ? `<div class="otree"><span>${sp(t)}</span><span class="n">${xs.length}</span></div><div class="ocd" style="margin-top:4px">${xs.map(row).join('')}</div>` : '';
    return `${back('Реклама')}<h1 style="font-size:clamp(19px,6vw,28px)">${sp('Препоръчани групи')} · ${L.length}</h1><p class="s" style="margin:0">${sp('Оценката е до 100. Докоснете група, за да видите защо е тук.')}</p>
 ${sec('В България', L.filter((x) => ctry(x.g) === 'bg'))}${sec('В чужбина', L.filter((x) => ctry(x.g) !== 'bg'))}
 ${old ? `<div class="s" style="margin-top:12px">${sp('Без резултат за този имот:')} ${old}. ${sp('Там няма да повтаряме, на тяхно място дойдоха други групи.')}</div>` : ''}
 <div class="oacts" style="margin-top:14px"><button class="${B('sec')} w" data-opr-v="all" data-opr-p="${p.id}"><span>${sp('Всички подходящи групи')} · ${all}</span></button></div>`;
  }
  function langRow(p) {
    const L = needLangs(p), ok = L.filter((x) => x[1]).length;
    return L.length && ok < L.length ? `<div class="ocd"><div class="orw" data-opr-v="aud" data-opr-p="${p.id}" style="cursor:pointer"><span class="odot"></span><div class="otx"><b>${sp('Текстове на езика на групите')} · ${ok} / ${L.length}</b><small>${sp('Без превод публикуваме кратък текст по шаблон.')}</small></div><span class="s">›</span></div></div>` : '';
  }
  function adminRow(p) {
    const ys = items(p).filter((x) => x.lt === 'y'), w = ys.filter((x) => asks()[x.g.id] && asks()[x.g.id].status === 'asked').length;
    if (!ys.length) return '';
    return `<div class="ocd"><div class="orw" data-opr-v="adm" data-opr-p="${p.id}" style="cursor:pointer"><span class="odot y"></span><div class="otx"><b>${sp('Разрешение от админите')} · ${ys.length}</b><small>${w ? `${sp('Чакаме отговор:')} ${w}` : sp('В тези групи първо питате админа. Писмото е готово.')}</small></div><span class="s">›</span></div></div>`;
  }

  // ---------- screens ----------
  const back = (lbl) => `<button class="${H.backCls || 'back'} bk" data-opr-close>${H.icBack || '← '}${sp(lbl)}</button>`;
  function vAud(p) {
    const need = needLangs(p);
    return `${back('Реклама')}<h1>${sp('Текстове на езика на групите')}</h1>
 ${need.length ? `<div class="ocd">${need.map(([l, ok]) => `<div class="orw"><div class="otx"><b>${raw(l.toUpperCase())}</b><small>${sp(ok ? 'готово' : 'кратък текст по шаблон')}</small></div>${ok ? `<span class="otag ok">${sp('готово')}</span>` : S.busy === p.id + l ? `<span class="s">${sp('Превеждаме…')}</span>` : `<button class="${B('sec')}" data-opr-tr="${l}">${sp('Преведи описанието')}</button>`}</div>`).join('')}</div>` : ''}
 <div class="oacts" style="margin-top:14px"><button class="${B('pri')} w" data-opr-close>${sp('Готово')}</button></div>`;
  }
  // Languages the plan will post in, and whether the description is translated (bg/ru/en/de/fr/he).
  const needLangs = (p) => [...new Set((rec(p).length ? rec(p) : items(p)).map((x) => OGG.postLang(x.g)))].map((l) => [l, H.hasDesc(p, l)]);

  function placeLabel(g, p) {
    const c = ctry(g);
    if (c !== 'bg') { const id = g.place_id || c; return { key: id, t: `${flag(c)} ${cname(c)}${id !== c ? ' › ' + cname(id) : ' · ' + sp('цялата страна')}` }; }
    if (g.city) return { key: 'bg-' + g.city, t: `🇧🇬 ${sp('България')} › ${raw(g.city)}` };
    if (g.area && g.area !== OGG.ALL) return { key: 'bg-a-' + g.area, t: `🇧🇬 ${sp('България')} › ${raw(g.area)}` };
    return { key: 'bg', t: `🇧🇬 ${sp('Цяла България')}` };
  }
  const STL = { done: ['ok', 'Публикувано'], pend: ['w', 'Чака одобрение'], due: ['k', 'За повторение'], open: ['k', 'Отваряно'], rej: ['k', 'Отказано'], old: ['k', 'не сработи'] };
  function gRow(p, x) {
    const g = x.g, a = asks()[g.id], v = got(p, g).v, lg = OGG.langs(g);
    const sub = [x.rec ? `<b style="display:inline;font-size:inherit;color:var(--brand)">${sp('препоръчана')}</b>` : '', g.members ? raw(num(g.members)) : '', live(g) === 0 ? sp(ALIVE[0]) : '', lg.length ? raw(lg.map((l) => l.toUpperCase()).join(', ')) : g.lang ? `${raw(String(g.lang).toUpperCase())}: ${sp('публикуваме на английски')}` : '', x.lt === 'y' ? sp(a && a.status === 'asked' ? 'писахте на админа' : 'чрез админа') : '', v ? raw(String(v)) + ' ' + sp('прегледа') : '', ((H.rej() || {})[g.id] || 0) >= 2 ? '⚠ ' + sp('откази:') + ' ' + raw(String(H.rej()[g.id])) : '', blocked(p, g) ? sp('изисква цена') : '', x.lt === 'g' && ['todo', 'due', 'open'].includes(x.st) && full(g) ? sp(FULL[full(g)]) : ''].filter(Boolean);
    const right = x.st === 'done' ? `<span class="otag ok">✓ ${raw(OGG.ddmm(H.posts()[p.id + '|' + g.id]))}</span>`
      : x.lt === 'y' ? `<button class="${B('sec')}" data-opr-v="adm" data-opr-p="${p.id}">${sp(a && a.status === 'asked' ? 'Отговориха?' : 'Питай')}</button>`
      : x.st === 'pend' ? `<span class="otag w">⏳</span>` : full(g) ? `<span class="otag k">${sp('утре')}</span>` : `<button class="${B('sec')}" data-opr-one="${g.id}">${sp(x.st === 'due' || x.st === 'old' ? 'Вдигни отново' : 'Отвори')}</button>`;
    const rules = [g.rules ? `<div class="s" data-noi18n style="margin-top:4px">${esc(g.rules)}</div>` : '', ...(OGG.badges(g, H.owner) || []).map(([t, , vv]) => `<span class="otag k" style="display:inline-block;margin:4px 4px 0 0">${sp(t)}${vv ? ': ' + raw(vv) : ''}</span>`)].join('');
    return `<div class="orw"><span class="odot ${x.st === 'done' ? 'd' : x.lt}"></span>${net(g)}<div class="otx"><b>${gname(g)}</b><small>${sub.join(' · ')}${x.st !== 'todo' && x.st !== 'done' && STL[x.st] ? ' · ' + sp(STL[x.st][1]) : ''}</small>${rules ? `<details><summary>${sp('Правила на групата')}</summary>${rules}</details>` : ''}</div>${right}</div>`;
  }
  function vAll(p) {
    const ids = new Set(rec(p).map((x) => x.g.id)), on = items(p).map((x) => Object.assign(x, { s: score(p, x.g), rec: ids.has(x.g.id) })).sort((a, b) => b.rec - a.rec || b.s.sum - a.s.sum);
    const hidden = on.filter((x) => x.lt === 'g' && risky(x.g));
    const F = { all: () => true, todo: (x) => ['todo', 'due', 'open'].includes(x.st) && x.lt === 'g', adm: (x) => x.lt === 'y', done: (x) => ['done', 'pend', 'old'].includes(x.st), due: (x) => x.st === 'due' };
    const cnt = (k) => on.filter(F[k]).length;
    const list = on.filter(F[S.f] || F.all).filter((x) => S.hid || !(x.lt === 'g' && risky(x.g)) || x.st === 'done');
    const by = {}, ord = [];
    for (const x of list) { const pl = placeLabel(x.g, p); if (!by[pl.key]) { by[pl.key] = { t: pl.t, xs: [] }; ord.push(pl.key); } by[pl.key].xs.push(x); }
    const rank = (k) => k.startsWith('bg-' + (p.city || '§')) ? 0 : k.startsWith('bg-a-') ? 1 : k === 'bg' ? 2 : k.startsWith('bg') ? 3 : 4;
    ord.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    const chip = (k, l) => `<button class="${S.f === k ? 'on' : ''}" data-opr-f="${k}">${sp(l)}${k === 'all' ? ' · ' + on.length : cnt(k) ? ' · ' + cnt(k) : ''}</button>`;
    const off = items(p, true).length - on.length, no = offs(p), nNo = no.reduce((a, x) => a + x[1].length, 0);
    return `${back('Реклама')}<h1>${sp('Подходящи групи')} · ${on.length}</h1>
 <div class="ochips">${chip('all', 'Всички')}${chip('todo', 'Предстоят')}${chip('adm', 'Чрез админа')}${chip('done', 'Публикувано')}${cnt('due') ? chip('due', 'За повторение') : ''}</div>
 ${ord.map((k) => `<div class="otree"><span>${by[k].t}</span><span class="n">${by[k].xs.length}</span></div><div class="ocd" style="margin-top:4px">${by[k].xs.map((x) => gRow(p, x)).join('')}</div>`).join('') || `<div class="ocd"><span class="s">${sp(on.length ? 'Тук няма групи.' : none(p))}</span></div>`}
 ${hidden.length && !S.hid ? `<div class="s" style="margin-top:12px">${sp('Скрити: групи с висок риск от бан или с много откази.')} ${hidden.length} · <button class="link" data-opr-hid>${sp('Покажи')}</button></div>` : ''}
 ${nNo ? `<div class="ocd"><details ${S.no ? 'open' : ''} data-opr-no><summary><b>${sp('Не подходиха:')} ${nNo}</b></summary>${no.map(([w, gs]) => `<div class="orw"><div class="otx"><b>${sp(OGG.WHY[w])}</b>${w === 'broker' || w === 'owner' ? '' : `<small>${gs.slice(0, 6).map(gname).join(', ')}${gs.length > 6 ? ` ${sp('и още')} ${gs.length - 6}` : ''}</small>`}</div><span class="s">${gs.length}</span></div>`).join('')}</details></div>` : ''}
 ${off ? `<div class="s" style="margin-top:12px">${sp('Подходящи групи извън вашия избор:')} ${off} · <button class="link" data-opr-where="${p.id}">${sp('Къде търсим')}</button></div>` : ''}
 ${window.OGSG ? OGSG.html(p, { pri: B('pri'), sec: B('sec') }) : ''}`;
  }
  function vAdm(p) {
    const ys = items(p, true).filter((x) => x.lt === 'y' || (asks()[x.g.id] && ['allowed', 'refused'].includes(asks()[x.g.id].status))).sort((a, b) => score(p, b.g).sum - score(p, a.g).sum);
    const row = (x) => {
      const a = asks()[x.g.id], s = a ? a.status : '';
      const sub = s === 'asked' ? `${sp('Писахте')} ${raw(OGG.ddmm(a.at))} · ${sp('чакаме отговор')}` : s === 'allowed' ? `${sp('Админът разреши')} ${raw(OGG.ddmm(a.at))}` : s === 'refused' ? `${sp('Админът отказа')} ${raw(OGG.ddmm(a.at))}` : x.g.ads === 'paid' ? sp('За брокери е платено. Попитайте за цената.') : sp('Писмото още не е изпратено');
      const act = s === 'asked' ? `<div class="oacts" style="margin-top:6px"><button class="${B('pri')}" data-opr-ans="allowed" data-opr-g="${x.g.id}">${sp('Разрешиха')}</button><button class="${B('sec')}" data-opr-ans="refused" data-opr-g="${x.g.id}">${sp('Отказаха')}</button><button class="${B('sec')}" data-opr-ask="${x.g.id}">${sp('Пиши пак')}</button></div>`
        : s === 'allowed' ? `<span class="otag ok">${sp('в плана')}</span>` : s === 'refused' ? `<button class="${B('sec')}" data-opr-ans="" data-opr-g="${x.g.id}">${sp('Отначало')}</button>` : `<button class="${B('pri')}" data-opr-ask="${x.g.id}">${sp('Напиши')}</button>`;
      return `<div class="orw" style="flex-wrap:wrap"><span class="odot ${s === 'allowed' ? 'g' : 'y'}"></span>${net(x.g)}<div class="otx"><b>${gname(x.g)}</b><small>${flag(x.a)} ${raw(OGG.postLang(x.g).toUpperCase())} · ${sub}</small></div>${s === 'asked' ? '' : act}${s === 'asked' ? `<div style="flex:1 1 100%">${act}</div>` : ''}</div>`;
    };
    return `${back('Реклама')}<h1>${sp('Разрешение от админите')}</h1>
 <p class="s" style="margin:0 0 6px">${sp('В тези групи рекламата е само със съгласие на админа. Писмото е готово на езика на групата: изпратете го веднъж, отговорът важи за всичките ви имоти.')}</p>
 <div class="ocd">${ys.map(row).join('') || `<span class="s">${sp('Няма такива групи.')}</span>`}</div>
 <div class="s" style="margin-top:10px">${sp('„Разрешиха“: групата влиза в плана за деня. „Отказаха“: скриваме я при вас.')}</div>`;
  }

  // ---------- runner: one group at a time ----------
  // S.q = { list: [{pid, gid}], i, done, from }
  function build(pids, force) {
    const out = [], lim = force ? 5 : left();
    for (const pid of pids) { const p = H.prop(pid); if (!p) continue; for (const x of plan(p)) out.push({ pid, gid: x.g.id }); }
    // several listings: take the best groups of each in turn, so the first listing does not eat the whole day
    // and never two listings in one group on the same day
    if (pids.length > 1) { const by = {}, used = new Set(); out.forEach((o) => (by[o.pid] = by[o.pid] || []).push(o)); const r = []; let more = true; while (more) { more = false; for (const pid of pids) { const a = by[pid] || []; let o; while ((o = a.shift()) && used.has(o.gid)); if (o) { used.add(o.gid); r.push(o); more = true; } } } out.splice(0, out.length, ...r); }
    const r = out.slice(0, lim || 0), G = (o) => (H.list() || []).find((g) => g.id === o.gid);
    if (pids.length > 1 && r.length >= 3 && !r.some((o) => isNew(G(o)))) { const x = out.slice(r.length).find((o) => isNew(G(o)) && !r.some((y) => y.gid === o.gid)); if (x) r[r.length - 1] = x; }
    return r;
  }
  function start(pids, o) {
    o = o || {};
    S.q = { list: build(pids, o.force), i: 0, done: 0, from: o.from || null, pids };
    S.view = 'run'; S.pid = pids[0] || null; H.rerender(); scrollTo(0, 0); fresh();
  }
  // Check the shared limits again without making the person wait.
  function fresh() { loadToday(45).then((ok) => { if (ok && S.view === 'run') { const n = S.q && S.q.list.length; prune(); if (S.q && S.q.list.length !== n) H.rerender(); } }); }
  const cur = () => { const q = S.q; if (!q) return null; const it = q.list[q.i]; if (!it) return null; const p = H.prop(it.pid), g = (H.list() || []).find((x) => x.id === it.gid); return p && g ? { p, g, k: p.id + '|' + g.id } : null; };
  const lang = OGG.postLang;
  const textOf = (p, g) => S.edit[p.id + '|' + g.id] ?? H.text(p, lang(g), g);
  function vRun() {
    const q = S.q, c = cur();
    if (!c) {
      const more = q && q.pids && build(q.pids, true).length;
      return `${back(q && q.from === 'home' ? 'Днес' : 'Реклама')}<h1>${sp(q && q.done ? 'Готово за днес' : 'Няма групи за сега')}</h1>
 <p class="s">${sp('Публикации в тази сесия:')} <b>${q ? q.done : 0}</b>. ${sp('До 5 групи на ден и 20 минути между тях: така Facebook не блокира профила.')}</p>
 <div class="oacts">${more && pace().over ? `<button class="${B('sec')}" data-opr-runf>${sp('Още групи въпреки това')}</button>` : ''}<button class="${B('pri')}" data-opr-close>${sp('Край')}</button></div>`;
    }
    const { p, g, k } = c, pc = pace(), x = { g, lt: lt(g), st: st(p, g) }, opened = x.st === 'open' || S.q.opened === k;
    const n = (H.urls(p) || []).length, mob = OGG.mobile(), lg = lang(g), noTr = !H.hasDesc(p, lg);
    if (n) OGG.files(p.id, H.urls(p)).catch(() => {});
    const rules = [g.price_req ? 'цената е задължителна' : '', g.no_link ? 'без линкове' : '', g.must_join ? 'първо станете член' : '', g.section ? 'раздел: ' + g.section : '', OGG.days(g) !== 7 ? 'пауза ' + OGG.days(g) + ' дни' : 'веднъж на 7 дни'].filter(Boolean);
    return `${back(q.from === 'home' ? 'Днес' : 'Реклама')}
 <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px"><span class="s" style="font-weight:800;color:var(--brand);text-transform:uppercase;letter-spacing:.04em">${raw(H.title(p))}</span><span class="s">${q.i + 1} / ${q.list.length}</span></div>
 <div class="osteps">${q.list.map((_, i) => `<i class="${i < q.i ? 'd' : i === q.i ? 'c' : ''}"></i>`).join('')}</div>
 <div class="opr-c ocd"><div class="orw" style="padding-top:0">${net(g)}<div class="otx"><b>${gname(g)}</b><small>${flag(audOf(g))} ${placeLabel(g, p).t.replace(/^\S+\s/, '')} · ${raw(g.members ? num(g.members) : '')} ${g.members ? sp('участници') : ''}</small></div><span class="otag ok">${sp('може')}</span></div>
  <div class="s">${sp('Правила:')} ${rules.map((r) => /^раздел:/.test(r) ? sp('раздел:') + ' ' + raw(g.section) : /^пауза \d/.test(r) ? sp('пауза, дни:') + ' ' + raw(String(OGG.days(g))) : sp(r)).join(' · ')}${g.rules ? ` <details style="display:inline"><summary>${sp('още')}</summary><span data-noi18n>${esc(g.rules)}</span></details>` : ''}</div>
  <div class="s" style="margin-top:8px">${sp('Текст на')} <b>${raw(lg.toUpperCase())}</b> ${sp('· можете да го промените')}${noTr ? ` · ${S.busy === p.id + lg ? sp('Превеждаме…') : `<button class="link" data-opr-tr="${lg}">${sp('Преведи описанието')}</button>`}` : ''}</div>
  <textarea id="opr-text" data-noi18n data-opr-k="${k}" ${lg === 'he' ? 'dir="rtl"' : ''}>${esc(textOf(p, g))}</textarea>
  <div class="oacts">${mob && n ? `<button class="${B('pri')} w" data-opr-act="share"><span>${sp('Сподели: текст + снимки')} (${n})</span></button><button class="${B('sec')} w" data-opr-act="open">${sp('Копирай и отвори групата')}</button>` : `<button class="${B('pri')} w" data-opr-act="open">${sp('Копирай и отвори групата')}</button>${n ? `<button class="${B('sec')} w" data-opr-act="${mob ? 'save' : 'zip'}">${sp(mob ? 'Запази снимките' : 'Свали снимките (ZIP)')} (${n})</button>` : ''}`}</div></div>
 <div class="ocd" ${opened ? 'style="border-color:var(--brand)"' : ''}><b style="font-size:15px">${sp(opened ? 'Върнахте се от групата?' : 'След публикуването')}</b>
  <div class="oacts"><button class="${B(opened ? 'pri' : 'sec')}" data-opr-act="done">✓ ${sp('Публикувах')}</button><button class="${B('sec')}" data-opr-act="pend">⏳ ${sp('Чака одобрение')}</button></div>
  <div class="oacts"><button class="${B('sec')}" data-opr-act="rej">${sp('Не стана / отказаха')}</button><button class="${B('sec')}" data-opr-act="skip">${sp('Пропусни')}</button></div></div>
 <div class="s" style="margin-top:10px">${pc.wait ? `${sp('Следващата група след')} ${pc.wait} ${sp('мин. Пауза от 20 минути между групите пази профила от блокиране.')}` : sp('Пауза от 20 минути между групите пази профила от блокиране.')}</div>
 <button class="${B('sec')}" data-rettip style="margin-top:10px;width:100%">${sp('Как да се върна тук от Facebook?')}</button>`;
  }
  function next(stp) { const q = S.q; if (!q) return; if (stp === 'done' || stp === 'pend') q.done++; q.i++; q.opened = null; prune(); H.rerender(); scrollTo(0, 0); fresh(); }
  async function act(how) {
    const c = cur(); if (!c) return; const { p, g, k } = c, ta = document.getElementById('opr-text'), text = (ta && ta.value) || textOf(p, g);
    const out = { pid: p.id, gid: g.id, group: g.name || g.url, net: (OGG.NET[g.network] || OGG.NET.other)[0], title: H.title(p) };
    if (how === 'skip') return next('skip');
    if (how === 'open') { const ok = await OGG.copy(text); S.q.opened = k; if (st(p, g) === 'todo') await H.mark(p.id, g.id, 'opened'); H.go(OGG.href(g.url), out); H.toast(ok ? 'Текстът е копиран. Поставете го в групата.' : 'Копирайте текста ръчно'); H.rerender(); return; }
    if (how === 'share' || how === 'save' || how === 'zip') {
      let fs; try { fs = await OGG.files(p.id, H.urls(p)); } catch (_) { H.toast('Снимките не можаха да се свалят'); return; }
      if (how === 'share') { window.OGRET && OGRET.mark(out); const r = await OGG.shareAll(fs, text); if (r === 'nofiles') { await OGG.saveAll(fs); H.toast('Снимките са свалени. Текстът е копиран.'); } }
      else if (how === 'zip') await OGG.zipAll(fs, 'snimki-' + (p.code || p.id)); else await OGG.saveAll(fs);
      S.q.opened = k; if (st(p, g) === 'todo') await H.mark(p.id, g.id, 'opened'); H.rerender(); return;
    }
    const m = { done: 'posted', pend: 'pending', rej: 'rejected' }[how];
    if (m && await H.mark(p.id, g.id, m)) { if (m === 'rejected') H.toast('Записахме отказа. Другите потребители ще бъдат предупредени.'); next(how); }
  }
  // After coming back from Facebook (assets/og-return.js): the host marks the post, the runner moves on.
  function after(k, stp) { const c = cur(); if (S.view === 'run' && c && c.k === k) next(stp === 'pending' ? 'pend' : 'done'); }

  // single group from the catalog: same runner with one item
  function one(p, gid) { S.q = { list: [{ pid: p.id, gid }], i: 0, done: 0, from: null, pids: [p.id], single: true }; S.view = 'run'; H.rerender(); scrollTo(0, 0); }

  // ---------- routing ----------
  function open(view, p) { css(); S.view = view; S.pid = p ? p.id : S.pid; S.f = 'all'; S.hid = false; loadAsks().then(() => loadToday(60)).then(() => H.rerender()); H.rerender(); scrollTo(0, 0); }
  function close() { const ret = S.q && S.q.from; S.view = null; S.q = null; H.rerender(ret); scrollTo(0, 0); }
  const active = () => !!(H && S.view);
  function html() {
    css(); const p = H.prop(S.pid);
    if (S.view === 'run') return `<div class="opr">${vRun()}</div>`;
    if (!p) { S.view = null; return ''; }
    return `<div class="opr">${S.view === 'aud' ? vAud(p) : S.view === 'adm' ? vAdm(p) : S.view === 'days' ? vDays(p) : S.view === 'rec' ? vRec(p) : vAll(p)}</div>`;
  }

  document.addEventListener('input', (e) => { const t = e.target; if (t && t.id === 'opr-text' && t.dataset.oprK) S.edit[t.dataset.oprK] = t.value; });
  // The market card is redrawn after every tap: give the focus back to the same button.
  const refocus = (sel) => { const el = document.querySelector('.opr ' + sel); if (el) el.focus({ preventScroll: true }); };
  document.addEventListener('click', async (e) => {
    if (!H || !e.target.closest) return; const t = e.target;
    let b = t.closest('[data-opr-v]'); if (b) { e.preventDefault(); const p = H.prop(b.dataset.oprP || S.pid); if (p) open(b.dataset.oprV, p); return; }
    if (b = t.closest('[data-opr-run]')) { e.preventDefault(); const p = H.prop(b.dataset.oprRun); if (!p) return; await loadAsks(); S.pid = p.id; start([p.id], { force: 'oprForce' in b.dataset, from: null }); return; }
    if (b = t.closest('[data-opr-m]')) {
      const p = H.prop(b.dataset.oprP), m = b.dataset.oprM; if (!p) return;
      const cs = selC(p); S.open[p.id] = true; const w = saveM(p, m, IN, cs.length ? cs : defC(p)); refocus(`[data-opr-m="${m}"]`); await w; return;
    }
    if (b = t.closest('[data-opr-c]')) {
      const p = H.prop(b.dataset.oprP), c = b.dataset.oprC; if (!p) return;
      const cs = selC(p); S.open[p.id] = true; const w = saveM(p, selM(p), selIn(p), cs.includes(c) ? cs.filter((x) => x !== c) : cs.concat(c)); refocus(`[data-opr-c="${c}"]`); await w; return;
    }
    if (b = t.closest('[data-opr-open]')) {
      const p = H.prop(b.dataset.oprP), o = b.dataset.oprOpen === '1'; if (!p) return;
      S.open[p.id] = o; if (!o && !p.promo_market) await saveM(p, selM(p), selIn(p), selC(p)); else H.rerender();
      refocus('[data-opr-open]'); return;
    }
    if (!S.view) return;
    if (b = t.closest('[data-opr-where]')) { S.open[b.dataset.oprWhere] = true; close(); return; }
    if (b = t.closest('[data-opr-no] > summary')) { S.no = !b.parentNode.open; return; }
    if (t.closest('[data-opr-close]')) { e.preventDefault(); close(); return; }
    if (b = t.closest('[data-opr-f]')) { S.f = b.dataset.oprF; H.rerender(); return; }
    if (t.closest('[data-opr-hid]')) { S.hid = true; H.rerender(); return; }
    if (t.closest('[data-opr-runf]')) { const q = S.q; start(q.pids, { force: true, from: q.from }); return; }
    if (b = t.closest('[data-opr-act]')) { e.preventDefault(); act(b.dataset.oprAct); return; }
    if (b = t.closest('[data-opr-one]')) { const p = H.prop(S.pid); if (p) one(p, b.dataset.oprOne); return; }
    if (b = t.closest('[data-opr-tr]')) { const c = S.view === 'run' ? cur() : null, p = c ? c.p : H.prop(S.pid); if (!p) return; const l = b.dataset.oprTr; S.busy = p.id + l; H.rerender(); try { await H.translate(p, l); if (c) delete S.edit[c.k]; } finally { S.busy = null; H.rerender(); } return; }
    if (b = t.closest('[data-opr-ask]')) {
      const p = H.prop(S.pid), g = (H.list() || []).find((x) => x.id === b.dataset.oprAsk); if (!p || !g) return;
      const lg = OGG.postLang(g), ttl = [H.title(p), p.city, p.price != null ? '€' + num(p.price) : ''].filter(Boolean).join(', ');
      const ok = await OGG.copy(OGG.letter(g, ttl, H.owner, lg)); window.open(OGG.adminUrl(g), '_blank', 'noopener');
      if (await setAsk(g.id, 'asked')) H.toast(ok ? 'Писмото до админа е копирано. Изпратете го и отбележете отговора тук.' : 'Копирайте писмото ръчно');
      H.rerender(); return;
    }
    if (b = t.closest('[data-opr-ans]')) {
      const gid = b.dataset.oprG, v = b.dataset.oprAns;
      if (!v) { const { error } = await H.sb.from('group_asks').delete().eq('group_id', gid).eq('owner_id', H.uid()); if (!error) delete S.asks[gid]; H.rerender(); return; }
      if (await setAsk(gid, v)) H.toast(v === 'allowed' ? 'Групата влиза в плана за деня.' : 'Скрихме групата при вас.');
      H.rerender(); return;
    }
  });

  // nav state for og-return.js (kept across the trip to Facebook)
  const nav = () => S.view ? { view: S.view, pid: S.pid, q: S.q, f: S.f } : null;
  function navApply(s) { if (!s || !s.view) return false; S.view = s.view; S.pid = s.pid; S.q = s.q || null; S.f = s.f || 'all'; return true; }

  return { init(h) { H = h; css(); }, loadAsks, audOf, selAud, selM, items, rec, score, byDays, offs, plan, prog, card, adminRow, open, close, active, html, start, after, nav, navApply, left, S };
})();
