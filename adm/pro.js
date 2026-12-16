// Суперадмин · Pro · Брокеры. Использует общие функции adm.js (API, esc, eur, dt, dtm, ago, toast, DEMO, $) и stay.js (iso, addD, today, ddm, WD).
'use strict';
document.head.insertAdjacentHTML('beforeend', '<style>.pvs{font-size:12px;color:var(--mute);line-height:1.35;white-space:nowrap}.pvs.bad{color:var(--danger)}</style>');
const PV = { from: null, to: null, preset: '30', D: null, err: null, card: null, C: null, cerr: null, tab: 'over', q: '', st: '', pl: '', sort: 'last', dtab: 'chart', conv: null, msgs: null, ask: null };
const PK = { client: 'Клиенты', prop: 'Объекты', showing: 'Показы назначены', showing_held: 'Показы', deal: 'Сделки', paid: 'Комиссии', task: 'Задачи', reply: 'Ответы брокера', ai: 'Ответы секретаря', in: 'Сообщения клиентов', sel: 'Подборки', view: 'Просмотры ссылок', login: 'Входы', signup: 'Регистрации' };
const PC = { client: '#c8102e', prop: '#1d6fd1', showing_held: '#e0a100', deal: '#2f9e44', reply: '#6c4ab6', task: '#8a8175', sel: '#00a3a3', login: '#cfc6b8' };
const ACTK = ['client', 'prop', 'showing', 'deal', 'task', 'reply', 'sel', 'login'];
const PSTEP = [['reg', 'Регистрация'], ['profile', 'Профиль'], ['prop', 'Первый объект'], ['client', 'Первый клиент'], ['showing', 'Первый показ'], ['deal', 'Первая сделка'], ['paid', 'Комиссия']];
const PPLN = { free: 'Бесплатный', start: 'Старт', sec: 'Секретарь', ag: 'Агентство' };
const PST = { Нов: 'Новые', Квалифициран: 'Квалифицированы', Оглед: 'Показ', Преговори: 'Переговоры', Сделка: 'Сделка', Отказ: 'Отказ' };
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
const pdays = (s) => s ? Math.floor((Date.now() - Date.parse(s)) / 864e5) : 9999;
const brief = (s) => s ? ddm(iso(new Date(s))) : '—';

// ---------- derived ----------
function pvSteps(b) {
  return { reg: b.created_at, profile: (b.photo || b.about || b.handle) ? true : null, prop: b.first_prop, client: b.first_client, showing: b.first_showing, deal: b.first_deal, paid: b.deals_paid ? true : null };
}
function pvStage(b) { const s = pvSteps(b); let i = 0; while (i + 1 < PSTEP.length && s[PSTEP[i + 1][0]]) i++; return i }
function pvHealth(b) {
  if (b.blocked_at) return ['no', 'Заблокирован'];
  const d = pdays(b.last_active);
  if (pdays(b.created_at) <= 7 && d <= 3) return ['s', 'Новый'];
  if (d <= 7) return ['ok', 'Активен'];
  if (d <= 30) return ['r', 'Остывает'];
  return ['no', 'Пропал'];
}
function pvAccess(b) {
  const now = Date.now(), te = b.trial_ends_at && Date.parse(b.trial_ends_at), pu = b.paid_until && Date.parse(b.paid_until);
  if (te && new Date(te).getFullYear() > 2090) return ['s', 'Ранний доступ', 'early'];
  if (pu && pu > now) return ['ok', (PPLN[b.plan] || b.plan) + ' до ' + dt(b.paid_until), 'paid'];
  if (te && te > now) return ['r', 'Пробный до ' + dt(b.trial_ends_at), 'trial'];
  return ['', 'Бесплатный', 'free'];
}
function pvRows() {
  const out = [], by = {}, act = {};
  for (const x of PV.D.days) (by[x.d] = by[x.d] || {})[x.k] = x.n;
  for (const x of PV.D.active) act[x.d] = x.u;
  for (let d = PV.from; d <= PV.to; d = addD(d, 1)) out.push({ d, wd: WD[new Date(d + 'T00:00:00Z').getUTCDay()], u: act[d] || 0, ...Object.fromEntries(Object.keys(PK).map((k) => [k, (by[d] || {})[k] || 0])) });
  return out;
}

const ONE = () => PV.from === PV.to;
function pvHourRows(H, one) {
  const by = {}; for (const x of H || []) (by[x.h] = by[x.h] || {})[x.k] = { n: x.n, u: x.u };
  return Array.from({ length: 24 }, (_, h) => { const o = by[h] || {}; const hh = String(h).padStart(2, '0');
    return { d: PV.from, wd: '', lab: hh, t: hh + ':00–' + hh + ':59', hour: true, u: one ? (ACTK.some((k) => o[k]) ? 1 : 0) : Math.max(0, ...ACTK.map((k) => o[k]?.u || 0)), ...Object.fromEntries(Object.keys(PK).map((k) => [k, o[k]?.n || 0])) } });
}
// ---------- load ----------
function pvPreset(k) {
  const t = today(); PV.preset = k;
  if (k === 'today' || k === 'yest') { PV.from = PV.to = k === 'today' ? t : addD(t, -1); return }
  if (k === 'month') { PV.from = t.slice(0, 8) + '01'; PV.to = t }
  else if (k === 'year') { PV.from = t.slice(0, 5) + '01-01'; PV.to = t }
  else { PV.from = addD(t, -(+k - 1)); PV.to = t }
}
async function pvLoad() {
  PV.D = null; PV.err = null; if (VIEW === 'pro') proView();
  try { PV.D = DEMO ? pvDemoApi('admin_pro', {}) : await API.rpc('admin_pro', { p_from: PV.from, p_to: PV.to }) } catch (e) { PV.err = e.message }
  try { PV.F = {}; (DEMO ? (PV.FD || []) : (await API.rpc('admin_founders', {})) || []).forEach((f) => { PV.F[f.id] = f }) } catch (_) { PV.F = {} } // нужна 075_founders.sql
  if (VIEW === 'pro') proView();
  if (PV.card) pvLoadCard();
}
async function pvLoadCard() {
  PV.C = null; PV.cerr = null; pvCard();
  try { PV.C = DEMO ? pvDemoApi('admin_pro_broker', { uid: PV.card }) : await API.rpc('admin_pro_broker', { uid: PV.card, p_from: PV.from, p_to: PV.to }) } catch (e) { PV.cerr = e.message }
  pvCard();
}

