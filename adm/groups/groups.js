// Admin catalog of social groups (Russian UI: only the admin uses it).
// World catalog (082_groups_world.sql): the tree on the left is where the members live (world → region → country → area → city);
// area/city of a group stay "which properties it is about" (Bulgaria). Two traffic lights: broker_access and owner_access (ok | admin | no).
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DEMO = new URLSearchParams(location.search).has('demo');
let RV = [], SUG = {}, G = [], POSTS = {}, REJ = {}, TODAY = {}, RES = {}, PL = [], PM = {}, KIDS = {}, P = [], CARD = null, C = [], SC = [], PICK = new Set();
let S = { place: '', qv: '', net: '', deal: '', acc: '', q: '', view: 'cat', done: true, src: '' };
const OWN_RX = /(без\s*посредни|без\s*брокер|без\s*агенц|без\s*комисион|само\s*собственици|от\s*собственици|от\s*собственик|только\s*собственник|owners?\s*only|no\s*agents|no\s*brokers)/i;
// ── places ──
const anc = (id) => { const a = []; for (let p = PM[id]; p; p = PM[p.parent_id]) a.push(p.id); return a };
const placeFromWhere = (v) => { if (!v || v === OGG.ALL) return 'bg'; const p = PL.find((x) => x.id.startsWith('bg') && x.name_bg === v); return p ? p.id : 'bg' };
const placeOf = (g) => (g.place_id && PM[g.place_id]) ? g.place_id : g.city ? placeFromWhere(g.city) : placeFromWhere(g.area);
const countryOf = (id) => anc(id).find((x) => PM[x].kind === 'country') || null;
const isAbroad = (id) => { const c = countryOf(id); return !!c && c !== 'bg' };
const iso = (id) => (PM[countryOf(id)] || {}).iso || null;
const pathOf = (id) => anc(id).reverse().filter((x) => !['world', 'region'].includes(PM[x].kind)).map((x) => PM[x].name_ru).join(' › ') || (PM[id] || {}).name_ru || '—';
const inPlace = (g, id) => !id || id === 'world' || anc(placeOf(g)).includes(id);
const overdue = (g) => g.enabled && g.recheck_at && new Date(g.recheck_at) < new Date();
const QV = {
  broker: ['Брокерам можно', (g) => g.enabled && g.alive !== false && g.broker_access === 'ok'],
  owner: ['Только собственникам', (g) => g.enabled && g.broker_access === 'no' && g.owner_access !== 'no'],
  recheck: ['Пора перепроверить', overdue],
  rej: ['Были отказы у пользователей', (g) => (REJ[g.id] || 0) > 0],
  nobody: ['Нельзя никому', (g) => g.broker_access === 'no' && g.owner_access === 'no'],
};
const ACC = { ok: ['можно', 'ok'], admin: ['через админа', 'ad'], no: ['нельзя', 'no'] };
const accTag = (v) => { const a = ACC[v] || ACC.ok; return `<span class="acc ${a[1]}">${a[0]}</span>` };
const match = (g) => { const q = S.q; if (!q) return true; return ((g.name || '') + ' ' + g.url + ' ' + (g.city || '') + ' ' + (g.area || '') + ' ' + anc(placeOf(g)).map((x) => PM[x].name_ru + ' ' + PM[x].name_bg + ' ' + PM[x].name_en).join(' ')).toLowerCase().includes(q) };
// Search ignores the tree: it looks through the whole catalog.
const inSel = (g) => (S.q ? match(g) : inPlace(g, S.place));
async function load() {
  const [{ data, error }, ps, cs, scs, pl, rj, td] = await Promise.all([sb.from('social_groups').select('*').order('created_at'), sb.from('social_posts').select('group_id'),
    sb.from('social_group_candidates').select('*').order('members', { ascending: false, nullsFirst: false }), sb.from('social_group_scans').select('*').order('created_at'),
    sb.from('geo_places').select('*').order('sort'), sb.rpc('group_rejects'), sb.rpc('group_today')]);
  const rs = await sb.rpc('group_results'); RES = {}; for (const x of rs.data || []) RES[x.group_id] = x;
  const rv = await sb.rpc('admin_group_reviews'); RV = Array.isArray(rv.data) ? rv.data : [];
  const sg = await sb.rpc('admin_group_suggesters'); SUG = {}; for (const x of sg.data || []) (SUG[x.candidate_id] = SUG[x.candidate_id] || []).push(x);
  if (error) { $('#gate').textContent = 'Ошибка: ' + error.message; return false }
  if (pl.error || !(pl.data || []).length) { $('#gate').textContent = 'Нет справочника мест: примените supabase/082_groups_world.sql.'; return false }
  PL = pl.data; PM = {}; KIDS = {}; for (const p of PL) { PM[p.id] = p; (KIDS[p.parent_id || ''] = KIDS[p.parent_id || ''] || []).push(p) }
  for (const k in KIDS) KIDS[k].sort((a, b) => a.sort - b.sort || a.name_ru.localeCompare(b.name_ru, 'ru'));
  TODAY = {}; for (const x of td.data || []) TODAY[x.group_id] = x.n;
  REJ = {}; for (const x of rj.data || []) REJ[x.group_id] = x.n;
  G = data || []; C = cs.data || []; SC = scs.data || []; POSTS = {}; for (const x of ps.data || []) POSTS[x.group_id] = (POSTS[x.group_id] || 0) + 1; return true;
}
// ── tree ──
const OPEN = new Set(JSON.parse(localStorage.getItem('og-grp-tree') || '["world","eu","me","bg","de"]'));
function side() {
  const cnt = (id) => G.filter((g) => inPlace(g, id)).length;
  const dot = (id) => { const L = G.filter((g) => inPlace(g, id)); return L.some((g) => (REJ[g.id] || 0) > 0 || g.alive === false) ? '<i class="dot r"></i>' : L.some(overdue) || C.some((c) => c.status === 'new' && inPlace(c, id)) ? '<i class="dot"></i>' : '' };
  const node = (p, lvl) => {
    const kids = KIDS[p.id] || [], n = cnt(p.id), open = OPEN.has(p.id) || (S.place && anc(S.place).includes(p.id) && S.place !== p.id);
    const car = kids.length ? `<span class="car" data-tg="${p.id}">${open ? '▾' : '▸'}</span>` : '<span class="car"></span>';
    const plan = !n && p.plan === 'queued' ? '<em class="pl">в очереди</em>' : '';
    let h = `<button class="tn${S.place === p.id && !S.qv && S.view !== 'rev' && S.view !== 'map' ? ' a' : ''}${n ? '' : ' empty'}" data-pl="${p.id}" style="padding-left:${8 + lvl * 14}px">${car}<span class="fl">${p.flag || ''}</span><span>${esc(p.name_ru)}</span>${dot(p.id)}${plan}<em>${n}</em></button>`;
    if (open) for (const k of kids) h += node(k, lvl + 1);
    return h;
  };
  const nC = C.filter((g) => g.status === 'new').length;
  $('#side').innerHTML = `<h4>Быстрые списки</h4>${Object.entries(QV).map(([k, [l, f]]) => { const n = G.filter(f).length; return `<button class="tn${S.qv === k ? ' a' : ''}" data-qv="${k}"><span>${l}</span><em${k === 'recheck' || k === 'rej' ? (n ? ' style="color:var(--danger)"' : '') : ''}>${n}</em></button>` }).join('')}
   <button class="tn" data-cand="1"><span>Кандидаты на проверку</span><em${nC ? ' style="color:var(--brand-strong)"' : ''}>${nC}</em></button>
   <button class="tn${S.view === 'rev' ? ' a' : ''}" data-view="rev"><span>Решить (Явор)</span><em${RV.length ? ' style="color:var(--danger)"' : ''}>${RV.length}</em></button>
   <button class="tn${S.view === 'map' ? ' a' : ''}" data-view="map"><span>Карта покрытия</span><em></em></button>
   <h4>Где живут участники</h4>${(KIDS[''] || []).map((p) => node(p, 0)).join('')}
   <div class="note" style="margin:10px 8px">Серым: мест без групп. Красная точка: отказы или группа не отвечает. Жёлтая: пора перепроверить или есть кандидаты.</div>`;
}
const dealPills = (d) => (d.includes('s') ? '<span class="pill s">Продажа</span>' : '') + (d.includes('r') ? '<span class="pill r">Аренда</span>' : '');
function regOpts(v) { return OGG.areas().map(([a, cs]) => `<optgroup label="${esc(a)}"><option value="${esc(a)}" ${v === a ? 'selected' : ''}>${esc(a)}${a === OGG.ALL ? '' : ' — вся'}</option>${cs.map((c) => `<option ${v === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</optgroup>`).join('') }
function placeOpts(v) { const out = []; const walk = (p, l) => { if (p.kind !== 'world' && p.kind !== 'region') out.push(`<option value="${p.id}" ${v === p.id ? 'selected' : ''}>${'\u2003'.repeat(Math.max(0, l - 2))}${p.flag ? p.flag + ' ' : ''}${esc(p.name_ru)}</option>`); else if (p.kind === 'region') out.push(`<optgroup label="${esc(p.name_ru)}">`); for (const k of KIDS[p.id] || []) walk(k, l + 1); if (p.kind === 'region') out.push('</optgroup>') }; for (const p of KIDS[''] || []) walk(p, 0); return out.join('') }
const ago = (d) => d ? new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) : '—';
const ACTS = [['', 'неизвестно'], ['3', 'очень активная'], ['2', 'активная'], ['1', 'пишут редко'], ['0', 'затихла']];
const FBY = { name: 'по названию', agent: 'заполнил Явор', admin: 'заполнили вы, Явор не меняет' };
const BY = { admin: 'вы', agent: 'Явор', user: 'пользователь' };
function row(g) {
  const N = OGG.NET[g.network] || OGG.NET.other, pid = placeOf(g);
  const cond = [g.types && g.types.length && 'только: ' + TYPES.filter(([k]) => g.types.includes(k)).map((x) => x[1].toLowerCase()).join(', '), g.segment && (g.segment === 'high' ? 'дорогие объекты' : 'недорогие объекты'), g.section && 'раздел «' + g.section + '»', g.no_link && 'без ссылок', g.price_req && 'цена обязательна', g.must_join && 'надо вступить', g.min_days && 'раз в ' + g.min_days + ' дн.'].filter(Boolean).join(' · ');
  return `<tr data-card="${g.id}" class="${CARD === g.id ? 'sel' : ''}${g.enabled ? '' : ' off'}"><td><span class="nw ${g.network}">${N[1]}</span></td><td class="nm"><b>${esc(g.name || '(без названия)')}${g.own ? ' <span class="pill ok">наш</span>' : ''}${g.alive === false ? ' <span class="pill no">не отвечает</span>' : ''}${g.activity === 0 ? ' <span class="pill no">затихла</span>' : g.activity === 3 ? ' <span class="pill ok">очень активная</span>' : ''}${REJ[g.id] ? ` <span class="pill no" title="За 90 дней">отказы: ${REJ[g.id]}</span>` : ''}</b><small>${esc(pathOf(pid))} · об объектах: ${esc(OGG.label(g))}</small></td>
   <td>${dealPills(g.deal)}</td><td>${esc(g.lang)}</td><td>${g.members ? Number(g.members).toLocaleString('bg-BG') : '—'}</td><td>${accTag(g.broker_access)}</td><td>${accTag(g.owner_access)}</td><td class="cond">${esc(cond) || '—'}</td>
   <td class="chk${overdue(g) ? ' old' : ''}">${g.rules_at ? ago(g.rules_at) + (g.rules_by ? ' · ' + BY[g.rules_by] : '') : '<span class="mute">не проверяли</span>'}${overdue(g) ? '<br>пора' : ''}</td><td>${POSTS[g.id] || 0}</td><td><button class="tog ${g.enabled ? '' : 'off'}" data-tog="${g.id}" title="вкл/выкл"></button></td></tr>`;
}
function list() {
  const base = G.filter((g) => S.qv ? QV[S.qv][1](g) && (!S.q || match(g)) : inSel(g));
  const L = base.filter((g) => (!S.net || g.network === S.net || (S.net === 'fb' && g.network === 'mp')) && (!S.deal || g.deal.includes(S.deal)) &&
    (!S.acc || (S.acc === 'b' ? g.broker_access === 'ok' : S.acc === 'o' ? g.owner_access === 'ok' : S.acc === 'a' ? (g.broker_access === 'admin' || g.owner_access === 'admin') : g.broker_access === 'no' && g.owner_access === 'no')));
  const pl = PM[S.place];
  $('#bc').innerHTML = S.q ? 'Поиск по всему каталогу' : S.qv ? 'Быстрый список' : pl ? anc(S.place).reverse().map((x) => `<a href="#" data-pl="${x}">${esc(PM[x].name_ru)}</a>`).join(' › ') : '';
  $('#ttl').textContent = S.q ? `«${S.q}»` : S.qv ? QV[S.qv][0] : pl ? (pl.flag ? pl.flag + ' ' : '') + pl.name_ru : 'Весь мир';
  $('#sub').textContent = S.qv || S.q ? '' : !pl || pl.kind === 'world' || pl.kind === 'region' ? 'Выберите страну или город слева. Объекты в постах: в Болгарии.' : countryOf(S.place) === 'bg' ? 'Группы, где участники живут в Болгарии: местные и иностранцы (язык группы).' : `Группы, где участники живут: ${pathOf(S.place)}. Объекты в постах: в Болгарии.`;
  $('#kp').innerHTML = `<div><b>${base.length}</b><span>в каталоге</span></div><div><b>${base.filter((g) => g.enabled && g.broker_access === 'ok').length}</b><span>брокерам можно</span></div><div><b>${base.filter((g) => g.enabled && g.owner_access === 'ok').length}</b><span>собственникам можно</span></div><div class="w"><b>${base.filter((g) => g.enabled && (g.broker_access === 'admin' || g.owner_access === 'admin')).length}</b><span>через админа</span></div>` +
    `<div class="r"><b>${base.filter(overdue).length}</b><span>пора перепроверить</span></div>`;
  const nC = C.filter((g) => inSel(g) && g.status === 'new').length, nU = C.filter((g) => g.status === 'new' && g.source === 'user').length;
  $('#fView').children[1].innerHTML = `Кандидаты${nC ? ' (' + nC + ')' : ''}${nU ? ` <span class="pill ok" title="Предложили брокеры и собственники">+${nU} от пользователей</span>` : ''}`;
  $('#fView').children[2].innerHTML = `Решить${RV.length ? ` <span class="pill r">${RV.length}</span>` : ''}`;
  $('#catT').style.display = S.view === 'cat' ? '' : 'none'; $('#candBox').style.display = S.view === 'cand' ? '' : 'none';
  $('#revBox').style.display = S.view === 'rev' ? '' : 'none'; $('#mapBox').style.display = S.view === 'map' ? '' : 'none'; $('#fBar').style.display = $('#kp').style.display = S.view === 'rev' || S.view === 'map' ? 'none' : '';
  if (S.view === 'cand') { cands(); return }
  if (S.view === 'rev') { revs(); return }
  if (S.view === 'map') { covMap(); return }
  $('#tb').innerHTML = L.map(row).join('') || `<tr><td colspan="11" class="mute" style="padding:20px">${G.length ? 'Здесь групп нет.' + (pl && pl.plan === 'queued' ? ' Страна в очереди у агента Явора.' : '') : 'Каталог пуст — нажмите «Добавить списком».'}</td></tr>`;
}
function draw() { side(); list(); if (CARD) card() }
// ── group card ──
const FLAGS = [['no_link', 'Без ссылок'], ['price_req', 'Цена обязательна'], ['must_join', 'Надо вступить'], ['own', 'Наш канал']];
// What the group is about (111_group_match.sql); price limits are in social-groups.js (HIGH, LOW).
const TYPES = [['flat', 'Квартиры'], ['house', 'Дома'], ['plot', 'Участки'], ['com', 'Офисы и магазины'], ['park', 'Гаражи и паркоместа']];
const SEGS = [['', 'любая'], ['high', 'только дорогие: от €250 000 или €1000/мес'], ['low', 'только недорогие: до €80 000 или €500/мес']];
const KINDS = [['', '—'], ['re', 'о недвижимости'], ['com', 'сообщество'], ['flea', 'барахолка']];
const factTxt = (g) => [g.kind && (KINDS.find(([k]) => k === g.kind) || [])[1], g.types && g.types.length && TYPES.filter(([k]) => g.types.includes(k)).map((x) => x[1].toLowerCase()).join(', '), g.segment && (g.segment === 'high' ? 'дорогие объекты' : 'недорогие объекты'), g.activity != null && (ACTS.find(([k]) => k === String(g.activity)) || [])[1] + (g.activity_note ? ' (' + g.activity_note + ')' : '')].filter(Boolean).join(' · ');
function seg(name, v) { return `<div class="opts" data-seg="${name}">${Object.entries(ACC).map(([k, [l, c]]) => `<button type="button" class="${v === k ? 'on ' + c : ''}" data-v="${k}">${l}</button>`).join('')}</div>` }
function card() {
  const g = G.find((x) => x.id === CARD); if (!g) { CARD = null; $('#card').classList.remove('o'); return }
  const N = OGG.NET[g.network] || OGG.NET.other, pid = placeOf(g);
  $('#card').innerHTML = `<div style="display:flex;gap:10px;align-items:flex-start"><span class="nw ${g.network}">${N[1]}</span><div style="flex:1;min-width:0"><div class="mute" style="font-size:12.5px">${esc(pathOf(pid))}</div><h2>${esc(g.name || '(без названия)')}</h2><a class="mute" href="${esc(OGG.href(g.url))}" target="_blank" rel="noopener" style="font-size:13px;word-break:break-all">${esc(g.url)}</a></div><button class="b sm" data-cardx>✕</button></div>
  <div class="sec"><h5>Группа</h5><div class="two"><label>Название<input data-c="name" value="${esc(g.name)}"></label><label>Ссылка<input data-c="url" value="${esc(g.url)}"></label>
   <label>Язык<input data-c="lang" value="${esc(g.lang)}"></label><label>Участники<input data-c="members" type="number" value="${g.members ?? ''}"></label></div></div>
  <div class="sec"><h5>Где</h5><div class="two"><label>Где живут участники<select data-c="place_id">${placeOpts(pid)}</select></label><label>О каких объектах<select data-c="where">${regOpts(OGG.label(g))}</select></label>
   <label>Что публикуют<select data-c="deal"><option value="sr" ${g.deal === 'sr' ? 'selected' : ''}>Продажа и аренда</option><option value="s" ${g.deal === 's' ? 'selected' : ''}>Продажа</option><option value="r" ${g.deal === 'r' ? 'selected' : ''}>Аренда</option></select></label>
   <label>Показывать в «Купувачи от чужбина»<select data-c="abroad"><option value="">нет, местная группа</option><option value="1" ${g.country ? 'selected' : ''}>да</option></select></label></div></div>
  ${'kind' in g ? `<div class="sec"><h5>О чём группа</h5><div class="flags">${TYPES.map(([k, l]) => { const on = (g.types || []).includes(k); return `<label class="${on ? 'on' : ''}"><input type="checkbox" data-ty="${k}" ${on ? 'checked' : ''}>${l}</label>` }).join('')}</div>
   <div class="mute" style="font-size:12px;margin-top:6px">Ничего не отмечено: любая недвижимость. Если отметить, группу увидят только в объектах этих типов.</div>
   <div class="two" style="margin-top:8px"><label>Цена объектов<select data-c="segment">${SEGS.map(([k, l]) => `<option value="${k}" ${(g.segment || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label>Вид группы<select data-c="kind">${KINDS.map(([k, l]) => `<option value="${k}" ${(g.kind || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
   ${'activity' in g ? `<label>Активность<select data-c="activity">${ACTS.map(([k, l]) => `<option value="${k}" ${String(g.activity ?? '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}</div>
   ${'facts_by' in g ? `<div class="mute" style="font-size:12px;margin-top:6px">${[g.facts_by && FBY[g.facts_by], g.facts_at && 'Явор читал ' + ago(g.facts_at), g.activity_note && 'активность: ' + esc(g.activity_note) + (g.activity_at ? ', ' + ago(g.activity_at) : '')].filter(Boolean).join(' · ') || 'Явор ещё не читал эту группу'}</div>` : ''}</div>` : ''}
  <div class="sec"><h5>Кто может публиковать</h5><div class="two"><div class="box"><label>Брокер / агентство</label>${seg('broker_access', g.broker_access)}</div><div class="box"><label>Собственник</label>${seg('owner_access', g.owner_access)}</div></div>
   <div class="mute" style="font-size:12px;margin-top:6px">«Через админа» = сначала спросить админа, платная реклама или только ответом на вопрос участника. Пользователь видит это предупреждение.</div></div>
  <div class="sec"><h5>Условия поста</h5><div class="flags">${FLAGS.map(([k, l]) => `<label class="${g[k] ? 'on' : ''}"><input type="checkbox" data-c="${k}" ${g[k] ? 'checked' : ''}>${l}</label>`).join('')}</div>
   <div class="two" style="margin-top:8px"><label>Раздел группы<input data-c="section" value="${esc(g.section)}" placeholder="Kaufen & Verkaufen"></label><label>Не чаще раза в, дней<input data-c="min_days" type="number" min="1" max="365" value="${g.min_days ?? ''}" placeholder="7"></label>
   ${'daily_max' in g ? `<label>Постов в день от всех пользователей<input data-c="daily_max" type="number" min="1" max="50" value="${g.daily_max ?? ''}" placeholder="${OGG.quotaAuto(g)} (по размеру)"></label>` : ''}
   <label>Контакт админа<input data-c="admin_contact" value="${esc(g.admin_contact)}" placeholder="@ник или имя"></label><label>Риск<select data-c="risk"><option value="">—</option>${[['low', 'низкий'], ['mid', 'средний'], ['high', 'высокий']].map(([k, l]) => `<option value="${k}" ${g.risk === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div></div>
  <div class="sec"><h5>Правила</h5><label class="full">Кратко для пользователей (BG)<textarea data-c="rules" rows="3">${esc(g.rules)}</textarea></label>
   <label class="full">Цитата правил на языке группы<textarea data-c="rules_quote" rows="3" placeholder="Скопируйте текст правил из раздела «Информация»">${esc(g.rules_quote)}</textarea></label>
   <label class="full">Откуда<input data-c="rules_src" value="${esc(g.rules_src)}" placeholder="Раздел «About», закреплённый пост, ответ админа"></label>
   <div class="mute" style="font-size:12px;margin-top:6px">${g.rules_at ? 'Проверено ' + ago(g.rules_at) + (g.rules_by ? ' · ' + BY[g.rules_by] : '') + (g.rules_conf ? ' · уверенность ' + ({ high: 'высокая', mid: 'средняя', low: 'низкая' }[g.rules_conf]) : '') : 'Правила не проверялись'}${g.recheck_at ? ' · следующая проверка ' + ago(g.recheck_at) : ''}</div></div>
  <div class="sec"><h5>Как работает у пользователей</h5><div class="kp" style="margin:0"><div><b>${POSTS[g.id] || 0}</b><span>публикаций</span></div><div><b>${TODAY[g.id] || 0} / ${OGG.quota(g)}</b><span>сегодня, лимит</span></div><div${REJ[g.id] ? ' class="r"' : ''}><b>${REJ[g.id] || 0}</b><span>отказов за 90 дней</span></div><div><b>${(RES[g.id] || {}).views || 0}</b><span>просмотров за 90 дней</span></div><div><b>${(RES[g.id] || {}).leads || 0}</b><span>заявок за 90 дней</span></div><div><b>${g.alive === false ? 'нет' : 'да'}</b><span>группа отвечает</span></div></div></div>
  <div style="display:flex;gap:8px;margin-top:16px;align-items:center"><button class="b p" data-csave>Сохранить</button><label style="display:flex;gap:6px;align-items:center;font-size:13px;font-weight:600"><input type="checkbox" data-c="checked" style="width:auto">правила проверил сейчас</label><span class="sp"></span><button class="b sm" data-del="${g.id}" style="color:var(--danger)">Удалить</button></div>`;
  $('#card').classList.add('o');
}
async function cardSave() {
  const g = G.find((x) => x.id === CARD), f = (k) => $('#card').querySelector(`[data-c="${k}"]`), sv = (k) => ($('#card').querySelector(`[data-seg="${k}"] .on`) || {}).dataset?.v || g[k];
  const d = OGG.detect(f('url').value); if (!d) return alert('Ссылка не похожа на адрес группы');
  const ba = sv('broker_access'), oa = sv('owner_access'), pid = f('place_id').value, now = new Date().toISOString();
  // Old fields stay in sync: Pro and Owner read who/ads/owner_ok/country until stage 3.
  const ads = ba === 'ok' ? 'ok' : ba === 'no' ? (oa === 'no' ? 'no' : (g.ads && g.ads !== 'ok' && g.ads !== 'no' ? g.ads : 'admin')) : (['paid', 'reply'].includes(g.ads) ? g.ads : 'admin');
  const checked = f('checked').checked, ty = [...$('#card').querySelectorAll('[data-ty]:checked')].map((x) => x.dataset.ty);
  const patch = { name: f('name').value.trim() || null, url: d.url, network: d.network, lang: f('lang').value.trim() || 'BG', members: parseInt(f('members').value, 10) || null,
    place_id: pid, ...OGG.where(f('where').value), deal: f('deal').value, country: f('abroad').value ? (isAbroad(pid) ? iso(pid) : (g.country && !isAbroad(pid) && g.country !== 'BG' ? g.country : 'INT')) : null,
    broker_access: ba, owner_access: oa, who: ba === 'no' && oa !== 'no' ? 'owners' : 'all', ads, owner_ok: oa === 'ok' && ba !== 'ok',
    no_link: f('no_link').checked, price_req: f('price_req').checked, must_join: f('must_join').checked, own: f('own').checked,
    section: f('section').value.trim() || null, min_days: parseInt(f('min_days').value, 10) || null, ...(f('daily_max') ? { daily_max: Math.min(50, Math.max(0, parseInt(f('daily_max').value, 10) || 0)) || null } : {}), admin_contact: f('admin_contact').value.trim() || null, risk: f('risk').value || null,
    rules: f('rules').value.trim() || null, rules_quote: f('rules_quote').value.trim() || null, rules_src: f('rules_src').value.trim() || null, updated_at: now,
    ...(f('kind') ? { types: ty.length ? ty : null, segment: f('segment').value || null, kind: f('kind').value || null } : {}),
    ...(checked ? { rules_at: now, rules_by: 'admin', rules_conf: 'high', recheck_at: new Date(Date.now() + 30 * 864e5).toISOString() } : {}) };
  if ('facts_by' in g && f('kind')) {
    const k = (x) => JSON.stringify([x.kind || null, [...(x.types || [])].sort(), x.segment || null]);
    if (k(patch) !== k(g)) patch.facts_by = 'admin'; // set by hand: Явор leaves it alone
    const a = f('activity').value === '' ? null : +f('activity').value;
    if (a !== (g.activity ?? null)) Object.assign(patch, { activity: a, activity_note: a == null ? null : 'отмечено вручную', activity_at: a == null ? null : now });
  }
  const { error } = await sb.from('social_groups').update(patch).eq('id', CARD); if (error) return alert(error.message);
  await load(); draw();
}
// ── candidates found by the AI ──
// Links the admin already opened (kept in this browser), so a long list is easy to work through.
const OPENED = new Set(JSON.parse(localStorage.getItem('og-grp-open') || '[]'));
const ORD = { new: 0, approved: 1, rejected: 2 };
const KIND = { broker: 'брокер', owner: 'собственник' };
function sugBy(g) {
  const L = SUG[g.id] || [];
  const who = L.slice(0, 3).map((x) => `${esc(x.full_name || 'без имени')} (${KIND[x.kind] || x.kind || '—'})`).join(', ');
  return `<div style="margin-bottom:4px"><span class="pill ok">от пользователя</span> ${who}${L.length > 3 ? ' и ещё ' + (L.length - 3) : ''}${L.length > 1 ? ` · <b>${L.length} рекомендуют</b>` : ''}</div>`;
}
function cands() {
  const A = C.filter((g) => inSel(g) && (!S.src || (S.src === 'user' ? g.source === 'user' : g.source !== 'user')) && (!S.net || g.network === S.net) && (!S.deal || g.deal.includes(S.deal)) && (!S.q || ((g.name || '') + g.url).toLowerCase().includes(S.q)));
  const L = A.filter((g) => S.done || g.status === 'new').sort((a, b) => ORD[a.status] - ORD[b.status]);
  const N = L.filter((g) => g.status === 'new'), nOk = A.filter((g) => g.status === 'approved').length, nNo = A.filter((g) => g.status === 'rejected').length;
  for (const id of [...PICK]) if (!N.some((g) => g.id === id)) PICK.delete(id);
  const dsel = (g) => `<select data-cd="${g.id}" style="padding:4px 6px;font-size:12.5px"><option value="sr" ${g.deal === 'sr' ? 'selected' : ''}>Продажа и аренда</option><option value="s" ${g.deal === 's' ? 'selected' : ''}>Продажа</option><option value="r" ${g.deal === 'r' ? 'selected' : ''}>Аренда</option></select>`;
  const dealTxt = (d) => ({ s: 'Продажа', r: 'Аренда', sr: 'Продажа и аренда' }[d] || d);
  const tr = (g) => {
    const st = g.status, op = OPENED.has(g.id);
    const act = st === 'new' ? `<button class="b p sm" data-ok="${g.id}">Одобрить</button> <button class="b sm" data-no="${g.id}" title="Отклонить: больше не предлагать">✕</button>`
      : st === 'approved' ? `<span class="pill ok">✓ Добавлена в каталог</span>` : `<span class="pill no">Отклонена</span> <button class="b sm" data-undo="${g.id}">Вернуть</button>`;
    return `<tr data-cid="${g.id}" class="st-${st}"><td>${st === 'new' ? `<input type="checkbox" class="cb" data-pick="${g.id}" ${PICK.has(g.id) ? 'checked' : ''}>` : ''}</td><td><span class="nw ${g.network}">${OGG.NET[g.network][1]}</span></td>
   <td class="nm"><b>${esc(g.name || '(без названия)')}</b><a href="${esc(OGG.href(g.url))}" target="_blank" rel="noopener" data-open="${g.id}">${esc(g.url)}</a>${op && st === 'new' ? ' <span class="pill" title="Вы уже открывали эту ссылку">открывали</span>' : ''}</td><td>${esc(pathOf(placeOf(g)))}</td><td>${st === 'new' ? dsel(g) : dealTxt(g.deal)}</td><td>${esc(g.lang)}</td>
   <td>${g.members ? Number(g.members).toLocaleString('bg-BG') : '—'}${g.network === 'tg' && g.members ? '<div class="mute" style="font-size:11px">по t.me</div>' : ''}</td><td class="nt">${g.broker_access || g.owner_access ? `<div style="margin-bottom:4px">Брокер: ${accTag(g.broker_access || 'ok')} · Собственник: ${accTag(g.owner_access || 'ok')}${g.found_by === 'yavor' ? ' <span class="pill">Явор</span>' : ''}</div>` : ''}${factTxt(g) ? `<div style="margin-bottom:4px">${esc(factTxt(g))}</div>` : ''}${g.rules_quote ? `<div style="font-style:italic;margin-bottom:4px">„${esc(g.rules_quote)}“</div>` : ''}${g.source === 'user' ? sugBy(g) : ''}${esc(g.note || '')}${g.who === 'owners' ? ' <span class="pill r">только собственники</span>' : ''}<div style="font-size:11px">${g.source === 'user' ? 'предложено' : 'найдено'} ${new Date(g.found_at).toLocaleDateString('ru-RU')}</div></td>
   <td style="white-space:nowrap">${act}</td></tr>`;
  };
  $('#candBox').innerHTML = A.length ? `<div class="bulk"><label style="display:flex;gap:6px;align-items:center;font-weight:700"><input type="checkbox" class="cb" id="pickAll" ${PICK.size && PICK.size === N.length ? 'checked' : ''} ${N.length ? '' : 'disabled'}>все</label><button class="b p sm" id="okPick" ${PICK.size ? '' : 'disabled'}>Одобрить отмеченные (${PICK.size})</button><button class="b sm" id="noPick" ${PICK.size ? '' : 'disabled'}>Отклонить отмеченные</button>
   <select id="fSrc" style="padding:4px 6px;font-size:12.5px"><option value="">ИИ и пользователи</option><option value="user" ${S.src === 'user' ? 'selected' : ''}>Только от пользователей</option><option value="ai" ${S.src === 'ai' ? 'selected' : ''}>Только ИИ</option></select>
   <span class="mute">Ждут решения: <b style="color:var(--ink)">${A.length - nOk - nNo}</b> · добавлено ${nOk} · отклонено ${nNo}</span><span style="flex:1"></span><label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" class="cb" id="showDone" ${S.done ? 'checked' : ''}>показывать обработанные</label></div>
  ${L.length ? `<table class="cand"><thead><tr><th></th><th></th><th>Группа / канал</th><th>Где живут участники</th><th>Что</th><th>Язык</th><th>Участники</th><th>Почему подходит</th><th></th></tr></thead><tbody>${L.map(tr).join('')}</tbody></table>` : '<div class="tip" style="background:var(--bg)">Все кандидаты здесь разобраны.</div>'}`
    : `<div class="tip" style="background:var(--bg)">${S.src ? '<button class="b sm" id="srcAll">Показать всех</button> ' : ''}${C.length ? 'Здесь кандидатов нет.' : 'Кандидатов пока нет.'} Нажмите «🔎 Найти группы (ИИ)», чтобы ИИ поискал группы для города.</div>`;
}

// ── «Решить»: what Yavor proposes (083_yavor.sql). Nothing changes until "Принять". ──
const RVK = { rules: ['Правила изменились', ''], rejects: ['Много отказов у пользователей', ''], dead: ['Группы больше нет', 'dead'] };
function revs() {
  const L = RV.filter((r) => !S.q || ((r.group.name || '') + r.group.url).toLowerCase().includes(S.q));
  const it = (r) => {
    const g = r.group || {}, p = r.proposal || {}, was = p.was || g;
    const ch = [p.broker_access && p.broker_access !== was.broker_access ? `Брокер: ${accTag(was.broker_access)} → ${accTag(p.broker_access)}` : '', p.owner_access && p.owner_access !== was.owner_access ? `Собственник: ${accTag(was.owner_access)} → ${accTag(p.owner_access)}` : '', p.enabled === false ? '<b style="display:inline;color:var(--danger)">выключить группу</b>' : ''].filter(Boolean).join(' · ');
    return `<div class="rv"><div style="flex:1;min-width:0"><span class="k ${RVK[r.kind][1]}">${RVK[r.kind][0]}</span><b>${esc(g.name || g.url)}</b><span class="mute" style="font-size:12.5px">${esc(pathOf(g.place_id || 'bg'))} · <a href="${esc(OGG.href(g.url))}" target="_blank" rel="noopener">${esc(g.url)}</a></span>
      <p>${esc(r.note || '')}</p>${p.rules_quote ? `<p style="font-style:italic">„${esc(p.rules_quote)}“</p>` : ''}${ch ? `<p>${ch}</p>` : ''}
      <div class="acts"><button class="b p sm" data-rv="${r.id}" data-rvok="1">Принять</button><button class="b sm" data-rv="${r.id}" data-rvok="0">Оставить как есть</button>${G.some((x) => x.id === g.id) ? `<button class="b sm" data-card="${g.id}">Карточка группы</button>` : ''}<span class="mute" style="font-size:12px;align-self:center">Явор · ${new Date(r.created_at).toLocaleDateString('ru-RU')}</span></div></div></div>`;
  };
  $('#ttl').textContent = 'Решить'; $('#bc').innerHTML = 'Предложения агента Явора'; $('#sub').textContent = 'Явор сам ничего не меняет. «Принять» применяет его предложение, «Оставить как есть» закрывает карточку. Правила группы снова проверяются через 30 дней.';
  $('#revBox').innerHTML = L.length ? L.map(it).join('') : '<div class="tip" style="background:var(--bg)">Пусто. Сюда приходят группы, где изменились правила, много отказов или группы больше нет.</div>';
}
async function revDecide(id, ok) {
  const r = RV.find((x) => x.id === id);
  const { error } = await sb.rpc('admin_group_review_decide', { p_id: id, p_accept: ok });
  if (error) return alert(error.message);
  if (DEMO) { RV = RV.filter((x) => x.id !== id); const g = G.find((x) => x.id === r.group.id); if (g && ok) { const p = r.proposal; for (const k of ['broker_access', 'owner_access', 'rules_quote', 'enabled']) if (p[k] !== undefined && p[k] !== '') g[k] = p[k] } draw(); return }
  await load(); draw();
}
// ── coverage map: where members live × FB/TG, how many active groups a broker or an owner can use ──
function covMap() {
  const act = (g) => g.enabled && g.alive !== false;
  const stat = (id) => { const L = G.filter((g) => act(g) && inPlace(g, id)); return { fb: L.filter((g) => g.network === 'fb' || g.network === 'mp').length, tg: L.filter((g) => g.network === 'tg').length, b: L.filter((g) => g.broker_access === 'ok').length, o: L.filter((g) => g.owner_access === 'ok').length, a: L.filter((g) => g.broker_access === 'admin' || g.owner_access === 'admin').length, n: L.length, c: C.filter((c) => c.status === 'new' && inPlace(c, id)).length } };
  const rows = []; const walk = (p, l) => { if (p.kind === 'country' || p.kind === 'area' || p.kind === 'city') rows.push([p, l]); for (const k of KIDS[p.id] || []) walk(k, p.kind === 'world' || p.kind === 'region' ? l : l + 1) };
  for (const p of KIDS[''] || []) walk(p, 0);
  const all = rows.map(([p, l]) => [p, l, stat(p.id)]), mx = Math.max(1, ...all.filter(([p]) => p.kind === 'country').map(([, , s]) => s.n));
  const lvl = (s) => { const k = Math.max(s.b, s.o); return k === 0 ? '<span class="lv none">пусто</span>' : k < 3 ? '<span class="lv few">мало</span>' : '<span class="lv good">есть</span>' };
  const PLN = { queued: 'в очереди', searching: 'Явор ищет', ready: 'готово' };
  const act2 = (p) => p.kind === 'country' && p.id !== 'bg' ? (p.plan === 'queued' || p.plan === 'searching' ? `<button class="b sm" data-plan="${p.id}" data-pv="">Снять с очереди</button>` : `<button class="b sm" data-plan="${p.id}" data-pv="queued">${p.plan === 'ready' ? 'Искать ещё' : 'В очередь Явору'}</button>`)
    : p.id.startsWith('bg') && p.kind !== 'country' ? `<button class="b sm" data-findreg="${esc(p.name_bg)}">Найти (ИИ)</button>` : '';
  const showSub = S.covAll;
  const vis = all.filter(([p, , s]) => p.kind === 'country' || showSub || s.n || s.c);
  $('#ttl').textContent = 'Карта покрытия'; $('#bc').innerHTML = 'Где у нас есть группы, а где пусто';
  $('#sub').textContent = 'Считаются включённые и живые группы. «Пусто» — ни одной группы, где брокеру или собственнику можно публиковать; «мало» — меньше трёх.';
  $('#mapBox').innerHTML = `<div class="bulk"><span class="mute">Стран: <b style="color:var(--ink)">${all.filter(([p]) => p.kind === 'country').length}</b> · пустых: <b style="color:var(--brand-strong)">${all.filter(([p, , s]) => p.kind === 'country' && !Math.max(s.b, s.o)).length}</b> · в очереди у Явора: <b style="color:var(--ink)">${PL.filter((p) => p.plan === 'queued' || p.plan === 'searching').length}</b></span><span style="flex:1"></span><label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" class="cb" id="covAll" ${showSub ? 'checked' : ''}>показать все города, даже пустые</label></div>
   <div style="overflow-x:auto"><table class="cov"><thead><tr><th>Где живут участники</th><th>Покрытие</th><th>Групп</th><th>FB</th><th>TG</th><th>Брокерам можно</th><th>Собств. можно</th><th>Кандидаты</th><th>План</th><th></th></tr></thead><tbody>
   ${vis.map(([p, l, s]) => `<tr class="${p.kind === 'country' ? 'c0' : 'sub'}"><td style="padding-left:${10 + l * 18}px"><a href="#" data-pl="${p.id}">${p.flag ? p.flag + ' ' : ''}${esc(p.name_ru)}</a></td><td>${lvl(s)}</td><td>${p.kind === 'country' ? `<span class="bar2" style="width:${Math.round(s.n * 80 / mx)}px"></span>` : ''}${s.n}</td><td>${s.fb || '<span class="mute">0</span>'}</td><td>${s.tg || '<span class="mute">0</span>'}</td><td>${s.b}</td><td>${s.o}</td><td>${s.c ? `<b>${s.c}</b>` : '<span class="mute">0</span>'}</td><td>${p.plan ? `<span class="pill${p.plan === 'ready' ? ' ok' : ''}">${PLN[p.plan]}</span>` : ''}</td><td>${act2(p)}</td></tr>`).join('')}</tbody></table></div>`;
}
async function decide(ids, ok) {
  const now = new Date().toISOString(), list = C.filter((g) => ids.includes(g.id));
  if (ok) {
    const have = new Set(G.map((g) => g.url.toLowerCase()));
    const rows = list.filter((g) => !have.has(g.url.toLowerCase())).map((g) => ({ network: g.network, url: g.url, name: g.name, area: g.area, city: g.city, place_id: placeOf(g),
      ...(g.broker_access ? { broker_access: g.broker_access } : {}), ...(g.owner_access ? { owner_access: g.owner_access } : {}), rules_quote: g.rules_quote || null, rules_src: g.rules_src || null, rules_by: g.rules_quote ? (g.found_by ? 'agent' : 'user') : null, rules_conf: g.rules_conf || null,
      ...(g.kind ? { kind: g.kind, types: g.types || null, segment: g.segment || null, facts_by: 'agent' } : {}), ...(g.activity != null ? { activity: g.activity, activity_note: g.activity_note || null, activity_at: g.seen_at || now } : {}),
      deal: (document.querySelector(`[data-cd="${g.id}"]`) || {}).value || g.deal, lang: g.lang, members: g.members, who: g.who === 'owners' || OWN_RX.test((g.name || '') + ' ' + (g.note || '')) ? 'owners' : 'all', source: g.source === 'user' ? 'user' : 'ai', alive: true, checked_at: g.network === 'tg' ? now : null }));
    if (rows.length && !(await insert(rows))) return;
  }
  const { error } = await sb.from('social_group_candidates').update({ status: ok ? 'approved' : 'rejected', decided_at: now }).in('id', ids);
  if (error) return alert(error.message);
  ids.forEach((id) => PICK.delete(id)); await load(); draw();
}
// ── AI search drawer ──
const fnCall = async (body) => { const { data: { session } } = await sb.auth.getSession(); const r = await fetch(SB_URL + '/functions/v1/telegram', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || r.status); return j };
const NETN = { fb: 'Facebook', tg: 'Telegram' };
function scans() {
  $('#scans').innerHTML = SC.length ? SC.map((x) => `<div class="scan"><span class="nw ${x.network}">${OGG.NET[x.network][1]}</span><b>${esc(x.city || x.area)}</b><span class="mute">${x.last_at ? new Date(x.last_at).toLocaleDateString('ru-RU') + ' · новых ' + x.found : 'ещё не искали'}</span>${x.error ? `<span class="pill no" title="${esc(x.error)}">ошибка</span>` : ''}<label style="display:flex;gap:4px;align-items:center;font-size:12px"><input type="checkbox" class="cb" data-week="${esc(x.area)}|${esc(x.city)}|${x.network}" ${x.weekly ? 'checked' : ''}>каждую неделю</label></div>`).join('') : '<div class="mute">Пока нигде.</div>';
}
async function runFind() {
  const v = $('#fReg').value, w = OGG.where(v), area = w.area || OGG.ALL, city = w.city || '';
  const nets = [$('#fFb').checked && 'fb', $('#fTg').checked && 'tg'].filter(Boolean);
  if (!nets.length) return;
  $('#runFind').disabled = true; $('#fst').innerHTML = `<span class="spin"></span> ИИ ищет группы для «${esc(v)}»: ${nets.map((n) => NETN[n]).join(' и ')}… 1–2 минуты`;
  const res = await Promise.all(nets.map((n) => fnCall({ action: 'groups_find', area, city, network: n }).then((j) => `${NETN[n]}: новых ${j.added}${city && j.local != null ? ' (именно «' + city + '»: ' + j.local + ')' : ''}${j.again ? ', уже были ' + j.again : ''}${j.dead ? ', мёртвых отброшено ' + j.dead : ''}`, (e) => `${NETN[n]}: ошибка (${e.message})`)));
  await Promise.all(nets.map((n) => sb.from('social_group_scans').update({ weekly: $('#fWeek').checked }).eq('area', area).eq('city', city).eq('network', n)));
  $('#runFind').disabled = false; $('#fst').textContent = res.join(' · ');
  await load(); S.view = 'cand'; S.place = placeFromWhere(v); [...$('#fView').children].forEach((x) => x.classList.toggle('a', x.dataset.v === 'cand')); draw(); scans();
}
function parse() {
  const seen = new Set(G.map((g) => g.url.toLowerCase())), loc = new Set(); P = [];
  for (const line of $('#ta').value.split('\n')) {
    if (!line.trim()) continue;
    const [u, ...rest] = line.split(/\s*\|\s*|\t/); const name = rest.join(' ').trim(); const d = OGG.detect(u);
    if (!d) { P.push({ st: 'bad', raw: line, why: 'не ссылка' }); continue }
    const k = d.url.toLowerCase();
    if (seen.has(k)) { P.push({ st: 'dup', ...d, name, why: 'уже в каталоге' }); continue }
    if (loc.has(k)) { P.push({ st: 'dup', ...d, name, why: 'повтор в списке' }); continue }
    loc.add(k); P.push({ st: 'ok', ...d, name });
  }
  const ok = P.filter((p) => p.st === 'ok').length;
  $('#pst').textContent = `${ok} новых · ${P.filter((p) => p.st === 'dup').length} дубликатов · ${P.filter((p) => p.st === 'bad').length} с ошибкой`;
  $('#prev').innerHTML = P.length ? `<table><thead><tr><th></th><th>Ссылка</th><th>Название</th><th>Итог</th></tr></thead><tbody>${P.map((p, i) => `<tr><td>${p.network ? `<span class="nw ${p.network}">${(OGG.NET[p.network] || OGG.NET.other)[1]}</span>` : ''}</td><td style="word-break:break-all">${esc(p.url || p.raw)}</td><td>${p.st === 'ok' ? `<input data-pn="${i}" value="${esc(p.name)}" placeholder="можно потом" style="width:100%;padding:5px 8px;font-size:12.5px">` : esc(p.name)}</td><td>${p.st === 'ok' ? '<span class="ok">✓ добавим</span>' : p.st === 'dup' ? `<span class="dup">⟳ ${p.why}</span>` : `<span class="bad">✕ ${p.why}</span>`}</td></tr>`).join('')}</tbody></table>
  <div class="foot"><button class="b p" id="save" ${ok ? '' : 'disabled'}>Сохранить ${ok} → ${esc($('#aReg').value)}</button><span class="mute">дубликаты и ошибки пропустим</span></div>` : '';
}
async function insert(rows) {
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await sb.from('social_groups').insert(rows.slice(i, i + 200));
    if (error) { alert('Ошибка: ' + error.message); return false }
  } return true;
}
async function save() {
  document.querySelectorAll('[data-pn]').forEach((el) => { P[+el.dataset.pn].name = el.value.trim() });
  const w = OGG.where($('#aReg').value), deal = $('#aDeal').value, lang = $('#aLang').value, rules = $('#aRules').value.trim() || null;
  const pl = $('#aPlace').value || placeFromWhere($('#aReg').value), own = OWN_RX.test(rules || '');
  const rows = P.filter((p) => p.st === 'ok').map((p) => { const o = own || OWN_RX.test(p.name || ''); return { network: p.network, url: p.url, name: p.name || null, ...w, deal, lang, rules, place_id: pl, who: o ? 'owners' : 'all', broker_access: o ? 'no' : 'ok', owner_access: 'ok', ...(isAbroad(pl) ? { country: iso(pl) } : {}) } });
  $('#save').disabled = true;
  if (!(await insert(rows))) { $('#save').disabled = false; return }
  $('#ta').value = ''; $('#prev').innerHTML = ''; $('#pst').textContent = `Сохранено: ${rows.length}`; $('#dr').classList.remove('o');
  await load(); draw();
}
// CSV: url;name;where;deal;lang;members;rules (comma, semicolon or tab)
async function csv(file) {
  const text = await file.text(); const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const sep = (lines[0].match(/\t/) ? '\t' : lines[0].split(';').length >= lines[0].split(',').length ? ';' : ',');
  const seen = new Set(G.map((g) => g.url.toLowerCase())); const rows = []; let skip = 0;
  for (const l of lines) {
    const c = l.split(sep).map((x) => x.trim().replace(/^"|"$/g, '')); const d = OGG.detect(c[0]);
    if (!d || seen.has(d.url.toLowerCase())) { skip++; continue } seen.add(d.url.toLowerCase());
    const wv = c[2] && (OGG.areas().some(([a, cs]) => a === c[2] || cs.includes(c[2]))) ? c[2] : (OGG.ALL);
    rows.push({ network: d.network, url: d.url, name: c[1] || null, ...OGG.where(wv), place_id: S.place && S.place !== 'world' ? S.place : placeFromWhere(wv), deal: ['s', 'r', 'sr'].includes(c[3]) ? c[3] : 'sr', lang: c[4] || 'BG', members: parseInt(String(c[5] || '').replace(/\D/g, ''), 10) || null, rules: c[6] || null });
  }
  if (!rows.length) { alert(`Новых ссылок нет (пропущено строк: ${skip}).`); return }
  if (!confirm(`Добавить ${rows.length} групп? Пропущено строк: ${skip} (заголовок, дубликаты или не ссылка).`)) return;
  if (await insert(rows)) { await load(); draw() }
}
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,[data-card],a[data-pl],.car'); if (!t) return;
  if (t.dataset.tg) { e.stopPropagation(); OPEN.has(t.dataset.tg) ? OPEN.delete(t.dataset.tg) : OPEN.add(t.dataset.tg); localStorage.setItem('og-grp-tree', JSON.stringify([...OPEN])); side(); return }
  if (t.dataset.pl !== undefined) { e.preventDefault(); S.place = t.dataset.pl; S.qv = ''; S.q = ''; $('#q').value = ''; OPEN.add(t.dataset.pl); if ((S.view === 'cand' && !t.matches('.tn')) || S.view === 'rev' || S.view === 'map') { S.view = 'cat'; [...$('#fView').children].forEach((x) => x.classList.toggle('a', x.dataset.v === 'cat')) } draw(); return }
  if (t.dataset.qv) { S.qv = S.qv === t.dataset.qv ? '' : t.dataset.qv; S.view = 'cat'; [...$('#fView').children].forEach((x) => x.classList.toggle('a', x.dataset.v === 'cat')); draw(); return }
  if (t.dataset.cand) { S.view = 'cand'; S.qv = ''; S.place = ''; [...$('#fView').children].forEach((x) => x.classList.toggle('a', x.dataset.v === 'cand')); draw(); return }
  if (t.id === 'srcAll') { S.src = ''; cands(); return }
  if (t.dataset.view) { S.view = t.dataset.view; S.qv = ''; [...$('#fView').children].forEach((x) => x.classList.toggle('a', x.dataset.v === S.view)); draw(); return }
  if (t.dataset.rv) { t.disabled = true; return revDecide(t.dataset.rv, t.dataset.rvok === '1') }
  if (t.dataset.plan) { const { error } = await sb.rpc('admin_place_plan', { p_id: t.dataset.plan, p_plan: t.dataset.pv || null }); if (error) return alert(error.message); PM[t.dataset.plan].plan = t.dataset.pv || null; draw(); return }
  if (t.dataset.findreg) { $('#fReg').innerHTML = regOpts(t.dataset.findreg); scans(); $('#dr2').classList.add('o'); return }
  if (t.parentElement && ['fNet', 'fDeal', 'fAcc'].includes(t.parentElement.id)) { [...t.parentElement.children].forEach((x) => x.classList.toggle('a', x === t)); S[{ fNet: 'net', fDeal: 'deal', fAcc: 'acc' }[t.parentElement.id]] = t.dataset.v; list(); return }
  if (t.parentElement && t.parentElement.id === 'fView') { [...t.parentElement.children].forEach((x) => x.classList.toggle('a', x === t)); S.view = t.dataset.v; draw(); return }
  if (t.parentElement && t.parentElement.dataset.seg) { const c = { ok: 'ok', admin: 'ad', no: 'no' }; [...t.parentElement.children].forEach((x) => x.className = x === t ? 'on ' + c[x.dataset.v] : ''); return }
  if (t.id === 'openFind') { $('#fReg').innerHTML = regOpts('Варна'); scans(); $('#dr2').classList.add('o'); return }
  if (t.dataset.close) { $('#' + t.dataset.close).classList.remove('o'); return }
  if (t.id === 'runFind') { runFind(); return }
  if (t.id === 'runCheck') { t.disabled = true; $('#cst').innerHTML = '<span class="spin"></span> проверяю…'; try { const j = await fnCall({ action: 'groups_check' }); $('#cst').textContent = `живых ${j.ok}, не отвечают ${j.dead}`; await load(); draw() } catch (er) { $('#cst').textContent = 'Ошибка: ' + er.message } t.disabled = false; return }
  if (t.dataset.ok) { decide([t.dataset.ok], true); return }
  if (t.dataset.undo) { const { error } = await sb.from('social_group_candidates').update({ status: 'new', decided_at: null }).eq('id', t.dataset.undo); if (error) return alert(error.message); await load(); draw(); return }
  if (t.dataset.no) { decide([t.dataset.no], false); return }
  if (t.id === 'okPick') { decide([...PICK], true); return }
  if (t.id === 'noPick') { if (confirm(`Отклонить ${PICK.size}? ИИ больше не будет их предлагать.`)) decide([...PICK], false); return }
  if (t.id === 'openAdd') { const pl = S.place && PM[S.place] && !['world', 'region'].includes(PM[S.place].kind) ? S.place : 'bg'; $('#aPlace').innerHTML = placeOpts(pl); $('#aReg').innerHTML = regOpts(countryOf(pl) === 'bg' && PM[pl].kind !== 'country' ? PM[pl].name_bg : OGG.ALL); $('#dr').classList.add('o'); return }
  if (t.id === 'close') { $('#dr').classList.remove('o'); return }
  if (t.id === 'parse') { parse(); return }
  if (t.id === 'save') { save(); return }
  if (t.id === 'csvb') { $('#csvf').click(); return }
  if (t.dataset.tog) { e.stopPropagation(); const g = G.find((x) => x.id === t.dataset.tog); const { error } = await sb.from('social_groups').update({ enabled: !g.enabled, updated_at: new Date().toISOString() }).eq('id', g.id); if (error) return alert(error.message); g.enabled = !g.enabled; draw(); return }
  if (t.dataset.cardx !== undefined) { CARD = null; $('#card').classList.remove('o'); list(); return }
  if (t.dataset.csave !== undefined) { cardSave(); return }
  if (t.dataset.del) { if (!confirm('Удалить группу из каталога? Отметки о публикации тоже удалятся.')) return; const { error } = await sb.from('social_groups').delete().eq('id', t.dataset.del); if (error) return alert(error.message); CARD = null; $('#card').classList.remove('o'); await load(); draw(); return }
  if (t.dataset.card && !e.target.closest('a,button')) { CARD = t.dataset.card; list(); card(); return }
});
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-open]'); if (!a) return; OPENED.add(a.dataset.open); localStorage.setItem('og-grp-open', JSON.stringify([...OPENED].slice(-3000))); setTimeout(cands, 300) }, true);
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.closest('#card .flags')) { t.closest('label').classList.toggle('on', t.checked); return }
  if (t.dataset.pick) { t.checked ? PICK.add(t.dataset.pick) : PICK.delete(t.dataset.pick); cands(); return }
  if (t.id === 'showDone') { S.done = t.checked; cands(); return }
  if (t.id === 'covAll') { S.covAll = t.checked; covMap(); return }
  if (t.id === 'fSrc') { S.src = t.value; cands(); return }
  if (t.id === 'pickAll') { document.querySelectorAll('[data-pick]').forEach((x) => t.checked ? PICK.add(x.dataset.pick) : PICK.delete(x.dataset.pick)); cands(); return }
  if (t.dataset.week) { const [area, city, network] = t.dataset.week.split('|'); const { error } = await sb.from('social_group_scans').update({ weekly: t.checked }).eq('area', area).eq('city', city).eq('network', network); if (error) alert(error.message); else (SC.find((x) => x.area === area && x.city === city && x.network === network) || {}).weekly = t.checked; return }
});
$('#q').oninput = (e) => { S.q = e.target.value.trim().toLowerCase(); S.qv = ''; list(); side() };
document.addEventListener('keydown', (e) => { if (e.key === '/' && !e.target.closest('input,textarea,select')) { e.preventDefault(); $('#q').focus() } if (e.key === 'Escape' && CARD) { CARD = null; $('#card').classList.remove('o'); list() } });
$('#csvf').onchange = (e) => { const f = e.target.files[0]; if (f) csv(f); e.target.value = '' };
(async () => {
  if (DEMO) window.sb = window.OGG_GROUPS_DEMO();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { $('#gate').innerHTML = 'Войдите в кабинет Огледко Pro (<a href="/login/">вход</a>) и откройте эту страницу снова.'; return }
  const { data: p } = await sb.from('profiles').select('is_admin').eq('id', session.user.id).maybeSingle();
  if (!p || !p.is_admin) { $('#gate').textContent = 'Только для администратора.'; return }
  if (!(await load())) return;
  if (!S.place) S.place = 'de';
  $('#gate').style.display = 'none'; $('#app').style.display = 'block'; draw();
  if (DEMO) $('.crumb').insertAdjacentHTML('beforeend', ' <span class="pill" style="background:var(--warn-soft);color:var(--warn)">Демо: примерные данные, ничего не сохраняется</span>');
})();
