// Штаб Огледко (ogledko.app/shtab/, 069_shtab.sql): место владельца — цифры, команда ИИ-агентов, карточки «Решить».
// Этап 1: «Сегодня» и комната Рады; этап 2: Стоян (аналитика); этап 3: Калина (Наръчник, 071_kalina.sql). Только для is_admin. Интерфейс на русском.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DEMO = new URLSearchParams(location.search).has('demo');
const usd = (n) => '$' + Number(n || 0).toFixed(2).replace('.', ',');
// Свой лимит у каждого агента (104_shtab_limits.sql): OV.spent[key] = { today, month }; у Явора лимит на месяц.
const SP = (k) => ((OV && OV.spent) || {})[k] || { today: 0, month: 0 };
function limLine(g) {
  if (g.key === 'yavor') { const lim = +((g.settings || {}).month_usd || 10), m = SP('yavor').month; return `<span class="lim${m >= lim ? ' over' : ''}">месяц ${usd(m)} из ${usd(lim)}</span>` }
  if (g.key === 'velin' || g.key === 'zdravko') return '';
  const lim = +(g.daily_usd ?? 1.5), t = SP(g.key).today;
  return `<span class="lim${t >= lim ? ' over' : ''}">сегодня ${usd(t)} из ${usd(lim)}</span>`;
}
const limRule = (g, attr) => `<div class="rule"><span>Лимит в день</span><span class="row">$<input ${attr} type="number" min="0.2" max="20" step="0.1" value="${g.daily_usd ?? 1.5}" style="width:80px"></span></div>
   <div class="rule"><span>Сегодня потрачено</span>${limLine(g).replace('>сегодня ', '>')}</div>`;
const num = (n) => Number(n || 0).toLocaleString('ru-RU');
const dtm = (s) => s ? new Date(s).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
function toast(t) { const d = $('#toast'); d.textContent = t; d.style.display = 'block'; clearTimeout(d._t); d._t = setTimeout(() => d.style.display = 'none', 3000) }
function rich(t) { // the same light markdown Рада writes on the site: paragraphs, "- " lists, **bold**
  return String(t || '').split(/\n{2,}/).map((p) => {
    const ls = p.split('\n'); const b = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    if (ls.every((l) => /^\s*-\s/.test(l))) return '<ul>' + ls.map((l) => '<li>' + b(l.replace(/^\s*-\s/, '')) + '</li>').join('') + '</ul>';
    return '<p>' + ls.map(b).join('<br>') + '</p>';
  }).join('');
}

// ---------- avatars: flat portraits in Рада's style, each agent with own background and detail ----------
function av(k) {
  const P = { rada: { bg: '#f5c6c4', hair: '#3b2620', f: 1 }, kalina: { bg: '#f4dcb0', hair: '#7a4a2a', f: 1 }, stoyan: { bg: '#c9dbe9', hair: '#2e231c', gl: 1 }, velin: { bg: '#cfe3c9', hair: '#1f1b18', vest: 1 }, yavor: { bg: '#d6d0ec', hair: '#6a4526', cap: 1 }, zdravko: { bg: '#bfe0d8', hair: '#2b2b2b', hs: 1 } }[k] || { bg: '#ddd', hair: '#333' };
  const skin = '#efc8a6', skin2 = '#dcae8a', red = '#c8102e', h = P.hair, id = 'a' + Math.random().toString(36).slice(2);
  const x = (cx, cy, s) => `M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`;
  const st = [[38, 79], [42, 83], [46, 87], [62, 79], [58, 83], [54, 87], [50, 91], [34, 84], [66, 84], [30, 90], [70, 90]].map((p) => x(p[0], p[1], 1.6)).join('');
  const back = P.f ? `<path d="M27 46Q24 74 31 84L69 84Q76 74 73 46Q72 22 50 21Q28 22 27 46Z" fill="${h}"/>` : '';
  const front = P.f ? (k === 'rada' ? `<circle cx="50" cy="20" r="8" fill="${h}"/><path d="M33 47Q32 25 50 25Q68 25 67 47Q63 33 52 31Q44 36 33 47Z" fill="${h}"/><circle cx="66" cy="39" r="2.2" fill="${red}"/><circle cx="68" cy="35" r="1.8" fill="#fff"/>` : `<path d="M33 47Q32 25 50 25Q68 25 67 47Q60 30 50 31Q40 30 33 47Z" fill="${h}"/><path d="M30 40Q50 24 70 40" stroke="${red}" stroke-width="3" fill="none"/>`)
    : `<path d="M33 44Q31 23 50 23Q69 23 67 44Q66 34 60 31Q50 35 38 33Q34 37 33 44Z" fill="${h}"/>`;
  const gl = P.gl ? '<g stroke="#1b1a17" stroke-width="1.4" fill="none"><rect x="38.5" y="43" width="11" height="8" rx="2.5"/><rect x="50.5" y="43" width="11" height="8" rx="2.5"/><path d="M49.5 46.5h1"/></g>' : '';
  const vest = P.vest ? '<path d="M18 100Q19 80 34 74L44 100Z M82 100Q81 80 66 74L56 100Z" fill="#1b1a17"/>' : '';
  const beard = k === 'velin' ? `<path d="M35 50Q37 66 50 67Q63 66 65 50Q63 60 50 61Q37 60 35 50Z" fill="${h}" opacity=".3"/>` : '';
  const cap = P.cap ? `<path d="M30 39Q29 10 50 9Q71 10 70 39Q60 31 50 31Q40 31 30 39Z" fill="#5a3b26"/><path d="M31 35Q50 25 69 35" stroke="${red}" stroke-width="2.2" fill="none" stroke-dasharray="2.5 2"/>` : '';
  const hs = P.hs ? `<path d="M31 47Q30 20 50 20Q70 20 69 47" stroke="#1b1a17" stroke-width="3" fill="none"/><rect x="27" y="42" width="8" height="12" rx="3" fill="${red}"/><rect x="65" y="42" width="8" height="12" rx="3" fill="${red}"/><path d="M31 54Q33 62 42 61" stroke="#1b1a17" stroke-width="1.8" fill="none"/><circle cx="43" cy="61" r="2" fill="#1b1a17"/>` : '';
  const my = P.f ? 55 : 57;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#${id})"><circle cx="50" cy="50" r="50" fill="${P.bg}"/>${back}<rect x="43.5" y="58" width="13" height="16" rx="5" fill="${skin2}"/><path d="M14 104Q16 76 50 72Q84 76 86 104Z" fill="#fffdf8"/><path d="${st}" stroke="${red}" stroke-width="1.5" stroke-linecap="round"/>${vest}<ellipse cx="50" cy="46" rx="16.5" ry="19" fill="${skin}"/>${beard}<circle cx="44" cy="47" r="1.9" fill="#1b1a17"/><circle cx="56" cy="47" r="1.9" fill="#1b1a17"/><path d="M41 42.5Q44 41 47 42.5M53 42.5Q56 41 59 42.5" stroke="${h}" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="40" cy="53" r="3" fill="#f19a95" opacity=".55"/><circle cx="60" cy="53" r="3" fill="#f19a95" opacity=".55"/><path d="M45.5 ${my}Q50 ${my + 3.5} 54.5 ${my}" stroke="#7a091c" stroke-width="1.6" fill="none" stroke-linecap="round"/>${gl}${front}${cap}${hs}</g></svg>`;
}
const AV = (k, cls = '') => `<i class="av ${cls}">${av(k)}</i>`;

// ---------- data ----------
const API = {
  async rpc(fn, args) { const { data, error } = await sb.rpc(fn, args || {}); if (error) throw new Error(error.message); return data },
  async fn(body) {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch(SB_URL + '/functions/v1/telegram', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.msg || j.error || r.status); return j;
  },
  async zd(body) { // 110: функция zdravko (отдельно от telegram)
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch(SB_URL + '/functions/v1/zdravko', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || r.status); return j;
  },
};
const AG = {
  rada: { role: 'Продажи и консультации', what: 'Консультант на /pro/, /owner/, /build/ и портале. Отвечает посетителям, каждый вечер разбирает свои разговоры и предлагает новые ответы.' },
  stoyan: { role: 'Аналитик', what: 'Каждый понедельник сводка: посетители из Google Analytics, регистрации, воронка, что выросло и упало, и 3 совета команде.', stage: 'Подключим после Google Analytics (этап 2).' },
  kalina: { role: 'Статьи Наръчника', what: 'Вопросы покупателей, задания и черновики статей, проверка и перевод. Публикация только после твоего «да».' },
  yavor: { role: 'Каталог групп', what: 'Ищет группы Facebook и Telegram по странам, читает их правила и ставит светофор «брокеру / собственнику». Сам ничего не включает: всё новое ждёт твоего «да».' },
  zdravko: { role: 'Технический директор', what: 'Каждые 5 минут проверяет сайты, кабинеты, живые ссылки, сервисы, кроны и защиту. Мелкое чинит сам, код правит с Claude, тебя зовёт только по важному.' },
  velin: { role: 'Реклама и соцсети', what: 'Посты и объявления для Facebook, Instagram, Threads и Google: текст и картинка. Любой запуск и любые деньги только с твоего «да».', stage: 'Посты готовим на этапе 4, запуск рекламы после верификации Meta.' },
};
const PAGES = { pro: 'Pro', owner: 'Owner', build: 'Build', portal: 'Портал' };
const SCOPES = { all: 'Везде', ...PAGES, app: 'Кабинет Pro', project: 'Рада проекта' };
// 107: базовые факты по местам (Штаб → Рада → «Факты»); app = Рада в кабинете брокера
const FPLACES = { pro: ['Pro', 'Лендинг для брокеров ogledko.app/pro/'], owner: ['Owner', 'Лендинг и кабинет собственников'], build: ['Build', 'Лендинг для застройщиков'], portal: ['Портал', 'Покупателям: как купить жильё в Болгарии'], app: ['Кабинет Pro', 'Рада внутри кабинета брокера: где что в приложении'] };
let RF = null, RFC = null, RFS = 'pro';
const KIND = { fact: ['Факт', 'ok'], ban: ['Запрет', 'w'], objection: ['Возражение', ''], example: ['Пример ответа', 'r'] };
const FLAG = { error: ['Ошибка', 'w'], lost: ['Ушёл', 'w'], good: ['Хорошо', 'ok'], ok: ['Норма', ''] };
let OV = null, ST = null, KN = [], CH = [], VIEW = 'today', TAB = 'work', DAYS = 7, KS = '', CP = '', CF = '', CUR = null, TEST = { page: 'pro', lang: 'ru', msgs: [] };

async function loadOV() { const [o, t] = await Promise.all([API.rpc('shtab_overview'), API.rpc('shtab_tech_state').catch(() => null)]); OV = o; TS = t }
let TS = null, ZTAB = 'now', ZRUN = false;
async function loadRada() {
  const jobs = [];
  if (TAB === 'work') jobs.push(API.rpc('shtab_rada_stats', { p_days: DAYS }).then((x) => ST = x));
  if (TAB === 'know') jobs.push(API.rpc('shtab_know_list').then((x) => KN = x));
  if (TAB === 'chats') jobs.push(API.rpc('shtab_chats', { p_page: CP || null, p_flag: CF || null, p_limit: 80 }).then((x) => CH = x));
  await Promise.all(jobs);
}

// ---------- shell ----------
function side() {
  const open = realDec().length, by = (k) => realDec().filter((d) => d.agent === k).length;
  const a = (v, inner, n) => `<a href="#${v}" class="${VIEW === v ? 'a' : ''}">${inner}${n ? `<em>${n}</em>` : ''}</a>`;
  $('#side').innerHTML = a('today', '<span>Сегодня</span>', open) + '<h4>Команда</h4>' +
    OV.agents.map((g) => a(g.key, `${AV(g.key)}<span>${esc(g.name)}</span>`, by(g.key) + (g.key === 'rada' ? 0 : 0))).join('') +
    `<a class="add" href="#today" data-new><span>+ Новый агент</span></a>`;
}
function draw() { side(); VIEW === 'today' ? today() : VIEW === 'rada' ? rada() : VIEW === 'stoyan' ? stoyan() : VIEW === 'kalina' ? kalina() : VIEW === 'yavor' ? yavor() : VIEW === 'zdravko' ? zdravko() : soon(VIEW); }
async function go() {
  const [v, t] = (location.hash.slice(1) || 'today').split('/');
  VIEW = ['today', 'rada', 'stoyan', 'kalina', 'yavor', 'velin', 'zdravko'].includes(v) ? v : 'today';
  if (VIEW === 'zdravko') { ZTAB = ['now', 'inc', 'sec', 'rules'].includes(t) ? t : 'now'; draw(); API.rpc('shtab_tech_state').then((x) => { TS = x; VIEW === 'zdravko' && draw() }).catch((e) => toast('Ошибка: ' + e.message)); scrollTo(0, 0); return }
  if (VIEW === 'stoyan') { STAB = ['work', 'weekly', 'search', 'rules'].includes(t) ? t : 'work'; if (!SN) { draw(); loadStoyan().then(() => VIEW === 'stoyan' && draw()).catch((e) => toast('Ошибка: ' + e.message)); return } }
  if (VIEW === 'kalina') { KTAB = ['q', 'work', 'plan', 'rules'].includes(t) ? t : 'q'; if (!KA) { draw(); loadKalina().then(() => VIEW === 'kalina' && draw()).catch((e) => toast('Ошибка: ' + e.message)); return } }
  if (VIEW === 'yavor') { YTAB = ['work', 'queue', 'rules'].includes(t) ? t : 'work'; draw(); loadYavor().then(() => VIEW === 'yavor' && draw()).catch((e) => toast('Ошибка: ' + e.message)); return }
  if (VIEW === 'rada') { TAB = ['work', 'know', 'facts', 'chats', 'test', 'rules'].includes(t) ? t : 'work'; try { await loadRada() } catch (e) { toast('Ошибка: ' + e.message) } }
  draw(); scrollTo(0, 0);
}
addEventListener('hashchange', go);

// ---------- Сегодня ----------
function delta(a, b, unit = '') { const d = a - b; return `<span class="d ${d > 0 ? 'up' : d < 0 ? 'dn' : 'mute'}">${d > 0 ? '+' : ''}${d}${unit} к прошлой неделе</span>` }
const isInfo = (d) => d.kind === 'info';
const realDec = () => (OV.decisions || []).filter((d) => !isInfo(d));
function feedHtml(d) {
  const undo = d.payload && d.payload.undo && d.payload.kid ? `<button class="b sm" data-undo="${d.id}" data-kid="${d.payload.kid}">Отменить</button>` : '';
  const art = d.payload && d.payload.article ? `<a class="b sm" href="#kalina" data-kopen="${d.payload.article}">Статья</a>` : '';
  return `<details class="dec" style="padding:8px 0">${''}<summary style="display:flex;gap:10px;align-items:center;cursor:pointer;list-style:none">${AV(d.agent)}<b style="font-size:13.5px;font-weight:600">${esc(d.title)}</b></summary><div class="t" style="padding-left:46px"><p>${esc(d.body || '').replace(/https:\/\/ogledko\.app\/adm\/groups\/\S*/, '').replace(/\n/g, '<br>')}</p><div class="acts">${undo}${art}<button class="b sm" data-dec="${d.id}" data-ok="1">Понятно</button></div></div></details>`;
}
function decisionHtml(d) {
  if (d.kind === 'advice') return adviceHtml(d);
  const acts = d.kind === 'knowledge'
    ? `<button class="b p sm" data-dec="${d.id}" data-ok="1">Запомнить</button><button class="b sm" data-decfix="${d.id}">Поправить</button><button class="b sm" data-dec="${d.id}" data-ok="0">Нет</button>`
    : `<button class="b sm" data-dec="${d.id}" data-ok="1">Понятно</button>`;
  if (d.agent === 'kalina' && d.payload && d.payload.article) return `<div class="dec">${AV(d.agent)}<div class="t"><b>${esc(d.title)}</b><p>${esc(d.body).replace(/\n/g, '<br>')}</p><div class="acts"><a class="b p sm" href="#kalina" data-kopen="${d.payload.article}">Открыть статью</a><button class="b sm" data-dec="${d.id}" data-ok="1">Понятно</button></div></div></div>`;
  if (d.agent === 'zdravko') return `<div class="dec">${AV(d.agent)}<div class="t"><b>${esc(d.title)}</b><p>${esc(d.body).replace(/\n/g, '<br>')}</p><div class="acts"><a class="b ${d.kind === 'tech' ? 'p ' : ''}sm" href="#zdravko">Комната Здравко</a><button class="b sm" data-dec="${d.id}" data-ok="1">${d.kind === 'tech' ? 'Готово' : 'Понятно'}</button></div></div></div>`;
  if (d.agent === 'yavor') return `<div class="dec">${AV(d.agent)}<div class="t"><b>${esc(d.title)}</b><p>${esc(d.body).replace(/https:\/\/ogledko\.app\/adm\/groups\/\S*/, '').replace(/\n/g, '<br>')}</p><div class="acts"><a class="b p sm" href="/adm/groups/${DEMO ? '?demo' : ''}">Открыть каталог</a><a class="b sm" href="#yavor">Комната Явора</a><button class="b sm" data-dec="${d.id}" data-ok="1">Понятно</button></div></div></div>`;
  const chat = d.payload && d.payload.chat_id ? `<a class="b sm" href="#rada/chats" data-openchat="${d.payload.chat_id}">Разговор</a>` : '';
  return `<div class="dec">${AV(d.agent)}<div class="t"><b>${esc(d.title)}</b><p>${esc(d.body).replace(/\n/g, '<br>')}</p><div class="acts">${acts}${chat}</div></div></div>`;
}
function today() {
  const r = OV.reg || {}, c = OV.chats || {}, ai = OV.ai || {}, ds = realDec(), feed = (OV.decisions || []).filter(isInfo);
  const R = (k) => r[k] || { now: 0, prev: 0 }, regNow = R('broker').now + R('owner').now + R('developer').now, regPrev = R('broker').prev + R('owner').prev + R('developer').prev;
  const conv = pct(c.click, c.now), convP = pct(c.clickp, c.prev);
  const h = new Date().getHours(), hi = h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
  const days = OV.days || [], mx = Math.max(1, ...days.map((d) => d.n));
  const ga = window.OGLEDKO_GA4
    ? `<div class="card kp"><span>Посетители сайта</span><b style="font-size:15px;margin:6px 0">Google Analytics подключён</b><span class="ga"><i></i><a href="https://analytics.google.com/analytics/web/#/p570097468/reports/intelligenthome" target="_blank" rel="noopener">Открыть отчёты</a></span><span class="mute" style="font-size:12px;display:block;margin-top:4px">Цифры здесь покажет Стоян (этап 2).</span></div>`
    : `<div class="card kp"><span>Посетители сайта</span><b style="font-size:15px;margin:6px 0">Ждём Google Analytics</b><span class="mute" style="font-size:12px">Подключаем на этапе 0, потом цифры будут здесь.</span></div>`;
  const team = OV.agents.map((g) => {
    const st = g.key === 'zdravko' ? zStatus(g) : g.key === 'stoyan' && g.on_ ? (ds.some((d) => d.agent === 'stoyan') ? '<span class="dot" style="background:var(--warn)"></span>Есть советы' : `<span class="dot" style="background:var(--ok)"></span>Сводка ${(g.settings || {}).weekly === 'day' ? 'каждый день' : 'в пн'} ${g.review_hour ?? 9}:00`) : g.key === 'kalina' && g.on_ ? (ds.some((d) => d.agent === 'kalina') ? '<span class="dot" style="background:var(--warn)"></span>Ждёт тебя' : '<span class="dot" style="background:var(--ok)"></span>Ведёт план статей') : g.key === 'yavor' && g.on_ ? (ds.some((d) => d.agent === 'yavor') ? '<span class="dot" style="background:var(--warn)"></span>Есть новости' : '<span class="dot" style="background:var(--ok)"></span>Ведёт каталог групп') : g.key === 'rada' ? (g.on_ ? `<span class="dot" style="background:var(--ok)"></span>${num(c.today)} разговоров сегодня` : '<span class="dot" style="background:var(--mute)"></span>выключена')
      : ds.some((d) => d.agent === g.key) ? '<span class="dot" style="background:var(--warn)"></span>Ждёт тебя' : '<span class="dot" style="background:var(--mute)"></span>Скоро';
    return `<a class="mem" href="#${g.key}">${AV(g.key)}<b>${esc(g.name)}</b><small>${esc(g.role)}</small><div class="st">${st}</div>${limLine(g)}</a>`;
  }).join('');
  $('#main').innerHTML = `<h1>${hi}, ${esc((window.ME && ME.first) || 'Ильгиз')}</h1>
  <p class="mute" style="margin:0 0 16px">${ds.length ? `Команда ждёт тебя в ${ds.length} ${ds.length === 1 ? 'деле' : 'делах'}. Остальное идёт само.` : 'Сейчас ничего не ждёт твоего решения.'}</p>
  ${zStrip()}
  <div class="g g4" style="margin-bottom:14px">${ga}
   <div class="card kp"><span>Регистрации за 7 дней · Pro / Owner / Build</span><b>${R('broker').now} · ${R('owner').now} · ${R('developer').now}</b>${delta(regNow, regPrev)}</div>
   <div class="card kp"><span>Разговоры с Радой → нажали кнопку</span><b>${conv}%</b><span class="mute" style="font-size:12px">${num(c.now)} разговоров, ${num(c.click)} нажали</span> ${c.prev ? `<span class="d ${conv >= convP ? 'up' : 'dn'}">${conv >= convP ? '+' : ''}${conv - convP} п.п.</span>` : ''}</div>
   <div class="card kp"><span>Расходы ИИ, этот месяц</span><b>${usd(ai.month)}</b><span class="mute" style="font-size:12px">за сутки ${usd(ai.today)}</span></div>
  </div>
  <div class="g g2">
   <div><div class="card"><h2>Решить ${ds.length ? `<span class="tag r">${ds.length}</span>` : ''}</h2>${ds.length ? ds.map(decisionHtml).join('') : '<div class="empty">Пусто: команда работает сама. Сюда приходит только то, что решаешь ты.</div>'}</div>
   ${feed.length ? `<div class="card" style="margin-top:14px"><h2 style="display:flex;align-items:center;gap:8px">Команда сделала сама <span class="tag">${feed.length}</span><span class="sp"></span><button class="b sm" data-feedok>Всё понятно</button></h2><p class="mute" style="font-size:12.5px;margin:-4px 0 6px">В 20:00 приходит сводка в Telegram, эти записи сами уходят через 3 дня.</p>${feed.slice(0, 12).map(feedHtml).join('')}</div>` : ''}</div>
   <div class="g">
    <div class="card"><h2>Разговоры Рады по дням</h2>
     <div class="chart">${days.map((d) => `<i style="height:${Math.max(2, d.n * 100 / mx)}%" title="${d.d}: ${d.n} разговоров, ${d.c} нажали"><b style="height:${d.n ? d.c * 100 / d.n : 0}%"></b></i>`).join('')}</div>
     <div class="axis"><span>${days[0] ? days[0].d.slice(5).split('-').reverse().join('.') : ''}</span><span>тёмное: нажали кнопку</span><span>сегодня</span></div></div>
    <div class="card cost"><h2>Расходы ИИ, этот месяц</h2>
     <div>${AV('rada')}<span>Рада: ответы посетителям</span><b>${usd(ai.rada)}</b></div>
     <div>${AV('rada')}<span>Рада: вечерний разбор</span><b>${usd(SP('rada').month)}</b></div>
     <div>${AV('stoyan')}<span>Стоян: цифры, чат, сводки</span><b>${usd(SP('stoyan').month)}</b></div>
     <div>${AV('kalina')}<span>Калина: задания, проверка, перевод</span><b>${usd(SP('kalina').month)}</b></div>
     <div>${AV('yavor')}<span>Явор: поиск групп и правила</span><b>${usd(SP('yavor').month)}</b></div>
     <div>${AV('zdravko')}<span>Здравко: проверки без ИИ</span><b>${usd(SP('zdravko').month)}</b></div>
     <div><i class="av" style="background:var(--bg);border-radius:50%"></i><span>Кабинеты пользователей (секретарь, описания, фото)</span><b>${usd(ai.users)}</b></div>
     <div><i class="av"></i><span><b>Всего</b></span><b>${usd(ai.month)}</b></div></div>
   </div>
  </div>
  <h2 style="margin:22px 0 10px">Команда</h2><div class="team">${team}<a class="mem new" href="#today" data-new><div><b style="font:700 24px Unbounded">+</b>Новый агент</div></a></div>`;
}

