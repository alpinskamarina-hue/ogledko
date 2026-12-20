/* Огледко — услуги агентства для блока «С какво помагаме» на ogledko.app/a/<slug>/.
   База: 24 услуги в 4 групи, у каждой иконка «Шев» и текст BG/RU/EN.
   Агентство выбирает до 9 плиток (agencies.svc jsonb), может переписать текст любой
   и добавить свою (k = 'own-…') с иконкой из набора OGSVC.PICK.
   Элемент svc: {k, i?, t?, d?, tr?:{src:'t\nd', bg:[t,d], ru:[t,d], en:[t,d]}}.
   t/d пусты → текст из базы; tr действует, только пока tr.src совпадает с t+'\n'+d.
   Старый формат agencies.services (8 ключей) читается через OGSVC.from(). */
(function () {
  const x = (cx, cy, s = 1.5) => `M${cx - s} ${cy - s}l${2 * s} ${2 * s}M${cx + s} ${cy - s}l${-2 * s} ${2 * s}`;
  const rh = (cx, cy, r) => `M${cx} ${cy - r}l${r} ${r}-${r} ${r}-${r}-${r}z`;
  const P = (d, cls, at = '') => `<path${cls ? ` class="${cls}"` : ''}${at} d="${d}"/>`;
  const A = d => P(d, 'a', ' stroke="#c8102e"');
  const S = d => P(d, 'a s', ' stroke="#c8102e" stroke-dasharray="1.1 3.5"');
  const M = d => P(d);

  const ICON = {
    value: M('M4 12.5V4h8.5l7.5 7.5-8.5 8.5z') + A(x(8.5, 8.5, 1.3)),
    video: M('M3.5 7h11v10h-11zM14.5 10.5l6-3.5v10l-6-3.5') + A(rh(9, 12, 2.2)),
    lang: M('M3.5 4.5h10v7h-5l-3 3v-3h-2zM16 9.5h4.5v7H19v2.5l-3-2.5h-2.5v-2') + A(x(8.5, 8, 1.2)),
    passport: M('M6 3h12v18H6zM9 17.5h6') + A(rh(12, 10, 2.8)),
    firm: M('M3.5 8h17v12h-17zM9 8V5h6v3M3.5 13.5h17') + A(x(12, 13.5, 1.2)),
    law: M('M12 4v16M8 20.5h8M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z') + A(rh(12, 4.6, 1.6)),
    tools: M('M14.5 4.5a4 4 0 00-4.7 5.3L4 15.6 8.4 20l5.8-5.8a4 4 0 005.3-4.7l-2.6 2.6-2.8-.8-.8-2.8z') + A(x(7.2, 16.8, 1)),
    sofa: M('M5 11V8a2 2 0 012-2h10a2 2 0 012 2v3M3 11.5h3.5v3.5h11v-3.5H21v6.5H3zM5 18v2.5M19 18v2.5') + A(x(12, 9, 1.2)),
    plug: M('M9 3.5v4M15 3.5v4M6.5 7.5h11v3a5.5 5.5 0 01-11 0zM12 16v4.5') + A(x(12, 11, 1.1)),
    broom: M('M15.5 3l-4 8.5M6.5 12l8 3.5-2 5.5H5z') + S('M8.5 16l-1 5M11.5 17l-1 4'),
    truck: M('M3 6h11v10.5H3zM14 9.5h4l3 3.5v3.5h-7') + A(rh(6.5, 18.3, 1.7) + rh(17.5, 18.3, 1.7)),
    bed: M('M3 5.5v15M3 13h18v7.5M3 17h18') + A(rh(7.5, 10, 1.8)),
    tax: M('M5.5 3h13v18l-2.2-1.5-2.2 1.5-2.1-1.5-2.2 1.5-2.1-1.5-2.2 1.5zM9 8h6M9 11.5h6') + A(x(12, 15.5, 1.3)),
    boat: M('M3 15.5h18l-2.5 4.5h-13zM12 3.5v12M12 4.5l6 9H12') + A(x(8.5, 11, 1.2)),
    shield: M('M12 3l7.5 3v5.5c0 4.6-3.2 7.9-7.5 9.5-4.3-1.6-7.5-4.9-7.5-9.5V6z') + A(rh(12, 11.6, 2.6)),
  };

  // [ключ, иконка, BG [название, описание], RU, EN]
  const GROUPS = [
    [['Продажба и наем', 'Продажа и аренда', 'Sales and rentals'], [
      ['sale', 'deal', ['Продажба', 'Оценка, снимки и описание, показваме имота на купувачи от България и чужбина.'], ['Продажа', 'Оценка, фото и описание, показываем объект покупателям из Болгарии и из-за рубежа.'], ['Selling', 'Valuation, photos and description; we show your home to buyers in Bulgaria and abroad.']],
      ['rent', 'key', ['Наеми', 'Дългосрочен наем: проверка на наемателя, договор, предаване с опис.'], ['Аренда', 'Долгосрочная аренда: проверка арендатора, договор, передача по описи.'], ['Renting', 'Long-term rental: tenant checks, contract, handover with an inventory.']],
      ['short', 'bed', ['Краткосрочен наем', 'Отдаваме по дни: календар, гости, почистване и отзиви.'], ['Посуточная аренда', 'Сдаём по дням: календарь, гости, уборка и отзывы.'], ['Short-term rental', 'Rent by the night: calendar, guests, cleaning and reviews.']],
      ['manage', 'cal', ['Управление на наем', 'Намираме наематели, събираме наема, решаваме ежедневните въпроси.'], ['Управление арендой', 'Ищем жильцов, собираем оплату, решаем бытовые вопросы.'], ['Rental management', 'We find tenants, collect the rent and handle everyday issues.']],
      ['novo', 'home', ['Ново строителство', 'Апартаменти от строителя на неговата цена, контрол на плащанията по акт 14/15/16.'], ['Новостройки', 'Квартиры от застройщика по его цене, контроль платежей по актам 14/15/16.'], ['New builds', 'Flats from developers at their price, payments by acts 14/15/16 under control.']],
      ['invest', 'stat', ['Инвестиции', 'Имоти за отдаване и препродажба: доходност и рискове.'], ['Инвестиции', 'Объекты под аренду и перепродажу: доходность и риски.'], ['Investment', 'Homes to rent out or resell: yield and risks.']],
      ['value', 'value', ['Оценка на имота', 'Казваме реалната цена по сделките в района, а не по обявите.'], ['Оценка объекта', 'Скажем реальную цену по сделкам района, а не по объявлениям.'], ['Valuation', 'The real price from deals in the area, not from listings.']],
      ['photo', 'camera', ['Снимки и видео', 'Снимаме и описваме имота, за да го забележат от първия поглед.'], ['Фото и видео', 'Съёмка и описание, чтобы объект заметили с первого взгляда.'], ['Photo and video', 'Photos and a description that make your home stand out.']],
    ]],
    [['За чужденци', 'Для иностранцев', 'For foreigners'], [
      ['foreign', 'globe', ['За чужденци', 'Покупка от разстояние: видео оглед, пълномощно, преводач, документи, сметки.'], ['Для иностранцев', 'Покупка удалённо: видеопоказ, доверенность, переводчик, документы, счета.'], ['For foreigners', 'Buy remotely: video viewing, power of attorney, translator, documents, utilities.']],
      ['video', 'video', ['Видео оглед', 'Показваме имота по видеовръзка, ако още не сте в България.'], ['Видеопоказ', 'Покажем объект по видеосвязи, если вы ещё не в Болгарии.'], ['Video viewing', 'We show the home on a video call if you are not in Bulgaria yet.']],
      ['poa', 'edit', ['Сделка с пълномощно', 'Купувате, докато сте у дома: нотариус, превод, подаване.'], ['Сделка по доверенности', 'Оформим покупку, пока вы дома: нотариус, перевод, подача.'], ['Power of attorney', 'Buy while you stay at home: notary, translation, filing.']],
      ['lang', 'lang', ['Преводач', 'Наш преводач на огледа, при нотариуса и в банката.'], ['Переводчик', 'Свой переводчик на показе, у нотариуса и в банке.'], ['Translator', 'Our translator at the viewing, the notary and the bank.']],
      ['vnzh', 'passport', ['Пребиваване в България', 'Подсказваме пътя до разрешение за пребиваване и готвим документите.'], ['ВНЖ в Болгарии', 'Подскажем путь к виду на жительство и подготовим документы.'], ['Residence permit', 'We explain the way to a residence permit and prepare the papers.']],
      ['firm', 'firm', ['Регистрация на фирма', 'Регистрираме ЕООД за покупка или отдаване под наем.'], ['Регистрация фирмы', 'Откроем ЕООД для покупки или сдачи в аренду.'], ['Company setup', 'We register an EOOD to buy or rent out property.']],
      ['bank', 'card', ['Банкова сметка', 'Помагаме да откриете сметка и да преведете парите без проблеми.'], ['Счёт в банке', 'Поможем открыть счёт и перевести деньги без проблем.'], ['Bank account', 'Help to open an account and transfer the money smoothly.']],
    ]],
    [['Документи и пари', 'Документы и деньги', 'Documents and money'], [
      ['docs', 'doc', ['Проверка на документи', 'Нотариален акт, тежести, скица, акт 16: преди капарото.'], ['Проверка документов', 'Нотариальный акт, обременения, схема, акт 16 — до задатка.'], ['Document checks', 'Title deed, encumbrances, plans, act 16: before the deposit.']],
      ['credit', 'coin', ['Кредит', 'Помагаме с ипотечен кредит и банките.'], ['Кредит', 'Помогаем с ипотекой и банками.'], ['Mortgage', 'Help with a mortgage and the banks.']],
      ['law', 'law', ['Юрист', 'Наш юрист проверява договора и идва при нотариуса.'], ['Юрист', 'Свой юрист проверит договор и будет у нотариуса.'], ['Lawyer', 'Our lawyer checks the contract and comes to the notary.']],
      ['tax', 'tax', ['Данъци и такси', 'Предварително смятаме данъка, нотариуса и годишните плащания.'], ['Налоги и сборы', 'Заранее посчитаем налог, нотариуса и ежегодные платежи.'], ['Taxes and fees', 'We work out the tax, notary fees and yearly costs in advance.']],
      ['ins', 'shield', ['Застраховка', 'Застраховаме жилището срещу пожар, вода и кражба.'], ['Страховка', 'Страхуем жильё от пожара, воды и краж.'], ['Insurance', 'We insure the home against fire, water and theft.']],
    ]],
    [['След покупката', 'После покупки', 'After the purchase'], [
      ['util', 'plug', ['Сметки и битови услуги', 'Прехвърляме тока, водата, интернета и такса смет.'], ['Коммунальные счета', 'Переоформим свет, воду, интернет и вывоз мусора.'], ['Utilities', 'We transfer electricity, water, internet and waste fees.']],
      ['renov', 'tools', ['Ремонт', 'Майстори, оферта и контрол на ремонта, докато сте далеч.'], ['Ремонт', 'Бригады, смета и контроль ремонта, пока вы далеко.'], ['Renovation', 'Builders, a quote and supervision while you are away.']],
      ['furn', 'sofa', ['Обзавеждане', 'Обзавеждаме жилището за живеене или за наем.'], ['Мебель и обустройство', 'Обставим квартиру для жизни или под аренду.'], ['Furnishing', 'We furnish the home to live in or to rent out.']],
      ['clean', 'broom', ['Почистване', 'Преди продажба, след ремонт и между гостите.'], ['Уборка', 'Перед продажей, после ремонта и между гостями.'], ['Cleaning', 'Before a sale, after renovation and between guests.']],
      ['move', 'truck', ['Преместване', 'Пренасяме багажа и ви посрещаме на летището.'], ['Переезд', 'Перевезём вещи и встретим в аэропорту.'], ['Moving', 'We move your things and meet you at the airport.']],
    ]],
  ];
  const BY = {};
  for (const [, items] of GROUPS) for (const r of items) BY[r[0]] = r;
  const LI = { bg: 2, ru: 3, en: 4 };
  const L = l => (l === 'ru' || l === 'en') ? l : 'bg';

  // иконки для своей услуги: все из базы + общие из набора «Шев»
  const PICK = ['boat', 'sea', 'home', 'key', 'deal', 'value', 'globe', 'lang', 'video', 'passport', 'firm', 'law', 'tools', 'sofa', 'plug', 'broom', 'truck', 'bed', 'tax', 'doc',
    'coin', 'card', 'camera', 'stat', 'cal', 'chat', 'phone', 'star', 'park', 'school', 'med', 'shop', 'bus', 'pin', 'shield', 'ai', 'user', 'clock', 'bolt', 'edit'];
  const MAX = 9, TMAX = 32, DMAX = 120;

  function svg(n, size = 24) {
    if (ICON[n]) return `<svg class="ogi" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON[n]}</svg>`;
    const O = window.OGI; if (O && O.list[n]) return O.svg(n, { size });
    return O ? O.svg('check', { size }) : '';
  }
  // svc из agencies: новый формат svc, иначе старый services
  function from(a) {
    if (Array.isArray(a && a.svc)) return a.svc.filter(s => s && s.k && (BY[s.k] || /^own-/.test(s.k))).slice(0, MAX);
    return ((a && a.services) || []).filter(k => BY[k]).slice(0, MAX).map(k => ({ k }));
  }
  const isOwn = s => /^own-/.test(s.k);
  const src = s => (s.t || '') + '\n' + (s.d || '');
  // текст плитки на языке lg: перевод → свой текст → база
  function view(s, lg) {
    const b = BY[s.k], l = L(lg), icon = s.i || (b ? b[1] : 'check');
    if (s.t || s.d) {
      const tr = s.tr && s.tr.src === src(s) && Array.isArray(s.tr[l]) ? s.tr[l] : null;
      const base = b ? b[LI[l]] : ['', ''];
      return { k: s.k, icon, t: (tr && tr[0]) || s.t || base[0], d: (tr && tr[1]) || s.d || base[1], own: isOwn(s), edited: !isOwn(s) };
    }
    if (!b) return null;
    return { k: s.k, icon, t: b[LI[l]][0], d: b[LI[l]][1], own: false, edited: false };
  }
  const groups = lg => GROUPS.map(([g, items]) => ({ name: g[LI[L(lg)] - 2], items: items.map(r => ({ k: r[0], icon: r[1], t: r[LI[L(lg)]][0], d: r[LI[L(lg)]][1] })) }));
  const base = (k, lg) => { const b = BY[k]; return b ? { k, icon: b[1], t: b[LI[L(lg)]][0], d: b[LI[L(lg)]][1] } : null; };

  window.OGSVC = { svg, from, view, groups, base, src, isOwn, PICK, MAX, TMAX, DMAX, icons: ICON, all: BY };
})();
