// Оценка на цената за собственика — вкладка «Цена» в имота (Огледко Pro, app/index.html).
// Откъде са числата: подобни имоти и сделки от Огледко (функция telegram, action price_comps),
// аналози, които брокерът е видял сам (връзка → action price_link чете само тази страница, или ръчно), тренд на НСИ.
// Нищо не се сваля масово от чужди портали. Резултат: медиана €/м², поправки, диапазон и отчет за собственика (PDF, 2 стр., BG/RU/EN).
// OGPE.init(ctx) веднъж; OGPE.tab(p) → html на вкладката; OGPE.nudge(p) → подсказка на Рада в „Имот“. Данните се пазят в properties.price_est (090_price_estimate.sql).
(function () {
  // НСИ: индекс на цените на жилищата, годишно изменение (обновява се ръчно всяко тримесечие; НСИ не дава средни цени по квартали)
  const NSI = { yoy: 15.5, q: { bg: 'II тримесечие 2026', ru: 'II квартал 2026', en: 'Q2 2026' }, url: 'https://www.nsi.bg/statistical-data/99' };
  const DEAL_PCT = -7; // цена в обявата → цена на сделката (5–10% по-ниско), докато няма достатъчно сделки в Огледко
  let X = null; // ctx от приложението
  const S = { og: {}, busy: false, man: null, rlang: null, err: null };

  // ---- преводи за кабинета (текстовете са на BG, i18n.js превежда по точно съвпадение) ----
  const W = {
    'Цена': ['Цена', 'Price'], 'Оценка на цената': ['Оценка цены', 'Price estimate'],
    'Препоръчана цена в обявата': ['Рекомендуемая цена в объявлении', 'Recommended asking price'],
    'очаквана сделка ≈': ['ожидаемая сделка ≈', 'expected sale ≈'],
    'Медиана на аналозите': ['Медиана аналогов', 'Median of comparables'], 'С поправките': ['С поправками', 'With adjustments'], 'Вашата цена сега': ['Ваша цена сейчас', 'Your price now'],
    'аналози на брокера': ['аналоги брокера', 'your comparables'], 'имоти в Огледко': ['объекты Огледко', 'Ogledko listings'], 'препоръчан диапазон': ['рекомендуемая вилка', 'recommended range'],
    'Увереност': ['Уверенность', 'Confidence'], 'висока': ['высокая', 'high'], 'средна': ['средняя', 'medium'], 'ниска': ['низкая', 'low'],
    'аналога': ['аналогов', 'comparables'], 'разлика': ['разброс', 'spread'],
    'Изпрати на собственика': ['Отправить собственнику', 'Send to the owner'], 'Свали PDF': ['Скачать PDF', 'Download PDF'],
    'Сложи в обявата': ['Поставить в объявление', 'Use in the listing'],
    'Поправки': ['Поправки', 'Adjustments'], 'може да се променят': ['можно менять', 'you can change them'],
    'Близо до морето': ['Близко к морю', 'Close to the sea'], 'Първи етаж': ['Первый этаж', 'First floor'], 'Последен етаж': ['Последний этаж', 'Top floor'],
    'Панел / ЕПК': ['Панель / ЕПК', 'Panel building'], 'Обзаведен': ['С мебелью', 'Furnished'], 'Цена в обявата → сделка': ['Цена предложения → сделки', 'Asking price → sale price'],
    'Началните проценти са ориентир. Когато в Огледко има достатъчно сделки, Рада ще ги нагласи по реалните цени.': ['Стартовые проценты — ориентир. Когда в Огледко накопятся сделки, Рада подстроит их под реальные цены.', 'The starting percentages are a guide. Once Ogledko has enough sales, Rada will tune them to real prices.'],
    'Откъде са числата': ['Откуда цифры', 'Where the numbers come from'],
    'НСИ': ['НСИ', 'NSI'], 'м до морето': ['м до моря', 'm to the sea'], 'Тренд на пазара — НСИ': ['Тренд рынка — НСИ', 'Market trend — NSI'],
    'Цените на жилищата в България за година.': ['Цены на жильё в Болгарии за год.', 'Home prices in Bulgaria over a year.'],
    'Само тренд: НСИ не дава средни цени по квартали.': ['Только тренд: средних цен по кварталам НСИ не даёт.', 'Trend only: the NSI gives no average prices by neighbourhood.'],
    'Огледко': ['Огледко', 'Ogledko'], 'подобни имота': ['похожих объектов', 'similar listings'], 'подобни имоти': ['похожие объекты', 'similar listings'], 'сделки': ['сделок', 'sales'],
    'Подобни имоти на всички брокери и собственици в Огледко. Сделките се появяват, когато брокерите ги приключват в „Сделки“.': ['Похожие объекты всех брокеров и собственников в Огледко. Сделки появляются, когда брокеры закрывают их в «Сделках».', 'Similar listings of all brokers and owners in Ogledko. Sales appear when brokers close them in “Deals”.'],
    'Вашите аналози': ['Ваши аналоги', 'Your comparables'],
    'Поставете връзка към подобен имот, който сте видели, или въведете цена и площ ръчно.': ['Вставьте ссылку на похожий объект, который вы видели, или введите цену и площадь вручную.', 'Paste a link to a similar listing you have seen, or enter the price and area by hand.'],
    'Поставете връзка: imot.bg, alo.bg, homes.bg…': ['Вставьте ссылку: imot.bg, alo.bg, homes.bg…', 'Paste a link: imot.bg, alo.bg, homes.bg…'],
    'Добави': ['Добавить', 'Add'], 'Ръчно': ['Вручную', 'By hand'], 'Чета страницата…': ['Читаю страницу…', 'Reading the page…'],
    'Източник': ['Источник', 'Source'], 'Описание': ['Описание', 'Description'], 'м²': ['м²', 'm²'], '€/м²': ['€/м²', '€/m²'],
    'Рада сама изключва неподходящите (ново строителство, площ извън ±20%, много различна цена). Можете да ги включите отново.': ['Рада сама выключает неподходящие (новостройки, площадь вне ±20%, сильно другая цена). Можно включить обратно.', 'Rada switches off the ones that do not fit (new builds, area outside ±20%, very different price). You can switch them back on.'],
    'площ извън ±20%': ['площадь вне ±20%', 'area outside ±20%'], 'ново строителство': ['новостройка', 'new build'], 'много различна цена': ['сильно другая цена', 'very different price'],
    'изключен от вас': ['выключен вами', 'switched off by you'], 'продаден': ['продан', 'sold'], 'ваш': ['ваш', 'yours'],
    'Цена, €': ['Цена, €', 'Price, €'], 'Площ, м²': ['Площадь, м²', 'Area, m²'], 'Етаж': ['Этаж', 'Floor'], 'Бележка': ['Заметка', 'Note'], 'Откъде': ['Откуда', 'Where from'],
    'Запази': ['Сохранить', 'Save'], 'Отказ': ['Отмена', 'Cancel'], 'Изтрий': ['Удалить', 'Delete'],
    'Попълнете град и площ в „Имот“, за да изчисля цената.': ['Заполните город и площадь в «Объекте», чтобы я посчитала цену.', 'Fill in the city and area under “Property” so I can calculate the price.'],
    'Още малко аналози': ['Нужно ещё немного аналогов', 'A few more comparables needed'],
    'За диапазон трябват поне 3 подобни имота. Добавете връзки към обяви, които сте видели.': ['Для вилки нужно хотя бы 3 похожих объекта. Добавьте ссылки на объявления, которые вы видели.', 'A range needs at least 3 similar listings. Add links to listings you have seen.'],
    'Зареждам подобни имоти…': ['Загружаю похожие объекты…', 'Loading similar listings…'],
    'Да изчисля ли цена за собственика?': ['Посчитать цену для собственника?', 'Shall I estimate the price for the owner?'],
    'Ще събера подобни имоти от Огледко и тренда на НСИ. Ако сте видели подобни на други сайтове, добавете връзките — така е по-точно.': ['Я соберу похожие объекты из Огледко и тренд НСИ. Если видели похожие на других сайтах, добавьте ссылки — так точнее.', 'I will gather similar listings from Ogledko and the NSI trend. If you have seen similar ones on other sites, add the links: it is more accurate.'],
    'Изчисли': ['Посчитать', 'Estimate'], 'По-късно': ['Позже', 'Later'],
    'Език на отчета': ['Язык отчёта', 'Report language'], 'Готвя PDF…': ['Готовлю PDF…', 'Preparing the PDF…'],
    'Ориентир, не оценка. Отчетът е за разговор със собственика, не е оценка на лицензиран оценител.': ['Ориентир, не оценка. Отчёт для разговора с собственником, это не оценка лицензированного оценщика.', 'A guide, not a valuation. The report is for a talk with the owner, not a licensed valuer’s appraisal.'],
    'Страницата не се отвори. Въведете цената и площта ръчно.': ['Страница не открылась. Введите цену и площадь вручную.', 'The page did not open. Enter the price and area by hand.'],
    'На страницата не намерих цена и площ. Въведете ги ръчно.': ['На странице не нашла цену и площадь. Введите их вручную.', 'I found no price and area on the page. Enter them by hand.'],
    'Цената в обявата е сменена': ['Цена в объявлении изменена', 'The asking price was changed'],
    'Обновено': ['Обновлено', 'Updated'], 'Обнови': ['Обновить', 'Refresh'],
  };
  if (window.OG_ADD) OG_ADD(W);

  // ---- отчет: собствен речник, езикът на собственика ----
  const R = {
    bg: { h: 'Колко струва вашият имот', rec: 'Препоръчана цена в обявата', deal: 'Очаквана цена на сделката', dealS: 'обикновено с 5–10% под цената в обявата', where: 'Къде е вашият имот сред подобните', what: 'Какво влияе на цената', mkt: 'Пазарът', mktT: (y, q, m) => `Цените на жилищата в България са се повишили с ${y}% за година (НСИ, ${q}). Средната цена на подобните имоти е около €${m} на м².`, sim: 'Подобни имоти', where2: 'Къде', fl: 'Етаж', pr: 'Цена', src: 'Източник', sc: 'Три варианта на цена', fast: 'Бърза продажба', fastS: 'По-малко пазарлък, повече обаждания в първите седмици.', mid: 'В пазара · препоръчваме', midS: 'В средата на подобните, място за пазарлък 5–7%.', high: 'Над пазара', highS: 'Продажбата е по-дълга, пазарлъкът е почти сигурен.', cost: 'Разходи при продажба', com: (x) => `Комисиона на агенцията: ${x}% (по договор с брокера).`, tax: 'Данъци: зависят от срока на собственост и броя продажби за годината — брокерът ще уточни с нотариуса.', docs: 'Документи: нотариален акт, скица, удостоверение за данъчна оценка.', online: 'Вашият имот онлайн', onlineS: 'Сканирайте кода: обявата, снимките и запитванията на купувачите на едно място.', foot1: 'Ориентир, не оценка.', foot1S: (d) => `Изчислено по цените на подобни имоти към ${d} и данни на НСИ. Не е оценка на лицензиран оценител. Подготвено с помощта на ИИ, проверено от брокера.`, foot2: 'Как изчислихме:', foot2S: 'подобни имоти в същия град, площ ±20%, без ново строителство; медиана на цената на м², поправки за морето, етажа, сградата и обзавеждането. Аналози: Огледко и обяви, които брокерът е избрал сам. Тренд: НСИ.', plus: 'Плюс', minus: 'Минус', comp: 'Сравнение', compT: (n) => `сравнихме с ${n} подобни имота.`, sold: 'продаден', broker: 'брокер', yours: 'вашият' },
    ru: { h: 'Сколько стоит ваш объект', rec: 'Рекомендуемая цена в объявлении', deal: 'Ожидаемая цена сделки', dealS: 'обычно на 5–10% ниже цены в объявлении', where: 'Где ваш объект среди похожих', what: 'Что влияет на цену', mkt: 'Рынок', mktT: (y, q, m) => `Цены на жильё в Болгарии выросли на ${y}% за год (НСИ, ${q}). Средняя цена похожих объектов — около €${m} за м².`, sim: 'Похожие объекты', where2: 'Где', fl: 'Этаж', pr: 'Цена', src: 'Источник', sc: 'Три варианта цены', fast: 'Быстрая продажа', fastS: 'Меньше торга, больше звонков в первые недели.', mid: 'В рынке · рекомендуем', midS: 'В середине похожих, запас на торг 5–7%.', high: 'Выше рынка', highS: 'Продажа дольше, торг почти неизбежен.', cost: 'Расходы при продаже', com: (x) => `Комиссия агентства: ${x}% (по договору с брокером).`, tax: 'Налоги: зависят от срока владения и числа продаж за год — брокер уточнит у нотариуса.', docs: 'Документы: нотариальный акт, схема, удостоверение о налоговой оценке.', online: 'Ваш объект онлайн', onlineS: 'Отсканируйте код: объявление, фото и запросы покупателей в одном месте.', foot1: 'Ориентир, не оценка.', foot1S: (d) => `Расчёт по ценам похожих объектов на ${d} и данным НСИ. Это не оценка лицензированного оценщика. Подготовлено с помощью ИИ, проверено брокером.`, foot2: 'Как считали:', foot2S: 'похожие объекты в том же городе, площадь ±20%, без новостроек; медиана цены за м², поправки на море, этаж, дом и мебель. Аналоги: Огледко и объявления, которые брокер выбрал сам. Тренд: НСИ.', plus: 'Плюс', minus: 'Минус', comp: 'Сравнение', compT: (n) => `сравнили с ${n} похожими объектами.`, sold: 'продан', broker: 'брокер', yours: 'ваш' },
    en: { h: 'What your property is worth', rec: 'Recommended asking price', deal: 'Expected sale price', dealS: 'usually 5–10% below the asking price', where: 'Where your property sits among similar ones', what: 'What affects the price', mkt: 'The market', mktT: (y, q, m) => `Home prices in Bulgaria rose ${y}% over a year (NSI, ${q}). Similar properties average about €${m} per m².`, sim: 'Similar properties', where2: 'Where', fl: 'Floor', pr: 'Price', src: 'Source', sc: 'Three price options', fast: 'Quick sale', fastS: 'Less haggling, more calls in the first weeks.', mid: 'At market · recommended', midS: 'In the middle of similar ones, 5–7% room to negotiate.', high: 'Above market', highS: 'Takes longer, haggling is almost certain.', cost: 'Costs of selling', com: (x) => `Agency commission: ${x}% (as agreed with the broker).`, tax: 'Taxes depend on how long you have owned it and how many sales you make in the year — the broker will check with the notary.', docs: 'Documents: notary deed, sketch, tax valuation certificate.', online: 'Your property online', onlineS: 'Scan the code: the listing, photos and buyer enquiries in one place.', foot1: 'A guide, not a valuation.', foot1S: (d) => `Based on the prices of similar properties on ${d} and NSI data. Not a licensed valuer’s appraisal. Prepared with AI, checked by the broker.`, foot2: 'How we calculated:', foot2S: 'similar properties in the same town, area ±20%, no new builds; median price per m², adjustments for the sea, floor, building and furniture. Comparables: Ogledko and listings the broker chose. Trend: NSI.', plus: 'Plus', minus: 'Minus', comp: 'Comparison', compT: (n) => `compared with ${n} similar properties.`, sold: 'sold', broker: 'broker', yours: 'yours' },
  };
  const ADJ_L = { sea: { bg: 'Близо до морето', ru: 'Близко к морю', en: 'Close to the sea' }, f1: { bg: 'Първи етаж', ru: 'Первый этаж', en: 'First floor' }, top: { bg: 'Последен етаж', ru: 'Последний этаж', en: 'Top floor' }, panel: { bg: 'Панел / ЕПК', ru: 'Панель / ЕПК', en: 'Panel building' }, furn: { bg: 'Обзаведен', ru: 'С мебелью', en: 'Furnished' } };
  const TYPE_L = { 'Апартамент': ['квартира', 'apartment'], 'Едностаен': ['1-комнатная', '1-bed flat'], 'Двустаен': ['2-комнатная', '2-room flat'], 'Тристаен': ['3-комнатная', '3-room flat'], 'Четиристаен': ['4-комнатная', '4-room flat'], 'Многостаен': ['многокомнатная', 'large flat'], 'Студио': ['студия', 'studio'], 'Мезонет': ['мезонет', 'maisonette'], 'Къща': ['дом', 'house'], 'Вила': ['вилла', 'villa'] };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = (s) => (window.OG_T ? OG_T(s) : s);
  const n0 = (v) => Math.round(Number(v) || 0).toLocaleString('bg-BG').replace(/\u00a0/g, ' ');
  const r500 = (v) => Math.round(v / 500) * 500;
  const floorOf = (f) => { const m = String(f ?? '').match(/(-?\d+)\D+(\d+)/) || String(f ?? '').match(/(-?\d+)/); return m ? { f: Number(m[1]), of: m[2] ? Number(m[2]) : null } : { f: null, of: null }; };
  const seaOf = (p) => { const it = p.nearby && Array.isArray(p.nearby.items) ? p.nearby.items.find((x) => x.k === 'sea') : null; return it ? Math.round(it.m) : null; };
  const est = (p) => (p.price_est && typeof p.price_est === 'object' ? p.price_est : {});
  const quant = (a, q) => { if (!a.length) return 0; const i = (a.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); };

  // ---- поправки по умолчание ----
  function adjList(p) {
    const e = est(p).adj || {}, fo = floorOf(p.floor), of = fo.of || Number(p.house_floors) || null, sea = seaOf(p), L = [];
    if (sea != null && sea <= 500) L.push({ k: 'sea', pct: sea <= 200 ? 8 : 4, note: `≈ ${sea} м` });
    if (fo.f != null && fo.f <= 1) L.push({ k: 'f1', pct: -5 });
    if (fo.f != null && of && fo.f === of && of >= 4) L.push({ k: 'top', pct: -3 });
    if (/панел|епк|пк\b/i.test(p.construction || '')) L.push({ k: 'panel', pct: -7 });
    if (/^обзаведен/i.test(p.furniture || '')) L.push({ k: 'furn', pct: 2 });
    return L.map((a) => { const o = e[a.k] || {}; return { ...a, on: o.on !== false, pct: o.pct != null ? Number(o.pct) : a.pct }; });
  }
  // ---- всички аналози с решение включен/изключен ----
  function comps(p) {
    const e = est(p), on = e.on || {}, area = Number(p.area) || 0;
    const og = (S.og[p.id] && S.og[p.id].items) || [];
    const all = [...og.map((x) => ({ ...x, og: 1, ppm: (x.sold || x.price) / x.area })), ...(e.comps || []).map((x) => ({ ...x, ppm: x.price / x.area }))].filter((x) => x.price > 0 && x.area > 0);
    const base = all.filter((x) => Math.abs(x.area - area) <= area * 0.2 && !x.newb).map((x) => x.ppm).sort((a, b) => a - b);
    const med0 = quant(base, 0.5);
    for (const x of all) {
      x.why = Math.abs(x.area - area) > area * 0.2 ? 'площ извън ±20%' : x.newb ? 'ново строителство' : med0 && (x.ppm < med0 * 0.55 || x.ppm > med0 * 1.8) ? 'много различна цена' : null;
      x.on = on[x.id] != null ? !!on[x.id] : !x.why;
      if (on[x.id] === false && !x.why) x.why = 'изключен от вас';
    }
    return all.sort((a, b) => (b.og || 0) - (a.og || 0) || a.ppm - b.ppm);
  }
  function calc(p) {
    const all = comps(p), use = all.filter((x) => x.on), area = Number(p.area) || 0;
    const v = use.map((x) => x.ppm).sort((a, b) => a - b);
    if (v.length < 3 || !area) return { all, use, n: v.length, ok: false };
    const med = quant(v, 0.5), q1 = quant(v, 0.25), q3 = quant(v, 0.75);
    const adj = adjList(p), sum = adj.filter((a) => a.on).reduce((s, a) => s + a.pct, 0);
    const ppm = med * (1 + sum / 100), c = ppm * area;
    const spread = med ? (q3 - q1) / med : 1, hw = Math.min(0.08, Math.max(0.025, spread / 2));
    const dealPct = (est(p).deal != null ? Number(est(p).deal) : DEAL_PCT);
    const conf = v.length >= 8 && spread < 0.15 ? 'висока' : v.length >= 5 && spread < 0.3 ? 'средна' : 'ниска';
    return { all, use, n: v.length, ok: true, med, q1, q3, ppm, adj, sum, spread, lo: r500(c * (1 - hw)), hi: r500(c * (1 + hw)), mid: r500(c), deal: r500(c * (1 + dealPct / 100)), dealPct, conf,
      min: v[0], max: v[v.length - 1], sold: use.filter((x) => x.sold), mine: Number(p.price) && area ? p.price / area : null };
  }
  async function save(p, patch) {
    const pe = { ...est(p), ...patch, at: new Date().toISOString() };
    const r = calc({ ...p, price_est: pe });
    pe.res = r.ok ? { lo: r.lo, hi: r.hi, mid: r.mid, deal: r.deal, ppm: Math.round(r.ppm), n: r.n, conf: r.conf } : null;
    p.price_est = pe;
    const { error } = await X.sb.from('properties').update({ price_est: pe }).eq('id', p.id);
    if (error) X.toast('Грешка: ' + error.message);
  }
  async function loadOg(p, force) {
    if (S.og[p.id] && !force) return;
    S.og[p.id] = { loading: 1, items: [] };
    try { const j = await X.fnCall({ action: 'price_comps', id: p.id }); S.og[p.id] = { items: j.items || [], need: j.need }; }
    catch (e) { console.error(e); S.og[p.id] = { items: [], err: 1 }; }
    if (!est(p).res && calc(p).ok) await save(p, {});
    X.rerender(p);
  }

  // ---- скала €/м² ----
  function scale(r, mineLbl, opt = {}) {
    const lo = Math.min(r.min, r.mine || r.min, r.lo / (opt.area || 1)) * 0.96, hi = Math.max(r.max, r.mine || r.max) * 1.04, P = (v) => ((v - lo) / (hi - lo) * 92 + 4).toFixed(1) + '%';
    const a = opt.area || 1;
    return `<div class="pe-sc" data-noi18n><div class="ln"></div><div class="band" style="left:${P(r.lo / a)};width:calc(${P(r.hi / a)} - ${P(r.lo / a)})"></div>
      ${r.use.map((x) => `<div class="dot${x.og ? ' og' : ''}${x.sold ? ' sold' : ''}" style="left:${P(x.ppm)}"></div>`).join('')}
      ${r.mine && !opt.noMine ? `<div class="me" style="left:${P(r.mine)}">${esc(mineLbl)}<i></i></div>` : ''}
      <div class="tk" style="left:4%">€${n0(lo)}</div><div class="tk" style="left:50%">€${n0((lo + hi) / 2)}</div><div class="tk" style="left:96%">€${n0(hi)}/м²</div></div>`;
  }
  const srcLbl = (x) => (x.og ? `<span class="pe-dom og">${esc(T('Огледко'))}</span>` : `<span class="pe-dom">${esc(x.src || T('Ръчно'))}</span>`);
  const descOf = (x) => [x.code, x.floor ? String(x.floor).replace(/\s*от\s*/, '/') : null, x.district, x.constr ? T(x.constr) : null, x.sea ? `${x.sea} ${T('м до морето')}` : null, x.note].filter(Boolean).join(' · ');

  function nudge(p) {
    if (!X || !p || !X.canEdit(p) || p.deal !== 'Продажба' || est(p).res || est(p).later || !p.city || !p.area) return '';
    return `<div class="card pe-rada"><span class="pe-av">Р</span><div style="flex:1;min-width:0"><b>Да изчисля ли цена за собственика?</b><div class="s">Ще събера подобни имоти от Огледко и тренда на НСИ. Ако сте видели подобни на други сайтове, добавете връзките — така е по-точно.</div>
      <div class="pe-acts"><button class="pri" type="button" data-ptab="price">Изчисли</button><button class="sec" type="button" data-pe-later>По-късно</button></div></div></div>`;
  }

  function tab(p) {
    if (!X) return '';
    if (!p.city || !Number(p.area)) return `<div class="card s">Попълнете град и площ в „Имот“, за да изчисля цената.</div>`;
    const og = S.og[p.id];
    if (!og) setTimeout(() => loadOg(p), 0);
    const r = calc(p), lg = window.OG_LANG || 'bg';
    const ogN = (og && og.items || []).length, soldN = (og && og.items || []).filter((x) => x.sold).length, uN = (est(p).comps || []).length, uOn = r.all.filter((x) => !x.og && x.on).length;
    const head = !r.ok ? `<div class="card"><b>Още малко аналози</b><div class="s" style="margin-top:4px">За диапазон трябват поне 3 подобни имота. Добавете връзки към обяви, които сте видели.</div>${og && og.loading ? '<div class="s" style="margin-top:8px">Зареждам подобни имоти…</div>' : ''}</div>` :
      `<div class="card pe-res"><div class="pe-h"><b>Препоръчана цена в обявата</b><small><span>Обновено</span> <span data-noi18n>${esc(new Date(est(p).at || Date.now()).toLocaleDateString(window.OG_LOC || 'bg-BG'))}</span></small></div>
       <div class="pe-big" data-noi18n>€${n0(r.lo)} – ${n0(r.hi)}</div>
       <div class="s"><span>очаквана сделка ≈</span> <b data-noi18n>€${n0(r.deal)}</b></div>
       <div class="pe-kv"><div><small>Медиана на аналозите</small><b data-noi18n>€${n0(r.med)}/м²</b></div><div><small>С поправките</small><b data-noi18n>€${n0(r.ppm)}/м²</b></div><div><small>Вашата цена сега</small><b data-noi18n>${p.price ? '€' + n0(p.price) : '—'}</b></div></div>
       ${scale(r, (r.mine ? T('ваш') + ' €' + n0(r.mine) : ''), { area: Number(p.area) })}
       <div class="pe-leg"><span><i class="g"></i><span>аналози на брокера</span></span><span><i class="b"></i><span>имоти в Огледко</span></span><span><i class="r"></i><span>препоръчан диапазон</span></span></div>
       <div class="pe-why"><span class="pe-conf ${r.conf === 'висока' ? 'hi' : r.conf === 'ниска' ? 'lo' : ''}"><span>Увереност</span>: <span>${r.conf}</span> · <span data-noi18n>${r.n}</span> <span>аналога</span> · <span>разлика</span> <span data-noi18n>${Math.round(r.spread * 100)}%</span></span>
       ${r.adj.filter((a) => a.on && a.pct).map((a) => `<span class="${a.pct > 0 ? 'p' : 'm'}"><span data-noi18n>${a.pct > 0 ? '+' : '−'}</span> <span>${esc(ADJ_L[a.k].bg)}</span></span>`).join('')}</div>
       <div class="pe-acts"><button class="pri" type="button" data-pe-send>Изпрати на собственика</button><button class="sec" type="button" data-pe-pdf>Свали PDF</button>${Math.abs((p.price || 0) - r.mid) >= 500 ? `<button class="sec" type="button" data-pe-use="${r.mid}"><span>Сложи в обявата</span> <span data-noi18n>€${n0(r.mid)}</span></button>` : ''}</div>
       <div class="pe-lang"><span class="s">Език на отчета</span> ${['bg', 'ru', 'en'].map((k) => `<button type="button" class="${(S.rlang || p.price_est && p.price_est.lang || lg) === k ? 'on' : ''}" data-pe-rl="${k}" data-noi18n>${k.toUpperCase()}</button>`).join('')}</div>
       <div class="s" style="margin-top:8px">Ориентир, не оценка. Отчетът е за разговор със собственика, не е оценка на лицензиран оценител.</div></div>`;
    const adj = r.ok ? r.adj : adjList(p);
    const adjBox = `<div class="card"><div class="pe-h"><b>Поправки</b><small>може да се променят</small></div><div class="pe-adj">
      ${adj.map((a) => `<label class="${a.on ? '' : 'off'}"><input type="checkbox" data-pe-adj="${a.k}" ${a.on ? 'checked' : ''}><span>${esc(ADJ_L[a.k].bg)}</span>${a.note ? ` <small class="s" data-noi18n>${esc(a.note)}</small>` : ''}<span class="sp"></span><input type="number" step="1" min="-30" max="30" value="${a.pct}" data-pe-pct="${a.k}" data-noi18n><span data-noi18n>%</span></label>`).join('')}
      <label><span>Цена в обявата → сделка</span><span class="sp"></span><input type="number" step="1" min="-20" max="0" value="${est(p).deal != null ? est(p).deal : DEAL_PCT}" data-pe-deal data-noi18n><span data-noi18n>%</span></label></div>
      <div class="s" style="margin-top:8px">Началните проценти са ориентир. Когато в Огледко има достатъчно сделки, Рада ще ги нагласи по реалните цени.</div></div>`;
    const man = S.man === p.id ? `<div class="pe-man" data-noi18n-skip>
      <label><span>Цена, €</span><input id="pe_m_price" type="number" min="1" inputmode="numeric"></label><label><span>Площ, м²</span><input id="pe_m_area" type="number" min="1" step="0.1" inputmode="decimal"></label>
      <label><span>Етаж</span><input id="pe_m_floor" placeholder="3/5"></label><label><span>Откъде</span><input id="pe_m_src" placeholder="imot.bg"></label><label class="w"><span>Бележка</span><input id="pe_m_note"></label>
      <div class="pe-acts"><button class="pri" type="button" data-pe-msave>Запази</button><button class="sec" type="button" data-pe-mcancel>Отказ</button></div></div>` : '';
    const rows = r.all.map((x) => `<tr class="${x.on ? '' : 'off'}"><td>${srcLbl(x)}</td><td><span data-noi18n>${esc(descOf(x)) || '—'}</span>${x.sold ? ` <span class="pe-tag">${esc(T('продаден'))}</span>` : ''}${x.mine ? ` <span class="pe-tag">${esc(T('ваш'))}</span>` : ''}${x.why ? `<div class="s pe-wy">${esc(x.why)}</div>` : ''}${x.url ? ` <a href="${esc(x.url)}" target="_blank" rel="noopener nofollow" class="s">↗</a>` : ''}</td>
      <td class="n" data-noi18n>${n0(x.sold || x.price)}</td><td class="n" data-noi18n>${esc(x.area)}</td><td class="n" data-noi18n>${n0(x.ppm)}</td>
      <td class="n"><button type="button" class="pe-sw${x.on ? '' : ' off'}" data-pe-on="${esc(x.id)}" aria-label="on/off"></button>${x.og ? '' : `<button type="button" class="pe-del" data-pe-del="${esc(x.id)}" title="${esc(T('Изтрий'))}">×</button>`}</td></tr>`).join('');
    const src = `<div class="card"><div class="pe-h"><b>Откъде са числата</b></div>
      <div class="pe-src"><span class="ic k">НСИ</span><div><b>Тренд на пазара — НСИ</b><div class="s"><span>Цените на жилищата в България за година.</span> <b data-noi18n>+${NSI.yoy}% · ${esc(NSI.q[lg] || NSI.q.bg)}</b>. <span>Само тренд: НСИ не дава средни цени по квартали.</span></div></div></div>
      <div class="pe-src"><span class="ic b">OG</span><div><b><span>Огледко</span> · <span>подобни имоти</span>: <span data-noi18n>${ogN}</span> · <span>сделки</span>: <span data-noi18n>${soldN}</span></b><div class="s">Подобни имоти на всички брокери и собственици в Огледко. Сделките се появяват, когато брокерите ги приключват в „Сделки“.</div></div></div>
      <div class="pe-src"><span class="ic r">+</span><div style="flex:1;min-width:0"><b><span>Вашите аналози</span> · <span data-noi18n>${uOn} / ${uN}</span></b><div class="s">Поставете връзка към подобен имот, който сте видели, или въведете цена и площ ръчно.</div>
        <div class="pe-paste"><input id="pe_url" type="url" inputmode="url" placeholder="Поставете връзка: imot.bg, alo.bg, homes.bg…" ${S.busy ? 'disabled' : ''}><button class="pri" type="button" data-pe-add ${S.busy ? 'disabled' : ''}>${S.busy ? 'Чета страницата…' : 'Добави'}</button><button class="sec" type="button" data-pe-man>Ръчно</button></div>
        ${S.err ? `<div class="s pe-err">${esc(S.err)}</div>` : ''}${man}</div></div>
      ${r.all.length ? `<div class="pe-tw"><table class="pe-t"><tr><th>Източник</th><th>Описание</th><th class="n">Цена</th><th class="n">м²</th><th class="n">€/м²</th><th></th></tr>${rows}</table></div>
      <div class="s" style="margin-top:8px">Рада сама изключва неподходящите (ново строителство, площ извън ±20%, много различна цена). Можете да ги включите отново.</div>` : ''}</div>`;
    return `<div class="pe">${head}${adjBox}${src}</div>`;
  }

  // ---- отчет (2 страници A4, 794×1123 px) ----
  function typeL(p, L) { if (L === 'bg') return [p.type, p.rooms && !/стаен/i.test(p.type || '') ? p.rooms + '-стаен' : ''].filter(Boolean).join(', '); const t = TYPE_L[p.type]; const w = t ? t[L === 'ru' ? 0 : 1] : p.type; return p.rooms && (p.type === 'Апартамент') ? (L === 'ru' ? `${p.rooms}-комн. квартира` : `${p.rooms}-room flat`) : w; }
  function reportHtml(p, L) {
    const r = calc(p), t = R[L] || R.bg, pr = X.prof() || {}, d = new Date().toLocaleDateString({ bg: 'bg-BG', ru: 'ru-RU', en: 'en-GB' }[L]);
    const ph = (p.photos || [])[0] ? X.purl((window.PHAI ? PHAI.shown(p) : p.photos)[0]) : '';
    const bp = pr.photo_path ? `${X.SB_URL}/storage/v1/object/public/brokers/${pr.photo_path}` : '';
    const contact = [pr.phone, pr.email_pub || pr.email].filter(Boolean).join(' · ');
    const hd = (sub) => `<div class="perh"><div class="perp" style="${bp ? `background-image:url('${esc(bp)}')` : ''}"></div><div><b>${esc(pr.full_name || '')}${pr.agency ? ' · ' + esc(pr.agency) : ''}</b><small>${esc(sub)}</small></div><div class="perl"><i></i>Ogledko</div></div>`;
    const fo = floorOf(p.floor);
    const loc = [[p.city, p.district].filter(Boolean).join(', '), typeL(p, L), p.area ? p.area + (L === 'en' ? ' m²' : ' м²') : '', fo.f != null ? fo.f + (fo.of ? '/' + fo.of : '') : '', d].filter(Boolean).join(' · ');
    const plus = r.adj.filter((a) => a.on && a.pct > 0), minus = r.adj.filter((a) => a.on && a.pct < 0);
    const sim = r.use.slice().sort((a, b) => (a.og || 0) - (b.og || 0)).slice(0, 8);
    const com = (pr.com_seller_pct != null ? pr.com_seller_pct : null) ?? (p.contract_pct != null ? p.contract_pct : null) ?? 3;
    return `<div class="pp pe-r">${hd(contact || (p.code || ''))}
      <h1>${esc(t.h)}</h1><div class="peloc">${esc(loc)}</div>
      <div class="pehero" style="${ph ? `background-image:url('${esc(ph)}')` : ''}"></div>
      <div class="pebox"><div><small>${esc(t.rec)}</small><div class="pev">€${n0(r.lo)} – ${n0(r.hi)}</div></div><div><small>${esc(t.deal)}</small><div class="pev2">≈ €${n0(r.deal)}</div><small class="pet">${esc(t.dealS)}</small></div></div>
      <h4>${esc(t.where)}</h4>${scale(r, t.yours, { area: Number(p.area) })}
      <h4>${esc(t.what)}</h4><ul>${plus.map((a) => `<li><b>${esc(t.plus)}:</b> ${esc(ADJ_L[a.k][L])}${a.note ? ' (' + esc(a.note.replace('м', L === 'en' ? 'm' : 'м')) + ')' : ''} (+${a.pct}%).</li>`).join('')}${minus.map((a) => `<li><b>${esc(t.minus)}:</b> ${esc(ADJ_L[a.k][L])} (−${Math.abs(a.pct)}%).</li>`).join('')}<li><b>${esc(t.comp)}:</b> ${esc(t.compT(r.n))}</li></ul>
      <h4>${esc(t.mkt)}</h4><p>${esc(t.mktT(String(NSI.yoy).replace('.', L === 'en' ? '.' : ','), NSI.q[L], n0(r.med)))}</p>
      <div class="peft"><b>${esc(t.foot1)}</b> ${esc(t.foot1S(d))}</div></div>
    <div class="pp pe-r">${hd(p.code || '')}
      <h4 style="margin-top:0">${esc(t.sim)}</h4>
      <table><tr><th>${esc(t.where2)}</th><th>${esc(t.fl)}</th><th class="pen">${L === 'en' ? 'm²' : 'м²'}</th><th class="pen">${esc(t.pr)}</th><th class="pen">€/${L === 'en' ? 'm²' : 'м²'}</th><th>${esc(t.src)}</th></tr>
      ${sim.map((x) => `<tr><td>${esc([x.district || p.city, x.sea ? `${x.sea} ${L === 'en' ? 'm to the sea' : L === 'ru' ? 'м до моря' : 'м до морето'}` : ''].filter(Boolean).join(', '))}${x.sold ? ` <i class="pesd">${esc(t.sold)}</i>` : ''}</td><td>${esc(x.floor ? String(x.floor).replace(/\s*от\s*/, '/') : '—')}</td><td class="pen">${esc(x.area)}</td><td class="pen">€${n0(x.sold || x.price)}</td><td class="pen">${n0(x.ppm)}</td><td>${x.og ? 'Ogledko' : esc(x.src || '—')}</td></tr>`).join('')}</table>
      <h4>${esc(t.sc)}</h4><div class="pesc"><div><small>${esc(t.fast)}</small><b>€${n0(r500(r.mid * 0.95))}</b>${esc(t.fastS)}</div><div class="peon"><small>${esc(t.mid)}</small><b>€${n0(r.mid)}</b>${esc(t.midS)}</div><div><small>${esc(t.high)}</small><b>€${n0(r500(r.mid * 1.05))}</b>${esc(t.highS)}</div></div>
      <h4>${esc(t.cost)}</h4><ul><li>${esc(t.com(com))}</li><li>${esc(t.tax)}</li><li>${esc(t.docs)}</li></ul>
      ${p.share_token ? `<div class="pecta2"><div class="peqr" data-qr="${esc(X.liveUrl(p, '', L))}"></div><div><b>${esc(t.online)}</b><br>${esc(t.onlineS)}<br><span class="peu">${esc(X.liveUrl(p, '', L).replace(/^https:\/\//, ''))}</span></div></div>` : ''}
      <div class="peft"><b>${esc(t.foot2)}</b> ${esc(t.foot2S)}</div></div>`;
  }
  async function reportPdf(p, btn, mode) {
    const L = S.rlang || (p.price_est && p.price_est.lang) || window.OG_LANG || 'bg';
    const lbl = btn.innerHTML; btn.disabled = true; btn.textContent = T('Готвя PDF…');
    try {
      await Promise.all([X.loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'), X.loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')]);
      const box = document.createElement('div'); box.setAttribute('data-noi18n', ''); box.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px'; box.innerHTML = reportHtml(p, L); document.body.append(box);
      if (X.fillQr) await X.fillQr(box);
      await Promise.all([...box.querySelectorAll('[style*=background-image]')].map((d) => new Promise((ok) => { const m = d.style.backgroundImage.match(/url\(["']?(.+?)["']?\)/); if (!m) return ok(); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = i.onerror = ok; i.src = m[1]; })));
      try { await document.fonts.ready; } catch (_) {}
      const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }); const pages = [...box.querySelectorAll('.pp')];
      for (let i = 0; i < pages.length; i++) { const c = await html2canvas(pages[i], { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false }); if (i) doc.addPage(); doc.addImage(c.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, 210, 297); }
      box.remove();
      const blob = doc.output('blob'), name = `${p.code || 'imot'}-cena-${L}.pdf`, file = new File([blob], name, { type: 'application/pdf' });
      const save = () => { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
      if (mode === 'share' && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: R[L].h }); } catch (e) { if (e && e.name !== 'AbortError') save(); } }
      else { save(); X.toast(T('PDF е свален')); }
      if (!est(p).sent) save2(p, { sent: new Date().toISOString(), lang: L });
    } catch (e) { console.error(e); X.toast('PDF не се получи'); } finally { btn.disabled = false; btn.innerHTML = lbl; }
  }
  const save2 = (p, patch) => save(p, patch).then(() => X.rerender(p, 'price'));

  // ---- събития ----
  document.addEventListener('click', async (e) => {
    const t = e.target; if (!X || !t.closest) return; let b;
    const p = X.cur(); if (!p) return;
    if (t.closest('[data-pe-later]')) { await save(p, { later: 1 }); X.rerender(p, 'obj'); return; }
    if ((b = t.closest('[data-pe-on]'))) { const id = b.dataset.peOn, c = comps(p).find((x) => x.id === id); await save2(p, { on: { ...(est(p).on || {}), [id]: !(c && c.on) } }); return; }
    if ((b = t.closest('[data-pe-del]'))) { const id = b.dataset.peDel; await save2(p, { comps: (est(p).comps || []).filter((x) => x.id !== id) }); return; }
    if (t.closest('[data-pe-man]')) { S.man = S.man === p.id ? null : p.id; S.err = null; X.rerender(p, 'price'); setTimeout(() => { const i = document.getElementById('pe_m_price'); if (i) i.focus(); }, 30); return; }
    if (t.closest('[data-pe-mcancel]')) { S.man = null; X.rerender(p, 'price'); return; }
    if (t.closest('[data-pe-msave]')) {
      const v = (id) => (document.getElementById(id) || {}).value || '';
      const price = Number(v('pe_m_price')), area = Number(String(v('pe_m_area')).replace(',', '.'));
      if (!(price > 0) || !(area > 0)) { X.toast(T('Цена, €') + ' / ' + T('Площ, м²')); return; }
      const item = { id: 'u:' + Date.now().toString(36), src: v('pe_m_src').trim().slice(0, 40) || null, price, area, floor: v('pe_m_floor').trim().slice(0, 10) || null, note: v('pe_m_note').trim().slice(0, 80) || null };
      S.man = null; await save2(p, { comps: [...(est(p).comps || []), item] }); return;
    }
    if (t.closest('[data-pe-add]')) {
      const inp = document.getElementById('pe_url'), url = (inp && inp.value || '').trim(); if (!/^https?:\/\//i.test(url)) { if (inp) inp.focus(); return; }
      S.busy = true; S.err = null; X.rerender(p, 'price');
      try { const j = await X.fnCall({ action: 'price_link', url }); if (j.item) { S.busy = false; await save2(p, { comps: [...(est(p).comps || []), j.item] }); return; }
        S.err = T(j.error === 'fetch' || j.error === 'empty' ? 'Страницата не се отвори. Въведете цената и площта ръчно.' : 'На страницата не намерих цена и площ. Въведете ги ръчно.'); S.man = p.id; }
      catch (err) { S.err = T('Страницата не се отвори. Въведете цената и площта ръчно.'); S.man = p.id; }
      S.busy = false; X.rerender(p, 'price'); return;
    }
    if ((b = t.closest('[data-pe-rl]'))) { S.rlang = b.dataset.peRl; X.rerender(p, 'price'); return; }
    if ((b = t.closest('[data-pe-use]'))) { await X.setPrice(p, Number(b.dataset.peUse)); X.toast(T('Цената в обявата е сменена')); return; }
    if ((b = t.closest('[data-pe-pdf]'))) { reportPdf(p, b, 'dl'); return; }
    if ((b = t.closest('[data-pe-send]'))) { reportPdf(p, b, 'share'); return; }
  });
  document.addEventListener('change', async (e) => {
    const t = e.target; if (!X || !t.dataset) return; const p = X.cur(); if (!p) return;
    if (t.dataset.peAdj) { const k = t.dataset.peAdj, a = adjList(p).find((x) => x.k === k); await save2(p, { adj: { ...(est(p).adj || {}), [k]: { on: t.checked, pct: a ? a.pct : 0 } } }); }
    else if (t.dataset.pePct) { const k = t.dataset.pePct, a = adjList(p).find((x) => x.k === k), v = Math.max(-30, Math.min(30, Math.round(Number(t.value) || 0))); await save2(p, { adj: { ...(est(p).adj || {}), [k]: { on: a ? a.on : true, pct: v } } }); }
    else if (t.hasAttribute('data-pe-deal')) { await save2(p, { deal: Math.max(-20, Math.min(0, Math.round(Number(t.value) || 0))) }); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target && e.target.id === 'pe_url') { e.preventDefault(); const b = document.querySelector('[data-pe-add]'); if (b) b.click(); } });

  const CSS = `.pe{display:grid;gap:12px}.pe .card{padding:16px 18px}
  .pe-h{display:flex;align-items:baseline;gap:10px;margin-bottom:8px}.pe-h small{margin-left:auto;color:var(--mute);font-size:12px;font-weight:600}
  .pe-big{font:700 28px var(--font-display);letter-spacing:-.01em;margin-top:2px}
  .pe-kv{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0 6px}.pe-kv div{background:var(--bg);border-radius:12px;padding:9px 11px}.pe-kv small{display:block;color:var(--mute);font-weight:700;font-size:11.5px}.pe-kv b{font:700 15px var(--font-display);white-space:nowrap}
  .pe-sc{position:relative;height:62px;margin:6px 6px 0}.pe-sc .ln{position:absolute;left:0;right:0;top:30px;height:4px;background:var(--line);border-radius:4px}.pe-sc .band{position:absolute;top:24px;height:16px;background:var(--brand-soft);border-radius:8px}
  .pe-sc .dot{position:absolute;top:26px;width:12px;height:12px;border-radius:50%;background:#bdb2a0;transform:translateX(-50%)}.pe-sc .dot.og{background:var(--info)}.pe-sc .dot.sold{box-shadow:0 0 0 2px var(--ok)}
  .pe-sc .me{position:absolute;top:6px;transform:translateX(-50%);text-align:center;font:800 11px var(--font-text);color:var(--brand);white-space:nowrap}.pe-sc .me i{display:block;width:3px;height:40px;background:var(--brand-fill);margin:2px auto 0;border-radius:2px}
  .pe-sc .tk{position:absolute;top:44px;transform:translateX(-50%);font-size:11px;color:var(--mute);font-weight:700;white-space:nowrap}
  .pe-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--mute);font-weight:700}.pe-leg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;vertical-align:-1px}.pe-leg .g{background:#bdb2a0}.pe-leg .b{background:var(--info)}.pe-leg .r{background:var(--brand-soft);border-radius:3px}
  .pe-why{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.pe-why>span{font:700 12px var(--font-text);border-radius:99px;padding:3px 10px;background:var(--bg);border:1px solid var(--line)}
  .pe-why .p{color:var(--ok);background:var(--ok-soft);border-color:transparent}.pe-why .m{color:var(--danger);background:var(--danger-soft);border-color:transparent}
  .pe-conf{color:var(--warn);background:var(--warn-soft)!important;border-color:transparent!important}.pe-conf.hi{color:var(--ok);background:var(--ok-soft)!important}.pe-conf.lo{color:var(--danger);background:var(--danger-soft)!important}
  .pe-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.pe-acts button{min-height:40px}
  .pe-lang{display:flex;align-items:center;gap:6px;margin-top:10px}.pe-lang button{border:1px solid var(--line-strong);background:var(--surface);border-radius:8px;padding:3px 9px;font-weight:700;font-size:12px;color:var(--mute)}.pe-lang button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
  .pe-adj{display:grid;gap:6px}.pe-adj label{display:flex;align-items:center;gap:8px;font-size:14px}.pe-adj label.off{color:var(--faint)}.pe-adj .sp{flex:1}.pe-adj input[type=number]{width:62px;text-align:right;padding:5px 6px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg);color:var(--ink);font-weight:700}
  .pe-src{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line)}.pe-src:first-of-type{border-top:0;padding-top:0}
  .pe-src .ic{flex:none;width:30px;height:30px;border-radius:9px;display:grid;place-items:center;font:800 10.5px var(--font-text);color:#fff}.pe-src .ic.k{background:var(--ink);color:var(--bg)}.pe-src .ic.b{background:var(--info)}.pe-src .ic.r{background:var(--brand-fill)}
  .pe-paste{display:flex;gap:8px;margin:10px 0 4px;flex-wrap:wrap}.pe-paste input{flex:1;min-width:200px;border:1.5px dashed var(--line-strong);border-radius:11px;padding:9px 12px;background:var(--bg);color:var(--ink)}
  .pe-err{color:var(--danger);margin-top:4px}
  .pe-man{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}.pe-man label{display:grid;gap:3px;font-size:12px;font-weight:700;color:var(--mute)}.pe-man label.w{grid-column:1/-1}.pe-man input{border:1px solid var(--line-strong);border-radius:9px;padding:7px 9px;background:var(--bg);color:var(--ink)}.pe-man .pe-acts{grid-column:1/-1;margin-top:2px}
  @media(max-width:520px){.pe-man{grid-template-columns:1fr 1fr}.pe-kv{grid-template-columns:1fr 1fr}.pe-kv div:nth-child(2){display:none}.pe-big{font-size:23px}}
  .pe-tw{overflow-x:auto;margin-top:6px}.pe-t{width:100%;border-collapse:collapse;font-size:13px}.pe-t th{font:700 11px var(--font-text);text-transform:uppercase;letter-spacing:.04em;color:var(--mute);text-align:left;padding:6px 5px;border-bottom:1px solid var(--line)}
  .pe-t td{padding:7px 5px;border-bottom:1px solid var(--line);vertical-align:middle}.pe-t .n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;font-weight:700}.pe-t tr.off td:not(:last-child){color:var(--faint)}.pe-wy{font-size:11.5px}
  .pe-dom{font:700 11px var(--font-text);border-radius:6px;padding:1px 6px;background:var(--bg);color:var(--mute);white-space:nowrap}.pe-dom.og{background:var(--info-soft);color:var(--info)}
  .pe-tag{font:700 10.5px var(--font-text);border-radius:6px;padding:0 5px;background:var(--ok-soft);color:var(--ok)}
  .pe-sw{display:inline-block;width:32px!important;height:18px!important;min-height:0!important;min-width:0!important;flex:none;border-radius:99px;background:var(--ok);position:relative;vertical-align:middle;border:0;padding:0!important;cursor:pointer}.pe-sw::after{content:"";position:absolute;right:2px;top:2px;width:14px;height:14px;border-radius:50%;background:#fff}.pe-sw.off{background:var(--line-strong)}.pe-sw.off::after{right:auto;left:2px}
  .pe-del{border:0;background:none;color:var(--faint);font-size:18px;line-height:1;margin-left:6px;cursor:pointer;padding:0 2px}
  .pe-rada{display:flex;gap:12px;align-items:flex-start;background:var(--brand-soft);border-color:transparent;margin:10px 0}.pe-av{flex:none;width:34px;height:34px;border-radius:50%;background:var(--brand-fill);color:#fff;display:grid;place-items:center;font:700 13px var(--font-display)}
  .pe-r{width:794px;height:1123px;background:#fff;color:#1b1a17;padding:44px 52px;position:relative;font:400 15px/1.45 Manrope,sans-serif;overflow:hidden;box-sizing:border-box}
  .pe-r .perh{display:flex;align-items:center;gap:12px;border-bottom:2.5px solid #c8102e;padding-bottom:12px;margin-bottom:18px}.pe-r .perp{width:46px;height:46px;border-radius:50%;background:#e7dcc8 center/cover}.pe-r .perh b{display:block;font-size:16px}.pe-r .perh small{color:#6b6458;font-size:13px}
  .pe-r .perl{margin-left:auto;display:flex;align-items:center;gap:8px;font:700 16px Unbounded,sans-serif}.pe-r .perl i{width:17px;height:17px;background:#c8102e;transform:rotate(45deg);border-radius:4px;display:block}
  .pe-r h1{font:700 26px Unbounded,sans-serif;margin:0 0 4px}.pe-r .peloc{color:#6b6458;font-weight:600;margin-bottom:14px}
  .pe-r .pehero{height:230px;border-radius:14px;background:#e7dcc8 center/cover;margin-bottom:18px}
  .pe-r .pebox{border:2px solid #c8102e;border-radius:16px;padding:14px 18px;display:grid;grid-template-columns:1.2fr 1fr;gap:12px;margin-bottom:8px}.pe-r .pebox small{display:block;color:#6b6458;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.06em}.pe-r .pebox small.pet{text-transform:none;letter-spacing:0;font-weight:600;margin-top:2px}
  .pe-r .pev{font:700 28px Unbounded,sans-serif;color:#a30c25}.pe-r .pev2{font:700 22px Unbounded,sans-serif}
  .pe-r h4{font:700 13px Manrope,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#c8102e;margin:18px 0 8px}.pe-r ul{margin:0;padding-left:20px}.pe-r li{margin:3px 0;font-size:14.5px;line-height:1.45}.pe-r p{margin:0;font-size:14.5px;line-height:1.5}
  .pe-r .pe-sc .ln{background:#e7dcc8}.pe-r .pe-sc .band{background:#fbe7e6}.pe-r .pe-sc .dot.og{background:#1f55ad}.pe-r .pe-sc .me{color:#a30c25}.pe-r .pe-sc .me i{background:#c8102e}.pe-r .pe-sc .tk{color:#6b6458}
  .pe-r table{width:100%;border-collapse:collapse;font-size:13.5px}.pe-r th{font:700 11px Manrope,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#6b6458;text-align:left;padding:6px;border-bottom:1px solid #e7dcc8}.pe-r td{text-align:left;font-size:13.5px;padding:8px 6px;border-bottom:1px solid #efe6d6}.pe-r .pen{text-align:right;font-weight:700;white-space:nowrap}.pe-r .pesd{font-style:normal;font-size:11px;color:#007240;font-weight:700}
  .pe-r .pesc{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.pe-r .pesc div{border:1px solid #e7dcc8;border-radius:12px;padding:10px 12px;font-size:13px}.pe-r .pesc div.peon{border-color:#c8102e;background:#fdf3f2}.pe-r .pesc small{display:block;color:#6b6458;font-weight:700}.pe-r .pesc b{font:700 18px Unbounded,sans-serif;display:block;margin:2px 0}
  .pe-r .pecta2{font-size:13.5px;line-height:1.45;display:flex;gap:16px;align-items:center;border:1px solid #e7dcc8;border-radius:14px;padding:12px 14px;margin-top:16px}.pe-r .pecta2 b{font:700 16px Unbounded,sans-serif}.pe-r .peqr{width:96px;height:96px;flex:none}.pe-r .peqr img,.pe-r .peqr canvas,.pe-r .peqr svg{width:96px;height:96px}.pe-r .peu{color:#6b6458;font-size:12px}
  .pe-r .peft{position:absolute;left:52px;right:52px;bottom:30px;border-top:1px solid #e7dcc8;padding-top:9px;font-size:11.5px;color:#6b6458}.pe-r .peft b{color:#1b1a17}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);

  window.OGPE = { init: (ctx) => { X = ctx; }, tab, nudge, calc, reportHtml, has: (p) => !!(p && p.price_est && p.price_est.res), cur: () => X && X.cur() };
})();
