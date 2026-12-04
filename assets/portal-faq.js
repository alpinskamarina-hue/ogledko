// Портал: частые вопросы покупателя (блок FAQ на главной) и ориентиры по городам.
// Тот же файл читает tools/lang/build.mjs и пишет FAQPage JSON-LD в <head> для /, /ru/, /en/ — после правок пересобрать.
(function (g) {
  const FAQ = {
    bg: [
      ['Може ли чужденец да купи имот в България?', 'Да. Апартамент или къща в сграда може да купи всеки чужденец. Граждани на ЕС могат да купуват и земя. Ако не сте от ЕС и искате къща с двор, обикновено купувате чрез българска фирма (ЕООД), която се регистрира за няколко дни.'],
      ['Колко струва покупката над цената?', 'Обикновено 3–4% от цената: местен данък 2–3% (според общината), нотариална такса до около 1%, вписване 0,1% и превод около €300. Ако брокерът взима комисионна от купувача, тя е обикновено 2–3%. Огледко показва крайната цена до всеки имот.'],
      ['Трябва ли да идвам в България?', 'Не задължително. Огледът може да е по видео, а сделката да подпише ваш пълномощник с нотариално заверено пълномощно (за чужбина с апостил).'],
      ['Колко струва порталът за мен?', 'Нищо. Търсенето, Рада и заявките са безплатни за купувачи и наематели. Плащат брокерите, които ползват Огледко Pro.'],
      ['Какви са годишните разходи за жилище?', 'Данък сгради и такса смет, общо обикновено няколко стотин евро годишно. В курортни комплекси се добавя такса поддръжка, често €8–15 на м² годишно. Рада ще сметне за конкретен имот.'],
      ['Дава ли покупката право на пребиваване?', 'Само покупката на жилище не дава право на пребиваване. Основания са работа, бизнес, пенсия или учене. За граждани на ЕС е достатъчна регистрация.']
    ],
    ru: [
      ['Может ли иностранец купить недвижимость в Болгарии?', 'Да. Квартиру или дом в многоквартирном здании может купить любой иностранец. Граждане ЕС могут покупать и землю. Если вы не из ЕС и хотите дом с участком, обычно покупают через болгарскую фирму (ЕООД), её регистрируют за несколько дней.'],
      ['Сколько стоит покупка сверх цены?', 'Обычно 3–4% от цены: местный налог 2–3% (зависит от общины), нотариус примерно до 1%, регистрация 0,1% и перевод около €300. Если брокер берёт комиссию с покупателя, обычно это 2–3%. Огледко показывает итоговую цену у каждого объекта.'],
      ['Нужно ли приезжать в Болгарию?', 'Не обязательно. Показ можно провести по видео, а сделку подпишет ваш представитель по нотариальной доверенности (из-за границы с апостилем).'],
      ['Сколько стоит портал для меня?', 'Ничего. Поиск, Рада и заявки бесплатны для покупателей и арендаторов. Платят брокеры, которые работают в Огледко Pro.'],
      ['Какие расходы на жильё каждый год?', 'Налог на недвижимость и сбор за мусор, обычно вместе несколько сотен евро в год. В курортных комплексах добавляется плата за обслуживание, часто €8–15 за м² в год. Рада посчитает для конкретного объекта.'],
      ['Даёт ли покупка право на ВНЖ?', 'Сама покупка жилья ВНЖ не даёт. Основания: работа, бизнес, пенсия или учёба. Гражданам ЕС достаточно регистрации.']
    ],
    en: [
      ['Can a foreigner buy property in Bulgaria?', 'Yes. Any foreigner can buy an apartment or a house in a building. EU citizens can also buy land. If you are not from the EU and want a house with a garden, you usually buy through a Bulgarian company (EOOD), which takes a few days to set up.'],
      ['How much does buying cost on top of the price?', 'Usually 3–4% of the price: local tax of 2–3% (depends on the municipality), notary fee up to about 1%, registration 0.1% and translation around €300. If the agent charges the buyer a commission, it is usually 2–3%. Ogledko shows the total price next to every home.'],
      ['Do I need to come to Bulgaria?', 'Not necessarily. The viewing can be by video, and a representative can sign for you with a notarised power of attorney (with an apostille if signed abroad).'],
      ['What does the portal cost me?', 'Nothing. Search, Rada and requests are free for buyers and tenants. Agents who use Ogledko Pro pay for it.'],
      ['What are the yearly costs of a home?', 'Building tax and waste fee, together usually a few hundred euros a year. Resort complexes add a maintenance fee, often €8–15 per m² a year. Rada can work it out for a specific home.'],
      ['Does buying give me residence?', 'Buying a home alone does not give residence. The grounds are work, business, a pension or study. EU citizens only need to register.']
    ]
  };
  // Ориентир цены за м² (продажа, типичная квартира) и расстояния. Варна, Бургас, София, Пловдив: imotitrend.com, II кв. 2026.
  // Курорты: середина диапазона apartamenti.bg на 2026. air: ближайший аэропорт, км; sea: true — море в городе.
  const CITY = {
    'Варна': { m2: 1750, air: ['Варна', 9], sea: true },
    'Бургас': { m2: 1520, air: ['Бургас', 10], sea: true },
    'Слънчев бряг': { m2: 1100, air: ['Бургас', 30], sea: true },
    'София': { m2: 2450, air: ['София', 10], sea: false },
    'Пловдив': { m2: 1680, air: ['Пловдив', 12], sea: false },
    'Созопол': { m2: 1750, air: ['Бургас', 40], sea: true },
    'Несебър': { m2: 1550, air: ['Бургас', 35], sea: true }
  };
  g.OG_PFAQ = FAQ; g.OG_PCITY = CITY;
  g.OG_FAQ_LD = lang => JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang,
    mainEntity: FAQ[lang].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
})(typeof window !== 'undefined' ? window : globalThis);
