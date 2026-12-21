/* Огледко Pro — видео от снимките на имота (Имоти → имот → «Направи видео»).
   Роликът 1080×1920 се сглобява в браузъра на брокера: canvas → WebCodecs (H.264) → MP4 (vendor/mp4-muxer.js).
   Звуците са готови AAC кадри от assets/video/ (прави ги tools/video/sounds.py), затова не трябва AAC кодер.
   Лимит: rpc video_quota / video_take (108_video.sql). Нужни: i18n.js, equip.js, og-infra.js, og-types.js, slug.js, photo-ai.js.
   cfg = { prop, sb, purl(path)->url, prof, toast, plans() } */
(function () {
const T = s => window.OG_T ? OG_T(s) : s;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.OG_ADD && OG_ADD({
 'Видео от снимките': ['Видео из фото', 'Video from photos'],
 'Вертикален клип до 30 секунди за Reels, TikTok, WhatsApp и Viber: снимките се движат, с цена, надписи и вашия телефон.': ['Вертикальный ролик до 30 секунд для Reels, TikTok, WhatsApp и Viber: фото в движении, цена, подписи и ваш телефон.', 'A vertical clip of up to 30 seconds for Reels, TikTok, WhatsApp and Viber: moving photos with the price, captions and your phone number.'],
 'Направи видео': ['Сделать видео', 'Make a video'],
 'За видео са нужни поне 3 снимки.': ['Для видео нужно минимум 3 фото.', 'A video needs at least 3 photos.'],
 'Език на надписите': ['Язык подписей', 'Caption language'], 'Звук': ['Звук', 'Sound'],
 'Без звук': ['Без звука', 'No sound'], 'Видеото ще е без звук': ['Видео будет без звука', 'The video will be silent'], 'Смени': ['Сменить', 'Change'], 'Скрий': ['Скрыть', 'Hide'],
 'Чуй': ['Послушать', 'Listen'], 'Спри звука': ['Остановить звук', 'Stop sound'],
 'Кадри и надписи': ['Кадры и подписи', 'Shots and captions'], 'от 3 до 8 снимки': ['от 3 до 8 фото', '3 to 8 photos'],
 'Заглавие': ['Заголовок', 'Title'], 'Втори ред': ['Вторая строка', 'Second line'], 'Първи кадър: вид, цена и площ': ['Первый кадр: тип, цена и площадь', 'First shot: type, price and area'],
 'Покажи телефона ми накрая': ['Показать мой телефон в конце', 'Show my phone number at the end'],
 'Подготвям снимките…': ['Готовлю фото…', 'Preparing the photos…'], 'Правя видеото…': ['Собираю видео…', 'Making the video…'], 'Не затваряйте страницата.': ['Не закрывайте страницу.', 'Keep this page open.'],
 'Видеото е готово': ['Видео готово', 'Your video is ready'], 'Свали видеото': ['Скачать видео', 'Download video'], 'Промени и направи отново': ['Изменить и собрать заново', 'Edit and make again'],
 'Видеото не се пази в Огледко. Свалете го или го изпратете сега.': ['Видео не хранится в Огледко. Скачайте или отправьте его сейчас.', 'Ogledko does not store the video. Download or send it now.'],
 'Остават видеа за 30 дни:': ['Осталось видео на 30 дней:', 'Videos left for 30 days:'], 'Видеа без ограничение по вашия план': ['Видео без ограничений по вашему тарифу', 'Unlimited videos on your plan'],
 'За този имот вече има видео този месец, новото не се брои.': ['По этому объекту видео уже было в этом месяце, новое не считается.', 'This property already had a video this month, so a new one is not counted.'],
 'Видеата влизат в тарифите «Старт» (5 на месец) и «ИИ секретар» (30 на месец).': ['Видео входят в тарифы «Старт» (5 в месяц) и «ИИ-секретарь» (30 в месяц).', 'Videos are included in Start (5 a month) and AI secretary (30 a month).'],
 'Стигнахте лимита за видеа за 30 дни. Имотите, за които вече имате видео, може да правите отново.': ['Лимит видео за 30 дней исчерпан. Объекты, по которым видео уже было, можно собирать заново.', 'You have reached the 30-day video limit. You can still remake videos for properties you already used.'],
 'Виж тарифите': ['Посмотреть тарифы', 'See plans'],
 'Този браузър не може да прави видео. Отворете Огледко в нов Chrome, Edge или Safari.': ['Этот браузер не умеет собирать видео. Откройте Огледко в свежем Chrome, Edge или Safari.', 'This browser cannot make videos. Open Ogledko in a recent Chrome, Edge or Safari.'],
 'Видеото не се получи. Опитайте отново.': ['Видео не получилось. Попробуйте ещё раз.', 'The video did not work. Please try again.'],
 'Снимките не се заредиха. Проверете връзката и опитайте отново.': ['Фото не загрузились. Проверьте связь и попробуйте ещё раз.', 'The photos did not load. Check your connection and try again.'],
 'Нагоре': ['Выше', 'Move up'], 'Надолу': ['Ниже', 'Move down'], 'Във видеото': ['В видео', 'In the video']
});
// ---------- сцена (координати 1080×1920) ----------
const W = 1080, H = 1920, FPS = 30, S = 3.2, X = .45, OUT = 4.8, MIN = 3, MAX = 8;
const RED = '#c8102e', INK = '#1b1a17', LINEN = '#f7f1e6';
const U = (n, w = 700) => `${w} ${n}px Unbounded, Manrope, sans-serif`, M = (n, w = 700) => `${w} ${n}px Manrope, sans-serif`;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => 1 - Math.pow(1 - cl(k), 3);
const dur = n => n * S + OUT;
// ---------- надписи ----------
const ROOM = { 'Хол': ['Гостиная', 'Living room'], 'Кухня': ['Кухня', 'Kitchen'], 'Спалня': ['Спальня', 'Bedroom'], 'Детска': ['Детская', 'Kids’ room'], 'Кабинет': ['Кабинет', 'Study'], 'Баня': ['Ванная', 'Bathroom'], 'Тоалетна': ['Туалет', 'Toilet'], 'Коридор': ['Коридор', 'Hallway'], 'Тераса': ['Терраса', 'Terrace'], 'Гледка': ['Вид', 'View'], 'Вход и фасад': ['Вход и фасад', 'Entrance'], 'Двор': ['Двор', 'Yard'], 'Паркинг': ['Парковка', 'Parking'] };
const RGRP = { 'Хол': ['sofa', 'corner_sofa', 'sofa_bed', 'tv', 'ac', 'fireplace', 'dining_table'], 'Кухня': ['fridge', 'stove', 'hob', 'oven', 'dishwasher', 'microwave', 'coffee_machine', 'washer'], 'Спалня': ['bed_double', 'bed_single', 'wardrobe', 'ac', 'dresser'], 'Детска': ['bed_single', 'bunk_bed', 'desk', 'wardrobe'], 'Кабинет': ['desk', 'office_chair', 'bookcase'], 'Баня': ['shower', 'bathtub', 'washer', 'boiler'], 'Тераса': ['balcony_furniture'] };
const W3 = { bg: { complex: ['Сградата и дворът', 'Удобства', 'Още предимства'], perM: ' на месец', ask: 'Цена при запитване', rooms: '-стаен апартамент', code: 'Обява' }, ru: { complex: ['Дом и территория', 'Удобства', 'Ещё плюсы'], perM: ' в месяц', ask: 'Цена по запросу', rooms: '-комнатная квартира', code: 'Объект' }, en: { complex: ['Building and grounds', 'Amenities', 'More to like'], perM: ' a month', ask: 'Price on request', rooms: '-room apartment', code: 'Listing' } };
const ix = { bg: 0, ru: 1, en: 2 };
const low = (s, i) => i && !/^.[A-ZА-Я]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
const list = a => a.map(low).join(', ');
const place = (s, lg) => { if (!s) return ''; if (s === 'Център') return ['Център', 'Центр', 'Centre'][ix[lg]]; if (lg !== 'en' || !window.OG_SLUG) return s; return s.split(/(\s+)/).map(w => { const x = OG_SLUG.lat(w); return x ? x.charAt(0).toUpperCase() + x.slice(1) : w; }).join(''); };
const money = n => '€' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
const price = (p, lg) => p.price != null && p.price !== '' ? money(+p.price) : W3[lg].ask;
const STAEN = { 'Едностаен': 1, 'Двустаен': 2, 'Тристаен': 3, 'Четиристаен': 4 };
const typeName = (p, lg) => { const r = STAEN[p.type] || parseInt(p.rooms, 10); if ((p.type === 'Апартамент' || STAEN[p.type]) && r) return lg === 'bg' ? ['', 'Едностаен', 'Двустаен', 'Тристаен', 'Четиристаен'][r] ? ['', 'Едностаен', 'Двустаен', 'Тристаен', 'Четиристаен'][r] + ' апартамент' : r + '-стаен апартамент' : r + W3[lg].rooms; return window.OGT ? OGT.t(p.type, lg) : p.type; };
const areaTx = (p, lg) => p.area ? String(p.area).replace('.', lg === 'en' ? '.' : ',') + (lg === 'ru' ? ' м²' : lg === 'bg' ? ' кв.м' : ' m²') : '';
function captions(p, lg, paths) {
  const eq = p.equipment || [], rb = p.rooms_by || {}, seen = {};
  const feats = (p.features || []).map(f => window.OGINF ? OGINF.label(f, lg) : f);
  const facts = [];
  for (let i = 0; i < Math.min(9, feats.length); i += 3) facts.push([W3[lg].complex[i / 3], list(feats.slice(i, i + 3))]);
  const fu = p.furniture && p.furniture !== 'Необзаведен' && window.OGT ? OGT.t(p.furniture, lg) : '';
  const rows = window.OGT ? OGT.rows(p, lg).filter(r => r[1] !== '' && r[1] != null && String(r[1]).length < 26 && !/^[\d.,]+$/.test(r[1]) && String(r[1]) !== fu).map(r => r[0] + ': ' + low(String(r[1]), 1)) : [];
  if (fu) facts.splice(1, 0, [fu, rows[0] || '']);
  return paths.map((x, i) => {
    if (!i) return { a: '', b: '' };
    const r = rb[x], rn = ROOM[r] && [r, ...ROOM[r]][ix[lg]];
    if (rn && !seen[r]) { seen[r] = 1; const g = (RGRP[r] || []).filter(k => eq.includes(k)).map(k => OGEQ.label(k, lg)); while (list(g).length > 40 || g.length > 3) g.pop(); return { a: rn, b: list(g) }; }
    const f = facts.shift(); return f ? { a: f[0], b: f[1] } : { a: rn || '', b: '' };
  });
}
// по подразбиране до 7 снимки: по една от всяка стая, после останалите, в реда на обявата
function pick(p, photos) { const rb = p.rooms_by || {}, n = Math.min(7, photos.length), got = new Set([photos[0]]), rs = new Set([rb[photos[0]]]);
  for (const x of photos) if (got.size < n && rb[x] && !rs.has(rb[x])) { got.add(x); rs.add(rb[x]); }
  for (const x of photos) if (got.size < n) got.add(x);
  return photos.filter(x => got.has(x)); }
// ---------- рисуване ----------
const IMG = {};
async function load(url) {
  if (IMG[url]) return IMG[url];
  const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'v=vid'); if (!r.ok) throw Error('photo');
  let b = await createImageBitmap(await r.blob()); const k = Math.max(b.width, b.height) / 2200;
  if (k > 1) { const c = cv(Math.round(b.width / k), Math.round(b.height / k)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); b.close(); b = c; }
  const o = { b, w: b.width, h: b.height };
  if (o.w / o.h > .95) { // хоризонтална снимка: размазан фон, снимката плува отгоре
    const s = cv(54, 96), g = s.getContext('2d'), z = Math.max(54 / o.w, 96 / o.h); g.imageSmoothingQuality = 'high'; g.drawImage(b, 27 - o.w * z / 2, 48 - o.h * z / 2, o.w * z, o.h * z);
    const m = cv(270, 480), q = m.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(s, 0, 0, 270, 480); q.fillStyle = 'rgba(15,12,9,.45)'; q.fillRect(0, 0, 270, 480); o.bg = m; }
  return IMG[url] = o;
}
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const svgImg = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
let KIT = null;
async function kit() {
  if (KIT) return KIT;
  const tx = 'АБВабвЖжЩщЪъЫыABCabc€0123456789²·';
  await Promise.all([U(60), M(44)].map(f => document.fonts.load(f, tx))).catch(() => {});
  const [logo, band] = await Promise.all([svgImg('/assets/icons/icon-512.png'), svgImg('/assets/orn/band-l.svg')]);
  return KIT = { logo, band };
}
function photo(g, o, i, t) {
  let k = cl(t / (S + 2 * X)); k = k * .75 + .25 * k * k * (3 - 2 * k);
  if (o.bg) { g.drawImage(o.bg, 0, 0, W, H); const h = 1130 * (1 + .07 * k), w = Math.max(W, o.w / o.h * h), hh = w / o.w * o.h, sl = (w - W) / 2 * .92, d = (i % 2 ? -1 : 1) * (1 - 2 * k) * sl; g.drawImage(o.b, W / 2 - w / 2 + d, 830 - hh / 2, w, hh); return; }
  const z0 = Math.max(W / o.w, H / o.h), z = z0 * (1 + .14 * k), w = o.w * z, h = o.h * z, sx = (w - W) / 2, sy = (h - H) / 2, dir = i % 2 ? 1 : -1;
  const dx = cl(dir * (.8 - 1.0 * k) * Math.min(sx, 220), -sx, sx), dy = cl(-20 * k, -sy, sy);
  g.drawImage(o.b, W / 2 - w / 2 + dx, H / 2 - h / 2 + dy, w, h);
}
const rr = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); };
function tx(g, s, x, y, f, c, al = 'left', max = 0) { g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; let n = +f.match(/(\d+)px/)[1]; g.font = f; while (max && g.measureText(s).width > max && n > 22) { n -= 2; g.font = f = f.replace(/\d+px/, n + 'px'); } g.fillText(s, x, y); }
// неподвижните слоеве се рисуват веднъж
function layer(fn, h = H) { const c = cv(W, h); fn(c.getContext('2d')); return c; }
function build(st) { // st: {p, lg, shots:[{img,a,b,ai}], phone, prof}
  const { p, lg } = st, pr = price(p, lg), per = p.price != null && p.price !== '' && p.deal === 'Наем' ? W3[lg].perM : '';
  const loc = [place(p.district, lg), place(p.city, lg)].filter(Boolean).join(', ');
  const L = {};
  L.grad = layer(g => { let a = g.createLinearGradient(0, 0, 0, 330); a.addColorStop(0, 'rgba(15,12,9,.47)'); a.addColorStop(1, 'rgba(15,12,9,0)'); g.fillStyle = a; g.fillRect(0, 0, W, 330); a = g.createLinearGradient(0, 1080, 0, 1580); a.addColorStop(0, 'rgba(15,12,9,0)'); a.addColorStop(1, 'rgba(15,12,9,.8)'); g.fillStyle = a; g.fillRect(0, 1080, W, H - 1080); });
  L.top = layer(g => { g.drawImage(KIT.logo, 60, 130, 84, 84); tx(g, lg === 'en' ? 'Ogledko' : 'Огледко', 164, 172, U(38), '#fff'); g.font = U(34); const w = g.measureText(pr).width; rr(g, W - 116 - w, 130, w + 56, 84, 42, RED); tx(g, pr, W - 88 - w / 2, 172, U(34), '#fff', 'center'); }, 240);
  L.caps = st.shots.map((s, i) => layer(g => {
    if (!i) { tx(g, s.a || typeName(p, lg), 60, 60, U(62), '#fff', 'left', W - 120); tx(g, pr, 60, 180, U(108), '#fff', 'left', W - 120); tx(g, (s.b || [per.trim(), areaTx(p, lg), loc].filter(Boolean).join('  ·  ')), 60, 300, M(46), LINEN, 'left', W - 120); }
    else if (s.a || s.b) { rr(g, 60, 40, 80, 10, 5, RED); tx(g, s.a, 60, 120, U(66), '#fff', 'left', W - 120); if (s.b) tx(g, s.b, 60, 205, M(44), LINEN, 'left', W - 120); } }, 420));
  L.ai = layer(g => { rr(g, 60, 238, lg === 'en' ? 210 : 250, 50, 25, 'rgba(27,26,23,.72)'); tx(g, ['Подобрена с ИИ', 'Улучшено ИИ', 'AI enhanced'][ix[lg]], 80, 264, M(26), '#fff', 'left', lg === 'en' ? 170 : 210); }, 300);
  L.out = layer(g => { const c = W / 2, C = (y, s, f, k) => s && tx(g, s, c, y, f, k, 'center', W - 150);
    g.fillStyle = LINEN; g.fillRect(0, 0, W, H); for (let x = -12; x < W; x += 192) { g.drawImage(KIT.band, x, 150, 192, 132); g.drawImage(KIT.band, x, H - 282, 192, 132); }
    g.drawImage(KIT.logo, c - 95, 400, 190, 190); C(660, lg === 'en' ? 'Ogledko' : 'Огледко', U(58), INK); C(850, pr, U(118), RED);
    C(985, [typeName(p, lg) + per, areaTx(p, lg)].filter(Boolean).join(', '), M(54), INK); C(1060, loc, M(42), '#6b6458');
    const f = st.prof || {}; let y = 1160; if (st.phone && f.phone) { rr(g, 140, 1150, W - 280, 140, 70, RED); tx(g, f.phone, c, 1221, U(46), '#fff', 'center', W - 360); y = 1355; }
    C(y, [f.full_name, f.agency].filter(Boolean).join(' · '), M(46), INK); C(y + 70, ['ogledko.app', p.code].filter(Boolean).join('  ·  '), M(42), '#6b6458'); });
  return L;
}
function frame(g, st, L, t) {
  const n = st.shots.length, i = Math.min(Math.floor(t / S), n), u = t - i * S, sh = st.shots, a = v => { g.globalAlpha = v; };
  a(1);
  const base = (j, tt) => { photo(g, sh[j].img, j, tt); };
  if (i < n) {
    if (i && u < X) { base(i - 1, S + u + (i > 1 ? X : 0)); a(ease(u / X)); }
    base(i, u + (i ? X : 0)); a(1);
    g.drawImage(L.grad, 0, 0);
    const f = i === 0 ? 0 : i === 1 ? ease(u / .5) : 1; if (f) { a(f); g.drawImage(L.top, 0, 0); }
    if (sh[i].ai) { a(i && u < X ? ease(u / X) : 1); g.drawImage(L.ai, 0, 0); }
    const k = i ? ease((u - .15) / .5) : 1, o = 1 - cl((u - S + .2) / .2); if (k * o > 0) { a(k * o); g.drawImage(L.caps[i], 0, (i ? 1390 : 1330) + 46 * (1 - k)); }
  } else { if (u < X) { base(n - 1, S + u + X); g.drawImage(L.grad, 0, 0); a(ease(u / X)); } g.drawImage(L.out, 0, 0); }
  a(1);
}
// ---------- звук ----------
// библиотека звуци: [файл, група, [име bg, ru, en], [настроение bg, ru, en]]
const SGR = [['fit', ['Подходящи', 'Подходит', 'Best match']], ['sea', ['Море', 'Море', 'Sea']], ['nat', ['Природа', 'Природа', 'Nature']], ['eve', ['Вечер и уют', 'Вечер и уют', 'Cosy evening']], ['mus', ['Музика', 'Музыка', 'Music']], ['mix', ['Микс', 'Микс', 'Mix']]];
const SND = [
 ['surf', 'sea', ['Прибой', 'Прибой', 'Sea waves'], ['Спокоен морски ритъм', 'Спокойный ритм моря', 'Steady rhythm of the sea']],
 ['calm', 'sea', ['Тихо море', 'Тихое море', 'Calm sea'], ['Ранна сутрин на брега', 'Раннее утро на берегу', 'Early morning on the shore']],
 ['gulls', 'sea', ['Чайки и прибой', 'Чайки и прибой', 'Gulls and waves'], ['Ваканция, плаж, лято', 'Отпуск, пляж, лето', 'Holiday, beach, summer']],
 ['bigsea', 'sea', ['Големи вълни', 'Большие волны', 'Big waves'], ['Простор и сила', 'Простор и сила', 'Space and power']],
 ['marina', 'sea', ['Яхтено пристанище', 'Яхтенная марина', 'Yacht marina'], ['Вода до борда, звън на мачти', 'Вода у борта, звон мачт', 'Water on hulls, ringing masts']],
 ['birds', 'nat', ['Птици', 'Птицы', 'Birds'], ['Светла и свежа сутрин', 'Светлое свежее утро', 'Bright fresh morning']],
 ['forest', 'nat', ['Гора и кукувица', 'Лес и кукушка', 'Forest and cuckoo'], ['Вятър в листата, тишина', 'Ветер в листве, тишина', 'Wind in the leaves, quiet']],
 ['garden', 'nat', ['Лятна градина', 'Летний сад', 'Summer garden'], ['Птици, пчели, топлина', 'Птицы, пчёлы, тепло', 'Birds, bees, warmth']],
 ['stream', 'nat', ['Поток', 'Ручей', 'Stream'], ['Прохлада и чистота', 'Прохлада и чистота', 'Cool and clear']],
 ['fountain', 'nat', ['Фонтан', 'Фонтан', 'Fountain'], ['Двор на хубав комплекс', 'Двор хорошего комплекса', 'Courtyard of a smart complex']],
 ['rain', 'nat', ['Летен дъжд', 'Летний дождь', 'Summer rain'], ['Свежест и спокойствие', 'Свежесть и покой', 'Freshness and calm']],
 ['chimes', 'nat', ['Вятърни камбанки', 'Колокольчики на ветру', 'Wind chimes'], ['Тераса, лек бриз', 'Терраса, лёгкий бриз', 'Terrace, light breeze']],
 ['crickets', 'eve', ['Вечер, щурци', 'Вечер, сверчки', 'Evening crickets'], ['Топла лятна вечер', 'Тёплый летний вечер', 'Warm summer evening']],
 ['fire', 'eve', ['Камина', 'Камин', 'Fireplace'], ['Топлина и домашен уют', 'Тепло и домашний уют', 'Warmth and home comfort']],
 ['winrain', 'eve', ['Дъжд зад прозореца', 'Дождь за окном', 'Rain on the window'], ['Вътре е сухо и уютно', 'Внутри сухо и уютно', 'Dry and cosy inside']],
 ['nightsea', 'eve', ['Нощ край морето', 'Ночь у моря', 'Night by the sea'], ['Вълни и щурци', 'Волны и сверчки', 'Waves and crickets']],
 ['nightforest', 'eve', ['Нощна гора', 'Ночной лес', 'Night forest'], ['Бухал в далечината', 'Сова вдалеке', 'An owl far away']],
 ['melody', 'mus', ['Тихо пиано', 'Тихое пианино', 'Soft piano'], ['Нежно и спокойно', 'Нежно и спокойно', 'Gentle and calm']],
 ['guitar', 'mus', ['Акустична китара', 'Акустическая гитара', 'Acoustic guitar'], ['Топло, по домашному', 'Тепло, по-домашнему', 'Warm and homely']],
 ['ukulele', 'mus', ['Укулеле', 'Укулеле', 'Ukulele'], ['Радост и слънце', 'Радость и солнце', 'Joy and sunshine']],
 ['lounge', 'mus', ['Лаундж', 'Лаундж', 'Lounge'], ['Градски стил, ново жилище', 'Город, стиль, новое жильё', 'City style, modern home']],
 ['strings', 'mus', ['Струнни', 'Струнные', 'Strings'], ['Тържествено, скъп имот', 'Торжественно, дорогой объект', 'Grand, premium property']],
 ['harp', 'mus', ['Арфа', 'Арфа', 'Harp'], ['Въздух и светлина', 'Воздух и свет', 'Air and light']],
 ['handpan', 'mus', ['Ханг', 'Ханг', 'Handpan'], ['Медитация, спа', 'Медитация, спа', 'Meditation, spa']],
 ['kalimba', 'mus', ['Калимба', 'Калимба', 'Kalimba'], ['Леко и мечтателно', 'Легко и мечтательно', 'Light and dreamy']],
 ['musicbox', 'mus', ['Музикална кутийка', 'Музыкальная шкатулка', 'Music box'], ['Детска стая, семейство', 'Детская, семья', 'Kids’ room, family']],
 ['pianosea', 'mix', ['Пиано и прибой', 'Пианино и прибой', 'Piano and waves'], ['Романтика край морето', 'Романтика у моря', 'Romance by the sea']],
 ['ukesea', 'mix', ['Укулеле и чайки', 'Укулеле и чайки', 'Ukulele and gulls'], ['Весела ваканция', 'Весёлый отпуск', 'Happy holiday']],
 ['guitarfire', 'mix', ['Китара край камината', 'Гитара у камина', 'Guitar by the fire'], ['Зимна вечер вкъщи', 'Зимний вечер дома', 'Winter evening at home']],
 ['kalimbabirds', 'mix', ['Калимба и птици', 'Калимба и птицы', 'Kalimba and birds'], ['Утро в градината', 'Утро в саду', 'Morning in the garden']],
 ['harpstream', 'mix', ['Арфа и поток', 'Арфа и ручей', 'Harp and stream'], ['Чистота и покой', 'Чистота и покой', 'Purity and peace']],
 ['stringsrain', 'mix', ['Струнни и дъжд', 'Струнные и дождь', 'Strings and rain'], ['Уют и дълбочина', 'Уют и глубина', 'Cosy and deep']],
];
const SB = Object.fromEntries(SND.map(x => [x[0], x])), tl = a => a[ix[window.OG_LANG] || 0];
// кои звуци подхождат: по стаите на снимките, удобствата и мястото (по един от всяко правило, после вторите)
function fit(p) {
  const rooms = new Set(Object.values(p.rooms_by || {})), ft = new Set((p.features || []).map(f => window.OGINF ? OGINF.key(f) || f : f)), eq = new Set(p.equipment || []), has = (s, ...k) => k.some(x => s.has(x));
  const R = [[SEA.test(p.city || '') || has(ft, 'seaview', 'beach'), ['surf', 'pianosea', 'gulls', 'ukesea']], [eq.has('fireplace'), ['guitarfire', 'fire']], [has(ft, 'garden', 'bbq') || rooms.has('Двор') || /Къща|Вила|Парцел/.test(p.type || ''), ['garden', 'kalimbabirds']],
    [ft.has('mtnview'), ['forest', 'harpstream']], [has(ft, 'pool', 'spa'), ['fountain', 'handpan']], [rooms.has('Детска') || ft.has('kids'), ['musicbox', 'ukulele']], [has(rooms, 'Тераса', 'Гледка') || ft.has('balcony'), ['chimes', 'birds']], [+p.price >= 250000 && p.deal !== 'Наем', ['strings', 'harp']], [true, ['lounge', 'guitar', 'melody', 'birds']]].filter(x => x[0]).map(x => x[1]);
  const o = []; for (let i = 0; i < 4; i++) for (const a of R) if (a[i] && !o.includes(a[i])) o.push(a[i]); return o.slice(0, 6); }
