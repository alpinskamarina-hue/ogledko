// Огледко: продвижение объекта в группах FB/Telegram — один модуль для Pro (/app/) и Owner (/owner/app/).
// Аудитории (кому показываем) → план на сегодня (по одной группе) → весь каталог (страна → город) → «через админа».
// Тексты интерфейса на болгарском в <span>: их переводит словарь assets/i18n.js. Макет: ds/mock-promo-flow.html.
// Таблицы: social_groups (082 place_id, broker_access/owner_access), social_posts, properties.promo_aud и group_asks (085).
window.OGPR = (() => {
  let H = null;
  const S = { view: null, pid: null, q: null, f: 'all', hid: false, edit: {}, asks: null, busy: null };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sp = (t) => `<span>${esc(t)}</span>`;
  const raw = (t) => `<span data-noi18n>${esc(t)}</span>`;
  const num = (n) => Number(n || 0).toLocaleString('bg-BG');
  const k1000 = (n) => n >= 1000 ? Math.round(n / 1000) + ' ' : String(n || 0);

  // ---------- audiences ----------
  // in: people living in Bulgaria; out: people living abroad (place tree of 082_groups_world.sql).
  const AUD = {
    city: { f: '📍', l: 'и областта', side: 'in' }, bg: { f: '🇧🇬', l: 'Цяла България', side: 'in' },
    ru: { f: '💬', l: 'Рускоговорящи в България', side: 'in' }, exp: { f: '🌍', l: 'Чужденци в България', side: 'in' },
    de: { f: '🇩🇪', l: 'Германия', side: 'out' }, gb: { f: '🇬🇧', l: 'Великобритания', side: 'out' },
    fr: { f: '🇫🇷', l: 'Франция', side: 'out' }, il: { f: '🇮🇱', l: 'Израел', side: 'out' },
  };
  const ORDER = ['city', 'bg', 'ru', 'exp', 'de', 'gb', 'fr', 'il'];
  const ctry = (g) => { if (g.place_id) { const c = String(g.place_id).split('-')[0]; return c === 'uk' ? 'gb' : c; } return g.country === 'DE' ? 'de' : 'bg'; };
  function audOf(g) {
    const c = ctry(g), l = OGG.langs(g);
    if (c !== 'bg') return c;
    const foreign = OGG.abroad(g) || (l.length && !l.includes('bg'));
    if (foreign) return l.includes('ru') && !l.includes('en') && !l.includes('de') ? 'ru' : 'exp';
    return g.city || (g.area && g.area !== OGG.ALL) ? 'city' : 'bg';
  }
  const audLabel = (k, p) => k === 'city' ? `${raw(p.city || '')} ${sp(AUD.city.l)}` : AUD[k] ? sp(AUD[k].l) : raw(k.toUpperCase());
  const sea = (p) => !!OGG.areaOf(p.city);
  const sale = (p) => p.deal !== 'Наем';
  // Rada's set for a listing: locals always; foreigners in Bulgaria at the sea or for rent; Germany for a sale at the sea.
  function defAud(p) { const a = ['city', 'bg', 'ru']; if (sea(p) || !sale(p)) a.push('exp'); if (sea(p) && sale(p)) a.push('de'); return a; }
  const sugAud = (p) => sea(p) && sale(p) ? ['gb', 'fr', 'il'] : [];
  const selAud = (p) => Array.isArray(p.promo_aud) ? p.promo_aud : defAud(p);

  // ---------- groups of a listing, with status ----------
  const asks = () => S.asks || {};
  function lt(g) { const a = asks()[g.id], x = OGG.light(g, H.owner); if (x === 'y' && a && a.status === 'allowed') return 'g'; if (x === 'y' && a && a.status === 'refused') return 'r'; return x; }
  function all(p) {
    const L = H.list() || [], o = { owner: H.owner }, seen = {};
    return OGG.forProperty(L, p, o).concat(OGG.forProperty(L, p, Object.assign({ abroad: true }, o))).filter((g) => !seen[g.id] && (seen[g.id] = 1));
  }
  function st(p, g) {
    const k = p.id + '|' + g.id, at = H.posts()[k], x = (H.state() || {})[k];
    if (x && x.st === 'rejected') return 'rej';
    if (at && Date.now() - new Date(at) <= OGG.days(g) * 864e5) return 'done';
    if (!at && x && x.st === 'pending') return 'pend';
    if (at) return 'due';
    return x && x.st === 'opened' ? 'open' : 'todo';
  }
  // Groups the plan skips: a high risk of a ban, two or more rejects from other users, a price the listing lacks.
  const risky = (g) => g.risk === 'high' || ((H.rej() || {})[g.id] || 0) >= 2;
  const blocked = (p, g) => g.price_req && (p.price == null || p.price === '');
  function items(p, every) {
    const sel = new Set(selAud(p));
    return all(p).map((g) => ({ g, a: audOf(g), lt: lt(g), st: st(p, g) })).filter((x) => x.lt !== 'r' && (every || sel.has(x.a)));
  }
  function score(p, x) {
    const v = (H.views(p.id) || {})[OGG.src(x.g)] || 0;
    return (x.st === 'open' ? 600 : 0) + (x.st === 'todo' ? 400 : 0) + Math.log10((x.g.members || 0) + 10) * 60 + v * 25 - ((H.rej() || {})[x.g.id] || 0) * 80;
  }
  // Today's plan for one listing: green groups not posted (or due again), safest first.
  function plan(p) {
    return items(p).filter((x) => x.lt === 'g' && ['todo', 'due', 'open'].includes(x.st) && !risky(x.g) && !blocked(p, x.g)).sort((a, b) => score(p, b) - score(p, a));
  }
  function prog(p) {
    const xs = items(p);
    if (!xs.length) return null;
    const c = (s) => xs.filter((x) => x.st === s).length;
    return { n: xs.length, done: c('done'), pend: c('pend'), due: c('due'), adm: xs.filter((x) => x.lt === 'y').length, plan: plan(p).length, todo: xs.length - c('done') - c('pend') };
  }
  const pace = () => OGG.pace(H.posts(), H.state());
  const left = () => Math.max(0, pace().max - pace().today);

  // ---------- data ----------
  async function loadAsks() {
    if (S.asks) return;
    S.asks = {};
    try { const { data } = await H.sb.from('group_asks').select('group_id,status,at'); for (const x of data || []) S.asks[x.group_id] = x; } catch (_) {}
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
.opr .okpi{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.opr .okpi div{background:var(--bg);border-radius:12px;padding:8px 4px;text-align:center}.opr .okpi b{display:block;font:700 19px Unbounded,Manrope,sans-serif}.opr .okpi span{font-size:12px;color:var(--mute)}`;
  function css() { if (document.getElementById('opr-css')) return; const s = document.createElement('style'); s.id = 'opr-css'; s.textContent = CSS; document.head.append(s); }
  const B = (k) => (H && H.btn && H.btn[k]) || (k === 'pri' ? 'pri' : 'sec');
  const net = (g) => `<span class="oic ${esc(g.network)}" data-noi18n>${esc((OGG.NET[g.network] || OGG.NET.other)[1])}</span>`;
  const gname = (g) => raw(g.name || g.url);
  const flag = (k) => (AUD[k] && AUD[k].f) || '✈';

  // Card on the promotion tab: today's groups, one main button.
  function card(p) {
    css();
    const x = prog(p);
    if (!x) return `<div class="opr"><div class="ocd"><b>${sp('Групи във Facebook и Telegram')}</b><div class="s">${sp('Списъкът с групи за този град се подготвя.')}</div><div class="oacts"><button class="${B('sec')}" data-opr-v="aud" data-opr-p="${p.id}">${sp('Кому показваме')}</button></div></div></div>`;
    const n = Math.min(left(), x.plan), aN = selAud(p).length, W = (v) => Math.round(v / x.n * 100);
    const langs = new Set(); for (const it of plan(p).slice(0, n || 5)) langs.add((OGG.langs(it.g)[0] || 'bg'));
    return `<div class="opr"><div class="ocd" style="border-color:var(--brand)">
 <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="font-size:16px">${sp('Групи за днес')}</b>${n ? `<span class="s">≈ ${n * 2} ${sp('мин.')}</span>` : ''}</div>
 <div class="s">${n ? `${n} / ${x.n} ${sp('групи')} · ${aN} ${sp('аудитории')}${langs.size ? ' · ' + raw([...langs].map((l) => l.toUpperCase()).join(', ')) : ''}` : x.plan ? sp('Достатъчно за днес. Продължете утре: така Facebook не блокира профила.') : sp('Няма свободни групи днес. Включете още аудитории или пишете на админите.')}</div>
 <div class="obar"><i class="g" style="width:${W(x.done)}%"></i><i class="y" style="width:${W(x.pend)}%"></i></div>
 <div class="s">${x.done} ${sp('публикувано')}${x.pend ? ` · ${x.pend} ${sp('чакат одобрение')}` : ''}${x.due ? ` · ${x.due} ${sp('за повторение')}` : ''} · ${x.plan} ${sp('предстоят')}</div>
 <div class="oacts">${n ? `<button class="${B('pri')} w" data-opr-run="${p.id}"><span>${sp('Започни:')} ${n} ${sp('групи')}</span></button>` : x.plan ? `<button class="${B('sec')} w" data-opr-run="${p.id}" data-opr-force>${sp('Продължи въпреки това')}</button>` : ''}
 <button class="${B('sec')}" data-opr-v="aud" data-opr-p="${p.id}">${sp('Кому показваме')}</button><button class="${B('sec')}" data-opr-v="all" data-opr-p="${p.id}">${sp('Всички групи')}</button></div></div>
 ${adminRow(p)}</div>`;
  }
  function adminRow(p) {
    const ys = items(p).filter((x) => x.lt === 'y'), w = ys.filter((x) => asks()[x.g.id] && asks()[x.g.id].status === 'asked').length;
    if (!ys.length) return '';
    return `<div class="ocd"><div class="orw" data-opr-v="adm" data-opr-p="${p.id}" style="cursor:pointer"><span class="odot y"></span><div class="otx"><b>${sp('Разрешение от админите')} · ${ys.length}</b><small>${w ? `${sp('Чакаме отговор:')} ${w}` : sp('В тези групи първо питате админа. Писмото е готово.')}</small></div><span class="s">›</span></div></div>`;
  }

  // ---------- screens ----------
  const back = (lbl) => `<button class="${H.backCls || 'back'} bk" data-opr-close>${H.icBack || '← '}${sp(lbl)}</button>`;
  function vAud(p) {
    const xs = items(p, true), sel = new Set(selAud(p)), byA = {};
    for (const x of xs) (byA[x.a] = byA[x.a] || []).push(x);
    const keys = ORDER.filter((k) => byA[k]).concat(Object.keys(byA).filter((k) => !ORDER.includes(k)));
    const row = (k) => {
      const L = byA[k], mem = L.reduce((s, x) => s + (x.g.members || 0), 0), g = L.filter((x) => x.lt === 'g').length, y = L.length - g, lg = new Set(); L.forEach((x) => OGG.langs(x.g).forEach((l) => lg.add(l.toUpperCase())));
      return `<label class="orw" style="cursor:pointer"><span class="oflag">${flag(k)}</span><div class="otx"><b>${audLabel(k, p)}</b><small>${L.length} ${sp(L.length === 1 ? 'група' : 'групи')}${mem ? ` · ${raw(k1000(mem))}${mem >= 1000 ? sp('хил. участници') : sp('участници')}` : ''}${lg.size ? ' · ' + raw([...lg].join(', ')) : ''}</small><small><span style="color:var(--ok)">● ${g} ${sp('може')}</span>${y ? ` · <span style="color:var(--warn)">● ${y} ${sp('чрез админа')}</span>` : ''}</small></div><input type="checkbox" class="osw" data-opr-aud="${k}" ${sel.has(k) ? 'checked' : ''}></label>`;
    };
    const side = (s) => keys.filter((k) => (AUD[k] ? AUD[k].side : 'out') === s);
    const sug = sugAud(p).filter((k) => byA[k] && !sel.has(k));
    const nSel = xs.filter((x) => sel.has(x.a)).length;
    const need = needLangs(p);
    return `${back('Реклама')}<h1>${sp('Кому показваме')}</h1>
 <div class="orada"><i>Р</i><div>${sp(radaText(p))}${sug.length ? ` ${sp('Включете и:')} ${sug.map((k) => sp(AUD[k].l)).join(', ')}?<div class="oacts" style="margin-top:6px"><button class="${B('sec')}" data-opr-sug>${sp('Включи ги')}</button></div>` : ''}</div></div>
 ${side('in').length ? `<div class="ocap">🇧🇬 ${sp('В България')}</div><div class="ocd" style="margin-top:0">${side('in').map(row).join('')}</div>` : ''}
 ${side('out').length ? `<div class="ocap">✈ ${sp('В чужбина')}</div><div class="ocd" style="margin-top:0">${side('out').map(row).join('')}</div>` : ''}
 ${!keys.length ? `<div class="ocd"><span class="s">${sp('Списъкът с групи за този град се подготвя.')}</span></div>` : ''}
 ${need.length ? `<div class="ocap">${sp('Текстове на езика на групите')}</div><div class="ocd" style="margin-top:0">${need.map(([l, ok]) => `<div class="orw"><div class="otx"><b>${raw(l.toUpperCase())}</b><small>${sp(ok ? 'готово' : 'кратък текст по шаблон')}</small></div>${ok ? `<span class="otag ok">${sp('готово')}</span>` : S.busy === p.id + l ? `<span class="s">${sp('Превеждаме…')}</span>` : `<button class="${B('sec')}" data-opr-tr="${l}">${sp('Преведи описанието')}</button>`}</div>`).join('')}</div>` : ''}
 <div class="oacts" style="margin-top:14px"><button class="${B('pri')} w" data-opr-close>${sp('Готово')} · ${nSel} ${sp('групи')}</button></div>`;
  }
  function radaText(p) {
    if (sea(p) && sale(p)) return 'Продажба на морето: включих местните, цяла България, рускоговорящите, чужденците в България и Германия.';
    if (!sale(p)) return 'Наем: включих местните, цяла България, рускоговорящите и чужденците в България. Купувачите от чужбина рядко търсят наем отдалеч.';
    return 'Включих местните, цяла България и рускоговорящите.';
  }
  // Languages the plan will post in, and whether the description is translated (bg/ru/en/de/fr/he).
  function needLangs(p) {
    const sel = new Set(selAud(p)), L = new Set();
    for (const x of items(p)) if (sel.has(x.a)) { const l = OGG.langs(x.g)[0] || 'bg'; L.add(l); }
    return [...L].map((l) => [l, H.hasDesc(p, l)]);
  }

  function placeLabel(g, p) {
    const c = ctry(g);
    if (c !== 'bg') { const part = String(g.place_id || '').split('-').slice(1).join('-'); const CITY = { berlin: 'Берлин', koeln: 'Кьолн', muenchen: 'Мюнхен', hamburg: 'Хамбург', london: 'Лондон', paris: 'Париж', telaviv: 'Тел Авив' };
      return { key: c + (part ? '-' + part : ''), t: `${flag(c)} ${AUD[c] ? sp(AUD[c].l) : raw(c.toUpperCase())}${part ? ' › ' + raw(CITY[part] || part) : ' · ' + sp('цялата страна')}` }; }
    if (g.city) return { key: 'bg-' + g.city, t: `🇧🇬 ${sp('България')} › ${raw(g.city)}` };
    if (g.area && g.area !== OGG.ALL) return { key: 'bg-a-' + g.area, t: `🇧🇬 ${sp('България')} › ${raw(g.area)}` };
    return { key: 'bg', t: `🇧🇬 ${sp('Цяла България')}` };
  }
  const STL = { done: ['ok', 'Публикувано'], pend: ['w', 'Чака одобрение'], due: ['k', 'За повторение'], open: ['k', 'Отваряно'], rej: ['k', 'Отказано'] };
  function gRow(p, x) {
    const g = x.g, a = asks()[g.id], v = (H.views(p.id) || {})[OGG.src(g)] || 0, lg = OGG.langs(g);
    const sub = [g.members ? raw(num(g.members)) : '', lg.length ? raw(lg.map((l) => l.toUpperCase()).join(', ')) : '', x.lt === 'y' ? sp(a && a.status === 'asked' ? 'писахте на админа' : 'чрез админа') : '', v ? raw(String(v)) + ' ' + sp('прегледа') : '', ((H.rej() || {})[g.id] || 0) >= 2 ? '⚠ ' + sp('откази:') + ' ' + raw(String(H.rej()[g.id])) : '', blocked(p, g) ? sp('изисква цена') : ''].filter(Boolean);
    const right = x.st === 'done' ? `<span class="otag ok">✓ ${raw(OGG.ddmm(H.posts()[p.id + '|' + g.id]))}</span>`
      : x.lt === 'y' ? `<button class="${B('sec')}" data-opr-v="adm" data-opr-p="${p.id}">${sp(a && a.status === 'asked' ? 'Отговориха?' : 'Питай')}</button>`
      : x.st === 'pend' ? `<span class="otag w">⏳</span>` : `<button class="${B('sec')}" data-opr-one="${g.id}">${sp(x.st === 'due' ? 'Вдигни отново' : 'Отвори')}</button>`;
    const rules = [g.rules ? `<div class="s" data-noi18n style="margin-top:4px">${esc(g.rules)}</div>` : '', ...(OGG.badges(g, H.owner) || []).map(([t, , vv]) => `<span class="otag k" style="display:inline-block;margin:4px 4px 0 0">${sp(t)}${vv ? ': ' + raw(vv) : ''}</span>`)].join('');
    return `<div class="orw"><span class="odot ${x.st === 'done' ? 'd' : x.lt}"></span>${net(g)}<div class="otx"><b>${gname(g)}</b><small>${sub.join(' · ')}${x.st !== 'todo' && x.st !== 'done' && STL[x.st] ? ' · ' + sp(STL[x.st][1]) : ''}</small>${rules ? `<details><summary>${sp('Правила на групата')}</summary>${rules}</details>` : ''}</div>${right}</div>`;
  }
  function vAll(p) {
    const every = items(p), sel = new Set(selAud(p)), on = every.filter((x) => sel.has(x.a));
    const hidden = on.filter((x) => x.lt === 'g' && risky(x.g));
    const F = { all: () => true, todo: (x) => ['todo', 'due', 'open'].includes(x.st) && x.lt === 'g', adm: (x) => x.lt === 'y', done: (x) => x.st === 'done' || x.st === 'pend', due: (x) => x.st === 'due' };
    const cnt = (k) => on.filter(F[k]).length;
    const list = on.filter(F[S.f] || F.all).filter((x) => S.hid || !(x.lt === 'g' && risky(x.g)) || x.st === 'done');
    const by = {}, ord = [];
    for (const x of list) { const pl = placeLabel(x.g, p); if (!by[pl.key]) { by[pl.key] = { t: pl.t, xs: [] }; ord.push(pl.key); } by[pl.key].xs.push(x); }
    const rank = (k) => k.startsWith('bg-' + (p.city || '§')) ? 0 : k.startsWith('bg-a-') ? 1 : k === 'bg' ? 2 : k.startsWith('bg') ? 3 : 4;
    ord.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    const chip = (k, l) => `<button class="${S.f === k ? 'on' : ''}" data-opr-f="${k}">${sp(l)}${k === 'all' ? ' · ' + on.length : cnt(k) ? ' · ' + cnt(k) : ''}</button>`;
    const off = every.filter((x) => !sel.has(x.a)).length;
    return `${back('Реклама')}<h1>${sp('Всички групи')} · ${on.length}</h1>
 <div class="ochips">${chip('all', 'Всички')}${chip('todo', 'Предстоят')}${chip('adm', 'Чрез админа')}${chip('done', 'Публикувано')}${cnt('due') ? chip('due', 'За повторение') : ''}</div>
 ${ord.map((k) => `<div class="otree"><span>${by[k].t}</span><span class="n">${by[k].xs.length}</span></div><div class="ocd" style="margin-top:4px">${by[k].xs.map((x) => gRow(p, x)).join('')}</div>`).join('') || `<div class="ocd"><span class="s">${sp('Тук няма групи.')}</span></div>`}
 ${hidden.length && !S.hid ? `<div class="s" style="margin-top:12px">${sp('Скрити: групи с висок риск от бан или с много откази.')} ${hidden.length} · <button class="link" data-opr-hid>${sp('Покажи')}</button></div>` : ''}
 ${off ? `<div class="s" style="margin-top:8px">${sp('Още групи в изключени аудитории:')} ${off} · <button class="link" data-opr-v="aud" data-opr-p="${p.id}">${sp('Кому показваме')}</button></div>` : ''}
 ${window.OGSG ? OGSG.html(p, { pri: B('pri'), sec: B('sec') }) : ''}`;
  }
  function vAdm(p) {
    const ys = items(p, true).filter((x) => x.lt === 'y' || (asks()[x.g.id] && ['allowed', 'refused'].includes(asks()[x.g.id].status)));
    const row = (x) => {
      const a = asks()[x.g.id], s = a ? a.status : '';
      const sub = s === 'asked' ? `${sp('Писахте')} ${raw(OGG.ddmm(a.at))} · ${sp('чакаме отговор')}` : s === 'allowed' ? `${sp('Админът разреши')} ${raw(OGG.ddmm(a.at))}` : s === 'refused' ? `${sp('Админът отказа')} ${raw(OGG.ddmm(a.at))}` : x.g.ads === 'paid' ? sp('За брокери е платено. Попитайте за цената.') : sp('Писмото още не е изпратено');
      const act = s === 'asked' ? `<div class="oacts" style="margin-top:6px"><button class="${B('pri')}" data-opr-ans="allowed" data-opr-g="${x.g.id}">${sp('Разрешиха')}</button><button class="${B('sec')}" data-opr-ans="refused" data-opr-g="${x.g.id}">${sp('Отказаха')}</button><button class="${B('sec')}" data-opr-ask="${x.g.id}">${sp('Пиши пак')}</button></div>`
        : s === 'allowed' ? `<span class="otag ok">${sp('в плана')}</span>` : s === 'refused' ? `<button class="${B('sec')}" data-opr-ans="" data-opr-g="${x.g.id}">${sp('Отначало')}</button>` : `<button class="${B('pri')}" data-opr-ask="${x.g.id}">${sp('Напиши')}</button>`;
      return `<div class="orw" style="flex-wrap:wrap"><span class="odot ${s === 'allowed' ? 'g' : 'y'}"></span>${net(x.g)}<div class="otx"><b>${gname(x.g)}</b><small>${flag(x.a)} ${raw((OGG.langs(x.g)[0] || 'bg').toUpperCase())} · ${sub}</small></div>${s === 'asked' ? '' : act}${s === 'asked' ? `<div style="flex:1 1 100%">${act}</div>` : ''}</div>`;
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
    for (const pid of pids) { const p = H.prop(pid); if (!p) continue; for (const x of plan(p)) out.push({ pid, gid: x.g.id, sc: score(p, x) }); }
    // several listings: take the best groups of each in turn, so the first listing does not eat the whole day
    if (pids.length > 1) { const by = {}; out.forEach((o) => (by[o.pid] = by[o.pid] || []).push(o)); const r = []; let more = true; while (more) { more = false; for (const pid of pids) { const a = by[pid]; if (a && a.length) { r.push(a.shift()); more = true; } } } out.splice(0, out.length, ...r); }
    return out.slice(0, lim || 0);
  }
  function start(pids, o) {
    o = o || {};
    S.q = { list: build(pids, o.force), i: 0, done: 0, from: o.from || null, pids };
    S.view = 'run'; S.pid = pids[0] || null; H.rerender(); scrollTo(0, 0);
  }
  const cur = () => { const q = S.q; if (!q) return null; const it = q.list[q.i]; if (!it) return null; const p = H.prop(it.pid), g = (H.list() || []).find((x) => x.id === it.gid); return p && g ? { p, g, k: p.id + '|' + g.id } : null; };
  const lang = (g) => OGG.langs(g)[0] || 'bg';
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
  function next(stp) { const q = S.q; if (!q) return; if (stp === 'done' || stp === 'pend') q.done++; q.i++; q.opened = null; H.rerender(); scrollTo(0, 0); }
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
  function open(view, p) { css(); S.view = view; S.pid = p ? p.id : S.pid; S.f = 'all'; S.hid = false; loadAsks().then(() => H.rerender()); H.rerender(); scrollTo(0, 0); }
  function close() { const ret = S.q && S.q.from; S.view = null; S.q = null; H.rerender(ret); scrollTo(0, 0); }
  const active = () => !!(H && S.view);
  function html() {
    css(); const p = H.prop(S.pid);
    if (S.view === 'run') return `<div class="opr">${vRun()}</div>`;
    if (!p) { S.view = null; return ''; }
    return `<div class="opr">${S.view === 'aud' ? vAud(p) : S.view === 'adm' ? vAdm(p) : vAll(p)}</div>`;
  }

  document.addEventListener('input', (e) => { const t = e.target; if (t && t.id === 'opr-text' && t.dataset.oprK) S.edit[t.dataset.oprK] = t.value; });
  document.addEventListener('change', async (e) => {
    const t = e.target; if (!H || !t || !t.dataset || !('oprAud' in t.dataset)) return;
    const p = H.prop(S.pid); if (!p) return; const sel = new Set(selAud(p)); t.checked ? sel.add(t.dataset.oprAud) : sel.delete(t.dataset.oprAud);
    const arr = ORDER.filter((k) => sel.has(k)).concat([...sel].filter((k) => !ORDER.includes(k)));
    const prev = p.promo_aud; p.promo_aud = arr; H.rerender();
    if (!await H.saveAud(p, arr)) { p.promo_aud = prev; H.rerender(); }
  });
  document.addEventListener('click', async (e) => {
    if (!H || !e.target.closest) return; const t = e.target;
    let b = t.closest('[data-opr-v]'); if (b) { e.preventDefault(); const p = H.prop(b.dataset.oprP || S.pid); if (p) open(b.dataset.oprV, p); return; }
    if (b = t.closest('[data-opr-run]')) { e.preventDefault(); const p = H.prop(b.dataset.oprRun); if (!p) return; await loadAsks(); S.pid = p.id; start([p.id], { force: 'oprForce' in b.dataset, from: null }); return; }
    if (!S.view) return;
    if (t.closest('[data-opr-close]')) { e.preventDefault(); close(); return; }
    if (b = t.closest('[data-opr-f]')) { S.f = b.dataset.oprF; H.rerender(); return; }
    if (t.closest('[data-opr-hid]')) { S.hid = true; H.rerender(); return; }
    if (t.closest('[data-opr-runf]')) { const q = S.q; start(q.pids, { force: true, from: q.from }); return; }
    if (b = t.closest('[data-opr-act]')) { e.preventDefault(); act(b.dataset.oprAct); return; }
    if (b = t.closest('[data-opr-one]')) { const p = H.prop(S.pid); if (p) one(p, b.dataset.oprOne); return; }
    if (t.closest('[data-opr-sug]')) { const p = H.prop(S.pid); if (!p) return; const arr = [...new Set(selAud(p).concat(sugAud(p)))]; const prev = p.promo_aud; p.promo_aud = arr; H.rerender(); if (!await H.saveAud(p, arr)) { p.promo_aud = prev; H.rerender(); } return; }
    if (b = t.closest('[data-opr-tr]')) { const c = S.view === 'run' ? cur() : null, p = c ? c.p : H.prop(S.pid); if (!p) return; const l = b.dataset.oprTr; S.busy = p.id + l; H.rerender(); try { await H.translate(p, l); if (c) delete S.edit[c.k]; } finally { S.busy = null; H.rerender(); } return; }
    if (b = t.closest('[data-opr-ask]')) {
      const p = H.prop(S.pid), g = (H.list() || []).find((x) => x.id === b.dataset.oprAsk); if (!p || !g) return;
      const lg = OGG.langs(g)[0] || 'en', ttl = [H.title(p), p.city, p.price != null ? '€' + num(p.price) : ''].filter(Boolean).join(', ');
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

  return { init(h) { H = h; css(); }, loadAsks, audOf, selAud, defAud, items, plan, prog, card, adminRow, open, close, active, html, start, after, nav, navApply, left, AUD, S };
})();
