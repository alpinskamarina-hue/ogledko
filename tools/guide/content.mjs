// Текст PDF-гида «Как купить жильё в Болгарии» (BG/RU/EN). Общая информация, не юридическая консультация.
// Факты те же, что у Рады (BUY_FACTS в функции telegram) и в FAQ портала (assets/portal-faq.js).
export const G = {
  bg: {
    file: 'ogledko-kak-da-kupite-imot-v-balgaria-2026.pdf',
    title: 'Как да купите жилище в България', sub: 'Наръчник за купувачи от чужбина · 2026',
    intro: 'Кратко и по същество: кой може да купи, колко струва сделката, какви документи трябват и как да купите от разстояние. Обща информация, не правен съвет. За конкретна сделка питайте нотариус или адвокат.',
    who: ['Кой може да купи', [
      ['Апартамент, студио, мезонет', 'Всеки чужденец, на свое име.'],
      ['Земя (къща с двор, парцел)', 'Граждани на ЕС — на свое име. Останалите обикновено купуват чрез българска фирма (ЕООД), регистрирана за няколко дни до две седмици.'],
      ['Право на пребиваване', 'Само покупката на имот не го дава. Основания са работа, бизнес, пенсия или учене. Гражданите на ЕС се регистрират.']]],
    steps: ['Стъпките на сделката', [
      ['Оглед', 'На място или по видео във WhatsApp/Viber.'],
      ['Капаро', 'Резервира имота, обикновено €1 000–5 000, с кратък договор за капаро.'],
      ['Предварителен договор', 'Цена, срокове, кой какво плаща. Обикновено 10% от цената.'],
      ['Проверка на имота', 'Нотариален акт, тежести в Имотния регистър, данъчна оценка, задължения. За ново строителство — Акт 16.'],
      ['Нотариален акт', 'Подписва се при нотариус с заклет преводач, ако не говорите български. Плащане по банков път.'],
      ['Вписване', 'Нотариусът вписва акта в Имотния регистър. Вие сте собственик.']]],
    costs: ['Колко струва над цената', 'Пример за жилище за €100 000', [
      ['Местен данък (2–3% според общината)', '≈ €2 500'], ['Нотариус и вписване (≈ 1%)', '≈ €1 000'], ['Превод и пълномощно', '≈ €300'], ['Общо над цената', '≈ €3 800 (3,5–4,5%)']],
      'Комисионата на брокера е отделно: обикновено 2–3%, често я плаща купувачът. Питайте преди огледа.'],
    docs: ['Документи', ['Паспорт', 'ЛНЧ (личен номер на чужденец), ако няма — издава се в хода на сделката', 'Банкова сметка в България (препоръчително)', 'Заклет преводач при нотариуса', 'Пълномощно с апостил, ако купувате от разстояние']],
    remote: ['Покупка от разстояние', ['Оглед по видео с брокера', 'Предварителният договор се подписва от разстояние, капарото се превежда по банков път', 'Пълномощно при нотариус или в консулство във вашата страна, с апостил и превод', 'Пълномощникът подписва нотариалния акт, вие получавате копие']],
    year: ['Годишни разходи', ['Данък сгради и такса смет: обикновено €100–300 годишно за апартамент', 'В курортни комплекси: такса поддръжка, често €8–15 на м² годишно', 'Ток, вода, интернет — по сметки']],
    check: ['Чеклист преди капарото', ['Продавачът е собственикът по нотариалния акт', 'Няма ипотеки и възбрани (справка в Имотния регистър)', 'Няма дългове за данък и такса смет', 'Площта и етажът съвпадат с документите', 'При ново строителство: Акт 16 или ясни срокове и плащане на етапи', 'Таксата поддръжка е записана писмено']],
    us: ['Огледко помага', 'Търсете с думи на ogledko.app: Рада подбира имоти и показва цената с всички разходи. Ако няма подходящо, оставете запитване и до трима брокери ще ви пратят варианти.'],
    foot: 'Огледко · ogledko.app · Обща информация, не правен съвет. Актуално към декември 2026.'
  },
  ru: {
    file: 'ogledko-kak-kupit-zhile-v-bolgarii-2026.pdf',
    title: 'Как купить жильё в Болгарии', sub: 'Гид для покупателей из-за рубежа · 2026',
    intro: 'Коротко и по делу: кто может купить, сколько стоит сделка, какие документы нужны и как купить на расстоянии. Это общая информация, не юридическая консультация. По конкретной сделке спрашивайте нотариуса или юриста.',
    who: ['Кто может купить', [
      ['Квартира, студия, мезонет', 'Любой иностранец, на своё имя.'],
      ['Земля (дом с участком, участок)', 'Граждане ЕС — на своё имя. Остальные обычно покупают через болгарскую фирму (ЕООД), её регистрируют от нескольких дней до двух недель.'],
      ['ВНЖ', 'Сама покупка жилья его не даёт. Основания: работа, бизнес, пенсия или учёба. Граждане ЕС регистрируются.']]],
    steps: ['Шаги сделки', [
      ['Показ', 'Лично или по видео в WhatsApp/Viber.'],
      ['Задаток', 'Бронирует объект, обычно €1 000–5 000, по короткому договору задатка.'],
      ['Предварительный договор', 'Цена, сроки, кто что платит. Обычно 10% от цены.'],
      ['Проверка объекта', 'Нотариальный акт, обременения в Имущественном реестре, налоговая оценка, долги. Для новостройки — Акт 16.'],
      ['Нотариальный акт', 'Подписывается у нотариуса с присяжным переводчиком, если вы не говорите по-болгарски. Оплата банковским переводом.'],
      ['Регистрация', 'Нотариус вносит акт в Имущественный реестр. Вы собственник.']]],
    costs: ['Сколько стоит сверх цены', 'Пример для жилья за €100 000', [
      ['Местный налог (2–3% в зависимости от общины)', '≈ €2 500'], ['Нотариус и регистрация (≈ 1%)', '≈ €1 000'], ['Перевод и доверенность', '≈ €300'], ['Итого сверх цены', '≈ €3 800 (3,5–4,5%)']],
      'Комиссия брокера отдельно: обычно 2–3%, часто её платит покупатель. Уточняйте до показа.'],
    docs: ['Документы', ['Паспорт', 'ЛНЧ (личный номер иностранца); если его нет, его выдают в ходе сделки', 'Банковский счёт в Болгарии (желательно)', 'Присяжный переводчик у нотариуса', 'Доверенность с апостилем, если покупаете на расстоянии']],
    remote: ['Покупка на расстоянии', ['Показ по видео с брокером', 'Предварительный договор подписывают на расстоянии, задаток переводят банковским переводом', 'Доверенность у нотариуса или в консульстве в вашей стране, с апостилем и переводом', 'Представитель подписывает нотариальный акт, вы получаете копию']],
    year: ['Расходы каждый год', ['Налог на недвижимость и сбор за мусор: обычно €100–300 в год за квартиру', 'В курортных комплексах: плата за обслуживание, часто €8–15 за м² в год', 'Свет, вода, интернет — по счетам']],
    check: ['Чек-лист перед задатком', ['Продавец — собственник по нотариальному акту', 'Нет ипотек и арестов (справка в Имущественном реестре)', 'Нет долгов по налогу и сбору за мусор', 'Площадь и этаж совпадают с документами', 'Для новостройки: Акт 16 или понятные сроки и оплата по этапам', 'Плата за обслуживание записана в договоре']],
    us: ['Огледко поможет', 'Ищите словами на ogledko.app: Рада подбирает объекты и показывает цену со всеми расходами. Если подходящего нет, оставьте запрос, и до трёх брокеров пришлют варианты.'],
    foot: 'Огледко · ogledko.app · Общая информация, не юридическая консультация. Актуально на декабрь 2026.'
  },
  en: {
    file: 'ogledko-how-to-buy-a-home-in-bulgaria-2026.pdf',
    title: 'How to buy a home in Bulgaria', sub: 'A guide for buyers from abroad · 2026',
    intro: 'Short and practical: who can buy, what the purchase costs, which documents you need and how to buy from a distance. General information, not legal advice. For a specific deal, ask a notary or a lawyer.',
    who: ['Who can buy', [
      ['Apartment, studio, maisonette', 'Any foreigner, in their own name.'],
      ['Land (house with a garden, plot)', 'EU citizens in their own name. Others usually buy through a Bulgarian company (EOOD), set up in a few days to two weeks.'],
      ['Residence', 'Buying a home alone does not give residence. The grounds are work, business, a pension or study. EU citizens register.']]],
    steps: ['Steps of the purchase', [
      ['Viewing', 'In person or by video on WhatsApp/Viber.'],
      ['Reservation deposit', 'Reserves the home, usually €1,000–5,000, with a short deposit agreement.'],
      ['Preliminary contract', 'Price, dates, who pays what. Usually 10% of the price.'],
      ['Checks', 'Title deed, encumbrances in the Property Register, tax valuation, debts. For a new build, Act 16.'],
      ['Notary deed', 'Signed at a notary with a sworn translator if you do not speak Bulgarian. Payment by bank transfer.'],
      ['Registration', 'The notary registers the deed in the Property Register. You are the owner.']]],
    costs: ['What it costs on top of the price', 'Example for a €100,000 home', [
      ['Local tax (2–3% by municipality)', '≈ €2,500'], ['Notary and registration (≈ 1%)', '≈ €1,000'], ['Translation and power of attorney', '≈ €300'], ['Total on top of the price', '≈ €3,800 (3.5–4.5%)']],
      'The agent’s commission is separate: usually 2–3%, often paid by the buyer. Ask before the viewing.'],
    docs: ['Documents', ['Passport', 'LNCh (personal number for foreigners); if you have none, it is issued during the purchase', 'A Bulgarian bank account (recommended)', 'A sworn translator at the notary', 'A power of attorney with an apostille if you buy remotely']],
    remote: ['Buying from a distance', ['Video viewing with the agent', 'The preliminary contract is signed remotely and the deposit is paid by bank transfer', 'A power of attorney at a notary or consulate in your country, with an apostille and translation', 'Your representative signs the notary deed and you get a copy']],
    year: ['Yearly costs', ['Building tax and waste fee: usually €100–300 a year for an apartment', 'In resort complexes: a maintenance fee, often €8–15 per m² a year', 'Electricity, water, internet by bills']],
    check: ['Checklist before the deposit', ['The seller is the owner on the title deed', 'No mortgages or seizures (Property Register check)', 'No unpaid building tax or waste fee', 'Area and floor match the documents', 'For a new build: Act 16, or clear dates and staged payments', 'The maintenance fee is written in the contract']],
    us: ['How Ogledko helps', 'Search in plain words on ogledko.app: Rada picks homes and shows the price with all costs. If nothing fits, leave a request and up to three agents will send you options.'],
    foot: 'Ogledko · ogledko.app · General information, not legal advice. Up to date as of December 2026.'
  }
};
