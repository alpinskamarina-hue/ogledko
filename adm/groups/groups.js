// Admin catalog of social groups (Russian UI: only the admin uses it).
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let SUG = {}, G = [], POSTS = {}, S = { reg: '', net: '', deal: '', q: '', view: 'cat', done: true, src: '', cty: '' }, P = [], EDIT = null, C = [], SC = [], PICK = new Set();
const OWN_RX = /(без\s*посредни|без\s*брокер|без\s*агенц|без\s*комисион|само\s*собственици|от\s*собственици|от\s*собственик|только\s*собственник|owners?\s*only|no\s*agents|no\s*brokers)/i;
const inReg = (g, r) => !r || (r === OGG.ALL ? g.area === OGG.ALL : (g.city === r || g.area === r));
async function load() {
  const [{ data, error }, ps, cs, scs] = await Promise.all([sb.from('social_groups').select('*').order('created_at'), sb.from('social_posts').select('group_id'),
    sb.from('social_group_candidates').select('*').order('members', { ascending: false, nullsFirst: false }), sb.from('social_group_scans').select('*').order('created_at')]);
  // Who suggested each group (079_group_suggestions.sql); missing before the migration is applied.
  const sg = await sb.rpc('admin_group_suggesters'); SUG = {}; for (const x of sg.data || []) (SUG[x.candidate_id] = SUG[x.candidate_id] || []).push(x);
  if (error) { $('#gate').textContent = 'Ошибка: ' + error.message; return false }
  G = data || []; C = cs.data || []; SC = scs.data || []; POSTS = {}; for (const x of ps.data || []) POSTS[x.group_id] = (POSTS[x.group_id] || 0) + 1; return true;
}
function side() {
  let h = `<button class="${S.reg ? '' : 'a'}" data-r=""><span>Все регионы</span><em>${G.length}</em></button>`;
  for (const [a, cs] of OGG.areas()) {
    const c = G.filter((g) => inReg(g, a)).length;
    h += `<h4>${esc(a)}</h4><button class="${S.reg === a ? 'a' : ''}" data-r="${esc(a)}"><span>${a === OGG.ALL ? 'Вся страна' : 'Вся область'}</span>${c ? `<em>${c}</em>` : '<em class="z">0</em>'}</button>`;
    for (const ci of cs) { const k = G.filter((g) => g.city === ci).length, n = C.filter((g) => g.city === ci && g.status === 'new').length; h += `<button class="${S.reg === ci ? 'a' : ''}" data-r="${esc(ci)}"><span>${esc(ci)}</span>${n ? `<em style="color:var(--brand-strong)">+${n}</em>` : ''}${k ? `<em>${k}</em>` : '<em class="z">0</em>'}</button>` }
  }
  $('#side').innerHTML = h;
}
const dealPills = (d) => (d.includes('s') ? '<span class="pill s">Продажа</span>' : '') + (d.includes('r') ? '<span class="pill r">Аренда</span>' : '');
function regOpts(v) { return OGG.areas().map(([a, cs]) => `<optgroup label="${esc(a)}"><option value="${esc(a)}" ${v === a ? 'selected' : ''}>${esc(a)}${a === OGG.ALL ? '' : ' — вся'}</option>${cs.map((c) => `<option ${v === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</optgroup>`).join('') }
const ADS = { ok: 'можно', admin: 'через админа', paid: 'платно', reply: 'только ответом', no: 'нельзя' };
const ADC = { ok: 'ok', admin: 's', paid: 's', reply: 's', no: 'no' };
function row(g) {
  const N = OGG.NET[g.network] || OGG.NET.other;
  if (EDIT === g.id) return `<tr class="ed" data-id="${g.id}"><td><span class="nw ${g.network}">${N[1]}</span></td>
   <td><input data-f="name" value="${esc(g.name)}" placeholder="Название"><input data-f="url" value="${esc(g.url)}" style="margin-top:4px"></td>
   <td><select data-f="where">${regOpts(OGG.label(g))}</select></td>
   <td><select data-f="deal"><option value="sr" ${g.deal === 'sr' ? 'selected' : ''}>Продажа и аренда</option><option value="s" ${g.deal === 's' ? 'selected' : ''}>Продажа</option><option value="r" ${g.deal === 'r' ? 'selected' : ''}>Аренда</option></select></td>
   <td><input data-f="lang" value="${esc(g.lang)}" style="width:70px"></td><td><input data-f="members" type="number" value="${g.members ?? ''}" style="width:90px"></td>
   <td><input data-f="rules" value="${esc(g.rules)}" placeholder="Правила"><label style="font-size:12px;display:flex;gap:4px;margin-top:4px"><input type="checkbox" data-f="own" ${g.own ? 'checked' : ''} style="width:auto">наш канал</label><label style="font-size:12px;display:flex;gap:4px;margin-top:4px"><input type="checkbox" data-f="who" ${g.who === 'owners' ? 'checked' : ''} style="width:auto">только собственники (брокерам не показывать)</label></td>
   <td colspan="3"><button class="b p sm" data-save="${g.id}">Сохранить</button> <button class="b sm" data-cancel>Отмена</button> <button class="b sm" data-del="${g.id}" style="color:var(--danger)">Удалить</button></td></tr>
   <tr class="ed rl" data-rl="${g.id}"><td></td><td colspan="9"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;font-size:12px">
    <label>Покупатели<select data-f="country"><option value="">Местная группа</option><option value="DE" ${g.country === 'DE' ? 'selected' : ''}>Германия (DE)</option><option value="INT" ${g.country === 'INT' ? 'selected' : ''}>Иностранцы в Болгарии (INT)</option></select></label>
    <label>Брокерам<select data-f="ads">${Object.entries(ADS).map(([k, l]) => `<option value="${k}" ${(g.ads || 'ok') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Риск<select data-f="risk"><option value="">—</option>${[['low', 'низкий'], ['mid', 'средний'], ['high', 'высокий']].map(([k, l]) => `<option value="${k}" ${g.risk === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Пауза, дней<input data-f="min_days" type="number" min="1" max="365" value="${g.min_days ?? ''}" placeholder="7" style="width:70px"></label>
    <label>Раздел<input data-f="section" value="${esc(g.section)}" placeholder="Kaufen & Verkaufen" style="width:150px"></label>
    <label>Контакт админа<input data-f="admin_contact" value="${esc(g.admin_contact)}" placeholder="@ник или имя" style="width:130px"></label>
    ${[['owner_ok', 'собственникам можно'], ['no_link', 'без ссылок'], ['price_req', 'цена обязательна'], ['must_join', 'нужно вступить']].map(([k, l]) => `<label style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-f="${k}" ${g[k] ? 'checked' : ''} style="width:auto">${l}</label>`).join('')}
    <span class="mute">${g.rules_at ? 'Правила проверены ' + new Date(g.rules_at).toLocaleDateString('ru-RU') : 'Правила не проверялись'}</span></div></td></tr>`;
  return `<tr data-edit="${g.id}" style="cursor:pointer"><td><span class="nw ${g.network}">${N[1]}</span></td><td class="nm"><b>${esc(g.name || '(без названия)')}${g.own ? ' <span class="pill ok">наш</span>' : ''}${g.source === 'ai' ? ' <span class="pill">ИИ</span>' : ''}${g.who === 'owners' ? ' <span class="pill r" title="Брокеры эту группу не видят">только собственники</span>' : ''}${g.country ? ` <span class="pill" title="Группа для покупателей из-за рубежа">${g.country === 'DE' ? 'Германия' : 'иностранцы'}</span>` : ''}${g.ads && g.ads !== 'ok' ? ` <span class="pill ${ADC[g.ads]}">брокерам: ${ADS[g.ads]}</span>` : ''}${g.alive === false ? ' <span class="pill no" title="Страница t.me не отвечает как группа: удалена или переименована. Собственникам не показывается.">не отвечает</span>' : ''}</b><a href="${esc(OGG.href(g.url))}" target="_blank" rel="noopener">${esc(g.url)}</a></td><td>${esc(OGG.label(g))}</td><td>${dealPills(g.deal)}</td><td>${esc(g.lang)}</td><td>${g.members ? Number(g.members).toLocaleString('bg-BG') : '—'}</td><td>${g.rules ? `<span class="pill">${esc(g.rules)}</span>` : '<span class="mute">—</span>'}</td><td>${POSTS[g.id] || 0}</td><td><button class="tog ${g.enabled ? '' : 'off'}" data-tog="${g.id}" title="вкл/выкл"></button></td><td></td></tr>`;
}
function list() {
  const L = G.filter((g) => inReg(g, S.reg) && (!S.cty || (S.cty === 'loc' ? !g.country : g.country === S.cty)) && (!S.net || g.network === S.net || (S.net === 'fb' && g.network === 'mp')) && (!S.deal || g.deal.includes(S.deal)) && (!S.q || ((g.name || '') + g.url).toLowerCase().includes(S.q)));
  $('#ttl').textContent = S.reg || 'Все регионы';
  const all = G.filter((g) => inReg(g, S.reg));
  $('#kp').innerHTML = `<div><b>${all.length}</b><span>групп и каналов</span></div><div><b>${all.filter((g) => g.network === 'fb' || g.network === 'mp').length}</b><span>Facebook</span></div><div><b>${all.filter((g) => g.network === 'tg').length}</b><span>Telegram</span></div><div><b>${all.reduce((s, g) => s + (POSTS[g.id] || 0), 0)}</b><span>публикаций собственников</span></div>`;
  const dead = all.filter((g) => g.alive === false).length;
  if (dead) $('#kp').innerHTML += `<div style="border-color:var(--danger)"><b style="color:var(--danger)">${dead}</b><span>не отвечают</span></div>`;
  const nC = C.filter((g) => inReg(g, S.reg) && g.status === 'new').length;
  const nU = C.filter((g) => g.status === 'new' && g.source === 'user').length;
  $('#fView').children[1].innerHTML = `Кандидаты${nC ? ' (' + nC + ')' : ''}${nU ? ` <span class="pill ok" title="Предложили брокеры и собственники">+${nU} от пользователей</span>` : ''}`;
  $('#catT').style.display = S.view === 'cat' ? '' : 'none'; $('#candBox').style.display = S.view === 'cand' ? '' : 'none';
  if (S.view === 'cand') { cands(); return }
  $('#tb').innerHTML = L.map(row).join('') || `<tr><td colspan="10" class="mute" style="padding:20px">${G.length ? 'Ничего не найдено.' : 'Каталог пуст — нажмите «Добавить списком».'}</td></tr>`;
}
function draw() { side(); list() }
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
  const A = C.filter((g) => inReg(g, S.reg) && (!S.src || (S.src === 'user' ? g.source === 'user' : g.source !== 'user')) && (!S.net || g.network === S.net) && (!S.deal || g.deal.includes(S.deal)) && (!S.q || ((g.name || '') + g.url).toLowerCase().includes(S.q)));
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
   <td class="nm"><b>${esc(g.name || '(без названия)')}</b><a href="${esc(OGG.href(g.url))}" target="_blank" rel="noopener" data-open="${g.id}">${esc(g.url)}</a>${op && st === 'new' ? ' <span class="pill" title="Вы уже открывали эту ссылку">открывали</span>' : ''}</td><td>${esc(OGG.label(g))}</td><td>${st === 'new' ? dsel(g) : dealTxt(g.deal)}</td><td>${esc(g.lang)}</td>
   <td>${g.members ? Number(g.members).toLocaleString('bg-BG') : '—'}${g.network === 'tg' && g.members ? '<div class="mute" style="font-size:11px">по t.me</div>' : ''}</td><td class="nt">${g.source === 'user' ? sugBy(g) : ''}${esc(g.note || '')}${g.who === 'owners' ? ' <span class="pill r">только собственники</span>' : ''}<div style="font-size:11px">${g.source === 'user' ? 'предложено' : 'найдено'} ${new Date(g.found_at).toLocaleDateString('ru-RU')}</div></td>
   <td style="white-space:nowrap">${act}</td></tr>`;
  };
  $('#candBox').innerHTML = A.length ? `<div class="bulk"><label style="display:flex;gap:6px;align-items:center;font-weight:700"><input type="checkbox" class="cb" id="pickAll" ${PICK.size && PICK.size === N.length ? 'checked' : ''} ${N.length ? '' : 'disabled'}>все</label><button class="b p sm" id="okPick" ${PICK.size ? '' : 'disabled'}>Одобрить отмеченные (${PICK.size})</button><button class="b sm" id="noPick" ${PICK.size ? '' : 'disabled'}>Отклонить отмеченные</button>
   <select id="fSrc" style="padding:4px 6px;font-size:12.5px"><option value="">ИИ и пользователи</option><option value="user" ${S.src === 'user' ? 'selected' : ''}>Только от пользователей</option><option value="ai" ${S.src === 'ai' ? 'selected' : ''}>Только ИИ</option></select>
   <span class="mute">Ждут решения: <b style="color:var(--ink)">${A.length - nOk - nNo}</b> · добавлено ${nOk} · отклонено ${nNo}</span><span style="flex:1"></span><label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" class="cb" id="showDone" ${S.done ? 'checked' : ''}>показывать обработанные</label></div>
  ${L.length ? `<table class="cand"><thead><tr><th></th><th></th><th>Группа / канал</th><th>Где</th><th>Что</th><th>Язык</th><th>Участники</th><th>Почему подходит</th><th></th></tr></thead><tbody>${L.map(tr).join('')}</tbody></table>` : '<div class="tip" style="background:var(--bg)">Все кандидаты этого региона разобраны.</div>'}`
    : `<div class="tip" style="background:var(--bg)">${S.src ? '<button class="b sm" id="srcAll">Показать всех</button> ' : ''}${C.length ? 'В этом регионе кандидатов нет.' : 'Кандидатов пока нет.'} Нажмите «🔎 Найти группы (ИИ)», чтобы ИИ поискал группы для города.</div>`;
}
async function decide(ids, ok) {
  const now = new Date().toISOString(), list = C.filter((g) => ids.includes(g.id));
  if (ok) {
    const have = new Set(G.map((g) => g.url.toLowerCase()));
    const rows = list.filter((g) => !have.has(g.url.toLowerCase())).map((g) => ({ network: g.network, url: g.url, name: g.name, area: g.area, city: g.city,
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
  await load(); S.view = 'cand'; S.reg = v; [...$('#fView').children].forEach((x) => x.classList.toggle('a', x.dataset.v === 'cand')); draw(); scans();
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
  const rows = P.filter((p) => p.st === 'ok').map((p) => ({ network: p.network, url: p.url, name: p.name || null, ...w, deal, lang, rules, who: OWN_RX.test((p.name || '') + ' ' + (rules || '')) ? 'owners' : 'all' }));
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
    const wv = c[2] && (OGG.areas().some(([a, cs]) => a === c[2] || cs.includes(c[2]))) ? c[2] : (S.reg || OGG.ALL);
    rows.push({ network: d.network, url: d.url, name: c[1] || null, ...OGG.where(wv), deal: ['s', 'r', 'sr'].includes(c[3]) ? c[3] : 'sr', lang: c[4] || 'BG', members: parseInt(String(c[5] || '').replace(/\D/g, ''), 10) || null, rules: c[6] || null });
  }
  if (!rows.length) { alert(`Новых ссылок нет (пропущено строк: ${skip}).`); return }
  if (!confirm(`Добавить ${rows.length} групп? Пропущено строк: ${skip} (заголовок, дубликаты или не ссылка).`)) return;
  if (await insert(rows)) { await load(); draw() }
}
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,[data-edit]'); if (!t) return;
  if (t.id === 'srcAll') { S.src = ''; cands(); return }
  if (t.dataset.r !== undefined) { S.reg = t.dataset.r; EDIT = null; draw(); return }
  if (t.parentElement && ['fNet', 'fDeal', 'fCty'].includes(t.parentElement.id)) { [...t.parentElement.children].forEach((x) => x.classList.toggle('a', x === t)); S[{ fNet: 'net', fDeal: 'deal', fCty: 'cty' }[t.parentElement.id]] = t.dataset.v; list(); return }
  if (t.parentElement && t.parentElement.id === 'fView') { [...t.parentElement.children].forEach((x) => x.classList.toggle('a', x === t)); S.view = t.dataset.v; EDIT = null; list(); return }
  if (t.id === 'openFind') { $('#fReg').innerHTML = regOpts(S.reg || 'Варна'); scans(); $('#dr2').classList.add('o'); return }
  if (t.dataset.close) { $('#' + t.dataset.close).classList.remove('o'); return }
  if (t.id === 'runFind') { runFind(); return }
  if (t.id === 'runCheck') { t.disabled = true; $('#cst').innerHTML = '<span class="spin"></span> проверяю…'; try { const j = await fnCall({ action: 'groups_check' }); $('#cst').textContent = `живых ${j.ok}, не отвечают ${j.dead}`; await load(); draw() } catch (er) { $('#cst').textContent = 'Ошибка: ' + er.message } t.disabled = false; return }
  if (t.dataset.ok) { decide([t.dataset.ok], true); return }
  if (t.dataset.undo) { const { error } = await sb.from('social_group_candidates').update({ status: 'new', decided_at: null }).eq('id', t.dataset.undo); if (error) return alert(error.message); await load(); draw(); return }
  if (t.dataset.no) { decide([t.dataset.no], false); return }
  if (t.id === 'okPick') { decide([...PICK], true); return }
  if (t.id === 'noPick') { if (confirm(`Отклонить ${PICK.size}? ИИ больше не будет их предлагать.`)) decide([...PICK], false); return }
  if (t.id === 'openAdd') { $('#aReg').innerHTML = regOpts(S.reg || OGG.ALL); $('#dr').classList.add('o'); return }
  if (t.id === 'close') { $('#dr').classList.remove('o'); return }
  if (t.id === 'parse') { parse(); return }
  if (t.id === 'save') { save(); return }
  if (t.id === 'csvb') { $('#csvf').click(); return }
  if (t.dataset.tog) { e.stopPropagation(); const g = G.find((x) => x.id === t.dataset.tog); const { error } = await sb.from('social_groups').update({ enabled: !g.enabled, updated_at: new Date().toISOString() }).eq('id', g.id); if (error) return alert(error.message); g.enabled = !g.enabled; list(); return }
  if (t.dataset.cancel !== undefined) { EDIT = null; list(); return }
  if (t.dataset.del) { if (!confirm('Удалить группу из каталога? Отметки собственников о публикации тоже удалятся.')) return; const { error } = await sb.from('social_groups').delete().eq('id', t.dataset.del); if (error) return alert(error.message); EDIT = null; await load(); draw(); return }
  if (t.dataset.save) {
    const tr = t.closest('tr'), v = (f) => tr.querySelector(`[data-f="${f}"]`); const d = OGG.detect(v('url').value);
    if (!d) return alert('Ссылка не похожа на адрес группы');
    const rl = document.querySelector(`[data-rl="${t.dataset.save}"]`), r = (f) => rl.querySelector(`[data-f="${f}"]`), g0 = G.find((x) => x.id === t.dataset.save) || {};
    const rules = { country: r('country').value || null, ads: r('ads').value, risk: r('risk').value || null, min_days: parseInt(r('min_days').value, 10) || null, section: r('section').value.trim() || null, admin_contact: r('admin_contact').value.trim() || null,
      owner_ok: r('owner_ok').checked, no_link: r('no_link').checked, price_req: r('price_req').checked, must_join: r('must_join').checked };
    const changed = Object.keys(rules).some((k) => (rules[k] ?? null) !== (g0[k] ?? (typeof rules[k] === 'boolean' ? false : null))) || (v('rules').value.trim() || null) !== (g0.rules || null);
    const patch = { ...rules, ...(changed ? { rules_at: new Date().toISOString() } : {}), name: v('name').value.trim() || null, url: d.url, network: d.network, ...OGG.where(v('where').value), deal: v('deal').value, lang: v('lang').value.trim() || 'BG', members: parseInt(v('members').value, 10) || null, rules: v('rules').value.trim() || null, own: v('own').checked, who: v('who').checked ? 'owners' : 'all', updated_at: new Date().toISOString() };
    const { error } = await sb.from('social_groups').update(patch).eq('id', t.dataset.save); if (error) return alert(error.message);
    EDIT = null; await load(); draw(); return;
  }
  if (t.dataset.edit && !e.target.closest('a')) { EDIT = t.dataset.edit; list(); return }
});
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-open]'); if (!a) return; OPENED.add(a.dataset.open); localStorage.setItem('og-grp-open', JSON.stringify([...OPENED].slice(-3000))); setTimeout(cands, 300) }, true);
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.pick) { t.checked ? PICK.add(t.dataset.pick) : PICK.delete(t.dataset.pick); cands(); return }
  if (t.id === 'showDone') { S.done = t.checked; cands(); return }
  if (t.id === 'fSrc') { S.src = t.value; cands(); return }
  if (t.id === 'pickAll') { document.querySelectorAll('[data-pick]').forEach((x) => t.checked ? PICK.add(x.dataset.pick) : PICK.delete(x.dataset.pick)); cands(); return }
  if (t.dataset.week) { const [area, city, network] = t.dataset.week.split('|'); const { error } = await sb.from('social_group_scans').update({ weekly: t.checked }).eq('area', area).eq('city', city).eq('network', network); if (error) alert(error.message); else (SC.find((x) => x.area === area && x.city === city && x.network === network) || {}).weekly = t.checked; return }
});
$('#q').oninput = (e) => { S.q = e.target.value.toLowerCase(); list() };
$('#csvf').onchange = (e) => { const f = e.target.files[0]; if (f) csv(f); e.target.value = '' };
(async () => {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { $('#gate').innerHTML = 'Войдите в кабинет Огледко Pro (<a href="/login/">вход</a>) и откройте эту страницу снова.'; return }
  const { data: p } = await sb.from('profiles').select('is_admin').eq('id', session.user.id).maybeSingle();
  if (!p || !p.is_admin) { $('#gate').textContent = 'Только для администратора.'; return }
  if (!(await load())) return;
  $('#gate').style.display = 'none'; $('#app').style.display = 'block'; draw();
})();