// ---------- main view ----------
function proView() {
  if (!PV.from) { pvPreset('30'); pvLoad(); return }
  const m = $('#main'), seg = (k, t) => `<button class="${PV.preset === k ? 'a' : ''}" data-pp="${k}">${t}</button>`;
  const head = `<h1>Pro · Брокеры</h1><div class="mute">Все брокеры: доступ и тариф, на каком этапе работы, что делают по дням, клиенты, объекты, показы, сделки, секретарь и входы.</div>
   <div class="bar" style="margin-top:12px"><div class="seg">${seg('today', 'Сегодня')}${seg('yest', 'Вчера')}${seg('7', '7 дн.')}${seg('30', '30 дн.')}${seg('90', '90 дн.')}${seg('month', 'Этот месяц')}${seg('year', 'Год')}</div>
   <span style="display:inline-flex;gap:4px;align-items:center"><button class="b sm" data-pday="-1" title="День назад">‹</button><input type="date" id="pone" value="${PV.to}" title="Один день"><button class="b sm" data-pday="1" title="День вперёд"${PV.to >= today() ? ' disabled' : ''}>›</button></span>
   <span class="mute">или период</span> <input type="date" id="pfrom" value="${PV.from}"> — <input type="date" id="pto" value="${PV.to}"><button class="b sm" data-papply>Показать</button></div>
   ${ONE() ? `<div class="tip" style="margin-top:0">Статистика за один день: <b>${ddm(PV.from)} ${WD[new Date(PV.from + 'T00:00:00Z').getUTCDay()]}</b>${PV.from === today() ? ' (сегодня)' : ''}. Графики и таблица ниже разбиты по часам.</div>` : '<div class="mute" style="font-size:12px;margin-top:-4px">Нажмите на день в графике или таблице, чтобы открыть статистику только за этот день.</div>'}`;
  if (PV.err) { m.innerHTML = head + `<p class="bad">${esc(PV.err)}${/function|schema/i.test(PV.err) ? ' (нужна миграция 072_admin_pro.sql)' : ''}</p>`; return }
  if (!PV.D) { m.innerHTML = head + '<p class="mute">Загрузка…</p>'; return }
  const B = PV.D.brokers, R = ONE() ? pvHourRows(PV.D.hours) : pvRows(), sum = (k) => R.reduce((a, r) => a + r[k], 0);
  const act = B.filter((b) => b.active_days > 0).length, avgU = ONE() ? ((PV.D.active[0] || {}).u || 0) : R.length ? (R.reduce((a, r) => a + r.u, 0) / R.length) : 0;
  const ai = Object.values(PV.D.ai_kinds || {}).reduce((a, b) => a + +b, 0);
  const steps = PSTEP.map(([k, t]) => [t, B.filter((b) => pvSteps(b)[k]).length]);
  const secTg = B.filter((b) => b.sec_on && b.tg).length;
  const hp = {}; B.forEach((b) => { const h = pvHealth(b)[1]; hp[h] = (hp[h] || 0) + 1 });
  m.innerHTML = head + `
  <div class="kp">${[[B.length, 'брокеров всего'], [sum('signup'), ONE() ? 'новых за день' : 'новых за период'], [act, ONE() ? 'работали в этот день' : 'работали в период'], [ONE() ? avgU : avgU.toFixed(1), ONE() ? 'активных за день' : 'активных в день'], [sum('client'), 'клиентов добавлено'], [sum('prop'), 'объектов добавлено'], [sum('showing_held'), 'показов'], [sum('deal'), 'сделок открыто'], [sum('paid'), 'комиссий получено'], [sum('ai'), 'ответов секретаря'], ['$' + ai.toFixed(2), 'расход ИИ']].map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
  <div class="cards" style="grid-template-columns:1.4fr 1fr;margin-top:0">
   <div class="card"><h3>Путь брокера: сколько дошли до этапа</h3>
    <div style="display:grid;gap:7px;margin-top:8px;font-size:13px">${steps.map(([t, n], i) => `<div style="display:grid;grid-template-columns:130px 1fr 90px;gap:10px;align-items:center"><span>${t}</span><div style="height:16px;border-radius:6px;background:var(--bg)"><div style="width:${B.length ? Math.round(n / B.length * 100) : 0}%;height:16px;border-radius:6px;background:var(--brand-fill);opacity:${1 - i * 0.1}"></div></div><b style="text-align:right">${n} <span class="mute" style="font-weight:600">${pct(n, B.length)}</span></b></div>`).join('')}
    <div style="display:grid;grid-template-columns:130px 1fr 90px;gap:10px;align-items:center;margin-top:4px"><span>Секретарь в Telegram</span><div style="height:16px;border-radius:6px;background:var(--bg)"><div style="width:${B.length ? Math.round(secTg / B.length * 100) : 0}%;height:16px;border-radius:6px;background:var(--telegram,#2aabee)"></div></div><b style="text-align:right">${secTg} <span class="mute" style="font-weight:600">${pct(secTg, B.length)}</span></b></div></div></div>
   <div class="card"><h3>Состояние</h3><div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px">${['Новый', 'Активен', 'Остывает', 'Пропал', 'Заблокирован'].map((h) => `<button class="b sm${PV.st === 'h:' + h ? ' p' : ''}" data-pst="h:${h}">${h} <b>${hp[h] || 0}</b></button>`).join('')}</div>
    <h3>Доступ</h3><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${[['early', 'Ранний доступ'], ['trial', 'Пробный'], ['paid', 'Платный'], ['free', 'Бесплатный']].map(([k, t]) => `<button class="b sm${PV.pl === k ? ' p' : ''}" data-ppl="${k}">${t} <b>${B.filter((b) => pvAccess(b)[2] === k).length}</b></button>`).join('')}</div>
    <div class="mute" style="font-size:12px;margin-top:12px">Активен: что-то делал за 7 дней. Остывает: 8–30 дней. Пропал: больше 30 дней без действий.</div></div>
  </div>
  <div class="card" style="margin-top:12px"><div style="display:flex;align-items:center;gap:10px"><h3 style="flex:1;margin:0">${ONE() ? 'По часам' : 'По дням'}</h3><div class="seg">${[['chart', 'График'], ['table', 'Таблица']].map(([k, t]) => `<button class="${PV.dtab === k ? 'a' : ''}" data-pdt="${k}">${t}</button>`).join('')}</div></div>
   ${PV.dtab === 'chart' ? pvChart(R) : pvDayTable(R)}</div>
  <div class="bar" style="margin-top:16px"><input id="pq" placeholder="Имя, email, телефон, агентство, город" value="${esc(PV.q)}" style="flex:1;min-width:200px">
   <select id="pstage"><option value="">Все этапы</option>${PSTEP.map(([k, t], i) => `<option value="s:${i}"${PV.st === 's:' + i ? ' selected' : ''}>Дошёл до: ${t}</option>`).join('')}</select>
   <select id="psort">${[['last', 'Сначала недавно активные'], ['new', 'Сначала новые'], ['days', 'Больше активных дней'], ['clients', 'Больше клиентов'], ['deals', 'Больше сделок'], ['ai', 'Больше расход ИИ']].map(([k, t]) => `<option value="${k}"${PV.sort === k ? ' selected' : ''}>${t}</option>`).join('')}</select>
   ${PV.st || PV.pl || PV.q ? '<button class="b sm" data-preset>Сбросить</button>' : ''}</div>
  <div style="overflow:auto">${pvTable(B)}</div>
  <div class="note">Действия брокера считаются по датам создания записей (клиенты, объекты, показы, сделки, задачи, ответы, подборки) и по входам. Подробный журнал правок пишется для всех брокеров с момента выкладки этой версии; раньше он был только у агентств.</div>`;
  const q = $('#pq'); q.oninput = (e) => { PV.q = e.target.value; const pos = e.target.selectionStart; proView(); const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos) };
  $('#pone').onchange = (e) => { const d = e.target.value; if (!d || d > today()) return; PV.from = PV.to = d; PV.preset = d === today() ? 'today' : d === addD(today(), -1) ? 'yest' : ''; pvLoad() };
  $('#pstage').onchange = (e) => { PV.st = e.target.value; proView() };
  $('#psort').onchange = (e) => { PV.sort = e.target.value; proView() };
  if (PV.card) pvCard();
}
function pvChart(R, one) {
  const W = 1000, H = 210, n = R.length, bw = W / n, ks = ['client', 'prop', 'showing_held', 'deal', 'reply', 'task', 'sel'];
  const tot = (r) => ks.reduce((a, k) => a + r[k], 0), mx = Math.max(1, ...R.map(tot)), mu = Math.max(1, ...R.map((r) => r.u));
  const bars = R.map((r, i) => { let y = H - 20; return ks.map((k) => { const h = r[k] / mx * (H - 34); y -= h; return h ? `<rect x="${(i * bw + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${h.toFixed(1)}" fill="${PC[k]}"><title>${r.t || ddm(r.d) + ' ' + r.wd}: ${PK[k]} ${r[k]}</title></rect>` : '' }).join('') +
    `<rect x="${(i * bw).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H - 20}" fill="transparent"${r.hour ? '' : ` data-pdd="${r.d}" style="cursor:pointer"`}><title>${r.t || ddm(r.d) + ' ' + r.wd}${r.hour ? '' : ' (нажмите, чтобы открыть день)'}\nАктивных брокеров: ${r.u}\n${ks.map((k) => PK[k] + ': ' + r[k]).join('\n')}\nОтветов секретаря: ${r.ai}\nВходов: ${r.login}</title></rect>` }).join('');
  const line = R.map((r, i) => `${(i * bw + bw / 2).toFixed(1)},${(H - 20 - r.u / mu * (H - 34)).toFixed(1)}`).join(' ');
  const lab = R.map((r, i) => (n <= 31 || i % Math.ceil(n / 31) === 0) ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 6}" font-size="${n > 40 ? 8 : 10}" text-anchor="middle" fill="${r.wd === 'Сб' || r.wd === 'Вс' ? 'var(--brand-strong)' : 'var(--mute)'}">${r.lab || r.d.slice(8, 10)}</text>` : '').join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;margin-top:8px">${bars}${one ? '' : `<polyline points="${line}" fill="none" stroke="var(--ink)" stroke-width="1.6"/>`}${lab}</svg>
   <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px;margin-top:6px">${ks.map((k) => `<span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${PC[k]};vertical-align:-1px"></i> ${PK[k]}</span>`).join('')}${one ? '' : `<span><i style="display:inline-block;width:14px;height:2px;background:var(--ink);vertical-align:3px"></i> активных брокеров (макс. ${mu})</span>`}</div>`;
}
function pvDayTable(R, one) {
  const cols = (one ? [] : ['u']).concat(['login'], one ? [] : ['signup'], [ 'client', 'prop', 'showing', 'showing_held', 'deal', 'paid', 'task', 'in', 'ai', 'reply', 'sel', 'view']);
  const nm = { u: 'Активных', ...PK }, sum = (k) => R.reduce((a, r) => a + r[k], 0);
  return `<div style="overflow:auto;margin-top:8px"><table><thead><tr><th>${R[0] && R[0].hour ? 'Час' : 'День'}</th>${cols.map((k) => `<th style="white-space:normal">${nm[k]}</th>`).join('')}</tr></thead><tbody>
  ${(R[0] && R[0].hour ? R : R.slice().reverse()).map((r) => `<tr${r.hour ? '' : ` data-pdd="${r.d}" style="cursor:pointer${r.d === today() ? ';background:var(--brand-soft)' : ''}"`}><td style="white-space:nowrap">${r.hour ? `<b>${r.t}</b>` : `<b>${ddm(r.d)}</b> <span class="mute">${r.wd}</span>`}</td>${cols.map((k) => `<td>${r[k] || '<span class="mute">·</span>'}</td>`).join('')}</tr>`).join('')}
  <tr style="font-weight:800"><td>Итого</td>${cols.map((k) => `<td>${k === 'u' ? (R.reduce((a, r) => a + r.u, 0) / (R.length || 1)).toFixed(1) + ' ср.' : sum(k)}</td>`).join('')}</tr></tbody></table></div>`;
}
function pvTable(B) {
  const q = PV.q.toLowerCase();
  let L = B.filter((b) => (!q || [b.full_name, b.email, b.phone, b.agency, b.city, b.handle].some((x) => String(x || '').toLowerCase().includes(q)))
    && (!PV.pl || pvAccess(b)[2] === PV.pl)
    && (!PV.st || (PV.st.startsWith('h:') ? pvHealth(b)[1] === PV.st.slice(2) : pvStage(b) >= +PV.st.slice(2))));
  const sk = { last: (b) => -Date.parse(b.last_active || 0), new: (b) => -Date.parse(b.created_at), days: (b) => -b.active_days, clients: (b) => -b.clients, deals: (b) => -b.deals, ai: (b) => -b.ai_cost }[PV.sort];
  L = L.slice().sort((a, b) => sk(a) - sk(b));
  return `<table><thead><tr><th>Брокер</th><th>Доступ</th><th>Этап</th><th>Активность</th><th>Клиенты</th><th>Объекты</th><th>Показы</th><th>Сделки</th><th>Секретарь</th><th>ИИ</th></tr></thead><tbody>
  ${L.map((b) => { const [hc, ht] = pvHealth(b), [ac, at] = pvAccess(b), si = pvStage(b), e = b.ev || {};
    return `<tr data-pb="${b.id}" style="cursor:pointer"><td style="min-width:210px"><b>${esc(b.full_name || '—')}</b>${b.is_admin ? ' <span class="pill s">админ</span>' : ''}${PV.F && PV.F[b.id] ? ` <span class="pill fd" title="Брокер-основатель">Основатель №${PV.F[b.id].no}</span>` : ''}<div class="pvs">${esc(b.email || '')}</div><div class="pvs">${esc([b.agency && (b.agency + (b.role ? ' · ' + ({ owner: 'руководитель', manager: 'менеджер', agent: 'агент' })[b.role] : '')), b.city].filter(Boolean).join(' · '))}</div></td>
     <td><span class="pill ${ac}">${at}</span><div class="mute" style="font-size:12px">с ${dt(b.created_at)}</div></td>
     <td style="min-width:150px"><b>${PSTEP[si][1]}</b> <span class="mute">${si + 1}/${PSTEP.length}</span>${si + 1 < PSTEP.length ? `<div class="pvs">дальше: ${PSTEP[si + 1][1].toLowerCase()}</div>` : ''}</td>
     <td><span class="pill ${hc}">${ht}</span><div class="pvs">был: ${b.last_active ? ago(b.last_active) : '—'}</div><div class="pvs">${b.active_days} дн. активен</div></td>
     <td><b>${b.clients}</b>${b.hot ? `<div class="pvs bad">${b.hot} горячих</div>` : ''}${e.client ? `<div class="pvs">+${e.client} за период</div>` : ''}</td>
     <td><b>${b.props}</b><div class="pvs">${b.props_active} акт.${b.on_portal ? ' · ' + b.on_portal + ' портал' : ''}</div>${e.prop ? `<div class="pvs">+${e.prop} за период</div>` : ''}</td>
     <td><b>${b.showings}</b><div class="pvs">${b.showings_done} проведено</div>${e.showing_held ? `<div class="pvs">${e.showing_held} в периоде</div>` : ''}</td>
     <td><b>${b.deals}</b><div class="pvs">${b.deals_open} в работе</div>${b.commission ? `<div style="font-size:12px" class="ok">${eur(Math.round(b.commission))}</div>` : ''}</td>
     <td>${b.sec_on ? '<span class="pill ok">вкл</span>' : '<span class="pill">выкл</span>'}${b.tg ? '<span class="pill s">Telegram</span>' : ''}<div class="pvs">${b.convs} чатов</div>${e.ai ? `<div class="pvs">${e.ai} ответов</div>` : ''}</td>
     <td>$${(+b.ai_cost).toFixed(2)}${b.tasks_overdue ? `<div class="pvs bad">${b.tasks_overdue} просроч. задач</div>` : ''}</td></tr>` }).join('') || '<tr><td colspan="10" class="mute">Никого не нашлось.</td></tr>'}
  </tbody></table>`;
}

