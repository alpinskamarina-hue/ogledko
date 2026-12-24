// Public demo cabinet: /app/?demo runs the real app on sample data kept in this browser tab.
// Nothing reaches the database: every Supabase call is answered here. Дана/Дан talk through the public demo_helper action.
(function () {
  let on = false;
  try {
    if (/[?&]demo\b/.test(location.search)) sessionStorage.setItem('og-demo', '1');
    on = sessionStorage.getItem('og-demo') === '1';
  } catch (_) { on = /[?&]demo\b/.test(location.search); }
  if (!on) return;
  try { const lq = new URLSearchParams(location.search).get('lang'); if (['bg', 'ru', 'en'].includes(lq)) localStorage.setItem('ogledko-lang', lq); } catch (_) {}
  window.OG_DEMO = true;
  const SB = 'https://grjsklkpunjvkdkelkpl.supabase.co';
  const UID = '00000000-0000-4000-8000-00000000de30';
  const DEMO_VID = new Set();
  const PH = n => SB + '/storage/v1/object/public/site/home-' + n + '.jpg';
  const now = new Date();
  const at = (d, h, m = 0) => { const x = new Date(now); x.setDate(x.getDate() + d); x.setHours(h, m, 0, 0); return x.toISOString(); };
  const ago = d => new Date(Date.now() - d * 864e5).toISOString();
  const day = d => at(d, 12).slice(0, 10);
  const cl = o => Object.assign({ owner_id: UID, phone: '', email: '', source: 'Telegram', hot: false, interest: '', budget: '', payment: '', timing: '', lang: 'BG', notes: '', property_id: null, want_deal: 'Продажба', want_types: [], want_city: 'Варна', want_districts: [], budget_min: null, budget_max: null, rooms_min: null, rooms_max: null, floor_not_first: false, floor_not_last: false, want_constr: [], must: [], updated_at: ago(1), created_at: ago(6) }, o);
  const pr = o => Object.assign({ owner_id: UID, city: 'Варна', deal: 'Продажба', status: 'Активен', photos: [], features: [], floor: '', rooms: null, construction: 'Тухла', desc_bg: '', desc_ru: '', desc_en: '', on_portal: true, portal_at: ago(20), checked_at: ago(2), updated_at: ago(3), created_at: ago(20) }, o);
  const DB = {
    profiles: [{ id: UID, work_mode: 'solo', country: new URLSearchParams(location.search).get('country') === 'CY' ? 'CY' : 'BG', license_no: null, full_name: 'Иван Петров', agency: 'Имоти Варна', city: 'Варна', phone: '+359 88 123 4567', plan: 'sec', helper: (() => { try { return localStorage.getItem('og-helper-persona') === 'm' ? 'm' : 'f'; } catch (_) { return 'f'; } })(), trial_ends_at: at(6, 12), created_at: ago(1), langs: ['BG', 'RU', 'EN'], handle: 'ivan_petrov', about: 'Брокер във Варна от 2014 г. Апартаменти до морето, работя с купувачи от чужбина.', com_buyer_pct: 3, com_seller_pct: 2, com_rent_pct: 50, notify_on: true, is_admin: false, ...(/[?&]founder=\d/.test(location.search) ? { founder_no: +location.search.match(/[?&]founder=(\d+)/)[1], founder_at: ago(0), plan: 'ag', paid_until: '2099-12-31T00:00:00Z' } : {}) }],
    clients: [
      cl({ id: 'c1', name: 'Мария Иванова', stage: 'Оглед', phone: '+359 87 111 2233', hot: true, interest: '2-стаен до морето', budget: 'до 130 000 €', payment: 'Кредит, одобрен', timing: 'До 2 месеца', want_types: ['Двустаен'], want_districts: ['Чайка', 'Бриз'], budget_max: 130000, rooms_min: 2, rooms_max: 2, property_id: 'p1', updated_at: ago(0.1) }),
      cl({ id: 'c2', name: 'Георги Димитров', stage: 'Квалифициран', phone: '+359 88 222 3344', source: 'imot.bg', interest: 'Студио за инвестиция', budget: '60–75 000 €', payment: 'Собствени средства', timing: 'Веднага', want_types: ['Едностаен'], want_districts: ['Морска градина', 'Център'], budget_min: 60000, budget_max: 75000, property_id: 'p2' }),
      cl({ id: 'c3', name: 'Анна Смирнова', stage: 'Нов', lang: 'RU', source: 'Сайт', interest: 'Апартамент с изглед към морето', budget: 'до 160 000 €', timing: 'Пролетта', want_types: ['Тристаен'], want_districts: ['Бриз'], budget_max: 160000, rooms_min: 3, updated_at: ago(0.02), created_at: ago(0.02) }),
      cl({ id: 'c4', name: 'Thomas Weber', citizenship: 'Германия', is_eu: true, stage: 'Преговори', lang: 'EN', source: 'Telegram', hot: true, interest: 'Тристаен в Бриз', budget: '150 000 €', payment: 'Собствени средства', timing: 'Този месец', want_types: ['Тристаен'], want_districts: ['Бриз'], budget_max: 155000, rooms_min: 3, property_id: 'p3', updated_at: ago(0.5) }),
      cl({ id: 'c5', name: 'Елена Колева', stage: 'Нов', source: 'alo.bg', want_deal: 'Наем', interest: 'Наем, 2-стаен', budget: 'до 600 €/мес', timing: 'От 1-во число', want_types: ['Двустаен'], budget_max: 600, updated_at: ago(0.3), created_at: ago(0.3) }),
      cl({ id: 'c10', name: 'Светла Маринова', stage: 'Отказ', source: 'alo.bg', interest: 'Двустаен, Левски', budget: 'до 95 000 €', budget_max: 95000, lost_reason: 'Купи чрез друг брокер', lost_at: ago(95), updated_at: ago(95), created_at: ago(130) }),
      cl({ id: 'c6', name: 'Николай Стоянов', stage: 'Сделка', source: 'Препоръка', interest: 'Къща в Виница', budget: '210 000 €', updated_at: ago(9), created_at: ago(40) }),
    ],
    client_tasks: [
      { id: 't1', owner_id: UID, client_id: 'c2', text: 'Изпрати подборка от 3 студиа', done: false, due_at: at(0, 12), kind: 'send', auto: false, created_at: ago(1) },
      { id: 't2', owner_id: UID, client_id: 'c1', text: 'Обади се за решението след огледа', done: false, due_at: at(0, 17), kind: 'call', auto: false, created_at: ago(1) },
      { id: 't3', owner_id: UID, client_id: 'c4', text: 'Изпрати проект на предварителен договор', done: false, due_at: at(1, 10), kind: 'send', auto: false, created_at: ago(1) },
      { id: 't4', owner_id: UID, client_id: 'c3', text: 'Отговори за ипотека за чужденци', done: false, due_at: at(-1, 16), kind: 'call', auto: true, created_at: ago(2) },
    ],
    showings: [
      { id: 's1', owner_id: UID, client_id: 'c1', property_id: 'p1', starts_at: at(0, 11), duration_min: 60, status: 'confirmed', place: 'Чайка, бл. 12', created_at: ago(2) },
      { id: 's2', owner_id: UID, client_id: 'c2', property_id: 'p2', starts_at: at(0, 15, 30), duration_min: 45, status: 'planned', place: 'Морска градина', created_at: ago(1) },
      { id: 's3', owner_id: UID, client_id: 'c4', property_id: 'p3', starts_at: at(1, 10), duration_min: 60, status: 'confirmed', place: 'Бриз', created_at: ago(1) },
      { id: 's4', owner_id: UID, client_id: 'c6', property_id: 'p4', starts_at: at(-12, 14), duration_min: 60, status: 'done', place: 'Виница', outcome: 'Хареса', created_at: ago(14) },
    ],
    properties: [
      pr({ id: 'p1', code: 'VAR-10112', listing_no: 10112, internal_no: 'МД-0417', own_name: 'Стефка Ганева', contract_from: day(-30), contract_to: day(60), type: 'Двустаен', rooms: 2, district: 'Чайка', price: 118000, area: 64, floor: '3 от 6', photos: [PH(1), PH(2), PH(3), PH(4)], features: ['Асансьор', 'Тераса', 'Паркинг', 'Затворен комплекс', 'Охрана 24/7', 'Басейн', 'Детска площадка', 'Централно отопление'], share_token: 'demo112', desc_bg: 'Светъл двустаен апартамент на 10 минути пеша от морето, с тераса и асансьор. Обзаведен, готов за нанасяне.' }),
      pr({ id: 'p2', code: 'VAR-10097', listing_no: 10097, type: 'Едностаен', rooms: 1, district: 'Морска градина', price: 68000, area: 38, floor: '4 от 5', photos: [PH(3)], features: ['Тераса'], share_token: 'demo097' }),
      pr({ id: 'p3', code: 'VAR-10134', listing_no: 10134, internal_no: 'МД-0388', own_name: 'Петър Русев', contract_from: day(-80), contract_to: day(10), type: 'Тристаен', rooms: 3, district: 'Бриз', price: 152000, area: 96, floor: '5 от 7', photos: [PH(4), PH(1)], features: ['Асансьор', 'Подземен гараж', 'Морска гледка', 'Ново строителство', 'Акт 16', 'Тераса', 'Видеонаблюдение'], share_token: 'demo134', contract: 'Ексклузивен' }),
      pr({ id: 'p4', code: 'VAR-10081', listing_no: 10081, type: 'Къща', rooms: 4, district: 'Виница', price: 210000, area: 160, status: 'Продаден', photos: [PH(2)], share_token: 'demo081' }),
      pr({ id: 'p5', code: 'VAR-10140', listing_no: 10140, type: 'Двустаен', rooms: 2, district: 'Левски', deal: 'Наем', price: 550, area: 58, floor: '2 от 8', photos: [PH(3), PH(4)], features: ['Обзаведен'], share_token: 'demo140' }),
    ],
    deals: [
      { id: 'd1', owner_id: UID, client_id: 'c4', property_id: 'p3', stage: 'Капаро', price: 150000, deposit: 5000, deposit_at: day(-1), com_buyer_pct: 3, com_seller_pct: 2, kyc: { c: { kind: 'eu', name: 'Thomas Weber', chk: { id: { ok: true, at: day(-2) }, rep: { ok: true, v: 'self', at: day(-2) }, pep: { ok: true, v: 'no', at: day(-2) }, purp: { ok: true, v: 'home', at: day(-2) } } }, s: { kind: 'bg', name: 'Петър Русев', chk: { id: { ok: true, at: day(-3) } } } }, docs: {}, created_at: ago(2), updated_at: ago(0.5) },
      { id: 'd2', owner_id: UID, client_id: 'c6', property_id: 'p4', stage: 'Комисиона получена', price: 205000, com_buyer_pct: 3, com_seller_pct: 2, closed_at: ago(9), kyc: { c: { kind: 'bg', name: 'Николай Стоянов', chk: { id: { ok: true, at: day(-28) }, rep: { ok: true, v: 'self', at: day(-28) }, pep: { ok: true, v: 'no', at: day(-28) }, sanc: { ok: true, at: day(-28) }, funds: { ok: true, at: day(-28) }, purp: { ok: true, v: 'home', at: day(-28) } } }, s: { kind: 'bg', name: 'Иво Петков', chk: { id: { ok: true, at: day(-28) }, rep: { ok: true, v: 'self', at: day(-28) }, pep: { ok: true, v: 'no', at: day(-28) }, sanc: { ok: true, at: day(-28) }, funds: { ok: true, at: day(-28) } } } }, kyc_at: ago(27), created_at: ago(30), updated_at: ago(9) },
    ],
    conversations: [
      { id: 'v1', owner_id: UID, client_id: 'c3', title: 'Анна Смирнова · Telegram', channel: 'telegram', chat_id: 1, lang: 'ru', status: 'wait', reason: 'Пита за ипотека за чужденци', last_at: ago(0.02), created_at: ago(0.03) },
      { id: 'v2', owner_id: UID, client_id: 'c1', title: 'Мария Иванова · Telegram', channel: 'telegram', chat_id: 2, lang: 'bg', status: 'ai', last_at: ago(0.4), created_at: ago(3) },
      { id: 'v3', owner_id: UID, client_id: 'c5', title: 'Елена Колева · сайт', channel: 'web', chat_id: 3, lang: 'bg', status: 'done', last_at: ago(0.3), created_at: ago(0.3) },
    ],
    messages: [
      { id: 'm1', conversation_id: 'v1', owner_id: UID, role: 'client', text: 'Здравствуйте! Видела трёшку в Бризе с видом на море. Она ещё актуальна?', created_at: ago(0.03) },
      { id: 'm2', conversation_id: 'v1', owner_id: UID, role: 'ai', text: 'Здравствуйте, Анна! Да, VA-134 в Бризе свободна: 96 м², 5 этаж, вид на море, 152 000 €. Какой бюджет и когда вам удобно посмотреть?', created_at: ago(0.029) },
      { id: 'm3', conversation_id: 'v1', owner_id: UID, role: 'client', text: 'До 160 000. А иностранцу дадут ипотеку в Болгарии?', created_at: ago(0.025) },
      { id: 'm4', conversation_id: 'v1', owner_id: UID, role: 'ai', text: 'Хороший вопрос, по ипотеке точно ответит Иван, я передала ему. Пока могу записать вас на просмотр: завтра в 12:00 или в 16:30?', created_at: ago(0.024) },
      { id: 'm5', conversation_id: 'v2', owner_id: UID, role: 'client', text: 'Здравейте, двустайният в Чайка още ли е свободен? Може ли оглед?', created_at: ago(3) },
      { id: 'm6', conversation_id: 'v2', owner_id: UID, role: 'ai', text: 'Здравейте, Мария! Да, VA-112 е свободен: 64 м², 3 етаж, 118 000 €. Мога да ви запиша днес в 11:00 или утре в 15:00. Кое ви е удобно?', created_at: ago(2.99) },
      { id: 'm7', conversation_id: 'v2', owner_id: UID, role: 'client', text: 'Днес в 11 е чудесно.', created_at: ago(2.98) },
      { id: 'm8', conversation_id: 'v2', owner_id: UID, role: 'ai', text: 'Записах ви за днес в 11:00, Чайка, бл. 12. Иван ще ви чака на входа. Ще ви напомня час преди огледа.', created_at: ago(2.97) },
      { id: 'm9', conversation_id: 'v3', owner_id: UID, role: 'client', text: 'Търся двустаен под наем до 600 €.', created_at: ago(0.3) },
      { id: 'm10', conversation_id: 'v3', owner_id: UID, role: 'ai', text: 'Имам двустаен в Левски, 58 м², обзаведен, 550 €/мес. Изпращам ви връзка със снимките.', created_at: ago(0.29) },
    ],
    secretary_settings: [{ owner_id: UID, enabled: true, slug: 'demo', tone: 'Приятелски', langs: ['BG', 'RU', 'EN'], ask: [], escalate: [], rules: [], notify_on: true, notify_chat_id: null, digest_hour: 8, sales_model: 'spin' }],
    secretary_knowledge: [], selections: [], offers: [], property_views: [{ id: 'w1', owner_id: UID, property_id: 'p3', created_at: ago(0.1) }, { id: 'w4', owner_id: UID, property_id: 'p3', client_id: 'c4', created_at: ago(0.3), seconds: 240 }, { id: 'w5', owner_id: UID, property_id: 'p3', client_id: 'c4', created_at: ago(1.2), seconds: 95 }, { id: 'w6', owner_id: UID, property_id: 'p3', client_id: 'c4', created_at: ago(2), seconds: 180 }, { id: 'w2', owner_id: UID, property_id: 'p3', created_at: ago(0.05), src: 'g-g5' }, { id: 'w3', owner_id: UID, property_id: 'p3', created_at: ago(0.04), src: 'g-g5' }],
    client_events: [
      { id: 'e1', owner_id: UID, client_id: 'c1', kind: 'call', dir: 'out', dur_min: 6, body: 'Обадих се след огледа. Харесва Чайка, но иска да види и нещо по-близо до плажа. Мъжът ѝ идва в събота.', meta: { summary: 'Хареса двустайния в Чайка, иска да види и по-близо до плажа. Решават в събота с мъжа си.', next: 'Изпрати 2 варианта до плажа преди събота', ai: true }, created_at: ago(1.2) },
      { id: 'e2', owner_id: UID, client_id: 'c1', kind: 'stage', meta: { from: 'Квалифициран', to: 'Оглед' }, created_at: ago(2.9) },
      { id: 'e3', owner_id: UID, client_id: 'c1', kind: 'note', body: 'Кредитът е одобрен в ДСК до 110 000 €.', meta: {}, created_at: ago(2.5) },
      { id: 'e4', owner_id: UID, client_id: 'c4', kind: 'call', dir: 'in', dur_min: 12, body: '', meta: { summary: 'Готов е да даде оферта 150 000 €, ако собственикът остави гаража.', next: 'Попитай собственика за гаража', ai: true }, created_at: ago(0.6) },
    ],
    property_prices: [], invoices: [], ai_usage: [], social_posts: [{ property_id: 'p1', group_id: 'g2', owner_id: UID, status: 'posted', posted_at: ago(9) }, { property_id: 'p1', group_id: 'g10', owner_id: UID, status: 'posted', posted_at: ago(10) }],
    geo_places: [['bg', 'България', 'Болгария', 'Bulgaria', '🇧🇬'], ['de', 'Германия', 'Германия', 'Germany', '🇩🇪'], ['gb', 'Великобритания', 'Великобритания', 'United Kingdom', '🇬🇧'], ['il', 'Израел', 'Израиль', 'Israel', '🇮🇱'], ['fr', 'Франция', 'Франция', 'France', '🇫🇷'], ['lt', 'Литва', 'Литва', 'Lithuania', '🇱🇹'], ['pl', 'Полша', 'Польша', 'Poland', '🇵🇱']]
      .map(([id, name_bg, name_ru, name_en, flag], sort) => ({ id, kind: 'country', name_bg, name_ru, name_en, flag, sort })),
    social_groups: [
      { id: 'g1', kind: 're', place_id: 'bg-varna', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Квартири под наем Варна', url: 'https://www.facebook.com/groups/320234880861482', area: 'Варна и областта', city: 'Варна', deal: 'r', lang: 'bg', members: 61900, enabled: true, alive: true, who: 'all' },
      { id: 'g2', activity: 3, activity_at: ago(2), kind: 're', place_id: 'bg-varna', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Имоти Варна', url: 'https://www.facebook.com/groups/imotivarna', area: 'Варна и областта', city: 'Варна', deal: 'sr', lang: 'bg', members: 23400, enabled: true, alive: true, who: 'all' },
      { id: 'g3', activity: 2, activity_at: ago(2), place_id: 'bg-varna', broker_access: 'ok', owner_access: 'ok', network: 'tg', name: 'Варна - Болгария', url: 'https://t.me/varnafree', area: 'Варна и областта', city: 'Варна', deal: 'sr', lang: 'ru', members: 7396, enabled: true, alive: true, who: 'all' },
      { id: 'g4', activity: 3, activity_at: ago(2), kind: 're', place_id: 'bg', broker_access: 'ok', owner_access: 'ok', network: 'tg', name: 'НЕДВИЖИМОСТЬ • Болгария', url: 'https://t.me/bulgarian2022', area: 'Вся България', city: null, deal: 'sr', lang: 'ru', members: 5396, enabled: true, alive: true, who: 'all' },
      // buyers from abroad (081_groups_abroad.sql), real groups checked on 2026-12-18
      { id: 'g5', activity: 1, activity_at: ago(2), place_id: 'bg-varna', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Deutsche in Varna', url: 'facebook.com/groups/588096501254866', area: 'Варна и областта', city: 'Варна', deal: 'sr', lang: 'DE, EN', members: 3400, enabled: true, alive: true, who: 'all', country: 'DE', ads: 'ok', must_join: true, risk: 'low', rules_at: '2026-12-18', rules: 'Обяви за жилища са изрично разрешени. Само на немски или английски, постове на български се трият. Трябва да сте член.' },
      { id: 'g6', place_id: 'de', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Auswandern nach Bulgarien – Info & Kleinanzeigen', url: 'facebook.com/groups/bulgarienkleinanzeigen', area: 'Вся България', city: null, deal: 'sr', lang: 'DE', members: 15500, enabled: true, alive: true, who: 'all', country: 'DE', ads: 'ok', section: 'Kaufen & Verkaufen', risk: 'mid', rules_at: '2026-12-18', rules: 'Имоти само през раздела „Kaufen & Verkaufen“ (карта за продажба), обикновен пост няма да бъде одобрен. Без линкове към Telegram и към други групи и страници. На немски.' },
      { id: 'g7', kind: 're', place_id: 'de', broker_access: 'admin', owner_access: 'admin', network: 'fb', name: 'Bulgarien, Auswandern, Immobilien, Unternehmer', url: 'facebook.com/groups/473065867626297', area: 'Вся България', city: null, deal: 'sr', lang: 'DE', members: 3000, enabled: true, alive: true, who: 'all', country: 'DE', ads: 'admin', risk: 'high', rules_at: '2026-12-18', rules: '„Werbung nur nach Absprache“: реклама само след уговорка с админа.' },
      { id: 'g8', activity: 2, activity_at: ago(2), kind: 're', place_id: 'bg', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Bulgarian Real Estate (Sales and Rent)', url: 'facebook.com/groups/bulgarianrealestate', area: 'Вся България', city: null, deal: 'sr', lang: 'EN', members: 60800, enabled: true, alive: true, who: 'all', country: 'INT', ads: 'ok', price_req: true, risk: 'low', rules_at: '2026-12-18', rules: 'Агентите са добре дошли. До 20 активни обяви на човек. Линкове към сайтове може. Нужни: цена, място, снимки, площ. Без дубли: обновете стария пост.' },
      { id: 'g9', activity: 1, activity_at: ago(2), kind: 're', place_id: 'bg', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Houses & Apartments 4 Sale in Bulgaria', url: 'facebook.com/groups/Houses4saleinBulgaria', area: 'Вся България', city: null, deal: 's', lang: 'EN', members: 97000, enabled: true, alive: true, who: 'all', country: 'INT', ads: 'ok', no_link: true, price_req: true, min_days: 30, risk: 'mid', rules_at: '2026-12-18', rules: 'Само продажба. Цена в евро с цифри. Снимки отвън и отвътре. Без линкове. Една обява на агент, напишете „agent“ или „owner“. Нужен Акт 14/15/16. Модерация. Само английски.' },
      { id: 'g10', place_id: 'bg', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Русскоговорящая Болгария', url: 'facebook.com/groups/RussianSpeakingBulgaria', area: 'Вся България', city: null, deal: 'sr', lang: 'RU', members: 55000, enabled: true, alive: true, who: 'all', country: 'INT', ads: 'ok', risk: 'low', rules_at: '2026-12-18', rules: 'Само на руски. Град или регион в началото на поста. Не повтаряйте обявата няколко пъти подред.' },
      { id: 'g11', place_id: 'de', broker_access: 'admin', owner_access: 'admin', network: 'fb', name: 'Русские в Германии !', url: 'facebook.com/groups/297907397273453', area: 'Вся България', city: null, deal: 'sr', lang: 'RU', members: 93400, enabled: true, alive: true, who: 'all', country: 'DE', ads: 'paid', risk: 'high', admin_contact: 'Nikolay Komarov', rules_at: '2026-12-18', rules: 'Всяка реклама само платено. Пишете на админа.' },
      { id: 'g12', activity: 0, activity_at: ago(2), kind: 'flea', place_id: 'de', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Объявления по всей Германии', url: 'facebook.com/groups/384975376847713', area: 'Вся България', city: null, deal: 'sr', lang: 'RU', members: 37600, enabled: true, alive: true, who: 'all', country: 'DE', ads: 'ok', risk: 'low', rules_at: '2026-12-18', rules: 'Няма правила.' },
      { id: 'g13', kind: 're', place_id: 'fr', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Français en Bulgarie – Immobilier', url: 'facebook.com/groups/francaisbulgarie', area: 'Вся България', city: null, deal: 'sr', lang: 'FR, EN', members: 6400, enabled: true, alive: true, who: 'all', country: 'FR', ads: 'ok', price_req: true, rules_at: '2026-12-20', rules: 'Обяви за имоти са разрешени, с цена и град.' },
      { id: 'g15', activity: 2, activity_at: ago(2), kind: 're', place_id: 'gb', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Brits in Bulgaria – Property & Life', url: 'facebook.com/groups/britsinbulgariaproperty', area: 'Вся България', city: null, deal: 's', lang: 'EN', members: 21500, enabled: true, alive: true, who: 'all', country: 'GB', ads: 'ok', price_req: true, risk: 'low', rules_at: '2026-12-20', rules: 'Обяви за имоти са разрешени, с цена в евро.' },
      // 111_group_match.sql: groups about one kind of property or price, and a country Yavor added
      { id: 'g17', place_id: 'bg-varna', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Парцели и земя край Варна', url: 'facebook.com/groups/parcelivarna', area: 'Варна и областта', city: 'Варна', deal: 's', lang: 'bg', members: 7300, enabled: true, alive: true, who: 'all', types: ['plot'], kind: 're' },
      { id: 'g18', place_id: 'bg', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Луксозни имоти България', url: 'facebook.com/groups/luksozniimoti', area: 'Вся България', city: null, deal: 's', lang: 'bg', members: 6400, enabled: true, alive: true, who: 'all', segment: 'high', kind: 're' },
      { id: 'g19', place_id: 'bg', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Офиси и магазини под наем и продажба', url: 'facebook.com/groups/ofisimagazini', area: 'Вся България', city: null, deal: 'sr', lang: 'bg', members: 9000, enabled: true, alive: true, who: 'all', types: ['com'], kind: 're' },
      { id: 'g20', place_id: 'bg-burgas', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Имоти Бургас', url: 'facebook.com/groups/imotiburgas', area: 'Бургас и областта', city: 'Бургас', deal: 'sr', lang: 'bg', members: 29000, enabled: true, alive: true, who: 'all', kind: 're' },
      { id: 'g21', place_id: 'bg-varna', broker_access: 'no', owner_access: 'ok', network: 'fb', name: 'Варна: само от собственици', url: 'facebook.com/groups/varnabezposrednik', area: 'Варна и областта', city: 'Варна', deal: 'sr', lang: 'bg', members: 24000, enabled: true, alive: true, who: 'owners', kind: 're' },
      { id: 'g22', place_id: 'lt', broker_access: 'ok', owner_access: 'ok', network: 'fb', name: 'Nekilnojamasis turtas Bulgarijoje', url: 'facebook.com/groups/ntbulgarijoje', area: 'Вся България', city: null, deal: 's', lang: 'LT', members: 5400, enabled: true, alive: true, who: 'all', country: 'LT', kind: 're' },
      { id: 'g16', place_id: 'bg-varna', broker_access: 'admin', owner_access: 'ok', network: 'fb', name: 'Наеми и продажби Варна', url: 'facebook.com/groups/naemiprodajbivarna', area: 'Варна и областта', city: 'Варна', deal: 'sr', lang: 'bg', members: 12000, enabled: true, alive: true, who: 'all', ads: 'admin', rules_at: '2026-12-20', rules: 'Брокери само след разрешение от админа.' },
      { id: 'g14', place_id: 'il', broker_access: 'admin', owner_access: 'ok', network: 'fb', name: 'ישראלים בבולגריה · Israelis in Bulgaria', url: 'facebook.com/groups/israelisbg', area: 'Вся България', city: null, deal: 'sr', lang: 'HE, EN', members: 3900, enabled: true, alive: true, who: 'all', country: 'IL', ads: 'admin', rules_at: '2026-12-20', rules: 'Реклама от брокери само с разрешение на админа; собственици могат.' },
    ],
  };
  // «Откъде гледат» (assets/og-sources.js): openings of the demo flat p3 from different channels, and one ad link.
  (() => {
    const ch = [['g-g5', null, 0, 34, 110], [null, 'facebook', 'var-10134-koledna', 28, 45], ['portal', null, 0, 14, 130], ['wa', null, 0, 9, 185], ['qr', null, 0, 4, 250], ['vb', null, 0, 3, 160], [null, null, 'facebook.com', 6, 30], [null, null, 0, 7, 40]];
    let n = 0;
    for (const [src, us, x, k, sec] of ch) for (let i = 0; i < k; i++) {
      n++; DB.property_views.push({ id: 'wv' + n, owner_id: UID, property_id: 'p3', visitor: 'dv' + n % 97 + (src || us || 'n'), created_at: ago((n * 0.37) % 26), seconds: Math.round(sec * (0.4 + (n % 7) / 5)),
        src: src, utm_source: us, utm_medium: us ? 'paid' : null, utm_campaign: us ? x : null, ref_host: !src && !us && x ? x : null });
    }
    const c4 = DB.clients.find(c => c.id === 'c4'); if (c4) { c4.src_code = 'g-g5'; }
    DB.promo_links = [{ id: 'pl1', owner_id: UID, property_id: 'p3', source: 'facebook', name: 'Коледна', campaign: 'var-10134-koledna', created_at: ago(9) }];
  })();
  const SEED = JSON.stringify(DB);
  // ---- tiny PostgREST: filters eq/neq/in/is/gt/gte/lt/lte/not.is, order, limit ----
  function cast(v) { if (v === 'null') return null; if (v === 'true') return true; if (v === 'false') return false; return v; }
  function test(row, col, expr) {
    const v = col.includes('->') ? (row[col.split('->')[0]] || {})[col.split('->')[1]] : row[col]; const i = expr.indexOf('.'); let op = expr.slice(0, i), arg = expr.slice(i + 1);
    let neg = false; if (op === 'not') { neg = true; const j = arg.indexOf('.'); op = arg.slice(0, j); arg = arg.slice(j + 1); }
    let r;
    if (op === 'eq') r = String(v) === arg; else if (op === 'neq') r = String(v) !== arg;
    else if (op === 'is') r = (v ?? null) === cast(arg);
    else if (op === 'in') { const list = arg.replace(/^\(|\)$/g, '').split(',').map(s => s.replace(/^"|"$/g, '')); r = list.includes(String(v)); }
    else if (op === 'gt') r = v != null && v > arg; else if (op === 'gte') r = v != null && v >= arg;
    else if (op === 'lt') r = v != null && v < arg; else if (op === 'lte') r = v != null && v <= arg;
    else if (op === 'cs' && arg[0] === '[') { const want = JSON.parse(arg); r = Array.isArray(v) && want.every(w => v.some(x => Object.keys(w).every(k => String(x[k]) === String(w[k])))); }
    else if (op === 'cs') r = Array.isArray(v) && arg.replace(/[{}]/g, '').split(',').every(x => v.includes(x));
    else r = true;
    return neg ? !r : r;
  }
  function pick(rows, sp) {
    let out = rows.slice();
    for (const [k, val] of sp) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) continue;
      if (k === 'or') continue;
      out = out.filter(r => test(r, k, val));
    }
    const ord = sp.get('order');
    if (ord) { const parts = ord.split(',').map(o => o.split('.')); out.sort((a, b) => { for (const [c, dir] of parts) { const x = a[c], y = b[c]; if (x === y) continue; const s = (x == null ? 1 : y == null ? -1 : x < y ? -1 : 1); return dir === 'desc' ? -s : s; } return 0; }); }
    const lim = +sp.get('limit'); if (lim) out = out.slice(+(sp.get('offset') || 0), +(sp.get('offset') || 0) + lim);
    return out;
  }
  const uid = () => 'n' + Math.random().toString(36).slice(2, 10);
  let DEMO_MB = { opts: {} };
  const J = (body, status = 200, headers = {}) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: Object.assign({ 'content-type': 'application/json' }, headers) });
  const E = msg => J({ code: 'P0001', message: msg, details: null, hint: null }, 400); // ошибка RPC, как у PostgREST
  // «Собственици»: sample listings from private owners (Veksa Owner)
  const own = o => Object.assign({ deal: 'Продажба', type: 'Двустаен', rooms: 2, floor: '', district: '', city: 'Варна', construction: 'Тухла', furniture: 'Обзаведен', features: [], photos: [], share_token: 'demo', call_broker: false, owner_phone: null, my_offers: [], offers_n: 0, deposit: null, avail_from: null }, o);
  const OWNF = [
    own({ id: 'o1', district: 'Бриз', area: 68, floor: '4/6', price: 124000, photos: [PH(3)], created_at: ago(3), call_broker: true, owner_first: 'Петя', offers_n: 1 }),
    own({ id: 'o2', deal: 'Наем', district: 'Център', area: 55, floor: '3/5', price: 550, photos: [PH(1)], created_at: ago(6), owner_first: 'Стоян', deposit: 550, avail_from: day(10) }),
    own({ id: 'o3', type: 'Тристаен', rooms: 3, district: 'Левски', area: 92, floor: '6/8', price: 159000, photos: [PH(2)], created_at: ago(71), owner_first: 'Румяна', construction: 'ЕПК' }),
    own({ id: 'o4', city: 'Несебър', type: 'Студио', rooms: 1, area: 38, floor: '2/5', price: 59000, photos: [PH(4)], created_at: ago(12), owner_first: 'Олга', features: ['Морска гледка'] }),
    own({ id: 'o5', city: 'Бургас', district: 'Лазур', area: 71, floor: '5/7', price: 132000, photos: [], created_at: ago(1), owner_first: 'Иван', call_broker: true }),
  ];
  const realFetch = window.fetch.bind(window);
  // вкладка «Портал» в демо: портал Варны из демо-объектов + несколько чужих, один дубль (assets/og-portal-tab.js)
  function demoPortal() {
    const it = (p, x) => Object.assign({ t: p.share_token, code: p.code, deal: p.deal, type: p.type, rooms: p.rooms, area: p.area, floor: p.floor, district: p.district, city: p.city, price: p.price,
      photo: (p.photos || [])[0] || null, nph: (p.photos || []).length, eq: [], feat: p.features || [], desc: { bg: p.desc_bg, ru: p.desc_ru, en: p.desc_en }, attrs: p.attrs || {}, b: { name: 'Иван Петров', agency: 'Имоти Варна' }, also: [] }, x || {});
    const mine = DB.properties.filter(p => p.status === 'Активен' && p.on_portal && (p.photos || []).length && p.share_token);
    const out = [], other = (p, i, x) => it(p, Object.assign({ t: 'dmo' + p.id + i, code: '', price: Math.round(p.price * (1 + (i - 1.5) * 0.06)), b: { name: ['Мария Георгиева', 'Петър Колев', 'Елена', 'Стефан Иванов'][i % 4], agency: ['Sea Homes', 'Адрес', '', 'Варна Пропърти'][i % 4], owner: i === 2 } }, x || {}));
    for (const p of mine) {
      if (p.id === 'p2') { out.push(other(p, 0, { nph: 9, also: [{ t: p.share_token, price: p.price, name: 'Иван Петров', agency: 'Имоти Варна' }] })); continue; }
      out.push(it(p));
      for (let i = 0; i < (p.id === 'p1' ? 5 : 3); i++) out.push(other(p, i, { nph: 4 + i * 3, desc: { bg: i % 2 ? 'Светъл апартамент. '.repeat(14) : '', ru: i % 2 ? 'Светлая квартира. '.repeat(6) : '', en: '' } }));
    }
    return { items: out, n: 214, goal: 300 };
  }
  function demoPortalMine() {
    const S = { p1: [47, 12, 5, 2, 2, [3, 5, 2, 7, 6, 9, 11], 21, 14, { ru: 28, en: 12, bg: 7 }], p2: [6, 1, 0, 1, 0, [0, 1, 0, 2, 0, 1, 1], 3, 2, { ru: 4, en: 2 }], p3: [31, 9, 4, 1, 1, [2, 4, 3, 5, 4, 6, 4], 12, 15, { en: 17, ru: 10, bg: 4 }], p5: [18, 3, 2, 3, 1, [1, 2, 4, 3, 2, 3, 3], 9, 7, { bg: 11, en: 7 }] };
    return DB.properties.map(p => { const s = S[p.id] || [0, 0, 0, 0, 0, [0, 0, 0, 0, 0, 0, 0], 0, 0, {}];
      return { property_id: p.id, views: s[0], visitors: Math.round(s[0] * 0.8), long_views: s[1], fav: s[2], cmp: Math.round(s[2] * 0.6), ask: s[3], book: s[4], d7: s[5], w0: s[6], w1: s[7], langs: s[8] }; });
  }
  // CRM for agencies in the demo: one new request for you (timer), one waiting at a colleague, one in the common pool, one dispute.
  const DEMO_RT = { route: { on: true, sla: 15, pool: 30, rules: [{ name: 'Руски и украински', when: 'lang', langs: ['RU', 'UA'], to: [UID, 'demo-ag-1'] }, { name: 'Наеми', when: 'rent', langs: [], to: ['demo-ag-2'] }] }, hold_days: 60, shift: { [UID]: true, 'demo-ag-1': true, 'demo-ag-2': false } };
  let DEMO_SPLIT = null, DEMO_TEL = null;
  function crmSeed() {
    DEMO_SPLIT = { deal: 50, list: 10, lead: 10, agents: { 'demo-ag-1': 55 } };
    { const S = (id, sp, po) => { const d = DB.deals.find(x => x.id === id); if (d) { d.split = sp; d.payouts = po || {}; } };
      S('d1', [{ uid: UID, role: 'deal', pct: 50 }, { uid: UID, role: 'list', pct: 10 }]);
      S('d2', [{ uid: UID, role: 'deal', pct: 50 }, { uid: 'demo-ag-2', role: 'lead', pct: 10 }], { [UID]: day(-1) });
    }
    { const m0 = new Date(); m0.setDate(1); const M = m0.getFullYear() + '-' + String(m0.getMonth() + 1).padStart(2, '0') + '-01', dn = new Date().getDate(), md = k => { const x = new Date(m0); x.setDate(Math.max(1, Math.min(dn, k))); x.setHours(11); return x.toISOString(); };
      DB.agency_plans = [{ id: 'pl0', agency_id: 'ag-demo', user_id: null, month: M, com_eur: 30000, deals: 6, shows: 50, excl: 6, calls: 200 },
        { id: 'pl1', agency_id: 'ag-demo', user_id: UID, month: M, com_eur: 12000, deals: 2, shows: 20, excl: 3, calls: 80 },
        { id: 'pl2', agency_id: 'ag-demo', user_id: 'demo-ag-1', month: M, com_eur: 10000, deals: 2, shows: 16, excl: 2, calls: 70 },
        { id: 'pl3', agency_id: 'ag-demo', user_id: 'demo-ag-2', month: M, com_eur: 8000, deals: 2, shows: 14, excl: 1, calls: 50 }];
      DB.deals.push({ id: 'd4', owner_id: 'demo-ag-1', client_id: null, property_id: null, stage: 'Комисиона получена', price: 128000, com_buyer_pct: 3, com_seller_pct: 2, split: [{ uid: 'demo-ag-1', role: 'deal', pct: 55 }, { uid: UID, role: 'list', pct: 10 }], payouts: {}, inv_at: md(dn - 3).slice(0, 10), deposit_at: md(3).slice(0, 10), paid_at: md(dn - 2).slice(0, 10), kyc_at: md(3), created_at: md(2), updated_at: md(dn - 2) });
      DB.deals.push({ id: 'd5', owner_id: 'demo-ag-1', client_id: null, property_id: null, stage: 'Предварителен договор', price: 89000, com_buyer_pct: 3, com_seller_pct: 2, split: [{ uid: 'demo-ag-1', role: 'deal', pct: 55 }], payouts: {}, deposit_at: md(dn - 4).slice(0, 10), created_at: md(dn - 5), updated_at: md(dn - 1) });
      const pd = DB.deals.find(d => d.id === 'd2'); if (pd) { pd.paid_at = md(dn - 1).slice(0, 10); }
      for (let i = 0; i < 11; i++) DB.showings.push({ id: 'sx' + i, owner_id: i < 8 ? 'demo-ag-1' : 'demo-ag-2', client_id: 'c7', property_id: 'p1', starts_at: md(1 + i * 2), duration_min: 45, status: 'done', place: 'Варна', created_at: md(1) });
      for (let i = 0; i < 9; i++) DB.showings.push({ id: 'sy' + i, owner_id: UID, client_id: 'c6', property_id: 'p2', starts_at: md(2 + i * 2), duration_min: 45, status: 'done', place: 'Варна', created_at: md(1) });
      for (let i = 0; i < 46; i++) DB.client_events.push({ id: 'ec' + i, owner_id: i < 20 ? UID : i < 38 ? 'demo-ag-1' : 'demo-ag-2', client_id: 'cx', kind: 'call', dir: 'out', dur_min: 3, body: '', meta: {}, created_at: md(1 + (i % dn)) });
    }

    // 101: заявки по имейл
    const elB = 'Имате ново запитване по обявата Ви VAR-10457 (2-стаен, к.к. Бриз, 138 000 €).\n\nИме: Елена Смирнова\nТелефон: +7 916 555 48 21\nEmail: elena.smirnova@mail.ru\nСъобщение: Здравствуйте! Можно посмотреть квартиру в субботу? Мы будем в Варне 20–23 декабря.\n\nОбява: VAR-10457\nimot.bg — Вашият имот е тук';
    DB.clients.push(cl({ id: 'c12', owner_id: UID, name: 'Елена Смирнова', stage: 'Нов', lang: 'RU', source: 'Имейл · imot.bg', email: 'elena.smirnova@mail.ru', phone: '+7 916 555 48 21', interest: '2-стаен в к.к. Бриз, оглед в събота · №10457', note: 'Можно посмотреть квартиру в субботу? Мы будем в Варне 20–23 декабря.', want_deal: 'Продажба', lead_state: 'new', lead_first_at: ago(0.003), lead_at: ago(0.003), lead_route: true, lead_tried: [UID], created_at: ago(0.003), updated_at: ago(0.003) }));
    DB.clients.push(cl({ id: 'c11', owner_id: UID, name: 'Thomas Berg', stage: 'Нов', lang: 'EN', source: 'Имейл', email: 'thomas.berg@web.de', phone: '+49 171 555 0192', interest: 'Къща край морето до 250 000 €', budget: 'до 250 000 €', want_deal: 'Продажба', lead_state: 'new', lead_first_at: ago(0.0068), lead_at: ago(0.0068), lead_route: true, lead_tried: [UID], created_at: ago(0.0068), updated_at: ago(0.0068) }));
    DB.mail_msgs = [
      { id: 'ml1', box: 'imoti-varna', owner_id: UID, client_id: 'c12', dir: 'in', kind: 'lead', from_addr: 'noreply@imot.bg', from_name: 'imot.bg', subject: 'Ново запитване за обява VAR-10457 · 2-стаен, к.к. Бриз', body: elB, created_at: ago(0.003),
        parsed: { kind: 'portal', src: 'imot.bg', name: 'Елена Смирнова', phone: '+7 916 555 48 21', email: 'elena.smirnova@mail.ru', lang: 'RU', deal: 'Продажба', budget: '', ref: 'VAR-10457', want: '2-стаен в к.к. Бриз, оглед в събота', message: 'Здравствуйте! Можно посмотреть квартиру в субботу? Мы будем в Варне 20–23 декабря.', confidence: 'high', marks: ['Елена Смирнова', '+7 916 555 48 21', 'elena.smirnova@mail.ru', 'Можно посмотреть квартиру в субботу?', 'VAR-10457'] } },
      { id: 'ml2', box: 'imoti-varna', owner_id: UID, client_id: 'c12', dir: 'out', kind: 'auto', from_name: 'Имоти Варна', to_addr: 'elena.smirnova@mail.ru', subject: 'Re: Ново запитване за обява VAR-10457', body: 'Здравствуйте, Елена!\n\nСпасибо за запрос по объявлению №10457. Брокер агентства «Имоти Варна» свяжется с вами в ближайшее время.\n\nМожно ответить прямо на это письмо.', created_at: ago(0.0029), parsed: {} },
      { id: 'ml3', box: 'imoti-varna', owner_id: UID, client_id: 'c11', dir: 'in', kind: 'lead', from_addr: 'thomas.berg@web.de', from_name: 'Thomas Berg', subject: 'House by the sea', body: 'Hello,\n\nwe are looking for a house near the sea around Varna, budget up to 250 000 €. We plan to come in January.\n\nBest regards,\nThomas Berg\n+49 171 555 0192', created_at: ago(0.0068),
        parsed: { kind: 'client', src: '', name: 'Thomas Berg', phone: '+49 171 555 0192', email: 'thomas.berg@web.de', lang: 'EN', deal: 'Продажба', budget: 'до 250 000 €', ref: '', want: 'Къща край морето до 250 000 €', message: 'we are looking for a house near the sea around Varna, budget up to 250 000 €.', confidence: 'high', marks: ['Thomas Berg', '+49 171 555 0192', 'we are looking for a house near the sea around Varna, budget up to 250 000 €'] } },
      { id: 'ml4', box: 'imoti-varna', agency_id: 'ag-demo', dir: 'in', kind: 'other', from_addr: 'news@alo.bg', from_name: 'alo.bg', subject: 'Седмичен бюлетин: нови функции за агенции', body: '', created_at: ago(0.2), parsed: { kind: 'other' } },
      { id: 'ml5', box: 'imoti-varna', agency_id: 'ag-demo', dir: 'in', kind: 'other', from_addr: 'invoices@vivacom.bg', from_name: 'Vivacom', subject: 'Вашата фактура за декември', body: '', created_at: ago(0.6), parsed: { kind: 'other' } },
      { id: 'ml6', box: 'imoti-varna', agency_id: 'ag-demo', dir: 'in', kind: 'other', from_addr: 'notification@facebookmail.com', from_name: 'Facebook', subject: 'Имате 3 нови известия', body: '', created_at: ago(1.1), parsed: { kind: 'other' } }];
    DB.client_events.push({ id: 'em1', owner_id: UID, client_id: 'c12', kind: 'mail', body: 'Здравствуйте! Можно посмотреть квартиру в субботу? Мы будем в Варне 20–23 декабря.', meta: { dir: 'in', subj: 'Ново запитване за обява VAR-10457', from: 'noreply@imot.bg', src: 'imot.bg', mail: 'ml1', lead: true }, created_at: ago(0.003) });
    DB.client_events.push({ id: 'em2', owner_id: UID, client_id: 'c12', kind: 'mail', body: 'Здравствуйте, Елена!\n\nСпасибо за запрос по объявлению №10457. Брокер агентства «Имоти Варна» свяжется с вами в ближайшее время.', meta: { dir: 'out', auto: true, mail: 'ml2', subj: 'Re: Ново запитване за обява VAR-10457' }, created_at: ago(0.0029) });
    DB.client_events.push({ id: 'em3', owner_id: UID, client_id: 'c11', kind: 'mail', body: 'we are looking for a house near the sea around Varna, budget up to 250 000 €. We plan to come in January.', meta: { dir: 'in', subj: 'House by the sea', from: 'thomas.berg@web.de', mail: 'ml3', lead: true }, created_at: ago(0.0068) });
    const c3 = DB.clients.find(c => c.id === 'c3'); if (c3) Object.assign(c3, { lead_state: 'new', lead_first_at: ago(0.004), lead_at: ago(0.004), lead_route: true, lead_tried: [UID] });
    DB.clients.filter(c => !c.lead_state).forEach((c, i) => Object.assign(c, { lead_state: 'taken', lead_first_at: ago(3 + i), lead_at: ago(3 + i), taken_at: new Date(Date.now() - (3 + i) * 864e5 + (4 + i * 3) * 6e4).toISOString(), hold_until: new Date(Date.now() + (c.id === 'c2' ? 5 : 40 + i) * 864e5).toISOString() }));
    DB.clients.push(cl({ id: 'c7', owner_id: 'demo-ag-1', name: 'Dmitry Volkov', stage: 'Нов', lang: 'RU', source: 'Страница на агенцията', interest: 'Студио в Св. Константин', budget: 'до 70 000 €', phone: '+359 89 777 1100', lead_state: 'new', lead_first_at: ago(0.006), lead_at: ago(0.006), lead_tried: [UID, 'demo-ag-1'], created_at: ago(0.006), updated_at: ago(0.006) }));
    DB.clients.push(cl({ id: 'c8', owner_id: 'demo-ag-2', name: 'Петър Ангелов', stage: 'Квалифициран', source: 'imot.bg', interest: 'Тристаен, Левски', budget: '140 000 €', phone: '+359 88 444 5566', lead_state: 'pool', lead_at: ago(0.5), created_at: ago(70), updated_at: ago(61) }));
    DB.clients.push(cl({ id: 'c9', owner_id: 'demo-ag-2', name: 'Мария И.', stage: 'Нов', phone: '0871112233', source: 'Обаждане', interest: 'Двустаен', lead_state: 'taken', taken_at: ago(1), lead_first_at: ago(1), lead_at: ago(1), created_at: ago(1), updated_at: ago(1) }));
    DB.client_events.push({ id: 'e9', owner_id: 'demo-ag-1', client_id: 'c9', kind: 'claim', body: 'Водя я от миналия месец, показвах ѝ Чайка.', meta: { mine: null }, created_at: ago(0.2) });
    DB.client_events.push({ id: 'e8', owner_id: UID, client_id: 'c7', kind: 'lead', meta: { act: 'pass', from: UID, to: 'demo-ag-1', reason: 'sla' }, created_at: ago(0.003) });
    // Телефония (101): разговор през АТС със запис и резюме, и пропуснато обаждане от нов номер във „Входящи“
    DB.client_events.push({ id: 'et1', owner_id: UID, client_id: 'c1', kind: 'call', dir: 'in', dur_min: 7, body: '', meta: { tel: 'tc1', ext: '100', phone: '+359871112233', sec: 372, rec: 'c1/tc1.mp3', ai: true, summary: L0 === 'ru' ? 'Понравилась двушка в Чайке, смущает 5-й этаж без лифта. Готова смотреть похожие с лифтом до €135k, второй показ с мужем в субботу.' : L0 === 'en' ? 'She liked the 2-bed in Chayka but the 5th floor has no lift. Ready to see similar ones with a lift up to €135k; second viewing with her husband on Saturday.' : 'Хареса двустайния в Чайка, но 5-и етаж без асансьор я притеснява. Готова е да види подобни с асансьор до €135k, втори оглед със съпруга в събота.', next: L0 === 'ru' ? 'Подобрать 3 варианта с лифтом' : L0 === 'en' ? 'Pick 3 options with a lift' : 'Подбери 3 варианта с асансьор' }, created_at: ago(0.02) });
    DB.clients.push(cl({ id: 'c10', owner_id: UID, name: '+359888123417', stage: 'Нов', phone: '+359888123417', source: 'Телефон', note: 'Пропуснато обаждане на +35952900000', lead_state: 'new', lead_first_at: ago(0.002), lead_at: ago(0.002), lead_route: true, lead_tried: [UID], created_at: ago(0.002), updated_at: ago(0.002) }));
    DB.client_events.push({ id: 'et2', owner_id: UID, client_id: 'c10', kind: 'call', dir: 'in', dur_min: 0, body: '', meta: { tel: 'tc2', ext: '100', phone: '+359888123417', missed: true, sec: 0 }, created_at: ago(0.002) });
  }
  const L0 = (localStorage.getItem('ogledko-lang') || 'bg');
  const crmNorm = p => String(p || '').replace(/\D/g, '').slice(-9);
  let helperN = 0, DEMO_AG = null, DEMO_SG = [{ id: 'sg-1', network: 'tg', name: 'Наеми Варна — чат', url: 't.me/varna_naem_chat', city: 'Варна', area: 'Варна и областта', status: 'approved', at: '2026-12-10T10:00:00Z' }];
  async function api(url, init) {
    const u = new URL(url), m = (init.method || 'GET').toUpperCase(), H = new Headers(init.headers || {});
    const acc = H.get('accept') || '', prefer = H.get('prefer') || '';
    const body = init.body ? (() => { try { return JSON.parse(init.body); } catch (_) { return {}; } })() : {};
    const p = u.pathname;
    if (p.startsWith('/auth/v1/')) { if (p.endsWith('/user')) return J({ id: UID, email: 'demo@veksa.app', aud: 'authenticated', role: 'authenticated' }); return J({}, 204); }
    if (p.startsWith('/storage/v1/object/public/') && m === 'GET') return realFetch(url, init);
    if (p.startsWith('/storage/v1/')) return J({ Key: 'demo', path: 'demo' });
    if (p.startsWith('/functions/v1/')) return u.searchParams.has('portal') ? J(demoPortal()) : fn(body);
    if (p.startsWith('/rest/v1/rpc/')) {
      const r = p.split('/').pop();
      if (r === 'portal_mine') return J(demoPortalMine());
      if (r === 'pro_voice_list') return J(demoVoice());
      if (r === 'pro_voice_save') { const p = body.p || {}; if (String(p.body || '').trim().length < 20) return E('Напишете поне едно-две изречения (от 20 знака)'); if (p.status === 'sent' && !p.mine) return E('Отбележете „Това са моите думи и моят опит“'); const a = DEMO_V.open.find(x => x.id === p.article_id); let v = p.id && DEMO_V.mine.find(x => x.id === p.id); if (!v) { v = { id: uid(), article_id: p.article_id, title: a ? a.title : '', url: a && a.url, stage: a && a.stage, section: p.section || '' }; DEMO_V.mine.unshift(v); if (a) a.mine_n++; } Object.assign(v, { body: p.body, kind: p.kind, checked: !!p.checked, status: p.status, at: new Date().toISOString() }); return J(v); }
      if (r === 'pro_voice_delete') { const i = DEMO_V.mine.findIndex(x => x.id === body.p_id); if (i >= 0) { const a = DEMO_V.open.find(x => x.id === DEMO_V.mine[i].article_id); if (a) a.mine_n--; DEMO_V.mine.splice(i, 1); } return J({ ok: true }); }
      if (r === 'my_invites') return J([]);
      if (r === 'video_quota') return J({ limit: 30, used: DEMO_VID.size, again: DEMO_VID.has(body.p_id) });
      if (r === 'video_take') { DEMO_VID.add(body.p_id); return J({ limit: 30, used: DEMO_VID.size, again: true, ok: true }); }
      if (r === 'handle_free') return J(true);
      if (r === 'find_brokers') return J([]);
      if (r === 'page_stats') return J({ b: { views: 46, leads: 3, reviews: 0 } });
      if (r === 'create_agency') { DEMO_AG = { st: { id: 'ag-demo', name: body.p_name, role: 'owner', invite_code: 'demo42', perms: ['clients','deals','props','invite','page'], members: [{ user_id: UID, name: 'Иван Петров', email: 'demo@veksa.app', role: 'owner', perms: [] }, { user_id: 'demo-ag-1', name: 'Мария Колева', email: 'maria@demo.bg', role: 'agent', perms: ['clients'] }, { user_id: 'demo-ag-2', name: 'Георги Димитров', email: 'georgi@demo.bg', role: 'agent', perms: [] }], invited: [] }, page: { id: 'ag-demo', name: body.p_name, slug: null, services: ['sale', 'foreign', 'docs', 'credit', 'manage', 'novo'], langs: ['BG'], lead_mode: 'lead', published: false, show_sold: true, show_reviews: true, indexable: true } }; if (!DB.clients.some(c => c.id === 'c7')) crmSeed(); return J(DEMO_AG.st); }
      if (r === 'agency_state') { if (!DEMO_AG && /[?&]ag=1\b/.test(location.search)) { await api(SB + '/rest/v1/rpc/create_agency', { method: 'POST', body: JSON.stringify({ p_name: 'Имоти Варна' }) }); } return J(DEMO_AG ? DEMO_AG.st : null); }
      if (r === 'crm_split_get') return J(DEMO_AG ? DEMO_SPLIT : null);
      if (r === 'crm_split_save') { DEMO_SPLIT = body.p; return J(DEMO_SPLIT); }
      if (r === 'crm_plan_save') { const L = (DB.agency_plans || []).filter(x => x.month !== body.p_month); (body.p_rows || []).forEach((x, i) => { if (['com_eur', 'deals', 'shows', 'excl', 'calls'].some(k => x[k])) L.push({ id: 'pl' + Date.now() + i, agency_id: 'ag-demo', month: body.p_month, ...x }); }); DB.agency_plans = L; return J(L.length); }
      if (r === 'mail_box_get') { const B = [{ slug: 'ivan-petrov', kind: 'me', edit: true, opts: {}, last_at: null, n7: 0, leads7: 0, other: 0 }]; if (DEMO_AG) B.unshift(Object.assign({ slug: 'imoti-varna', kind: 'agency', edit: true, opts: {}, last_at: ago(0.003), last_src: 'imot.bg', n7: 23, leads7: 14, other: 3 }, DEMO_MB)); return J(B); }
      if (r === 'mail_box_save') { DEMO_MB.opts = Object.assign({}, DEMO_MB.opts, body.p_opts); return J(true); }
      if (r === 'crm_route_get') return J(DEMO_AG ? DEMO_RT : null);
      if (r === 'crm_route_save') { DEMO_RT.route = Object.assign({}, body.p_route); return J(DEMO_RT.route); }
      if (r === 'crm_hold_save') { DEMO_RT.hold_days = +body.p_days; return J(DEMO_RT.hold_days); }
      if (r === 'crm_shift') { DEMO_RT.shift[body.p_user] = !!body.p_on; return J(null); }
      if (r === 'crm_take') { const c = DB.clients.find(x => x.id === body.p_client); if (!c) return J({ message: 'not found' }, 400); Object.assign(c, { owner_id: UID, lead_state: 'taken', taken_at: new Date().toISOString(), hold_until: new Date(Date.now() + DEMO_RT.hold_days * 864e5).toISOString() }); return J(c); }
      if (r === 'crm_pass') { const c = DB.clients.find(x => x.id === body.p_client); if (c) Object.assign(c, { owner_id: 'demo-ag-1', lead_at: new Date().toISOString() }); DB.client_events.push({ id: uid(), owner_id: UID, client_id: body.p_client, kind: 'lead', meta: { act: 'pass', from: UID, to: 'demo-ag-1', reason: 'pass' }, created_at: new Date().toISOString() }); return J({ kind: 'pass', to: 'demo-ag-1' }); }
      if (r === 'crm_dups') { const n = crmNorm(body.p_phone), em = String(body.p_email || '').trim().toLowerCase(); const nm = m => (DEMO_AG && DEMO_AG.st.members.find(x => x.user_id === m) || {}).name || 'Иван Петров';
        return J(DB.clients.filter(c => c.id !== body.p_exclude && ((n.length >= 7 && crmNorm(c.phone) === n) || (em && String(c.email || '').toLowerCase() === em))).map(c => { const vis = c.owner_id === UID || c.owner_id === 'demo-ag-1' || c.lead_state === 'pool'; return { id: c.id, name: vis ? c.name : c.name[0] + '…', stage: c.stage, owner_id: c.owner_id, owner_name: nm(c.owner_id), created_at: c.created_at, visible: vis, mine: c.owner_id === UID }; })); }
      if (r === 'crm_transfer') { let n = 0; DB.clients.filter(c => (body.p_ids || []).includes(c.id)).forEach(c => { if (c.owner_id !== body.p_to) { c.owner_id = body.p_to; c.lead_state = 'taken'; n++; DB.client_events.push({ id: uid(), owner_id: UID, client_id: c.id, kind: 'owner', meta: { from: UID, to: body.p_to, reason: body.p_reason || 'manual' }, created_at: new Date().toISOString() }); } }); return J(n); }
      if (r === 'crm_handover') { let nc = 0; DB.clients.forEach(c => { if (c.owner_id === body.p_from && c.lead_state !== 'pool') { c.owner_id = body.p_to; nc++; } }); return J({ clients: nc, deals: 0, props: 0 }); }
      if (r === 'crm_merge') { const k = DB.clients.find(c => c.id === body.p_keep), d = DB.clients.find(c => c.id === body.p_drop); if (!k || !d) return J({ message: 'forbidden' }, 400);
        ['client_tasks', 'showings', 'deals', 'conversations', 'client_events'].forEach(t => (DB[t] || []).forEach(x => { if (x.client_id === d.id) x.client_id = k.id; })); k.email = k.email || d.email; k.phone = k.phone || d.phone; DB.clients = DB.clients.filter(c => c.id !== d.id);
        DB.client_events.push({ id: uid(), owner_id: UID, client_id: k.id, kind: 'merge', meta: { name: d.name, phone: d.phone }, created_at: new Date().toISOString() }); return J(k); }
      if (r === 'crm_claim') { DB.client_events.push({ id: uid(), owner_id: UID, client_id: body.p_other, kind: 'claim', body: body.p_note, meta: { mine: body.p_mine }, created_at: new Date().toISOString() }); return J(null); }
      if (r === 'crm_claim_close') { const e = DB.client_events.find(x => x.id === body.p_event); if (e) { e.meta = Object.assign({}, e.meta, { done: body.p_give ? 'given' : 'kept' }); if (body.p_give) { const c = DB.clients.find(x => x.id === e.client_id); if (c) c.owner_id = e.owner_id; } } return J(null); }
      if (r === 'set_member_perms' && DEMO_AG) { const x = DEMO_AG.st.members.find(m => m.user_id === body.p_user); if (x) x.perms = (body.p_perms || []).slice().sort(); return J(DEMO_AG.st); }
      if (r === 'set_member_role' && DEMO_AG) { const x = DEMO_AG.st.members.find(m => m.user_id === body.p_user); if (x && x.role !== body.p_role) { x.role = body.p_role; x.perms = []; } return J(DEMO_AG.st); }
      if (r === 'remove_member' && DEMO_AG) { DEMO_AG.st.members = DEMO_AG.st.members.filter(m => m.user_id !== body.p_user); return J(DEMO_AG.st); }
      if (r === 'agency_update' && DEMO_AG) { if (body.p_name) { DEMO_AG.st.name = body.p_name; DEMO_AG.page.name = body.p_name; } return J(DEMO_AG.st); }
      if (r === 'agency_page_save' && DEMO_AG) { const p2 = Object.assign({}, body.p); if (p2.since_year) p2.since_year = +p2.since_year; Object.assign(DEMO_AG.page, p2); return J(DEMO_AG.page); }
      if (r === 'agency_page_get') return J(DEMO_AG ? DEMO_AG.page : null);
      if (r === 'agency_slug_free') return J(true);
      if (r === 'my_group_suggestions') return J(DEMO_SG);
      if (r === 'group_today') return J([{ group_id: 'g8', n: 5, team: false }, { group_id: 'g15', n: 3, team: false }, { group_id: 'g3', n: 1, team: false }]);
      if (r === 'group_results') return J([['g1', 6, 58, 1], ['g2', 21, 310, 4, { p1: { v: 14, l: 1 } }], ['g3', 9, 40, 0], ['g4', 14, 120, 2], ['g6', 7, 35, 0], ['g8', 18, 260, 3], ['g10', 8, 12, 0, { p1: { v: 1, l: 0 } }], ['g12', 5, 9, 0], ['g15', 11, 190, 2]]
        .map(([group_id, posts, views, leads, mine]) => ({ group_id, posts, views, leads, mine: mine || {} })));
      if (r === 'group_rejects') return J([{ group_id: 'g6', n: 2 }]);
      if (r === 'suggest_group') { const k = String(body.p_url || '').toLowerCase(); if ((DB.social_groups || []).some(g => String(g.url).toLowerCase() === k)) return J({ st: 'exists' }); if (DEMO_SG.some(g => g.url.toLowerCase() === k)) return J({ st: 'voted' });
        const d = window.OGG && OGG.detect(body.p_url); DEMO_SG.unshift({ id: uid(), network: d ? d.network : 'fb', name: body.p_name, url: body.p_url, city: body.p_city, area: body.p_area, status: 'new', at: new Date().toISOString() }); return J({ st: 'sent' }); }
      if (r === 'owner_feed') return J(OWNF);
      if (r === 'broker_offer') { const x = OWNF.find(o => o.id === body.pid); if (x) { x.my_offers = x.my_offers.filter(o => o.kind !== body.k).concat([{ kind: body.k, status: 'new' }]); x.offers_n++; } return J(uid()); }
      return J(null);
    }
    const t = p.split('/').pop(); if (!DB[t]) DB[t] = [];
    const rows = DB[t], sp = u.searchParams, single = acc.includes('vnd.pgrst.object');
    const count = prefer.includes('count=exact') ? { 'content-range': '0-0/' + pick(rows, sp).length } : {};
    if (m === 'GET' || m === 'HEAD') { const r = pick(rows, sp); if (m === 'HEAD') return new Response(null, { status: 200, headers: count }); return single ? (r[0] ? J(r[0]) : J({ message: 'none' }, 406)) : J(r, 200, count); }
    if (m === 'POST') {
      const list = (Array.isArray(body) ? body : [body]).map(o => {
        const key = o.id ? 'id' : (t === 'profiles' || t === 'secretary_settings') ? (t === 'profiles' ? 'id' : 'owner_id') : null;
        const ex = key && rows.find(r => r[key] === o[key] || (t === 'secretary_settings' && r.owner_id === UID));
        if (ex && (prefer.includes('merge-duplicates') || t === 'profiles' || t === 'secretary_settings')) return Object.assign(ex, o, { updated_at: new Date().toISOString() });
        const n = Object.assign({ id: uid(), owner_id: UID, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, o);
        if (t === 'showings') n.status = n.status || 'planned';
        if (t === 'properties') { n.listing_no = 10141 + rows.length; n.code = ((window.OGNO && OGNO.cityCode(n.city)) || 'VAR') + '-' + n.listing_no; n.photos = n.photos || []; n.features = n.features || []; if (n.on_portal === undefined) { n.on_portal = true; n.portal_at = new Date().toISOString(); } }
        if (t === 'clients') ['want_types', 'want_districts', 'want_constr', 'must'].forEach(k => n[k] = n[k] || []);
        rows.push(n); return n;
      });
      return single ? J(list[0], 201) : J(list, 201);
    }
    if (m === 'PATCH') { const r = pick(rows, sp); r.forEach(x => Object.assign(x, body, { updated_at: new Date().toISOString() })); return single ? J(r[0] || null) : J(r); }
    if (m === 'DELETE') { const r = pick(rows, sp); DB[t] = rows.filter(x => !r.includes(x)); return single ? J(r[0] || null) : J(r); }
    return J([]);
  }
  // «Глас» в Pro (assets/og-voice.js): статии от „Въпроси“, които чакат глас
  let DEMO_V = null;
  function demoVoice() {
    if (!DEMO_V) {
      const md1 = '---\nshort: Да. Граждани на ЕС купуват апартаменти и земя, останалите — апартаменти свободно, земя чрез фирма.\n---\n\nДа, чужденец може да купи апартамент в България.\n\n> [!GOLOS] Какво най-често забавя вашите купувачи от чужбина?\n\n## Кой какво може да купи\n\nГраждани на ЕС — апартаменти и земя. Граждани извън ЕС — апартаменти свободно, земя само чрез българска фирма.\n\n> [!GOLOS] Има ли купувачи, които са избрали фирма заради двор?\n\n## Какви документи трябват\n\nПаспорт, ЛНЧ при нужда, банкова сметка в България, превод на документите.\n\n> [!GOLOS] На кое спъват клиентите ви най-често?\n\n## Покупка от разстояние\n\nПълномощно пред консул, видео оглед, нотариус в България.\n\n> [!GOLOS] Случай от практиката: клиент, който купи, без да идва. Без имена.';
      const md2 = '## Колко струва поддръжката на година\n\nТакса за поддръжка в комплекс: обикновено €8–15 на м² на година. Данък сгради и такса смет: около 0,1–0,3% от данъчната оценка.\n\n> [!GOLOS] Каква е реалната такса в комплексите, с които работите?\n\n## Какво още да се предвиди\n\nТок и вода през зимата, застраховка, ремонт след сезона.';
      DEMO_V = {
        handle: 'ivan', stats: { ok: 2, wait: 1, leads: 3, leads30: 2 },
        open: [
          { id: 'va1', title: 'Може ли чужденец да купи апартамент в България?', lang: 'bg', audience: 'abroad', category: 'chuzhdenci', stage: 'wait', url: null, md: md1, v_ok: 1, mine_n: 0, others: [{ section: 'Кой какво може да купи', kind: 'voice', body: 'Половината ми купувачи са от Германия и Украйна. Най-дълго им отнема не самата покупка, а сметката в българска банка.', name: 'Мария Георгиева' }] },
          { id: 'va2', title: 'Колко струва поддръжката на апартамент на морето?', lang: 'bg', audience: 'both', category: 'pokupka', stage: 'wait', url: null, md: md2, v_ok: 0, mine_n: 0, others: [] },
          { id: 'va3', title: 'Как да проверя дали имотът няма тежести?', lang: 'bg', audience: 'in', category: 'dokumenti', stage: 'published', url: 'https://ogledko.app/voprosy/kak-da-proverya-tezhesti/', md: '## Справка в Имотния регистър\n\nСправка по партида на собственика.', v_ok: 2, mine_n: 1, others: [] },
        ],
        mine: [{ id: 'vm1', article_id: 'va3', title: 'Как да проверя дали имотът няма тежести?', url: 'https://ogledko.app/voprosy/kak-da-proverya-tezhesti/', stage: 'published', section: 'Справка в Имотния регистър', kind: 'voice', body: 'Винаги вадя справка в деня на предварителния договор и още веднъж преди нотариуса. Веднъж между двете се появи възбрана.', status: 'ok', checked: true, at: new Date().toISOString() }],
      };
    }
    return DEMO_V;
  }
  async function fn(b) {
    const L = (localStorage.getItem('ogledko-lang') || 'bg');
    if (b.action === 'helper') {
      try {
        const r = await realFetch(SB + '/functions/v1/telegram?pub=1', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(Object.assign({}, b, { act: 'demo_helper', v: visitor() })) });
        const j = await r.json();
        if (j && j.reply && !j.error) { helperN++; if (helperN % 2 === 0 || /7\s*(дн|дни|days)|бесплат|безплат|free/i.test(j.reply)) j.cta = 'signup'; }
        return J(j);
      } catch (e) { return J({ error: 'offline' }); }
    }
    if (b.action === 'price_comps') {
      const D = ['Чайка', 'Бриз', 'Левски', 'Чайка', 'Цветен квартал', 'Бриз', 'Гръцка махала'], P = [1780, 1850, 1690, 1920, 1720, 1810, 1990], A = [61, 66, 58, 70, 63, 60, 67];
      return J({ items: P.map((v, i) => ({ id: 'og:demo' + i, src: 'ogledko', code: i < 2 ? 'VAR-100' + (60 + i) : null, price: Math.round(v * A[i] / 500) * 500, area: A[i], floor: (i % 5 + 1) + '/6', rooms: 2, district: D[i], constr: i === 2 ? 'Панел' : 'Тухла', status: i === 4 ? 'Продаден' : 'Активен', sold: i === 4 ? Math.round(v * A[i] * 0.95 / 500) * 500 : null, days: i === 4 ? 41 : null, mine: i < 2 })) });
    }
    if (b.action === 'price_link') {
      let h = 'imot.bg'; try { h = new URL(b.url).hostname.replace(/^www\./, ''); } catch (_) { return J({ error: 'url' }); }
      return J({ item: { id: 'u:' + Date.now().toString(36), src: h, url: b.url, price: 121000, area: 65, floor: '4/7', rooms: 2, type: 'Двустаен', city: 'Варна', district: 'Чайка', constr: 'Тухла', year: 2012, newb: false, sea: null, deal: 'Продажба' } });
    }
    if (b.action === 'describe') return J({ bg: 'Светъл апартамент в търсен квартал, близо до морето и градския транспорт. Разпределението е удобно, а терасата гледа на юг.', ru: 'Светлая квартира в востребованном районе, рядом с морем и транспортом. Удобная планировка, терраса на юг.', en: 'A bright apartment in a sought-after area, close to the sea and public transport. Practical layout and a south-facing terrace.' });
    if (b.action === 'translate_about') return J({ src: L, bg: b.text, ru: b.text, en: b.text });
    if (b.action === 'voice_tidy') return J({ text: String(b.text || '').replace(/(^|\s)(ъъъ|эээ|ммм|ну|значи)(?=[\s,.]|$)/gi, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s,.]+/, '').trim(), removed: [] });
    if (b.action === 'test_secretary') return J({ reply: L === 'ru' ? 'В демо секретарь не подключён. Зарегистрируйтесь: 7 дней бесплатно, и проверьте его на своих объектах.' : L === 'en' ? 'The secretary is not connected in the demo. Start your 7 free days to test it on your own listings.' : 'В демото секретарят не е свързан. Започнете 7 безплатни дни и го пробвайте с вашите имоти.' });
    if (b.action === 'gplace_find') { await new Promise(r => setTimeout(r, 700)); return J({ place: { id: 'demo-place-0000001', name: (DEMO_AG && DEMO_AG.page.name) || 'Морски дом Имоти', addr: 'бул. Сливница 12, 9000 Варна', rating: 4.8, n: 36 }, others: [], url: 'https://maps.google.com/' }); }
    if (b.action === 'mail_test') { await new Promise(r => setTimeout(r, 700)); const id = uid(); DB.clients.unshift(cl({ id, owner_id: UID, name: 'Елена Смирнова (тест)', stage: 'Нов', lang: 'RU', source: 'Имейл · imot.bg', email: 'test.client@example.com', phone: '+359 88 000 0000', interest: '2-стаен, оглед в събота · №10457', lead_state: 'new', lead_first_at: new Date().toISOString(), lead_at: new Date().toISOString(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() }));
      DB.mail_msgs.push(Object.assign({}, DB.mail_msgs[0], { id: uid(), client_id: id, created_at: new Date().toISOString() })); return J({ ok: true, r: 'lead' }); }
    if (b.action === 'mail_draft') { await new Promise(r => setTimeout(r, 800)); const c = DB.clients.find(x => x.id === b.client_id) || {}; 
      return J({ text: c.lang === 'RU' ? 'Елена, добрый день! Квартиру в Бризе можно посмотреть в субботу, 21.12, в 11:00 или в 15:00. Какое время вам удобнее? Ссылка с фото и картой: ogledko.app/imot/varna/dvustaen-briz-…' : c.lang === 'EN' ? 'Hello Thomas, thank you for your email. I have three houses near the sea within your budget and will send you a selection today. When in January are you coming to Varna?' : 'Здравейте! Благодаря за запитването. Може да огледате имота в събота в 11:00 или 15:00. Кой час е удобен?' }); }
    if (b.action === 'mail_send') { const c = DB.clients.find(x => x.id === b.client_id); if (!c) return J({ error: 'not_found' }, 404); const id = uid(), at = new Date().toISOString();
      DB.mail_msgs.unshift({ id, box: 'imoti-varna', owner_id: UID, client_id: c.id, dir: 'out', kind: 'out', from_name: 'Иван Петров · Имоти Варна', to_addr: c.email, subject: 'Re: ', body: b.text, created_at: at, parsed: {} });
      DB.client_events.push({ id: uid(), owner_id: UID, client_id: c.id, kind: 'mail', body: b.text, meta: { dir: 'out', mail: id, subj: 'Re: Ново запитване' }, created_at: at });
      if (c.lead_state === 'new') Object.assign(c, { lead_state: 'taken', taken_at: at }); return J({ ok: true, id }); }
    if (b.action === 'mail_not_lead') { DB.clients = DB.clients.filter(x => x.id !== b.client_id); (DB.mail_msgs || []).forEach(m => { if (m.client_id === b.client_id && m.dir === 'in') { m.kind = 'other'; m.client_id = null; } }); return J({ ok: true }); }
    if (b.action === 'mail_lead') { const m = (DB.mail_msgs || []).find(x => x.id === b.id); if (m) { const id = uid(); m.kind = 'lead'; m.client_id = id; DB.clients.unshift(cl({ id, owner_id: UID, name: m.from_name || m.from_addr, stage: 'Нов', source: 'Имейл', email: m.from_addr, lead_state: 'new', lead_first_at: new Date().toISOString(), lead_at: new Date().toISOString(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() })); return J({ ok: true, client_id: id }); } return J({ error: 'not_found' }, 404); }
    if (b.action === 'push_prop') return J({ sent: [] });
    if (b.action === 'crm_transferred') return J({ ok: true });
    if (b.action === 'tel_state') return J({ acc: DEMO_TEL, can: !DEMO_AG || DEMO_AG.st.role !== 'agent', signup: { zadarma: 'https://zadarma.com/bg/', cloudtalk: 'https://www.cloudtalk.io/', ringostat: 'https://ringostat.com/bg/', ringover: 'https://www.ringover.com/' } });
    if (b.action === 'tel_connect') { await new Promise(r => setTimeout(r, 900)); if (String(b.key).length < 6) return J({ error: 'zadarma', message: 'Not authorized' }, 400);
      DEMO_TEL = { provider: 'zadarma', active: true, key: String(b.key).slice(0, 4) + '…' + String(b.key).slice(-3), state: { balance: 14.2, currency: 'USD', numbers: ['+35952900000'], exts: ['100', '101', '102'], hook: 'auto', checked_at: new Date().toISOString() }, settings: { rec: true, phrase: true, ai: true, missed: true, keep: 12 }, ext_map: { 100: UID }, hook: 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?tel=demo', me_ext: '100', can: true }; return J({ acc: DEMO_TEL }); }
    if (b.action === 'tel_check') return J({ acc: DEMO_TEL });
    if (b.action === 'tel_save') { if (DEMO_TEL) { DEMO_TEL.ext_map = b.ext_map || {}; DEMO_TEL.settings = Object.assign({}, b.settings); DEMO_TEL.me_ext = Object.keys(DEMO_TEL.ext_map).find(k => DEMO_TEL.ext_map[k] === UID) || null; } return J({ acc: DEMO_TEL }); }
    if (b.action === 'tel_off') { DEMO_TEL = null; return J({ acc: null }); }
    if (b.action === 'tel_dial') return DEMO_TEL && DEMO_TEL.me_ext ? J({ ok: true, ext: DEMO_TEL.me_ext }) : J({ error: 'no ext' }, 400);
    if (b.action === 'call_summary') { await new Promise(r => setTimeout(r, 900)); const t = String(b.text || '');
      return J(L === 'ru' ? { summary: 'Клиент хочет посмотреть ещё 2 варианта ближе к морю, решение примут в субботу.', next_text: 'Отправить 2 варианта у моря', next_kind: 'send', next_days: 1, next_hour: 11, hot: /срочно|сразу|готов/i.test(t) || true }
        : L === 'en' ? { summary: 'The client wants 2 more options closer to the sea and will decide on Saturday.', next_text: 'Send 2 options near the sea', next_kind: 'send', next_days: 1, next_hour: 11, hot: true }
        : { summary: 'Клиентът иска още 2 варианта по-близо до морето, ще решат в събота.', next_text: 'Изпрати 2 варианта до морето', next_kind: 'send', next_days: 1, next_hour: 11, hot: true }); }
    if (b.action === 'translate_desc') { await new Promise(r => setTimeout(r, 900)); return J({ text: { de: 'Helle Wohnung in einem gefragten Viertel, nahe am Meer und an den öffentlichen Verkehrsmitteln. Großzügiger Grundriss, Terrasse mit Blick auf den Park.', fr: 'Appartement lumineux dans un quartier recherché, près de la mer et des transports en commun. Plan bien pensé, terrasse avec vue sur le parc. Idéal pour vivre toute l’année ou pour louer en saison.', he: 'דירה מוארת בשכונה מבוקשת, קרוב לים ולתחבורה ציבורית. חלוקה נוחה, מרפסת עם נוף לפארק. מתאימה למגורים כל השנה או להשכרה בעונה.' }[b.lang] || '' }); }
    // ИИ-фотограф в демо: снимката не се променя наистина, само се отбелязва като подобрена
    if (b.action === 'photo_quota') return J({ plan: 'trial', per: null, month: 50, open: false, left: 46 });
    if (b.action === 'photo_enhance') { await new Promise(r => setTimeout(r, 2500)); return J({ path: String(b.path).split('?')[0] + '?ai=' + Date.now(), source: b.path, left: null }); }
    if (b.action === 'plan_hints') return J({ open_kitchen: 'yes', living_windows: 2, outdoor: 'terrace', bath_window: 'no', separate_wc: 'no', wardrobe_room: 'unknown', bedrooms_seen: 1 });
    if (b.action === 'plan_read') return J({ is_plan: true, rooms: [{ t: 'livk', name: 'Дневна', area: 28.6 }, { t: 'bed', name: 'Спалня', area: 16.7 }, { t: 'bath', name: 'Баня', area: 4.8 }, { t: 'ward', name: 'Гардероб', area: 2.7 }, { t: 'cor', name: 'Коридор', area: 8.4 }, { t: 'ter', name: 'Тераса', area: 7.1 }], total_area: 78.3, open_kitchen: 'yes', bath_window: 'no' });
    if (b.action === 'photo_check') return J({ score: 82, furnished: 'full', items: [], equipment: [{ k: 'corner_sofa', sure: true }, { k: 'tv', sure: true }, { k: 'ac', sure: true }, { k: 'coffee_table', sure: true }, { k: 'bookcase', sure: true }, { k: 'fridge', sure: true }, { k: 'washer', sure: true }, { k: 'rug', sure: false }, { k: 'dishwasher', sure: false }] });
    return J({ ok: true });
  }
  function visitor() { try { let v = localStorage.getItem('og-hv'); if (!v) { v = Math.random().toString(36).slice(2, 12); localStorage.setItem('og-hv', v); } return v; } catch (_) { return ''; } }
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input.url;
    if (url && url.startsWith(SB) && !/[?&]pub=1/.test(url) && !url.includes('/storage/v1/object/public/')) {
      const i = Object.assign({}, init || {});
      if (typeof input !== 'string' && !init) { i.method = input.method; i.headers = input.headers; }
      return api(url, i);
    }
    return realFetch(input, init);
  };
  // Session for supabase-js, kept in memory only (a real signed-in session in this browser is not touched)
  const sess = { access_token: 'demo', refresh_token: 'demo', token_type: 'bearer', expires_in: 864000, expires_at: Math.floor(Date.now() / 1000) + 864000, user: { id: UID, email: 'demo@veksa.app', aud: 'authenticated', role: 'authenticated' } };
  const mem = {}; mem['sb-grjsklkpunjvkdkelkpl-auth-token'] = JSON.stringify(sess);
  window.OG_DEMO_STORAGE = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
  window.OG_DEMO_RESET = () => { const d = JSON.parse(SEED); Object.keys(DB).forEach(k => delete DB[k]); Object.assign(DB, d); };
  // Fresh demo each visit: Дана greets and offers the tour
  try {
    if (!sessionStorage.getItem('og-demo-greet')) {
      sessionStorage.setItem('og-demo-greet', '1');
      localStorage.removeItem('og-helper-tip-' + UID);
      const L = (localStorage.getItem('ogledko-lang') || (navigator.language || '').slice(0, 2));
      const G = {
        ru: { t: 'Добро пожаловать в демо-кабинет Veksa! Это кабинет брокера Ивана: клиенты, показы и объекты здесь примерные, можно смело нажимать всё.\n\nЗа минуту покажу главное:\n\n- **Секретарь** отвечает клиентам за вас\n- **Клиенты** сами попадают в CRM\n- **Показы** записываются в ваши свободные часы\n\nНажмите «Показать на экране» или спросите меня о чём угодно.', s: ['Здесь переписки секретаря с клиентами. Анна ждёт вашего ответа про ипотеку.', 'Клиенты попадают сюда сами, с бюджетом и тем, что ищут.', 'Показы на сегодня и завтра, без накладок.', 'Объекты: фото, описание от ИИ, PDF и живая ссылка для клиента.'] },
        en: { t: 'Welcome to the Veksa demo cabinet! This is broker Ivan’s cabinet: the clients, viewings and properties are sample data, so feel free to click everything.\n\nIn one minute I’ll show you the essentials:\n\n- **Secretary** answers clients for you\n- **Clients** land in the CRM by themselves\n- **Viewings** are booked in your free hours\n\nTap “Show me on screen” or ask me anything.', s: ['Here are the secretary’s chats with clients. Anna is waiting for your answer about a mortgage.', 'Clients appear here by themselves, with budget and what they look for.', 'Today’s and tomorrow’s viewings, no overlaps.', 'Properties: photos, AI description, PDF and a live link for the client.'] },
        bg: { t: 'Добре дошли в демо кабинета на Veksa! Това е кабинетът на брокера Иван: клиентите, огледите и имотите са примерни, натискайте спокойно.\n\nЗа минута ще ви покажа най-важното:\n\n- **Секретарят** отговаря на клиентите вместо вас\n- **Клиентите** сами влизат в CRM\n- **Огледите** се записват в свободните ви часове\n\nНатиснете „Покажи на екрана“ или ме попитайте каквото искате.', s: ['Тук са разговорите на секретаря с клиенти. Анна чака вашия отговор за ипотеката.', 'Клиентите влизат тук сами, с бюджет и какво търсят.', 'Огледите за днес и утре, без застъпване.', 'Имоти: снимки, описание от ИИ, PDF и жива връзка за клиента.'] },
      }[L] || null;
      const g = G || { t: '', s: [] };
      const tg = ['nav_sec', 'nav_cli', 'nav_cal', 'nav_obj'];
      localStorage.setItem('og-helper-' + UID, JSON.stringify(g.t ? [{ role: 'ai', text: g.t, local: 1, steps: g.s.map((x, i) => ({ target: tg[i], text: x })), cta: 'signup' }] : []));
      window.OG_DEMO_OPEN = true;
    }
  } catch (_) {}
  // Banner on top of the app
  const T = s => (window.OG_T ? OG_T(s) : s);
  addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = '#ogdemo{position:sticky;top:0;z-index:60;display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;padding:8px 14px;background:var(--brand-fill,#1f5bd8);color:var(--on-brand,#fff);font:600 13.5px var(--font-text,system-ui)}#ogdemo a{color:inherit}#ogdemo .go{background:#fff;color:#1747b0;border-radius:999px;padding:6px 14px;text-decoration:none;font-weight:700;white-space:nowrap}#ogdemo .x{opacity:.85;font-weight:500;text-decoration:underline;white-space:nowrap}';
    document.head.appendChild(st);
    const b = document.createElement('div'); b.id = 'ogdemo';
    b.innerHTML = '<span>' + T('Демо: примерни данни, нищо не се запазва.') + '</span><a class="go" href="/login/" data-demo-out>' + T('Вземи ранен достъп') + '</a><a class="x" href="/" data-demo-out>' + T('Към сайта') + '</a>';
    document.body.prepend(b);
    b.addEventListener('click', e => { if (e.target.closest('[data-demo-out]')) { try { sessionStorage.removeItem('og-demo'); sessionStorage.removeItem('og-demo-greet'); } catch (_) {} } });
  });
})();
