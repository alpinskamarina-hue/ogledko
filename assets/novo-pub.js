// Огледко: public pages for new builds (/novo/ catalogue and /novo/<slug>/ project page).
// Data: anon RPCs dev_public_projects / dev_public_project / dev_public_inquiry (042_build_portal.sql).
// ?demo shows sample projects in memory; ?preview=<project id> lets the signed-in developer see an unpublished project.
(function () {
  const Q = new URLSearchParams(location.search);
  const DEMO = Q.has('demo');
  const T = s => (window.OG_T ? OG_T(s) : s);
  const LANG = window.OG_LANG || 'bg';
  const LOC = window.OG_LOC || 'bg-BG';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = n => n == null || n === '' ? '—' : '€' + Math.round(n).toLocaleString(LOC).replace(/[  ,]/g, ' ');
  const num = (n, d = 0) => n == null || n === '' ? '—' : Number(n).toLocaleString(LOC, { maximumFractionDigits: d });
  const M2 = LANG === 'en' ? 'm²' : 'м²';
  const KINDS = [['st', 'Студио'], ['2', 'Двустаен'], ['3', 'Тристаен'], ['4', 'Четиристаен'], ['mz', 'Мезонет'], ['house', 'Къща'], ['shop', 'Магазин'], ['office', 'Офис'], ['garage', 'Гараж'], ['park', 'Паркомясто'], ['store', 'Склад']];
  const KN = Object.fromEntries(KINDS);
  const FEATS = { pool: 'Басейн', parking: 'Паркинг', garage: 'Подземен гараж', security: 'Охрана 24/7', lift: 'Асансьор', gym: 'Фитнес', spa: 'СПА', kids: 'Детска площадка', garden: 'Зелен двор', sea: 'Близо до морето', seaview: 'Гледка към морето', shop: 'Магазини наблизо', act16: 'Готово жилище (Акт 16)', mortgage: 'Банков кредит' };
  const CITY = { 'Варна': ['Варна', 'Varna'], 'Бургас': ['Бургас', 'Burgas'], 'Бриз': ['Бриз', 'Briz'], 'Сарафово': ['Сарафово', 'Sarafovo'], 'Виница': ['Виница', 'Vinitsa'], 'Слънчев бряг': ['Солнечный берег', 'Sunny Beach'], 'Свети Влас': ['Святой Влас', 'Sveti Vlas'], 'Созопол': ['Созополь', 'Sozopol'], 'Несебър': ['Несебр', 'Nessebar'] };
  const place = c => !c ? '' : LANG === 'bg' ? c : (CITY[c] ? CITY[c][LANG === 'ru' ? 0 : 1] : c);
  const photo = x => !x ? '' : /^(https?:|blob:)/.test(x) ? x : x.startsWith('/storage/') ? (window.SB_URL || '') + x : x.startsWith('/') ? x : (window.SB_URL || '') + '/storage/v1/object/public/build/' + x;
  const about = p => (LANG === 'ru' && p.about_ru) || (LANG === 'en' && p.about_en) || p.about || '';
  // Promo price (045_build_promos.sql): the unit carries promo {price, off, name…} when a promotion covers it
  const pprice = u => u.promo && u.promo.off ? u.promo.price : u.price;
  const pname = x => window.OGP ? OGP.name(x, LANG) : x.name;
  const plabel = x => window.OGP ? OGP.label(x, eur, LANG, T) : '';

  // ---------- demo ----------
  const D = { list: [], full: {} };
  function seed() {
    const id = () => 'd' + Math.random().toString(36).slice(2, 10);
    const iso = d => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
    const PROMOS = {
      'morska-zvezda': [
        { id: 'pm1', name: 'Есенна промоция за студия', name_ru: 'Осенняя акция на студии', name_en: 'Autumn offer on studios', kind: 'pct', value: 5, starts_on: iso(-12), ends_on: iso(26), buildings: [], kinds: ['st'], units: [], on_portal: true, active: true, created_at: iso(-12) },
        { id: 'pm2', name: 'Паркомясто подарък', name_ru: 'Парковочное место в подарок', name_en: 'Free parking space', kind: 'gift', value: 0, gift: 'паркомясто в подземния гараж', gift_ru: 'место в подземном паркинге', gift_en: 'a space in the underground garage', starts_on: iso(-30), ends_on: iso(45), buildings: [], kinds: ['3'], floor_min: 5, units: [], on_portal: true, active: true, created_at: iso(-30) }],
      'sunrise-residence': [
        { id: 'pm4', name: 'Отстъпка при плащане в брой', name_ru: 'Скидка при оплате наличными', name_en: 'Cash payment discount', kind: 'm2', value: 40, starts_on: iso(-3), ends_on: iso(30), buildings: [], kinds: [], units: [], on_portal: true, active: true, created_at: iso(-3) }]
    };
    const mk = (slug, name, city, district, company, stage, a14, a15, a16, pay, sea, feats, photos, ab, floorsBy, seedStr, base) => {
      const pid = id(), B = [], U = [];
      floorsBy.forEach((fl, bi) => {
        const bid = id(), L = ['А', 'Б'][bi]; B.push({ id: bid, name: 'Блок ' + L, floors: fl, entrances: 2 });
        const T4 = ['st', '2', '2', '3'], A4 = [41, 74, 78, 104], P4 = base;
        for (let f = fl; f >= 1; f--) for (let k = 0; k < 8; k++) {
          const c = seedStr[(f * 8 + k + bi * 3) % seedStr.length], t = k % 4, free = c === 'f';
          U.push({ id: id(), building_id: bid, entrance: k < 4 ? 1 : 2, floor: f, num: `${L}-${f}.${k + 1}`, kind: T4[t], area: A4[t], terrace: [6, 9, 11, 14][t], exposure: (t === 1 || t === 2) ? 'юг' : 'север', sea_view: (t === 1 || t === 2) && f >= 4, sort: k, status: free ? 'free' : 'taken', price: free ? Math.round(P4[t] * (1 + (f - 4) * 0.012) / 500) * 500 : null });
        }
      });
      const p = { id: pid, rada: true, slug, name, city, district, company, stage, act14_on: a14, act15_on: a15, act16_on: a16, pay_plan: pay, sea_m: sea, features: feats, photos, about: ab[0], about_ru: ab[1], about_en: ab[2] };
      const pr = PROMOS[slug] || [];
      for (const u of U) if (u.status === 'free') u.promo = window.OGP ? OGP.best(pr, u, 'portal') : null;
      const promos = pr.filter(x => OGP.live(x)).map(x => ({ ...x, units: U.filter(u => u.status === 'free' && OGP.match(x, u)).length }));
      D.full[slug] = { project: p, promos, buildings: B, units: U };
      const fr = U.filter(u => u.status === 'free');
      D.list.push({ slug, name, city, district, company, stage, act16_on: a16, pay_plan: pay, sea_m: sea, features: feats, cover: photos[0], free: fr.length, units: U.length, from: fr.length ? Math.min(...fr.map(pprice)) : null, promos, kinds: [...new Set(fr.map(u => u.kind))] });
    };
    mk('morska-zvezda', 'ЖК «Морска звезда»', 'Варна', 'Бриз', 'Морска Строй ООД', 'a14', '2026-06-20', '2027-03-15', '2027-09-30', '30 / 40 / 30', 450, ['pool', 'parking', 'security', 'lift', 'sea'], ['/assets/hero/sea.jpg', '/assets/hero/sea-m.jpg', '/guide/cover.jpg'],
      ['Нов жилищен комплекс в квартал Бриз, на 450 м от плажа. Две сгради с 8 и 6 етажа, басейн, подземен паркинг и охрана 24/7. Апартаменти от студиа до тристайни, много с гледка към морето.',
        'Новый жилой комплекс в районе Бриз, в 450 м от пляжа. Два дома на 8 и 6 этажей, бассейн, подземный паркинг и охрана 24/7. Квартиры от студий до трёхкомнатных, многие с видом на море.',
        'A new residential complex in the Briz district, 450 m from the beach. Two buildings of 8 and 6 floors, a pool, underground parking and 24/7 security. Studios to 2-bedroom apartments, many with sea views.'],
      [8, 6], 'sfsfssfcsrsfsfsfcsfss', [89000, 146000, 152000, 198000]);
    mk('sunrise-residence', 'Sunrise Residence', 'Бургас', 'Сарафово', 'Изток Билд ЕООД', 'a15', '2026-02-10', '2026-11-20', '2027-04-30', '20 / 80', 300, ['parking', 'lift', 'sea', 'mortgage'], ['/assets/hero/sea-m.jpg', '/assets/hero/sea.jpg'],
      ['Пететажна сграда в Сарафово, на 300 м от плажа. Акт 15 е получен, ключове през пролетта на 2027.', 'Пятиэтажный дом в Сарафово, в 300 м от пляжа. Акт 15 получен, ключи весной 2027.', 'A five-floor building in Sarafovo, 300 m from the beach. Act 15 received, keys in spring 2027.'],
      [5], 'fsffsfcfsffsrf', [72000, 118000, 124000, 165000]);
    mk('kestenite', 'Резиденция «Кестените»', 'Варна', 'Виница', 'Кестен Инвест АД', 'permit', null, null, '2028-06-30', '10 / 30 / 30 / 30', 1200, ['garden', 'parking', 'kids'], ['/guide/cover.jpg', '/assets/hero/sea.jpg'],
      ['Тих комплекс в Виница с голям зелен двор и детска площадка. Старт на продажбите, най-ниските цени.', 'Тихий комплекс в Винице с большим зелёным двором и детской площадкой. Старт продаж, самые низкие цены.', 'A quiet complex in Vinitsa with a large green courtyard and a playground. Sales just started, the lowest prices.'],
      [4], 'ffffsfff', [64000, 99000, 104000, 139000]);
  }
  // Sample notes the developer would write in the cabinet (Рада на проекта)
  const DEMO_RADA = {
    notes: 'Паркомясто в подземния гараж: €12 000, гараж €18 000. Такса поддръжка: €12 на м² годишно (басейн, охрана, градина). Предаване с ключ до врата: шпакловка, замазка, PVC дограма, входна врата, без подови настилки. Отстъпка 3% при плащане 100% в брой. Банков кредит: работим с ДСК и UniCredit Bulbank за граждани на ЕС. Офис продажби: Варна, бул. Приморски 120, всеки ден 10–18 ч, оглед на обекта по уговорка, видео-оглед в WhatsApp.',
    faq: [{ q: 'Може ли да се плати по банков път от чужбина?', a: 'Да, по сметка на фирмата в евро. Банката на купувача трябва да посочи номера на договора.' }, { q: 'Кога ще има ключове?', a: 'Блок А след Акт 16 — септември 2027. Блок Б — до края на 2027.' }]
  };
  if (DEMO) seed();

  // ---------- data ----------
  async function rpc(fn, args) { const { data, error } = await sb.rpc(fn, args); if (error) throw error; return data; }
  async function previewProject(pid) {
    const { data: s } = await sb.auth.getSession(); if (!s.session) return null;
    const { data: p } = await sb.from('dev_projects').select('*').eq('id', pid).maybeSingle(); if (!p) return null;
    const [{ data: B }, { data: U }, { data: PR }] = await Promise.all([sb.from('dev_buildings').select('id,name,floors,entrances,sort').eq('project_id', pid).order('sort'), sb.from('dev_units').select('*').eq('project_id', pid).neq('status', 'hidden').limit(2000), sb.from('dev_promos').select('*').eq('project_id', pid)]);
    const pr = PR || [];
    return { preview: true, project: { ...p, rada: p.rada_on === true, photos: (p.photos || []).map(photo) }, buildings: B || [],
      promos: pr.filter(x => OGP.live(x) && x.on_portal).map(x => ({ ...x, units: (U || []).filter(u => u.status === 'free' && OGP.match(x, u)).length })),
      units: (U || []).map(u => ({ ...u, status: u.status === 'free' ? 'free' : 'taken', price: u.status === 'free' ? u.price : null, promo: u.status === 'free' ? OGP.best(pr, u, 'portal') : null })) };
  }
  const API = {
    async list() { return DEMO ? D.list : await rpc('dev_public_projects'); },
    async project(slug) {
      const pv = Q.get('preview');
      if (DEMO) { const x = D.full[slug] || D.full['morska-zvezda']; return pv ? { ...x, preview: true } : x; }
      const x = await rpc('dev_public_project', { p_slug: slug });
      if (x) return x;
      if (pv && /^[0-9a-f-]{36}$/i.test(pv)) return await previewProject(pv);
      return null;
    },
    // Рада проекта (046_build_rada.sql, function build-rada). Demo sends the sample project; preview = owner's test chat.
    async rada(x, msgs, unit, chat) {
      const v = visitor(), lang = LANG;
      if (DEMO) {
        const c = x || {}; const p = c.project || {};
        return await RADA.call({ act: 'demo', lang, v, unit, msgs, ctx: { project: p, promos: c.promos, buildings: (c.feed && c.feed.buildings) || c.buildings, updates: ((c.feed && c.feed.updates) || []).slice(0, 3), units: (c.units || []).filter(u => u.status === 'free'), rada: DEMO_RADA } });
      }
      if (x && x.preview) {
        const { data: s } = await sb.auth.getSession();
        return await RADA.call({ act: 'test', project: x.project.id, lang, unit, msgs }, s.session && s.session.access_token);
      }
      return await RADA.call({ act: 'ask', slug: x.project.slug, lang, v, chat, unit, msgs });
    },
    async radaLead(x, a) {
      if (DEMO || (x && x.preview)) { await new Promise(r => setTimeout(r, 400)); return { ok: true }; }
      return await RADA.call({ act: 'lead', ts: (window.OGTS ? await OGTS.token() : ''), slug: x.project.slug, lang: LANG, v: visitor(), chat: a.chat, name: a.name, contact: a.contact, channel: a.channel });
    },
    // Ход на строежа (047_build_updates.sql)
    async updates(x) {
      if (DEMO) { const B = x.buildings.map(b => ({ ...b })); return { buildings: B, updates: OGF.demo(B).filter(u => u.audience === 'public') }; }
      if (x.preview) {
        const pid = x.project.id;
        const [{ data: B }, { data: U }] = await Promise.all([sb.from('dev_buildings').select('id,name,progress,progress_at,sort').eq('project_id', pid).order('sort'), sb.from('dev_updates').select('*').eq('project_id', pid).eq('audience', 'public').order('happened_on', { ascending: false }).limit(30)]);
        return { buildings: B || [], updates: U || [] };
      }
      return await rpc('dev_public_updates', { p_slug: x.project.slug, p_limit: 30 });
    },
    async inquiry(a) {
      if (DEMO || a.preview) { await new Promise(r => setTimeout(r, 400)); return true; }
      return await rpc('dev_public_inquiry', { p_project: a.project, p_name: a.name, p_contact: a.contact, p_channel: a.channel, p_email: null, p_message: a.message, p_unit: a.unit, p_lang: LANG, p_visitor: visitor() });
    }
  };
  function visitor() { try { let v = localStorage.getItem('og-nv'); if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('og-nv', v); } return v; } catch (_) { return null; } }

  window.NOVO = { Q, DEMO, T, LANG, LOC, esc, eur, num, M2, KINDS, KN, FEATS, place, photo, about, API, pprice, pname, plabel };
})();