const BODY = 1310, TAIL = 110, AF = {};
async function sound(k) { // → масив от ADTS кадри
  if (AF[k]) return AF[k]; const r = await fetch('/assets/video/' + k + '.aac?v=1'); if (!r.ok) throw Error('sound'); const b = new Uint8Array(await r.arrayBuffer()), o = [];
  for (let i = 0; i + 7 < b.length;) { const n = (b[i + 3] & 3) << 11 | b[i + 4] << 3 | b[i + 5] >> 5; if (n < 8) break; o.push(b.subarray(i, i + n)); i += n; }
  if (o.length !== BODY + 6 * TAIL) throw Error('sound'); return AF[k] = o; }
const cut = (fr, n) => { const e = Math.ceil(dur(n) * 44100 / 1024); return [...fr.slice(0, e - TAIL), ...fr.slice(BODY + (n - MIN) * TAIL, BODY + (n - MIN + 1) * TAIL)]; };
// ---------- MP4 ----------
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(Error('script')); document.head.append(s); });
async function codec() { if (!window.VideoEncoder || !window.VideoFrame) return null;
  for (const c of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']) for (const hw of ['no-preference', 'prefer-software']) { const s = c === 'avc1.42001f' ? .6666667 : 1, q = { codec: c, width: Math.round(W * s), height: Math.round(H * s), bitrate: 5e6 * (s < 1 ? .6 : 1), framerate: FPS, hardwareAcceleration: hw, avc: { format: 'avc' } };
    try { if ((await VideoEncoder.isConfigSupported(q)).supported) return q; } catch (_) {} } return null; }