// ---------- broker card ----------
function pvCard() {
  const d = $('#drawer'); d.classList.add('o', 'wide'); $('#ovl').classList.add('o');
  const b = PV.D && PV.D.brokers.find((x) => x.id === PV.card);
  if (!b) { d.innerHTML = '<p class="mute">Брокер не найден.</p>'; return }
  const [hc, ht] = pvHealth(b), [ac, at] = pvAccess(b);
  const tabs = [['over', 'Обзор'], ['clients', 'Клиенты'], ['props', 'Объекты'], ['shows', 'Показы'], ['deals', 'Сделки'], ['chats', 'Секретарь и чаты'], ['access', 'Доступ и входы'], ['agency', 'Агентство'], ['log', 'Журнал']];
  const top = `<div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1"><h2>${esc(b.full_name || '—')}</h2>
    <div class="mute">${esc([b.email, b.phone, b.handle && '@' + b.handle, b.agency, b.city].filter(Boolean).join(' · '))}</div>
    <div style="margin-top:6px"><span class="pill ${ac}">${at}</span><span class="pill ${hc}">${ht}</span><span class="pill">с ${dt(b.created_at)}</span><span class="pill">период ${ddm(PV.from)}–${ddm(PV.to)}</span></div></div>
    <button class="b sm" data-pclose>✕</button></div>
   <div class="seg" style="margin-top:12px;flex-wrap:wrap">${tabs.map(([k, t]) => `<button class="${PV.tab === k ? 'a' : ''}" data-ptab="${k}">${t}</button>`).join('')}</div>`;
  if (PV.cerr) { d.innerHTML = top + `<p class="bad">${esc(PV.cerr)}</p>`; return }
  if (!PV.C) { d.innerHTML = top + '<p class="mute">Загрузка…</p>'; return }
  const C = PV.C, body = ({ over: pvOver, clients: pvClients, props: pvProps, shows: pvShows, deals: pvDeals, chats: pvChats, access: pvAccessTab, agency: pvAgency, log: pvLog })[PV.tab](b, C);
  d.innerHTML = top + `<div style="margin-top:14px">${body}</div>`;
}
function pvOver(b, C) {
  const s = pvSteps(b), si = pvStage(b), R = {}, by = {};
  for (const x of C.days) (by[x.d] = by[x.d] || {})[x.k] = x.n;
  const rows = []; if (ONE()) rows.push(...pvHourRows(C.hours, 1)); else for (let d = PV.from; d <= PV.to; d = addD(d, 1)) rows.push({ d, wd: WD[new Date(d + 'T00:00:00Z').getUTCDay()], u: ACTK.some((k) => (by[d] || {})[k]) ? 1 : 0, ...Object.fromEntries(Object.keys(PK).map((k) => [k, (by[d] || {})[k] || 0])) });
  const st = {}; C.clients.forEach((c) => st[c.stage] = (st[c.stage] || 0) + 1);
  const won = C.deals.filter((x) => x.paid_at), com = won.reduce((a, x) => a + (+x.price || 0) * ((+x.com_buyer_pct || 0) + (+x.com_seller_pct || 0)) / 100, 0);
  const pipe = C.deals.filter((x) => !x.paid_at && !x.lost_reason);
  return `<div class="kp" style="margin-top:0">${[[b.active_days, 'активных дней'], [b.clients, 'клиентов'], [b.props, 'объектов'], [b.showings, 'показов'], [b.deals, 'сделок'], [eur(Math.round(com)), 'комиссия получена'], [pipe.length, 'сделок в работе'], [C.tasks.overdue, 'задач просрочено']].map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
   <div class="cards" style="grid-template-columns:1fr 1fr;margin-top:0">
    <div class="card"><h3>Путь брокера</h3>${PSTEP.map(([k, t], i) => `<div style="display:flex;gap:8px;align-items:center;padding:4px 0;font-size:13px"><span style="width:18px;height:18px;border-radius:5px;display:inline-grid;place-items:center;font-size:11px;font-weight:800;${s[k] ? 'background:var(--ok);color:#fff' : 'border:1px solid var(--line-strong)'}">${s[k] ? '✓' : i + 1}</span><span style="flex:1${i === si + 1 ? ';font-weight:800' : ''}">${t}${i === si + 1 ? ' <span class="pill r">следующий шаг</span>' : ''}</span><span class="mute">${typeof s[k] === 'string' ? dt(s[k]) : ''}</span></div>`).join('')}</div>
    <div class="card"><h3>Клиенты по этапам</h3><div style="display:grid;gap:6px;margin-top:6px;font-size:13px">${Object.keys(PST).map((k) => `<div style="display:grid;grid-template-columns:120px 1fr 30px;gap:8px;align-items:center"><span>${PST[k]}</span><div style="height:10px;border-radius:5px;background:var(--bg)"><div style="width:${C.clients.length ? Math.round((st[k] || 0) / C.clients.length * 100) : 0}%;height:10px;border-radius:5px;background:${k === 'Отказ' ? 'var(--line-strong)' : 'var(--brand-fill)'}"></div></div><b style="text-align:right">${st[k] || 0}</b></div>`).join('')}</div>
     <div class="mute" style="font-size:12px;margin-top:10px">Конверсия: клиент → показ ${pct(C.clients.filter((c) => c.showings).length, C.clients.length)}, показ → сделка ${pct(C.deals.length, b.showings_done)}, сделка → комиссия ${pct(won.length, C.deals.length)}</div></div>
   </div>
   <div class="card" style="margin-top:12px"><h3>${ONE() ? 'Что делал по часам' : 'Что делал по дням'}</h3>${pvChart(rows, 1)}</div>
   <div style="margin-top:12px">${pvDayTable(rows, 1)}</div>`;
}
const pvNone = (t) => `<p class="mute">${t}</p>`;
function pvClients(b, C) {
  if (!C.clients.length) return pvNone('Клиентов пока нет.');
  return `<table><thead><tr><th>Клиент</th><th>Этап</th><th>Источник</th><th>Язык</th><th>Показов</th><th>Добавлен</th><th>Изменён</th></tr></thead><tbody>
   ${C.clients.map((c) => `<tr><td><b>${esc(c.name)}</b>${c.hot ? ' <span class="pill no">горячий</span>' : ''}</td><td><span class="pill">${esc(PST[c.stage] || c.stage)}</span></td><td>${esc(c.source || '—')}</td><td>${esc(c.lang || '')}</td><td>${c.showings || ''}</td><td>${dt(c.created_at)}</td><td>${ago(c.updated_at)}</td></tr>`).join('')}</tbody></table>
   <div class="note">Телефоны и почту клиентов админка не показывает.</div>`;
}
function pvProps(b, C) {
  if (!C.props.length) return pvNone('Объектов пока нет.');
  return `<table><thead><tr><th>Объект</th><th>Цена</th><th>Статус</th><th>Портал</th><th>Просмотры ссылки</th><th>Добавлен</th><th></th></tr></thead><tbody>
   ${C.props.map((x) => `<tr><td><b>${esc([x.code, x.type, x.rooms && x.rooms + '-стаен', x.district].filter(Boolean).join(' · '))}</b><div class="mute" style="font-size:12px">${esc(x.city || '')} · ${esc(x.deal || '')}</div></td><td>${eur(x.price)}</td>
    <td>${x.mod_hidden_at ? '<span class="pill no">снят админом</span>' : `<span class="pill${x.status === 'Активен' ? ' ok' : ''}">${esc(x.status || '—')}</span>`}</td><td>${x.on_portal ? '<span class="pill ok">да</span>' : '—'}</td><td>${x.views}${x.views_period ? ` <span class="mute">(+${x.views_period})</span>` : ''}</td><td>${dt(x.created_at)}</td>
    <td>${x.share_token ? `<a class="b sm" href="/p/${esc(x.share_token)}/" target="_blank" rel="noopener">Ссылка</a>` : ''}</td></tr>`).join('')}</tbody></table>
   <div class="note">Снять или вернуть объявление можно в разделе «Объявления».</div>`;
}
function pvShows(b, C) {
  if (!C.showings.length) return pvNone('Показов пока нет.');
  const S = { planned: ['', 'запланирован'], confirmed: ['s', 'подтверждён'], done: ['ok', 'проведён'], cancelled: ['no', 'отменён'] };
  return `<table><thead><tr><th>Когда</th><th>Клиент</th><th>Место</th><th>Статус</th><th>Итог</th><th>Лист показа</th></tr></thead><tbody>
   ${C.showings.map((s) => `<tr><td>${dtm(s.starts_at)}</td><td>${esc(s.client || '—')}</td><td>${esc(s.place || '')}</td><td><span class="pill ${S[s.status]?.[0] || ''}">${S[s.status]?.[1] || s.status}</span></td><td>${esc(s.outcome || '')}</td><td>${s.signed ? '<span class="pill ok">подписан</span>' : ''}</td></tr>`).join('')}</tbody></table>`;
}
function pvDeals(b, C) {
  if (!C.deals.length) return pvNone('Сделок пока нет.');
  return `<table><thead><tr><th>Сделка</th><th>Этап</th><th>Цена</th><th>Комиссия</th><th>Нотариус</th><th>Оплачено</th><th>Изменена</th></tr></thead><tbody>
   ${C.deals.map((x) => { const c = (+x.price || 0) * ((+x.com_buyer_pct || 0) + (+x.com_seller_pct || 0)) / 100;
     return `<tr><td><b>${esc(x.client || '—')}</b><div class="mute" style="font-size:12px">${esc(x.prop || '')}</div></td><td><span class="pill${x.paid_at ? ' ok' : x.lost_reason ? ' no' : ''}">${esc(x.stage)}</span>${x.lost_reason ? `<div class="mute" style="font-size:12px">${esc(x.lost_reason)}</div>` : ''}</td><td>${eur(x.price)}</td><td>${c ? eur(Math.round(c)) : '—'} <span class="mute">${[x.com_buyer_pct && x.com_buyer_pct + '% пок.', x.com_seller_pct && x.com_seller_pct + '% прод.'].filter(Boolean).join(' + ')}</span></td><td>${x.notary_at ? dt(x.notary_at) : ''}</td><td>${x.paid_at ? dt(x.paid_at) : ''}</td><td>${ago(x.updated_at)}</td></tr>` }).join('')}</tbody></table>`;
}
function pvChats(b, C) {
  const s = C.sec || {}, cost = C.ai.reduce((a, x) => a + +x.cost, 0);
  const KN = { chat: 'Секретарь клиентам', test: 'Проверка секретаря', helper: 'Рада в кабинете', describe: 'Описания объектов', translate: 'Перевод «О себе»', photo_check: 'Проверка фото', photo_enhance: 'Улучшение фото' };
  return `<div class="cards" style="grid-template-columns:1fr 1fr;margin-top:0">
    <div class="card"><h3>Секретарь</h3><div style="font-size:13px;line-height:1.8">${s.enabled ? '<span class="pill ok">включён</span>' : '<span class="pill">выключен</span>'} ${s.tg ? '<span class="pill s">Telegram подключён</span>' : '<span class="pill r">Telegram не подключён</span>'}<br>Продажи: ${s.sales_model === 'spin' ? 'SPIN' : 'обычные'} · обучен ответам: ${s.knowledge || 0}</div>
     <button class="b sm" style="margin-top:8px" data-prada="${s.enabled ? 0 : 1}">${s.enabled ? 'Выключить секретаря' : 'Включить секретаря'}</button></div>
    <div class="card"><h3>Расход ИИ за период: $${cost.toFixed(2)}</h3><div style="font-size:13px;display:grid;gap:4px">${C.ai.map((x) => `<div>${KN[x.kind] || esc(x.kind)} <b style="float:right">${x.n} · $${(+x.cost).toFixed(2)}</b></div>`).join('') || '<span class="mute">Не было.</span>'}</div></div>
   </div>
   <h3 style="margin:16px 0 8px;font-size:14px">Чаты (${C.convs.length})</h3>
   ${C.convs.length ? `<table><thead><tr><th>Чат</th><th>Канал</th><th>Статус</th><th>Сообщений</th><th>Последнее</th><th></th></tr></thead><tbody>
   ${C.convs.map((v) => `<tr><td><b>${esc(v.client || v.title || 'Без имени')}</b>${v.lang ? ` <span class="mute">${esc(v.lang)}</span>` : ''}</td><td>${esc(v.channel)}</td><td>${({ ai: 'отвечает секретарь', wait: 'ждёт брокера', me: 'брокер сам', done: 'закрыт' })[v.status] || v.status}</td><td>${v.n} <span class="mute">(${v.ai} ИИ)</span></td><td>${ago(v.last_at)}</td><td><button class="b sm" data-pconv="${v.id}">${PV.conv === v.id ? 'Скрыть' : 'Открыть'}</button></td></tr>
    ${PV.conv === v.id ? `<tr><td colspan="6" style="background:var(--bg)">${PV.msgs ? PV.msgs.map((m) => `<div style="margin:4px 0;${m.role === 'client' ? '' : 'margin-left:60px'}"><span class="mute" style="font-size:11.5px">${({ client: 'Клиент', ai: 'Секретарь', broker: 'Брокер', system: 'Система' })[m.role] || m.role} · ${dtm(m.created_at)}</span><div style="background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:6px 9px;font-size:13px;white-space:pre-wrap">${esc(m.text)}</div></div>`).join('') || '<span class="mute">Пусто.</span>' : '<span class="mute">Загрузка…</span>'}</td></tr>` : ''}`).join('')}</tbody></table>` : pvNone('Чатов пока нет.')}`;
}
function pvAccessTab(b, C) {
  const p = C.profile || {}, [ac, at] = pvAccess(b);
  const UA = (u) => /iPhone|iPad/.test(u || '') ? 'iPhone/iPad' : /Android/.test(u || '') ? 'Android' : /Mac/.test(u || '') ? 'Mac' : /Windows/.test(u || '') ? 'Windows' : 'Другое';
  return `<div class="cards" style="grid-template-columns:1fr 1fr;margin-top:0">
   <div class="card"><h3>Аккаунт</h3><div style="font-size:13px;line-height:1.9">Email: <b>${esc(p.email || '')}</b> ${p.email_confirmed_at ? '<span class="pill ok">подтверждён</span>' : '<span class="pill r">не подтверждён</span>'}<br>
    Регистрация: ${dt(p.created_at)} · последний вход: ${p.last_sign_in_at ? dtm(p.last_sign_in_at) : '—'}<br>
    Профиль: ${[p.photo && 'фото', p.about && 'о себе', p.handle && '@' + p.handle, p.wa && 'WhatsApp', p.viber && 'Viber', p.tg_pub && 'Telegram'].filter(Boolean).join(', ') || '<span class="bad">не заполнен</span>'}<br>
    Комиссия по умолчанию: ${p.com_buyer_pct ?? '—'}% покупатель${p.com_seller_pct ? ', ' + p.com_seller_pct + '% продавец' : ''}${p.away_from ? `<br>Отпуск: ${dt(p.away_from)}–${dt(p.away_to)}` : ''}
    ${C.agency ? `<br>Агентство: <b>${esc(C.agency.name)}</b> (${({ owner: 'руководитель', manager: 'менеджер', agent: 'агент' })[C.agency.role] || C.agency.role}), в команде ${(C.agency.members || []).length}` : ''}</div>
    ${p.blocked_at ? `<div class="blk">Заблокирован ${dt(p.blocked_at)}: ${esc(p.blocked_reason || '')}</div>` : ''}</div>
   <div class="card"><h3>Тариф и доступ <span class="pill ${ac}">${at}</span></h3>
    <div class="grid2" style="margin-top:6px"><label>Тариф<select id="ppl">${Object.entries(PPLN).map(([k, t]) => `<option value="${k}"${p.plan === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label>Оплачен до<input type="date" id="ppu" value="${p.paid_until ? p.paid_until.slice(0, 10) : ''}"></label></div>
    <div class="acts" style="margin-top:8px"><button class="b sm p" data-pplan>Сохранить тариф</button></div>
    <div style="font-size:12.5px;font-weight:700;color:var(--mute);margin-top:12px">Основатель (первые 10 брокеров)</div>
    ${(() => { const f = PV.F && PV.F[b.id], left = 10 - Object.keys(PV.F || {}).length; return f
      ? `<div class="acts" style="margin-top:6px;align-items:center"><span class="pill fd">Основатель №${f.no}</span><span class="mute" style="font-size:12.5px">с ${dt(f.at)}${f.seen ? ', поздравление видел' : ', поздравление ещё не видел'}</span><button class="b sm" data-pfounder="0">Снять статус</button></div>`
      : `<div class="acts" style="margin-top:6px;align-items:center"><button class="b sm p" data-pfounder="1">Сделать основателем</button><span class="mute" style="font-size:12.5px">Получит следующий номер и «Агентство» без срока. Свободно мест: ${left}</span></div>` })()}
    <div style="font-size:12.5px;font-weight:700;color:var(--mute);margin-top:12px">Пробный период</div>
    <div class="acts" style="margin-top:6px"><button class="b sm" data-ptrial="7">+7 дней</button><button class="b sm" data-ptrial="30">+30 дней</button><button class="b sm" data-ptrial="early">Ранний доступ</button><button class="b sm" data-ptrial="end">Закончить пробный</button></div>
    <div style="font-size:12.5px;font-weight:700;color:var(--mute);margin-top:12px">Действия</div>
    <div class="acts" style="margin-top:6px"><button class="b sm" data-preset-pw>Письмо для сброса пароля</button>${p.blocked_at ? '<button class="b sm" data-punblock>Разблокировать</button>' : '<button class="b sm dg" data-pblock>Заблокировать</button>'}</div>
    ${PV.ask === 'block' ? `<div style="margin-top:8px"><input id="pbr" placeholder="Причина блокировки (увидит брокер)" style="width:100%"><div class="acts" style="margin-top:6px"><button class="b sm dg" data-pblockok>Заблокировать и снять объекты</button><button class="b sm" data-pask>Отмена</button></div></div>` : ''}</div>
  </div>
  <h3 style="margin:16px 0 8px;font-size:14px">Устройства и входы (${C.devices.length})</h3>
  ${C.devices.length ? `<table><thead><tr><th>Устройство</th><th>Приложение</th><th>IP</th><th>Первый вход</th><th>Последний</th></tr></thead><tbody>${C.devices.map((v) => `<tr><td><b>${esc(v.name || UA(v.ua))}</b><div class="mute" style="font-size:11.5px">${esc(UA(v.ua))}</div></td><td>${esc(v.app || '')}</td><td>${esc(v.ip || '')}</td><td>${dtm(v.created_at)}</td><td>${ago(v.last_at)}</td></tr>`).join('')}</tbody></table>` : pvNone('Входы с устройств пока не записаны.')}`;
}
function pvLog(b, C) {
  const E = { client: 'Клиент', property: 'Объект', deal: 'Сделка', showing: 'Показ' }, A = { add: 'добавил', edit: 'изменил', del: 'удалил' };
  const det = (d) => d ? Object.entries(d).map(([k, [o, n]]) => `${esc(k)}: ${esc(o ?? '—')} → <b>${esc(n ?? '—')}</b>`).join(', ') : '';
  return `<h3 style="margin:0 0 8px;font-size:14px">Действия брокера за период</h3>
  ${C.activity.length ? `<table><thead><tr><th>Когда</th><th>Кто</th><th>Что</th><th>Изменения</th></tr></thead><tbody>${C.activity.map((l) => `<tr><td style="white-space:nowrap">${dtm(l.at)}</td><td>${l.by_ai ? 'Секретарь' : l.by_me ? 'Брокер' : 'Коллега'}</td><td>${E[l.entity] || esc(l.entity)} ${A[l.action] || l.action}: <b>${esc(l.label || '')}</b></td><td style="font-size:12.5px">${det(l.detail)}</td></tr>`).join('')}</tbody></table>` : pvNone('За период записей нет. Подробный журнал пишется для всех брокеров с момента выкладки этой версии.')}
  <h3 style="margin:16px 0 8px;font-size:14px">Действия администратора</h3>
  ${C.log.length ? `<div class="log">${C.log.map((l) => `<div>${dtm(l.at)} · ${typeof logLine === 'function' ? logLine({ ...l, service: 'pro' }) : esc(l.action)} <em>${esc(l.admin || '')}</em></div>`).join('')}</div>` : pvNone('Пока не было.')}`;
}


// ---------- agency tab: create an agency for the broker, invite brokers, roles, EIK ----------
const AROLE = { owner: 'Руководитель', manager: 'Менеджер', agent: 'Агент' };
async function pvAgCall(fn, args) { return DEMO ? pvDemoApi(fn, args) : API.rpc(fn, args) }
async function pvAgLoad() { const uid = PV.card; try { const r = await pvAgCall('admin_agency_get', { uid }); if (PV.card === uid) PV.AG = r } catch (e) { PV.AG = { err: e.message } } if (PV.tab === 'agency') pvCard() }
async function pvAgNotify(user_id, agency_id, kind) {
  if (DEMO) return; try { const { data: { session } } = await sb.auth.getSession(); await fetch(window.SB_URL + '/functions/v1/telegram', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ action: 'admin_agency_notify', user_id, agency_id, kind }) }) } catch (_) {}
}
function pvAgency(b) {
  const G = PV.AG;
  if (!G) return '<p class="mute">Загрузка…</p>';
  if (G.err) return `<p class="bad">${esc(G.err)}</p>`;
  if (!G.agency) return `<div class="cards" style="grid-template-columns:1fr 1fr;margin-top:0">
   <div class="card" style="border:1.5px solid var(--brand)"><h3>Создать агентство</h3><div class="mute" style="font-size:13px">${esc(b.full_name || 'Брокер')} станет руководителем. Делайте это, только если брокер сам попросил. Ему придёт сообщение в Telegram и пуш, если они подключены.</div>
    <label>Название<input id="agn" value="${esc(b.agency || '')}" placeholder="Морски дом Имоти"></label>
    <label>Город<input id="agc" value="${esc(b.city || '')}" placeholder="Варна"></label>
    <label>ЕИК (по желанию)<input id="age" inputmode="numeric" maxlength="13" placeholder="9 или 13 цифр"></label>
    <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="ago" style="width:auto"> ЕИК проверен в Търговския регистър (знак «Проверено от Огледко»)</label>
    <div class="acts" style="margin-top:10px"><button class="b p" data-pagnew>Создать агентство</button></div></div>
   <div class="card"><h3>Сейчас</h3><div style="font-size:13px">Брокер не в агентстве.${(G.invites || []).length ? '<br>Ждут ответа приглашения: ' + G.invites.map((i) => '«' + esc(i.agency) + '»').join(', ') : ''}</div>
    <div class="mute" style="font-size:12.5px;margin-top:10px">Брокер может создать агентство и сам: в кабинете Рада спрашивает «Как вы работаете?», а в Профиле есть пункт «Агентство».</div></div></div>`;
  const a = G.agency, F = PV.AF;
  return `<div class="cards" style="grid-template-columns:1fr 1fr;margin-top:0">
   <div class="card"><h3>${esc(a.name)} <span class="pill ${G.role === 'agent' ? '' : 'ok'}">${esc(AROLE[G.role] || G.role)}</span></h3>
    <div style="font-size:13px;line-height:1.9">Город: ${esc(a.city || '—')} · создано ${dt(a.created_at)}<br>
     Страница: ${a.slug ? `<a href="/a/${esc(a.slug)}/${a.published ? '' : '?pv=' + a.id}" target="_blank" rel="noopener">ogledko.app/a/${esc(a.slug)}</a> ${a.published ? '<span class="pill ok">опубликована</span>' : '<span class="pill r">черновик</span>'}` : '<span class="mute">ещё не настроена</span>'}<br>
     Ссылка для агентов: <span class="mute">ogledko.app/app/?join=${esc(a.invite_code || '')}</span></div>
    <div style="font-size:12.5px;font-weight:700;color:var(--mute);margin-top:12px">ЕИК и знак «Проверено от Огледко»</div>
    <div class="grid2" style="margin-top:6px;align-items:end"><label>ЕИК<input id="pae" inputmode="numeric" maxlength="13" value="${esc(a.eik || '')}"></label>
     <label style="display:flex;gap:8px;align-items:center;font-weight:600;margin-bottom:10px"><input type="checkbox" id="pao" style="width:auto"${a.eik_ok ? ' checked' : ''}> ЕИК проверен</label></div>
    ${a.firm ? `<div class="mute" style="font-size:12.5px">Фирма на странице: ${esc(a.firm)}</div>` : ''}
    <div class="mute" style="font-size:12px;margin-top:4px">Сверьте ЕИК и название фирмы в Търговския регистър (portal.registryagency.bg), потом отметьте.</div>
    <div class="acts" style="margin-top:8px"><button class="b sm p" data-pageik="${a.id}">Сохранить ЕИК</button></div></div>
   <div class="card"><h3>Команда (${G.members.length})</h3>
    ${G.members.map((m) => `<div style="display:flex;gap:8px;align-items:center;padding:7px 0;border-top:1px solid var(--line);font-size:13px"><div style="flex:1"><b>${esc(m.name || '—')}</b><div class="mute" style="font-size:11.5px">${esc([m.handle && '@' + m.handle, m.city].filter(Boolean).join(' · '))}</div></div>
     <select data-pagrole="${m.user_id}" data-ag="${a.id}">${Object.entries(AROLE).map(([k, t]) => `<option value="${k}"${m.role === k ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`).join('')}
    ${(G.invited || []).map((i) => `<div style="display:flex;gap:8px;align-items:center;padding:7px 0;border-top:1px solid var(--line);font-size:13px"><div style="flex:1"><b>${esc(i.name || '—')}</b><div class="mute" style="font-size:11.5px">${i.handle ? '@' + esc(i.handle) + ' · ' : ''}приглашён ${dt(i.at)}, ждём ответа</div></div><button class="b sm" data-paguninv="${i.user_id}" data-ag="${a.id}">Отменить</button></div>`).join('')}
    <div style="font-size:12.5px;font-weight:700;color:var(--mute);margin-top:12px">Пригласить брокера</div>
    <div style="display:flex;gap:6px;margin-top:6px"><input id="pagq" placeholder="Имя, @ник, email или телефон" value="${esc((F && F.q) || '')}" style="flex:1"><button class="b sm" data-pagfind>Найти</button></div>
    ${F && F.res ? (F.res.length ? F.res.filter((x) => x.id !== PV.card).map((x) => `<div style="display:flex;gap:8px;align-items:center;padding:6px 0;font-size:13px"><div style="flex:1"><b>${esc(x.name || '—')}</b><div class="mute" style="font-size:11.5px">${esc([x.handle && '@' + x.handle, x.city].filter(Boolean).join(' · '))}${x.agency ? ` · <span class="bad">в агентстве «${esc(x.agency)}»</span>` : ''}</div></div>${x.agency ? '' : (G.invited || []).some((i) => i.user_id === x.id) ? '<span class="pill">приглашён</span>' : `<button class="b sm p" data-paginv="${x.id}" data-ag="${a.id}">Пригласить</button>`}</div>`).join('') : '<div class="mute" style="font-size:12.5px;margin-top:6px">Никого не нашлось.</div>') : ''}
    <div class="mute" style="font-size:12px;margin-top:8px">Брокер получает приглашение от имени руководителя и сам принимает его в кабинете: после этого руководитель видит его клиентов и сделки.</div></div></div>`;
}
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-pagnew],[data-pageik],[data-paginv],[data-paguninv],[data-pagfind]'); if (!t || !PV.card) return;
  e.preventDefault(); e.stopPropagation(); const ds = t.dataset, uid = PV.card; t.disabled = true;
  try {
    if (ds.pagnew !== undefined) {
      const n = $('#agn').value.trim(); if (!n) { toast('Укажите название'); $('#agn').focus(); return }
      const eik = $('#age').value.replace(/\D/g, ''); if (eik && !/^\d{9}(\d{4})?$/.test(eik)) { toast('ЕИК: 9 или 13 цифр'); return }
      PV.AG = await pvAgCall('admin_agency_create', { uid, p_name: n, p_city: $('#agc').value.trim(), p_eik: eik, p_eik_ok: $('#ago').checked });
      toast('Агентство создано'); pvAgNotify(uid, PV.AG.agency.id, 'created');
    } else if (ds.pageik) {
      const eik = $('#pae').value.replace(/\D/g, ''); if (eik && !/^\d{9}(\d{4})?$/.test(eik)) { toast('ЕИК: 9 или 13 цифр'); return }
      PV.AG = await pvAgCall('admin_agency_eik', { p_agency: ds.pageik, p_eik: eik, p_ok: $('#pao').checked }); toast(PV.AG.agency.eik_ok ? 'ЕИК проверен, знак на странице' : 'ЕИК сохранён');
    } else if (ds.pagfind !== undefined) {
      const q = $('#pagq').value.trim(); PV.AF = { q, res: await pvAgCall('admin_find_brokers', { q }) };
    } else if (ds.paginv) {
      await pvAgCall('admin_agency_invite', { p_agency: ds.ag, p_user: ds.paginv }); pvAgNotify(ds.paginv, ds.ag, 'invite'); toast('Приглашение отправлено'); PV.AG = await pvAgCall('admin_agency_get', { uid });
    } else if (ds.paguninv) {
      await pvAgCall('admin_agency_uninvite', { p_agency: ds.ag, p_user: ds.paguninv }); toast('Приглашение отменено'); PV.AG = await pvAgCall('admin_agency_get', { uid });
    }
    pvCard();
  } catch (er) { toast('Ошибка: ' + er.message) } finally { t.disabled = false }
}, true);
document.addEventListener('change', async (e) => {
  const s = e.target.closest('[data-pagrole]'); if (!s || !PV.card) return;
  if (s.value === 'owner' && !confirmOwner(s)) return;
  try { await pvAgCall('admin_agency_role', { p_agency: s.dataset.ag, p_user: s.dataset.pagrole, p_role: s.value }); toast(s.value === 'owner' ? 'Руководство передано' : 'Роль изменена'); PV.AG = await pvAgCall('admin_agency_get', { uid: PV.card }) } catch (er) { toast('Ошибка: ' + er.message) }
  pvCard();
});
// handing over the lead needs a second choice of the same option (no browser dialogs)
function confirmOwner(s) { if (s.dataset.sure === s.dataset.pagrole) return true; s.dataset.sure = s.dataset.pagrole; toast('Передать руководство? Выберите «Руководитель» ещё раз'); s.value = (PV.AG.members.find((m) => m.user_id === s.dataset.pagrole) || {}).role || 'agent'; return false }

// ---------- events ----------
function pvClose() { PV.card = null; PV.C = null; PV.conv = null; PV.msgs = null; PV.ask = null; const d = $('#drawer'); d.classList.remove('o', 'wide'); $('#ovl').classList.remove('o') }
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-pp],[data-papply],[data-pday],[data-pdd],[data-pdt],[data-pst],[data-ppl],[data-preset],[data-pb],[data-pclose],[data-ptab],[data-pconv],[data-prada],[data-pplan],[data-ptrial],[data-pfounder],[data-preset-pw],[data-pblock],[data-pblockok],[data-punblock],[data-pask]');
  if (!t) return; const ds = t.dataset; e.preventDefault(); e.stopPropagation();
  if (ds.pp) { pvPreset(ds.pp); return pvLoad() }
  if (ds.pday) { const d = addD(PV.to, +ds.pday); if (d > today()) return; PV.from = PV.to = d; PV.preset = d === today() ? 'today' : d === addD(today(), -1) ? 'yest' : ''; return pvLoad() }
  if (ds.pdd) { if (PV.card && !t.closest('#drawer')) return; const d = ds.pdd; PV.from = PV.to = d; PV.preset = d === today() ? 'today' : d === addD(today(), -1) ? 'yest' : ''; return pvLoad() }
  if (ds.papply !== undefined) { const f = $('#pfrom').value, to = $('#pto').value; if (!f || !to || to < f) { toast('Проверьте даты'); return } PV.from = f; PV.to = to; PV.preset = ''; return pvLoad() }
  if (ds.pdt) { PV.dtab = ds.pdt; return proView() }
  if (ds.pst) { PV.st = PV.st === ds.pst ? '' : ds.pst; return proView() }
  if (ds.ppl) { PV.pl = PV.pl === ds.ppl ? '' : ds.ppl; return proView() }
  if (ds.preset !== undefined) { PV.st = ''; PV.pl = ''; PV.q = ''; return proView() }
  if (ds.pb) { PV.AG = null; PV.AF = null; PV.card = ds.pb; PV.tab = 'over'; PV.conv = null; PV.ask = null; return pvLoadCard() }
  if (ds.pclose !== undefined) return pvClose();
  if (ds.ptab) { PV.tab = ds.ptab; if (ds.ptab === 'agency') { PV.AG = null; PV.AF = null; pvCard(); return pvAgLoad() } return pvCard() }
  if (ds.pask !== undefined) { PV.ask = null; return pvCard() }
  if (ds.pblock !== undefined) { PV.ask = 'block'; pvCard(); const i = $('#pbr'); if (i) i.focus(); return }
  if (ds.pconv) {
    if (PV.conv === ds.pconv) { PV.conv = null; return pvCard() }
    PV.conv = ds.pconv; PV.msgs = null; pvCard();
    try { PV.msgs = DEMO ? pvDemoApi('admin_conv_messages', { cid: ds.pconv }) : await API.rpc('admin_conv_messages', { cid: ds.pconv }) } catch (er) { PV.msgs = []; toast('Ошибка: ' + er.message) }
    return pvCard();
  }
  const uid = PV.card, b = PV.D.brokers.find((x) => x.id === uid);
  const run = async (fn, args, ok) => { try { await (DEMO ? pvDemoApi(fn, args) : API.rpc(fn, args)); toast(ok); PV.ask = null; await pvLoad() } catch (er) { toast('Ошибка: ' + er.message) } };
  if (ds.prada) return run('admin_set_rada', { uid, on_: ds.prada === '1' }, ds.prada === '1' ? 'Секретарь включён' : 'Секретарь выключен');
  if (ds.pplan !== undefined) { const pl = $('#ppl').value, u = $('#ppu').value; if (pl !== 'free' && !u) { toast('Укажите, до какой даты оплачен тариф'); return } return run('admin_set_plan', { uid, new_plan: pl, until: pl === 'free' ? null : new Date(u + 'T23:59:59').toISOString() }, 'Тариф сохранён') }
  if (ds.pfounder !== undefined) return run('admin_set_founder', { uid, on_: ds.pfounder === '1' }, ds.pfounder === '1' ? 'Брокер стал основателем' : 'Статус основателя снят');
  if (ds.ptrial) {
    const base = Math.max(Date.now(), Date.parse(b.trial_ends_at || 0) || 0);
    const until = ds.ptrial === 'early' ? '2099-12-31T00:00:00Z' : ds.ptrial === 'end' ? new Date().toISOString() : new Date((new Date(base).getFullYear() > 2090 ? Date.now() : base) + +ds.ptrial * 864e5).toISOString();
    return run('admin_pro_trial', { uid, until }, ds.ptrial === 'early' ? 'Включён ранний доступ' : ds.ptrial === 'end' ? 'Пробный период закончен' : 'Пробный продлён до ' + dt(until));
  }
  if (ds.presetPw !== undefined) {
    const em = PV.C?.profile?.email; if (!em) return;
    if (!DEMO) { const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + '/login/?reset=1', captchaToken: (window.OGTS ? await OGTS.token() : '') || undefined }); if (error) { toast('Ошибка: ' + error.message); return } }
    return run('admin_note', { uid, act: 'reset_pw', details: { email: em } }, 'Письмо для сброса пароля отправлено');
  }
  if (ds.pblockok !== undefined) { const r = $('#pbr').value.trim(); if (!r) { toast('Напишите причину'); return } return run('admin_block', { uid, reason: r }, 'Аккаунт заблокирован') }
  if (ds.punblock !== undefined) return run('admin_unblock', { uid }, 'Аккаунт разблокирован');
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && PV.card) pvClose() });
document.addEventListener('click', (e) => { if (e.target.id === 'ovl' && PV.card) pvClose() });

