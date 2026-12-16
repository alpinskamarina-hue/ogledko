// Единая панель суперадмина /adm/ (057_superadmin.sql). Russian UI: only the admin uses it.
// Sections: Обзор, Pro (ведёт в старую админку), Owner (собственники, карточка), Build/Портал (обзор), объявления, alo.bg, журнал.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DEMO = new URLSearchParams(location.search).has('demo');
const PURL = (p) => p ? `${SB_URL}/storage/v1/object/public/property-photos/${p}` : '';
const eur = (n) => n == null ? '' : '€' + Number(n).toLocaleString('ru-RU').replace(/ /g, ' ');
const dt = (s) => s ? new Date(s).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
const dtm = (s) => s ? new Date(s).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const ago = (s) => { if (!s) return '—'; const d = Math.floor((Date.now() - Date.parse(s)) / 864e5); return d <= 0 ? 'сегодня' : d === 1 ? 'вчера' : d < 30 ? d + ' дн.' : dt(s) };
const plus = (o) => o.plan === 'oplus' && o.paid_until && Date.parse(o.paid_until) > Date.now();
const forever = (o) => o.paid_until && new Date(o.paid_until).getFullYear() > 2090;
const ptitle = (p) => (p.type === 'Апартамент' && p.rooms ? p.rooms + '-стаен' : p.type || 'Имот') + (p.district ? ', ' + p.district : '') + (p.price ? ' · ' + eur(p.price) + (p.deal === 'Наем' ? '/мес' : '') : '');
function toast(t) { let d = $('#toast'); if (!d) { d = document.createElement('div'); d.id = 'toast'; document.body.append(d) } d.textContent = t; d.style.display = 'block'; clearTimeout(d._t); d._t = setTimeout(() => d.style.display = 'none', 3000) }

// ---------- data ----------
const API = {
  async rpc(fn, args) { const { data, error } = await sb.rpc(fn, args || {}); if (error) throw new Error(error.message); return data },
};
let ME = null, ST = {}, OW = [], PR = [], LOG = [], VIEW = 'home', CARD = null, ASK = null, F = { plan: '', city: '', q: '' }, PF = '';

async function loadAll() {
  [ST, OW, PR] = await Promise.all([API.rpc('admin_stats'), API.rpc('admin_owners'), API.rpc('admin_props')]);
}

// ---------- shell ----------
const SVC = '<i class="svc" style="background:var(--brand-fill)"></i>';
function side() {
  const b = (v, t, n, z) => `<button class="${VIEW === v ? 'a' : ''}" data-v="${v}">${z || ''}<span>${t}</span>${n != null ? `<em${v === 'props' && ST.hidden ? ' class="z"' : ''}>${n}</em>` : ''}</button>`;
  $('#side').innerHTML = b('home', 'Обзор') +
    '<h4>Сервисы</h4>' +
    b('pro', 'Pro · Брокеры', ST.brokers, SVC) +
    b('owners', 'Owner · Собственники', ST.owners, SVC) +
    b('stay', 'Посуточно', null, '<i class="svc" style="background:transparent"></i>') +
    b('build', 'Build · Застройщики', ST.developers, SVC) +
    b('portal', 'Портал', null, SVC) +
    '<h4>Модерация</h4>' +
    b('props', 'Объявления', PR.length) +
    b('alo', 'Согласия alo.bg', ST.alo_consent) +
    '<h4>Инструменты</h4>' +
    `<a href="/shtab/${DEMO ? '?demo' : ''}"><span>Штаб: команда ИИ</span></a>` +
    `<a href="/adm/groups/"><span>Группы и каналы</span><em>${ST.groups ?? ''}</em></a>` +
    b('log', 'Журнал действий');
  const names = { home: 'Обзор', pro: 'Pro · Брокеры', owners: 'Owner · Собственники', stay: 'Owner · Посуточно', build: 'Build · Застройщики', portal: 'Портал', props: 'Объявления', alo: 'Согласия alo.bg', log: 'Журнал действий' };
  $('#crumb').innerHTML = `ogledko.app/adm/ › <strong>${names[VIEW] || ''}</strong>`;
}
function draw() { side(); ({ home, pro: proView, owners, stay: stayView, build, portal, props: propsView, alo: propsView, log: logView })[VIEW](); if (CARD) card(); }
function go(v) { VIEW = v; location.hash = v; PF = v === 'alo' ? 'alo' : ''; draw() }

