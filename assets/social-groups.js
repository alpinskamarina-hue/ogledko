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
  // What a group is about (111_group_match.sql: types, segment); null in the catalog = no restriction.
  const TYPE = { 'Апартамент': 'flat', 'Едностаен': 'flat', 'Двустаен': 'flat', 'Тристаен': 'flat', 'Многостаен': 'flat', 'Студио': 'flat', 'Мезонет': 'flat', 'Къща': 'house', 'Вила': 'house',
    'Парцел': 'plot', 'Земеделска земя': 'plot', 'Офис': 'com', 'Магазин': 'com', 'Гараж': 'park', 'Паркомясто': 'park' };
  const typeOf = (p) => TYPE[p && p.type] || null;
  // Price limits of "expensive only" and "cheap only" groups: [sale, rent per month], in euro.
  const HIGH = [250000, 1000], LOW = [80000, 500];
  // Why a group does not fit a listing (Bulgarian text, translated by i18n.js); null = it fits.
  const WHY = { broker: 'Не приемат обяви от брокери', owner: 'Не приемат обяви от собственици', sale: 'Само за продажби', rent: 'Само за наеми', city: 'За друг град', type: 'За друг вид имот', price: 'За друга цена' };
  function whyNot(g, p, owner) {
    const area = areaOf(p.city), rent = p.deal === 'Наем', hub = hubOf(p.city), t = typeOf(p), pr = Number(p.price) || 0, d = g.deal || 'sr';
    if (light(g, owner) === 'r') return owner ? 'owner' : 'broker';
    if (!d.includes(rent ? 'r' : 's')) return rent ? 'sale' : 'rent';
    if (g.city ? g.city !== p.city && g.city !== hub : g.area && g.area !== area && g.area !== ALL) return 'city';
    if (t && Array.isArray(g.types) && g.types.length && !g.types.includes(t)) return 'type';
    if (pr && (g.segment === 'high' ? pr < HIGH[+rent] : g.segment === 'low' && pr > LOW[+rent])) return 'price';
    return null;
  }
  // Groups an owner's property should be offered: same city, the nearest big city, same area without a city, or the whole country.
  // opt.abroad: groups for buyers from abroad (country set, 081_groups_abroad.sql) instead of the local ones; opt.owner: a private owner.
  function forProperty(list, p, opt) {
    const o = opt || {}, hub = hubOf(p.city);
    const rank = (g) => g.city === p.city ? 0 : g.city && g.city === hub ? 1 : g.area === ALL ? 3 : 2;
    const LO = { g: 0, y: 1, r: 2 };
    return (list || []).filter((g) => g.enabled && g.alive !== false && abroad(g) === !!o.abroad && !whyNot(g, p, o.owner))
      .sort((a, b) => (o.abroad ? LO[light(a, o.owner)] - LO[light(b, o.owner)] : 0) || rank(a) - rank(b) || (a.own - b.own) || (b.members || 0) - (a.members || 0));
  }
  // A group for buyers from abroad: members live outside Bulgaria (place_id, 082_groups_world.sql) or the admin marked it (country).
  // Place ids: 'de', 'de-berlin'; a country whose code is taken by a region is 'c-me' (109_yavor_add_country.sql).
  const ctry = (g) => (String((g && g.place_id) || 'bg').match(/^(c-)?[^-]+/) || ['bg'])[0];
  const abroad = (g) => !!(g && (g.country || ctry(g) !== 'bg'));
  // Traffic light: g = may post, y = ask the admin first (also paid / only as a reply), r = not allowed.
  // 082: broker_access / owner_access (ok | admin | no); older rows: ads + owner_ok.
  function light(g, owner) {
    const v = g && (owner ? g.owner_access : g.broker_access);
    if (v) return v === 'ok' ? 'g' : v === 'no' ? 'r' : 'y';
    const a = (g && g.ads) || 'ok';
    if (a === 'no') return 'r';
    if (a === 'ok' || (owner && g.owner_ok)) return 'g';
    return 'y';
  }
  // Who reads a group for buyers from abroad, in this order: the countries where the members live, then foreigners living in Bulgaria.
  const AUD = { de: 'Германия · на немски', dia: 'Германия · рускоезични', fr: 'Франция', gb: 'Великобритания', il: 'Израел',
    bgde: 'Германци в България', exp: 'Чужденци в България · на английски', ru: 'Рускоезични в България' };
  function aud(g) {
    const l = langs(g), c = g.place_id ? ctry(g) : (g.country === 'DE' ? 'de' : 'bg');
    if (c === 'de') return l.includes('de') ? 'de' : 'dia';
    if (AUD[c]) return c;
    if (l.includes('de') && !l.includes('ru')) return 'bgde';
    return l.includes('en') && !l.includes('ru') ? 'exp' : 'ru';
  }
  // Posts a day in one group from all users together (112_group_quota.sql): set by the admin or by the group's size.
  const quotaAuto = (g) => !g.members ? 3 : g.members < 2000 ? 1 : g.members >= 50000 ? 5 : 3;
  const quota = (g) => g.daily_max || quotaAuto(g);
  // Days between two posts of one listing in a group.
  const days = (g) => Math.max(1, (g && g.min_days) || 7);
  // Short rule badges shown under the group: [text, kind, value] where kind is '', 'w' (be careful) or 'r' (stop); value is not translated.
  function badges(g, owner) {
    const b = [], a = g.ads || 'ok', acc = owner ? g.owner_access : g.broker_access;
    // acc 'ok' (082): the admin cleared this role, no warning; 'admin' without a reason in ads: just "ask first".
    if (acc !== 'ok') {
      if (a === 'admin' && !(owner && g.owner_ok)) b.push(['Първо питайте админа', 'w']);
      if (a === 'paid' && !(owner && g.owner_ok)) b.push(['Платено за брокери', 'w']);
      if (a === 'reply') b.push(['Само като отговор на въпрос', 'w']);
      if (acc === 'admin' && !b.length) b.push(['Първо питайте админа', 'w']);
    }
    if (g.section) b.push(['Раздел', 'w', g.section]);
    if (g.no_link) b.push(['Без линкове', 'w']);
    if (g.price_req) b.push(['Цената е задължителна', '']);
    if (g.must_join) b.push(['Първо станете член', '']);
    if (g.min_days && g.min_days !== 7) b.push(['Пауза между постовете, дни', '', String(g.min_days)]);
    if (g.risk === 'high') b.push(['Висок риск от бан', 'r']);
    return b;
  }
  // Link to the live page from a post in this group: the group's language and ?src=g-<id> to count visits per group.
  const src = (g) => 'g-' + String(g.id || '').replace(/-/g, '').slice(0, 10);
  function link(base, g, lg) {
    if (!g || !g.id) return base;
    const u = new URL(base, location.origin);
    if (lg && lg !== 'bg') u.searchParams.set('l', lg);
    u.searchParams.set('src', src(g));
    return u.toString();
  }
  // Bulgarian names in Latin letters for posts in German/English ("Бриз" → "Briz"); floor "5 от 7" → "5/7".
  const latin = (x) => window.OG_SLUG ? String(x || '').replace(/[а-яёъь]+/gi, (w) => { const l = OG_SLUG.lat(w); return w[0] !== w[0].toLowerCase() ? l.charAt(0).toUpperCase() + l.slice(1) : l; }) : String(x || '');
  const floor = (f) => String(f || '').replace(/\s+от\s+/, '/');
  // Lines that make a post work for buyers from abroad: total with purchase costs, distance to the sea, EU buyers, who posts.
  const fmtE = (n) => '€' + Math.round(n).toLocaleString('de-DE').replace(/\./g, ' ');
  function extras(p, lg, g, owner) {
    const out = [], sale = p.deal !== 'Наем', pr = Number(p.price) || 0;
    if (sale && pr) { const t = pr + pr * .025 + Math.max(600, pr * .01) + 300;
      out.push({ de: 'Gesamtpreis inkl. Nebenkosten ca. ', en: 'Total with purchase costs approx. ', ru: 'Итого с расходами на сделку ≈ ', bg: 'Общо с разходите по сделката ≈ ', fr: 'Total avec les frais d’achat env. ', he: 'מחיר כולל הוצאות רכישה כ-' }[lg] + fmtE(t)); }
    const sea = ((p.nearby && p.nearby.items) || []).find((x) => x.k === 'sea');
    if (sea && sea.m <= 3000) out.push({ de: 'Zum Meer: ', en: 'To the sea: ', ru: 'До моря: ', bg: 'До морето: ', fr: 'Jusqu’à la mer : ', he: 'עד הים: ' }[lg] + (sea.m < 1000 ? Math.round(sea.m / 10) * 10 + ' m' : (sea.m / 1000).toFixed(1).replace('.', ',') + ' km'));
    const eu = { de: 'EU-Bürger kaufen ohne Wohnsitz in Bulgarien und ohne Firma.', en: 'EU citizens can buy without residency in Bulgaria and without a company.', fr: 'Les citoyens de l’UE achètent sans résidence en Bulgarie et sans société.', he: 'זרים יכולים לקנות דירה בבולגריה על שמם, בלי תושבות.' }[lg];
    if (sale && eu) out.push(eu);
    if (g && abroad(g)) out.push(owner ? { de: 'Privatverkauf vom Eigentümer, ohne Makler.', en: 'Private sale by the owner, no agent.', ru: 'От собственника, без посредников.', bg: 'От собственик, без посредник.', fr: 'Vente directe par le propriétaire, sans agent.', he: 'מכירה ישירה מהבעלים, בלי תיווך.' }[lg]
      : { de: 'Angebot vom Makler.', en: 'Listing by an agent.', ru: 'Объявление агента.', bg: 'Обява от брокер.', fr: 'Annonce d’un agent immobilier.', he: 'מודעה של מתווך.' }[lg]);
    return out;
  }
  const NOLINK = { de: 'Mehr Fotos und Details: schreiben Sie mir eine Nachricht.', en: 'More photos and details: send me a message.', ru: 'Больше фото и подробности: пишите в личные сообщения.', bg: 'Повече снимки и подробности: пишете ми на лично.', fr: 'Plus de photos et de détails : écrivez-moi en message privé.', he: 'עוד תמונות ופרטים: כתבו לי בפרטי.' };
  // A different first line per group, so ten groups do not get the very same post (Facebook treats that as spam).
  const pick = (g, arr) => { let h = 0; for (const c of String((g && g.id) || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return arr[h % arr.length]; };
  // Message to the group admin, in the group's language, for groups where an agent has to ask first or pay.
  function letter(g, title, owner, lg) {
    const paid = g.ads === 'paid';
    const T = {
      de: [owner ? 'Hallo! Ich verkaufe privat meine Immobilie in Bulgarien' : 'Hallo! Ich bin Immobilienmakler in Bulgarien', `Darf ich in Ihrer Gruppe dieses Angebot veröffentlichen: ${title}?`, paid ? 'Was kostet eine Anzeige?' : 'Gibt es Regeln, die ich beachten soll?', 'Vielen Dank!'],
      en: [owner ? 'Hello! I am selling my own property in Bulgaria' : 'Hello! I am a real estate agent in Bulgaria', `May I post this listing in your group: ${title}?`, paid ? 'How much does a post cost?' : 'Are there any rules I should follow?', 'Thank you!'],
      ru: [owner ? 'Здравствуйте! Я продаю свою недвижимость в Болгарии' : 'Здравствуйте! Я агент по недвижимости в Болгарии', `Можно опубликовать в вашей группе объявление: ${title}?`, paid ? 'Сколько стоит размещение?' : 'Есть ли правила, которые нужно соблюдать?', 'Спасибо!'],
      fr: [owner ? 'Bonjour ! Je vends mon propre bien en Bulgarie' : 'Bonjour ! Je suis agent immobilier en Bulgarie', `Puis-je publier cette annonce dans votre groupe : ${title} ?`, paid ? 'Combien coûte une publication ?' : 'Y a-t-il des règles à respecter ?', 'Merci beaucoup !'],
      he: [owner ? 'שלום! אני מוכר/ת נכס פרטי שלי בבולגריה' : 'שלום! אני מתווך/ת נדל״ן בבולגריה', `אפשר לפרסם בקבוצה שלכם את המודעה הזאת: ${title}?`, paid ? 'כמה עולה פרסום?' : 'יש כללים שצריך לשמור עליהם?', 'תודה רבה!'],
      bg: [owner ? 'Здравейте! Продавам собствен имот' : 'Здравейте! Аз съм брокер на недвижими имоти', `Може ли да публикувам в групата ви тази обява: ${title}?`, paid ? 'Колко струва публикуването?' : 'Има ли правила, които да спазя?', 'Благодаря!'] }[lg] || null;
    return T ? `${T[0]}.\n${T[1]} ${T[2]}\n${T[3]}` : '';
  }
  // Where to write to the admin: Telegram contact, or the group's admins list on Facebook.
  function adminUrl(g) {
    const c = String(g.admin_contact || '').trim();
    if (/^@[\w]{4,}$/.test(c)) return 'https://t.me/' + c.slice(1);
    if (g.network === 'fb') return href(g.url.replace(/\/+$/, '')) + '/members/admins';
    return href(g.url);
  }
  // Pace for one account: posts sent today and the last one, so Facebook does not see a burst of posts.
  const DAY_MAX = 5, GAP_MIN = 20;
  function pace(posts, state) {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0); let today = 0, last = 0;
    const add = (at) => { const x = +new Date(at); if (x >= +t0) today++; if (x > last) last = x; };
    for (const k in posts || {}) add(posts[k]);
    for (const k in state || {}) if (state[k].st === 'pending') add(state[k].at);
    const wait = last ? Math.max(0, Math.ceil((last + GAP_MIN * 6e4 - Date.now()) / 6e4)) : 0;
    return { today, max: DAY_MAX, wait, over: today >= DAY_MAX };
  }

  // Posts in the language of a country's groups (fr, he; add a language here and in translate_desc). bg/ru/en/de stay in the cabinets.
  const cap1 = (x) => x ? x.charAt(0).toUpperCase() + x.slice(1) : x;
  const POST = {
    fr: { t: { 'Апартамент': (r) => r ? `appartement ${r} pièces` : 'appartement', 'Едностаен': 'studio', 'Двустаен': 'appartement 2 pièces', 'Тристаен': 'appartement 3 pièces', 'Многостаен': 'grand appartement (4 pièces et +)', 'Студио': 'studio', 'Мезонет': 'duplex', 'Къща': 'maison', 'Парцел': 'terrain', 'Офис': 'bureau', 'Магазин': 'local commercial', 'Гараж': 'garage' },
      head: (rent, w, own) => own ? [`${rent ? 'À louer' : 'À vendre'} : ${w}, directement du propriétaire, sans commission`, `${cap1(w)} ${rent ? 'à louer' : 'à vendre'} par le propriétaire, sans frais d’agence`] : [`${rent ? 'À louer' : 'À vendre'} : ${w}`, `${cap1(w)} ${rent ? 'à louer' : 'à vendre'}`],
      at: ' à ', floor: 'étage ', month: ' / mois', no: 'Annonce n° ', tail: (own) => own ? 'Photos, plan du quartier et questions :' : 'Photos, quartier et visite (aussi en vidéo) :',
      tpl: (w, x) => `${cap1(w)}${x.area ? ' de ' + x.area + ' m²' : ''} à ${x.d}, ${x.city}. ${x.fl ? 'Étage ' + x.fl + '. ' : ''}${x.ex ? 'Équipements : ' + x.ex + '. ' : ''}${x.rent ? 'Location longue durée.' : 'Les documents sont prêts pour la vente.'} Appelez-moi ou écrivez-moi, je vous montre le bien sur place ou en vidéo.` },
    he: { t: { 'Апартамент': (r) => r ? `דירת ${r} חדרים` : 'דירה', 'Едностаен': 'דירת חדר', 'Двустаен': 'דירת 2 חדרים', 'Тристаен': 'דירת 3 חדרים', 'Многостаен': 'דירת 4 חדרים ומעלה', 'Студио': 'סטודיו', 'Мезонет': 'דופלקס', 'Къща': 'בית', 'Парцел': 'מגרש', 'Офис': 'משרד', 'Магазин': 'חנות', 'Гараж': 'חניה' },
      head: (rent, w, own) => [`${rent ? 'להשכרה' : 'למכירה'}: ${w}${own ? ', ישירות מהבעלים, בלי תיווך' : ''}`, `${w} ${rent ? 'להשכרה' : 'למכירה'}${own ? ' מהבעלים, בלי עמלה' : ''}`],
      at: ' ב-', floor: 'קומה ', month: ' / חודש', no: 'מודעה מס׳ ', tail: (own) => own ? 'תמונות, מפת האזור ושאלות:' : 'תמונות, מפת האזור ותיאום צפייה (גם בווידאו):',
      tpl: (w, x) => `${w}${x.area ? ', ' + x.area + ' מ״ר' : ''}, ${x.d}, ${x.city}. ${x.fl ? 'קומה ' + x.fl + '. ' : ''}${x.ex ? 'מאפיינים: ' + x.ex + '. ' : ''}${x.rent ? 'להשכרה לטווח ארוך.' : 'המסמכים מוכנים לעסקה.'} התקשרו או כתבו לי, אראה לכם את הנכס במקום או בווידאו.` },
  };
  // o: { owner, url (live link), who (name, agency), phone }
  function post(p, lg, g, o) {
    const L = POST[lg]; o = o || {};
    const rent = p.deal === 'Наем', own = !!o.owner, tt = L.t[p.type], w = typeof tt === 'function' ? tt(p.rooms) : tt || latin(p.type || '');
    const city = p.city ? (window.OWN_CITY_TR && OWN_CITY_TR[p.city] ? OWN_CITY_TR[p.city][1] : latin(p.city)) : '', dist = latin(p.district || '');
    const H = L.head(rent, w, own), ab = g && abroad(g);
    const head = (g ? pick(g, H) : H[0]) + (ab && city ? L.at + city : '');
    const facts = [[dist, city].filter(Boolean).join(', '), p.area ? p.area + ' m²' : '', p.floor ? L.floor + floor(p.floor) : '', p.price != null && p.price !== '' ? '€' + Number(p.price).toLocaleString('bg-BG') + (rent ? L.month : '') : ''].filter(Boolean).join(' · ');
    let d = String((p.desc_tr || {})[lg] || L.tpl(w, { area: p.area, d: dist || city, city, fl: p.floor ? floor(p.floor) : '', ex: (p.extra || '').trim(), rent })).trim();
    if (d.length > 700) d = d.slice(0, 700).replace(/\s+\S*$/, '') + '…';
    const ex = ab ? extras(p, lg, g, own).filter((x) => !own || !/propriétaire, sans agent|מהבעלים, בלי תיווך/.test(x)) : [];
    const url = g && g.no_link ? NOLINK[lg] : `${L.tail(own)} ${o.url ? link(o.url, g, lg) : ''}`;
    const no = p.code ? '\n' + L.no + p.code : '';
    const who = own ? '' : [latin(o.who || ''), o.phone || ''].filter(Boolean).join(' · ');
    return `${head}\n${facts}${ex.length ? '\n' + ex.join('\n') : ''}${d ? '\n\n' + d : ''}\n\n${url}${no}${who ? '\n' + who : ''}`;
  }
  // Languages a group posts in, from its free-text "lang" field ("BG", "RU, EN"...).
  const LANGS = ['bg', 'ru', 'en', 'de', 'fr', 'he'];
  const langs = (g) => { const v = String((g && g.lang) || '').toLowerCase(); return LANGS.filter((l) => new RegExp('\\b' + l + '\\b').test(v)).sort((a, b) => v.indexOf(a) - v.indexOf(b)); };
  // The language we post in: a group in a language we have no text for yet (Lithuanian…) gets the English one.
  const postLang = (g) => langs(g)[0] || (abroad(g) || String((g && g.lang) || '').trim() ? 'en' : 'bg');
  const LNAME = { bg: 'български', ru: 'руски', en: 'английски', de: 'немски', fr: 'френски', he: 'иврит' };
  const langLabel = (g) => langs(g).map((l) => LNAME[l]).join(', ');
  // Per-listing status in a group: posts[key] = posted_at (posted only), state[key] = {st, at} for opened/pending.
  function postMaps(rows) {
    const posts = {}, state = {};
    for (const x of rows || []) { const k = x.property_id + '|' + x.group_id, st = x.status || 'posted'; if (st === 'posted') posts[k] = x.posted_at; else state[k] = { st, at: x.posted_at }; }
    return { posts, state };
  }
  // Split a property's groups into: still to post, waiting for a group admin, posted in the last 7 days.
  // Posted means "done" for the group's own pause (min_days, 7 by default). Rejected posts are not offered again.
  function split(gs, pid, posts, state) {
    const now = Date.now(), o = { todo: [], pend: [], done: [], rej: [] };
    for (const g of gs) { const k = pid + '|' + g.id, at = posts[k], x = state && state[k];
      if (x && x.st === 'rejected') o.rej.push(g);
      else if (at && now - new Date(at) <= days(g) * 864e5) o.done.push(g); else if (!at && x && x.st === 'pending') o.pend.push(g); else o.todo.push(g); }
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
  return { ALL, latin, floor, AUD, aud, light, badges, days, quota, quotaAuto, src, link, extras, NOLINK, pick, letter, adminUrl, pace, areas, areaOf, hubOf, where, label, NET, detect, href, forProperty, whyNot, WHY, typeOf, ctry, langs, postLang, langLabel, LNAME, POST, post, abroad, postMaps, split, ddmm, files, mobile, canShareFiles, shareAll, saveAll, zipAll, copy };
})();