const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
async function encode(st, onP, stop) {
  const q = await codec(); if (!q) throw Error('codec');
  if (!window.Mp4Muxer) await script('/assets/vendor/mp4-muxer.js?v=1');
  const n = st.shots.length, L = build(st), c = cv(q.width, q.height), g = c.getContext('2d', { alpha: false }), N = Math.round(dur(n) * FPS); g.imageSmoothingQuality = 'high'; g.setTransform(q.width / W, 0, 0, q.height / H, 0, 0);
  const au = st.sound ? cut(await sound(st.sound), n) : null;
  const mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width: q.width, height: q.height, frameRate: FPS }, ...(au ? { audio: { codec: 'aac', numberOfChannels: 2, sampleRate: 44100 } } : {}) });
  let err = null; const enc = new VideoEncoder({ output: (ch, m) => { try { mux.addVideoChunk(ch, m); } catch (e) { err = e; } }, error: e => { err = e; } }); enc.configure(q);
  try {
    for (let i = 0; i < N; i++) {
      if (err) throw err; if (stop()) return null;
      frame(g, st, L, i / FPS); const f = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close();
      if (i % 5 === 0) { onP(i / N); await tick(); } while (enc.encodeQueueSize > 6 && !err) await new Promise(r => setTimeout(r, 4));
    }
    await enc.flush(); if (err) throw err;
  } finally { if (enc.state !== 'closed') enc.close(); }
  if (au) { const us = 1024e6 / 44100, asc = new Uint8Array([0x12, 0x10]); au.forEach((f, i) => mux.addAudioChunkRaw(f.subarray(f[1] & 1 ? 7 : 9), 'key', Math.round(i * us), Math.round(us), i ? undefined : { decoderConfig: { codec: 'mp4a.40.2', sampleRate: 44100, numberOfChannels: 2, description: asc } })); }
  mux.finalize(); onP(1); return new Blob([mux.target.buffer], { type: 'video/mp4' });
}
// ---------- карта и прозорец ----------
const css = `.ogvd-card{display:flex;flex-wrap:wrap;gap:12px 14px;align-items:center;background:var(--surface-2,#fff);border:1.5px solid var(--brand-soft,#fbe7e6);border-radius:16px;padding:14px 16px;margin:12px 0}
.ogvd-card .ic{width:42px;height:42px;flex:none;display:grid;place-items:center;background:var(--brand-soft,#fbe7e6);border-radius:12px;transform:rotate(45deg)}.ogvd-card .ic svg{transform:rotate(-45deg)}.ogvd-card .tx{flex:1 1 240px;min-width:0}.ogvd-card b{display:block;font-size:15px}.ogvd-card .s{font-size:13px}
.ogvd-card button{justify-content:center}@media (max-width:640px){.ogvd-card button{width:100%}}
.ogvd{position:fixed;inset:0;z-index:9999;background:rgba(27,26,23,.62);display:grid;place-items:center;padding:16px}
.ogvd-m{width:min(920px,100%);max-height:100%;overflow:auto;background:var(--surface,#fffdf8);color:var(--ink,#1b1a17);border-radius:18px;display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr)}
.ogvd-l{background:#1b1a17;display:grid;place-items:center;padding:16px;position:sticky;top:0;align-self:start;height:100%;max-height:calc(100vh - 32px);box-sizing:border-box}.ogvd-l canvas,.ogvd-l video{display:block;width:100%;max-width:308px;aspect-ratio:9/16;border-radius:14px;background:#000;object-fit:contain}
.ogvd-r{padding:18px;display:flex;flex-direction:column;gap:14px;min-width:0}.ogvd-h{display:flex;align-items:center;gap:10px}.ogvd-h h3{margin:0;flex:1;font-size:18px}.ogvd-r h4{margin:0 0 6px;font-size:14px}.ogvd-r h4 small{font-weight:500;color:var(--mute)}
.ogvd-seg{display:flex;flex-wrap:wrap;gap:6px}.ogvd-seg button{min-height:40px;padding:6px 12px;border-radius:999px;border:1.5px solid var(--line-strong,#cfc0a6);background:none;color:var(--ink);font:600 13.5px var(--font-text,sans-serif)}.ogvd-seg button.on{border-color:var(--brand-fill,#c8102e);background:var(--brand-soft,#fbe7e6)}
.ogvd-n{border:1.5px solid var(--line-strong,#cfc0a6);border-radius:14px;overflow:hidden}.ogvd-n .cur{display:flex;align-items:center;gap:10px;padding:8px}.ogvd-n .cur .tg{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 6px;border:0;background:none;color:inherit;text-align:left;font:inherit}.ogvd-n .tg>span:first-child{flex:1;min-width:0}
.ogvd-n b{display:block;font-size:14.5px}.ogvd-n small{display:block;font-size:12.5px;color:var(--mute)}.ogvd-n .tg svg{flex:none;transition:transform .15s}.ogvd-n .tg[aria-expanded=true] svg{transform:rotate(180deg)}
.ogvd-pl{flex:none;width:44px;height:44px;padding:0;display:grid;place-items:center;border:0;border-radius:50%;background:var(--brand-fill,#c8102e);color:#fff}.ogvd-pl:disabled{opacity:.35}
.ogvd-tb{display:flex;gap:6px;overflow-x:auto;padding:8px;border-top:1px solid var(--line);scrollbar-width:none}.ogvd-tb::-webkit-scrollbar{display:none}.ogvd-tb button{flex:none;min-height:36px;padding:4px 12px;border-radius:999px;border:0;background:none;color:var(--ink);font:600 13px var(--font-text,sans-serif)}.ogvd-tb button.on{background:var(--brand-soft,#fbe7e6)}
.ogvd-li{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:0 8px 8px;max-height:236px;overflow:auto}.ogvd-li button{display:flex;gap:8px;align-items:center;min-height:52px;padding:6px 10px;border:1.5px solid transparent;border-radius:10px;background:var(--linen-100,#f7f1e6);color:var(--ink);text-align:left;font:inherit}.ogvd-li button.on{border-color:var(--brand-fill,#c8102e);background:var(--brand-soft,#fbe7e6)}.ogvd-no{display:block;width:100%;min-height:40px;border:0;border-top:1px solid var(--line);background:none;color:var(--ink);font:600 13px var(--font-text,sans-serif)}.ogvd-no.on{background:var(--brand-soft,#fbe7e6)}.ogvd-li span{min-width:0;flex:1}.ogvd-li svg{flex:none;color:var(--brand,#c8102e)}
.ogvd-s{display:grid;grid-template-columns:22px 48px minmax(0,1fr) 40px;gap:8px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}.ogvd-s:first-child{border:0}.ogvd-s input[type=checkbox]{width:20px;height:20px;margin:0}.ogvd-s img{width:48px;height:64px;object-fit:cover;border-radius:8px}.ogvd-s.off img{opacity:.45}
.ogvd-s .f{display:grid;gap:4px}.ogvd-s .f input{margin:0;min-height:36px;padding:5px 9px;font-size:14px}.ogvd-s .mv{display:grid;gap:4px}.ogvd-s .mv button{min-height:30px;padding:0;width:40px;justify-content:center}
.ogvd-ck{display:flex;gap:8px;align-items:center;font-size:14px;margin:0}.ogvd-ck input{width:20px;height:20px;margin:0}.ogvd-ft{position:sticky;bottom:0;background:var(--surface,#fffdf8);padding:10px 0 2px;display:grid;gap:8px}.ogvd-ft .pri,.ogvd-ft .sec{width:100%;justify-content:center}
.ogvd-bar{height:8px;border-radius:99px;background:var(--linen-200,#efe6d6);overflow:hidden}.ogvd-bar i{display:block;height:100%;width:0;background:var(--brand-fill,#c8102e)}.ogvd-er{color:var(--danger,#b42318);font-size:14px}
@media (max-width:720px){.ogvd{padding:0;place-items:stretch}.ogvd-m{grid-template-columns:minmax(0,1fr);border-radius:0;align-content:start}.ogvd-l{position:static;height:auto;padding:12px}.ogvd-l canvas,.ogvd-l video{width:auto;height:44vh}.ogvd-r{padding:14px 14px max(14px,env(safe-area-inset-bottom))}}`;
const se = document.createElement('style'); se.textContent = css; document.head.append(se);
const ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" style="color:var(--brand,#c8102e)"><path d="M3.5 5.5h17v13h-17zM7.5 5.5v13M16.5 5.5v13"/><path d="M10.7 9.4l3 2.6-3 2.6z"/></svg>';
const card = p => (p.photos || []).length ? `<div class="ogvd-card"><div class="ic">${ICON}</div><div class="tx"><b>${esc(T('Видео от снимките'))}</b><div class="s">${esc(T(p.photos.length < MIN ? 'За видео са нужни поне 3 снимки.' : 'Вертикален клип до 30 секунди за Reels, TikTok, WhatsApp и Viber: снимките се движат, с цена, надписи и вашия телефон.'))}</div></div>${p.photos.length < MIN ? '' : `<button type="button" class="pri" data-ogvid>${esc(T('Направи видео'))}</button>`}</div>` : '';
const SEA = /^(Варна|Бургас|Бяла|Обзор|Несебър|Равда|Поморие|Созопол|Приморско|Китен|Лозенец|Царево|Ахтопол|Синеморец|Балчик|Каварна|Шабла|Свети Влас|Слънчев бряг|Златни пясъци|Черноморец|Албена|Елените|Шкорпиловци)/;
function open(cfg) {
  const p = cfg.prop, prof = cfg.prof || {}, all = window.PHAI ? PHAI.shown(p) : p.photos.slice(), ai = x => !!(window.PHAI && PHAI.isAi(p, x) && PHAI.showMode(p) === 'ai');
  const M0 = { lg: ['bg', 'ru', 'en'].includes(window.OG_LANG) ? OG_LANG : 'bg', snd: '', sgr: 'fit', sop: false, phone: !!prof.phone, order: all.slice(), on: new Set(pick(p, all)), txt: { bg: {}, ru: {}, en: {} }, q: null, busy: false, stop: false, url: null, blob: null, err: '' };
  // оригиналната снимка (режим «само оригиналите») носи стаята на подобрената
  const rb = { ...(p.rooms_by || {}) }; all.forEach((x, i) => { if (!rb[x] && rb[p.photos[i]]) rb[x] = rb[p.photos[i]]; }); const pp = { ...p, rooms_by: rb };
  const ov = document.createElement('div'); ov.className = 'ogvd'; ov.setAttribute('data-noi18n', ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', T('Видео от снимките')); document.body.append(ov); const oldOv = document.body.style.overflow; document.body.style.overflow = 'hidden';
  const alive = () => document.body.contains(ov), $ = s => ov.querySelector(s);
  let st = null, L = null, raf = 0, ver = 0, t0 = 0, au = null;
  const sel = () => M0.order.filter(x => M0.on.has(x));
  const caps = () => { const s = sel(), c = captions(pp, M0.lg, s), o = {}; s.forEach((x, i) => { const e = M0.txt[M0.lg][x] || {}; o[x] = { a: e.a ?? c[i].a, b: e.b ?? c[i].b }; }); return o; };
  async function refresh() { const v = ++ver, s = sel(); if (s.length < MIN) return; try { await kit(); const im = await Promise.all(s.map(x => load(cfg.purl(x)).catch(e => { console.warn('video photo', e); return null; }))); if (v !== ver || !alive()) return;
      if (im.includes(null)) { const bad = s.filter((x, i) => !im[i]); if (M0.order.length - bad.length < MIN || !im.some(Boolean)) throw Error('photo'); M0.order = M0.order.filter(x => !bad.includes(x)); bad.forEach(x => M0.on.delete(x)); for (const x of M0.order) if (M0.on.size < MIN) M0.on.add(x); return shots(); }
      const c = caps();
      const nw = { p: pp, lg: M0.lg, phone: M0.phone, prof, sound: M0.snd, shots: s.map((x, i) => ({ img: im[i], ai: ai(x), a: c[x].a, b: c[x].b })) }; L = build(nw); if (!st) t0 = performance.now(); st = nw; M0.err = M0.err === 'photo' ? '' : M0.err; foot(); }
    catch (e) { console.error('video', e); if (v === ver) { M0.err = 'photo'; foot(); } } }
  function play() { raf = requestAnimationFrame(play); const c = $('canvas'); if (!c || !st || M0.busy) return; const g = c.getContext('2d', { alpha: false }); g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); g.imageSmoothingQuality = 'medium'; frame(g, st, L, ((performance.now() - t0) / 1000) % dur(st.shots.length)); }
  const PL = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>', PS = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>';
  const FIT = fit(p); M0.snd = FIT[0];
  const sndHtml = () => { const c = SB[M0.snd], on = !!au || M0.snl, ls = M0.sgr === 'fit' ? FIT.map(k => SB[k]) : SND.filter(x => x[1] === M0.sgr);
    return `<div class="cur"><button type="button" class="ogvd-pl" data-vplay aria-label="${esc(T(on ? 'Спри звука' : 'Чуй'))}" ${c ? '' : 'disabled'}>${on ? PS : PL}</button><button type="button" class="tg" data-vsop aria-expanded="${M0.sop}"><span><b>${esc(c ? tl(c[2]) : T('Без звук'))}</b><small>${esc(c ? tl(c[3]) : T('Видеото ще е без звук'))}</small></span><small>${esc(T(M0.sop ? 'Скрий' : 'Смени'))}</small><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg></button></div>` +
      (M0.sop ? `<div class="ogvd-tb">${SGR.map(([k, l]) => `<button type="button" class="${k === M0.sgr ? 'on' : ''}" aria-pressed="${k === M0.sgr}" data-vsgr="${k}">${esc(tl(l))}</button>`).join('')}</div><div class="ogvd-li">${ls.map(x => `<button type="button" class="${x[0] === M0.snd ? 'on' : ''}" aria-pressed="${x[0] === M0.snd}" data-vsnd="${x[0]}"><span><b>${esc(tl(x[2]))}</b><small>${esc(tl(x[3]))}</small></span>${x[0] === M0.snd && on ? PS : PL}</button>`).join('')}</div><button type="button" class="ogvd-no ${c ? '' : 'on'}" aria-pressed="${!c}" data-vsnd="">${esc(T('Без звук'))}</button>` : ''); };
  const snds = () => { const e = $('#ogvn'); if (!e || M0.busy) return; const f = document.activeElement, at = e.contains(f) && ['data-vsnd', 'data-vsgr', 'data-vsop', 'data-vplay'].find(a => f.hasAttribute(a)), v = at && f.getAttribute(at), y = $('.ogvd-li')?.scrollTop || 0, x = $('.ogvd-tb')?.scrollLeft || 0;
    e.innerHTML = sndHtml(); if ($('.ogvd-li')) { $('.ogvd-li').scrollTop = y; $('.ogvd-tb').scrollLeft = x; } if (at) e.querySelector(`[${at}="${v}"]`)?.focus({ preventScroll: true }); };
  const quiet = () => { M0.snl = false; if (au) { au.pause(); URL.revokeObjectURL(au.src); au = null; } };
  async function listen() { quiet(); const k = M0.snd; if (!k) return snds(); M0.snl = true; snds(); try { const f = await sound(k); if (!alive() || k !== M0.snd || !M0.snl) return; const a = new Audio(URL.createObjectURL(new Blob(f.slice(0, BODY), { type: 'audio/aac' }))); quiet(); au = a; a.onended = () => { quiet(); snds(); }; await a.play(); } catch (e) { if (k === M0.snd) quiet(); } snds(); }
  const shotsHtml = () => { const c = caps(), n = M0.on.size, first = sel()[0]; return M0.order.map((x, i) => { const on = M0.on.has(x), k = c[x] || {}; return `<div class="ogvd-s ${on ? '' : 'off'}"><input type="checkbox" data-von="${i}" ${on ? 'checked' : ''} ${!on && n >= MAX || on && n <= MIN ? 'disabled' : ''} aria-label="${esc(T('Във видеото'))}"><img src="${esc(cfg.purl(x))}" alt="" loading="lazy"><div class="f">${!on ? '' : x === first ? `<span class="s">${esc(T('Първи кадър: вид, цена и площ'))}</span>` : `<input data-va="${i}" value="${esc(k.a)}" maxlength="40" placeholder="${esc(T('Заглавие'))}" aria-label="${esc(T('Заглавие'))}"><input data-vb="${i}" value="${esc(k.b)}" maxlength="60" placeholder="${esc(T('Втори ред'))}" aria-label="${esc(T('Втори ред'))}">`}</div><div class="mv"><button type="button" class="sec" data-vup="${i}" ${i ? '' : 'disabled'} aria-label="${esc(T('Нагоре'))}">↑</button><button type="button" class="sec" data-vdn="${i}" ${i < M0.order.length - 1 ? '' : 'disabled'} aria-label="${esc(T('Надолу'))}">↓</button></div></div>`; }).join(''); };
  const seg = (a, k, d) => `<div class="ogvd-seg">${a.map(([v, l]) => `<button type="button" class="${v === k ? 'on' : ''}" aria-pressed="${v === k}" ${d}="${v}">${esc(l)}</button>`).join('')}</div>`;
  const blocked = () => { const q = M0.q; return !!q && q.limit != null && q.used >= q.limit && !q.again; };
  function footHtml() { const q = M0.q;
    if (M0.busy) return `<b>${esc(T('Правя видеото…'))} <span id="ogvp">0%</span></b><div class="ogvd-bar"><i></i></div><div class="s">${esc(T('Не затваряйте страницата.'))}</div>`;
    const lim = q && q.limit === 0 && !q.again ? 'Видеата влизат в тарифите «Старт» (5 на месец) и «ИИ секретар» (30 на месец).' : blocked() ? 'Стигнахте лимита за видеа за 30 дни. Имотите, за които вече имате видео, може да правите отново.' : '';
    if (lim) return `<div class="s">${esc(T(lim))}</div><button type="button" class="pri" data-vplans>${esc(T('Виж тарифите'))}</button>`;
    const er = { photo: 'Снимките не се заредиха. Проверете връзката и опитайте отново.', codec: 'Този браузър не може да прави видео. Отворете Огледко в нов Chrome, Edge или Safari.', fail: 'Видеото не се получи. Опитайте отново.' }[M0.err];
    return `${er ? `<div class="ogvd-er" role="alert">${esc(T(er))}</div>` : ''}<button type="button" class="pri" data-vgo ${st && q ? '' : 'disabled'}>${esc(T(st ? 'Направи видео' : 'Подготвям снимките…'))}</button>${q ? `<div class="s">${esc(q.limit == null ? T('Видеа без ограничение по вашия план') : q.again ? T('За този имот вече има видео този месец, новото не се брои.') : T('Остават видеа за 30 дни:') + ' ' + (q.limit - q.used) + ' / ' + q.limit)}</div>` : ''}`; }
  const foot = () => { const f = $('.ogvd-ft'); if (f && !M0.url) f.innerHTML = footHtml(); };
  const head = t => `<div class="ogvd-h"><h3>${esc(T(t))}</h3><button type="button" class="sec" data-vx aria-label="${esc(T('Затвори'))}">✕</button></div>`;
  function draw() {
    if (M0.url) { ov.innerHTML = `<div class="ogvd-m"><div class="ogvd-l"><video src="${M0.url}" controls playsinline autoplay loop></video></div><div class="ogvd-r">${head('Видеото е готово')}<div class="s">${esc(T('Видеото не се пази в Огледко. Свалете го или го изпратете сега.'))} ${(M0.blob.size / 1048576).toFixed(1)} MB</div><div class="ogvd-ft">${canShare() ? `<button type="button" class="pri" data-vshare>${esc(T('Сподели'))}</button>` : ''}<a class="btn ${canShare() ? 'sec' : 'pri'}" style="width:100%;justify-content:center;box-sizing:border-box" href="${M0.url}" download="${fname()}">${esc(T('Свали видеото'))}</a><button type="button" class="sec" data-vagain>${esc(T('Промени и направи отново'))}</button></div></div></div>`; return; }
    ov.innerHTML = `<div class="ogvd-m"><div class="ogvd-l"><canvas width="540" height="960"></canvas></div><div class="ogvd-r">${head('Видео от снимките')}
     <div><h4>${esc(T('Език на надписите'))}</h4>${seg([['bg', 'Български'], ['ru', 'Русский'], ['en', 'English']], M0.lg, 'data-vlg')}</div>
     <div><h4>${esc(T('Звук'))}</h4><div class="ogvd-n" id="ogvn">${sndHtml()}</div></div>
     ${prof.phone ? `<label class="ogvd-ck"><input type="checkbox" data-vph ${M0.phone ? 'checked' : ''}>${esc(T('Покажи телефона ми накрая'))}</label>` : ''}
     <div><h4>${esc(T('Кадри и надписи'))} <small>${esc(T('от 3 до 8 снимки'))}</small></h4><div id="ogvs">${shotsHtml()}</div></div><div class="ogvd-ft">${footHtml()}</div></div></div>`; }
  const fname = () => `ogledko-${(p.code || 'video').replace(/[^\w-]/g, '')}-${M0.lg}.mp4`, file = () => new File([M0.blob], fname(), { type: 'video/mp4' });
  const canShare = () => { try { return matchMedia('(pointer:coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [file()] }); } catch (_) { return false; } };
  async function go() {
    if (M0.busy || !st) return; quiet(); M0.busy = true; M0.err = ''; M0.stop = false; foot(); ov.querySelectorAll('.ogvd-r > div:not(.ogvd-ft):not(.ogvd-h)').forEach(x => { x.inert = true; x.style.opacity = .5; });
    try {
      if (!await codec()) throw Error('codec');
      const r = await cfg.sb.rpc('video_take', { p_id: p.id }); if (r.error) throw r.error; M0.q = r.data; if (!r.data.ok) return;
      const cur = { ...st, sound: M0.snd }; const b = await encode(cur, k => { const e = $('#ogvp'), i = $('.ogvd-bar i'); if (e) e.textContent = Math.round(k * 100) + '%'; if (i) i.style.width = k * 100 + '%'; }, () => M0.stop || !alive());
      if (b && alive()) { M0.blob = b; M0.url = URL.createObjectURL(b); }
    } catch (e) { console.error('video', e); M0.err = e && e.message === 'codec' ? 'codec' : 'fail'; }
    finally { M0.busy = false; if (alive()) draw(); }
  }
  function close() { if (!alive()) return; M0.stop = true; quiet(); cancelAnimationFrame(raf); if (M0.url) URL.revokeObjectURL(M0.url); ov.remove(); document.body.style.overflow = oldOv; document.removeEventListener('keydown', key); for (const k in IMG) delete IMG[k]; }
  const key = e => { if (e.key === 'Escape' && !M0.busy) close(); }; document.addEventListener('keydown', key);
  const shots = () => { const e = $('#ogvs'); if (e) e.innerHTML = shotsHtml(); refresh(); };
  ov.addEventListener('click', async e => { const t = e.target; let b; e.stopPropagation();
    if (t.closest('[data-vx]') || t === ov && !M0.busy && !M0.url) return close();
    if (b = t.closest('[data-vlg]')) { M0.lg = b.dataset.vlg; draw(); return refresh(); }
    if (t.closest('[data-vsop]')) { M0.sop = !M0.sop; return snds(); }
    if (b = t.closest('[data-vsgr]')) { M0.sgr = b.dataset.vsgr; const l = $('.ogvd-li'); if (l) l.scrollTop = 0; return snds(); }
    if (b = t.closest('[data-vsnd]')) { const k = b.dataset.vsnd, was = k === M0.snd && (au || M0.snl); M0.snd = k; if (was) { quiet(); return snds(); } return listen(); }
    if (t.closest('[data-vplay]')) { if (au || M0.snl) { quiet(); return snds(); } return listen(); }
    if (b = t.closest('[data-vup],[data-vdn]')) { const i = +(b.dataset.vup ?? b.dataset.vdn), j = 'vup' in b.dataset ? i - 1 : i + 1, o = M0.order; if (o[j]) { [o[i], o[j]] = [o[j], o[i]]; shots(); } return; }
    if (t.closest('[data-vgo]')) return go();
    if (t.closest('[data-vplans]')) { close(); return cfg.plans && cfg.plans(); }
    if (t.closest('[data-vagain]')) { URL.revokeObjectURL(M0.url); M0.url = M0.blob = null; draw(); return; }
    if (t.closest('[data-vshare]')) { try { await navigator.share({ files: [file()] }); } catch (_) {} } });
  ov.addEventListener('change', e => { const d = e.target.dataset; if ('von' in d) { const x = M0.order[+d.von]; e.target.checked ? M0.on.add(x) : M0.on.delete(x); shots(); } if ('vph' in d) { M0.phone = e.target.checked; refresh(); } });
  let tm = 0; ov.addEventListener('input', e => { const d = e.target.dataset, i = d.va ?? d.vb; if (i == null) return; const x = M0.order[+i], o = M0.txt[M0.lg]; (o[x] = o[x] || {})['va' in d ? 'a' : 'b'] = e.target.value; clearTimeout(tm); tm = setTimeout(refresh, 250); });
  draw(); refresh(); play();
  cfg.sb.rpc('video_quota', { p_id: p.id }).then(r => { if (r.error) throw r.error; M0.q = r.data; foot(); }).catch(e => { console.error('video', e); M0.err = 'fail'; foot(); });
}
window.OGVID = { card, open, captions, pick, encode, frame, dur };
})();