// ---------- views ----------
const kp = (xs) => `<div class="kp">${xs.map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>`;
function home() {
  $('#main').innerHTML = `<h1>Обзор</h1><div class="mute">Все сервисы Огледко в одном месте. Здесь видно всех пользователей, и каждое ваше действие попадает в журнал.</div>
  ${kp([[ST.brokers + ST.owners + ST.developers, 'аккаунтов'], [ST.new_7d, 'новых за 7 дней'], [ST.props, 'объектов всего'], [ST.blocked, 'заблокировано'], [ST.trash, 'в корзине'], ['$' + Number(ST.ai_month || 0).toFixed(2), 'ИИ за месяц']])}
  <div class="cards">
   <div class="card"><h3>${SVC}Pro · Брокеры</h3><div class="n"><div><b>${ST.brokers}</b><span>брокеров</span></div></div><button class="b sm" data-v="pro">Открыть</button><div class="mute" style="font-size:12px;margin-top:8px">Доступ, этапы, активность по дням, клиенты, сделки, секретарь.</div></div>
   <div class="card"><h3>${SVC}Owner · Собственники</h3><div class="n"><div><b>${ST.owners}</b><span>собственников</span></div><div><b>${ST.owner_live}</b><span>опубликовано</span></div><div><b>${ST.oplus}</b><span>на Плюс</span></div><div><b>${ST.owner_early_left}</b><span>ранних Плюс осталось</span></div></div><button class="b sm p" data-v="owners">Открыть</button></div>
   <div class="card"><h3>${SVC}Build · Застройщики</h3><div class="n"><div><b>${ST.developers}</b><span>застройщиков</span></div><div><b>${ST.dev_projects}</b><span>проектов</span></div></div><div class="mute" style="font-size:12px">Управление переносим следующим шагом.</div></div>
   <div class="card"><h3>Модерация</h3><div class="n"><div><b>${ST.hidden}</b><span>снято админом</span></div><div><b>${ST.alo_consent}</b><span>согласий alo.bg</span></div></div><button class="b sm" data-v="props">Объявления</button> <button class="b sm" data-v="alo">alo.bg</button></div>
   <div class="card"><h3>Инструменты</h3><div class="n"><div><b>${ST.groups}</b><span>групп и каналов</span></div><div><b>$${Number(ST.ai_month_owner || 0).toFixed(2)}</b><span>ИИ собственников / мес</span></div></div><a class="b sm" href="/adm/groups/">Группы</a> <button class="b sm" data-v="log">Журнал</button></div>
  </div>`;
}
function ostate(o) {
  if (o.blocked_at) return '<span class="pill no">Заблокирован</span>';
  if (o.delete_at) return `<span class="pill no">Удаление ${dt(o.delete_at)}</span>`;
  return '<span class="pill ok">Активен</span>';
}
const oplan = (o) => plus(o) ? `<span class="pill s">Плюс${o.owner_early || forever(o) ? ' · ранний' : ' до ' + dt(o.paid_until)}</span>` : '<span class="pill">Бесплатно</span>';
function owners() {
  const q = F.q.toLowerCase();
  const L = OW.filter((o) => (!F.plan || (F.plan === 'plus' ? plus(o) : F.plan === 'free' ? !plus(o) : F.plan === 'blocked' ? o.blocked_at : o.delete_at))
    && (!F.city || o.city === F.city) && (!q || [o.full_name, o.email, o.phone, o.city].some((x) => String(x || '').toLowerCase().includes(q))));
  const cities = [...new Set(OW.map((o) => o.city).filter(Boolean))].sort();
  const seg = (k, v, t) => `<button class="${F[k] === v ? 'a' : ''}" data-f="${k}" data-fv="${v}">${t}</button>`;
  $('#main').innerHTML = `<h1>Собственники</h1><div class="mute">Все частные собственники из кабинета /owner/. Нажмите на строку, и откроется карточка с объектами и действиями.</div>
  ${kp([[ST.owners, 'собственников'], [ST.owner_props, 'объектов'], [ST.owner_live, 'опубликовано'], [ST.oplus, 'на Плюс'], [ST.owner_early_left, 'ранних Плюс осталось'], [OW.filter((o) => o.blocked_at).length, 'заблокировано']])}
  <div class="bar"><div class="seg">${seg('plan', '', 'Все')}${seg('plan', 'free', 'Бесплатно')}${seg('plan', 'plus', 'Плюс')}${seg('plan', 'blocked', 'Заблокированы')}${seg('plan', 'trash', 'В корзине')}</div>
   <div class="seg">${seg('city', '', 'Все города')}${cities.slice(0, 6).map((c) => seg('city', c, esc(c))).join('')}</div></div>
  <table><thead><tr><th>Собственник</th><th>Город</th><th>Тариф</th><th>Объекты</th><th>Рада за месяц</th><th>Вход</th><th>Статус</th></tr></thead><tbody>
  ${L.map((o) => `<tr data-o="${o.id}"${CARD === o.id ? ' style="background:var(--brand-soft)"' : ''}><td class="nm"><b>${esc(o.full_name || 'Без имени')}</b><a>${esc(o.email || '')}${o.phone ? ' · ' + esc(o.phone) : ''}</a></td><td>${esc(o.city || '—')}</td><td>${oplan(o)}</td>
   <td>${o.props} / ${o.live} опубл.${o.drafts ? ` <span class="pill r">${o.drafts} черн.</span>` : ''}${o.hidden ? ` <span class="pill no">${o.hidden} снято</span>` : ''}</td>
   <td>${o.rada_month ? o.rada_month + ' отв.' : '—'}${o.rada_on ? '' : ' <span class="pill">выкл</span>'}</td><td>${ago(o.last_sign_in_at)}</td><td>${ostate(o)}</td></tr>`).join('') || '<tr><td colspan="7" class="mute">Никого не нашли.</td></tr>'}
  </tbody></table>`;
}
let PA = '', PQ = '', PASK = null;
const isOwn = (p) => p.by_owner;
const pstat = (p) => p.mod_hidden_at ? 'hidden' : isOwn(p) ? (p.published_at && p.status !== 'Архив' ? 'live' : 'draft') : (p.status === 'Активен' || p.status === 'Капаро' ? 'live' : 'draft');
function propsView() {
  const alo = VIEW === 'alo';
  const seg = (k, v, t, n) => `<button class="${(k === 'a' ? PA : PF) === v ? 'a' : ''}" data-${k === 'a' ? 'pa' : 'pf'}="${v}">${t}${n != null ? ` <span class="mute">${n}</span>` : ''}</button>`;
  const q = PQ.toLowerCase();
  const no = window.OGNO ? OGNO.parse(PQ) : null; // номер на обява: VAR-10457, «10457», «вар-10457», стар код
  const base = no ? PR.filter((p) => +p.listing_no === no) : PR.filter((p) => alo ? isOwn(p) && p.alo_consent_at : (!PA || (PA === 'own' ? isOwn(p) : !isOwn(p))) && (!q || [p.code, ...(p.old_codes || []), p.owner, p.agency, p.city, p.district, p.type].some((x) => String(x || '').toLowerCase().includes(q))));
  const L = alo || no ? base : base.filter((p) => !PF || pstat(p) === PF);
  const nb = PR.filter((p) => !isOwn(p)).length, nown = PR.length - nb;
  $('#main').innerHTML = `<h1>${alo ? 'Согласия alo.bg' : 'Объявления'}</h1>
  <div class="mute">${alo ? 'Собственники, которые разрешили разместить объявление на alo.bg от учётной записи Огледко, и отметка «объявления нет на alo.bg».' : 'Все объекты брокеров (Pro) и собственников (Owner). «Снять» убирает объявление с портала, а у собственника ещё и из ленты брокеров; автор видит причину и сам вернуть не может. «Вернуть» публикует снова.'}</div>
  ${alo ? '' : `<div class="bar"><div class="seg">${seg('a', '', 'Все', PR.length)}${seg('a', 'pro', 'Брокеры', nb)}${seg('a', 'own', 'Собственники', nown)}</div>
   <div class="seg">${seg('f', '', 'Любой статус')}${seg('f', 'live', 'Активные')}${seg('f', 'draft', 'Черновики и архив')}${seg('f', 'hidden', 'Сняты')}</div>
   <input id="pq" placeholder="Номер (VAR-10457), автор, агентство, город, район" value="${esc(PQ)}" style="flex:1;min-width:180px"></div>`}
  <table><thead><tr><th></th><th>Объект</th><th>Автор</th><th>${alo ? 'Согласие' : 'Статус'}</th><th>Просмотры</th><th></th></tr></thead><tbody>
  ${L.map((p) => `<tr><td style="width:64px">${p.photo ? `<img src="${PURL(p.photo)}" style="width:54px;height:40px;object-fit:cover;border-radius:8px">` : ''}</td>
   <td class="nm"><b>${esc(ptitle(p))}</b><a>${p.code ? `<span class="pill" style="letter-spacing:.04em">${esc(p.code)}</span> ` : ''}${esc(p.deal || '')} · ${esc(p.city || '')}${(p.old_codes || []).length ? ' · раньше ' + esc(p.old_codes.join(', ')) : ''}</a></td>
   <td class="nm">${isOwn(p) ? `<a href="#" data-co="${p.owner_id}" style="color:inherit;font-weight:700">${esc(p.owner || '—')}</a><a>Собственник</a>` : `<b>${esc(p.owner || '—')}</b><a>Брокер${p.agency ? ' · ' + esc(p.agency) : ''}</a>`}</td>
   <td>${alo ? `${dt(p.alo_consent_at)} ${p.alo_nodup ? '<span class="pill ok">нет на alo.bg</span>' : '<span class="pill r">может быть дубль</span>'}` : pstate(p)}
    ${PASK === p.id ? `<div style="display:flex;gap:6px;margin-top:6px"><input id="pask" placeholder="Причина, её увидит автор" maxlength="500" style="flex:1;min-width:160px"><button class="b sm p" data-phide="${p.id}">Снять</button><button class="b sm" data-pask="">Отмена</button></div>` : ''}</td><td>${p.views}</td>
   <td style="white-space:nowrap">${p.share_token ? `<a class="b sm" target="_blank" href="/p/${esc(p.share_token)}/">Открыть</a>` : ''}
    ${alo ? '' : p.mod_hidden_at ? `<button class="b sm" data-prest="${p.id}">Вернуть</button>` : `<button class="b sm dg" data-pask="${p.id}">Снять</button>`}
    ${isOwn(p) ? `<button class="b sm" data-co="${p.owner_id}">Карточка</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="mute">Пусто.</td></tr>'}
  </tbody></table>`;
  const pq = $('#pq'); if (pq) pq.oninput = (e) => { PQ = e.target.value; const pos = e.target.selectionStart; propsView(); const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos) };
  const pa = $('#pask'); if (pa) pa.focus();
}
const pstate = (p) => !isOwn(p) && !p.mod_hidden_at ? (pstat(p) === 'live' ? `<span class="pill ok">${esc(p.status)}${p.on_portal ? ' · на портале' : ''}</span>` : `<span class="pill">${esc(p.status || '—')}</span>`) :
p.mod_hidden_at ? `<span class="pill no">Снято${p.mod_by_block ? ' (блок)' : ''}</span> <span class="mute" style="font-size:12px">${esc(p.mod_reason || '')}</span>` : p.published_at ? (p.status === 'Архив' ? '<span class="pill">Архив</span>' : `<span class="pill ok">Опубл. ${dt(p.published_at)}</span>`) : '<span class="pill r">Черновик</span>';
function build() {
  $('#main').innerHTML = `<h1>Build · Застройщики</h1>${kp([[ST.developers, 'застройщиков'], [ST.dev_projects, 'проектов']])}<div class="tip">Список застройщиков, их проекты и команда появятся здесь следующим шагом, по тому же образцу, что и собственники.</div>`;
}
function portal() {
  $('#main').innerHTML = `<h1>Портал</h1><div class="tip">Портал показывает объекты брокеров и собственников. Объявление собственника убирается с портала кнопкой «Снять» в разделе «Объявления собственников». Заявки покупателей и подписки появятся здесь следующим шагом.</div><div style="margin-top:12px"><button class="b" data-v="props">Объявления собственников</button></div>`;
}
const ACT = { plan: 'Тариф', gift: 'Подарок Плюс', hide: 'Объект снят', restore: 'Объект возвращён', block: 'Блокировка', unblock: 'Разблокировка', rada_on: 'Рада включена', rada_off: 'Рада выключена', trash: 'В корзину', untrash: 'Из корзины', reset_pw: 'Письмо для сброса пароля', mail: 'Письмо', view_as: 'Просмотр кабинета', stay_set: 'Посуточно: настройки', stay_booking: 'Посуточно: бронь', agency_create: 'Создано агентство', agency_invite: 'Приглашение в агентство', agency_role: 'Роль в агентстве', agency_eik: 'ЕИК агентства' };
const PLN = { free: 'Бесплатный', start: 'Старт', sec: 'Секретарь', ag: 'Агентство', ofree: 'Бесплатно', oplus: 'Плюс', bpilot: 'Пилот' };
function logLine(l) {
  const d = l.details || {}; let x = '';
  if (l.action === 'plan') x = `${PLN[d.from] || d.from || ''} → ${PLN[d.to] || d.to}${d.until ? ' до ' + dt(d.until) : ''}`;
  else if (l.action === 'gift') x = `+${d.days} дн., до ${dt(d.until)}`;
  else if (l.action && l.action.startsWith('agency_')) x = '«' + esc(d.agency || '') + '»' + (d.role ? ' · ' + ({ owner: 'руководитель', manager: 'менеджер', agent: 'агент' }[d.role] || d.role) : '') + (d.eik ? ' · ЕИК ' + esc(d.eik) : '') + ((d.ok || d.eik_ok) ? ' · проверен' : '');
  else if (d.reason) x = '«' + esc(d.reason) + '»';
  return `<b>${ACT[l.action] || esc(l.action)}</b> ${x}`;
}
async function logView() {
  $('#main').innerHTML = '<h1>Журнал действий</h1><p class="mute">Загрузка…</p>';
  try { LOG = await API.rpc('admin_log_list', { lim: 300 }) } catch (e) { $('#main').innerHTML = '<h1>Журнал действий</h1><p class="bad">' + esc(e.message) + '</p>'; return }
  if (VIEW !== 'log') return;
  $('#main').innerHTML = `<h1>Журнал действий</h1><div class="mute">Последние 300 действий администратора во всех сервисах.</div>
  <table style="margin-top:14px"><thead><tr><th>Когда</th><th>Сервис</th><th>Кто</th><th>Действие</th><th>Админ</th></tr></thead><tbody>
  ${LOG.map((l) => `<tr><td>${dtm(l.at)}</td><td>${esc(l.service)}</td><td>${l.target ? `<a href="#" data-co="${l.target}" style="color:inherit">${esc(l.target_name || '—')}</a>` : '—'}</td><td>${logLine(l)}</td><td class="mute">${esc(l.admin || '')}</td></tr>`).join('') || '<tr><td colspan="5" class="mute">Пока пусто.</td></tr>'}</tbody></table>`;
}

