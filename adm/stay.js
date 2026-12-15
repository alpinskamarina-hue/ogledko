// Суперадмин · Посуточно (066_admin_stay.sql). Daily statistics are counted here from admin_stay(from, to).
// Uses helpers from adm.js (API, esc, eur, dt, dtm, toast, DEMO, $). Guest identity data is never loaded.
const SY = { from: null, to: null, preset: 'month', D: null, err: null, card: null, edit: null, tab: 'days', q: '' };
const iso = (d) => d.toISOString().slice(0, 10);
const addD = (s, n) => { const x = new Date(s + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return iso(x) };
const today = () => iso(new Date());
const nightsOf = (b) => Math.max(1, Math.round((Date.parse(b.check_out) - Date.parse(b.check_in)) / 864e5));
const SRC = { booking: ['Booking', '#003580'], airbnb: ['Airbnb', '#ff5a5f'], ogledko: ['Огледко', 'var(--brand-fill)'], manual: ['Вручную', '#8a8175'] };
const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const ddm = (s) => s.slice(8, 10) + '.' + s.slice(5, 7);
const spTitle = (p) => (p.type === 'Апартамент' && p.rooms ? p.rooms + '-стаен' : p.type || 'Имот') + (p.district ? ', ' + p.district : '');

function syPreset(k) {
  const t = today(), y = t.slice(0, 4); SY.preset = k;
  if (k === 'month') { SY.from = t.slice(0, 8) + '01'; const n = new Date(Date.UTC(+y, +t.slice(5, 7), 0)); SY.to = iso(n) }
  else if (k === 'past30') { SY.from = addD(t, -29); SY.to = t }
  else if (k === 'next30') { SY.from = t; SY.to = addD(t, 29) }
  else if (k === 'season') { SY.from = y + '-06-01'; SY.to = y + '-09-30' }
  else if (k === 'year') { SY.from = y + '-01-01'; SY.to = y + '-12-31' }
}
async function syLoad() {
  SY.D = null; SY.err = null; stayView();
  try { SY.D = DEMO ? syDemo() : await API.rpc('admin_stay', { p_from: SY.from, p_to: SY.to }) } catch (e) { SY.err = e.message }
  if (VIEW === 'stay') stayView();
}

// ---------- numbers ----------
function syDays() { const out = []; for (let d = SY.from; d <= SY.to; d = addD(d, 1)) out.push(d); return out }
function syCalc() {
  const D = SY.D, days = syDays(), act = D.props.filter((p) => p.enabled !== false), aid = new Set(act.map((p) => p.id));
  const conf = D.bookings.filter((b) => b.status === 'confirmed' && aid.has(b.property_id));
  const rows = days.map((d) => {
    const on = conf.filter((b) => b.check_in <= d && d < b.check_out), src = {};
    on.forEach((b) => src[b.source] = (src[b.source] || 0) + 1);
    const rev = on.reduce((a, b) => a + (Number(b.total) || 0) / nightsOf(b), 0);
    return { d, wd: WD[new Date(d + 'T00:00:00Z').getUTCDay()], occ: on.length, tot: act.length, pct: act.length ? on.length / act.length : 0, rev, adr: on.length ? rev / on.length : 0, src,
      arr: conf.filter((b) => b.check_in === d).length, dep: conf.filter((b) => b.check_out === d).length,
      nw: D.bookings.filter((b) => String(b.created_at).slice(0, 10) === d).length,
      cx: D.bookings.filter((b) => b.cancelled_at && String(b.cancelled_at).slice(0, 10) === d).length,
      cl: D.cleanings.filter((c) => c.day === d && c.status !== 'cancelled').length };
  });
  const nights = rows.reduce((a, r) => a + r.occ, 0), cap = act.length * days.length, rev = rows.reduce((a, r) => a + r.rev, 0);
  const made = D.bookings.filter((b) => String(b.created_at).slice(0, 10) >= SY.from && String(b.created_at).slice(0, 10) <= SY.to);
  const madeOk = made.filter((b) => b.status === 'confirmed');
  const los = madeOk.length ? madeOk.reduce((a, b) => a + nightsOf(b), 0) / madeOk.length : 0;
  const lead = madeOk.length ? madeOk.reduce((a, b) => a + Math.max(0, (Date.parse(b.check_in) - Date.parse(String(b.created_at).slice(0, 10))) / 864e5), 0) / madeOk.length : 0;
  const src = {}; conf.forEach((b) => { if (b.check_out > SY.from && b.check_in <= SY.to) src[b.source] = (src[b.source] || 0) + 1 });
  const per = D.props.map((p) => {
    const pr = rows.map((r) => conf.filter((b) => b.property_id === p.id && b.check_in <= r.d && r.d < b.check_out));
    const n = pr.filter((x) => x.length).length, rv = pr.reduce((a, x) => a + x.reduce((s, b) => s + (Number(b.total) || 0) / nightsOf(b), 0), 0);
    const next = conf.filter((b) => b.property_id === p.id && b.check_in >= today()).sort((a, b) => a.check_in.localeCompare(b.check_in))[0];
    return { p, n, pct: days.length ? n / days.length : 0, rev: rv, adr: n ? rv / n : 0, next, cells: pr };
  });
  return { rows, nights, cap, rev, occ: cap ? nights / cap : 0, adr: nights ? rev / nights : 0, revpar: cap ? rev / cap : 0, made: made.length, cx: made.filter((b) => b.status === 'cancelled').length, los, lead, src, per, act };
}
function syIssues() {
  const D = SY.D, t = today(), soon = addD(t, 3), out = [], P = Object.fromEntries(D.props.map((p) => [p.id, p]));
  const nm = (id) => { const p = P[id]; return p ? `${esc(spTitle(p))} (${esc(p.owner || '—')})` : '' };
  for (const p of D.props) {
    if (p.sync_error) out.push(['no', 'Синхронизация', `${esc(p.sync_error).slice(0, 120)} · ${nm(p.id)}`, p.id]);
    else if ((p.sync_booking || p.sync_airbnb) && p.synced_at && Date.now() - Date.parse(p.synced_at) > 864e5) out.push(['r', 'Синхронизация', `календарь не обновлялся с ${dtm(p.synced_at)} · ${nm(p.id)}`, p.id]);
    if (p.clean_overdue) out.push(['r', 'Уборка', `${p.clean_overdue} не отмечена как сделанная · ${nm(p.id)}`, p.id]);
    if (p.tax_unpaid_n) out.push(['r', 'Налог', `не оплачен за ${p.tax_unpaid_n} мес. (${eur(p.tax_unpaid)}) · ${nm(p.id)}`, p.id]);
    if (p.enabled && !p.esti) out.push(['r', 'ЕСТИ', `нет номера ЕСТИ · ${nm(p.id)}`, p.id]);
  }
  const conf = D.bookings.filter((b) => b.status === 'confirmed');
  for (const b of conf) {
    const o = conf.find((x) => x !== b && x.property_id === b.property_id && x.check_in < b.check_out && b.check_in < x.check_out && x.id > b.id);
    if (o) out.push(['no', 'Двойная бронь', `${ddm(b.check_in)}–${ddm(b.check_out)} ${SRC[b.source]?.[0] || b.source} и ${SRC[o.source]?.[0] || o.source} · ${nm(b.property_id)}`, b.property_id]);
    if (b.check_in >= t && b.check_in <= soon && b.guests && b.guests_filled < b.guests && b.source !== 'booking' && b.source !== 'airbnb') out.push(['r', 'Данные гостей', `заезд ${ddm(b.check_in)}: заполнено ${b.guests_filled} из ${b.guests} · ${nm(b.property_id)}`, b.property_id]);
    if (b.check_in < t && b.guests_filled > b.guests_esti) out.push(['r', 'ЕСТИ', `${b.guests_filled - b.guests_esti} гостей не отправлены (${ddm(b.check_in)}) · ${nm(b.property_id)}`, b.property_id]);
  }
  return out;
}

// ---------- view ----------
function stayView() {
  if (!SY.from) { syPreset('month'); syLoad(); return }
  const m = $('#main'), seg = (k, t) => `<button class="${SY.preset === k ? 'a' : ''}" data-sp="${k}">${t}</button>`;
  const head = `<h1>Посуточная аренда</h1><div class="mute">Все объекты собственников, которые сдаются посуточно: брони, деньги, уборка, синхронизация с Booking/Airbnb, закон и налоги. Ночь считается по дате заезда: ночь 15.12 = с 15 на 16 декабря.</div>
   <div class="bar" style="margin-top:12px"><div class="seg">${seg('past30', 'Прошлые 30 дн.')}${seg('month', 'Этот месяц')}${seg('next30', 'Следующие 30 дн.')}${seg('season', 'Сезон')}${seg('year', 'Год')}</div>
   <input type="date" id="sfrom" value="${SY.from}"> — <input type="date" id="sto" value="${SY.to}"><button class="b sm" data-sapply>Показать</button></div>`;
  if (SY.err) { m.innerHTML = head + `<p class="bad">${esc(SY.err)}${/function|schema/i.test(SY.err) ? ' (нужна миграция 066_admin_stay.sql)' : ''}</p>`; return }
  if (!SY.D) { m.innerHTML = head + '<p class="mute">Загрузка…</p>'; return }
  if (!SY.D.props.length) { m.innerHTML = head + '<div class="tip">Пока ни один собственник не включил посуточную аренду.</div>'; return }
  const C = syCalc(), I = syIssues(), pc = (x) => Math.round(x * 100) + '%';
  const srcT = Object.values(C.src).reduce((a, b) => a + b, 0) || 1;
  const tabs = (k, t) => `<button class="${SY.tab === k ? 'a' : ''}" data-stab="${k}">${t}</button>`;
  m.innerHTML = head + `
  <div class="kp">${[[pc(C.occ), 'загрузка'], [C.nights + ' / ' + C.cap, 'ночей продано'], [eur(Math.round(C.rev)), 'выручка за ночи'], [eur(Math.round(C.adr)), 'средняя ночь (ADR)'], [eur(Math.round(C.revpar)), 'на объект в день (RevPAR)'], [C.made, 'новых броней'], [C.made ? pc(C.cx / C.made) : '—', 'отмены'], [C.los ? C.los.toFixed(1) : '—', 'ночей в брони'], [C.lead ? Math.round(C.lead) + ' дн.' : '—', 'бронируют заранее']].map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
  <div class="cards" style="grid-template-columns:1fr 1fr;margin-top:0">
   <div class="card"><h3>Откуда брони</h3><div style="display:grid;gap:7px;margin-top:8px;font-size:13px">${Object.entries(SRC).map(([k, [t, c]]) => `<div>${t} <b style="float:right">${C.src[k] || 0}</b><div style="height:7px;border-radius:9px;background:var(--bg);margin-top:3px"><div style="width:${Math.round((C.src[k] || 0) / srcT * 100)}%;height:7px;border-radius:9px;background:${c}"></div></div></div>`).join('')}</div></div>
   <div class="card"><h3>Требует внимания ${I.length ? `<span class="pill no">${I.length}</span>` : '<span class="pill ok">всё в порядке</span>'}</h3><div style="display:grid;gap:8px;margin-top:8px;font-size:13px;max-height:190px;overflow:auto">${I.map(([c, t, x, pid]) => `<div><span class="pill ${c}">${t}</span> <a href="#" data-sopen="${pid}" style="color:inherit">${x}</a></div>`).join('') || '<span class="mute">Проблем нет.</span>'}</div></div>
  </div>
  <div class="card" style="margin-top:12px"><h3>По дням: загрузка и выручка</h3>${syChart(C.rows)}</div>
  <div class="bar" style="margin-top:16px"><div class="seg">${tabs('days', 'Таблица по дням')}${tabs('grid', 'Шахматка')}${tabs('props', 'По объектам')}</div><input id="sq" placeholder="Объект, собственник, город" value="${esc(SY.q)}" style="flex:1;min-width:160px"></div>
  ${SY.tab === 'days' ? syDayTable(C) : SY.tab === 'grid' ? syGrid(C) : syPropTable(C)}
  <div class="note">Данные гостей (паспорта, ЕГН) администратор не видит: только сколько гостей заполнено и отправлено в ЕСТИ. Выручка = сумма брони, разделённая по ночам; без уборки и налога, если их нет в сумме.</div>`;
  const q = $('#sq'); if (q) q.oninput = (e) => { SY.q = e.target.value; const pos = e.target.selectionStart; stayView(); const n = $('#sq'); n.focus(); n.setSelectionRange(pos, pos) };
  if (SY.card) syCard();
}
function syChart(R) {
  const W = 1000, H = 190, n = R.length, bw = W / n, mx = Math.max(1, ...R.map((r) => r.rev));
  const bars = R.map((r, i) => { const h = Math.round(r.pct * (H - 30)); return `<rect x="${(i * bw + 1).toFixed(1)}" y="${H - 20 - h}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${h}" rx="2" fill="${r.wd === 'Сб' || r.wd === 'Вс' ? 'var(--brand-fill)' : 'var(--brand-soft, #f4d7db)'}" stroke="var(--brand-fill)" stroke-width=".6"><title>${ddm(r.d)} ${r.wd}: занято ${r.occ} из ${r.tot} (${Math.round(r.pct * 100)}%), выручка ${eur(Math.round(r.rev))}, заезды ${r.arr}, выезды ${r.dep}</title></rect>` }).join('');
  const line = R.map((r, i) => `${(i * bw + bw / 2).toFixed(1)},${(H - 20 - r.rev / mx * (H - 30)).toFixed(1)}`).join(' ');
  const lab = R.map((r, i) => (n <= 31 || i % Math.ceil(n / 31) === 0) ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 6}" font-size="${n > 40 ? 8 : 10}" text-anchor="middle" fill="var(--mute)">${r.d.slice(8, 10)}</text>` : '').join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${bars}<polyline points="${line}" fill="none" stroke="var(--ink)" stroke-width="1.6"/>${lab}</svg>
   <div class="mute" style="font-size:12px;margin-top:4px">Столбики: доля занятых объектов (тёмные — выходные). Линия: выручка за ночь, максимум ${eur(Math.round(mx))}. Наведите на столбик, чтобы увидеть день.</div>`;
}
function syDayTable(C) {
  const R = C.rows, sum = (k) => R.reduce((a, r) => a + r[k], 0);
  return `<table><thead><tr><th>День</th><th>Занято</th><th>Загрузка</th><th>Выручка</th><th>ADR</th><th>Источники</th><th>Заезды</th><th>Выезды</th><th>Новые брони</th><th>Отмены</th><th>Уборки</th></tr></thead><tbody>
  ${R.map((r) => `<tr${r.d === today() ? ' style="background:var(--brand-soft)"' : ''}><td><b>${ddm(r.d)}</b> <span class="mute">${r.wd}</span></td><td>${r.occ} / ${r.tot}</td><td>${Math.round(r.pct * 100)}%</td><td>${r.rev ? eur(Math.round(r.rev)) : '—'}</td><td>${r.adr ? eur(Math.round(r.adr)) : '—'}</td>
   <td>${Object.entries(r.src).map(([k, v]) => `<span class="pill" style="border-color:${SRC[k]?.[1]}">${SRC[k]?.[0] || k} ${v}</span>`).join('') || '—'}</td><td>${r.arr || ''}</td><td>${r.dep || ''}</td><td>${r.nw || ''}</td><td>${r.cx ? `<span class="bad">${r.cx}</span>` : ''}</td><td>${r.cl || ''}</td></tr>`).join('')}
  <tr style="font-weight:800"><td>Итого</td><td>${C.nights} / ${C.cap}</td><td>${Math.round(C.occ * 100)}%</td><td>${eur(Math.round(C.rev))}</td><td>${eur(Math.round(C.adr))}</td><td></td><td>${sum('arr')}</td><td>${sum('dep')}</td><td>${sum('nw')}</td><td>${sum('cx')}</td><td>${sum('cl')}</td></tr></tbody></table>`;
}
const syMatch = (p) => { const q = SY.q.toLowerCase(); return !q || [p.owner, p.city, p.district, p.type, p.code].some((x) => String(x || '').toLowerCase().includes(q)) };
function syGrid(C) {
  const R = C.rows, cw = R.length > 62 ? 6 : R.length > 31 ? 12 : 22;
  return `<div style="overflow:auto;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px"><table style="border:0;width:auto;border-collapse:separate;border-spacing:2px"><thead><tr><th style="background:none;border:0">Объект</th>${R.map((r) => `<th style="background:none;border:0;padding:0;font-size:9.5px;text-align:center;width:${cw}px;color:${r.wd === 'Сб' || r.wd === 'Вс' ? 'var(--brand-strong)' : 'var(--mute)'}">${cw > 10 ? r.d.slice(8, 10) : ''}</th>`).join('')}</tr></thead><tbody>
  ${C.per.filter((x) => syMatch(x.p)).map((x) => `<tr><td style="border:0;padding:2px 8px 2px 0;white-space:nowrap"><a href="#" data-sopen="${x.p.id}" style="color:inherit;font-weight:700;font-size:12.5px">${esc(spTitle(x.p))}</a> <span class="mute" style="font-size:11px">${Math.round(x.pct * 100)}%</span></td>${x.cells.map((bs, i) => { const b = bs[0]; return `<td title="${ddm(R[i].d)}${b ? ' · ' + (SRC[b.source]?.[0] || b.source) + ' · ' + ddm(b.check_in) + '–' + ddm(b.check_out) + (bs.length > 1 ? ' · ДВОЙНАЯ БРОНЬ' : '') : ' · свободно'}" style="border:0;padding:0;height:18px;width:${cw}px;border-radius:3px;background:${b ? SRC[b.source]?.[1] : 'var(--bg)'};${bs.length > 1 ? 'outline:2px solid #e8a400;' : ''}"></td>` }).join('')}</tr>`).join('')}</tbody></table>
  <div class="mute" style="font-size:12px;margin-top:6px">${Object.values(SRC).map(([t, c]) => `<span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${c};vertical-align:-1px"></span> ${t}`).join(' &nbsp; ')} &nbsp; <span style="display:inline-block;width:10px;height:10px;border-radius:2px;outline:2px solid #e8a400"></span> двойная бронь</div></div>`;
}
function syPropTable(C) {
  return `<table><thead><tr><th>Объект</th><th>Собственник</th><th>Цена</th><th>Загрузка</th><th>Ночей</th><th>Выручка</th><th>ADR</th><th>Ближайший заезд</th><th>Синхр.</th><th>Закон</th></tr></thead><tbody>
  ${C.per.filter((x) => syMatch(x.p)).map(({ p, n, pct, rev, adr, next }) => `<tr data-sopen="${p.id}" style="cursor:pointer${SY.card === p.id ? ';background:var(--brand-soft)' : ''}"><td class="nm"><b>${esc(spTitle(p))}</b><a>${esc(p.code || '')} · ${esc(p.city || '')}</a></td><td>${esc(p.owner || '—')}</td>
   <td>${p.base_price ? eur(p.base_price) : '—'}${(p.seasons || []).length ? ` <span class="mute" style="font-size:12px">+${p.seasons.length} сез.</span>` : ''}</td><td>${Math.round(pct * 100)}%</td><td>${n}</td><td>${eur(Math.round(rev))}</td><td>${adr ? eur(Math.round(adr)) : '—'}</td>
   <td>${next ? `${ddm(next.check_in)} · ${next.guests || '?'} гост.` : '—'}</td>
   <td>${p.sync_error ? '<span class="pill no">ошибка</span>' : (p.sync_booking || p.sync_airbnb) ? `<span class="pill ok">${p.synced_at ? 'ок, ' + ago(p.synced_at) : 'ок'}</span>` : '<span class="pill">не подключено</span>'}</td>
   <td>${p.esti ? '<span class="pill ok">ЕСТИ ✓</span>' : '<span class="pill r">нет ЕСТИ</span>'} ${p.cat_kind !== 'none' ? '<span class="pill">кат. ✓</span>' : ''}${p.enabled === false ? ' <span class="pill">выключено</span>' : ''}</td></tr>`).join('')}</tbody></table>`;
}

// ---------- card ----------
function syCard() {
  const p = SY.D.props.find((x) => x.id === SY.card); if (!p) return;
  const d = $('#drawer'); d.classList.add('o'); $('#ovl').classList.add('o');
  const B = SY.D.bookings.filter((b) => b.property_id === p.id).sort((a, b) => a.check_in.localeCompare(b.check_in));
  const C = SY.D.cleanings.filter((c) => c.property_id === p.id);
  const pay = { no: 'не оплачено', part: 'частично', full: 'оплачено', ext: 'оплата на Booking/Airbnb' };
  const bRow = (b) => SY.edit === b.id ? `<div class="obj" style="display:block"><b>${ddm(b.check_in)}–${ddm(b.check_out)} · ${SRC[b.source]?.[0] || b.source}</b>
     <div class="grid2"><label>Заезд<input type="date" id="be_in" value="${b.check_in}"></label><label>Выезд<input type="date" id="be_out" value="${b.check_out}"></label>
     <label>Гостей<input type="number" id="be_g" value="${b.guests ?? ''}" min="1" max="30"></label><label>Сумма, €<input type="number" id="be_t" value="${b.total ?? ''}" step="0.01"></label>
     <label>Оплачено, €<input type="number" id="be_p" value="${b.paid_amount ?? 0}" step="0.01"></label><label>Статус<select id="be_s"><option value="confirmed"${b.status === 'confirmed' ? ' selected' : ''}>Подтверждена</option><option value="cancelled"${b.status === 'cancelled' ? ' selected' : ''}>Отменена</option></select></label></div>
     <label style="display:grid;gap:4px;font-size:12.5px;font-weight:700;color:var(--mute);margin-top:8px">Заметка<input id="be_n" value="${esc(b.note || '')}" maxlength="1000"></label>
     <div class="acts" style="margin-top:8px"><button class="b sm p" data-bsave="${b.id}">Сохранить</button><button class="b sm" data-bedit="">Отмена</button></div></div>` :
    `<div class="obj"><div class="i"><b>${ddm(b.check_in)}–${ddm(b.check_out)} · ${nightsOf(b)} ноч.${b.total ? ' · ' + eur(b.total) : ''}</b><span>${SRC[b.source]?.[0] || b.source}${b.guest ? ' · ' + esc(b.guest) : ''} · ${b.guests || '?'} гост. · ${pay[b.paid] || b.paid}${b.paid_amount && b.paid !== 'full' && b.paid !== 'ext' ? ' ' + eur(b.paid_amount) : ''} · данные гостей ${b.guests_filled}${b.guests ? ' из ' + b.guests : ''}, в ЕСТИ ${b.guests_esti}${b.status === 'cancelled' ? ' · <span class="bad">отменена</span>' : ''}${b.note ? ' · ' + esc(b.note) : ''}</span></div><div class="acts"><button class="b sm" data-bedit="${b.id}">Изменить</button></div></div>`;
  d.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:start"><div><h2>${esc(spTitle(p))}</h2><div class="mute">${esc(p.code || '')} · ${esc(p.city || '')} · ${esc(p.owner || '')} · посуточно с ${dt(p.since)}</div></div><button class="b sm" data-sclose>✕</button></div>
  <div class="acts" style="margin-top:12px"><a class="b p" target="_blank" href="/owner/app/?as=${p.owner_id}">Открыть кабинет собственника (просмотр)</a>${p.share_token ? `<a class="b" target="_blank" href="/p/${esc(p.share_token)}/">Объявление</a>` : ''}<button class="b" data-co="${p.owner_id}">Карточка собственника</button></div>
  <div class="sec"><h3>Настройки</h3>
   <div class="grid2"><label>Цена за ночь, €<input type="number" id="ss_bp" value="${p.base_price ?? ''}" step="0.01"></label><label>Выходные, + €<input type="number" id="ss_wk" value="${p.weekend_add ?? 0}" step="0.01"></label>
    <label>Мин. ночей<input type="number" id="ss_mn" value="${p.min_nights ?? 1}" min="1" max="60"></label><label>Уборка, €<input type="number" id="ss_cf" value="${p.cleaning_fee ?? ''}" step="0.01"></label>
    <label>Посуточно<select id="ss_en"><option value="1"${p.enabled !== false ? ' selected' : ''}>Включено</option><option value="0"${p.enabled === false ? ' selected' : ''}>Выключено</option></select></label>
    <label>Рада отвечает гостям<select id="ss_rd"><option value="1"${p.rada_guests ? ' selected' : ''}>Да</option><option value="0"${!p.rada_guests ? ' selected' : ''}>Нет</option></select></label></div>
   <div class="mute" style="font-size:12px;margin-top:6px">${(p.seasons || []).map((s) => `${esc(s.name || 'сезон')} ${eur(s.price)} (${esc(s.from)}–${esc(s.to)})`).join(' · ') || 'Сезонов нет'}${p.long_from ? ` · от ${p.long_from} ноч. −${p.long_pct}%` : ''} · оплата: ${({ full: 'полная', prepay: 'предоплата ' + p.prepay_pct + '%', arrival: 'при заезде' })[p.pay_mode] || p.pay_mode} · отмена: ${esc(p.cancel_policy || '')}</div>
   <div class="acts" style="margin-top:8px"><button class="b sm p" data-ssave>Сохранить</button></div></div>
  <div class="sec"><h3>Синхронизация</h3><div class="mute" style="font-size:13px">Booking: ${p.has_booking ? (p.sync_booking ? 'вкл.' : 'ссылка есть, выкл.') : 'нет'} · Airbnb: ${p.has_airbnb ? (p.sync_airbnb ? 'вкл.' : 'ссылка есть, выкл.') : 'нет'} · обновлено ${p.synced_at ? dtm(p.synced_at) : '—'}</div>
   ${p.sync_error ? `<div class="blk">${esc(p.sync_error)}</div>` : ''}<div class="acts" style="margin-top:8px"><button class="b sm" data-ssync>Сбросить ошибку и обновить заново</button></div><div class="mute" style="font-size:12px;margin-top:4px">Календари подтянутся в ближайшие 5 минут.</div></div>
  <div class="sec"><h3>Брони за период (${B.length})</h3>${B.map(bRow).join('') || '<div class="mute">Броней нет.</div>'}</div>
  <div class="sec"><h3>Уборка, закон, налоги</h3><div class="mute" style="font-size:13px;line-height:1.7">Уборщиц: ${p.cleaners} · последняя уборка ${p.last_clean ? dt(p.last_clean) : '—'} · за период ${C.filter((c) => c.status === 'done').length} сделано из ${C.filter((c) => c.status !== 'cancelled').length}${p.clean_overdue ? ` · <span class="bad">${p.clean_overdue} просрочено</span>` : ''}<br>
   ЕСТИ: ${p.esti ? 'номер есть' : '<span class="bad">номера нет</span>'} · категоризация: ${({ none: 'нет', registered: 'регистрация', categorized: 'категория' })[p.cat_kind] || p.cat_kind} · налог ${p.tax_rate != null ? eur(p.tax_rate) + ' за ночь/гостя' : 'не указан'}${p.tax_unpaid_n ? ` · <span class="bad">не оплачен ${eur(p.tax_unpaid)}</span>` : ''} · НАП: ${p.nap_mode === 'patent' ? 'патент' : 'ЗДДФЛ'}</div></div>`;
}

// ---------- events ----------
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-sp],[data-sapply],[data-stab],[data-sopen],[data-sclose],[data-ssave],[data-ssync],[data-bedit],[data-bsave]'); if (!t) return;
  const ds = t.dataset; e.preventDefault(); e.stopPropagation();
  if (ds.sp) { syPreset(ds.sp); return syLoad() }
  if (ds.sapply !== undefined) { const f = $('#sfrom').value, to = $('#sto').value; if (!f || !to || to < f) { toast('Проверьте даты'); return } SY.from = f; SY.to = to; SY.preset = ''; return syLoad() }
  if (ds.stab) { SY.tab = ds.stab; return stayView() }
  if (ds.sopen) { SY.card = ds.sopen; SY.edit = null; return stayView() }
  if (ds.sclose !== undefined) { SY.card = null; $('#drawer').classList.remove('o'); $('#ovl').classList.remove('o'); return stayView() }
  if (ds.bedit !== undefined) { SY.edit = ds.bedit || null; return syCard() }
  const p = SY.D.props.find((x) => x.id === SY.card);
  const run = async (fn, args, ok) => { try { await (DEMO ? syDemoApi(fn, args) : API.rpc(fn, args)); toast(ok); SY.edit = null; await syLoad() } catch (er) { toast('Ошибка: ' + er.message) } };
  if (ds.ssave !== undefined) {
    const v = (id) => $(id).value, patch = {};
    const cmp = (k, x, cur) => { if (String(x) !== String(cur ?? '')) patch[k] = x };
    cmp('base_price', v('#ss_bp'), p.base_price); cmp('weekend_add', v('#ss_wk'), p.weekend_add ?? 0); cmp('min_nights', v('#ss_mn'), p.min_nights ?? 1); cmp('cleaning_fee', v('#ss_cf'), p.cleaning_fee);
    if ((v('#ss_en') === '1') !== (p.enabled !== false)) patch.enabled = v('#ss_en') === '1';
    if ((v('#ss_rd') === '1') !== !!p.rada_guests) patch.rada_guests = v('#ss_rd') === '1';
    if (!Object.keys(patch).length) { toast('Ничего не изменилось'); return }
    return run('admin_stay_set', { pid: p.id, patch }, 'Настройки сохранены');
  }
  if (ds.ssync !== undefined) return run('admin_stay_set', { pid: p.id, patch: { clear_sync: true } }, 'Синхронизация запущена заново');
  if (ds.bsave) {
    const b = SY.D.bookings.find((x) => x.id === ds.bsave), patch = {}, v = (id) => $(id).value;
    const cmp = (k, x, cur) => { if (String(x) !== String(cur ?? '')) patch[k] = x };
    cmp('check_in', v('#be_in'), b.check_in); cmp('check_out', v('#be_out'), b.check_out); cmp('guests', v('#be_g'), b.guests); cmp('total', v('#be_t'), b.total); cmp('paid_amount', v('#be_p'), b.paid_amount ?? 0); cmp('status', v('#be_s'), b.status); cmp('note', v('#be_n'), b.note || '');
    if (patch.check_out && (patch.check_out <= (patch.check_in || b.check_in))) { toast('Выезд должен быть позже заезда'); return }
    if (!Object.keys(patch).length) { SY.edit = null; return syCard() }
    return run('admin_stay_booking', { bid: b.id, patch }, 'Бронь сохранена');
  }
}, true);

