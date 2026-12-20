/* Огледко — свои поля для каждого типа недвижимости (Pro, Owner, живая ссылка, PDF, портал).
   Общие поля остаются колонками properties (rooms, area, floor, construction, furniture, house_floors),
   особые поля типа лежат в properties.attrs (jsonb, 087_property_attrs.sql). Значения хранятся по-болгарски
   (как и всё остальное: фид alo.bg, подбор клиентов), подписи RU/EN даёт словарь ниже.
   Сельхоз земля: площадь вводится в декарах, в area хранится м² (как ждёт alo.bg).
   OGT.form(p, pre) → HTML полей типа; OGT.read(pre, type) → {rooms, area, ..., attrs};
   OGT.rows(p, lg) → [[подпись, значение]]; OGT.key(p, lg) → 3 главных; OGT.unit(p, lg) → «1 950 €/м²»;
   OGT.pills(p, lg) → особенности; OGT.photoRooms(type) → что снять; OGT.t(bg, lg) → перевод. */
(function () {
  const TYPES = ['Апартамент', 'Студио', 'Мезонет', 'Къща', 'Парцел', 'Земеделска земя', 'Офис', 'Магазин', 'Гараж', 'Паркомясто'];
  const FLAT = ['Апартамент', 'Студио', 'Мезонет'], RES = [...FLAT, 'Къща'], COM = ['Офис', 'Магазин'], PARK = ['Гараж', 'Паркомясто'];
  const LAND = ['Парцел', 'Земеделска земя'];
  const GROUPS = [['Жилищни', RES], ['Земя', LAND], ['Търговски', COM], ['Паркиране', PARK]];
  const isIn = (t, l) => l.includes(t);
  const on = (...ls) => Object.fromEntries(ls.flat().map(t => [t, 'o']));
  const rq = (...ls) => Object.fromEntries(ls.flat().map(t => [t, 'r']));

  /* словарь: болгарский → [русский, английский] */
  const W = {
    'Жилищни': ['Жилые', 'Residential'], 'Земя': ['Земля', 'Land'], 'Търговски': ['Коммерция', 'Commercial'], 'Паркиране': ['Парковка', 'Parking'],
    'Апартамент': ['Квартира', 'Apartment'], 'Студио': ['Студия', 'Studio'], 'Мезонет': ['Мезонет', 'Maisonette'], 'Къща': ['Дом', 'House'],
    'Парцел': ['Участок', 'Plot'], 'Земеделска земя': ['Сельхоз земля', 'Farmland'], 'Офис': ['Офис', 'Office'], 'Магазин': ['Магазин', 'Shop'],
    'Гараж': ['Гараж', 'Garage'], 'Паркомясто': ['Паркоместо', 'Parking space'],
    'Основни': ['Основное', 'Main'], 'Сграда': ['Здание', 'Building'], 'Състояние': ['Состояние', 'Condition'], 'Комуникации': ['Коммуникации', 'Utilities'],
    'Застрояване': ['Застройка', 'Building rules'], 'Доход': ['Доход', 'Income'],
    'Стаи': ['Комнаты', 'Rooms'], 'Помещения': ['Помещения', 'Rooms'], 'Спални': ['Спальни', 'Bedrooms'], 'Бани и тоалетни': ['Санузлы', 'Bathrooms'],
    'Площ, м²': ['Площадь, м²', 'Area, m²'], 'РЗП, м²': ['Застроенная площадь, м²', 'Built area, m²'], 'Двор, м²': ['Двор, м²', 'Yard, m²'],
    'Площ на парцела, м²': ['Площадь участка, м²', 'Plot area, m²'], 'Площ, декари': ['Площадь, декаров', 'Area, decares'],
    'Етаж': ['Этаж', 'Floor'], 'Етаж / от общо': ['Этаж / всего этажей', 'Floor / of total'], 'Етажност': ['Этажность', 'Floors'],
    'Ниво': ['Уровень', 'Level'], 'Вид': ['Вид', 'Kind'], 'Вид земя': ['Вид земли', 'Land type'], 'Категория': ['Категория', 'Category'],
    'Подходящ за': ['Подходит для', 'Suitable for'], 'Строителство': ['Строительство', 'Construction'], 'Конструкция': ['Конструкция', 'Structure'],
    'Година на строителство': ['Год постройки', 'Year built'], 'Етап': ['Стадия', 'Stage'], 'Вид сграда': ['Вид здания', 'Building type'],
    'Такса поддръжка, €/мес': ['Такса поддержки, €/мес', 'Maintenance fee, €/month'], 'Обзавеждане': ['Мебель', 'Furnishing'],
    'Отопление': ['Отопление', 'Heating'], 'Изложение': ['Экспозиция', 'Exposure'], 'Тераса, мазе, таван': ['Терраса, мазе, чердак', 'Terrace, cellar, attic'],
    'Има наблизо': ['Есть рядом', 'Available'], 'Достъп': ['Подъезд', 'Access road'], 'Особености': ['Особенности', 'Features'],
    'Регулация': ['Регуляция', 'Zoning'], 'Предназначение': ['Назначение', 'Intended use'], 'Лице към улица, м': ['Лицо к улице, м', 'Street frontage, m'],
    'Кинт': ['Кинт', 'Floor area ratio'], 'Плътност, %': ['Плотность застройки, %', 'Site coverage, %'], 'Височина до, м': ['Высота до, м', 'Height limit, m'],
    'Документи за строеж': ['Документы на стройку', 'Building documents'], 'Терен': ['Рельеф', 'Terrain'], 'За обезщетение': ['За обезщетение', 'For compensation'],
    'Отдаден, наем €/мес': ['Сдан, аренда €/мес', 'Let, rent €/month'], 'Под аренда, €/дка годишно': ['В аренде, €/дка в год', 'Leased, €/decare a year'],
    'Доходност': ['Доходность', 'Yield'], 'Цена за единица': ['Цена за единицу', 'Price per unit'], 'Площ и параметри': ['Площадь и параметры', 'Area and details'], 'Ток и вода': ['Свет и вода', 'Power & water'], 'Има ток': ['Есть свет', 'Power'], 'Има вода': ['Есть вода', 'Water'], 'Параметри на имота': ['Параметры объекта', 'Property details'],
    'Първият въпрос за парцел: в регулация ли е.': ['Первый вопрос об участке: в регуляции ли он.', 'The first question about a plot: is it zoned for building.'],
    'Ток и вода решават дали може да се строи веднага.': ['Ток и вода решают, можно ли строить сразу.', 'Power and water decide whether you can build right away.'],
    'Без това обявата не излиза в търсенето за офис или магазин.': ['Без этого объявление не попадает в поиск офиса или магазина.', 'Without it the listing does not show up in office or shop searches.'],
    'Гараж или паркомясто, подземно или открито: купувачите търсят точно така.': ['Гараж или паркоместо, подземное или открытое: так и ищут.', 'Garage or space, underground or outdoor: that is how buyers search.'],
    'Нива, лозе или гора: различни купувачи.': ['Пашня, виноградник или лес: разные покупатели.', 'Field, vineyard or forest: different buyers.'],
    'Подземно или на открито.': ['Подземное или открытое.', 'Underground or outdoor.'], 'Дворът е сред първите въпроси за къща.': ['Двор — один из первых вопросов о доме.', 'The yard is among the first questions about a house.'],
    'Годината на строеж влияе на цената.': ['Год постройки влияет на цену.', 'The year built affects the price.'], 'Нужен ли е ремонт: това пита всеки купувач.': ['Нужен ли ремонт: это спрашивает каждый.', 'Does it need work: every buyer asks.'],
    'Отоплението е важно за сметките.': ['Отопление важно для счетов.', 'Heating matters for the bills.'], 'Какво може да се строи: къща, вила или хотел.': ['Что можно строить: дом, дачу или отель.', 'What can be built: a house, holiday home or hotel.'],
    'Виза и проект спестяват месеци на купувача.': ['Виза и проект экономят покупателю месяцы.', 'A permit and a design save the buyer months.'],
    'Автоматична врата, ток, зарядна станция.': ['Автоворота, ток, зарядка.', 'Automatic door, power, EV charger.'], 'Витрина и трифазен ток решават за търговците.': ['Витрина и трёхфазный ток важны для торговли.', 'A shop window and three-phase power matter to retailers.'],
    'Вода и път до земята.': ['Вода и дорога к земле.', 'Water and a road to the land.'], 'Купувачите филтрират и по това поле.': ['Покупатели фильтруют и по этому полю.', 'Buyers filter by this field too.'], 'дка': ['дка', 'decares'], 'етажа': ['этажа', 'floors'],
    'Скрито за този вид:': ['Скрыто для этого типа:', 'Hidden for this type:'],
    'Кинт: колко м² може да се построят на 1 м² парцел.': ['Кинт: сколько м² можно построить на 1 м² участка.', 'How many m² can be built per 1 m² of plot.'],
    'Задължително за alo.bg': ['Обязательно для alo.bg', 'Required by alo.bg'], 'В декари: 1 дка = 1000 м²': ['В декарах: 1 дка = 1000 м²', 'In decares: 1 decare = 1000 m²'],
    // стойности
    'Тухла': ['Кирпич', 'Brick'], 'Панел': ['Панель', 'Panel'], 'ЕПК': ['ЕПК (монолит)', 'Monolithic (EPK)'], 'ПК': ['Монолит', 'Monolithic'],
    'Гредоред': ['Деревянные перекрытия', 'Timber floors'], 'Бетон/Панел': ['Бетон', 'Concrete'], 'Метален': ['Металл', 'Metal'], 'На открито': ['Открытое', 'Open air'], 'Друго': ['Другое', 'Other'],
    'Необзаведен': ['Без мебели', 'Unfurnished'], 'Обзаведен': ['С мебелью', 'Furnished'], 'Частично обзаведен': ['Частично с мебелью', 'Partly furnished'],
    'Етаж от къща': ['Этаж дома', 'Floor of a house'], 'Едноетажна къща': ['Одноэтажный', 'One floor'], 'Двуетажна къща': ['Двухэтажный', 'Two floors'],
    'Триетажна къща': ['Трёхэтажный', 'Three floors'], 'Четириетажна и по-голяма': ['4 этажа и больше', 'Four floors or more'],
    'Самостоятелен гараж': ['Отдельный гараж', 'Detached garage'], 'Гараж в сграда': ['Гараж в здании', 'Garage in a building'],
    'Подземно паркомясто': ['Подземное паркоместо', 'Underground parking space'], 'Открито паркомясто': ['Открытое паркоместо', 'Outdoor parking space'], 'Цял паркинг': ['Весь паркинг', 'Whole car park'],
    'Подземно -2': ['Подземный −2', 'Underground −2'], 'Подземно -1': ['Подземный −1', 'Underground −1'], 'Партер': ['Первый (партер)', 'Ground floor'], 'На етаж': ['На этаже', 'Upper floor'],
    'Нива': ['Нива (пашня)', 'Arable field'], 'Лозе': ['Виноградник', 'Vineyard'], 'Овощна градина': ['Сад', 'Orchard'], 'Гора': ['Лес', 'Forest'], 'Пасище': ['Пастбище', 'Pasture'],
    'Кабинет': ['Кабинет', 'Practice room'], 'Салон за красота': ['Салон красоты', 'Beauty salon'], 'Заведение': ['Кафе, ресторан', 'Café, restaurant'], 'Склад': ['Склад', 'Storage'],
    'В проект': ['Проект', 'Off-plan'], 'В строеж': ['Строится', 'Under construction'], 'Акт 14': ['Акт 14', 'Act 14'], 'Акт 15': ['Акт 15', 'Act 15'], 'Акт 16': ['Акт 16 (сдан)', 'Act 16 (completed)'],
    'В бизнес сграда': ['В бизнес-центре', 'In an office building'], 'В жилищна сграда': ['В жилом доме', 'In a residential building'], 'В самостоятелна сграда': ['Отдельное здание', 'Standalone building'],
    'До ключ': ['Под ключ', 'Turnkey'], 'След ремонт': ['После ремонта', 'Renovated'], 'За ремонт': ['Нужен ремонт', 'Needs renovation'],
    'Шпакловка и замазка': ['Шпаклёвка и стяжка', 'Plaster and screed'], 'Ново': ['Новое', 'New'],
    'ТЕЦ': ['Центральное (ТЕЦ)', 'District heating'], 'Газ': ['Газ', 'Gas'], 'Климатици': ['Кондиционеры', 'Air conditioners'], 'Термопомпа': ['Тепловой насос', 'Heat pump'],
    'Камина': ['Камин', 'Fireplace'], 'Локално': ['Локальное', 'Local'],
    'Юг': ['Юг', 'South'], 'Изток': ['Восток', 'East'], 'Запад': ['Запад', 'West'], 'Север': ['Север', 'North'],
    'Тераса': ['Терраса', 'Terrace'], 'Две тераси': ['Две террасы', 'Two terraces'], 'Мазе': ['Мазе (подвал)', 'Cellar'], 'Таван': ['Чердак', 'Attic'],
    'Ток': ['Электричество', 'Electricity'], 'Вода': ['Вода', 'Water'], 'Канализация': ['Канализация', 'Sewerage'], 'Септична яма': ['Септик', 'Septic tank'], 'Кладенец': ['Колодец', 'Well'],
    'Поливна': ['Поливная', 'Irrigated'], 'До път': ['У дороги', 'By the road'], 'Делима': ['Можно делить', 'Divisible'], 'С постройка': ['С постройкой', 'With a building'],
    'Асфалт': ['Асфальт', 'Asphalt'], 'Черен път': ['Грунтовка', 'Dirt road'], 'Без път': ['Нет дороги', 'No road'],
    'Автоматична врата': ['Автоворота', 'Automatic door'], 'Отделен електромер': ['Отдельный счётчик', 'Own electricity meter'], 'Зарядна станция': ['Зарядка для электромобиля', 'EV charger'],
    'Охрана/видео': ['Охрана / видео', 'Security / CCTV'], 'Достъп 24/7': ['Доступ 24/7', '24/7 access'], 'Канал за ремонт': ['Яма для ремонта', 'Service pit'],
    'Витрина': ['Витрина', 'Shop window'], 'Трифазен ток': ['Трёхфазный ток', 'Three-phase power'], 'Товарен вход': ['Грузовой вход', 'Loading entrance'], 'Ъглов': ['Угловой', 'Corner unit'], 'Тоалетна': ['Туалет', 'Toilet'],
    'В регулация (УПИ)': ['В регуляции (УПИ)', 'Zoned for building (UPI)'], 'Пред регулация': ['Перед регуляцией', 'Zoning in progress'], 'Не е в регулация': ['Вне регуляции', 'Not zoned'],
    'Жилищно': ['Жилищное', 'Residential'], 'Вилно': ['Дачное', 'Holiday homes'], 'Туристическо': ['Туристическое', 'Tourism'], 'Производствено': ['Производственное', 'Industrial'], 'Смесено': ['Смешанное', 'Mixed'],
    'Скица': ['Скица', 'Cadastral sketch'], 'Виза': ['Виза', 'Design permit (visa)'], 'Готов проект': ['Готовый проект', 'Ready design'], 'Разрешение за строеж': ['Разрешение на строительство', 'Building permit'],
    'Равен': ['Ровный', 'Flat'], 'Наклонен': ['Склон', 'Sloping'], 'Не': ['Нет', 'No'], 'Да, срещу апартаменти': ['Да, за квартиры', 'Yes, for apartments'],
    'стаи, етаж, строителство, обзавеждане, отопление': ['комнаты, этаж, строительство, мебель, отопление', 'rooms, floor, construction, furnishing, heating'],
    'стаи, етаж, обзавеждане, отопление': ['комнаты, этаж, мебель, отопление', 'rooms, floor, furnishing, heating'],
    'спални, изложение': ['спальни, экспозиция', 'bedrooms, exposure'], 'етаж „5/8“, такса поддръжка': ['этаж «5/8», такса поддержки', 'floor “5/8”, maintenance fee'],
    'стаи (студиото е едно помещение), спални': ['комнаты (студия — одно помещение), спальни', 'rooms (a studio is one room), bedrooms'],
    // снимки
    'Общ изглед': ['Общий вид', 'Overview'], 'Достъп и път': ['Подъезд и дорога', 'Access road'], 'Граници': ['Границы', 'Boundaries'], 'Гледка': ['Вид вокруг', 'View'],
    'Вход': ['Вход', 'Entrance'], 'Отвътре': ['Внутри', 'Inside'], 'Фасада': ['Фасад', 'Front'], 'Двор': ['Двор', 'Yard'], 'Помещение': ['Помещение', 'Room'],
    'Хол': ['Гостиная', 'Living room'], 'Кухня': ['Кухня', 'Kitchen'], 'Спалня': ['Спальня', 'Bedroom'], 'Баня': ['Ванная', 'Bathroom'],
  };
  const L = lg => lg === 'ru' ? 0 : (!lg || lg === 'bg') ? -1 : 1; // другие языки (de, fr…) — по-английски
  const t = (bg, lg) => { const i = L(lg); return i < 0 || bg == null ? (bg ?? '') : (W[bg] ? W[bg][i] : bg); };
  if (window.OG_ADD) window.OG_ADD(W);

  /* поля: col — своя колонка (id = pre + id), иначе attrs[id]. t: тип → 'r' важное | 'o' по желанию */
  const CON_RES = ['Тухла', 'Панел', 'ЕПК', 'ПК', 'Гредоред'], CON_COM = ['Тухла', 'Панел', 'ЕПК', 'ПК', 'Друго'], CON_PARK = ['Тухла', 'Бетон/Панел', 'Метален', 'На открито'];
  const F = [
    { s: 'Основни', id: 'rooms', col: 'rooms', k: 'num', l: 'Стаи', ph: '3', t: { 'Апартамент': 'r', 'Мезонет': 'r', 'Къща': 'o', 'Офис': 'o' }, lt: { 'Офис': 'Помещения' } },
    { s: 'Основни', id: 'beds', k: 'num', l: 'Спални', ph: '2', t: on('Апартамент', 'Мезонет', 'Къща') },
    { s: 'Основни', id: 'baths', k: 'num', l: 'Бани и тоалетни', ph: '1', t: on(RES, COM) },
    { s: 'Основни', id: 'area', col: 'area', k: 'num', l: 'Площ, м²', ph: '68', t: rq(TYPES),
      lt: { 'Къща': 'РЗП, м²', 'Парцел': 'Площ на парцела, м²', 'Земеделска земя': 'Площ, декари' }, pht: { 'Къща': '180', 'Парцел': '850', 'Земеделска земя': '12,5', 'Гараж': '18', 'Паркомясто': '13' },
      note: { 'Земеделска земя': 'В декари: 1 дка = 1000 м²' } },
    { s: 'Основни', id: 'yard', k: 'num', l: 'Двор, м²', ph: '600', t: on('Къща') },
    { s: 'Основни', id: 'floor', col: 'floor', k: 'text', l: 'Етаж / от общо', ph: '5/8', t: on(FLAT, COM), lt: { 'Магазин': 'Етаж' }, pht: { 'Магазин': 'партер' } },
    { s: 'Основни', id: 'hfl', col: 'house_floors', k: 'sel', l: 'Етажност', o: ['Етаж от къща', 'Едноетажна къща', 'Двуетажна къща', 'Триетажна къща', 'Четириетажна и по-голяма'], t: rq('Къща') },
    { s: 'Основни', id: 'gtype', k: 'sel', l: 'Вид', o: ['Самостоятелен гараж', 'Гараж в сграда', 'Подземно паркомясто', 'Открито паркомясто', 'Цял паркинг'], t: rq(PARK),
      ot: { 'Гараж': ['Самостоятелен гараж', 'Гараж в сграда', 'Цял паркинг'], 'Паркомясто': ['Подземно паркомясто', 'Открито паркомясто', 'Цял паркинг'] } },
    { s: 'Основни', id: 'level', k: 'sel', l: 'Ниво', o: ['Подземно -2', 'Подземно -1', 'Партер', 'На етаж', 'На открито'], t: on(PARK) },
    { s: 'Основни', id: 'atype', k: 'sel', l: 'Вид земя', o: ['Нива', 'Лозе', 'Овощна градина', 'Гора', 'Пасище'], t: rq('Земеделска земя') },
    { s: 'Основни', id: 'acat', k: 'sel', l: 'Категория', o: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'], t: on('Земеделска земя') },
    { s: 'Основни', id: 'suit', k: 'chips', l: 'Подходящ за', o: ['Офис', 'Кабинет', 'Магазин', 'Салон за красота', 'Заведение', 'Склад', 'Друго'], t: rq(COM) },
    { s: 'Сграда', id: 'constr', col: 'construction', k: 'sel', l: 'Строителство', o: CON_RES, t: { ...rq(FLAT, COM, 'Гараж'), 'Къща': 'o', 'Паркомясто': 'o' },
      ot: { 'Офис': CON_COM, 'Магазин': CON_COM, 'Гараж': CON_PARK, 'Паркомясто': CON_PARK }, lt: { 'Гараж': 'Конструкция', 'Паркомясто': 'Конструкция' } },
    { s: 'Сграда', id: 'year', k: 'num', l: 'Година на строителство', ph: '2019', t: on(RES, COM) },
    { s: 'Сграда', id: 'stage', k: 'seg', l: 'Етап', o: ['В проект', 'В строеж', 'Акт 14', 'Акт 15', 'Акт 16'], t: on(RES, COM) },
    { s: 'Сграда', id: 'btype', k: 'sel', l: 'Вид сграда', o: ['В бизнес сграда', 'В жилищна сграда', 'В самостоятелна сграда'], t: on(COM) },
    { s: 'Сграда', id: 'fee', k: 'num', l: 'Такса поддръжка, €/мес', ph: '45', t: on(FLAT, 'Паркомясто') },
    { s: 'Състояние', id: 'cond', k: 'sel', l: 'Състояние', o: ['Ново', 'До ключ', 'След ремонт', 'За ремонт', 'Шпакловка и замазка'], t: on(RES, COM) },
    { s: 'Състояние', id: 'furn', col: 'furniture', k: 'sel', l: 'Обзавеждане', o: ['Необзаведен', 'Обзаведен', 'Частично обзаведен'], t: on(RES, 'Офис') },
    { s: 'Състояние', id: 'heat', k: 'chips', l: 'Отопление', o: ['ТЕЦ', 'Газ', 'Климатици', 'Термопомпа', 'Камина', 'Локално'], t: on(RES, COM) },
    { s: 'Състояние', id: 'expo', k: 'chips', l: 'Изложение', o: ['Юг', 'Изток', 'Запад', 'Север'], t: on(FLAT, 'Къща') },
    { s: 'Състояние', id: 'xtra', k: 'chips', l: 'Тераса, мазе, таван', o: ['Тераса', 'Две тераси', 'Мазе', 'Таван'], t: on(FLAT) },
    { s: 'Комуникации', id: 'util', k: 'chips', l: 'Комуникации', o: ['Ток', 'Вода', 'Канализация', 'Септична яма', 'Кладенец', 'Газ'], t: on('Къща', 'Парцел') },
    { s: 'Комуникации', id: 'autil', k: 'chips', l: 'Има наблизо', o: ['Вода', 'Поливна', 'Ток', 'До път', 'Делима', 'С постройка'], t: on('Земеделска земя') },
    { s: 'Комуникации', id: 'road', k: 'seg', l: 'Достъп', o: ['Асфалт', 'Черен път', 'Без път'], t: on(LAND) },
    { s: 'Комуникации', id: 'gfeat', k: 'chips', l: 'Особености', o: ['Автоматична врата', 'Ток', 'Вода', 'Отделен електромер', 'Зарядна станция', 'Охрана/видео', 'Достъп 24/7', 'Канал за ремонт'], t: on(PARK) },
    { s: 'Комуникации', id: 'cfeat', k: 'chips', l: 'Особености', o: ['Витрина', 'Трифазен ток', 'Товарен вход', 'Ъглов', 'Тоалетна', 'Склад'], t: on(COM) },
    { s: 'Застрояване', id: 'reg', k: 'seg', l: 'Регулация', o: ['В регулация (УПИ)', 'Пред регулация', 'Не е в регулация'], t: rq('Парцел') },
    { s: 'Застрояване', id: 'purp', k: 'sel', l: 'Предназначение', o: ['Жилищно', 'Вилно', 'Туристическо', 'Производствено', 'Смесено'], t: on('Парцел') },
    { s: 'Застрояване', id: 'front', k: 'num', l: 'Лице към улица, м', ph: '22', t: on('Парцел') },
    { s: 'Застрояване', id: 'kint', k: 'num', l: 'Кинт', ph: '1,2', t: on('Парцел'), note: { 'Парцел': 'Кинт: колко м² може да се построят на 1 м² парцел.' } },
    { s: 'Застрояване', id: 'dens', k: 'num', l: 'Плътност, %', ph: '40', t: on('Парцел') },
    { s: 'Застрояване', id: 'hmax', k: 'num', l: 'Височина до, м', ph: '10', t: on('Парцел') },
    { s: 'Застрояване', id: 'pdoc', k: 'chips', l: 'Документи за строеж', o: ['Скица', 'Виза', 'Готов проект', 'Разрешение за строеж'], t: on('Парцел') },
    { s: 'Застрояване', id: 'terrain', k: 'seg', l: 'Терен', o: ['Равен', 'Наклонен'], t: on('Парцел') },
    { s: 'Застрояване', id: 'comp', k: 'seg', l: 'За обезщетение', o: ['Не', 'Да, срещу апартаменти'], t: on('Парцел'), sale: 1 },
    { s: 'Доход', id: 'rent_in', k: 'num', l: 'Отдаден, наем €/мес', ph: '900', t: on(COM, PARK, 'Земеделска земя'), lt: { 'Земеделска земя': 'Под аренда, €/дка годишно' }, pht: { 'Земеделска земя': '60' }, sale: 1 },
  ];
  const BYID = Object.fromEntries(F.map(f => [f.id, f]));
  const HIDDEN = { 'Студио': 'стаи (студиото е едно помещение), спални', 'Къща': 'етаж „5/8“, такса поддръжка', 'Парцел': 'стаи, етаж, строителство, обзавеждане, отопление',
    'Земеделска земя': 'стаи, етаж, строителство, обзавеждане, отопление', 'Магазин': 'спални, изложение', 'Офис': 'спални, изложение', 'Гараж': 'стаи, етаж, обзавеждане, отопление', 'Паркомясто': 'стаи, етаж, обзавеждане, отопление' };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const applies = (f, p) => !!f.t[p.type] && !(f.sale && p.deal === 'Наем');
  const fields = p => F.filter(f => applies(f, p));
  const has = (type, id) => !!(BYID[id] && BYID[id].t[type]);
  const lab = (f, type) => (f.lt && f.lt[type]) || f.l;
  const opts = (f, type) => (f.ot && f.ot[type]) || f.o;
  const agri = p => p.type === 'Земеделска земя';
  /* значение поля из объекта (колонка или attrs); для земли площадь в декарах */
  function get(p, f) {
    const v = f.col ? p[f.col] : (p.attrs || {})[f.id];
    if (f.id === 'area' && agri(p) && v != null && v !== '') return Math.round(v / 10) / 100;
    return v;
  }
  const empty = v => v == null || v === '' || (Array.isArray(v) && !v.length);
  const num = v => { const s = String(v ?? '').replace(/[^\d.,-]/g, '').replace(',', '.'); return s === '' || isNaN(+s) ? null : +s; };
  const fmt = (n, lg) => Number(n).toLocaleString(lg === 'ru' ? 'ru-RU' : (!lg || lg === 'bg') ? 'bg-BG' : 'en-GB', { maximumFractionDigits: 2 });

  function css() {
    if (document.getElementById('ogt-css')) return;
    const st = document.createElement('style'); st.id = 'ogt-css';
    st.textContent = `.ogt-sec{font-size:11.5px;font-weight:800;color:var(--mute,#6b6b6b);text-transform:uppercase;letter-spacing:.06em;margin:14px 0 8px;display:flex;align-items:center;gap:8px}
.ogt-sec:after{content:"";flex:1;border-top:1px dashed var(--line-strong,var(--line,#ddd))}
.ogt-g{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.ogt-g>.ogt-w{grid-column:1/-1}
.ogt-g label.ogt-r>span.l:after{content:" *";color:var(--brand,#c8102e)}
.ogt-lb{display:block;font-size:13px;font-weight:700;color:var(--mute,#6b6b6b);margin:0 0 6px}
.ogt-ch{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
.ogt-c{position:relative;margin:0!important;cursor:pointer;display:inline-flex}
.ogt-c input{position:absolute;opacity:0;width:1px;height:1px;margin:0;min-height:0}
.ogt-c span{display:inline-flex;align-items:center;font-size:13px;font-weight:600;line-height:1.2;color:var(--ink,#1a1a1a);padding:7px 12px;border-radius:999px;border:1px solid var(--line-strong,var(--line,#ddd));background:var(--surface,#fff)}
.ogt-c input:checked+span{background:var(--brand-soft,#fbe7ea);border-color:var(--brand,#c8102e);color:var(--brand,#c8102e)}
.ogt-c input:focus-visible+span{outline:2px solid var(--brand,#c8102e);outline-offset:2px}
.ogt-seg{display:flex;flex-wrap:wrap;border:1px solid var(--line-strong,var(--line,#ddd));border-radius:12px;overflow:hidden;margin:0 0 14px}
.ogt-seg label{flex:1 1 auto;position:relative;margin:0!important;cursor:pointer;display:flex}
.ogt-seg input{position:absolute;opacity:0;width:1px;height:1px;margin:0;min-height:0}
.ogt-seg span{flex:1;text-align:center;padding:9px 8px;font-size:13px;font-weight:700;background:var(--surface,#fff);color:var(--ink,#1a1a1a);border-right:1px solid var(--line,#ddd)}
.ogt-seg label:last-child span{border-right:0}
.ogt-seg input:checked+span{background:var(--brand,#c8102e);color:#fff}
.ogt-n{display:block;font-size:12px;color:var(--mute,#6b6b6b);font-weight:500;margin:-8px 0 12px;line-height:1.35}label .ogt-n{margin:-6px 0 0}
.ogt-hid{font-size:12px;color:var(--mute,#6b6b6b);background:var(--surface-2,rgba(0,0,0,.03));border-radius:10px;padding:8px 10px;margin:0 0 14px;line-height:1.4}`;
    document.head.appendChild(st);
  }

  /* форма полей типа. pre — префикс id ('p_' в Pro, 'w_' в Owner). Подписи по-болгарски, i18n.js переводит. */
  function form(p, pre, o) {
    css(); o = o || {};
    const sec = [...new Set(F.map(f => f.s))];
    let h = '';
    for (const s of sec) {
      const fs = fields(p).filter(f => f.s === s); if (!fs.length) continue;
      h += `<div class="ogt-sec">${esc(s)}</div><div class="ogt-g">`;
      for (const f of fs) {
        const id = pre + f.id, v = get(p, f), l = lab(f, p.type), r = f.t[p.type] === 'r';
        const note = f.note && f.note[p.type] ? `<span class="ogt-n">${esc(f.note[p.type])}</span>` : '';
        if (f.k === 'chips' || f.k === 'seg') {
          const have = new Set(Array.isArray(v) ? v : v ? [v] : []);
          const tp = f.k === 'chips' ? 'checkbox' : 'radio';
          const cls = f.k === 'chips' ? 'ogt-ch' : 'ogt-seg';
          const items = opts(f, p.type).map(x => `<label${f.k === 'chips' ? ' class="ogt-c"' : ''}><input type="${tp}" name="${id}" value="${esc(x)}"${have.has(x) ? ' checked data-on="1"' : ''}><span>${esc(x)}</span></label>`).join('');
          const extra = [...have].filter(x => !opts(f, p.type).includes(x)).map(x => `<input type="${tp}" name="${id}" value="${esc(x)}" checked hidden>`).join('');
          h += `<div class="ogt-w" id="${id}"><span class="ogt-lb">${esc(l)}${r ? ' <b style="color:var(--brand,#c8102e)">*</b>' : ''}</span><div class="${cls}">${items}${extra}</div>${note}</div>`;
        } else if (f.k === 'sel') {
          const ol = opts(f, p.type), cur = v == null ? '' : String(v);
          h += `<label class="${r ? 'ogt-r' : ''}"><span class="l">${esc(l)}</span><select id="${id}"><option value="">—</option>${ol.map(x => `<option value="${esc(x)}"${x === cur ? ' selected' : ''}>${esc(x)}</option>`).join('')}${cur && !ol.includes(cur) ? `<option selected value="${esc(cur)}">${esc(cur)}</option>` : ''}</select></label>`;
        } else {
          const ph = (f.pht && f.pht[p.type]) || f.ph || '';
          h += `<label class="${r ? 'ogt-r' : ''}"><span class="l">${esc(l)}</span><input id="${id}" ${f.k === 'num' ? 'inputmode="decimal"' : ''} value="${esc(v ?? '')}" placeholder="${esc(ph)}">${note}</label>`;
        }
      }
      h += '</div>';
    }
    if (o.hidden !== false && HIDDEN[p.type]) h += `<div class="ogt-hid"><b>Скрито за този вид:</b> <span>${esc(HIDDEN[p.type])}</span></div>`;
    return h;
  }
  /* чтение формы: колонки + attrs. Поля, которых нет у типа, обнуляются (null), чтобы не тянуть чужие данные. */
  function read(pre, type, deal, prev) {
    const p = { type, deal }, out = {}, attrs = { ...((prev && prev.attrs) || {}) };
    for (const f of F) {
      const ok = applies(f, p), id = pre + f.id;
      let v = null;
      if (ok) {
        if (f.k === 'chips') v = [...document.querySelectorAll(`input[name="${id}"]:checked`)].map(x => x.value);
        else if (f.k === 'seg') { const x = document.querySelector(`input[name="${id}"]:checked`); v = x ? x.value : null; }
        else { const e = document.getElementById(id); if (!e) { v = undefined; } else v = f.k === 'num' ? num(e.value) : (e.value.trim() || null); }
        if (v !== undefined && f.id === 'area' && type === 'Земеделска земя' && v != null) v = Math.round(v * 1000);
        if (Array.isArray(v) && !v.length) v = null;
      }
      if (v === undefined) continue;
      if (f.col) out[f.col] = v; else if (v == null) delete attrs[f.id]; else attrs[f.id] = v;
    }
    if (type === 'Студио') out.rooms = 1;
    out.attrs = attrs;
    return out;
  }
  /* перерисовка при смене типа: значения, которые уже введены, сохраняются */
  function swap(box, pre, p) {
    if (!box) return;
    const cur = read(pre, p._from || p.type, p.deal, p);
    const merged = { ...p, ...cur, attrs: { ...(p.attrs || {}), ...cur.attrs }, type: p.type };
    if (p._from === 'Земеделска земя' && p.type !== 'Земеделска земя') merged.area = cur.area;
    box.innerHTML = form(merged, pre);
    return merged;
  }
  /* сегмент: повторный клик снимает выбор */
  document.addEventListener('click', e => {
    const x = e.target.closest && e.target.closest('.ogt-seg input'); if (!x) return;
    if (x.dataset.on === '1') { x.checked = false; x.dataset.on = ''; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); }
    else { document.querySelectorAll(`input[name="${x.name}"]`).forEach(y => y.dataset.on = ''); x.dataset.on = '1'; }
  });

  /* показ покупателю */
  const val = (f, v, lg) => Array.isArray(v) ? v.map(x => t(x, lg)).join(', ') : f.k === 'num' ? fmt(v, lg) : t(String(v), lg);
  function rows(p, lg, o) {
    o = o || {};
    const out = [];
    for (const f of fields(p)) {
      if (o.skip && o.skip.includes(f.id)) continue;
      const v = get(p, f); if (empty(v)) continue;
      if (f.k === 'chips' && o.noChips) continue;
      out.push([t(lab(f, p.type), lg).replace(/, [^,]*$/, ''), unitOf(f, p, v, lg), f.id]);
    }
    const y = yieldPct(p); if (y) out.push([t('Доходност', lg), y + '%', 'yield']);
    return out;
  }
  function unitOf(f, p, v, lg) {
    const s = val(f, v, lg), l = lab(f, p.type);
    if (/м²$/.test(l)) return s + (L(lg) === 1 ? ' m²' : ' м²');
    if (/декари$/.test(l)) return s + ' ' + t('дка', lg);
    if (/, м$/.test(l)) return s + (L(lg) === 1 ? ' m' : ' м');
    if (/%$/.test(l)) return s + '%';
    if (/€\/мес$/.test(l)) return s + (L(lg) === 1 ? ' €/month' : ' €/мес');
    if (/€\/дка годишно$/.test(l)) return s + (L(lg) === 1 ? ' €/decare a year' : L(lg) === 0 ? ' €/дка в год' : ' €/дка год.');
    return s;
  }
  function yieldPct(p) {
    const r = (p.attrs || {}).rent_in;
    if (!r || !p.price || p.deal === 'Наем' || agri(p)) return null;
    return Math.round(r * 12 / p.price * 1000) / 10;
  }
  /* три главных параметра под ценой */
  function key(p, lg) {
    const A = p.attrs || {}, out = [], add = (v, l) => { if (!empty(v)) out.push([v, l]); };
    const m2 = L(lg) === 1 ? ' m²' : ' м²';
    const area = p.area ? (agri(p) ? fmt(p.area / 1000, lg) + ' ' + t('дка', lg) : fmt(p.area, lg) + m2) : null;
    if (isIn(p.type, LAND)) {
      add(area, t(p.type === 'Парцел' ? 'Площ на парцела, м²' : 'Площ, декари', lg).replace(/, .*$/, ''));
      if (p.type === 'Парцел') { add(A.reg ? t(A.reg, lg).replace(/ \(.+\)$/, '') : null, t('Регулация', lg)); { const u = A.util || [], tk = u.includes('Ток'), vd = u.includes('Вода'); add(tk && vd ? t('Ток и вода', lg) : tk ? t('Има ток', lg) : vd ? t('Има вода', lg) : null, t('Комуникации', lg)); } }
      else { add(A.acat || null, t('Категория', lg)); add(A.atype ? t(A.atype, lg) : null, t('Вид земя', lg)); }
    } else if (p.type === 'Къща') {
      add(area, t('РЗП, м²', lg).replace(/, .*$/, '')); add(A.yard ? fmt(A.yard, lg) + m2 : null, t('Двор, м²', lg).replace(/, .*$/, '')); add(p.house_floors ? t(p.house_floors, lg) : null, t('Етажност', lg));
    } else if (isIn(p.type, PARK)) {
      add(area, t('Площ, м²', lg).replace(/, .*$/, '')); add(A.level ? t(A.level, lg) : null, t('Ниво', lg)); add(A.gtype ? t(A.gtype, lg) : (p.construction ? t(p.construction, lg) : null), t('Вид', lg));
    } else {
      add(area, t('Площ, м²', lg).replace(/, .*$/, '')); add(p.floor || null, t('Етаж', lg));
      if (isIn(p.type, COM)) add(yieldPct(p) ? yieldPct(p) + '%' : (A.suit || []).map(x => t(x, lg))[0] || null, t(yieldPct(p) ? 'Доходност' : 'Подходящ за', lg));
      else add(p.type === 'Студио' ? (A.stage ? t(A.stage, lg) : null) : (p.rooms != null ? p.rooms : null), t(p.type === 'Студио' ? 'Етап' : 'Стаи', lg));
    }
    return out.slice(0, 3);
  }
  /* цена за единицу: €/м² или €/дка; у аренды и домов не показываем */
  function unit(p, lg) {
    if (!p.price || !p.area || p.deal === 'Наем' || p.type === 'Къща' || p.type === 'Паркомясто') return '';
    if (agri(p)) return fmt(Math.round(p.price / (p.area / 1000)), lg) + ' €/' + t('дка', lg);
    return fmt(Math.round(p.price / p.area), lg) + (L(lg) === 1 ? ' €/m²' : ' €/м²');
  }
  function pills(p, lg) {
    const A = p.attrs || {};
    return ['util', 'autil', 'gfeat', 'cfeat', 'pdoc', 'xtra', 'heat'].filter(k => has(p.type, k)).flatMap(k => A[k] || []).map(x => t(x, lg));
  }
  /* что снять на фото (подсказка в шаге «Фото» у собственника) */
  function photoRooms(type, rent) {
    if (isIn(type, LAND)) return ['Общ изглед', 'Достъп и път', 'Граници', 'Гледка'];
    if (isIn(type, PARK)) return ['Вход', 'Отвътре'];
    if (isIn(type, COM)) return ['Фасада', 'Отвътре', 'Помещение', 'Тоалетна'];
    if (type === 'Къща') return ['Фасада', 'Двор', 'Хол', 'Кухня', 'Спалня', 'Баня'];
    return rent ? ['Хол', 'Кухня', 'Спалня', 'Баня'] : ['Хол', 'Кухня', 'Спалня', 'Баня', 'Тераса'];
  }
  /* для ИИ-описания и Рады: короткая строка параметров по-болгарски */
  function brief(p) { return rows(p, 'bg').map(([l, v]) => l + ': ' + v).join('; '); }
  /* «Сила объявления»: важные поля типа, которых ещё нет (колонки rooms/floor/constr/hfl/furn считает og-quality.js) */
  const CORE = ['rooms', 'area', 'floor', 'hfl', 'constr', 'furn'];
  function quality(p) {
    return fields(p).filter(f => !CORE.includes(f.id) && (f.t[p.type] === 'r' || ['util', 'gfeat', 'cfeat', 'autil', 'level', 'yard', 'year', 'cond', 'heat', 'purp', 'pdoc'].includes(f.id)))
      .map(f => ({ id: f.id, l: lab(f, p.type), r: f.t[p.type] === 'r', got: !empty(get(p, f)) }));
  }
  /* alo.bg (схема https://www.alo.bg/import_json_schema.php): раздел, чего не хватает, поля типа. То же в функции telegram (aloTypeFields). */
  const ALO_EN = {
    apt: ['Асансьор', 'Газифициран', 'Гараж/Паркомясто', 'До ключ', 'Замяна/Бартер', 'Ипотекиран', 'Камина', 'Лизинг', 'Локално отопление', 'Необзаведен', 'Обзаведен', 'Панорама море', 'Панорама планина', 'Портиер/Охрана', 'Саниран', 'След ремонт', 'ТЕЦ'],
    aptR: ['Асансьор', 'Близо до детска градина', 'Близо до спирка/станция', 'Близо до училище', 'Портиер/охрана', 'Интернет', 'Кабелна/Сателитна TV', 'Климатик', 'Локално отопление', 'Лукс', 'С гараж', 'Собствено паркомясто', 'СОТ', 'След ремонт', 'ТЕЦ', 'Телефон', 'Телефонна централа'],
    house: ['Самостоятелна', 'Басейн', 'Барбекю/Беседка', 'След ремонт', 'Допълнителни постройки', 'Канализация', 'Ток', 'Вода', 'Кладенец', 'Локално отопление', 'Газифицирана', 'Слънчеви колектори', 'Гараж', 'Камина', 'Гредоред', 'Сглобяема къща', 'В затворен комплекс', 'Панорама море', 'Панорама планина'],
    houseR: ['Барбекю/Беседка', 'Басейн', 'Газифициран', 'Допълнителни постройки', 'Интернет', 'Камина', 'Климатик', 'Локално отопление', 'С гараж/и', 'След ремонт', 'Телефон'],
    com: ['Асансьор', 'Ипотекиран', 'Лизинг', 'Паркинг', 'С гараж', 'Работещ', 'След ремонт', 'Товарен вход', 'Трифазен ток', 'Ъглов', 'Охрана', 'Обзаведен/Оборудван', 'Склад', 'Тоалетна'],
    comR: ['Асансьор', 'Лукс', 'Обезопасен', 'Паркинг', 'Охрана', 'Работещ', 'Обзаведен/Оборудван', 'След ремонт', 'Тоалетна', 'Товарен вход', 'Трифазен ток', 'Интернет', 'Климатик', 'С гараж', 'Склад', 'Ъглов'],
    plot: ['Асфалтов път', 'Виза', 'Делим', 'До главен път', 'До регулация', 'До река', 'За жилищно строителство', 'За промишлено строителство', 'Канализация', 'Кладенец', 'Панорамна гледка', 'Първа линия море', 'Равен'],
    plotR: ['Асфалтов път', 'В регулация', 'Вода', 'Водопровод', 'До главен път', 'Собствен водоизточник', 'Ток'],
    agri: ['Вода', 'Делима', 'До път', 'До река', 'Подходяща за ветрогенератори', 'Поливна', 'С постройка', 'Ток'],
    park: ['Автоматична врата', 'Асансьор', 'Бартер', 'Вода', 'Заден', 'Ипотекиран', 'Канал за ремонт', 'Канализация', 'Лизинг', 'Осветен', 'Отделен електромер', 'Отопляем', 'Охрана', 'Преден', 'Ток'],
    parkR: ['Автоматична врата', 'Асансьор', 'Вода', 'Канал за ремонт', 'Осветен', 'Отделен електромер', 'Отопляем', 'Охрана', 'Ток'],
  };
  const ALO_SYN = { 'ЕПК': 'ЕПК/ПК', 'ПК': 'ЕПК/ПК', 'Газ': 'Газифициран', 'Локално': 'Локално отопление', 'Климатици': 'Климатик', 'Охрана/видео': 'Охрана',
    'Асансьор': 'Асансьор', 'Паркинг': 'Паркинг', 'Гараж': 'Гараж', 'Морска гледка': 'Панорама море', 'Планинска гледка': 'Панорама планина', 'Охрана 24/7': 'Охрана', 'Басейн': 'Басейн', 'Затворен комплекс': 'В затворен комплекс' };
  const ALO_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'], ALO_CATN = ['първа', 'втора', 'трета', 'четвърта', 'пета', 'шеста', 'седма', 'осма', 'девета', 'десета'];
  function aloTypeFields(p) {
    const A = p.attrs || {}, rent = p.deal === 'Наем', T = p.type, miss = [], ad = {};
    const FLATS = ['Апартамент', 'Студио', 'Мезонет'], COMS = ['Офис', 'Магазин'], PARKS = ['Гараж', 'Паркомясто'];
    const pick = (list, vals) => [...new Set(vals.map(v => list.includes(v) ? v : ALO_SYN[v]).filter(v => v && list.includes(v)))];
    const stage = A.stage === 'Акт 16' ? 'Готов (завършен)' : A.stage === 'В проект' ? 'В проект' : A.stage ? 'В строеж' : null;
    const con = p.construction ? (ALO_SYN[p.construction] || p.construction) : null;
    const base = [...(p.features || []), ...(A.heat || []), ...(A.util || []), A.cond, A.cond === 'Ново' ? null : null].filter(Boolean);
    let cat = null;
    if (FLATS.includes(T)) {
      cat = rent ? 540 : 456;
      const r = Number(p.rooms);
      ad.type = T === 'Студио' ? 'Ателие/Студио' : T === 'Мезонет' ? 'Мезонет' : !r ? null : r <= 1 ? 'Едностаен апартамент' : r === 2 ? 'Двустаен апартамент' : r === 3 ? 'Тристаен апартамент' : 'Многостаен апартамент';
      if (!ad.type) miss.push('стаи');
      if (rent) { if (!p.furniture) miss.push('обзавеждане'); else ad.furniture = p.furniture; }
      else {
        if (!con) miss.push('строителство'); else ad.construction_type = con;
        const fl = parseInt(String(p.floor ?? ''), 10); if (!isNaN(fl)) ad.floor_number = fl;
        if (A.year) ad.construction_year = Number(A.year);
        if (stage) ad.construction_stage = stage;
      }
      const f = pick(rent ? ALO_EN.aptR : ALO_EN.apt, [...base, ...(!rent && p.furniture === 'Обзаведен' ? ['Обзаведен'] : []), ...(!rent && p.furniture === 'Необзаведен' ? ['Необзаведен'] : []), ...((p.features || []).some(x => /Паркинг|Гараж/.test(x)) ? [rent ? 'Собствено паркомясто' : 'Гараж/Паркомясто'] : [])]);
      if (f.length) ad.features = f;
    } else if (T === 'Къща') {
      cat = rent ? 543 : 457;
      if (p.house_floors) { if (rent) ad.house_floors = p.house_floors; else ad.house_floor = p.house_floors; } else if (rent) miss.push('етажност');
      if (rent) { if (!p.furniture) miss.push('обзавеждане'); else ad.furniture = { 'Необзаведен': 'Необзаведена', 'Обзаведен': 'Обзаведена', 'Частично обзаведен': 'Частично обзаведена' }[p.furniture] || p.furniture; }
      if (A.yard) ad.area_yard = Number(A.yard);
      const f = pick(rent ? ALO_EN.houseR : ALO_EN.house, [...base, ...(rent ? [] : (A.util || []).includes('Газ') ? ['Газифицирана'] : []), ...(p.construction === 'Гредоред' && !rent ? ['Гредоред'] : []), ...((p.features || []).some(x => /Гараж/.test(x)) ? [rent ? 'С гараж/и' : 'Гараж'] : [])]);
      if (f.length) ad.features = f;
    } else if (COMS.includes(T)) {
      cat = rent ? 545 : 519;
      const sl = rent ? ['Магазин', 'Офис', 'Кабинет', 'Салон за красота', 'Място в салон за красота', 'Спорт', 'Друго'] : ['Друго', 'Кабинет', 'Магазин', 'Офис', 'Салон за красота', 'Спорт'];
      const su = [...new Set((A.suit || []).map(x => sl.includes(x) ? x : 'Друго'))];
      if (!su.length) miss.push('подходящ за'); else ad.suitable_for = su;
      if (!rent) { if (!con) miss.push('строителство'); else ad.construction_type = ['Тухла', 'Панел', 'ЕПК/ПК'].includes(con) ? con : 'Друго'; if (stage) ad.construction_stage = stage; }
      if (A.btype) ad[rent ? 'situation' : 'building_type'] = A.btype;
      const f = pick(rent ? ALO_EN.comR : ALO_EN.com, [...base, ...(A.cfeat || []), ...(A.cond === 'След ремонт' ? ['След ремонт'] : []), ...(A.rent_in ? ['Работещ'] : []), ...(p.furniture === 'Обзаведен' ? ['Обзаведен/Оборудван'] : [])]);
      if (f.length) ad.features = f;
    } else if (T === 'Парцел' || (T === 'Земеделска земя' && rent)) {
      cat = rent ? 551 : 526;
      if (rent) {
        ad.type = T === 'Парцел' ? 'Парцел' : 'Земеделска земя';
        const u = A.util || A.autil || [];
        const f = pick(ALO_EN.plotR, [...u, ...(A.road === 'Асфалт' ? ['Асфалтов път'] : []), ...(A.reg === 'В регулация (УПИ)' ? ['В регулация'] : []), ...(u.includes('Вода') ? ['Водопровод'] : []), ...(u.includes('Кладенец') ? ['Собствен водоизточник'] : [])]);
        if (f.length) ad.features = f;
      } else {
        ad.deal_type = A.comp === 'Да, срещу апартаменти' ? 'За обезщетение' : 'Продажба';
        if (!A.reg) miss.push('регулация'); else ad.regulation = A.reg;
        const u = A.util || [], d = A.pdoc || [];
        if (u.length) { ad.has_current = u.includes('Ток') ? 'С ток' : 'Без ток'; ad.has_water = u.includes('Вода') ? 'Водопровод' : u.includes('Кладенец') ? 'Собствен водоизточник' : 'Без вода'; }
        if (d.length) ad.has_project = d.includes('Готов проект') || d.includes('Разрешение за строеж') ? 'С готов проект' : 'Без проект';
        const f = pick(ALO_EN.plot, [...u, ...d, ...(A.road === 'Асфалт' ? ['Асфалтов път'] : []), ...(A.terrain === 'Равен' ? ['Равен'] : []),
          ...(['Жилищно', 'Вилно', 'Туристическо'].includes(A.purp) ? ['За жилищно строителство'] : A.purp === 'Производствено' ? ['За промишлено строителство'] : []),
          ...(A.reg === 'Пред регулация' ? ['До регулация'] : []), ...((p.features || []).some(x => /Първа линия/.test(x)) ? ['Първа линия море'] : []), ...((p.features || []).some(x => /гледка/i.test(x)) ? ['Панорамна гледка'] : [])]);
        if (f.length) ad.features = f;
      }
    } else if (T === 'Земеделска земя') {
      cat = 531;
      const tp = { 'Нива': 'Земеделска земя', 'Лозе': 'Лозе', 'Овощна градина': 'Овощна градина', 'Гора': 'Гора', 'Пасище': 'Пасище' }[A.atype];
      if (!tp) miss.push('вид земя'); else ad.type = tp;
      const ci = ALO_ROMAN.indexOf(A.acat); ad.land_category = ci >= 0 ? ALO_CATN[ci] + ' категория' : 'Не е посочено';
      const f = pick(ALO_EN.agri, A.autil || []); if (f.length) ad.features = f;
    } else if (PARKS.includes(T)) {
      cat = rent ? 550 : 525;
      ad.type = A.gtype === 'Цял паркинг' ? 'Цял паркинг' : /паркомясто/i.test(A.gtype || T) ? 'Паркомясто' : 'Гараж (самостоятелен)';
      if (!rent) {
        const c = { 'Тухла': 'Тухла', 'Бетон/Панел': 'Бетон/Панел', 'Метален': 'Метален', 'На открито': 'На открито/няма', 'Панел': 'Бетон/Панел', 'ЕПК': 'Бетон/Панел', 'ПК': 'Бетон/Панел' }[p.construction] || (A.gtype === 'Открито паркомясто' ? 'На открито/няма' : null);
        if (!c) miss.push('конструкция'); else ad.construction_type = c;
      }
      const f = pick(rent ? ALO_EN.parkR : ALO_EN.park, A.gfeat || []); if (f.length) ad.features = f;
    }
    if (!cat) return { cat: null, missing: ['вид имот'], ad };
    if (!p.price) miss.unshift('цена');
    if (!p.area && cat !== 550) miss.unshift('площ');
    if (!p.city) miss.push('град');
    if (cat !== 550) ad.area = Number(p.area);
    return { cat, missing: miss, ad };
  }
  window.OGT = { alo: aloTypeFields, TYPES, GROUPS, FLAT, RES, COM, PARK, LAND, F, has, form, read, swap, rows, key, unit, pills, photoRooms, brief, quality, t, css, label: t,
    isRes: tp => isIn(tp, RES), isFlat: tp => isIn(tp, FLAT), isLand: tp => isIn(tp, LAND), isPark: tp => isIn(tp, PARK), isCom: tp => isIn(tp, COM),
    opt: (sel) => GROUPS.map(([g, ts]) => `<optgroup label="${esc(window.OG_T ? OG_T(g) : g)}">${ts.map(x => `<option value="${esc(x)}"${x === sel ? ' selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>`).join('') };
})();