// ---------- demo (?demo) ----------
let PVD = null;
function pvDemo() {
  if (PVD) return PVD;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = (a) => a[ri(0, a.length - 1)];
  const now = Date.now(), dago = (n) => new Date(now - n * 864e5 - ri(0, 8) * 36e5).toISOString();
  const N = [['Иван Петров', 'Варна', 'Петров Имоти'], ['Мария Георгиева', 'Варна', 'Адрес'], ['Николай Димитров', 'Бургас', ''], ['Елена Стоянова', 'Бургас', 'Бургас Хоумс'], ['Георги Иванов', 'Варна', 'Петров Имоти'], ['Десислава Колева', 'Несебър', ''], ['Стефан Тодоров', 'Варна', ''], ['Анна Смирнова', 'Слънчев бряг', 'Sun Estate'], ['Пламен Николов', 'Созопол', ''], ['Татяна Шебалина', 'Бяла', 'Realty Invest BG'], ['Владимир Попов', 'Варна', 'Адрес'], ['Росица Маринова', 'Балчик', '']];
  const B = N.map(([n, c, a], i) => {
    const age = [80, 62, 45, 40, 33, 28, 20, 15, 10, 1, 55, 70][i], idle = [0, 1, 3, 0, 12, 2, 40, 5, 0, 0, 25, 60][i], lvl = [6, 5, 4, 6, 3, 2, 1, 3, 2, 0, 4, 1][i];
    const cl = lvl >= 3 ? ri(6, 40) : lvl >= 2 ? ri(1, 5) : 0, pr = lvl >= 2 ? ri(3, 25) : lvl >= 1 ? ri(1, 2) : 0, sh = lvl >= 4 ? ri(5, 30) : lvl >= 3 ? ri(1, 4) : 0, de = lvl >= 5 ? ri(1, 6) : 0, paid = lvl >= 6 ? ri(1, 3) : 0;
    return { id: 'b' + i, email: n.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '') + i + '@mail.bg', full_name: n, phone: '+3598' + ri(7, 9) + ri(1000000, 9999999), city: c, handle: lvl >= 1 ? 'broker' + i : null,
      agency: a || null, agency_id: a ? 'a' + a.length : null, role: a ? (i === 0 ? 'owner' : 'agent') : null, plan: lvl >= 5 ? 'sec' : 'free', trial_ends_at: i === 3 ? dago(-12) : i === 7 ? dago(-3) : '2099-12-31T00:00:00Z', paid_until: i === 3 ? dago(-20) : null,
      is_admin: false, created_at: dago(age), last_sign_in_at: dago(idle), blocked_at: i === 11 ? dago(20) : null, photo: lvl >= 2, about: lvl >= 3, sec_on: lvl >= 3, tg: lvl >= 4,
      clients: cl, hot: lvl >= 3 ? ri(0, 4) : 0, props: pr, props_active: Math.round(pr * 0.7), on_portal: Math.round(pr * 0.4), showings: sh, showings_done: Math.round(sh * 0.7), deals: de, deals_open: Math.max(0, de - paid), deals_paid: paid,
      commission: paid * ri(2500, 6000), tasks_overdue: lvl >= 3 ? ri(0, 5) : 0, convs: lvl >= 3 ? ri(2, 30) : 0, devices: ri(1, 3), ai_cost: lvl >= 3 ? +(rnd() * 4).toFixed(2) : 0,
      first_client: cl ? dago(age - 2) : null, first_prop: pr ? dago(age - 1) : null, first_showing: sh ? dago(age - 6) : null, first_deal: de ? dago(age - 20) : null, last_active: dago(idle), _lvl: lvl, _idle: idle, _age: age };
  });
  const days = [], active = [], perB = {};
  for (let k = 0; k < 400; k++) {
    const d = iso(new Date(now - k * 864e5)), wd = new Date(d).getUTCDay(), wk = wd === 0 || wd === 6 ? 0.5 : 1; let u = 0; const agg = {};
    for (const b of B) {
      if (k < b._idle || k > b._age || b.blocked_at && k < 20) continue;
      const on = rnd() < (0.25 + b._lvl * 0.1) * wk; if (!on) continue; u++;
      const ev = { login: ri(1, 3), client: b._lvl >= 3 ? ri(0, 2) : 0, prop: b._lvl >= 2 && rnd() < 0.3 ? 1 : 0, showing: b._lvl >= 3 && rnd() < 0.5 ? ri(1, 2) : 0, showing_held: b._lvl >= 3 && rnd() < 0.5 ? ri(1, 2) : 0, deal: b._lvl >= 5 && rnd() < 0.08 ? 1 : 0, paid: b._lvl >= 6 && rnd() < 0.03 ? 1 : 0, task: b._lvl >= 3 ? ri(0, 4) : 0, reply: b._lvl >= 3 ? ri(0, 6) : 0, ai: b.sec_on ? ri(0, 14) : 0, in: b.sec_on ? ri(0, 12) : 0, sel: b._lvl >= 4 && rnd() < 0.3 ? 1 : 0, view: b._lvl >= 2 ? ri(0, 9) : 0 };
      if (k === b._age) ev.signup = 1;
      for (const [kk, n] of Object.entries(ev)) if (n) { agg[kk] = (agg[kk] || 0) + n; ((perB[b.id] = perB[b.id] || {})[d] = perB[b.id][d] || {})[kk] = n }
    }
    for (const [kk, n] of Object.entries(agg)) days.push({ d, k: kk, n, u: 1 }); if (u) active.push({ d, u });
  }
  return PVD = { B, days, active, perB, rnd, ri, pick, dago };
}
function pvDemoApi(fn, a) {
  const X = pvDemo(), inP = (d) => d >= PV.from && d <= PV.to;
  if (fn.startsWith('admin_agency') || fn === 'admin_find_brokers') {
    const AGD = (window.PVAGD = window.PVAGD || {});
    const b = X.B.find((x) => x.id === (a.uid || PV.card)) || {};
    if (fn === 'admin_find_brokers') return X.B.filter((x) => (x.full_name || '').toLowerCase().includes(String(a.q || '').toLowerCase())).slice(0, 8).map((x) => ({ id: x.id, name: x.full_name, handle: x.handle, city: x.city, agency: AGD[x.id] ? null : x.agency }));
    const g = AGD[PV.card];
    if (fn === 'admin_agency_get') return g || { agency: null, invites: [] };
    if (fn === 'admin_agency_create') { AGD[PV.card] = { role: 'owner', agency: { id: 'ag-demo', name: a.p_name, city: a.p_city, eik: a.p_eik || null, eik_ok: !!(a.p_eik && a.p_eik_ok), slug: null, published: false, created_at: new Date().toISOString(), invite_code: 'k3m9q2' }, members: [{ user_id: PV.card, name: b.full_name, handle: b.handle, city: b.city, role: 'owner' }], invited: [] }; return AGD[PV.card] }
    if (fn === 'admin_agency_eik') { g.agency.eik = a.p_eik || null; g.agency.eik_ok = !!(a.p_eik && a.p_ok); return g }
    if (fn === 'admin_agency_invite') { const x = X.B.find((y) => y.id === a.p_user) || {}; g.invited.unshift({ user_id: a.p_user, name: x.full_name, handle: x.handle, at: new Date().toISOString() }); return g }
    if (fn === 'admin_agency_uninvite') { g.invited = g.invited.filter((i) => i.user_id !== a.p_user); return g }
    if (fn === 'admin_agency_role') { if (a.p_role === 'owner') g.members.forEach((m) => { if (m.role === 'owner') m.role = 'manager' }); g.members.find((m) => m.user_id === a.p_user).role = a.p_role; return g }
  }
  if (fn === 'admin_pro') {
    const brokers = X.B.map((b) => { const ev = {}; let ad = 0; for (const [d, o] of Object.entries(X.perB[b.id] || {})) if (inP(d)) { ad++; for (const [k, n] of Object.entries(o)) ev[k] = (ev[k] || 0) + n } return { ...b, ev, active_days: ad } });
    const hours = pvDemoHours(X.days.filter((x) => inP(x.d)));
    return { brokers, hours, days: X.days.filter((x) => inP(x.d)), active: X.active.filter((x) => inP(x.d)), ai_kinds: { chat: 6.4, helper: 0.8, describe: 1.2, photo_enhance: 2.7 } };
  }
  if (fn === 'admin_pro_broker') {
    const b = X.B.find((x) => x.id === a.uid), { ri, pick, dago } = X, CN = ['Петър', 'Олга', 'John', 'Мартин', 'Anna', 'Сергей', 'Ирина', 'Klaus', 'Даниела', 'Тодор', 'Наталья', 'Ахмед'];
    const ST = ['Нов', 'Квалифициран', 'Оглед', 'Преговори', 'Сделка', 'Отказ'];
    const clients = Array.from({ length: b.clients }, (_, i) => ({ id: 'c' + i, name: pick(CN) + ' ' + String.fromCharCode(1040 + ri(0, 25)) + '.', stage: pick(ST), hot: ri(0, 5) === 0, source: pick(['Telegram', 'Сайт', 'imot.bg', 'Препоръка', 'Живая ссылка', 'Портал']), lang: pick(['BG', 'RU', 'EN', 'DE']), created_at: dago(ri(1, b._age)), updated_at: dago(ri(b._idle, b._idle + 20)), showings: ri(0, 3) }));
    const props = Array.from({ length: b.props }, (_, i) => ({ id: 'p' + i, code: 'VAR-' + (10400 + i), type: pick(['Апартамент', 'Студио', 'Къща', 'Мезонет']), rooms: ri(1, 4), district: pick(['Чайка', 'Бриз', 'Левски', 'Център', 'Възраждане']), city: b.city, deal: pick(['Продажба', 'Наем']), price: ri(60, 260) * 1000, status: pick(['Активен', 'Активен', 'Капаро', 'Продаден', 'Архив']), on_portal: ri(0, 1) === 1, created_at: dago(ri(1, b._age)), updated_at: dago(ri(1, 30)), mod_hidden_at: null, share_token: null, views: ri(0, 120), views_period: ri(0, 30) }));
    const showings = Array.from({ length: b.showings }, () => ({ starts_at: dago(ri(-5, 40)), status: pick(['done', 'done', 'planned', 'confirmed', 'cancelled']), outcome: pick(['Хареса', 'Мисли', 'Не става', null]), place: pick(['ул. Цар Освободител 12', 'кв. Бриз', 'Център, ет. 3']), client: pick(CN), signed: ri(0, 1) === 1 })).sort((x, y) => y.starts_at.localeCompare(x.starts_at));
    const deals = Array.from({ length: b.deals }, (_, i) => ({ stage: i < b.deals_paid ? 'Комисиона получена' : pick(['Оферта', 'Капаро', 'Предварителен договор']), price: ri(80, 220) * 1000, com_buyer_pct: 3, com_seller_pct: ri(0, 1) ? 2 : null, notary_at: i < b.deals_paid ? dago(ri(5, 60)).slice(0, 10) : null, paid_at: i < b.deals_paid ? dago(ri(3, 50)).slice(0, 10) : null, lost_reason: null, created_at: dago(ri(10, 70)), updated_at: dago(ri(1, 20)), client: pick(CN), prop: 'VAR-' + (10400 + i) + ' · Апартамент · Чайка' }));
    const convs = Array.from({ length: Math.min(b.convs, 12) }, (_, i) => ({ id: 'v' + i, channel: pick(['telegram', 'web', 'telegram']), title: null, status: pick(['ai', 'ai', 'wait', 'me', 'done']), lang: pick(['bg', 'ru', 'en']), last_at: dago(ri(0, 20)), client: pick(CN), n: ri(3, 40), ai: ri(1, 20) }));
    const days = []; for (const [d, o] of Object.entries(X.perB[b.id] || {})) if (inP(d)) for (const [k, n] of Object.entries(o)) days.push({ d, k, n });
    const activity = days.filter((x) => ['client', 'prop', 'deal', 'showing'].includes(x.k)).slice(0, 40).map((x) => ({ at: x.d + 'T' + String(ri(9, 19)).padStart(2, '0') + ':' + String(ri(10, 59)) + ':00Z', entity: { client: 'client', prop: 'property', deal: 'deal', showing: 'showing' }[x.k], action: pick(['add', 'edit', 'edit']), label: x.k === 'prop' ? 'VAR-' + ri(10400, 10420) + ' · Апартамент Чайка · Варна' : pick(CN), detail: ri(0, 1) ? { stage: ['Нов', 'Оглед'] } : null, by_me: ri(0, 4) > 0, by_ai: false })).sort((x, y) => y.at.localeCompare(x.at));
    const hours = pvDemoHours(days);
    return { hours, profile: { ...b, email_confirmed_at: b.created_at, wa: b._lvl >= 2, viber: false, tg_pub: b._lvl >= 3, com_buyer_pct: 3, com_seller_pct: null }, agency: b.agency ? { name: b.agency, role: b.role, members: [{}, {}, {}] } : null,
      sec: { enabled: b.sec_on, tg: b.tg, sales_model: 'spin', knowledge: b._lvl >= 3 ? ri(2, 14) : 0 }, clients, props, showings, deals, tasks: { open: ri(0, 12), overdue: b.tasks_overdue, done_period: ri(0, 30) }, convs,
      ai: b.sec_on ? [{ kind: 'chat', n: ri(20, 300), cost: +(b.ai_cost * 0.7).toFixed(2) }, { kind: 'helper', n: ri(5, 40), cost: +(b.ai_cost * 0.1).toFixed(2) }, { kind: 'describe', n: ri(1, 10), cost: +(b.ai_cost * 0.2).toFixed(2) }] : [],
      devices: Array.from({ length: b.devices }, (_, i) => ({ name: ['iPhone', 'MacBook', 'Android'][i], app: 'pro', ip: '85.130.' + ri(1, 250) + '.' + ri(1, 250), ua: ['iPhone', 'Macintosh', 'Android'][i], created_at: dago(b._age - i), last_at: dago(b._idle + i * 3) })),
      days, activity, log: [] };
  }
  if (fn === 'admin_conv_messages') return [{ role: 'client', text: 'Здравейте, търся двустаен в Чайка до 120 000 €.', created_at: X.dago(3) }, { role: 'ai', text: 'Здравейте! Имаме няколко подходящи варианта. Кога ви е удобно за оглед?', created_at: X.dago(3) }, { role: 'client', text: 'В събота сутринта.', created_at: X.dago(2) }, { role: 'broker', text: 'Записах ви за събота в 10:00. Ще ви пратя адреса.', created_at: X.dago(2) }];
  const b = X.B.find((x) => x.id === a.uid);
  if (fn === 'admin_set_rada') b.sec_on = a.on_;
  if (fn === 'admin_set_plan') { b.plan = a.new_plan; b.paid_until = a.until }
  if (fn === 'admin_pro_trial') b.trial_ends_at = a.until;
  if (fn === 'admin_set_founder') { PV.FD = PV.FD || []; if (a.on_) { if (!PV.FD.some((f) => f.id === a.uid)) { let n = 1; while (PV.FD.some((f) => f.no === n)) n++; PV.FD.push({ id: a.uid, no: n, at: new Date().toISOString(), seen: false, name: b.full_name }) } b.plan = 'ag'; b.paid_until = '2099-12-31T00:00:00Z' } else PV.FD = PV.FD.filter((f) => f.id !== a.uid) }
  if (fn === 'admin_block') b.blocked_at = new Date().toISOString();
  if (fn === 'admin_unblock') b.blocked_at = null;
  return null;
}

function pvDemoHours(days) {
  const H = {}, W = [0, 0, 0, 0, 0, 0, 0, 1, 3, 6, 8, 8, 6, 5, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0], tot = W.reduce((a, b) => a + b, 0);
  let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const pickH = () => { let v = r() * tot; for (let h = 0; h < 24; h++) { v -= W[h]; if (v <= 0) return h } return 12 };
  for (const x of days) for (let i = 0; i < x.n; i++) { const h = pickH(), k = h + ':' + x.k; H[k] = H[k] || { h, k: x.k, n: 0, u: 0 }; H[k].n++; H[k].u = Math.min(H[k].n, Math.max(H[k].u, 1 + Math.floor(r() * 3))) }
  return Object.values(H);
}