// ---------- demo (?demo) ----------
let SYD = null;
function syDemo() {
  if (!SYD) {
    const t = today(), id = (n) => '00000000-0000-4000-9000-' + String(n).padStart(12, '0');
    const props = [
      { id: id(1), code: 'VAR-10461', type: 'Студио', district: 'Чайка', city: 'Варна', owner: 'Мария Иванова', owner_id: '00000000-0000-4000-8000-000000000001', enabled: true, base_price: 55, weekend_add: 10, seasons: [{ name: 'лято', from: '06-15', to: '09-15', price: 70 }], min_nights: 2, cleaning_fee: 20, rada_guests: true, sync_booking: true, sync_airbnb: true, has_booking: true, has_airbnb: true, synced_at: new Date(Date.now() - 2 * 864e5).toISOString(), sync_error: 'Airbnb: 503 Service Unavailable', pay_mode: 'prepay', prepay_pct: 30, cancel_policy: 'moderate', esti: true, cat_kind: 'registered', tax_rate: 0.8, nap_mode: 'zddfl', since: addD(t, -40), cleaners: 1, clean_overdue: 0, last_clean: addD(t, -1), tax_unpaid: 14.4, tax_unpaid_n: 1 },
      { id: id(2), code: 'VAR-10457', type: 'Апартамент', rooms: 2, district: 'Бриз', city: 'Варна', owner: 'Мария Иванова', owner_id: '00000000-0000-4000-8000-000000000001', enabled: true, base_price: 80, weekend_add: 0, seasons: [], min_nights: 2, cleaning_fee: 25, rada_guests: true, sync_booking: true, has_booking: true, synced_at: new Date(Date.now() - 2 * 36e5).toISOString(), pay_mode: 'full', prepay_pct: 30, cancel_policy: 'flex', esti: false, cat_kind: 'none', tax_rate: null, nap_mode: 'zddfl', since: addD(t, -35), cleaners: 1, clean_overdue: 1, last_clean: addD(t, -6), tax_unpaid: 0, tax_unpaid_n: 0 },
      { id: id(3), code: 'SB-20112', type: 'Къща', district: 'Кошарица', city: 'Слънчев бряг', owner: 'Ivan K.', owner_id: '00000000-0000-4000-8000-000000000004', enabled: true, base_price: 140, weekend_add: 20, seasons: [{ name: 'лято', from: '06-01', to: '09-30', price: 190 }], min_nights: 3, cleaning_fee: 40, rada_guests: false, sync_airbnb: true, has_airbnb: true, synced_at: new Date(Date.now() - 36e5).toISOString(), pay_mode: 'prepay', prepay_pct: 50, cancel_policy: 'strict', esti: true, cat_kind: 'categorized', tax_rate: 1.2, nap_mode: 'patent', since: addD(t, -60), cleaners: 2, clean_overdue: 0, last_clean: addD(t, -3), tax_unpaid: 0, tax_unpaid_n: 0 },
      { id: id(4), code: 'NES-20140', type: 'Апартамент', rooms: 3, district: 'Стар град', city: 'Несебър', owner: 'Елена Смирнова', owner_id: '00000000-0000-4000-8000-000000000003', enabled: true, base_price: 90, weekend_add: 0, seasons: [], min_nights: 1, rada_guests: true, pay_mode: 'arrival', prepay_pct: 0, cancel_policy: 'moderate', esti: false, cat_kind: 'none', since: addD(t, -10), cleaners: 0, clean_overdue: 0, tax_unpaid: 0, tax_unpaid_n: 0 }];
    const bookings = []; let k = 0, seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const srcs = ['booking', 'booking', 'airbnb', 'ogledko', 'manual'];
    for (const p of props) {
      let d = addD(t, -75 + Math.floor(rnd() * 4)); const busy = p.id === id(3) ? 0.8 : p.id === id(4) ? 0.25 : 0.6;
      while (d < addD(t, 70)) {
        const n = 2 + Math.floor(rnd() * 5);
        if (rnd() < busy) { const src = srcs[Math.floor(rnd() * srcs.length)], g = 1 + Math.floor(rnd() * 4), cx = rnd() < 0.07;
          bookings.push({ id: id(100 + ++k), property_id: p.id, source: src, status: cx ? 'cancelled' : 'confirmed', check_in: d, check_out: addD(d, n), guest: ['Anna', 'Георги', 'Ольга', 'Tom', 'Мила'][k % 5], guests: g, total: Math.round(p.base_price * n * (0.9 + rnd() * 0.4)), paid: src === 'booking' || src === 'airbnb' ? 'ext' : d < t ? 'full' : 'part', paid_amount: src === 'booking' || src === 'airbnb' ? 0 : Math.round(p.base_price * n * 0.3), created_at: addD(d, -3 - Math.floor(rnd() * 30)) + 'T10:00:00Z', cancelled_at: cx ? addD(d, -2) + 'T09:00:00Z' : null, guests_filled: d < t ? g : Math.floor(rnd() * (g + 1)), guests_esti: d < t ? g - (rnd() < 0.15 ? 1 : 0) : 0 }) }
        d = addD(d, n + Math.floor(rnd() * 3));
      }
    }
    bookings.push({ id: id(999), property_id: id(2), source: 'manual', status: 'confirmed', check_in: addD(t, 3), check_out: addD(t, 6), guest: 'Петър', guests: 3, total: 240, paid: 'no', paid_amount: 0, created_at: addD(t, -1) + 'T12:00:00Z', guests_filled: 0, guests_esti: 0, note: 'по телефону' });
    const cleanings = bookings.filter((b) => b.status === 'confirmed').map((b, i) => ({ id: 'c' + i, property_id: b.property_id, booking_id: b.id, day: b.check_out, status: b.check_out < t ? 'done' : 'planned', fee: 20 }));
    SYD = { props, bookings, cleanings };
  }
  return JSON.parse(JSON.stringify({ props: SYD.props, bookings: SYD.bookings.filter((b) => (b.check_out > SY.from && b.check_in <= SY.to) || String(b.created_at).slice(0, 10) >= SY.from), cleanings: SYD.cleanings.filter((c) => c.day >= SY.from && c.day <= SY.to) }));
}
function syDemoApi(fn, a) {
  if (fn === 'admin_stay_set') { const p = SYD.props.find((x) => x.id === a.pid); for (const [k, v] of Object.entries(a.patch)) { if (k === 'clear_sync') { p.sync_error = null; p.synced_at = null } else p[k] = ['enabled', 'rada_guests'].includes(k) ? v : v === '' ? null : Number(v) } }
  if (fn === 'admin_stay_booking') { const b = SYD.bookings.find((x) => x.id === a.bid); for (const [k, v] of Object.entries(a.patch)) b[k] = ['total', 'paid_amount', 'guests'].includes(k) ? (v === '' ? null : Number(v)) : v; if (a.patch.status === 'cancelled') b.cancelled_at = new Date().toISOString() }
}