// ---------- owner card ----------
let CD = null;
async function openCard(id) { CARD = id; CD = null; ASK = null; card(); try { CD = await API.rpc('admin_owner', { uid: id }) } catch (e) { CD = { err: e.message } } if (CARD === id) card() }
function closeCard() { CARD = null; CD = null; if (typeof SY !== 'undefined') SY.card = null; $('#drawer').classList.remove('o'); $('#ovl').classList.remove('o'); if (VIEW === 'owners') owners() }
function card() {
  const d = $('#drawer'); d.classList.add('o'); $('#ovl').classList.add('o');
  if (!CD) { d.innerHTML = '<p class="mute">Загрузка…</p>'; return }
  if (CD.err) { d.innerHTML = `<p class="bad">${esc(CD.err)}</p><button class="b" data-close>Закрыть</button>`; return }
  const o = CD.profile || {}, P = CD.props || [];
  const until = o.paid_until ? String(o.paid_until).slice(0, 10) : '';
  const ask = (k, label, btn) => ASK === k ? `<div style="display:flex;gap:6px;margin-top:8px"><input id="askv" placeholder="${label}" style="flex:1" maxlength="500"><button class="b sm p" data-ok="${k}">${btn}</button><button class="b sm" data-ask="">Отмена</button></div>` : '';
  d.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:start"><div><h2>${esc(o.full_name || 'Без имени')}</h2><div class="mute">Собственник · ${esc(o.city || '—')} · с ${dt(o.created_at)} · язык ${esc((o.lang || 'bg').toUpperCase())}<br>${esc(o.email || '')}${o.phone ? ' · ' + esc(o.phone) : ''} · вход ${ago(o.last_sign_in_at)}</div></div><button class="b sm" data-close>✕</button></div>
  ${o.blocked_at ? `<div class="blk"><b>Заблокирован ${dt(o.blocked_at)}.</b> ${esc(o.blocked_reason || '')}</div>` : ''}${o.delete_at ? `<div class="blk"><b>В корзине.</b> Удалится навсегда ${dt(o.delete_at)}.</div>` : ''}
  <div class="acts" style="margin-top:12px"><a class="b p" target="_blank" href="/owner/app/?as=${o.id}" data-viewas>Открыть кабинет (только просмотр)</a>${o.email ? `<a class="b" href="mailto:${esc(o.email)}">Написать письмо</a>` : ''}</div>
  <div class="sec"><h3>Тариф</h3>
   <div class="grid2"><label>Тариф<select id="cpl"><option value="ofree"${o.plan !== 'oplus' ? ' selected' : ''}>Бесплатно</option><option value="oplus"${o.plan === 'oplus' ? ' selected' : ''}>Плюс</option></select></label><label>Действует до<input type="date" id="cpu" value="${until}"></label></div>
   <div class="mute" style="font-size:12px;margin-top:4px">${plus(o) ? (forever(o) ? 'Плюс без срока (ранний доступ).' : 'Плюс до ' + dt(o.paid_until) + '.') : 'Сейчас бесплатный тариф.'}${o.owner_early ? ' Взял ранний Плюс.' : ''}</div>
   <div class="acts" style="margin-top:8px"><button class="b sm p" data-plan>Сохранить</button><button class="b sm" data-gift="30">+30 дней Плюс в подарок</button><button class="b sm" data-forever>Плюс без срока</button></div></div>
  <div class="sec"><h3>Объекты (${P.length})</h3>
   ${P.map((p) => `<div class="obj"><div class="ph"${p.photo ? ` style="background:url('${PURL(p.photo)}') center/cover"` : ''}></div><div class="i"><b>${esc(ptitle(p))}</b><span>${esc(p.deal || '')} · ${pstate(p)} · ${p.views} просм. · предложений брокеров ${p.offers} · alo.bg: ${p.alo_consent_at ? 'согласие ✓' : 'нет согласия'}</span>${ask('hide:' + p.id, 'Причина, её увидит собственник', 'Снять')}</div>
    <div class="acts">${p.share_token ? `<a class="b sm" target="_blank" href="/p/${esc(p.share_token)}/">Открыть</a>` : ''}${p.mod_hidden_at ? `<button class="b sm" data-restore="${p.id}">Вернуть</button>` : `<button class="b sm dg" data-ask="hide:${p.id}">Снять</button>`}</div></div>`).join('') || '<div class="mute">Объектов нет.</div>'}
   <div class="tip">«Снять» убирает объявление с портала и из ленты брокеров, собственник видит причину в кабинете и сам вернуть его не может.</div></div>
  <div class="sec"><h3>Доступ</h3>
   <div class="acts">${o.blocked_at ? '<button class="b sm" data-unblock>Разблокировать</button>' : '<button class="b sm dg" data-ask="block">Заблокировать аккаунт…</button>'}
    <button class="b sm" data-rada="${CD.rada_on ? 0 : 1}">${CD.rada_on ? 'Выключить Раду' : 'Включить Раду'}</button>
    ${o.email ? '<button class="b sm" data-reset>Сбросить пароль (письмо)</button>' : ''}
    ${o.delete_at ? '<button class="b sm" data-trash="0">Вернуть из корзины</button>' : '<button class="b sm dg" data-ask="trash">Удалить через 14 дней…</button>'}</div>
   ${ask('block', 'Причина блокировки, её увидит собственник', 'Заблокировать')}
   ${ASK === 'trash' ? '<div style="display:flex;gap:6px;margin-top:8px;align-items:center"><span class="mute" style="flex:1">Аккаунт и все объекты удалятся навсегда через 14 дней. До этого можно вернуть.</span><button class="b sm dg" data-trash="1">Да, в корзину</button><button class="b sm" data-ask="">Отмена</button></div>' : ''}
   <div class="mute" style="font-size:12px;margin-top:6px">Блокировка: войти можно, но кабинет показывает «Акаунтът е спрян», объявления сняты, Рада выключена. После разблокировки объявления возвращаются.</div></div>
  <div class="sec log"><h3>Журнал по этому аккаунту</h3>${(CD.log || []).map((l) => `<div>${dtm(l.at)} · ${logLine(l)} <em>· ${esc(l.admin || '')}</em></div>`).join('') || '<div class="mute">Пока ничего.</div>'}</div>`;
  const v = $('#askv'); if (v) v.focus();
}
async function act(fn, args, ok) {
  try { await API.rpc(fn, args); toast(ok); ASK = null; await loadAll(); await openCard(CARD); draw() } catch (e) { toast('Ошибка: ' + e.message) }
}

// ---------- events ----------
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,a,tr[data-o]'); if (!t) { if (e.target.id === 'ovl') closeCard(); return }
  const ds = t.dataset;
  if (ds.v) { go(ds.v); return }
  if (ds.f !== undefined) { F[ds.f] = ds.fv; owners(); return }
  if (ds.pf !== undefined) { PF = ds.pf; propsView(); return }
  if (ds.pa !== undefined && !ds.v) { PA = ds.pa; propsView(); return }
  if (ds.pask !== undefined) { PASK = ds.pask || null; propsView(); return }
  if (ds.prest) { try { await API.rpc('admin_restore_property', { pid: ds.prest }); toast('Объявление возвращено'); await loadAll(); draw() } catch (er) { toast('Ошибка: ' + er.message) } return }
  if (ds.phide) { const r = ($('#pask') || {}).value?.trim(); if (!r) { toast('Напишите причину'); return } try { await API.rpc('admin_hide_property', { pid: ds.phide, reason: r }); PASK = null; toast('Объявление снято'); await loadAll(); draw() } catch (er) { toast('Ошибка: ' + er.message) } return }
  if (ds.o) { openCard(ds.o); owners(); return }
  if (ds.co) { e.preventDefault(); openCard(ds.co); return }
  if (ds.close !== undefined) { closeCard(); return }
  if (ds.ask !== undefined) { ASK = ds.ask || null; card(); return }
  if (ds.viewas !== undefined) { API.rpc('admin_note', { uid: CARD, act: 'view_as', details: {} }).catch(() => {}); return }
  const uid = CARD;
  if (ds.ok) {
    const r = ($('#askv') || {}).value?.trim(); if (!r) { toast('Напишите причину'); return }
    if (ds.ok === 'block') return act('admin_block', { uid, reason: r }, 'Аккаунт заблокирован');
    if (ds.ok.startsWith('hide:')) return act('admin_hide_property', { pid: ds.ok.slice(5), reason: r }, 'Объявление снято');
  }
  if (ds.plan !== undefined) { const pl = $('#cpl').value, d = $('#cpu').value; if (pl === 'oplus' && !d) { toast('Укажите дату или нажмите «Плюс без срока»'); return } return act('admin_set_plan', { uid, new_plan: pl, until: pl === 'oplus' ? new Date(d + 'T23:59:59').toISOString() : null }, 'Тариф сохранён') }
  if (ds.forever !== undefined) return act('admin_set_plan', { uid, new_plan: 'oplus', until: '2099-12-31T23:59:59Z' }, 'Плюс без срока');
  if (ds.gift) return act('admin_gift_days', { uid, days: +ds.gift }, 'Подарено ' + ds.gift + ' дней Плюс');
  if (ds.restore) return act('admin_restore_property', { pid: ds.restore }, 'Объявление возвращено');
  if (ds.unblock !== undefined) return act('admin_unblock', { uid }, 'Аккаунт разблокирован');
  if (ds.rada) return act('admin_set_rada', { uid, on_: ds.rada === '1' }, ds.rada === '1' ? 'Рада включена' : 'Рада выключена');
  if (ds.trash) return act('admin_trash', { uid, on_: ds.trash === '1' }, ds.trash === '1' ? 'Аккаунт в корзине' : 'Аккаунт возвращён');
  if (ds.reset !== undefined) {
    const em = CD?.profile?.email; if (!em) return;
    if (!DEMO) { const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + '/owner/login/?reset=1', captchaToken: (window.OGTS ? await OGTS.token() : '') || undefined }); if (error) { toast('Ошибка: ' + error.message); return } }
    return act('admin_note', { uid, act: 'reset_pw', details: { email: em } }, 'Письмо для сброса пароля отправлено');
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (CARD || (typeof SY !== 'undefined' && SY.card))) closeCard() });
$('#gq').oninput = (e) => { F.q = e.target.value; if (VIEW !== 'owners') { VIEW = 'owners'; location.hash = 'owners'; side() } owners() };

// ---------- demo (?demo: example data, nothing is saved) ----------
function demoApi() {
  const d = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
  const ow = [
    { id: id(1), email: 'maria.ivanova@example.com', full_name: 'Мария Иванова', phone: '+359 88 412 0071', city: 'Варна', lang: 'ru', plan: 'oplus', paid_until: '2099-12-31T23:59:59Z', owner_early: true, created_at: d(8), last_sign_in_at: d(0) },
    { id: id(2), email: 'g.petrov@example.com', full_name: 'Георги Петров', phone: '+359 87 555 1203', city: 'Бургас', lang: 'bg', plan: 'ofree', created_at: d(6), last_sign_in_at: d(1) },
    { id: id(3), email: 'elena.s@example.com', full_name: 'Елена Смирнова', city: 'Несебър', lang: 'ru', plan: 'ofree', created_at: d(5), last_sign_in_at: d(3) },
    { id: id(4), email: 'ivan.k@example.com', full_name: 'Ivan K.', city: 'Варна', lang: 'en', plan: 'oplus', paid_until: d(-21), created_at: d(4), last_sign_in_at: d(5) },
    { id: id(5), email: 'xx123@example.com', full_name: 'Тест Спам', city: 'Варна', lang: 'bg', plan: 'ofree', created_at: d(12), last_sign_in_at: d(12), blocked_at: d(2), blocked_reason: 'Объявления-дубли агентства под видом собственника' }];
  const pr = [
    { id: id(11), owner_id: id(1), deal: 'Продажба', type: 'Апартамент', rooms: 2, district: 'Бриз', city: 'Варна', price: 148000, published_at: d(6), created_at: d(7), share_token: 'demo1', alo_consent_at: d(5), alo_nodup: true, views: 214, offers: 2 },
    { id: id(12), owner_id: id(1), deal: 'Наем', type: 'Студио', district: 'Чайка', city: 'Варна', price: 450, published_at: d(3), created_at: d(3), share_token: 'demo2', views: 61, offers: 0 },
    { id: id(13), owner_id: id(2), deal: 'Продажба', type: 'Къща', district: 'Сарафово', city: 'Бургас', price: 235000, published_at: d(5), created_at: d(5), share_token: 'demo3', alo_consent_at: d(4), views: 88, offers: 1 },
    { id: id(14), owner_id: id(3), deal: 'Наем', type: 'Апартамент', rooms: 3, district: 'Стар град', city: 'Несебър', price: 900, created_at: d(4), views: 0, offers: 0 },
    { id: id(15), owner_id: id(4), deal: 'Продажба', type: 'Апартамент', rooms: 1, district: 'Левски', city: 'Варна', price: 79000, published_at: d(4), created_at: d(4), share_token: 'demo4', views: 40, offers: 0 },
    { id: id(16), owner_id: id(4), deal: 'Продажба', type: 'Апартамент', rooms: 3, district: 'Центр', city: 'Варна', price: 189000, created_at: d(3), mod_hidden_at: d(1), mod_reason: 'На фото водяной знак другого сайта', views: 12, offers: 0 },
    { id: id(17), owner_id: id(5), deal: 'Продажба', type: 'Апартамент', rooms: 2, district: 'Окръжна болница', city: 'Варна', price: 99000, created_at: d(12), mod_hidden_at: d(2), mod_reason: 'Объявления-дубли агентства под видом собственника', mod_by_block: true, views: 5, offers: 0 }];
  const log = [{ at: d(0.05), service: 'owner', action: 'plan', details: { from: 'ofree', to: 'oplus', until: '2099-12-31' }, target: id(1), admin: 'Вы' },
    { at: d(1), service: 'owner', action: 'hide', details: { reason: 'На фото водяной знак другого сайта' }, target: id(4), admin: 'Вы' },
    { at: d(2), service: 'owner', action: 'block', details: { reason: 'Объявления-дубли агентства под видом собственника' }, target: id(5), admin: 'Вы' }];
  const rada = { [id(1)]: 14, [id(4)]: 6 };
  const bpr = [
    { id: id(21), owner_id: id(31), owner: 'Иван Петров', agency: 'Имоти Варна', kind: 'broker', by_owner: false, deal: 'Продажба', type: 'Апартамент', rooms: 3, district: 'Морска градина', city: 'Варна', price: 265000, status: 'Активен', on_portal: true, created_at: d(9), share_token: 'demo5', views: 132 },
    { id: id(22), owner_id: id(31), owner: 'Иван Петров', agency: 'Имоти Варна', kind: 'broker', by_owner: false, deal: 'Наем', type: 'Студио', district: 'Левски', city: 'Варна', price: 520, status: 'Активен', on_portal: true, created_at: d(4), share_token: 'demo6', views: 47 },
    { id: id(23), owner_id: id(32), owner: 'Петя Колева', agency: 'Sea Homes', kind: 'broker', by_owner: false, deal: 'Продажба', type: 'Къща', district: 'Кошарица', city: 'Слънчев бряг', price: 310000, status: 'Капаро', on_portal: true, created_at: d(15), share_token: 'demo7', views: 210 },
    { id: id(24), owner_id: id(32), owner: 'Петя Колева', agency: 'Sea Homes', kind: 'broker', by_owner: false, deal: 'Продажба', type: 'Апартамент', rooms: 2, district: 'Център', city: 'Бургас', price: 99000, status: 'Активен', on_portal: false, created_at: d(2), mod_hidden_at: d(1), mod_reason: 'Цена явно ниже рынка, похоже на приманку', views: 31 }];
  const enrich = () => ow.map((o) => { const P = pr.filter((p) => p.owner_id === o.id); return { ...o, props: P.length, live: P.filter((p) => p.published_at && !p.mod_hidden_at).length, drafts: P.filter((p) => !p.published_at && !p.mod_hidden_at).length, hidden: P.filter((p) => p.mod_hidden_at).length, rada_month: rada[o.id] || 0, rada_on: plus(o) && !o.blocked_at } });
  const note = (target, action, details) => log.unshift({ at: new Date().toISOString(), service: 'owner', action, details, target, admin: 'Вы' });
  const O = (u) => ow.find((o) => o.id === u), P = (p) => pr.find((x) => x.id === p);
  const F = {
    admin_stats: () => ({ brokers: 14, owners: ow.length, developers: 2, blocked: ow.filter((o) => o.blocked_at).length, trash: ow.filter((o) => o.delete_at).length, new_7d: 6, props: 63, owner_props: pr.length, owner_live: pr.filter((p) => p.published_at && !p.mod_hidden_at).length, hidden: pr.filter((p) => p.mod_hidden_at).length, alo_consent: pr.filter((p) => p.alo_consent_at).length, oplus: ow.filter(plus).length, owner_early_left: 91, groups: 48, dev_projects: 3, ai_month: 4.12, ai_month_owner: 0.61 }),
    admin_owners: () => enrich(),
    admin_props: () => [...pr.map((p) => ({ ...p, by_owner: true, owner: O(p.owner_id).full_name, kind: 'owner' })), ...bpr].map((p, i) => ({ ...p, listing_no: 10457 + i, code: (window.OGNO && OGNO.cityCode(p.city) || 'BG') + '-' + (10457 + i), old_codes: i === 3 ? ['BUR-' + (10457 + i)] : [] })),
    admin_owner: ({ uid }) => { const e = enrich().find((o) => o.id === uid); return { profile: O(uid), rada_on: e.rada_on, props: pr.filter((p) => p.owner_id === uid), log: log.filter((l) => l.target === uid) } },
    admin_log_list: () => log.map((l) => ({ ...l, target_name: O(l.target)?.full_name })),
    admin_set_plan: ({ uid, new_plan, until }) => { const o = O(uid); note(uid, 'plan', { from: o.plan, to: new_plan, until }); o.plan = new_plan; o.paid_until = until },
    admin_gift_days: ({ uid, days }) => { const o = O(uid); o.plan = 'oplus'; o.paid_until = new Date(Math.max(Date.now(), Date.parse(o.paid_until || 0) || 0) + days * 864e5).toISOString(); note(uid, 'gift', { days, until: o.paid_until }) },
    admin_hide_property: ({ pid, reason }) => { const p = P(pid) || bpr.find((x) => x.id === pid); if (!p.by_owner && p.by_owner !== undefined) { p.mod_hidden_at = new Date().toISOString(); p.mod_reason = reason; p.on_portal = false; return } p.mod_hidden_at = new Date().toISOString(); p.mod_reason = reason; p.published_at = null; note(p.owner_id, 'hide', { reason }) },
    admin_restore_property: ({ pid }) => { const p = P(pid) || bpr.find((x) => x.id === pid); if (p.by_owner === false) { p.mod_hidden_at = null; p.mod_reason = null; p.on_portal = true; return } p.mod_hidden_at = null; p.mod_reason = null; p.mod_by_block = false; p.published_at = new Date().toISOString(); note(p.owner_id, 'restore', {}) },
    admin_block: ({ uid, reason }) => { const o = O(uid); o.blocked_at = new Date().toISOString(); o.blocked_reason = reason; pr.filter((p) => p.owner_id === uid && p.published_at).forEach((p) => { p.mod_hidden_at = o.blocked_at; p.mod_reason = reason; p.mod_by_block = true; p.published_at = null }); note(uid, 'block', { reason }) },
    admin_unblock: ({ uid }) => { const o = O(uid); o.blocked_at = null; pr.filter((p) => p.owner_id === uid && p.mod_by_block).forEach((p) => { p.mod_hidden_at = null; p.mod_by_block = false; p.published_at = new Date().toISOString() }); note(uid, 'unblock', {}) },
    admin_set_rada: ({ uid, on_ }) => { rada[uid] = on_ ? rada[uid] || 0 : 0; note(uid, on_ ? 'rada_on' : 'rada_off', {}) },
    admin_trash: ({ uid, on_ }) => { O(uid).delete_at = on_ ? new Date(Date.now() + 14 * 864e5).toISOString() : null; note(uid, on_ ? 'trash' : 'untrash', {}) },
    admin_note: ({ uid, act, details }) => note(uid, act, details),
  };
  API.rpc = async (fn, a) => JSON.parse(JSON.stringify(F[fn](a || {}) ?? null));
}

(async () => {
  if (DEMO) { demoApi(); $('#demo').innerHTML = '<div class="demo">Демо: примерные данные, ничего не сохраняется.</div>' }
  else {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { $('#gate').innerHTML = 'Войдите в кабинет Огледко (<a href="/login/">вход</a>) и откройте эту страницу снова.'; return }
    const { data: p } = await sb.from('profiles').select('is_admin,full_name').eq('id', session.user.id).maybeSingle();
    if (!p || !p.is_admin) { $('#gate').textContent = 'Только для суперадмина.'; return }
    ME = p;
  }
  try { await loadAll() } catch (e) { $('#gate').textContent = 'Ошибка: ' + e.message + (/function|schema cache/i.test(e.message) ? ' (нужна миграция 057_superadmin.sql)' : ''); return }
  const h = location.hash.slice(1); if (['home', 'pro', 'owners', 'build', 'stay', 'portal', 'props', 'alo', 'log'].includes(h)) VIEW = h; if (VIEW === 'alo') PF = 'alo';
  $('#gate').style.display = 'none'; $('#app').style.display = 'block'; draw();
  const o = new URLSearchParams(location.search).get('o'); if (o) openCard(o);
})();