// ---------- Рада ----------
function rada() {
  const g = OV.agents.find((x) => x.key === 'rada') || {};
  const pend = OV.pending || 0;
  const t = (k, n, x) => `<a href="#rada/${k}" class="${TAB === k ? 'a' : ''}">${n}${x ? ` <span class="tag r">${x}</span>` : ''}</a>`;
  $('#main').innerHTML = `<div class="hero">${AV('rada')}<div><h1>Рада</h1><div class="mute">${AG.rada.what} · <span class="dot" style="background:${g.on_ ? 'var(--ok)' : 'var(--mute)'}"></span>${g.on_ ? 'работает' : 'разбор выключен'}</div></div></div>
  <div class="tabs">${t('work', 'Работа')}${t('know', 'Обучение', pend)}${t('facts', 'Факты')}${t('chats', 'Разбор диалогов')}${t('test', 'Проверить Раду')}${t('rules', 'Правила и модель')}</div><div id="tab"></div>`;
  ({ work: rWork, know: rKnow, facts: rFacts, chats: rChats, test: rTest, rules: rRules })[TAB]();
}
function rWork() {
  const rows = Object.keys(PAGES).map((p) => [p, (ST || {})[p] || { chats: 0, deep: 0, click: 0, signup: 0, errors: 0 }]);
  const sum = (k) => rows.reduce((a, [, x]) => a + (x[k] || 0), 0), all = sum('chats') || 1;
  const bar = (n, l) => `<div><i style="height:${Math.max(4, n * 90 / all)}px"></i><b>${num(n)}</b>${l}</div>`;
  $('#tab').innerHTML = `<div class="g g2"><div class="card"><h2 class="row">Как продаёт <span class="sp"></span><span class="seg">${[[7, '7 дней'], [30, '30 дней'], [90, '90 дней']].map(([d, l]) => `<button data-days="${d}" class="${DAYS === d ? 'a' : ''}">${l}</button>`).join('')}</span></h2>
   <div class="fun">${bar(sum('chats'), 'Разговоров')}${bar(sum('deep'), '3+ сообщения')}${bar(sum('click'), 'Нажали кнопку')}${bar(sum('signup'), 'Регистрация')}</div>
   <div class="tw" style="margin-top:14px"><table><tr><th>Страница</th><th>Разговоры</th><th>3+ сообщения</th><th>Нажали</th><th>Регистрация</th><th>Ошибки</th></tr>
   ${rows.map(([p, x]) => `<tr><td><b>${PAGES[p]}</b></td><td>${x.chats}</td><td>${x.deep}</td><td>${x.click} <span class="mute">${pct(x.click, x.chats)}%</span></td><td>${x.signup}</td><td>${x.errors ? `<a href="#rada/chats" data-cf="error" data-cp="${p}">${x.errors}</a>` : 0}</td></tr>`).join('')}</table></div>
   <p class="note">«Регистрация» = посетитель нажал кнопку регистрации или Owner Plus, которую предложила Рада. На портале «нажали» = оставил заявку. Разговоры начали сохраняться с запуском Штаба.</p></div>
   <div class="card"><h2>Как это работает</h2><ol style="margin:0;padding-left:18px;line-height:1.7;font-size:13.5px">
    <li>Рада отвечает посетителям по <a href="#rada/facts">базовым фактам</a> о продукте и по твоему <a href="#rada/know">обучению</a>. Обучение получают и Рада в кабинете брокера, и Рада проекта новостройки.</li>
    <li>Каждый вечер в ${(OV.agents.find((x) => x.key === 'rada') || {}).review_hour ?? 21}:00 она перечитывает свои разговоры: отмечает ошибки и ушедших посетителей.</li>
    <li>Если вопрос повторяется или она ошиблась, предлагает новое правило. Оно приходит в «Решить».</li>
    <li>Твоё «Запомнить» сразу меняет её ответы на сайте, без выкладки.</li></ol></div></div>`;
}
function rKnow() {
  const list = KN.filter((k) => !KS || k.scope === KS || k.scope === 'all');
  const item = (k) => `<div class="kn ${k.status === 'pending' ? 'pend' : ''}"><div style="flex:1;min-width:0">${k.q ? `<div class="q">${esc(k.q)}</div>` : ''}<div class="a">${esc(k.a)}</div>
    <div style="margin-top:5px"><span class="tag ${KIND[k.kind][1]}" style="margin:0">${KIND[k.kind][0]}</span><span class="tag">${SCOPES[k.scope]}</span>${k.status === 'pending' ? '<span class="tag w">ждёт «да»</span>' : ''}${k.source !== 'manual' ? `<span class="tag">${k.source === 'review' ? 'из разбора' : 'из диалога'}</span>` : ''}</div></div>
    <div class="m">${k.status === 'pending' ? `<button class="b p sm" data-kon="${k.id}">Включить</button>` : ''}<button class="b sm" data-kedit="${k.id}">Изменить</button><button class="b sm" data-kdel="${k.id}">Удалить</button></div></div>`;
  $('#tab').innerHTML = `<div class="card"><h2 class="row">Обучение <span class="sp"></span><span class="seg">${[['', 'Все'], ...Object.entries(SCOPES).filter(([k]) => k !== 'all')].map(([k, l]) => `<button data-ks="${k}" class="${KS === k ? 'a' : ''}">${l}</button>`).join('')}</span></h2>
   <p class="note" style="margin:0 0 8px">Сюда пиши то, что Рада должна знать или никогда не говорить. Можно по-русски: она сама переводит. Изменения работают на сайте в течение минуты.</p>
   ${list.length ? list.map(item).join('') : '<div class="empty">Пока пусто. Рада знает только базовые факты о продукте.</div>'}
   <div class="row" style="margin-top:10px"><button class="b p sm" data-kedit="">+ Добавить знание</button></div></div>`;
}
function rFacts() {
  if (!RF || !RFC) {
    $('#tab').innerHTML = '<div class="card empty">Загружаю факты…</div>';
    Promise.all([API.rpc('shtab_rada_facts'), API.fn({ action: 'shtab_rada_code' })]).then(([f, c]) => { RF = f || {}; RFC = c || {}; if (VIEW === 'rada' && TAB === 'facts') rFacts() }).catch((e) => toast('Ошибка: ' + e.message));
    return;
  }
  const own = RF[RFS], body = own ? own.body : RFC[RFS] || '';
  $('#tab').innerHTML = `<div class="card"><h2 class="row">Базовые факты <span class="sp"></span><span class="seg">${Object.entries(FPLACES).map(([k, [l]]) => `<button data-fsc="${k}" class="${RFS === k ? 'a' : ''}">${l}${RF[k] ? ' ●' : ''}</button>`).join('')}</span></h2>
   <p class="note" style="margin:0 0 8px">${esc(FPLACES[RFS][1])}. Это основа ответов Рады: что такое продукт, условия, адреса, порядок действий. Раньше текст жил в коде, теперь его можно поправить здесь. Обучение (запреты, возражения, примеры) добавляется сверху и важнее фактов.</p>
   <div class="row" style="margin-bottom:8px">${own ? `<span class="tag r">изменено в Штабе ${dtm(own.at)}</span>` : '<span class="tag">как в коде</span>'}<span class="sp"></span><span class="mute" id="rflen">${body.length} знаков</span></div>
   <textarea id="rfb" rows="22" style="width:100%;font:13px/1.5 ui-monospace,Menlo,monospace">${esc(body)}</textarea>
   <div class="row" style="margin-top:10px"><button class="b p sm" data-fsave>Сохранить</button>${own ? '<button class="b sm" data-freset>Вернуть текст из кода</button>' : ''}<span class="sp"></span><span class="mute">Пишется на английском или русском, Рада отвечает на языке посетителя. Работает на сайте в течение минуты.</span></div></div>`;
}
document.addEventListener('input', (e) => { if (e.target.id === 'rfb' && $('#rflen')) $('#rflen').textContent = e.target.value.length + ' знаков' });
document.addEventListener('click', async (e) => {
  const b = (q) => e.target.closest(q); let x;
  if (x = b('[data-fsc]')) { RFS = x.dataset.fsc; rFacts(); return }
  if (b('[data-fsave]')) { const v = $('#rfb').value.trim(); if (v === (RFC[RFS] || '').trim() && !RF[RFS]) { toast('Текст не изменился'); return }
    try { RF = await API.rpc('shtab_rada_fact_save', { p_scope: RFS, p_body: v }); toast('Сохранено. Рада отвечает по новым фактам в течение минуты.'); rFacts() } catch (er) { toast('Ошибка: ' + er.message) } return }
  if (b('[data-freset]')) { try { RF = await API.rpc('shtab_rada_fact_save', { p_scope: RFS, p_body: '' }); toast('Вернула текст из кода'); rFacts() } catch (er) { toast('Ошибка: ' + er.message) } }
});
function rChats() {
  const it = (c) => { const last = (c.msgs || []).filter((m) => m.role === 'user').slice(-1)[0];
    return `<div class="it ${CUR === c.id ? 'a' : ''}" data-chat="${c.id}"><div class="row"><b>${PAGES[c.page]} · ${(c.lang || '').toUpperCase()} · ${dtm(c.updated_at)}</b><span class="sp"></span>${c.flag && c.flag !== 'ok' ? `<span class="tag ${FLAG[c.flag][1]}">${FLAG[c.flag][0]}</span>` : ''}${c.cta_click ? '<span class="tag ok">нажал</span>' : ''}</div><p>${esc(last ? last.text : '')}</p></div>` };
  const c = CH.find((x) => x.id === CUR);
  const view = c ? `<div class="card"><div class="row" style="margin-bottom:8px"><b>${PAGES[c.page]} · ${(c.lang || '').toUpperCase()} · ${c.turns} сообщ. посетителя</b><span class="sp"></span>${c.cta_click ? `<span class="tag ok">нажал «${esc(c.cta_click)}»</span>` : ''}</div>
    ${c.note ? `<div class="fix"><b>Разбор Рады:</b> ${esc(c.note)}</div>` : ''}
    <div style="margin-top:8px">${(c.msgs || []).map((m, i) => m.role === 'ai' ? `<div class="bub r ${c.flag === 'error' && i === c.msgs.length - 1 ? '' : ''}">${rich(m.text)}<button class="fx" data-fix="${i}">Исправить этот ответ</button></div>` : `<div class="bub v">${esc(m.text)}</div>`).join('')}</div>
    <div class="row" style="margin-top:10px">${Object.entries(FLAG).map(([k, [l]]) => `<button class="b sm ${c.flag === k ? 'p' : ''}" data-flag="${k}">${l}</button>`).join('')}</div></div>`
    : '<div class="card empty">Выбери разговор слева.</div>';
  $('#tab').innerHTML = `<div class="row" style="margin-bottom:12px"><span class="seg">${[['', 'Все'], ...Object.entries(PAGES)].map(([k, l]) => `<button data-cp="${k}" class="${CP === k ? 'a' : ''}">${l}</button>`).join('')}</span>
    <span class="seg">${[['', 'Все'], ['error', 'Ошибки'], ['lost', 'Ушли'], ['good', 'Хорошие'], ['click', 'Нажали']].map(([k, l]) => `<button data-cf="${k}" class="${CF === k ? 'a' : ''}">${l}</button>`).join('')}</span>
    <span class="sp"></span><button class="b sm" data-review>Разобрать сейчас</button></div>
    <div class="chl"><div>${CH.length ? CH.map(it).join('') : '<div class="empty">Разговоров пока нет. Они появятся, когда посетители напишут Раде на сайте.</div>'}</div>${view}</div>`;
}
function rTest() {
  $('#tab').innerHTML = `<div class="g g2"><div class="card chat"><h2 class="row">Проверить Раду <span class="sp"></span>
    <select id="tp">${Object.entries(PAGES).map(([k, l]) => `<option value="${k}" ${TEST.page === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <select id="tl">${[['ru', 'RU'], ['bg', 'BG'], ['en', 'EN']].map(([k, l]) => `<option value="${k}" ${TEST.lang === k ? 'selected' : ''}>${l}</option>`).join('')}</select></h2>
    <div class="msgs" id="tm">${TEST.msgs.length ? TEST.msgs.map((m) => `<div class="bub ${m.role === 'ai' ? 'r' : 'v'}">${m.role === 'ai' ? rich(m.text) : esc(m.text)}</div>`).join('') : '<div class="empty">Напиши как посетитель. Ответ такой же, как на сайте, плюс знания, которые ещё ждут «да».</div>'}</div>
    <div class="chips">${['Сколько стоит?', 'Зачем мне это, если есть ChatGPT?', 'Я собственник, хочу сдать посуточно', 'Дорого'].map((s) => `<span data-tq="${esc(s)}" style="cursor:pointer">${esc(s)}</span>`).join('')}</div>
    <div class="in"><input id="ti" placeholder="Вопрос как посетитель…"><button class="b p" data-tsend>Спросить</button><button class="b" data-treset>Заново</button></div></div>
    <div class="card"><h2>Что проверить</h2><ul style="margin:0;padding-left:18px;line-height:1.7;font-size:13.5px"><li>Цены на Pro не называет, говорит про ранний доступ.</li><li>Отвечает на языке вопроса, коротко, со списком.</li><li>Новое знание из «Обучения» уже звучит в ответе.</li><li>Неправильно ответила? Добавь пример ответа и спроси снова.</li></ul></div></div>`;
}
function rRules() {
  const g = OV.agents.find((x) => x.key === 'rada') || {};
  $('#tab').innerHTML = `<div class="g g2"><div class="card"><h2>Правила</h2>
   <div class="rule"><span>Вечерний разбор диалогов</span><button class="tog ${g.on_ ? 'on' : ''}" data-ron></button></div>
   <div class="rule"><span>Новые знания из разбора</span><span class="seg"><button data-trust="ask" class="${g.trust !== 'report' ? 'a' : ''}">Спрашивать меня</button><button data-trust="report" class="${g.trust === 'report' ? 'a' : ''}">Сразу, с отчётом</button></span></div>
   <div class="rule"><span>Новые ответы и возражения</span><span class="seg"><button data-rlearn="1" class="${(g.settings || {}).auto_learn !== false ? 'a' : ''}">Запоминает сама</button><button data-rlearn="0" class="${(g.settings || {}).auto_learn === false ? 'a' : ''}">Спрашивать</button></span></div>
   <div class="rule"><span>Запреты и факты о продукте</span><span class="mute">только через тебя (карточка в «Решить»)</span></div>
   <div class="rule"><span>Время разбора (София)</span><select data-rh>${Array.from({ length: 24 }, (_, h) => `<option ${h === g.review_hour ? 'selected' : ''} value="${h}">${String(h).padStart(2, '0')}:00</option>`).join('')}</select></div>
   ${limRule(g, 'data-rl')}
   <p class="note">Лимит только на работу самой Рады в Штабе (разбор диалогов). У Стояна, Калины и Явора свои лимиты, они друг у друга не забирают. Ответы посетителям ограничены отдельно, по числу сообщений с одного адреса.</p></div>
   <div class="card"><h2>Модель и расходы</h2>
   <div class="rule"><span>Ответы на сайте</span><span>Claude Sonnet · около $0,008 за ответ</span></div>
   <div class="rule"><span>Вечерний разбор</span><span>Claude Sonnet · ~$0,05–0,15 за 40 разговоров</span></div>
   <div class="rule"><span>Этот месяц, ответы</span><b>${usd(OV.ai.rada)}</b></div>
   <div class="rule"><span>Этот месяц, разбор</span><b>${usd(OV.ai.rada_coach)}</b></div></div></div>`;
}
function soon(k) {
  const g = OV.agents.find((x) => x.key === k) || {}, a = AG[k];
  $('#main').innerHTML = `<div class="hero">${AV(k)}<div><h1>${esc(g.name)}</h1><div class="mute">${esc(a.role)}</div></div></div>
   <div class="soon"><b style="color:var(--ink)">Что будет делать.</b> ${esc(a.what)}<br><b style="color:var(--ink)">Когда.</b> ${esc(a.stage)}</div>`;
}

// ---------- Стоян: аналитик ----------
const CHN = { 'Organic Search': 'Google поиск', 'Direct': 'Прямые заходы', 'Organic Social': 'Соцсети', 'Paid Social': 'Реклама в соцсетях', 'Referral': 'Ссылки с сайтов', 'Paid Search': 'Реклама в поиске', 'Email': 'Почта', 'Unassigned': 'Не определено', 'Organic Video': 'Видео', 'Cross-network': 'Реклама Google', 'Display': 'Баннеры' };
const AGN = { rada: 'Раде', kalina: 'Калине', velin: 'Велину' };
let SN = null, SW = [], SDAYS = 7, STAB = 'work', SQ = [];
const mmss = (s) => { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
const chg = (a, b) => { if (!b) return a ? '<span class="d up">новое</span>' : ''; const p = Math.round((a - b) * 100 / b); return `<span class="d ${p > 0 ? 'up' : p < 0 ? 'dn' : 'mute'}">${p > 0 ? '+' : ''}${p}% к прошлому периоду</span>` };
async function loadStoyan(force) {
  const [s, l] = await Promise.all([API.fn({ action: 'shtab_stoyan', days: SDAYS, force: !!force }), API.rpc('shtab_stoyan_last')]);
  SN = s; SW = (l && l.weekly) || [];
}
function adviceHtml(d) {
  const to = d.payload && d.payload.to;
  const FWL = { rada: 'Раде: что изменить в ответах', kalina: 'Калине: сделать задание статьи', velin: 'Передать Велину' };
  const fw = AGN[to] ? `<button class="b p sm" data-fwd="${d.id}" data-to="${to}">${FWL[to]}</button>` : '';
  return `<div class="dec">${AV('stoyan')}<div class="t"><b>${esc(d.title)}</b><p>${esc(d.body).replace(/\n/g, '<br>')}</p><div class="acts">${fw}<button class="b sm" data-dec="${d.id}" data-ok="1">Понятно</button></div></div></div>`;
}
function stoyan() {
  const g = OV.agents.find((x) => x.key === 'stoyan') || {};
  const t = (k, n) => `<a href="#stoyan/${k}" class="${STAB === k ? 'a' : ''}">${n}</a>`;
  const seg = [[1, 'Сегодня'], [7, '7 дней'], [30, '30 дней'], [90, '3 мес.']].map(([d, n]) => `<button class="${SDAYS === d ? 'a' : ''}" data-sdays="${d}">${n}</button>`).join('');
  const wk = (g.settings && g.settings.weekly) || 'mon';
  $('#main').innerHTML = `<div class="hero">${AV('stoyan')}<div><h1>Стоян</h1><div class="mute">Аналитик: Google Analytics, Search Console и база Огледко · сводка ${wk === 'day' ? 'каждый день' : wk === 'off' ? 'выключена' : 'по понедельникам'} в ${g.review_hour ?? 9}:00 · <span class="dot" style="background:${g.on_ ? 'var(--ok)' : 'var(--mute)'}"></span>${g.on_ ? 'работает' : 'выключен'}</div></div><span class="sp"></span><span class="seg">${seg}</span></div>
  <div class="tabs">${t('work', 'Работа')}${t('weekly', 'Сводки')}${t('search', 'Поиск Google')}${t('rules', 'Правила и модель')}</div><div id="tab"></div>`;
  if (!SN) { $('#tab').innerHTML = '<div class="soon"><span class="spin"></span> Стоян собирает цифры…</div>'; return }
  ({ work: sWork, weekly: sWeekly, search: sSearch, rules: sRules })[STAB]();
}
function sKpi() {
  const ga = SN.ga, sc = SN.sc, db = SN.db || {}, r = db.reg || {};
  const reg = ['broker', 'owner', 'developer'].reduce((a, k) => a + ((r[k] || {}).now || 0), 0), regp = ['broker', 'owner', 'developer'].reduce((a, k) => a + ((r[k] || {}).prev || 0), 0);
  const act = db.active || {};
  return `<div class="g g4" style="margin-bottom:14px">
   <div class="card kp"><span>Посетители</span><b>${ga ? num(ga.users) : '—'}</b>${ga ? chg(ga.users, ga.users_prev) : '<span class="mute" style="font-size:12px">ждём доступ к Google</span>'}</div>
   <div class="card kp"><span>Из поиска Google</span><b>${sc ? num(sc.clicks) : '—'}</b><span class="mute" style="font-size:12px">${sc ? num(sc.impr) + ' показов · данные до ' + sc.to.slice(8, 10) + '.' + sc.to.slice(5, 7) : 'ждём доступ к Google'}</span></div>
   <div class="card kp"><span>Регистрации${ga && ga.users ? ' · из визитов' : ''}</span><b>${reg}${ga && ga.users ? ' · ' + (reg * 100 / ga.users).toFixed(1).replace('.', ',') + '%' : ''}</b>${chg(reg, regp)}</div>
   <div class="card kp"><span>Начали работать</span><b>${act.now || 0} из ${reg}</b><span class="mute" style="font-size:12px">добавили объект, клиента или проект</span></div></div>`;
}
function sWork() {
  const ga = SN.ga, db = SN.db || {}, r = db.reg || {}, rd = db.rada || {};
  const reg = ['broker', 'owner', 'developer'].reduce((a, k) => a + ((r[k] || {}).now || 0), 0);
  const steps = [[ga ? ga.users : null, 'Пришли на сайт'], [ga ? ga.landing_users : null, 'Открыли Pro, Owner или Build'], [rd.chats || 0, 'Говорили с Радой'], [reg, 'Зарегистрировались'], [(db.active || {}).now || 0, 'Начали работать']];
  const mx = Math.max(1, ...steps.map((s) => s[0] || 0));
  let loss = null; for (let i = 1; i < steps.length; i++) { const a = steps[i - 1][0], b = steps[i][0]; if (a && b != null && a > 2 && (!loss || (a - b) / a > loss.p)) loss = { p: (a - b) / a, a, b, i } }
  const fun = `<div class="fun" style="align-items:stretch">${steps.map(([n, l]) => `<div style="display:flex;flex-direction:column;justify-content:flex-end"><i style="height:${n == null ? 4 : Math.max(4, Math.round((n || 0) * 100 / mx))}px;${n == null ? 'opacity:.25' : ''}"></i><b>${n == null ? '—' : num(n)}</b><small style="display:block;min-height:2.9em">${l}</small></div>`).join('')}</div>`;
  const chs = (ga && ga.channels) || [], cmx = Math.max(1, ...chs.map((c) => c.sessions));
  const src = chs.length ? chs.map((c) => `<div><span>${esc(CHN[c.name] || c.name)}</span><em><i style="width:${Math.round(c.sessions * 100 / cmx)}%"></i></em><b>${num(c.sessions)}</b><span class="mute" style="width:auto;font-size:12px">рег. ${c.signups}</span></div>`).join('') : `<p class="mute">${ga ? 'Пока нет визитов за период.' : 'Появится, когда у Стояна будет доступ к Google Analytics.'}</p>`;
  const pages = ga && ga.pages && ga.pages.length ? `<table><tr class="mute" style="font-size:11.5px;text-align:left"><th>Страница входа</th><th>Визиты</th><th>Время</th><th>Вовлечены</th></tr>${ga.pages.map((p) => `<tr style="border-top:1px solid var(--line)"><td style="padding:7px 0">${esc(p.path)}</td><td>${num(p.sessions)}</td><td>${mmss(p.dur)}</td><td>${p.engaged}%</td></tr>`).join('')}</table>` : '<p class="mute">Нет данных за период.</p>';
  const adv = (OV.decisions || []).filter((d) => d.agent === 'stoyan');
  $('#tab').innerHTML = sKpi() + `<div class="g g2"><div class="g">
   <div class="card"><h2>Путь посетителя <span class="tag">Analytics + база</span></h2>${fun}
    <p class="note">${loss ? `Больше всего теряем на шаге «${steps[loss.i][1]}»: <b>${num(loss.a)} → ${num(loss.b)}</b>.` : 'Пока мало данных, чтобы найти, где теряем людей.'}${ga ? '' : ' Первые два шага появятся с доступом к Google.'}</p></div>
   <div class="card src"><h2>Откуда пришли</h2>${src}<p class="note">«рег.» — регистрации из этого источника (считаются у тех, кто принял cookies).</p></div>
   <div class="card"><h2>Страницы</h2>${pages}</div></div>
  <div class="g">
   <div class="card"><h2 style="display:flex;align-items:center">Сводка недели <span class="sp"></span><button class="b sm" data-sweek>Собрать сейчас</button></h2>
    ${SW[0] && SW[0].summary ? `<p style="margin:0 0 6px"><b>${esc(SW[0].summary.headline || '')}</b></p><p class="mute" style="font-size:12px;margin:0 0 6px">${dtm(SW[0].created_at)}</p>` : '<p class="mute" style="margin:0 0 6px">Первая сводка придёт в понедельник в 9:00, в Штаб и в Telegram.</p>'}
    ${adv.length ? adv.map(adviceHtml).join('') : '<p class="mute" style="font-size:13px">Открытых советов нет.</p>'}</div>
   ${sChat()}
   ${sConn()}</div></div>`;
}
function sChat() {
  const chips = ['Что изменилось за неделю?', 'Где теряем людей?', 'Какие статьи нужны?', 'Откуда приходят те, кто начал работать?'];
  return `<div class="card chat"><h2>Спросить Стояна</h2><div class="msgs" id="sm">${SQ.map((m) => `<div class="bub ${m.role === 'ai' ? 'r' : 'v'}">${m.role === 'ai' ? rich(m.text) : esc(m.text)}</div>`).join('') || '<p class="mute" style="font-size:13px">Спроси про цифры своими словами.</p>'}</div>
   <div class="chips">${chips.map((c) => `<span data-sq="${esc(c)}" style="cursor:pointer">${esc(c)}</span>`).join('')}</div>
   <div class="in"><input id="si" placeholder="Спроси про цифры…"><button class="b p" data-ssend>Спросить</button></div></div>`;
}
function sConn() {
  const err = (SN.errors || []).join(' · ');
  const row = (ok, name, tag) => `<div class="rule"><span><span class="dot" style="background:${ok ? 'var(--ok)' : 'var(--warn)'}"></span>${name}</span><span class="tag ${ok ? 'ok' : 'w'}">${tag}</span></div>`;
  return `<div class="card"><h2>Подключения</h2>
   ${row(!!SN.ga, 'Google Analytics · G-EMJB25GF1Q', SN.ga ? 'есть' : SN.google ? 'ошибка' : 'нужен ключ')}
   ${row(!!SN.sc, 'Search Console · ogledko.app', SN.sc ? 'есть' : SN.google ? 'ошибка' : 'нужен ключ')}
   ${row(!!SN.db, 'База Огледко: регистрации, объекты, Рада', SN.db ? 'есть' : 'ошибка')}
   ${err ? `<p class="note" style="color:var(--danger)">${esc(err)}</p>` : ''}
   <p class="note">Цифры обновляются раз в час${SN.cached_at ? ', последний раз ' + dtm(SN.cached_at) : ''}. <a href="#stoyan" data-srefresh>Обновить сейчас</a></p></div>`;
}
function sWeekly() {
  $('#tab').innerHTML = `<div class="g g2"><div class="card"><h2 style="display:flex;align-items:center">Сводки <span class="sp"></span><button class="b sm" data-sweek>Собрать сейчас</button></h2>${SW.length ? SW.map((w) => `<div class="dl"><div class="h"><b>${dtm(w.created_at)}</b></div><p style="margin:0 0 6px"><b>${esc((w.summary || {}).headline || '')}</b></p>${((w.summary || {}).items || []).map((it) => `<p style="margin:4px 0"><b>${esc(it.title)}.</b> <span class="mute">${esc(it.text)}</span></p>`).join('')}</div>`).join('') : '<p class="mute">Сводок ещё не было. Первая придёт в понедельник в 9:00.</p>'}</div>${sChat()}</div>`;
}
function sSearch() {
  const sc = SN.sc;
  const tb = (rows, h) => rows && rows.length ? `<table><tr class="mute" style="font-size:11.5px;text-align:left"><th>${h}</th><th>Показы</th><th>Клики</th><th>Место</th></tr>${rows.map((q) => `<tr style="border-top:1px solid var(--line)"><td style="padding:7px 0;word-break:break-all">${esc(h === 'Страница' ? q.key.replace('https://ogledko.app', '') || '/' : q.key)}</td><td>${num(q.impr)}</td><td>${num(q.clicks)}</td><td>${q.pos > 10 ? `<b class="dn">${String(q.pos).replace('.', ',')}</b>` : String(q.pos).replace('.', ',')}</td></tr>`).join('')}</table>` : '<p class="mute">Google ещё не показал сайт по запросам за этот период. Первые данные обычно появляются через 2–3 дня.</p>';
  $('#tab').innerHTML = sc ? `${sKpi()}<div class="g g2"><div class="card"><h2>Что ищут <span class="tag">Search Console · ${sc.from.slice(8, 10)}.${sc.from.slice(5, 7)}–${sc.to.slice(8, 10)}.${sc.to.slice(5, 7)}</span></h2>${tb(sc.queries, 'Запрос')}<p class="note">Место выше 10 — это вторая страница Google и дальше. Такие запросы — темы для Калины.</p></div><div class="card"><h2>Страницы в поиске</h2>${tb(sc.pages, 'Страница')}</div></div>`
    : `<div class="soon">Поиск Google появится, когда у Стояна будет доступ к Search Console.</div>`;
}
function sRules() {
  const g = OV.agents.find((x) => x.key === 'stoyan') || {}, wk = (g.settings && g.settings.weekly) || 'mon';
  const hours = Array.from({ length: 15 }, (_, i) => i + 7).map((h) => `<option ${h === (g.review_hour ?? 9) ? 'selected' : ''} value="${h}">${h}:00</option>`).join('');
  $('#tab').innerHTML = `<div class="g g2"><div class="card"><h2>Правила</h2>
   <div class="rule"><span>Стоян</span><button class="b sm" data-son>${g.on_ ? 'Выключить' : 'Включить'}</button></div>
   <div class="rule"><span>Что может делать</span><span class="mute">только смотреть и советовать, сайт не меняет</span></div>
   <div class="rule"><span>Сводка</span><span class="seg">${[['mon', 'Каждый пн'], ['day', 'Каждый день'], ['off', 'Выкл.']].map(([k, n]) => `<button class="${wk === k ? 'a' : ''}" data-swk="${k}">${n}</button>`).join('')}</span></div>
   <div class="rule"><span>Время сводки (София)</span><select data-sh>${hours}</select></div>
   <div class="rule"><span>Куда приходит</span><span class="mute">Штаб и Telegram (как твои уведомления)</span></div>
   <div class="rule"><span>Советы другим агентам</span><span class="seg"><button data-sfwd="1" class="${(g.settings || {}).auto_fwd !== false ? 'a' : ''}">Передаёт сам</button><button data-sfwd="0" class="${(g.settings || {}).auto_fwd === false ? 'a' : ''}">Через меня</button></span></div>
   ${limRule(g, 'data-sl')}</div>
   <div class="card"><h2>Модель и расходы</h2>
   <div class="rule"><span>Ответы в чате</span><span>Claude Haiku · меньше $0,01 за ответ</span></div>
   <div class="rule"><span>Недельная сводка</span><span>Claude Sonnet · ~$0,03 за сводку</span></div>
   <div class="rule"><span>Google Analytics и Search Console</span><span>бесплатно</span></div>
   <div class="rule"><span>Этот месяц, Стоян</span><b>${usd(SP('stoyan').month)}</b></div></div></div>`;
}
async function stoyanSend(q) {
  q = (q || $('#si').value || '').trim(); if (!q) return;
  SQ.push({ role: 'user', text: q }); draw(); $('#sm').insertAdjacentHTML('beforeend', '<div class="bub r"><span class="spin"></span></div>');
  try { const j = await API.fn({ action: 'shtab_stoyan_ask', q, days: SDAYS, msgs: SQ.slice(0, -1) }); SQ.push({ role: 'ai', text: j.reply || '…' }) }
  catch (er) { SQ.push({ role: 'ai', text: 'Ошибка: ' + er.message }) }
  draw(); const i = $('#si'); if (i) i.focus();
}
document.addEventListener('click', async (e) => {
  const b = (s) => e.target.closest(s); let x;
  try {
    if (x = b('[data-sdays]')) { SDAYS = +x.dataset.sdays; SN = null; draw(); await loadStoyan(); return draw() }
    if (b('[data-srefresh]')) { e.preventDefault(); SN = null; draw(); await loadStoyan(true); return draw() }
    if (x = b('[data-sq]')) return stoyanSend(x.dataset.sq);
    if (b('[data-ssend]')) return stoyanSend();
    if (x = b('[data-sweek]')) { x.disabled = true; x.innerHTML = '<span class="spin"></span> собираю…'; const r = await API.fn({ action: 'shtab_stoyan_week' }); toast(r.skipped ? 'Сейчас нельзя: ' + r.skipped : 'Сводка готова'); await loadOV(); await loadStoyan(); return draw() }
    if (x = b('[data-fwd]')) {
      const to = x.dataset.to, id = x.dataset.fwd;
      if (to === 'rada') { busy(x, 'Рада думает…'); const r = await API.fn({ action: 'shtab_rada_advice', id }); toast(r.proposals ? `Рада предлагает ${r.proposals} ${r.proposals === 1 ? 'правку' : 'правки'}: смотри «Решить»` : 'Рада: ' + (r.note || 'в ответах менять нечего')); await loadOV(); return draw() }
      if (to === 'kalina') { busy(x, 'Калина пишет задание…'); const r = await API.rpc('shtab_forward', { p_id: id, p_to: to }); if (r && r.article) { try { await API.fn({ action: 'shtab_kalina_brief', id: r.article }); toast('Калина сделала задание: статья ждёт в «Статьях»') } catch (e) { toast('Идея у Калины, задание сделаешь в карточке статьи') } } else toast('Передал Калине'); KA = null; await loadOV(); return draw() }
      await API.rpc('shtab_forward', { p_id: id, p_to: to }); toast('Передал ' + AGN[to]); await loadOV(); return draw()
    }
    if (b('[data-son]')) { const g = OV.agents.find((y) => y.key === 'stoyan'); return saveStoyan({ on_: !g.on_ }) }
    if (x = b('[data-sfwd]')) return saveStoyan({ settings: { auto_fwd: x.dataset.sfwd === '1' } });
    if (x = b('[data-swk]')) { const g = OV.agents.find((y) => y.key === 'stoyan'); return saveStoyan({ settings: { weekly: x.dataset.swk } }) }
  } catch (er) { toast('Ошибка: ' + er.message) }
});
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-sh]')) saveStoyan({ review_hour: +e.target.value }).catch((er) => toast('Ошибка: ' + er.message));
  if (e.target.matches('[data-sl]')) saveStoyan({ daily_usd: Math.max(0.2, Math.min(20, +e.target.value || 1.5)) }).catch((er) => toast('Ошибка: ' + er.message));
  if (e.target.matches('[data-kl]')) saveKalina({ daily_usd: Math.max(0.2, Math.min(20, +e.target.value || 1.5)) }).catch((er) => toast('Ошибка: ' + er.message));
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'si') stoyanSend() });
async function saveStoyan(p) { const r = await API.rpc('shtab_agent_set', { p_key: 'stoyan', p }); const i = OV.agents.findIndex((y) => y.key === 'stoyan'); OV.agents[i] = r; toast('Сохранено'); draw() }

// ---------- Калина: редактор Наръчника (071_kalina.sql) ----------
const KCAT = { prodazhba: 'Продавам имот', pokupka: 'Купувам имот', dokumenti: 'Документи и такси', naem: 'Наем', chuzhdenci: 'За чужденци', pazar: 'Пазар и цени', brokeri: 'За брокери', drugi: 'Други' };
const KST = { idea: 'Идея', brief: 'Задание готово', writing: 'Пишется', review: 'На проверке', wait: 'Ждёт тебя', ready: 'Одобрена', published: 'На портале', dropped: 'Отказались' };
const KCOL = [['Идеи', ['idea']], ['Задание и черновик', ['brief', 'writing']], ['Проверка Калины', ['review']], ['Ждёт тебя', ['wait', 'ready']], ['На портале', ['published']]];
let KA = null, KTAB = 'q', KQ = [], KF = '', KQF = 'new';
const KAUD = { in: 'В Болгарии', abroad: 'Из-за рубежа', both: 'Всем' };
const QSRC = { rada: 'Рада', ask: '«Задайте вопрос»', sc: 'Search Console', paa: 'Google ЛТС' };
const KBASE = { bg: '/voprosy/', ru: '/ru/voprosy/', en: '/en/questions/' };
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sht', ъ: 'a', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const slugOf = (t) => String(t || '').toLowerCase().split('').map((c) => TR[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').split('-').slice(0, 8).join('-').slice(0, 80);
// Где статья на пути «Вопрос → Структура → Голос брокеров → Проверка → Опубликовать»
function kStep(a) {
  if (a.stage === 'published') return 'pub';
  if (['idea', 'brief', 'writing'].includes(a.stage) || !a.has_draft) return 'struct';
  if (!a.v_ok) return 'voice';
  if (a.stage === 'review' || !a.check_) return 'check';
  return 'go';
}
const klang = (l) => `<span class="tag">${String(l || 'bg').toUpperCase()}</span>`;
async function loadKalina() { KA = await API.rpc('shtab_kalina_list') }
function kalina() {
  const g = OV.agents.find((x) => x.key === 'kalina') || {}, it = (KA && KA.items) || [], wait = it.filter((a) => a.stage === 'wait').length;
  const t = (k, n, x) => `<a href="#kalina/${k}" class="${KTAB === k ? 'a' : ''}">${n}${x ? ` <span class="tag r">${x}</span>` : ''}</a>`;
  $('#main').innerHTML = `<div class="hero">${AV('kalina')}<div><h1>Калина</h1><div class="mute">Собирает вопросы покупателей и ведёт статьи до публикации на портале · <span class="dot" style="background:${wait ? 'var(--warn)' : g.on_ ? 'var(--ok)' : 'var(--mute)'}"></span>${wait ? `ждёт тебя: ${wait}` : g.on_ ? 'работает' : 'выключена'}</div></div><span class="sp"></span><button class="b p" data-knew>+ Идея статьи</button></div>
  <div class="tabs">${t('q', 'Вопросы', KA && (KA.questions || []).filter((q) => q.status === 'new').length)}${t('work', 'Статьи')}${t('plan', 'План статей')}${t('rules', 'Правила и модель')}</div><div id="tab"></div>`;
  if (!KA) { $('#tab').innerHTML = '<div class="soon"><span class="spin"></span> Калина собирает план…</div>'; return }
  ({ q: kQuestions, work: kWork, plan: kPlan, rules: kRules })[KTAB]();
}
function kQuestions() {
  const qs = KA.questions || [], it = KA.items.filter((a) => a.stage !== 'dropped'), st = (k) => it.filter((a) => kStep(a) === k);
  const steps = [['Вопрос', `${qs.length} собрано`, qs.filter((q) => q.status === 'new').length], ['Черновик', 'пишет Калина', st('struct').length], ['Голос брокеров', 'ждём ответов', st('voice').length], ['Проверка Калины', 'факты, цены, ссылки', st('check').length], ['Опубликовать', 'твоё «да»', st('go').length]];
  const f = [['new', 'Новые'], ['plan', 'В плане'], ['later', 'Позже'], ['', 'Все']].map(([k, n]) => `<button class="${KQF === k ? 'a' : ''}" data-kqf="${k}">${n}</button>`).join('');
  const rows = qs.filter((q) => !KQF ? q.status !== 'dropped' : q.status === KQF).sort((x, y) => (y.volume || 0) - (x.volume || 0) || y.hits - x.hits);
  const art = (id) => it.find((a) => a.id === id);
  const act = (q) => {
    if (q.status === 'plan') { const a = art(q.article_id); return a ? `<button class="b sm ${kStep(a) === 'go' ? 'p' : ''}" data-kopen="${a.id}">${a.stage === 'published' ? 'На портале' : 'Статья'} · голосов ${a.v_ok || 0}</button>` : '<span class="mute">статья удалена</span>' }
    return `<button class="b p sm" data-kqset="${q.id}" data-st="plan">В план статьи</button>${q.status === 'new' ? `<button class="b sm" data-kqset="${q.id}" data-st="later">Позже</button>` : ''}<button class="b sm" title="Убрать" data-kqset="${q.id}" data-st="dropped">×</button>`;
  };
  const src = (q) => Object.entries(q.src || {}).filter(([, n]) => +n > 0).map(([k, n]) => `<span class="tag ${k === 'rada' ? 'r' : ''}" style="margin:0 4px 4px 0">${QSRC[k] || k} ${n}</span>`).join('');
  $('#tab').innerHTML = `<div class="kpath">${steps.map(([n, sub, c], i) => `<div class="${i === 0 ? 'on' : ''}"><b>${n}${c ? ` <span class="tag r">${c}</span>` : ''}</b><small>${sub}</small></div>`).join('')}</div>
   <div class="card"><div class="tw" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><span class="seg">${f}</span><span class="sp"></span>
    <span class="mute" style="font-size:12px">${KA.q_last ? 'собирала ' + dtm(KA.q_last) : 'ещё не собирала'}${KA.asks ? ` · ждут разбора с портала: ${KA.asks}` : ''} · сама по понедельникам в 7:00</span><button class="b sm" data-kqrun>Собрать вопросы сейчас</button></div>
   <div class="tw"><table class="kq"><tr><th>Вопрос (склеено похожих)</th><th>Кто спрашивает</th><th>Откуда</th><th>Спрос</th><th></th></tr>
   ${rows.map((q) => `<tr><td><b>${esc(q.text)}</b>${(q.variants || []).length ? `<small>+${q.variants.length} похожих: ${(q.variants || []).slice(0, 2).map((v) => '«' + esc(v) + '»').join(', ')}</small>` : ''}</td>
     <td>${KAUD[q.aud] || ''}${(q.countries || []).length ? ' · ' + q.countries.map((c) => esc(String(c).toUpperCase())).join(', ') : ''}<br><span class="tag" style="margin:4px 0 0">${[...new Set([q.lang, ...(q.langs || [])])].map((l) => String(l).toUpperCase()).join(' · ')}</span></td>
     <td>${src(q)}</td><td>${q.volume == null ? '<span class="mute">не проверен</span>' : `<b>${num(q.volume)}</b> в месяц`}${(q.src || {}).kw ? `<br><span class="mute" style="font-size:12px">«${esc(q.src.kw)}»</span>` : ''}</td><td class="acts">${act(q)}</td></tr>`).join('') || `<tr><td colspan="5"><div class="empty">${qs.length ? 'Здесь пусто.' : 'Вопросов пока нет. Калина собирает их каждое утро из разговоров Рады на портале, поля «Задайте вопрос» на /voprosy/ и запросов Search Console.'}</div></td></tr>`}</table></div>
   <p class="note">Похожие вопросы склеиваются в один. Статья появляется на портале, только когда в ней есть хотя бы один голос брокера и проверка Калины без пунктов «исправить».</p></div>`;
}
function kItem(a) {
  const sub = a.stage === 'wait' && a.check_ ? `${a.check_.bad ? `исправить ${a.check_.bad}` : 'готово'}${a.check_.warn ? ` · улучшить ${a.check_.warn}` : ''}` : a.stage === 'published' ? 'на портале' : a.has_draft && !a.v_ok ? 'ждёт голоса брокера' : [a.volume ? num(a.volume) + ' поисков/мес' : '', a.source === 'stoyan' ? 'от Стояна' : a.source === 'translation' ? 'перевод' : ''].filter(Boolean).join(' · ') || KCAT[a.category];
  return `<div class="it ${a.stage === 'wait' ? 'on' : ''}" data-kopen="${a.id}"><b>${esc(a.title)}</b><small>${a.lang !== 'bg' ? a.lang.toUpperCase() + ' · ' : ''}${esc(sub)}</small></div>`;
}
function kWork() {
  const it = KA.items.filter((a) => a.stage !== 'dropped'), by = (st) => it.filter((a) => st.includes(a.stage));
  const pub = by(['published']).length, work = by(['brief', 'writing', 'review', 'wait', 'ready']).length, wait = by(['wait']);
  const kb = KCOL.map(([n, st]) => { const xs = by(st); return `<div class="col ${st.includes('wait') && xs.length ? 'w' : ''}"><h3>${n} <em>${xs.length}</em></h3>${xs.slice(0, 6).map(kItem).join('') || '<div class="mute" style="font-size:12px;padding:4px 0">пусто</div>'}${xs.length > 6 ? `<a class="mute" style="font-size:12px" href="#kalina/plan">ещё ${xs.length - 6}…</a>` : ''}</div>` }).join('');
  const sc = KA.sc, have = new Set(it.map((a) => String(a.query || '').toLowerCase()).filter(Boolean));
  const covered = (k) => { k = String(k).toLowerCase(); return [...have].some((h) => k.includes(h) || h.includes(k)) };
  const topics = sc && sc.queries ? sc.queries.filter((q) => q.pos > 8 && q.impr >= 20 && !covered(q.key)).slice(0, 4) : [];
  const fromSt = (OV.decisions || []).filter((d) => d.agent === 'kalina' && d.payload && d.payload.from === 'stoyan');
  $('#tab').innerHTML = `<div class="g g4" style="margin-bottom:14px">
    <div class="card kp"><span>На сайте</span><b>${pub}</b><span class="mute" style="font-size:12px">${pub ? 'статей опубликовано' : 'первая статья впереди'}</span></div>
    <div class="card kp"><span>В работе</span><b>${work}</b><span class="mute" style="font-size:12px">${by(['writing']).length} пишутся · ${by(['review']).length} на проверке</span></div>
    <div class="card kp"><span>Ждёт тебя</span><b>${wait.length}</b><span class="mute" style="font-size:12px">${by(['ready']).length} к выкладке</span></div>
    <div class="card kp"><span>Идей в запасе</span><b>${by(['idea']).length}</b><span class="mute" style="font-size:12px">темп: ${((OV.agents.find((x) => x.key === 'kalina') || {}).settings || {}).pace || 2} в неделю</span></div></div>
   <div class="card" style="margin-bottom:14px"><h2 style="display:flex;align-items:center;flex-wrap:wrap;gap:6px">Путь статьи <span class="sp"></span><span class="mute" style="font-size:12px;font-weight:600">черновик пишет Калина, голос добавляют брокеры</span></h2><div class="kb">${kb}</div></div>
   <div class="g g2"><div class="g">
    <div class="card"><h2>Ждёт тебя ${wait.length ? `<span class="tag r">${wait.length}</span>` : ''}</h2>${wait.length ? wait.map(kWaitHtml).join('') : '<div class="empty">Сейчас ничего. Когда Калина проверит статью, она появится здесь.</div>'}</div>
    <div class="card"><h2>Темы от Стояна</h2>
     ${fromSt.map(decisionHtml).join('')}
     ${topics.map((q) => `<div class="dec">${AV('stoyan')}<div class="t"><b>«${esc(q.key)}»: ${num(q.impr)} показов, место ${String(q.pos).replace('.', ',')}</b><p>Google показывает нас, но кликов мало (${num(q.clicks)}). Под этот запрос нужна статья.</p><div class="acts"><button class="b p sm" data-ktopic="${esc(q.key)}" data-kimpr="${q.impr}" data-kpos="${q.pos}">В идеи</button></div></div></div>`).join('')}
     ${!fromSt.length && !topics.length ? `<div class="empty">${sc ? 'Новых тем из поиска нет.' : 'Появятся, когда у Стояна будут данные Search Console.'} Советы Стояна «Передать Калине» тоже приходят сюда.</div>` : ''}</div>
   </div><div class="g">${kChat()}
    <div class="card"><h2>Проверка перед публикацией</h2>
     <div class="rule"><span>Факты и суммы</span><span class="mute">у каждой цифры источник (закон, тариф, НАП)</span></div>
     <div class="rule"><span>Цены Огледко</span><span class="mute">не называть, только «ранний доступ»</span></div>
     <div class="rule"><span>Для Google</span><span class="mute">заголовок до 65 знаков, описание до 155, ответ в начале</span></div>
     <div class="rule"><span>Для ИИ-поиска</span><span class="mute">FAQ, таблицы, дата, кто проверил</span></div>
     <div class="rule"><span>Деньги и право</span><span class="mute">просить проверку брокером или юристом</span></div></div>
   </div></div>`;
}
function kChecks(c, max) {
  if (!c) return '';
  const items = (c.items || []).filter((x) => x.level !== 'ok' || !max).slice(0, max || 99);
  return `<div class="chk">${items.map((x) => `<span class="${x.level === 'ok' ? 'ok' : x.level === 'bad' ? 'bad' : 'w'}" title="${esc(x.note)}">${x.level === 'ok' ? '✓' : '!'} ${esc(x.label)}</span>`).join('')}</div>`;
}
function kWaitHtml(a) {
  const c = a.check_ || {};
  return `<div class="dec">${AV('kalina')}<div class="t"><b>«${esc(a.title)}»</b> ${klang(a.lang)}<p>${esc(c.summary || 'Проверено.')} ${a.words ? `${num(a.words)} слов.` : ''}</p>${kChecks(c, 6)}
   <p class="mute" style="font-size:12px;margin:4px 0 0">Голосов брокеров: ${a.v_ok || 0}${a.v_wait ? `, ждут тебя ${a.v_wait}` : ''}</p>
   <div class="acts"><button class="b p sm" data-kopen="${a.id}">${a.v_ok ? 'Опубликовать…' : 'Добавить голос…'}</button><button class="b sm" data-kback="${a.id}">Вернуть с замечанием</button></div></div></div>`;
}
function kChat() {
  const chips = ['Что писать дальше?', 'Какие темы ищут иностранцы?', 'Что сейчас в работе?', 'Какая статья приведёт брокеров?'];
  return `<div class="card chat"><h2>Спросить Калину</h2><div class="msgs" id="km">${KQ.map((m) => `<div class="bub ${m.role === 'ai' ? 'r' : 'v'}">${m.role === 'ai' ? rich(m.text) : esc(m.text)}</div>`).join('') || '<p class="mute" style="font-size:13px">Спроси про темы и статьи своими словами.</p>'}</div>
   <div class="chips">${chips.map((c) => `<span data-kq="${esc(c)}" style="cursor:pointer">${esc(c)}</span>`).join('')}</div>
   <div class="in"><input id="ki" placeholder="Спроси про статьи…"><button class="b p" data-ksend>Спросить</button></div></div>`;
}
function kPlan() {
  const it = KA.items.filter((a) => !KF || a.stage === KF);
  const f = [['', 'Все'], ...Object.entries(KST)].map(([k, n]) => `<button class="${KF === k ? 'a' : ''}" data-kf="${k}">${n}</button>`).join('');
  $('#tab').innerHTML = `<div class="card"><div class="tw" style="margin-bottom:10px"><span class="seg">${f}</span></div><div class="tw"><table><tr><th>Статья</th><th>Язык</th><th>Рубрика</th><th>Запрос</th><th>Поисков</th><th>Этап</th><th>Изменена</th></tr>
   ${it.map((a) => `<tr data-kopen="${a.id}" style="cursor:pointer"><td><b>${esc(a.title)}</b></td><td>${a.lang.toUpperCase()}</td><td>${esc(KCAT[a.category] || a.category)}</td><td class="mute">${esc(a.query || '—')}</td><td>${a.volume ? num(a.volume) : '—'}</td><td><span class="tag ${a.stage === 'wait' ? 'r' : a.stage === 'published' ? 'ok' : ''}" style="margin:0">${KST[a.stage]}</span></td><td class="mute">${dtm(a.updated_at)}</td></tr>`).join('') || '<tr><td colspan="7" class="mute">Пусто.</td></tr>'}</table></div></div>`;
}
// Официальные источники Калины: тот же список в функции telegram (K_SRC), менять вместе. settings.sources = { off, add }
const KSRC = [['Налоги', [['nra.bg', 'НАП'], ['minfin.bg', 'Минфин'], ['sofia.bg', 'Община София'], ['varna.bg', 'Община Варна'], ['burgas.bg', 'Община Бургас'], ['plovdiv.bg', 'Община Пловдив']]],
  ['Цены и статистика', [['nsi.bg', 'НСИ'], ['bnb.bg', 'БНБ'], ['ec.europa.eu', 'Евростат']]],
  ['Сделки', [['registryagency.bg', 'Агентство по вписванията'], ['cadastre.bg', 'Кадастр'], ['notary-chamber.bg', 'Нотариальная палата']]],
  ['Законы', [['dv.parliament.bg', 'Държавен вестник'], ['lex.bg', 'lex.bg']]],
  ['Иностранцы', [['mvr.bg', 'МВР'], ['mfa.bg', 'МИД'], ['nssi.bg', 'НОИ'], ['nhif.bg', 'НЗОК']]],
  ['Климат', [['meteo.bg', 'НИМХ']]]];
const kSrcSet = () => { const s = ((OV.agents.find((x) => x.key === 'kalina') || {}).settings || {}).sources || {}; return { off: s.off || [], add: s.add || [] } };
const kDom = (v) => { const d = String(v || '').toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/?#:].*$/, ''); return /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(d) ? d : '' };
function kSrcCard() {
  const st = kSrcSet(), chip = ([d, n]) => { const on = !st.off.includes(d); return `<button class="b sm" data-ksrc="${esc(d)}" title="${esc(d)}" style="${on ? 'border-color:var(--ok);color:var(--ok)' : 'opacity:.55;text-decoration:line-through'}">${on ? '✓ ' : ''}${esc(n)}</button>` };
  return `<div class="card" style="margin-top:14px"><h2>Официальные источники</h2><p class="mute" style="margin:0 0 6px;font-size:13px">Налоги, таксы, законы и статистику Калина берёт с этих сайтов и ставит на них ссылку. Чего на них нет, помечает «(проверить)». Нажми на сайт, чтобы выключить или включить.</p>
   ${[...KSRC, ...(st.add.length ? [['Добавлены тобой', st.add.map((d) => [d, d])]] : [])].map(([t, xs]) => `<div class="rule"><span style="flex:0 0 150px">${t}</span><span style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end">${xs.map((x) => chip(x) + (t === 'Добавлены тобой' ? `<button class="b sm" data-ksrcdel="${esc(x[0])}" aria-label="Убрать ${esc(x[0])}">×</button>` : '')).join('')}</span></div>`).join('')}
   <div class="row" style="margin-top:12px;align-items:flex-end"><label style="flex:1">Добавить сайт<input id="ksrcn" placeholder="например, mrrb.bg"></label><button class="b" data-ksrcadd>Добавить</button></div></div>`;
}
function kFactsHtml(a) {
  const f = (a.brief || {}).facts, al = (a.brief || {}).align; if (!f) return '';
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch (_) { return '' } }, safe = (u) => /^https?:\/\//.test(u || '') ? esc(u) : '#';
  return `<details class="card" style="margin:10px 0"${al && al.edits && al.edits.length ? ' open' : ''}><summary><b>Официальные источники</b> <span class="mute" style="font-size:12px">${(f.items || []).length ? `фактов: ${f.items.length}, собраны ${dtm(f.at)}` : 'на государственных сайтах ничего не нашлось'}</span></summary>
   ${al && al.edits && al.edits.length ? `<p style="margin:10px 0 4px"><b>Исправлено в тексте: ${al.edits.length}</b></p>${al.edits.map((e) => `<div class="rule" style="display:block"><div>${esc(e.why)}</div><div class="mute" style="font-size:12.5px"><s>${esc(e.old)}</s></div><div style="font-size:13px">${esc(e.new)}</div></div>`).join('')}` : ''}
   ${(f.items || []).map((x) => `<div class="rule" style="display:block"><div style="font-size:13.5px">${esc(x.fact)}</div><a href="${safe(x.url)}" target="_blank" rel="noopener" style="font-size:12px">${esc(x.src || host(x.url))} · ${esc(host(x.url))}</a></div>`).join('')}</details>`;
}
function kRules() {
  const g = OV.agents.find((x) => x.key === 'kalina') || {}, s = g.settings || {};
  const seg = (key, opts, cur) => `<span class="seg">${opts.map(([k, n]) => `<button class="${String(cur) === String(k) ? 'a' : ''}" data-kset="${key}" data-v="${k}">${n}</button>`).join('')}</span>`;
  $('#tab').innerHTML = `<div class="g g2"><div class="card"><h2>Правила</h2>
   <div class="rule"><span>Калина</span><button class="b sm" data-kon>${g.on_ ? 'Выключить' : 'Включить'}</button></div>
   <div class="rule"><span>Публикация</span><span class="mute">только после твоего «Опубликовать»</span></div>
   <div class="rule"><span>Вопросы покупателей</span><span class="mute">раз в неделю, в понедельник в 7:00: Google «Люди также спрашивают», Рада на портале, «Задайте вопрос», Search Console</span></div>
   <div class="rule"><span>Брать вопросы от</span>${seg('min_vol', [[50, '50'], [100, '100'], [300, '300'], [1000, '1 000']], s.min_vol ?? 100)}</div>
   <div class="rule"><span></span><span class="mute">сколько раз в месяц ищут в Google. Что ищут реже, уходит в «Позже»</span></div>
   <div class="rule"><span>Автопилот статей</span>${seg('auto', [[0, 'Выкл.'], [1, '1 в день'], [2, '2 в день'], [3, '3 в день']], s.auto ?? 1)}</div>
   <div class="rule"><span>Что делает сама</span><span class="mute">берёт вопрос с самым большим спросом, собирает факты на государственных сайтах, пишет задание и черновик, проверяет «(проверить)» в Google, просит голос у брокеров в Telegram (раз в день, 10:00–20:00)</span></div>
   <div class="rule"><span>Картинки</span>${seg('img', [['true', 'Сама'], ['false', 'Только по кнопке']], s.img === false ? 'false' : 'true')}</div>
   <div class="rule"><span></span><span class="mute">обложка и до 2 фото по смыслу разделов, Google Nano Banana, ~$0,05 за картинку. Без текста и узнаваемых лиц</span></div>
   <div class="rule"><span>Стиль</span><span class="mute">информационный, по книге «Пиши, сокращай»: факты вместо оценок, без воды и канцелярита, короткие абзацы, ответ сначала</span></div>
   <div class="rule"><span>Языки</span><span>BG сначала, RU и EN переводом</span></div>
   <div class="rule"><span>Как статья попадает на сайт</span><span class="mute">«Опубликовать» — и статья сразу на портале /voprosy/. Только с голосом брокера и проверкой без «исправить»</span></div>
   ${limRule(g, 'data-kl')}
   <p class="note">На автопилоте Калина сама ведёт статью от вопроса до «Ждёт тебя»: задание, черновик (~$0,07), проверка спорных цифр в Google (~$0,02) и просьба к брокерам о голосе. Что не подтвердилось, остаётся с пометкой «(проверить)», и с ней статью не опубликовать. Публикуешь всегда ты.</p></div>
   <div class="card"><h2>Модель и расходы</h2>
   <div class="rule"><span>Чат</span><span>Claude Haiku · меньше $0,01 за ответ</span></div>
   <div class="rule"><span>Задание и проверка</span><span>Claude Sonnet · ~$0,03–0,06 за статью</span></div>
   <div class="rule"><span>Факты с официальных сайтов</span><span>Serper, Firecrawl, Sonnet · ~$0,10–0,15 за статью</span></div>
   <div class="rule"><span>Сбор вопросов</span><span>Claude Sonnet · ~$0,05 в неделю, спрос из Google Ads $0,09 в неделю</span></div>
   <div class="rule"><span>Картинки</span><span>Google Nano Banana · ~$0,10–0,20 за статью</span></div>
   <div class="rule"><span>Перевод BG → RU/EN</span><span>Claude Sonnet · ~$0,10–0,15 за статью</span></div>
   <div class="rule"><span>Поисковики</span><span class="mute">после публикации сразу сообщает Bing и Яндексу (IndexNow); Google находит по карте сайта</span></div>
   <div class="rule"><span>Сами тексты</span><span class="mute">черновик Калины, Sonnet</span></div>
   <div class="rule"><span>Этот месяц, Калина</span><b>${usd(KA.month)}</b></div></div></div>${kSrcCard()}`;
}
function briefMd(a) {
  const b = a.brief || {}, L = (xs) => (xs || []).map((x) => '- ' + x).join('\n');
  const V = (b.voice_asks || []).map((x) => `- после «${x.section}»: > [!GOLOS] ${x.ask}`).join('\n');
  return `# Задание: ответ на вопрос покупателей (портал Огледко, ${KBASE[a.lang] || '/voprosy/'})\n\nВопрос: ${b.title || a.title}\nЯзык: ${a.lang.toUpperCase()} · Рубрика: ${a.category} (${KCAT[a.category] || ''}) · Для кого: ${KAUD[b.audience || a.audience] || 'всем'}\nКак ещё спрашивают: ${(b.also || []).join(', ')}\nОбъём: ~${b.words || 1200} слов\n\nКороткий ответ (поле short, 2–3 предложения) должен сказать: ${b.answer_first || ''}\n\nРазделы:\n${L(b.outline)}\n\nМеста для голоса брокера (строки-подсказки, на сайте скрыты; слова брокеров НЕ придумывать):\n${V || '- после 2–3 разделов: > [!GOLOS] что спросить у брокера'}\n\nОбязательно:\n${L(b.must)}\n\nНельзя:\n${L(b.must_not)}\n- называть цены и тарифы Огледко\n- придумывать цитаты, имена и случаи брокеров\n\nСсылки на Огледко:\n${L(b.links)}\n\nFAQ:\n${L(b.faq)}\n\nПроверить по источникам:\n${L(b.sources)}\n\nФормат: Markdown целиком, шапка --- с полями title, description, short, category, audience, tags, translation, sources, faq. Без «# » в тексте.`;
}
function kVoicesHtml(a) {
  const vs = a._voices || [], secs = ['', ...((a.draft_md || '').match(/^##\s+(.+)$/gm) || []).map((h) => h.replace(/^##\s+/, '').trim())];
  const VS = { ok: ['на сайте', 'ok'], sent: ['ждёт тебя', 'r'], draft: ['черновик', ''], hidden: ['скрыт', ''] };
  return `<div class="card" style="margin:10px 0"><b>Голос брокеров</b> <span class="mute" style="font-size:12px">без хотя бы одного голоса статья не выходит</span>
   ${vs.map((v) => `<div class="rule" style="align-items:flex-start"><span style="flex:1"><b>${esc((v.b && v.b.name) || v.name || 'Брокер')}</b> <span class="tag ${(VS[v.status] || [])[1] || ''}">${(VS[v.status] || [v.status])[0]}</span> <span class="mute" style="font-size:12px">${v.kind === 'case' ? 'случай из практики' : 'голос'} · ${esc(v.section || 'после короткого ответа')}</span><br><span style="font-size:13px">${esc(v.body)}</span></span>
     <span class="row" style="flex:0 0 auto">${v.status !== 'ok' ? `<button class="b sm p" data-kvst="${v.id}" data-st="ok">Принять</button>` : ''}${v.status !== 'hidden' ? `<button class="b sm" data-kvst="${v.id}" data-st="hidden">Скрыть</button>` : ''}</span></div>`).join('') || '<p class="mute" style="font-size:13px;margin:6px 0">Пока нет. Брокеры будут добавлять голос во вкладке «Глас» в Pro. Сейчас можно вписать слова брокера здесь, с его согласия.</p>'}
   <div class="kv-add">
    <div class="row" style="align-items:center;margin:4px 0 8px"><b style="font-size:14px">Добавить голос</b><span class="seg"><button class="${KV.me ? 'a' : ''}" data-kvme="1">От себя</button><button class="${KV.me ? '' : 'a'}" data-kvme="0">Со слов брокера</button></span>${KV.me ? '<span class="mute" style="font-size:12px">под твоим профилем брокера: имя, фото, ссылка на страницу</span>' : ''}</div>
    <div class="row">${KV.me ? '' : '<label style="flex:1">Кто говорит<input id="kvn" placeholder="Мария Георгиева, брокер, Варна"></label>'}<label style="flex:1">После раздела<select id="kvs">${secs.map((h) => `<option value="${esc(h)}">${esc(h || 'после короткого ответа')}</option>`).join('')}</select></label><label style="flex:0 0 150px">Вид<select id="kvk"><option value="voice">Голос</option><option value="case">Случай из практики</option></select></label></div>
    <p class="mute" id="kvhint" style="font-size:12.5px;margin:2px 0 6px">${esc(kvHint(a, secs[0]) ? 'Калина спрашивает: ' + kvHint(a, secs[0]) : '')}</p>
    <label>${KV.me ? 'Твои слова' : 'Слова брокера'} (20–1500 знаков): надиктуй или напиши<textarea id="kvb" style="min-height:90px" placeholder="Как это бывает на практике, частые ошибки покупателей, случай из работы (без имён клиентов и точных сумм)"></textarea></label>
    <div class="row">${(window.SpeechRecognition || window.webkitSpeechRecognition) ? `<button class="b sm" data-kvmic>${KV.rec ? '■ Остановить' : '🎤 Надиктовать'}</button>` : '<span class="mute" style="font-size:12px">микрофон работает в Chrome и Safari</span>'}<button class="b sm" data-kvtidy>Причесать текст</button><span class="sp"></span><button class="b p sm" data-kvadd="${a.id}">Добавить голос</button></div></div></div>`;
}
// Подсказка Калины «> [!GOLOS] …» для раздела (где её строка стоит внутри раздела)
function kvHint(a, sec) {
  const md = a.draft_md || ''; let cur = '', out = '';
  for (const l of md.split('\n')) { const h = /^##\s+(.+)$/.exec(l); if (h) { cur = h[1].trim(); continue } const g = /^>\s*\[!GOLOS\]\s*(.+)$/i.exec(l); if (g && cur === (sec || '') && !out) out = g[1].trim() }
  return out;
}
const KV = { me: true, rec: null };
// Статья уже на сайте и голоса изменились → сообщаем поисковикам (IndexNow), что страница обновилась
const kPing = () => { const a = window._KCUR; if (a && a.stage === 'published') API.fn({ action: 'shtab_indexnow', id: a.id }).catch(() => {}) };
function kvMic(btn) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
  if (KV.rec) { try { KV.rec.stop() } catch (_) {} return }
  const ta = document.getElementById('kvb'), a = window._KCUR || {}; if (!ta) return;
  const r = new SR(); r.lang = ({ ru: 'ru-RU', en: 'en-US' })[a.lang] || 'bg-BG'; r.continuous = true; r.interimResults = true;
  const base = ta.value ? ta.value.replace(/\s*$/, ' ') : ''; let fin = '';
  r.onresult = (ev) => { let im = ''; for (let i = ev.resultIndex; i < ev.results.length; i++) { const x = ev.results[i]; if (x.isFinal) fin += x[0].transcript + ' '; else im += x[0].transcript } ta.value = (base + fin + im).trimStart().slice(0, 1500) };
  r.onerror = (ev) => { if (ev.error === 'not-allowed') toast('Разреши микрофон в браузере') };
  r.onend = () => { KV.rec = null; ta.value = (base + fin).trim() || ta.value; btn.textContent = '🎤 Надиктовать' };
  KV.rec = r; try { r.start(); btn.textContent = '■ Остановить' } catch (_) { KV.rec = null }
}
// Предпросмотр: статья в настоящем шаблоне портала (api/q.js ?preview=1); «Опубликовать» открывается только после просмотра этой версии текста
const kHash = (t) => { let h = 5381; t = String(t || ''); for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length };
const kSeen = (a) => { try { return !!a.draft_md && sessionStorage['kseen:' + a.id] === kHash(a.draft_md) } catch (_) { return false } };
const OGI_EYE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-right:6px" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><path d="M12 9l3 3-3 3-3-3z"/></svg>';
const kPrevBtn = (a) => a.draft_md ? `<button class="b${kSeen(a) ? '' : ' p'}" data-kprev="${a.id}">${OGI_EYE}Посмотреть как на сайте</button>${a.stage !== 'published' ? `<button class="b" data-kstyle="${a.id}" title="Убрать воду, оценки и канцелярит, не трогая факты">Почистить по стилю</button>` : ''}${a.stage !== 'published' ? `<button class="b" data-kimg="${a.id}"${/^image:/m.test(a.draft_md) ? ' data-force="1"' : ''}>${/^image:/m.test(a.draft_md) ? 'Переделать картинки' : 'Сделать картинки'}</button>` : ''}` : '';
const kPubBtn = (a) => kSeen(a) ? `<button class="b p" data-kpubq="${a.id}">Опубликовать на портале</button>` : `<button class="b" data-kpubq="${a.id}" disabled title="Сначала посмотри статью">Опубликовать на портале</button><span class="mute" style="font-size:12px" data-kpubh>сначала посмотри, как статья выглядит</span>`;
const kPvClose = () => { const o = document.getElementById('kpv'); if (o) o.parentNode.removeChild(o) };
async function kPreview(a) {
  const v = (id) => { const el = document.getElementById(id); return el ? el.value : '' };
  const md = v('kmd') || a.draft_md || '', saved = md === (a.draft_md || '');
  const voices = (a._voices || []).filter((x) => x.status === 'ok'), waitV = (a._voices || []).filter((x) => x.status === 'sent' || x.status === 'draft').length;
  const r = await fetch('/api/q?preview=1', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ md, lang: v('kl') || a.lang, title: v('kt') || a.title, slug: v('ksl') || a.slug, audience: v('kau') || a.audience, category: v('kc') || a.category, voices }) });
  const j = await r.json().catch(() => ({})); if (!r.ok || !j.html) throw new Error(j.error || ('preview ' + r.status));
  const imgs = (md.match(/!\[[^\]]*\]\(/g) || []).length, tbls = (md.match(/^\s*\|?\s*:?-{3,}\s*\|/gm) || []).length;
  const canPub = saved && (a.stage === 'wait' || a.stage === 'ready');
  const note = [voices.length ? `голосов брокеров: ${voices.length}` : 'голосов брокеров пока нет, без них статья не выйдет', waitV ? `ещё ${waitV} ждут принятия` : '', `картинок: ${imgs}`, `таблиц: ${tbls}`, saved ? '' : 'текст изменён и не сохранён: сохрани, чтобы опубликовать'].filter(Boolean).join(' · ');
  if (saved) try { sessionStorage['kseen:' + a.id] = kHash(md) } catch (_) {}
  kPvClose();
  const ov = document.createElement('div'); ov.id = 'kpv';
  ov.innerHTML = `<div class="kpv-bar"><b>Предпросмотр</b><span class="mute">так статья будет выглядеть на ogledko.app · ${esc(note)}</span><span class="sp"></span>
   <span class="seg"><button class="a" data-kpvw="100%">Компьютер</button><button data-kpvw="390px">Телефон</button></span>
   ${canPub ? `<button class="b p" data-kpubq="${a.id}" ${voices.length ? '' : 'disabled title="Нужен хотя бы один принятый голос брокера"'}>Опубликовать на портале</button>` : ''}<button class="b" data-kpvx>Закрыть</button></div>
   <div class="kpv-wrap"><iframe sandbox="allow-popups allow-popups-to-escape-sandbox" title="Предпросмотр статьи"></iframe></div>`;
  document.body.appendChild(ov);
  ov.querySelector('iframe').srcdoc = j.html.replace('<head>', '<head><base href="' + location.origin + '/" target="_blank">');
  if (saved) {
    document.querySelectorAll('#mdl [data-kpubq]').forEach((x) => { x.disabled = false; x.removeAttribute('title'); x.classList.add('p') });
    document.querySelectorAll('#mdl [data-kpubh]').forEach((x) => { x.style.display = 'none' });
    document.querySelectorAll('#mdl [data-kprev]').forEach((x) => x.classList.remove('p'));
  }
}
async function kOpen(id) {
  const a = await API.rpc('shtab_kalina_get', { p_id: id }); if (!a) return toast('Не найдено');
  const c = a.check_, b = a.brief;
  const opt = (o, cur) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${n}</option>`).join('');
  const acts = {
    idea: `<button class="b p" data-kbrief="${a.id}">Сделать задание для SEO GEO</button>`,
    brief: `<button class="b p" data-kwrite="${a.id}">Написать статью</button><button class="b" data-kbrief="${a.id}">Переделать задание</button><button class="b" data-kcopy="${a.id}">Скопировать для SEO GEO</button><button class="b" data-kst="${a.id}" data-to="writing">Отправил в SEO GEO</button>`,
    writing: `<button class="b p" data-kwrite="${a.id}">Пусть напишет Калина</button><span class="mute" style="font-size:13px">Или вставь текст от SEO GEO ниже и нажми «Сохранить текст».</span>`,
    review: `<button class="b p" data-kcheck="${a.id}">Проверить</button>${kPrevBtn(a)}<button class="b" data-ksrcs="${a.id}">Сверить с официальными</button>`,
    wait: `${kPrevBtn(a)}${kPubBtn(a)}<button class="b" data-kback="${a.id}">Вернуть с замечанием</button><button class="b" data-kcheck="${a.id}">Проверить ещё раз</button><button class="b" data-ksrcs="${a.id}">Сверить с официальными</button>`,
    ready: `${kPrevBtn(a)}${kPubBtn(a)}<button class="b" data-kcheck="${a.id}">Проверить ещё раз</button><button class="b" data-ksrcs="${a.id}">Сверить с официальными</button>`,
    published: `${kPrevBtn(a)}${a.url ? `<a class="b p" href="${esc(a.url)}" target="_blank" rel="noopener">Открыть на портале</a>` : ''}<button class="b" data-kunpub="${a.id}">Снять с сайта</button>`,
    dropped: `<button class="b" data-kst="${a.id}" data-to="idea">Вернуть в идеи</button>`,
  }[a.stage] || '';
  window._KCUR = a;
  a._voices = a.draft_md ? await API.rpc('shtab_qa_voices', { p_article: a.id }).catch(() => []) : [];
  modal(`<h3>${esc(a.title)}</h3><div class="row" style="margin-bottom:8px"><span class="tag r" style="margin:0">${KST[a.stage]}</span>${klang(a.lang)}<span class="mute" style="font-size:12px">${esc(KCAT[a.category] || '')}</span></div>
   <div class="row" style="margin:10px 0">${acts}</div>
   ${a.draft_md ? kVoicesHtml(a) : ''}
   ${c ? `<div class="card" style="margin:10px 0"><b>Проверка Калины</b> <span class="mute" style="font-size:12px">${dtm(c.at)}</span><p style="margin:6px 0">${esc(c.summary || '')}</p>${(c.items || []).map((x) => `<div class="rule"><span><b class="${x.level === 'ok' ? 'up' : x.level === 'bad' ? 'dn' : ''}">${x.level === 'ok' ? '✓' : '!'}</b> ${esc(x.label)}</span><span class="mute" style="text-align:right;max-width:60%">${esc(x.note)}</span></div>`).join('')}</div>` : ''}
   ${kFactsHtml(a)}
   ${b ? `<details ${a.stage === 'brief' ? 'open' : ''} style="margin:10px 0"><summary><b>Задание</b></summary><pre style="white-space:pre-wrap;font:500 12.5px/1.5 Manrope;background:var(--surface-2);padding:10px;border-radius:10px">${esc(briefMd(a))}</pre></details>` : ''}
   <label>Название (вопрос, как его задают люди)<input id="kt" value="${esc(a.title)}"></label>
   <div class="row"><label style="flex:2">Адрес на портале · ogledko.app${KBASE[a.lang] || '/voprosy/'}<input id="ksl" value="${esc(a.slug || slugOf((a.draft_md && (/^title:\s*"?([^"\n]+)/m.exec(a.draft_md) || [])[1]) || a.title))}" ${a.stage === 'published' ? 'readonly' : ''}></label><label style="flex:1">Для кого<select id="kau">${opt(KAUD, a.audience || 'both')}</select></label></div>
   <div class="row"><label style="flex:1">Язык<select id="kl">${opt({ bg: 'Български', ru: 'Русский', en: 'English' }, a.lang)}</select></label><label style="flex:1">Рубрика<select id="kc">${opt(KCAT, a.category)}</select></label></div>
   <div class="row"><label style="flex:2">Главный запрос<input id="kqq" value="${esc(a.query)}"></label><label style="flex:1">Поисков/мес<input id="kv" type="number" value="${a.volume ?? ''}"></label></div>
   <label>Заметки<textarea id="kn" style="min-height:60px">${esc(a.notes)}</textarea></label>
   <label>Текст статьи (Markdown целиком, с шапкой ---)<textarea id="kmd" style="min-height:${a.draft_md ? 260 : 110}px;font:500 12.5px/1.45 ui-monospace,monospace" placeholder="---&#10;title: &quot;…&quot;&#10;description: &quot;…&quot;&#10;date: 2026-12-20&#10;category: dokumenti&#10;---&#10;&#10;Текст…">${esc(a.draft_md || '')}</textarea></label>
   <div class="row" style="margin-top:12px"><button class="b p" data-ksave="${a.id}">Сохранить${a.draft_md ? '' : ' текст'}</button>${a.draft_md ? ['bg', 'ru', 'en'].filter((l) => l !== a.lang).map((l) => `<button class="b" data-ktr="${a.id}" data-l="${l}">Перевести на ${l.toUpperCase()}</button>`).join('') : ''}<span class="sp"></span>${a.stage !== 'dropped' ? `<button class="b" data-kst="${a.id}" data-to="dropped">Отказаться</button>` : ''}<button class="b" data-close>Закрыть</button></div>`);
  $('#mdl').classList.add('wide');
}
async function kReload() { await Promise.all([loadKalina(), loadOV()]); draw() }
async function kalinaSend(q) {
  q = (q || $('#ki').value || '').trim(); if (!q) return;
  KQ.push({ role: 'user', text: q }); draw(); $('#km').insertAdjacentHTML('beforeend', '<div class="bub r"><span class="spin"></span></div>');
  try { const j = await API.fn({ action: 'shtab_kalina_ask', q, msgs: KQ.slice(0, -1) }); KQ.push({ role: 'ai', text: j.reply || '…' }) }
  catch (er) { KQ.push({ role: 'ai', text: 'Ошибка: ' + er.message }) }
  draw(); const i = $('#ki'); if (i) i.focus();
}
const busy = (x, t) => { x.disabled = true; x.innerHTML = `<span class="spin"></span> ${t}` };
document.addEventListener('click', async (e) => {
  const b = (s) => e.target.closest(s); let x;
  try {
    if (x = b('[data-kopen]')) return kOpen(x.dataset.kopen);
    if (x = b('[data-kqf]')) { KQF = x.dataset.kqf; return kQuestions() }
    if (x = b('[data-kqset]')) { const r = await API.rpc('shtab_q_set', { p_id: x.dataset.kqset, p: { status: x.dataset.st } }); toast({ plan: 'Вопрос в плане: статья-идея создана', later: 'Отложила', dropped: 'Убрала' }[x.dataset.st]); await kReload(); return x.dataset.st === 'plan' && r.article_id ? kOpen(r.article_id) : null }
    if (x = b('[data-kqrun]')) { busy(x, 'собираю… до минуты'); const r = await API.fn({ action: 'shtab_kalina_questions' }); toast(r.error ? (r.msg || 'Ошибка: ' + r.error) : r.seen ? `Новых вопросов ${r.added}, добавлено к собранным ${r.merged}` : 'Новых вопросов нет'); return kReload() }
    if (x = b('[data-kprev]')) { const t = x.innerHTML; busy(x, 'Собираю страницу…'); try { await kPreview(window._KCUR) } finally { x.disabled = false; x.innerHTML = t } return }
    if (x = b('[data-kpvw]')) { document.querySelectorAll('[data-kpvw]').forEach((y) => y.classList.toggle('a', y === x)); document.querySelector('#kpv iframe').style.width = x.dataset.kpvw; return }
    if (b('[data-kpvx]')) return kPvClose();
    if (x = b('[data-kpubq]')) { if (x.disabled) return; if (!kSeen(window._KCUR || {})) return toast('Сначала посмотри статью'); kPvClose(); const sl = $('#ksl').value.trim(); const r = await API.rpc('shtab_kalina_publish', { p_id: x.dataset.kpubq, p_slug: sl, p_aud: $('#kau').value }); closeModal(); API.fn({ action: 'shtab_indexnow', id: x.dataset.kpubq }).catch(() => {}); toast('Опубликовано: ' + r.url.replace('https://', '')); await kReload(); return kOpen(r.id) }
    if (x = b('[data-kunpub]')) { await API.rpc('shtab_kalina_unpublish', { p_id: x.dataset.kunpub }); API.fn({ action: 'shtab_indexnow', id: x.dataset.kunpub }).catch(() => {}); toast('Снято с сайта, статья ждёт тебя'); await kReload(); return kOpen(x.dataset.kunpub) }
    if (x = b('[data-kvst]')) { await API.rpc('shtab_qa_voice_save', { p: { id: x.dataset.kvst, status: x.dataset.st, checked: x.dataset.st === 'ok' } }); toast(x.dataset.st === 'ok' ? 'Голос принят' : 'Голос скрыт'); kPing(); await kReload(); return kOpen(window._KCUR.id) }
    if (x = b('[data-kvme]')) { const keep = ($('#kvb') || {}).value || ''; KV.me = x.dataset.kvme === '1'; await kOpen(window._KCUR.id); const t = $('#kvb'); if (t) t.value = keep; return }
    if (x = b('[data-kvmic]')) return kvMic(x);
    if (x = b('[data-kvtidy]')) { const t = $('#kvb'); if (!t || t.value.trim().length < 20) return toast('Сначала надиктуй или напиши пару предложений'); const tx = x.textContent; busy(x, 'Причёсываю…'); try { const j = await API.fn({ action: 'voice_tidy', text: t.value, section: $('#kvs').value }); if (j.text) t.value = j.text.slice(0, 1500); if (j.removed && j.removed.length) toast('Убрала личные данные: ' + j.removed.join(', ')) } catch (er) { toast(er.message) } x.disabled = false; x.textContent = tx; return }
    if (x = b('[data-kvadd]')) { if (KV.rec) try { KV.rec.stop() } catch (_) {} const body = $('#kvb').value.trim(), name = KV.me ? '' : $('#kvn').value.trim(); if (body.length < 20) return toast('Слова: хотя бы 20 знаков'); if (!KV.me && !name) return toast('Напиши, кто говорит'); await API.rpc('shtab_qa_voice_save', { p: { article_id: x.dataset.kvadd, ...(KV.me ? { owner_id: ME.id } : { name }), section: $('#kvs').value, kind: $('#kvk').value, body, status: 'ok', checked: true } }); toast('Голос добавлен'); kPing(); await kReload(); return kOpen(x.dataset.kvadd) }
    if (x = b('[data-kf]')) { KF = x.dataset.kf; return kPlan() }
    if (x = b('[data-kq]')) return kalinaSend(x.dataset.kq);
    if (b('[data-ksend]')) return kalinaSend();
    if (b('[data-knew]')) return modal(`<h3>Идея статьи</h3><label>Тема<input id="kt" placeholder="Например: Данък при продажба на имот"></label>
      <div class="row"><label style="flex:1">Язык<select id="kl"><option value="bg">Български</option><option value="ru">Русский</option><option value="en">English</option></select></label><label style="flex:1">Рубрика<select id="kc">${Object.entries(KCAT).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label></div>
      <label>Главный запрос (если знаешь)<input id="kqq"></label><label>Заметки<textarea id="kn" style="min-height:60px"></textarea></label>
      <div class="row" style="margin-top:12px"><button class="b p" data-kadd>Добавить</button><button class="b" data-close>Отмена</button></div>`);
    if (b('[data-kadd]')) { const t = $('#kt').value.trim(); if (!t) return toast('Напиши тему'); await API.rpc('shtab_kalina_save', { p: { title: t, lang: $('#kl').value, category: $('#kc').value, query: $('#kqq').value.trim(), notes: $('#kn').value.trim() } }); closeModal(); toast('Добавила в идеи'); return kReload() }
    if (x = b('[data-ktopic]')) { await API.rpc('shtab_kalina_save', { p: { title: x.dataset.ktopic, query: x.dataset.ktopic, lang: /[a-z]/i.test(x.dataset.ktopic) ? 'en' : /[ыэё]/i.test(x.dataset.ktopic) ? 'ru' : 'bg', source: 'stoyan', notes: `Search Console: ${x.dataset.kimpr} показов, место ${x.dataset.kpos}` } }); toast('Добавила в идеи'); return kReload() }
    if (x = b('[data-ksave]')) { const p = { id: x.dataset.ksave, title: $('#kt').value, lang: $('#kl').value, category: $('#kc').value, query: $('#kqq').value.trim(), volume: $('#kv').value, notes: $('#kn').value, draft_md: $('#kmd').value.trim(), audience: $('#kau') ? $('#kau').value : undefined }; const r = await API.rpc('shtab_kalina_save', { p }); toast(r.stage === 'review' && p.draft_md ? 'Сохранено. Нажми «Проверить»' : 'Сохранено'); await kReload(); return kOpen(p.id) }
    if (x = b('[data-kbrief]')) { busy(x, 'Калина пишет задание…'); await API.fn({ action: 'shtab_kalina_brief', id: x.dataset.kbrief }); await kReload(); return kOpen(x.dataset.kbrief) }
    if (x = b('[data-kcopy]')) { await navigator.clipboard.writeText(briefMd(window._KCUR)); return toast('Задание скопировано: вставь его в «Огледко SEO GEO»') }
    if (x = b('[data-kwrite]')) { const id = x.dataset.kwrite; busy(x, 'Калина собирает факты на официальных сайтах… до минуты');
      try { await API.fn({ action: 'shtab_kalina_facts', id }) } catch (er) { toast('Факты не собрались: ' + er.message) }
      busy(x, 'Калина пишет статью… 1–2 минуты');
      const r = await API.fn({ action: 'shtab_kalina_write', id }); toast(r.truncated ? 'Черновик готов, но обрезан: проверь конец' : 'Черновик готов, Калина проверяет…');
      try { const c = await API.fn({ action: 'shtab_kalina_check', id }); toast(c.check.bad ? `Черновик готов. Исправить: ${c.check.bad}, например цифры «(проверить)»` : 'Черновик готов и проверен. Дальше нужен голос брокера.') } catch (er) { toast('Черновик готов, проверка не прошла: ' + er.message) }
      await kReload(); return kOpen(id) }
    if (x = b('[data-ksrcs]')) { const id = x.dataset.ksrcs; if (!(window._KCUR && _KCUR.brief)) return toast('У этой статьи нет задания, сверить не с чем');
      busy(x, 'Собираю факты на официальных сайтах… до минуты'); const f = await API.fn({ action: 'shtab_kalina_facts', id });
      if (f.error || !f.n) { toast(f.msg || (f.error ? 'Не получилось: ' + f.error : 'На официальных сайтах ничего не нашлось')); await kReload(); return kOpen(id) }
      busy(x, 'Сверяю текст… до минуты'); const r = await API.fn({ action: 'shtab_kalina_align', id });
      busy(x, 'Проверяю статью… до минуты'); await API.fn({ action: 'shtab_kalina_check', id }).catch(() => {});
      toast(r.error ? 'Факты собраны, правки не прошли: ' + r.error : r.fixed ? `Исправлено мест: ${r.fixed}` : 'Противоречий с официальными источниками нет'); await kReload(); return kOpen(id) }
    if (x = b('[data-ksrc]')) { const st = kSrcSet(), d = x.dataset.ksrc; return saveKalina({ settings: { sources: { ...st, off: st.off.includes(d) ? st.off.filter((y) => y !== d) : [...st.off, d] } } }) }
    if (x = b('[data-ksrcdel]')) { const st = kSrcSet(), d = x.dataset.ksrcdel; return saveKalina({ settings: { sources: { off: st.off.filter((y) => y !== d), add: st.add.filter((y) => y !== d) } } }) }
    if (b('[data-ksrcadd]')) { const st = kSrcSet(), d = kDom($('#ksrcn').value); if (!d) return toast('Напиши адрес сайта, например mrrb.bg'); if (st.add.includes(d) || KSRC.some(([, xs]) => xs.some((y) => y[0] === d))) return toast('Этот сайт уже в списке'); return saveKalina({ settings: { sources: { ...st, add: [...st.add, d] } } }) }
    if (x = b('[data-kstyle]')) { const id = x.dataset.kstyle; busy(x, 'Калина чистит текст… 1–2 минуты'); try { const r = await API.fn({ action: 'shtab_kalina_style', id }); toast(`Готово: ${r.before} → ${r.after} знаков. Посмотри статью`) } catch (er) { toast(er.message) } await kReload(); return kOpen(id) }
    if (x = b('[data-kimg]')) { const id = x.dataset.kimg; busy(x, 'Рисую картинки… до 2 минут'); const r = await API.fn({ action: 'shtab_kalina_images', id, force: !!x.dataset.force }); if (r.error) toast(r.error); else toast(`Готово: картинок ${r.n}, ~$${r.cost}. Посмотри статью`); await kReload(); return kOpen(id) }
    if (x = b('[data-kcheck]')) { busy(x, 'Калина проверяет… до минуты'); const r = await API.fn({ action: 'shtab_kalina_check', id: x.dataset.kcheck }); toast(r.check.bad ? `Проверила: исправить ${r.check.bad}` : 'Проверила: можно публиковать'); await kReload(); return kOpen(x.dataset.kcheck) }
    if (x = b('[data-ktr]')) { busy(x, 'Перевожу… 1–2 минуты'); const r = await API.fn({ action: 'shtab_kalina_translate', id: x.dataset.ktr, lang: x.dataset.l }); toast('Перевод готов, он на проверке'); await kReload(); return kOpen(r.id) }
    if (x = b('[data-kst]')) { await API.rpc('shtab_kalina_stage', { p_id: x.dataset.kst, p_stage: x.dataset.to, p_note: x.dataset.to === 'ready' ? 'одобрено к публикации' : null }); closeModal(); toast({ ready: 'Одобрено: статья в «К выкладке»', writing: 'Отмечено: пишется', dropped: 'Убрала из плана', idea: 'Вернула в идеи' }[x.dataset.to] || 'Готово'); return kReload() }
    if (x = b('[data-kback]')) return modal(`<h3>Вернуть с замечанием</h3><p class="mute" style="margin:0 0 6px">Статья вернётся в «Пишется», замечание сохранится в заметках.</p><textarea id="kbn" style="width:100%;min-height:110px" placeholder="Что исправить"></textarea><div class="row" style="margin-top:12px"><button class="b p" data-kbsave="${x.dataset.kback}">Вернуть</button><button class="b" data-close>Отмена</button></div>`);
    if (x = b('[data-kbsave]')) { await API.rpc('shtab_kalina_stage', { p_id: x.dataset.kbsave, p_stage: 'writing', p_note: 'вернули: ' + $('#kbn').value.trim() }); closeModal(); toast('Вернула на доработку'); return kReload() }
    if (x = b('[data-kdl]')) { const a = window._KCUR, fm = /^---[\s\S]*?\ntranslation:\s*"?([a-z0-9-]+)/m.exec(a.draft_md || ''); const name = (a.slug || (fm && fm[1]) || 'statya') + '.md';
      const u = URL.createObjectURL(new Blob([a.draft_md || ''], { type: 'text/markdown' })); const l = document.createElement('a'); l.href = u; l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); return toast(`Файл ${name}: положить в content/blog/${a.lang}/`) }
    if (x = b('[data-kpub]')) return modal(`<h3>Статья на сайте</h3><label>Адрес статьи<input id="kurl" placeholder="https://ogledko.app/blog/…/"></label><div class="row" style="margin-top:12px"><button class="b p" data-kpsave="${x.dataset.kpub}">Отметить</button><button class="b" data-close>Отмена</button></div>`);
    if (x = b('[data-kpsave]')) { await API.rpc('shtab_kalina_save', { p: { id: x.dataset.kpsave, url: $('#kurl').value.trim() } }); await API.rpc('shtab_kalina_stage', { p_id: x.dataset.kpsave, p_stage: 'published', p_note: 'выложено' }); closeModal(); toast('Отмечено: на сайте'); return kReload() }
    if (b('[data-kon]')) { const g = OV.agents.find((y) => y.key === 'kalina'); return saveKalina({ on_: !g.on_ }) }
    if (x = b('[data-kset]')) return saveKalina({ settings: { [x.dataset.kset]: ['pace', 'auto', 'min_vol'].includes(x.dataset.kset) ? +x.dataset.v : x.dataset.kset === 'img' ? x.dataset.v === 'true' : x.dataset.v } });
  } catch (er) { toast('Ошибка: ' + er.message); if (x && x.disabled) { x.disabled = false; x.textContent = 'Ещё раз' } }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'ki') kalinaSend() });
async function saveKalina(p) { const r = await API.rpc('shtab_agent_set', { p_key: 'kalina', p }); const i = OV.agents.findIndex((y) => y.key === 'kalina'); OV.agents[i] = r; toast('Сохранено'); draw() }

// ---------- modal ----------
function modal(html) { $('#mdl').innerHTML = html; $('#mdl').classList.remove('wide'); $('#ovl').classList.add('o') }
function closeModal() { $('#ovl').classList.remove('o'); $('#mdl').classList.remove('wide') }
function knowForm(k) {
  k = k || { scope: CP || KS || 'all', kind: 'example', q: '', a: '' };
  modal(`<h3>${k.id ? 'Изменить знание' : 'Новое знание для Рады'}</h3>
   <div class="row"><label style="flex:1">Где<select id="fs">${Object.entries(SCOPES).map(([v, l]) => `<option value="${v}" ${k.scope === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
   <label style="flex:1">Что это<select id="fk">${Object.entries(KIND).map(([v, [l]]) => `<option value="${v}" ${k.kind === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
   <label>Вопрос или ситуация (можно пусто)<input id="fq" value="${esc(k.q)}" placeholder="Например: Работает ли с imot.bg?"></label>
   <label>Что Рада должна сказать или не делать<textarea id="fa" placeholder="Например: Пока вручную: готовый текст и фото в один клик. Автоматический импорт готовим.">${esc(k.a)}</textarea></label>
   <div class="row" style="margin-top:14px"><button class="b p" data-ksave="${k.id || ''}" data-kchat="${k.chat_id || ''}" data-ksrc="${k.source || 'manual'}">Сохранить</button><button class="b" data-close>Отмена</button></div>`);
}

// ---------- events ----------
document.addEventListener('click', async (e) => {
  const t = e.target, b = (s) => t.closest(s);
  let x;
  try {
    if (b('[data-close]') || t.id === 'ovl') return closeModal();
    if (b('[data-new]')) { e.preventDefault(); return modal(`<h3>Новый агент</h3><p style="line-height:1.55">Расскажи в чате проекта, какую работу хочешь отдать: я нарисую комнату агента (работа, правила, обучение, модель), покажу макет и после «утверждаю» добавлю его в команду.</p><button class="b p" data-close>Понятно</button>`) }
    if (x = b('[data-undo]')) { await API.rpc('shtab_know_del', { p_id: x.dataset.kid }); await API.rpc('shtab_decide', { p_id: x.dataset.undo, p_ok: true, p_text: null }); toast('Отменено: Рада это забыла'); await loadOV(); return draw() }
    if (x = b('[data-feedok]')) { busy(x, '…'); for (const d of (OV.decisions || []).filter(isInfo)) await API.rpc('shtab_decide', { p_id: d.id, p_ok: true, p_text: null }); toast('Готово'); await loadOV(); return draw() }
    if (x = b('[data-dec]')) { await API.rpc('shtab_decide', { p_id: x.dataset.dec, p_ok: x.dataset.ok === '1', p_text: null }); toast(x.dataset.ok === '1' ? 'Готово' : 'Отклонено'); await loadOV(); return draw() }
    if (x = b('[data-decfix]')) { const d = OV.decisions.find((y) => y.id === x.dataset.decfix); const a = String(d.body).split('\n\nПочему:')[0];
      return modal(`<h3>Поправить и запомнить</h3><p class="mute" style="margin:0 0 6px">${esc(d.title)}</p><textarea id="dfa" style="width:100%;min-height:120px">${esc(a)}</textarea><div class="row" style="margin-top:12px"><button class="b p" data-dfsave="${d.id}">Запомнить так</button><button class="b" data-close>Отмена</button></div>`) }
    if (x = b('[data-dfsave]')) { await API.rpc('shtab_decide', { p_id: x.dataset.dfsave, p_ok: true, p_text: $('#dfa').value }); closeModal(); toast('Запомнила'); await loadOV(); return draw() }
    if (x = b('[data-openchat]')) { CUR = x.dataset.openchat; CP = ''; CF = ''; return }
    if (x = b('[data-days]')) { DAYS = +x.dataset.days; await loadRada(); return rWork() }
    if (x = b('[data-ks]')) { KS = x.dataset.ks; return rKnow() }
    if (x = b('[data-kedit]')) { return knowForm(x.dataset.kedit ? KN.find((k) => k.id === x.dataset.kedit) : null) }
    if (x = b('[data-ksave]')) {
      const p = { id: x.dataset.ksave || null, scope: $('#fs').value, kind: $('#fk').value, q: $('#fq').value.trim(), a: $('#fa').value.trim(), source: x.dataset.ksrc, chat_id: x.dataset.kchat || null };
      if (!p.a) return toast('Напиши, что сказать');
      await API.rpc('shtab_know_save', { p }); closeModal(); toast('Сохранено, Рада учтёт в течение минуты');
      if (TAB === 'know') { KN = await API.rpc('shtab_know_list'); rKnow() } return;
    }
    if (x = b('[data-kon]')) { const k = KN.find((y) => y.id === x.dataset.kon); await API.rpc('shtab_know_save', { p: { ...k, status: 'active' } }); const d = (OV.decisions || []).find((y) => y.payload && y.payload.kid === k.id); if (d) await API.rpc('shtab_decide', { p_id: d.id, p_ok: true, p_text: null }); await loadOV(); KN = await API.rpc('shtab_know_list'); side(); return rada() }
    if (x = b('[data-kdel]')) { if (!confirm('Удалить это знание?')) return; await API.rpc('shtab_know_del', { p_id: x.dataset.kdel }); await loadOV(); KN = await API.rpc('shtab_know_list'); side(); return rada() }
    if (x = b('a[data-cf]')) { CP = x.dataset.cp || ''; CF = x.dataset.cf; CUR = null; return }
    if (x = b('[data-chat]')) { CUR = x.dataset.chat; return rChats() }
    if (x = b('[data-cp]')) { CP = x.dataset.cp; CUR = null; CH = await API.rpc('shtab_chats', { p_page: CP || null, p_flag: CF || null, p_limit: 80 }); return rChats() }
    if (x = b('[data-cf]')) { CF = x.dataset.cf; CUR = null; CH = await API.rpc('shtab_chats', { p_page: CP || null, p_flag: CF || null, p_limit: 80 }); return rChats() }
    if (x = b('[data-flag]')) { await API.rpc('shtab_chat_flag', { p_id: CUR, p_flag: x.dataset.flag, p_note: null }); CH.find((c) => c.id === CUR).flag = x.dataset.flag; return rChats() }
    if (x = b('[data-fix]')) { const c = CH.find((y) => y.id === CUR), i = +x.dataset.fix; const q = (c.msgs.slice(0, i).filter((m) => m.role === 'user').slice(-1)[0] || {}).text || '';
      return knowForm({ scope: c.page, kind: 'example', q: q.slice(0, 300), a: '', chat_id: c.id, source: 'dialog' }) }
    if (x = b('[data-review]')) { x.disabled = true; x.innerHTML = '<span class="spin"></span> разбираю…'; const r = await API.fn({ action: 'shtab_review' }); toast(r.skipped === 'budget' ? 'Лимит на сегодня исчерпан' : `Разобрано ${r.reviewed || 0}, предложений ${r.proposals || 0}`); await loadOV(); CH = await API.rpc('shtab_chats', { p_page: CP || null, p_flag: CF || null, p_limit: 80 }); side(); return rada() }
    if (x = b('[data-tq]')) { $('#ti').value = x.dataset.tq; return testSend() }
    if (b('[data-tsend]')) return testSend();
    if (b('[data-treset]')) { TEST.msgs = []; return rTest() }
    if (b('[data-ron]')) { const g = OV.agents.find((y) => y.key === 'rada'); await saveAgent({ on_: !g.on_ }); return }
    if (x = b('[data-trust]')) return saveAgent({ trust: x.dataset.trust });
    if (x = b('[data-rlearn]')) return saveAgent({ settings: { auto_learn: x.dataset.rlearn === '1' } });
  } catch (er) { toast('Ошибка: ' + er.message); if (x && x.disabled) { x.disabled = false } }
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  try {
    if (t.id === 'tp') { TEST.page = t.value; TEST.msgs = []; return rTest() }
    if (t.id === 'tl') { TEST.lang = t.value; return }
    if (t.matches('[data-rh]')) return saveAgent({ review_hour: +t.value });
    if (t.matches('[data-rl]')) return saveAgent({ daily_usd: Math.max(0.2, Math.min(20, +t.value || 1.5)) });
  } catch (er) { toast('Ошибка: ' + er.message) }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'ti') testSend(); if (e.key === 'Escape') closeModal() });
async function saveAgent(p) { const r = await API.rpc('shtab_agent_set', { p_key: 'rada', p }); const i = OV.agents.findIndex((y) => y.key === 'rada'); OV.agents[i] = r; toast('Сохранено'); side(); rada() }
async function testSend() {
  const q = $('#ti').value.trim(); if (!q) return; $('#ti').value = '';
  TEST.msgs.push({ role: 'user', text: q }); rTest(); $('#tm').insertAdjacentHTML('beforeend', '<div class="bub r"><span class="spin"></span></div>');
  try {
    const j = await API.fn({ action: 'shtab_test', page: TEST.page, lang: TEST.lang, msgs: TEST.msgs.map((m) => ({ role: TEST.page === 'portal' ? (m.role === 'ai' ? 'assistant' : 'user') : m.role, text: m.text })) });
    TEST.msgs.push({ role: 'ai', text: j.reply || j.text || '…' });
  } catch (er) { TEST.msgs.push({ role: 'ai', text: 'Ошибка: ' + er.message }) }
  rTest();
}

// ---------- Здравко: технический директор (110_zdravko.sql, функция zdravko) ----------
const ZG = { site: 'Сайты', cab: 'Кабинеты и ссылки', svc: 'Сервисы', cron: 'Кроны', sec: 'Защита' };
const ZST = { open: ['идёт', 'w'], fixed: ['починил сам', 'ok'], gone: ['прошло само', ''], code: ['правка кода', 'r'], owner: ['нужен ты', 'w'] };
const ZACT = { rerun: 'повтор крона', rollback: 'откат сайта', closed: 'закрыто' };
function zHealth() {
  const ch = (TS && TS.checks) || [], bad = ch.filter((c) => !c.ok), warn = ch.filter((c) => c.ok && c.warn), last = TS && TS.last;
  const age = last ? (Date.now() - Date.parse(last.at)) / 60000 : null;
  return { ch, bad, warn, last, age, stale: age == null || age > 20 };
}
function zStatus(g) {
  if (!TS) return '<span class="dot" style="background:var(--mute)"></span>Нет данных';
  const z = zHealth();
  if (!g.on_) return '<span class="dot" style="background:var(--mute)"></span>Выключен';
  if (z.stale) return '<span class="dot" style="background:var(--warn)"></span>Молчит';
  return z.bad.length ? `<span class="dot" style="background:var(--danger)"></span>Сбой: ${z.bad.length}` : '<span class="dot" style="background:var(--ok)"></span>Всё работает';
}
function zHead(z) {
  if (!TS) return ['m', 'Здравко ещё не начал', 'Нужна миграция 110 и функция zdravko.'];
  if (z.stale) return ['w', 'Здравко молчит', z.last ? `Последняя проверка ${dtm(z.last.at)}. Проверь функцию zdravko и крон ogledko-tech.` : 'Проверок ещё не было.'];
  if (z.bad.length) return ['r', z.bad.length === 1 ? 'Один сбой' : `Сбоев: ${z.bad.length}`, z.bad.slice(0, 3).map((c) => c.label + (c.info ? ' — ' + c.info : '')).join(' · ')];
  return ['ok', 'Всё работает', `Проверено ${z.ch.length} адресов и сервисов ${Math.max(0, Math.round(z.age))} мин назад${z.warn.length ? ` · замечаний ${z.warn.length}` : ''}`];
}
function zStrip() {
  const z = zHealth(), [k, t, sub] = zHead(z), w = TS && TS.week;
  return `<a class="card zbig" href="#zdravko"><div class="zok ${k}"><i></i></div><div style="flex:1;min-width:0"><b>${esc(t)}</b><span class="mute">${esc(sub)}${w && w.n ? ` · за 7 дней сбоев ${w.n}, закрыто ${w.fixed}` : ''}</span></div><span class="b sm">Комната Здравко</span></a>`;
}
function zLights(only) {
  const z = zHealth(), gs = only ? [only] : ['site', 'cab', 'svc', 'cron'];
  return `<div class="zl${only ? ' one' : ''}">` + gs.map((g) => {
    const xs = z.ch.filter((c) => c.grp === g), okn = xs.filter((c) => c.ok).length;
    return `<div class="card zg"><h3>${ZG[g]} <span>${okn}/${xs.length}</span></h3>${xs.map((c) => `<div class="zr" title="${esc(c.info)}"><i class="lt ${!c.ok ? 'r' : c.warn ? 'w' : ''}"></i><span>${esc(c.label)}</span><small>${esc(c.info || (c.ms != null ? (c.ms / 1000).toFixed(2).replace('.', ',') + ' с' : 'ок'))}</small></div>`).join('') || '<p class="mute" style="font-size:12.5px;margin:0">Нет данных</p>'}</div>`;
  }).join('') + '</div>';
}
function zInc(list) {
  if (!list.length) return '<p class="mute" style="margin:0">За 7 дней сбоев не было.</p>';
  return '<div class="ztl">' + list.map((i) => {
    const [l, cls] = ZST[i.status] || [i.status, ''], acts = (i.actions || []).filter((a) => a.what !== 'closed');
    const dur = i.ended_at ? Math.max(1, Math.round((Date.parse(i.ended_at) - Date.parse(i.started_at)) / 60000)) + ' мин' : 'идёт';
    return `<div class="zev ${!i.ended_at ? 'r' : i.status === 'code' ? 'c' : i.status === 'fixed' ? 'w' : ''}"><time>${dtm(i.started_at)} · ${dur}</time><b>${esc(i.title)} <span class="tag ${cls}">${l}</span></b>
     ${acts.length ? `<div class="mute" style="font-size:12.5px">${acts.map((a) => `${ZACT[a.what] || a.what}: ${esc(a.note)}`).join('<br>')}</div>` : ''}
     ${i.need_code ? `<div class="fix">Правка кода: ${esc(i.code_note || i.title)}</div>` : ''}
     ${i.status === 'code' || !i.ended_at ? `<div class="acts" style="margin-top:6px"><button class="b sm" data-zclose="${i.id}">${i.status === 'code' ? 'Правку сделали' : 'Закрыть'}</button></div>` : ''}</div>`;
  }).join('') + '</div>';
}
function zdravko() {
  const g = OV.agents.find((x) => x.key === 'zdravko') || { settings: {} }, set = g.settings || {}, z = zHealth(), [k, t, sub] = zHead(z);
  const inc = (TS && TS.incidents) || [], codeN = inc.filter((i) => i.status === 'code').length, secW = z.ch.filter((c) => c.grp === 'sec' && (c.warn || !c.ok)).length;
  const tab = (key, l, x) => `<a href="#zdravko/${key}" class="${ZTAB === key ? 'a' : ''}">${l}${x ? ` <span class="tag ${key === 'sec' ? 'w' : 'r'}">${x}</span>` : ''}</a>`;
  const days = (TS && TS.days) || [];
  const spark = days.length ? `<div class="zsp">${days.map((d) => `<i class="${d.up < 99 ? 'r' : d.up < 100 ? 'w' : ''}" style="height:${Math.max(25, d.up - 75) * 4}%" title="${d.d}: ${String(d.up).replace('.', ',')}% (${d.n} проверок)"></i>`).join('')}</div>` : '';
  let body = '';
  if (ZTAB === 'now') body = `${zLights()}
   <div class="g g2" style="margin-top:14px"><div class="card"><h2>Сбои за 7 дней</h2>${zInc(inc.slice(0, 6))}</div>
   <div class="card"><h2>Как Здравко работает</h2>
    <div class="zlv"><b class="c1">Чинит сам, сразу</b><span>Повторяет упавший крон. Если после выкладки сайт падает, откатывает его на прошлую рабочую версию (нужен ключ Vercel).</span></div>
    <div class="zlv"><b class="c2">Чинит вместе с Claude</b><span>Ошибку в коде помечает «правка кода» с описанием из логов. Claude правит, проверяет на превью и выкладывает. Внешне ничего не меняется, данные не удаляются.</span></div>
    <div class="zlv"><b class="c3">Только с твоим «да»</b><span>Всё, что видно клиентам, деньги, удаление данных, ключи и пароли.</span></div>
    <p class="note">Тревога в Telegram, только если сбой не прошёл за ${set.alert_min || 3} мин и он важный (сайт, вход, функция, база), или любой сбой дольше 30 минут. Ночью ${set.quiet_from ?? 23}:00–${set.quiet_to ?? 8}:00 будит, только если не открывается сайт. За самим Здравко следит второй сторож: если он замолчит, придёт сообщение.</p></div></div>`;
  else if (ZTAB === 'inc') body = `<div class="card"><h2>Сбои и починки за 7 дней</h2>${zInc(inc)}</div>`;
  else if (ZTAB === 'sec') body = `${zLights('sec')}<p class="note">Советы Supabase и срок домена Здравко видит по ключам SUPABASE_ACCESS_TOKEN и VERCEL_TOKEN. Пароли и ключи он никогда не меняет.</p>`;
  else body = `<div class="card" style="max-width:720px"><h2>Правила</h2>
    <div class="rule"><span>Здравко работает</span><button class="tog ${g.on_ ? 'on' : ''}" data-zon></button></div>
    <div class="rule"><span>Тревога, если важное не работает дольше</span><span class="seg" data-zset="alert_min">${[3, 5, 10].map((n) => `<button class="${(set.alert_min || 3) == n ? 'a' : ''}" data-v="${n}">${n} мин</button>`).join('')}</span></div>
    <div class="rule"><span>Тихие часы (будить только при падении сайта)</span><span class="seg" data-zset="quiet_from">${[22, 23, 0].map((n) => `<button class="${(set.quiet_from ?? 23) == n ? 'a' : ''}" data-v="${n}">с ${n}:00</button>`).join('')}</span></div>
    <div class="rule"><span>Правки кода без меня (невидимые клиентам)</span><span class="seg" data-zset="code_auto">${[['1', 'Да'], ['0', 'Сначала покажи']].map(([v, l]) => `<button class="${(set.code_auto !== false) == (v === '1') ? 'a' : ''}" data-v="${v}">${l}</button>`).join('')}</span></div>
    <div class="rule"><span>Отчёт за день в 20:00</span><span class="seg" data-zset="evening">${[['all', 'Всегда'], ['bad', 'Только сбои']].map(([v, l]) => `<button class="${(set.evening || 'all') === v ? 'a' : ''}" data-v="${v}">${l}</button>`).join('')}</span></div>
    <div class="rule"><span>Кого будить</span><b>Telegram владельца (уведомления Огледко)</b></div>
    <p class="note">Проверки идут без ИИ, поэтому почти ничего не стоят. Проверка каждые 5 минут, крон ogledko-tech.</p></div>`;
  $('#main').innerHTML = `<div class="hero">${AV('zdravko')}<div style="flex:1;min-width:240px"><h1>Здравко</h1><div class="mute">Технический директор: следит, чтобы всё открывалось, работало и было защищено. Мелкое чинит сам, код правит вместе с Claude, тебя зовёт только по важному · ${zStatus(g)}</div></div><button class="b" data-zrun ${ZRUN ? 'disabled' : ''}>${ZRUN ? '<span class="spin"></span> Проверяю…' : 'Проверить сейчас'}</button></div>
   <div class="tabs">${tab('now', 'Сейчас')}${tab('inc', 'Сбои и починки', codeN)}${tab('sec', 'Защита', secW)}${tab('rules', 'Правила')}</div>
   ${ZTAB === 'now' ? `<div class="card zbig" style="margin-bottom:14px"><div class="zok ${k}"><i></i></div><div style="flex:1;min-width:0"><b>${esc(t)}</b><span class="mute">${esc(sub)}${TS && TS.up30 != null ? ` · за 30 дней доступность ${String(TS.up30).replace('.', ',')}%` : ''}</span>${spark}</div></div>` : ''}
   ${body}`;
}
document.addEventListener('click', async (e) => {
  const run = e.target.closest('[data-zrun]'), cl = e.target.closest('[data-zclose]'), on = e.target.closest('[data-zon]'), sv = e.target.closest('[data-zset] button');
  if (run) {
    ZRUN = true; draw();
    try { const r = DEMO ? { total: 31, bad: 0 } : await API.zd({ act: 'run' }); TS = await API.rpc('shtab_tech_state'); toast(r.bad ? `Сбоев: ${r.bad} из ${r.total}` : `Всё работает: ${r.total} проверок`) } catch (er) { toast('Ошибка: ' + er.message) }
    ZRUN = false; draw();
  }
  if (cl) { try { await API.rpc('shtab_tech_close', { p_id: cl.dataset.zclose, p_note: 'владелец' }); TS = await API.rpc('shtab_tech_state'); draw() } catch (er) { toast('Ошибка: ' + er.message) } }
  if (on || sv) {
    const g = OV.agents.find((x) => x.key === 'zdravko'); if (!g) return;
    const p = on ? { on_: !g.on_ } : { settings: { [sv.parentElement.dataset.zset]: sv.parentElement.dataset.zset === 'code_auto' ? sv.dataset.v === '1' : /^\d+$/.test(sv.dataset.v) ? +sv.dataset.v : sv.dataset.v } };
    if (p.settings && p.settings.quiet_from != null) p.settings.quiet_to = 8;
    try { Object.assign(g, await API.rpc('shtab_agent_set', { p_key: 'zdravko', p })); draw() } catch (er) { toast('Ошибка: ' + er.message) }
  }
});

// ---------- Явор: каталог групп по странам (083_yavor.sql) ----------
let YV = null, YR = [], YF = null, YTAB = 'work';
const ACCN = { ok: ['можно', 'ok'], admin: ['через админа', 'w'], no: ['нельзя', 'r'] };
const PLAN = { queued: ['в очереди', 'w'], searching: ['ищет', 'r'], ready: ['готово', 'ok'] };
const RVK = { rules: 'Правила изменились', rejects: 'Много отказов', dead: 'Группы больше нет' };
const acc = (v) => v ? `<span class="tag ${ACCN[v][1]}" style="margin:0">${ACCN[v][0]}</span>` : '—';
async function loadYavor() { [YV, YR, YF] = await Promise.all([API.rpc('shtab_yavor_state'), API.rpc('admin_group_reviews'), API.rpc('shtab_yavor_facts').catch(() => null)]) }
function yavor() {
  const g = OV.agents.find((x) => x.key === 'yavor') || {}, n = (YR || []).length;
  const t = (k, l, x) => `<a href="#yavor/${k}" class="${YTAB === k ? 'a' : ''}">${l}${x ? ` <span class="tag r">${x}</span>` : ''}</a>`;
  $('#main').innerHTML = `<div class="hero">${AV('yavor')}<div><h1>Явор</h1><div class="mute">Каталог групп по странам: ищет, читает правила, ставит светофор. Сам ничего не включает · <span class="dot" style="background:${n ? 'var(--warn)' : g.on_ ? 'var(--ok)' : 'var(--mute)'}"></span>${n ? `ждёт тебя: ${n}` : g.on_ ? 'работает' : 'выключен'}</div></div><span class="sp"></span><a class="b" href="/adm/groups/${DEMO ? '?demo' : ''}">Каталог групп</a><button class="b p" data-yrun>Запустить сейчас</button></div>
  <div class="tabs">${t('work', 'Работа', n)}${t('queue', 'Страны')}${t('rules', 'Правила и модель')}</div><div id="tab"></div>`;
  if (!YV) { $('#tab').innerHTML = '<div class="soon"><span class="spin"></span> Явор собирает данные…</div>'; return }
  ({ work: yWork, queue: yQueue, rules: yRules })[YTAB]();
}
function yRev(r) {
  const gr = r.group || {}, p = r.proposal || {}, was = p.was || gr;
  const ch = [p.broker_access && p.broker_access !== was.broker_access ? `брокер: ${acc(was.broker_access)} → ${acc(p.broker_access)}` : '', p.owner_access && p.owner_access !== was.owner_access ? `собственник: ${acc(was.owner_access)} → ${acc(p.owner_access)}` : '', p.enabled === false ? 'выключить группу' : ''].filter(Boolean).join(' · ');
  return `<div class="dec">${AV('yavor')}<div class="t"><b>${esc(RVK[r.kind] || r.kind)}: ${esc(gr.name || gr.url)}</b><p>${esc(r.note || '')}${p.rules_quote ? `<br><i>«${esc(p.rules_quote)}»</i>` : ''}</p>${ch ? `<p style="margin-top:-4px">${ch}</p>` : ''}
   <div class="acts"><button class="b p sm" data-yrv="${r.id}" data-ok="1">Принять</button><button class="b sm" data-yrv="${r.id}" data-ok="0">Оставить как есть</button><a class="b sm" href="https://${esc(gr.url)}" target="_blank" rel="noopener">Открыть группу</a></div></div></div>`;
}
function yWork() {
  const g = OV.agents.find((x) => x.key === 'yavor') || {}, lim = +((g.settings || {}).month_usd || 10);
  const pl = YV.places || [], q = pl.filter((p) => p.plan === 'queued' || p.plan === 'searching');
  const when = (x) => x.what === 'scan' ? `Поиск ${x.network === 'fb' ? 'Facebook' : 'Telegram'}: ${esc((pl.find((p) => p.id === x.place) || {}).name || x.place)} — ${x.error ? `<span class="dn">ошибка</span>` : `${x.found} новых`}` : `${esc(RVK[x.what] || x.what)}: ${esc(x.group)}${x.status !== 'new' ? ` <span class="mute">(${x.status === 'accepted' ? 'принято' : 'оставлено'})</span>` : ''}`;
  $('#tab').innerHTML = `<div class="g g4" style="margin-bottom:14px">
    <div class="card kp"><span>Ждут решения</span><b>${YR.length}</b><span class="mute" style="font-size:12px">${Object.entries(YV.reviews_by || {}).map(([k, v]) => `${RVK[k] || k}: ${v}`).join(' · ') || 'ничего'}</span></div>
    <div class="card kp"><span>Новые кандидаты</span><b>${YV.cand}</b><span class="mute" style="font-size:12px">в каталоге → «Кандидаты»</span></div>
    <div class="card kp"><span>Пора перепроверить правила</span><b>${YV.recheck_due}</b><span class="mute" style="font-size:12px">за 30 дней Явор проверил ${YV.rechecked_30}</span></div>
    <div class="card kp"><span>Расходы, этот месяц</span><b>${usd(YV.month)}</b><span class="mute" style="font-size:12px">лимит ${usd(lim)}</span></div></div>
   <div class="g g2"><div class="card"><h2>Решить ${YR.length ? `<span class="tag r">${YR.length}</span>` : ''}</h2>${YR.length ? YR.map(yRev).join('') : '<div class="empty">Пусто. Сюда приходят группы, где изменились правила, много отказов или группы больше нет.</div>'}</div>
   <div class="g"><div class="card"><h2>Очередь стран</h2>${q.length ? q.map((p) => `<div class="rule"><span>${p.flag || ''} <b>${esc(p.name)}</b> <span class="tag ${PLAN[p.plan][1]}">${PLAN[p.plan][0]}</span></span><span class="mute">${['fb', 'tg'].map((n) => (p.scans || {})[n] ? `${n.toUpperCase()} ✓` : `${n.toUpperCase()} —`).join(' · ')}</span></div>`).join('') : '<div class="empty">Очередь пуста. Добавь страну во вкладке «Страны».</div>'}
     <p class="note">Каждый час Явор берёт одну страну из очереди: сначала Facebook, потом Telegram. Потом повторяет поиск раз в неделю.</p></div>
    ${yFacts()}
    <div class="card"><h2>Журнал</h2>${(YV.log || []).slice(0, 12).map((x) => `<div class="rule"><span>${when(x)}</span><span class="mute">${dtm(x.at)}</span></div>`).join('') || '<div class="empty">Пока пусто.</div>'}</div></div></div>`;
}
// What the groups are about and how alive they are (114_group_facts.sql).
const FT = { flat: 'квартиры', house: 'дома', plot: 'участки', com: 'офисы', park: 'гаражи' }, FK = { re: 'недвижимость', com: 'сообщество', flea: 'барахолка' };
const factT = (x) => esc([FK[(x || {}).kind] || '—', ((x || {}).types || []).map((t) => FT[t]).join(', '), { high: 'дорогие', low: 'недорогие' }[(x || {}).segment]].filter(Boolean).join(', '));
function yFacts() {
  if (!YF) return '';
  const a = YF.activity || {}, n = (k) => a[k] || 0;
  return `<div class="card"><h2>О чём группы и живые ли они</h2>
   <div class="rule"><span>Явор прочитал</span><span><b>${YF.read}</b> из ${YF.total}</span></div>
   <div class="rule"><span>Активность</span><span class="mute">очень активных ${n(3)} · активных ${n(2)} · пишут редко ${n(1)} · затихли ${n(0)} · неизвестно ${n('none')}</span></div>
   ${YF.by_admin ? `<div class="rule"><span>Заполнено вручную</span><span class="mute">${YF.by_admin}, эти Явор не меняет</span></div>` : ''}
   ${(YF.changes || []).slice(0, 6).map((c) => `<div class="rule"><span><b>${esc(c.group || '')}</b><br><span class="mute">${factT(c.was)} → ${factT(c.now)}${c.why ? ' · ' + esc(c.why) : ''}</span></span><span class="mute">${dtm(c.at)}</span></div>`).join('')}
   ${YF.read < YF.total ? '<div class="acts" style="margin-top:10px"><button class="b sm" data-yfacts>Прочитать ещё 10 сейчас</button></div>' : ''}</div>`;
}
function yQueue() {
  const pl = YV.places || [], sc = (p, n) => { const s = (p.scans || {})[n]; return s ? `${dtm(s.last_at)}${s.error ? ' <span class="dn">ошибка</span>' : ` · +${s.found}`}` : '—' };
  $('#tab').innerHTML = `<div class="card"><div style="display:flex;gap:8px;margin:0 0 14px"><input id="yadd" maxlength="60" style="flex:1;max-width:420px" placeholder="Новая страна, например Польша или Казахстан"><button class="b p" data-yadd>Добавить и искать</button></div><div class="tw"><table><tr><th>Страна</th><th>План</th><th>Групп</th><th>Брокерам можно</th><th>Собственникам можно</th><th>FB / TG</th><th>Кандидаты</th><th>Поиск FB</th><th>Поиск TG</th><th></th></tr>
   ${pl.map((p) => `<tr><td style="white-space:nowrap"><b>${p.flag || ''} ${esc(p.name)}</b></td><td style="white-space:nowrap">${p.plan ? `<span class="tag ${PLAN[p.plan][1]}" style="margin:0">${PLAN[p.plan][0]}</span>` : '<span class="mute">—</span>'}</td><td>${p.groups}</td><td>${p.broker_ok}</td><td>${p.owner_ok}</td><td style="white-space:nowrap">${p.fb} / ${p.tg}</td><td>${p.cand ? `<b>${p.cand}</b>` : 0}</td><td class="mute">${p.id === 'bg' ? 'по городам' : sc(p, 'fb')}</td><td class="mute">${p.id === 'bg' ? 'по городам' : sc(p, 'tg')}</td>
    <td style="white-space:nowrap">${p.id === 'bg' ? '' : `${p.plan === 'queued' || p.plan === 'searching' ? `<button class="b sm" data-yplan="${p.id}" data-v="">Снять</button>` : `<button class="b sm" data-yplan="${p.id}" data-v="queued">В очередь</button>`} <button class="b sm" data-yscan="${p.id}" data-n="fb">Искать FB</button> <button class="b sm" data-yscan="${p.id}" data-n="tg">TG</button>`}</td></tr>`).join('')}</table></div>
   <p class="note">Болгария ищется по городам и областям из каталога. Новая страна: напиши название на любом языке. Явор сам подберёт языки и запросы, сразу поищет группы Facebook, а Telegram возьмёт в течение часа. Найденное придёт в кандидаты: включаешь ты.</p></div>`;
}
function yRules() {
  const g = OV.agents.find((x) => x.key === 'yavor') || {}, s = g.settings || {};
  const seg = (key, opts, cur) => `<span class="seg">${opts.map(([k, n]) => `<button class="${String(cur) === String(k) ? 'a' : ''}" data-yset="${key}" data-v="${k}">${n}</button>`).join('')}</span>`;
  $('#tab').innerHTML = `<div class="g g2"><div class="card"><h2>Правила</h2>
   <div class="rule"><span>Явор</span><button class="b sm" data-yon>${g.on_ ? 'Выключить' : 'Включить'}</button></div>
   <div class="rule"><span>Что делает сам</span><span class="mute">ищет группы, читает правила, заполняет, о чём группа и насколько она активна</span></div>
   <div class="rule"><span>Что только с твоего «да»</span><span class="mute">включить группу, сменить «можно / нельзя», выключить</span></div>
   <div class="rule"><span>Поиск по стране</span><span>раз в неделю, страны из очереди сразу</span></div>
   <div class="rule"><span>Перепроверка правил</span>${seg('rechecks_day', [[3, '3 в день'], [6, '6 в день'], [12, '12 в день']], s.rechecks_day || 6)}</div>
   <div class="rule"><span>Каждая группа</span><span>раз в 30 дней</span></div>
   <div class="rule"><span>Отказы</span><span class="mute">2+ человека отметили отказ за 90 дней → «через админа»</span></div>
   <div class="rule"><span>Лимит в месяц</span>${seg('month_usd', [[5, '$5'], [10, '$10'], [20, '$20']], s.month_usd || 10)}</div></div>
   <div class="card"><h2>Модель и расходы</h2>
   <div class="rule"><span>Поиск групп</span><span>Claude Sonnet + поиск Firecrawl · ~$0,05–0,15 за страну и сеть</span></div>
   <div class="rule"><span>Перепроверка правил</span><span>Claude Haiku · меньше $0,01 за группу</span></div>
   <div class="rule"><span>О чём группа</span><span>Claude Haiku · каждая группа раз в 30 дней</span></div>
   <div class="rule"><span>Активность Telegram, отказы, мёртвые группы</span><span>без ИИ, бесплатно</span></div>
   <div class="rule"><span>Этот месяц, Явор</span><b>${usd(YV.month)}</b></div>
   <div class="rule"><span>Поиск по городам Болгарии (каталог)</span><b>${usd(YV.month_groups)}</b></div>
   <p class="note">Facebook закрывает группы от роботов, поэтому правила FB-групп Явор читает по описанию в поиске. Если правил не видно, он ставит «через админа» и низкую уверенность.</p></div></div>`;
}
async function yReload() { await Promise.all([loadYavor(), loadOV()]); draw() }
async function saveYavor(p) { const r = await API.rpc('shtab_agent_set', { p_key: 'yavor', p }); const i = OV.agents.findIndex((y) => y.key === 'yavor'); OV.agents[i] = r; toast('Сохранено'); draw() }
document.addEventListener('click', async (e) => {
  const b = (s) => e.target.closest(s); let x;
  try {
    if (x = b('[data-yrv]')) { busy(x, ''); await API.rpc('admin_group_review_decide', { p_id: x.dataset.yrv, p_accept: x.dataset.ok === '1' }); toast(x.dataset.ok === '1' ? 'Принято, каталог обновлён' : 'Оставлено как есть'); return yReload() }
    if (x = b('[data-yplan]')) { await API.rpc('admin_place_plan', { p_id: x.dataset.yplan, p_plan: x.dataset.v || null }); toast(x.dataset.v ? 'В очереди: Явор начнёт в течение часа' : 'Снято с очереди'); return yReload() }
    if (x = b('[data-yadd]')) {
      const nm = ($('#yadd').value || '').trim(); if (nm.length < 2) return toast('Напиши название страны');
      busy(x, 'добавляю и ищу…'); const r = await API.fn({ action: 'shtab_yavor', what: 'add', name: nm });
      toast(r.error === 'not_country' ? `«${nm}» не похоже на страну` : r.exists ? `${r.place} уже есть: поставил в очередь` : r.scan && r.scan.error ? `${r.flag || ''} ${r.place} добавлена, поиск FB не удался: ${r.scan.error}` : `${r.flag || ''} ${r.place} добавлена: ${(r.scan || {}).added || 0} новых кандидатов в Facebook, Telegram в течение часа`);
      return yReload()
    }
    if (x = b('[data-yscan]')) { busy(x, 'ищу…'); const r = await API.fn({ action: 'shtab_yavor', what: 'scan', place: x.dataset.yscan, network: x.dataset.n }); toast(`${r.place}: ${r.added} новых кандидатов${r.again ? `, ${r.again} уже были` : ''}`); return yReload() }
    if (x = b('[data-yfacts]')) { busy(x, 'читаю…'); const r = await API.fn({ action: 'shtab_yavor', what: 'facts', n: 10 }); toast(`Прочитано ${r.read}, исправлено ${r.changed}, активность найдена у ${r.activity}`); return yReload() }
    if (x = b('[data-yrun]')) { busy(x, 'работаю…'); const r = await API.fn({ action: 'shtab_yavor', what: 'run' }); toast(r.off ? 'Явор выключен' : r.budget ? 'Лимит месяца исчерпан' : r.scan ? (r.scan.error ? 'Ошибка поиска: ' + r.scan.error : `${r.scan.place}: ${r.scan.added} новых`) : r.recheck ? `Правила: без изменений ${r.recheck.same}, изменились ${r.recheck.changed}` : r.facts && !r.facts.error ? `Прочитано групп: ${r.facts.read}, исправлено ${r.facts.changed}` : 'Готово'); return yReload() }
    if (b('[data-yon]')) { const g = OV.agents.find((y) => y.key === 'yavor'); return saveYavor({ on_: !g.on_ }) }
    if (x = b('[data-yset]')) return saveYavor({ settings: { [x.dataset.yset]: +x.dataset.v } });
  } catch (er) { toast(er.message === 'budget' ? 'Лимит месяца исчерпан' : 'Ошибка: ' + er.message); if (x) yReload().catch(() => {}) }
});

// ---------- demo: sample data in the browser, nothing is saved ----------
function demoApi() {
  const now = Date.now(), iso = (h) => new Date(now - h * 3600e3).toISOString();
  const agents = [['rada', 'Рада', 'Продажи и консультации', true], ['stoyan', 'Стоян', 'Аналитик', true], ['kalina', 'Калина', 'Статьи Наръчника', true], ['velin', 'Велин', 'Реклама и соцсети', false], ['yavor', 'Явор', 'Каталог групп', true], ['zdravko', 'Здравко', 'Технический директор', true]]
    .map(([key, name, role, on_]) => ({ key, name, role, on_, trust: key === 'stoyan' ? 'report' : 'ask', daily_usd: 1.5, review_hour: key === 'stoyan' ? 9 : 21, settings: key === 'stoyan' ? { weekly: 'mon' } : key === 'kalina' ? { publish: 'owner', briefs: 'ask', pace: 2 } : key === 'yavor' ? { month_usd: 10, rechecks_day: 6 } : {} }));
  const kn = [
    { id: 'k1', scope: 'pro', kind: 'objection', q: 'Зачем платить, если есть ChatGPT?', a: 'ChatGPT отвечает вам, Огледко отвечает вашим клиентам: сам, ночью и на показе, по вашим объектам и часам.', status: 'active', source: 'manual', updated_at: iso(30) },
    { id: 'k2', scope: 'all', kind: 'ban', q: 'Сколько стоит?', a: 'Цены не называть. Сейчас ранний доступ бесплатный, первые брокеры получают −30% навсегда.', status: 'active', source: 'manual', updated_at: iso(40) },
    { id: 'k3', scope: 'pro', kind: 'example', q: 'Можно перенести объявления с imot.bg?', a: 'Пока вручную, но быстро: готовый текст и фото в один клик. Покажу, как добавить объект за 2 минуты.', status: 'pending', source: 'review', chat_id: 'c3', updated_at: iso(2) },
  ];
  const ch = [
    { id: 'c1', page: 'owner', lang: 'ru', turns: 2, cta_click: null, flag: 'error', note: 'Пообещала, что объявление само уйдёт на imot.bg. Такой функции нет, посетитель ушёл.', updated_at: iso(3), msgs: [{ role: 'user', text: 'Здравствуйте, хочу продать квартиру в Варне' }, { role: 'ai', text: 'Здравствуйте! Огледко Owner поможет **продать без агентства**.\n\n- **Фото по комнатам**\n- **Описание на 3 языках**\n\nКакая у вас квартира?' }, { role: 'user', text: 'А на imot.bg оно тоже появится?' }, { role: 'ai', text: 'Да, объявление автоматически появится на imot.bg и OLX.' }] },
    { id: 'c2', page: 'pro', lang: 'bg', turns: 6, cta_click: 'signup', flag: 'good', note: 'Брокер из Бургаса, дошёл до регистрации после вопроса о ночных сообщениях.', updated_at: iso(5), msgs: [{ role: 'user', text: 'Здравейте, имам агенция в Бургас' }, { role: 'ai', text: 'Здравейте! Колко брокери сте в екипа?' }, { role: 'user', text: 'Трима' }, { role: 'ai', text: 'Чудесно. **Ранен достъп** е безплатен за първите брокери.\n\nИскате ли да опитате?', cta: 'signup' }] },
    { id: 'c3', page: 'pro', lang: 'ru', turns: 1, cta_click: null, flag: 'lost', note: 'Спросил про imot.bg, ответ общий, ушёл.', updated_at: iso(8), msgs: [{ role: 'user', text: 'Можно перенести объявления с imot.bg?' }, { role: 'ai', text: 'Огледко работает с порталами: alo.bg обновляется автоматически.' }] },
  ];
  const dec = [
    { id: 'd1', agent: 'rada', kind: 'knowledge', title: 'Рада хочет запомнить новый ответ: «Можно перенести объявления с imot.bg?»', body: 'Пока вручную, но быстро: готовый текст и фото в один клик. Покажу, как добавить объект за 2 минуты.\n\nПочему: трое спросили за неделю, после общего ответа ушли.', payload: { kid: 'k3', chat_id: 'c3' }, created_at: iso(2) },
    { id: 'd2', agent: 'rada', kind: 'info', title: 'Разбор за вчера: 38 разговоров, 2 ошибки', body: 'Обе ошибки на /owner/: Рада обещала автоматическую публикацию на imot.bg. Предложено правило: на imot.bg пока вручную, готовый текст в один клик.', payload: { chat_id: 'c1' }, created_at: iso(10) },
  ];
  dec.push(
    { id: 'd5', agent: 'rada', kind: 'info', title: 'Рада запомнила ответ на возражение: «Зачем мне это, у меня и так есть клиенты?»', body: 'Клиенты есть, а времени нет: секретарь отвечает им ночью и на показе, вы только приходите на показы.\n\nПочему: двое ушли после общего ответа.', payload: { kid: 'k1', kind: 'objection', undo: true }, created_at: iso(3) },
    { id: 'd6', agent: 'kalina', kind: 'info', title: 'Калина попросила голос у брокеров: 2 статьи', body: 'Написала 7 брокерам в Telegram:\n• Сколько стоит квартира в Болгарии?\n• Нужен ли ЛНЧ, чтобы купить квартиру?', payload: { auto: true }, created_at: iso(5) },
    { id: 'd3', agent: 'stoyan', kind: 'advice', title: 'Поиск растёт, но статей мало', body: '«нотариални такси» показывают нас 1 200 раз, но мы на 18-м месте и кликов почти нет. Статья с калькулятором поднимет нас в первую десятку.', payload: { to: 'kalina' }, created_at: iso(30) },
    { id: 'd4', agent: 'stoyan', kind: 'advice', title: 'Owner на русском теряет людей', body: '/owner/ru/: 38 секунд на странице и 1,1% регистраций, в 4 раза хуже /pro/. С телефона 72% уходят с первого экрана.', payload: { to: 'rada' }, created_at: iso(30) });
  const snap = { days: 7, google: true, errors: [], cached_at: iso(0.3),
    db: { reg: { broker: { now: 23, prev: 19 }, owner: { now: 9, prev: 8 }, developer: { now: 2, prev: 1 } }, active: { now: 21, prev: 15 }, rada: { chats: 312, deep: 148, click: 61, signup: 40 } },
    ga: { users: 1240, users_prev: 1107, sessions: 1610, sessions_prev: 1420, new_users: 1010, engaged: 58, landing_users: 820, landing_users_prev: 700, signups: 34,
      channels: [['Organic Search', 310, 14], ['Direct', 240, 9], ['Organic Social', 180, 6], ['Referral', 110, 4], ['Paid Social', 45, 1], ['Unassigned', 35, 0]].map(([name, sessions, signups]) => ({ name, sessions, users: sessions, signups })),
      pages: [['/pro/', 380, 102, 64], ['/', 290, 130, 61], ['/owner/ru/', 160, 38, 31], ['/pro/ceni/', 95, 51, 55], ['/build/', 70, 65, 52]].map(([path, sessions, dur, engaged]) => ({ path, sessions, dur, engaged })) },
    sc: { from: new Date(now - 9 * 864e5).toISOString().slice(0, 10), to: new Date(now - 2 * 864e5).toISOString().slice(0, 10), clicks: 310, impr: 9400, pos: 14.2,
      queries: [['огледко', 420, 96, 1.2], ['нотариални такси при покупка', 1200, 14, 18], ['купить квартиру в болгарии у моря', 860, 22, 11], ['crm за брокери', 40, 6, 4.5]].map(([key, impr, clicks, pos]) => ({ key, impr, clicks, pos })),
      pages: [['https://ogledko.app/', 3100, 140, 8.1], ['https://ogledko.app/pro/', 1800, 90, 9.4]].map(([key, impr, clicks, pos]) => ({ key, impr, clicks, pos })) } };
  const KMD = `---\ntitle: "Нотариални такси 2026: всички разходи при покупка на имот"\ndescription: "Купувачът плаща около 3,5–4% над цената: местен данък, нотариална такса с ДДС и вписване."\ndate: 2026-12-18\ncategory: dokumenti\ntranslation: notarialni-taksi\nfaq:\n  - q: "Кой плаща нотариалните такси?"\n    a: "Обикновено купувачът."\n---\n\nПри покупка на имот през 2026 г. купувачът плаща около **3,5–4% над цената**…\n\n## Накратко\n\n## Нотариална такса\n\n## Местен данък\n`;
  const ka = [
    { id: 'a1', title: 'Нотариални такси 2026: всички разходи при покупка', lang: 'bg', category: 'dokumenti', query: 'нотариални такси', volume: 7300, source: 'plan', stage: 'wait', notes: '', draft_md: KMD, words: 1450, has_draft: true, updated_at: iso(1), brief: { title: 'Нотариални такси 2026', facts: { at: iso(1), items: [
      { fact: 'При материален интерес от 100 001 до 500 000 лв. нотариалната такса е 730,50 лв. + 0,2% за горницата над 100 000 лв.', src: 'Нотариална камара', url: 'https://notary-chamber.bg/sites/default/files/tarifa_za_notarialnite_taksi_km_zakona_za_notariusite_i_notarialnata_deynost.pdf' },
      { fact: 'Данъкът при придобиване на имот се определя от общинския съвет, от 0,1 до 3 на сто.', src: 'lex.bg (текстове на закони)', url: 'https://www.lex.bg/' },
      { fact: 'За вписване на акт се събира такса 0,1 на сто върху цената.', src: 'Агенция по вписванията', url: 'https://www.registryagency.bg/media/filer_public/2026/01/07/tarifa_za_drzhavnite_taksi_sbirani_ot_agentsiiata_po_vpisvaniiata.pdf' }] },
      align: { at: iso(1), edits: [{ old: '| €100 000 | ≈ €338 | €2 500 | €100 | ≈ €2 938 |', new: '| €100 000 | €565 | €3 000 | €100 | €3 665 |', why: 'Нотариальная такса была занижена, взята не из тарифа', url: 'https://notary-chamber.bg/sites/default/files/tarifa_za_notarialnite_taksi_km_zakona_za_notariusite_i_notarialnata_deynost.pdf' }] } },
      check_: { at: iso(1), summary: 'Суммы сходятся с Тарифом нотариусов, структура хорошая. Перед публикацией убрать «7 дни безплатно» в конце.', bad: 1, warn: 2, items: [{ level: 'ok', label: 'Заголовок 57 знаков', note: '' }, { level: 'ok', label: 'Факты с источником', note: 'Тарифа, ЗМДТ, нотариус №617.' }, { level: 'bad', label: 'Пробный период Огледко', note: 'В конце: «7 дни безплатно». Заменить на «ранен достъп».' }, { level: 'warn', label: 'Ссылок на Огледко: 0', note: 'Добавить /imoti/ и /owner/.' }, { level: 'warn', label: 'Нет проверки брокером', note: 'Тема про деньги: добавить reviewed_by.' }] } },
    { id: 'a2', title: 'ЛНЧ за чужденци: как и къде се издава', lang: 'bg', category: 'chuzhdenci', query: 'лнч', volume: 1300, source: 'plan', stage: 'writing', notes: '15.12: отправлено в SEO GEO', updated_at: iso(20), brief: { title: 'ЛНЧ за чужденци: как и къде се издава', query: 'лнч', also: ['лнч за чужденци', 'как се вади лнч'], answer_first: 'Где и за сколько дней выдают ЛНЧ иностранцу, какие документы нужны', outline: ['Какво е ЛНЧ', 'Кой има нужда', 'Документи', 'Къде и колко време', 'Цена'], must: ['пошагово', 'таблица документов'], must_not: ['советы без источника'], links: ['/imoti/ — портал'], faq: ['Колко време отнема?'], sources: ['НАП', 'Закон за търговския регистър'], words: 1200 } },
    { id: 'a3', title: 'Комисионна на брокера: колко е и кой плаща', lang: 'bg', category: 'prodazhba', query: 'комисионна за посредничество', volume: 3400, source: 'plan', stage: 'writing', notes: '', updated_at: iso(30) },
    { id: 'a4', title: 'Договор за наем: образец и какво да проверите', lang: 'bg', category: 'naem', query: 'договор за наем', volume: 2600, source: 'plan', stage: 'brief', notes: '', updated_at: iso(5), brief: { title: 'Договор за наем 2026: образец и 9 клаузи за проверка', query: 'договор за наем', also: ['образец договор за наем', 'договор за наем на апартамент'], answer_first: 'Что обязательно должно быть в договоре и где взять образец', outline: ['Какво трябва да има в договора', 'Депозит', 'Срок и прекратяване', 'Образец', 'Данъци за наемодателя'], must: ['образец для скачивания', 'чек-лист 9 пунктов'], must_not: ['юридические гарантии'], links: ['/owner/ — сдать квартиру самому'], faq: ['Трябва ли договорът да е нотариално заверен?'], sources: ['Закон за задълженията и договорите', 'ЗДДФЛ (НАП)'], words: 1400 } },
    { id: 'a5', title: 'Купить квартиру в Болгарии у моря: с чего начать', lang: 'ru', category: 'chuzhdenci', query: 'купить квартиру в болгарии', volume: 2400, source: 'plan', stage: 'idea', notes: '', updated_at: iso(60) },
    { id: 'a6', title: 'Как да стана брокер на недвижими имоти', lang: 'bg', category: 'brokeri', query: 'как да стана брокер', volume: 600, source: 'plan', stage: 'idea', notes: '', updated_at: iso(70) },
    { id: 'a7', title: 'Предварителен договор за покупко-продажба', lang: 'bg', category: 'pokupka', query: 'предварителен договор', volume: null, source: 'plan', stage: 'idea', notes: '', updated_at: iso(80) },
    { id: 'a8', title: 'Может ли иностранец купить квартиру в Болгарии?', lang: 'ru', category: 'chuzhdenci', audience: 'abroad', query: '', volume: 2400, source: 'kalina', stage: 'wait', notes: 'Вопрос покупателей: спросили 21 раз', has_draft: true, words: 980, updated_at: iso(2), question_id: 'q1',
      draft_md: '---\ntitle: "Может ли иностранец купить квартиру в Болгарии?"\ndescription: "Да: квартиру в здании может купить гражданин любой страны."\nshort: "Да. Квартиру в здании может купить гражданин любой страны, землю не из ЕС — через болгарскую фирму."\ncategory: chuzhdenci\naudience: abroad\n---\n\n## Кто и что может купить\n\n…\n\n> [!GOLOS] Часто ли покупатели из-за рубежа оформляют фирму ради дома с участком?\n\n## Какие нужны документы\n\n…\n\n## Как купить, не прилетая\n\n…',
      check_: { at: iso(2), summary: 'Факты сходятся с Конституцией и Законом за собствеността. Можно публиковать.', bad: 0, warn: 1, items: [{ level: 'ok', label: 'Есть короткий ответ', note: '' }, { level: 'warn', label: 'Мест для голоса брокера: 1', note: 'Добавить ещё одно после раздела о документах.' }] } },
  ];
  ka.forEach((a) => { a.v_ok = a.id === 'a8' ? 1 : 0; a.v_wait = a.id === 'a8' ? 1 : 0; a.audience = a.audience || 'both' });
  const qv = [{ id: 'v1', article_id: 'a8', name: 'Мария Георгиева, брокер, Варна', section: 'Кто и что может купить', kind: 'voice', status: 'ok', body: 'Из моих покупателей из Германии и Израиля фирму ради дома с участком открывает примерно каждый третий. Это занимает около недели и стоит меньше, чем люди думают.' },
    { id: 'v2', article_id: 'a8', name: 'Иван Петров, брокер, София', section: 'Как купить, не прилетая', kind: 'case', status: 'sent', body: 'Прошлой весной покупатель из Тель-Авива купил квартиру по доверенности, ни разу не прилетев. Важно: доверенность у консула, перевод у присяжного переводчика.' }];
  const qq = [
    ['q1', 'Может ли иностранец купить квартиру в Болгарии?', 'ru', 'abroad', ['ru', 'en'], ['de', 'gb', 'il'], ['купить квартиру не гражданину ЕС', 'can I buy property in Bulgaria as UK citizen'], { rada: 14, ask: 2, sc: 5 }, 2400, 'plan', 'a8'],
    ['q2', 'Где жить у моря зимой, чтобы не было пусто?', 'ru', 'abroad', ['ru', 'en', 'pl'], ['de', 'pl'], ['какой курорт живой зимой', 'Sunny Beach in winter empty?'], { rada: 11, ask: 3 }, null, 'new', null],
    ['q3', 'Сколько стоит содержание квартиры у моря в год?', 'ru', 'both', ['bg', 'ru'], [], ['такса поддръжка', 'налог, ток, вода у моря'], { rada: 6, sc: 4 }, 880, 'new', null],
    ['q4', 'Нужен ли ЛНЧ, чтобы купить квартиру?', 'ru', 'abroad', ['ru', 'en'], [], [], { ask: 2, sc: 3 }, 1300, 'new', null],
    ['q5', 'Наем без договор — какво рискувам?', 'bg', 'in', ['bg'], [], ['без договор за наем'], { rada: 3, sc: 1 }, 600, 'new', null],
    ['q6', 'Какви документи да поискам от продавача?', 'bg', 'in', ['bg'], [], ['документи при покупка на апартамент'], { rada: 4 }, null, 'later', null],
  ].map(([id, text, lang, aud, langs, countries, variants, src, volume, status, article_id]) => ({ id, text, lang, aud, langs, countries, variants, src, hits: Object.values(src).reduce((x, y) => x + y, 0), volume, status, article_id, category: 'pokupka', updated_at: iso(3) }));
  dec.push({ id: 'd5', agent: 'yavor', kind: 'info', title: 'Явор нашёл 4 группы: 🇫🇷 Франция, Facebook', body: 'Они в каталоге среди кандидатов, с оценкой правил для брокера и собственника. Проверь и включи в каталоге групп, вкладка «Кандидаты».', payload: { place: 'fr' }, created_at: iso(4) });
  const yp = [['bg', 'Болгария', '🇧🇬', 'ready', 122, 97, 103, 108, 14, 0], ['de', 'Германия', '🇩🇪', 'ready', 15, 9, 11, 15, 0, 1], ['fr', 'Франция', '🇫🇷', 'searching', 0, 0, 0, 0, 0, 4], ['gb', 'Великобритания', '🇬🇧', 'queued', 0, 0, 0, 0, 0, 0], ['il', 'Израиль', '🇮🇱', 'queued', 0, 0, 0, 0, 0, 1]]
    .map(([id, name, flag, plan, groups, broker_ok, owner_ok, f, t, cand], i) => ({ id, name, flag, plan, sort: i * 10, groups, broker_ok, owner_ok, fb: f, tg: t, cand, scans: id === 'fr' ? { fb: { last_at: iso(4), found: 4, error: null } } : id === 'de' ? { fb: { last_at: iso(50), found: 2, error: null }, tg: { last_at: iso(49), found: 0, error: null } } : {} }));
  const yr = [
    { id: 'r1', kind: 'rules', note: 'В описании группы появилось: реклама только после согласования с админом.', created_at: iso(6), proposal: { broker_access: 'admin', owner_access: 'admin', rules_quote: 'Werbung nur nach Absprache mit den Admins', was: { broker_access: 'ok', owner_access: 'ok' } }, group: { id: 'g1', name: 'Bulgarien Nessebar Byala Sweti Vlas wohnen', url: 'facebook.com/groups/267004650972774', network: 'fb', place_id: 'de', broker_access: 'ok', owner_access: 'ok' } },
    { id: 'r2', kind: 'rejects', note: '3 пользователей отметили, что пост отклонили или удалили (90 дней). Предлагаю «через админа».', created_at: iso(20), proposal: { broker_access: 'admin', n: 3 }, group: { id: 'g2', name: 'Expats in Bourgas', url: 'facebook.com/groups/expatsinburgas', network: 'fb', place_id: 'bg', broker_access: 'ok', owner_access: 'ok' } },
    { id: 'r3', kind: 'dead', note: 'Группы больше нет или она стала закрытой (проверка t.me). Предлагаю выключить.', created_at: iso(26), proposal: { enabled: false }, group: { id: 'g3', name: 'Аренда Варна чат', url: 't.me/arenda_varna_chat', network: 'tg', place_id: 'bg-varna', broker_access: 'ok', owner_access: 'ok', enabled: true, alive: false } },
  ];
  const ylog = [{ at: iso(4), what: 'scan', place: 'fr', network: 'fb', found: 4 }, { at: iso(6), what: 'rules', group: yr[0].group.name, status: 'new' }, { at: iso(20), what: 'rejects', group: 'Expats in Bourgas', status: 'new' }, { at: iso(49), what: 'scan', place: 'de', network: 'tg', found: 0 }, { at: iso(50), what: 'scan', place: 'de', network: 'fb', found: 2 }];
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(now - (29 - i) * 864e5); const n = Math.round(12 + i * 1.1 + 6 * Math.sin(i / 2)); return { d: d.toISOString().slice(0, 10), n, c: Math.round(n * 0.12) } });

  // 110: Здравко — примерный обход
  const zc = [['site', '/', 'ogledko.app (портал)', 310], ['site', '/pro/', 'Pro для брокеров', 280], ['site', '/owner/', 'Owner для собственников', 290], ['site', '/build/', 'Build для застройщиков', 300], ['site', '/ru/', 'Русская версия', 300], ['site', '/en/', 'Английская версия', 290], ['site', '/blog/', 'Блог', 260], ['site', '/voprosy/', 'Вопросы', 270], ['site', '/ceni/', 'Цены', 250], ['site', '/sitemap.xml', 'sitemap.xml', 120],
    ['cab', '/login/', 'Вход', 240], ['cab', '/app/', 'Кабинет Pro', 400], ['cab', '/owner/app/', 'Кабинет Owner', 380], ['cab', '/build/app/', 'Кабинет Build', 440], ['cab', '/shtab/', 'Штаб', 300], ['cab', 'live', 'Живая ссылка объекта', 610],
    ['svc', 'db', 'База Supabase', 40], ['svc', 'auth', 'Вход по почте и паролю', 120], ['svc', 'storage', 'Фото и файлы', 90], ['svc', 'fn-telegram', 'Функция telegram (Рада, бот, кабинеты)', 600], ['svc', 'fn-build', 'Рада проекта Build', 300], ['svc', 'tg', 'Telegram-бот', 200], ['svc', 'ai', 'ИИ (Anthropic)', 180], ['svc', 'ai-cap', 'Расход ИИ за сутки', null, '$1,42 из $40'], ['svc', 'mail', 'Почта Brevo', 220], ['svc', 'vercel', 'Vercel (выкладки)', null, 'нет ключа VERCEL_TOKEN', 1],
    ['cron', 'ogledko-remind', 'Напоминания брокерам', null, 'каждые 5 мин'], ['cron', 'ogledko-shtab', 'Штаб (Рада, Стоян, Калина)', null, 'каждые 10 мин'], ['cron', 'ogledko-leads', 'Заявки и звонки', null, 'каждые 1 мин'], ['cron', 'ogledko-groups', 'Группы (Явор)', null, 'каждые час'], ['cron', 'ogledko-digest', 'Сводки брокерам', null, 'каждые час'], ['cron', 'ogledko-auto', 'CRM авто-задачи', null, 'каждые сутки'], ['cron', 'ogledko-tech', 'Здравко сам (сторож)', null, 'каждые 5 мин'],
    ['sec', 'rls', 'RLS на всех таблицах', null, '118 из 118'], ['sec', 'buckets', 'Открытые хранилища', null, 'brokers, site · ожидаемо'], ['sec', 'src', 'Исходники не видны с сайта', null, '/supabase/ → 404'], ['sec', 'headers', 'Заголовки защиты и HTTPS', null, 'nosniff, frame, HSTS'], ['sec', 'hits', 'Всплески запросов', null, 'спокойно'], ['sec', 'logins', 'Входы за сутки', null, '14'], ['sec', 'domain', 'Домен и SSL', null, 'нет ключа VERCEL_TOKEN', 1], ['sec', 'advisors', 'Советы Supabase', null, 'нет ключа SUPABASE_ACCESS_TOKEN', 1]]
    .map(([grp, k, label, ms, info, w]) => ({ key: grp + ':' + k, grp, label, ok: true, warn: !!w, ms, info: info || '', fails: 0, at: iso(0.07) }));
  const zi = [
    { id: 'z1', key: 'cab:live', title: 'Живая ссылка объекта: ответ 500', status: 'code', need_code: true, code_note: 'Живая ссылка объекта (cab:live): ответ 500 у объектов без фото', actions: [], started_at: iso(2), ended_at: iso(1.7) },
    { id: 'z2', key: 'cron:ogledko-remind', title: 'Напоминания брокерам: упал: timeout', status: 'fixed', need_code: false, actions: [{ at: iso(6.8), what: 'rerun', ok: true, note: 'повторил крон' }], started_at: iso(6.9), ended_at: iso(6.7) },
    { id: 'z3', key: 'svc:ai', title: 'ИИ (Anthropic): у Anthropic сбой: minor', status: 'gone', need_code: false, actions: [], started_at: iso(30), ended_at: iso(29.5) },
  ];
  const zt = () => ({ checks: zc, last: { at: iso(0.07), total: zc.length, bad: 0, warn: 3 }, up30: 99.96, week: { n: zi.length, fixed: 2 },
    days: Array.from({ length: 30 }, (_, i) => ({ d: new Date(now - (29 - i) * 864e5).toISOString().slice(0, 10), up: i === 11 ? 97.2 : i === 22 || i === 28 ? 99.3 : 100, n: 288 })), incidents: zi });
  dec.push({ id: 'dz', agent: 'zdravko', kind: 'tech', title: 'Здравко просит ключ VERCEL_TOKEN', body: 'Без него я не вижу ошибки выкладки, срок домена и не могу откатить сайт. Создай ключ: vercel.com/account/settings/tokens → Create и вставь в Supabase → Edge Functions → Secrets как VERCEL_TOKEN. Это 1 минута, всё остальное сделаю сам.', payload: { secret: 'VERCEL_TOKEN' } },
    { id: 'dz2', agent: 'zdravko', kind: 'info', title: 'Здравко: сбой закрыт', body: '• Напоминания брокерам: упал: timeout — повторил крон, 12 мин' });
  const yf = { total: 175, read: 64, by_admin: 3, activity: { 3: 11, 2: 19, 1: 8, 0: 2, none: 135 }, changes: [
    { at: iso(1), group: 'Парцели и земя край Варна', was: { kind: 're' }, now: { kind: 're', types: ['plot'] }, why: 'в описании только участки и земля' },
    { at: iso(3), group: 'Русские в Болгарии: общение', was: { kind: 're' }, now: { kind: 'com' }, why: 'это чат сообщества, не группа объявлений' }] };
  const F = {
    shtab_tech_state: zt,
    shtab_tech_close: ({ p_id }) => { const i = zi.find((x) => x.id === p_id); i.status = 'fixed'; i.ended_at = i.ended_at || new Date().toISOString() },
    shtab_overview: () => ({ reg: { broker: { now: 23, prev: 17 }, owner: { now: 9, prev: 6 }, developer: { now: 1, prev: 0 } }, chats: { now: 214, prev: 180, click: 24, clickp: 23, today: 42 }, days, ai: { month: 18.4, rada: 11.2, rada_coach: 0.9, users: 6.3, today: 0.7 }, spent: { rada: { today: 0.12, month: 0.6 }, stoyan: { today: 0.03, month: 0.14 }, kalina: { today: 1.52, month: 0.42 }, yavor: { today: 0, month: 0.04 } }, agents, decisions: dec.filter((d) => !d.done), pending: kn.filter((k) => k.status === 'pending').length }),
    shtab_rada_stats: () => ({ pro: { chats: 126, deep: 61, click: 18, signup: 14, errors: 1 }, owner: { chats: 58, deep: 30, click: 5, signup: 5, errors: 2 }, build: { chats: 9, deep: 4, click: 1, signup: 0, errors: 0 }, portal: { chats: 21, deep: 12, click: 3, signup: 0, errors: 0 } }),
    shtab_know_list: () => kn.filter((k) => k.status !== 'off'),
    shtab_know_save: ({ p }) => { let k = kn.find((y) => y.id === p.id); if (k) Object.assign(k, p); else kn.unshift(k = { ...p, id: 'k' + Math.random(), status: p.status || 'active', updated_at: new Date().toISOString() }); return k },
    shtab_know_del: ({ p_id }) => { kn.find((k) => k.id === p_id).status = 'off' },
    shtab_chats: ({ p_page, p_flag }) => ch.filter((c) => (!p_page || c.page === p_page) && (!p_flag || (p_flag === 'click' ? c.cta_click : c.flag === p_flag))),
    shtab_chat_flag: ({ p_id, p_flag }) => { ch.find((c) => c.id === p_id).flag = p_flag },
    shtab_decide: ({ p_id, p_ok, p_text }) => { const d = dec.find((y) => y.id === p_id); d.done = true; const k = d.payload.kid && kn.find((y) => y.id === d.payload.kid); if (k) { k.status = p_ok ? 'active' : 'off'; if (p_text) k.a = p_text } },
    shtab_yavor_state: () => ({ places: yp, reviews: yr.filter((r) => !r.done).length, reviews_by: yr.filter((r) => !r.done).reduce((o, r) => (o[r.kind] = (o[r.kind] || 0) + 1, o), {}), cand: 6, recheck_due: 7, rechecked_30: 12, month: 1.84, month_groups: 0.62, log: ylog }),
    shtab_yavor_facts: () => yf,
    admin_group_reviews: () => yr.filter((r) => !r.done),
    admin_group_review_decide: ({ p_id }) => { yr.find((r) => r.id === p_id).done = true; return { ok: true } },
    admin_place_plan: ({ p_id, p_plan }) => { yp.find((p) => p.id === p_id).plan = p_plan },
    shtab_agent_set: ({ p_key, p }) => { const a = agents.find((x) => x.key === p_key); const st = Object.assign({}, a.settings, p.settings || {}); Object.assign(a, p, { settings: st }); return a },
    shtab_stoyan_last: () => ({ weekly: [{ id: 'w1', created_at: iso(30), summary: { headline: 'Посетителей +12%, регистраций 34. Больше всего теряем людей до разговора с Радой.', items: [{ title: 'Поиск растёт, но статей мало', text: 'Запросы про нотариальные таксы показывают нас, но мы на 18-м месте.' }] } }] }),
    shtab_kalina_list: () => ({ items: ka, questions: qq, asks: 2, q_last: iso(9), sc: snap.sc, month: 0.42 }),
    shtab_q_set: ({ p_id, p }) => { const q = qq.find((y) => y.id === p_id); Object.assign(q, p); if (p.status === 'plan' && !q.article_id) { const a = { id: 'a' + Math.random().toString(36).slice(2, 7), title: q.text, lang: q.lang, category: q.category, audience: q.aud, query: '', source: 'kalina', stage: 'idea', notes: 'Вопрос покупателей: спросили ' + q.hits + ' раз', v_ok: 0, v_wait: 0, updated_at: new Date().toISOString() }; ka.unshift(a); q.article_id = a.id } return q },
    shtab_qa_voices: ({ p_article }) => qv.filter((v) => v.article_id === p_article),
    shtab_qa_voice_save: ({ p }) => { let v = p.id && qv.find((y) => y.id === p.id); if (v) Object.assign(v, p); else qv.push(v = { ...p, id: 'v' + Math.random() }); const a = ka.find((y) => y.id === v.article_id); a.v_ok = qv.filter((y) => y.article_id === a.id && y.status === 'ok').length; a.v_wait = qv.filter((y) => y.article_id === a.id && y.status === 'sent').length; return v },
    shtab_kalina_publish: ({ p_id, p_slug }) => { const a = ka.find((y) => y.id === p_id); if (!a.v_ok) throw new Error('Нужен хотя бы один голос брокера'); if (a.check_ && a.check_.bad) throw new Error('В проверке есть пункты «исправить»'); Object.assign(a, { stage: 'published', slug: p_slug, url: 'https://ogledko.app' + KBASE[a.lang] + p_slug + '/' }); return a },
    shtab_kalina_unpublish: ({ p_id }) => { const a = ka.find((y) => y.id === p_id); a.stage = 'wait'; return a },
    shtab_kalina_get: ({ p_id }) => ka.find((a) => a.id === p_id),
    shtab_kalina_save: ({ p }) => { let a = p.id && ka.find((y) => y.id === p.id); if (a) { Object.assign(a, p, { updated_at: new Date().toISOString() }); if (p.draft_md && ['idea', 'brief', 'writing', 'wait'].includes(a.stage)) { a.stage = 'review'; a.check_ = null } a.has_draft = !!a.draft_md } else ka.unshift(a = { id: 'a' + Math.random(), stage: 'idea', source: 'manual', notes: '', ...p, updated_at: new Date().toISOString() }); return a },
    shtab_kalina_stage: ({ p_id, p_stage }) => { const a = ka.find((y) => y.id === p_id); a.stage = p_stage; a.updated_at = new Date().toISOString(); return a },
    shtab_forward: ({ p_id, p_to }) => { const d = dec.find((y) => y.id === p_id); d.done = true; if (p_to !== 'kalina') return {}; const a = { id: 'a' + (ka.length + 10), title: d.title, lang: 'bg', category: 'pazar', query: '', volume: 0, source: 'stoyan', stage: 'idea', notes: d.body, updated_at: new Date().toISOString() }; ka.unshift(a); return { article: a.id } },
  };
  const rf = {};
  F.shtab_rada_facts = () => rf;
  F.shtab_rada_fact_save = ({ p_scope, p_body }) => { if (p_body) rf[p_scope] = { body: p_body, at: new Date().toISOString() }; else delete rf[p_scope]; return rf };
  API.rpc = async (fn, a) => JSON.parse(JSON.stringify(F[fn](a || {}) ?? null));
  API.fn = async (b) => { await new Promise((r) => setTimeout(r, 700)); if (b.action === 'shtab_review') return { reviewed: 12, proposals: 1 };
    if (b.action === 'shtab_rada_code') return { pro: 'ОГЛЕДКО (ogledko.app) — AI secretary + CRM for real estate brokers in Bulgaria. Slogan of Огледко Pro: «Брокер на автопилот».\nWHAT IT DOES:\n- The AI secretary answers clients 24/7 in Telegram, on the listing page and by email.\n- CRM: clients, viewings, deals, commission.\n- Listings with AI photos, descriptions in 3 languages, publishing to alo.bg and groups.\nACCESS: early access is free for the first brokers; founders get −30% forever. Do not name prices.', owner: 'OGLEDKO OWNER (ogledko.app/owner/) is for private owners in the Varna and Burgas areas. The listing goes on the Огледко portal; the phone number is never shown.'.padEnd(260, ' '), build: 'OGLEDKO BUILD (ogledko.app/build/) is for developers: chess board of units, reservations 72 h, partner brokers, payment plans, the project page on the portal.'.padEnd(260, ' '), portal: 'BUYING A HOME IN BULGARIA (general guide, not legal advice): EU citizens buy flats and land; others buy flats freely and land through a Bulgarian company.'.padEnd(260, ' '), app: 'THE APP (cabinet ogledko.app/app/). Днес = today, Клиенти = clients, Огледи = viewings, Имоти = listings, Профил = profile, Глас = voice in Questions.'.padEnd(260, ' ') };
    if (b.action === 'shtab_stoyan') return JSON.parse(JSON.stringify(snap));
    if (b.action === 'shtab_stoyan_week') return { ok: true, items: 2 };
    if (b.action === 'shtab_yavor') { if (b.what === 'facts') { yf.read = Math.min(yf.total, yf.read + 10); return { read: 10, changed: 2, activity: 3 } } if (b.what === 'add') { const id = 'pl'; if (yp.some((p) => p.id === id)) return { exists: true, id, place: 'Польша' }; yp.push({ id, name: 'Польша', flag: '🇵🇱', plan: 'searching', sort: 100, groups: 0, broker_ok: 0, owner_ok: 0, fb: 0, tg: 0, cand: 5, scans: { fb: { last_at: new Date().toISOString(), found: 5, error: null } } }); return { added_place: true, id, place: 'Польша', flag: '🇵🇱', scan: { added: 5 } } } if (b.what === 'scan') { const p = yp.find((x) => x.id === b.place); p.scans[b.network] = { last_at: new Date().toISOString(), found: 3, error: null }; p.cand += 3; if (p.plan === 'queued') p.plan = 'searching'; return { place: p.name, network: b.network, added: 3, again: 1 } } return { recheck: { same: 1, changed: 0, noinfo: 0 } } }
    if (b.action === 'shtab_kalina_questions') { qq.forEach((q) => { if (q.status === 'new') { q.src.rada = (q.src.rada || 0) + 1; q.hits++ } }); return { added: 0, merged: 3, seen: 9 } }
    if (b.action === 'shtab_kalina_ask') return { reply: 'Дальше **договор аренды**: по нему ищут ~2 600 раз в месяц, и это те же люди, что снимают через брокеров.\n\n- задание уже готово, осталось нажать «Написать статью»\n- потом ЛНЧ (он уже пишется)\n\nНотариальные таксы ждут тебя: там одна правка.' };
    if (b.action === 'shtab_kalina_brief') { const a = ka.find((y) => y.id === b.id); a.brief = { title: a.title, query: a.query || a.title, also: [], answer_first: 'Главный вопрос читателя и ключевая цифра', outline: ['Накратко', 'Как работи', 'Колко струва', 'Чести грешки'], must: ['таблица', 'FAQ'], must_not: ['цены Огледко'], links: ['/imoti/ — портал'], faq: ['Колко време отнема?'], sources: ['НАП'], words: 1200 }; if (a.stage === 'idea') a.stage = 'brief'; return { brief: a.brief } }
    if (b.action === 'shtab_indexnow') return { ok: true, status: 200 };
    if (b.action === 'shtab_rada_advice') { const d = dec.find((y) => y.id === b.id); d.done = true; kn.unshift({ id: 'k9', scope: 'owner', kind: 'example', q: 'Сколько я заплачу, если сдам квартиру через Огледко?', a: 'Сразу назвать главное: кабинет собственника бесплатный, комиссию берёт только брокер, если вы его выберете. Потом одним вопросом уточнить город.', status: 'pending', source: 'review', updated_at: new Date().toISOString() }); dec.unshift({ id: 'd9', agent: 'rada', kind: 'knowledge', title: 'Рада по совету Стояна: новый ответ «Сколько я заплачу, если сдам квартиру через Огледко?»', body: 'Сразу назвать главное: кабинет собственника бесплатный, комиссию берёт только брокер, если вы его выберете. Потом одним вопросом уточнить город.\n\nПочему: на /owner/ru/ 72% уходят с первого экрана, а первый вопрос в чате почти всегда про деньги.', payload: { kid: 'k9', scope: 'owner', kind: 'example', from: 'stoyan' }, created_at: new Date().toISOString() }); return { ok: true, proposals: 1 } }
    if (b.action === 'voice_tidy') return { text: String(b.text).replace(/\s*(ну|эээ|значит),?\s*/gi, ' ').trim(), removed: [] };
    if (b.action === 'shtab_kalina_style') { const a = ka.find((y) => y.id === b.id); const n = (a.draft_md || '').length; a.draft_md = (a.draft_md || '').replace(/В целом, |Стоит отметить, что /g, ''); return { ok: true, before: n, after: Math.round(n * 0.86) } }
    if (b.action === 'shtab_kalina_images') { const a = ka.find((y) => y.id === b.id); let md = (a.draft_md || '').replace(/^!\[[^\]]*\]\([^)]*\)\n?/gm, '').replace(/^image(?:_alt)?:.*\n/gm, ''); md = md.replace(/^---\n/, '---\nimage: "' + location.origin + '/assets/hero/sea.jpg"\nimage_alt: "Морето край Варна"\n'); const m = /^## .+$/m.exec(md); if (m) { const i = md.indexOf('\n\n', m.index + m[0].length + 2); md = md.slice(0, i) + '\n\n![Жилищна сграда в Болгарии](' + location.origin + '/guide/cover.jpg "Так выглядят новые дома у моря")' + md.slice(i) } a.draft_md = md; return { ok: true, n: 2, cost: 0.11 } }
    if (b.action === 'shtab_kalina_write') { const a = ka.find((y) => y.id === b.id); a.draft_md = `---\ntitle: ${a.title}\ndescription: Короткий ответ и разбор по разделам.\ndate: 2026-12-21\nshort: Пример черновика Калины для демо.\ncategory: drugi\naudience: both\n---\n\nПример текста.\n\n## Раздел 1\n\nТекст раздела.\n\n> [!GOLOS] Что сказать брокеру?\n\n## Раздел 2\n\nАренда около €500 (проверить).\n\n> [!GOLOS] Как на практике?\n\n## Раздел 3\n\nИтог.`; a.stage = 'review'; return { ok: true, len: a.draft_md.length } }
    if (b.action === 'shtab_kalina_check') { const a = ka.find((y) => y.id === b.id); a.check_ = { at: new Date().toISOString(), summary: 'Можно публиковать: факты с источниками, структура понятная.', bad: 0, warn: 1, items: [{ level: 'ok', label: 'Факты с источником', note: '' }, { level: 'warn', label: 'Нет проверки брокером', note: 'Лучше добавить reviewed_by.' }] }; a.stage = 'wait'; return { check: a.check_, stage: 'wait' } }
    if (b.action === 'shtab_kalina_translate') { const a = ka.find((y) => y.id === b.id), n = { ...a, id: 'a' + Math.random(), lang: b.lang, stage: 'review', source: 'translation', check_: null, notes: 'Перевод с ' + a.lang.toUpperCase() }; ka.unshift(n); return { id: n.id } }

    if (b.action === 'shtab_stoyan_ask') return { reply: 'За 7 дней **21 из 34** новых аккаунтов начали работать.\n\n- Google поиск: 14 регистраций\n- Прямые заходы: 9\n- Соцсети: 6\n\nЛучше всех по качеству соцсети: 5 из 6 уже добавили объект.' };
    return { reply: 'Сейчас у нас **ранний доступ**: для первых брокеров всё бесплатно, без карты.\n\n- **Секретарь** отвечает клиентам\n- **CRM** заполняется сама\n\nСколько у вас объектов?' } };
}

// ---------- start ----------
(async () => {
  if (DEMO) { demoApi(); window.ME = { first: 'Ильгиз', id: 'me' }; $('#demo').innerHTML = '<div class="demo">Демо: примерные данные, ничего не сохраняется.</div>'; $('#admLink').href = '/adm/?demo' }
  else {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { $('#gate').innerHTML = 'Войди в кабинет Огледко (<a href="/login/?next=/shtab/">вход</a>) и открой эту страницу снова.'; return }
    const { data: p } = await sb.from('profiles').select('is_admin,full_name').eq('id', session.user.id).maybeSingle();
    if (!p || !p.is_admin) { $('#gate').textContent = 'Только для владельца Огледко.'; return }
    window.ME = { first: String(p.full_name || '').split(' ')[0], id: session.user.id };
  }
  try { await loadOV() } catch (e) { $('#gate').textContent = 'Ошибка: ' + e.message + (/function|schema cache/i.test(e.message) ? ' (нужна миграция 069_shtab.sql)' : ''); return }
  $('#hello').textContent = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#gate').style.display = 'none'; $('#app').style.display = 'block';
  await go();
})();
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'kvs') { const h = kvHint(window._KCUR || {}, e.target.value), el = document.getElementById('kvhint'); if (el) el.textContent = h ? 'Калина спрашивает: ' + h : '' } });
