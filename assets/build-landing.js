// Огледко Build landing: texts in BG / RU / EN and the page renderer (build/index.html)
window.BLT = {
bg: {
 nav: ['Проблеми', 'Решение', 'Защо ние', 'Цени', 'Въпроси'], login: 'Вход', pilot: 'Месец безплатно',
 eb: 'За строители на нови сгради',
 h1: 'Продавайте новото строителство <span>без хаос в продажбите</span>',
 lead: 'Без Excel, двойни резервации и спорове с брокери. Шахматка, резервации с таймер, брокери и купувачи от чужбина в един кабинет, а разсрочването по Акт 14, 15 и 16 се смята само.',
 cta1: 'Месец безплатно', cta2: 'Вижте демо кабинета',
 trust: [['BG · RU · EN', 'интерфейс и Рада'], ['за една вечер', 'импорт от Excel'], ['0 €', 'за брокери и купувачи']],
 block: 'Блок А', acts: ['Акт 14 ✓', 'Акт 15 · 03.2027', 'Акт 16'], st: { f: 'Свободен', r: 'Резерв', c: 'Договор', s: 'Продаден' }, stl: { r: 'резерв', c: 'договор', s: 'продаден' },
 fl: [['Брокер Ирина Волкова резервира А-4.3', 'до 07.12, 14:20 · клиентът е фиксиран'], ['Рада, 02:14', '„Да, чужденец може да купи. Разсрочване 30/40/30 по актове. Оглед по видео в петък?“'], ['Плащане към Акт 15 · €57 000', 'напомнянето до купувача е изпратено']],
 p_eb: 'Познато ли ви е?', p_h: 'Строежът върви по план. Продажбите — не.', p_l: 'Свободни апартаменти, резервации, брокери и плащания живеят в Excel, Viber и в главата на един мениджър. И всичко се разминава.',
 pains: [
  ['🧩', 'Всеки има своя шахматка', 'В Excel на продажбите едно, на сайта друго, при брокерите PDF ценоразпис от миналия месец.', 'Какво още е свободно с изглед към морето?'],
  ['⏳', 'Двойни резервации', 'Един апартамент държат двама мениджъри или двама брокери. Изтеклите резервации никой не сваля.', 'Как така е продаден? Клиентът ми идва утре с капаро!'],
  ['⚔️', 'Спорове „чий е клиентът“', 'Брокерът е довел купувача, а той идва директно в офиса. Комисионната и отношенията с агенцията се разпадат.', 'Показах му този блок още през май'],
  ['📣', 'Много брокери, малко резултат', 'Десетки агенции, ценоразписи по имейл, а кой реално продава — не е ясно.', 'Пратете актуалния ценоразпис, моля'],
  ['🧾', 'Комисионни на ръка', 'Различни проценти, бонуси, плащане след вноската на клиента. Счетоводителят смята в таблица.', 'Кога ще ми платите за А-4.2?'],
  ['🏗️', 'Разсрочване по актове', 'Кой колко е платил, на кого да напомним за Акт 14, кой закъснява — в главата и в банковото извлечение.', 'Кога е Акт 15? Трябва да подготвя превода'],
  ['🌍', 'Чужденците пишат през нощта', 'На руски, английски, полски. Не могат да дойдат, не разбират актовете и разходите. Сутринта вече са при конкурента.', 'Can a foreigner buy? What are total costs?'],
  ['🤝', 'Купувачът „на зелено“ се притеснява', 'До нотариалния акт има само договор. Иска да вижда, че строежът върви, и звъни всяка седмица.', 'Пратете снимка как е моят етаж']],
 stats: [['~20%', 'от купувачите излязоха от пазара есента на 2026: сделките са по-малко, макар цените да растат'], ['+15–18%', 'поскъпна строителството за 2025 г., всеки непродаден апартамент струва повече'], ['2–3%', 'комисионна за брокера: една грешка в спор е минус хиляди евро и минус агенция']],
 ba_eb: 'Преди и след', ba_h: 'Един екран вместо пет таблици и три чата', ba_now: 'Сега', ba_us: 'С Огледко Build',
 bad: ['Excel шахматка, която обновява един човек', 'Резервации във Viber, свалят се „когато се сетим“', 'PDF ценоразписи до брокерите по имейл', 'Споровете за клиенти се решават по памет', 'Плащанията по актове се сверяват с извлечението', 'На чужденците отговаряме сутрин, ако отговорим'],
 good: ['Жива шахматка: продажби, брокери и сайт виждат едно и също', 'Резервация с таймер, двойна резервация е невъзможна', 'Брокерите виждат наличност и цени в своя кабинет Огледко Pro', 'Клиентът се фиксира за брокера с дата и час', 'График по Акт 14/15/16, напомняния, просрочия, комисионни', 'Рада отговаря на купувачите 24/7 на три езика и записва за оглед'],
 s_eb: 'Решението', s_h: 'Всичко за продажбата на проекта: 12 модула, които вече работят', s_l: 'Включвате това, което ви трябва сега. Останалото чака, докато пораснете.',
 mods: [
  ['Продажби', 'Отделът продажби на един екран', [['Шахматка', 'Блокове, входове, етажи, статуси, изглед към морето, импорт от Excel'], ['Резервация с таймер', '48–72 ч, автоматично сваляне, удължаване, преход към договор'], ['Сделка и график', 'Капаро, договор, Акт 14/15/16, просрочия'], ['Цени и промоции', 'Масова промяна, промоции със срок, история на цените, ценоразпис в PDF']]],
  ['Брокери', 'Мрежа от агенции без бюлетини', [['Кабинет на брокера', 'Наличност и цени в Огледко Pro, покана с линк'], ['Фиксиране на клиент', 'По телефон, който е първи — негов е клиентът, срок на защита'], ['Комисионни', '% + бонус, „за плащане“ след вноската на клиента, отметка за изплащане']]],
  ['Купувачи', 'Продажби 24/7, включително в чужбина', [['Страница в портала', 'BG/RU/EN, жива наличност, запитвания в кабинета'], ['Рада на проекта', 'ИИ консултант: цени, разсрочване, „може ли чужденец“, записване'], ['Ход на строежа', 'Снимки, актове, готовност на блоковете, превод на 3 езика'], ['Кабинет на купувача', 'График на плащанията, документи, кореспонденция, без регистрация']]],
  ['Управление', 'За собственика и екипа', [['Анализи', 'Темп на продажби, пари по график напред, какво се продава по-бързо, най-добрите брокери'], ['Екип и роли', 'Ръководител, мениджъри, счетоводител, технически ръководител: всеки вижда своето']]]],
 u_eb: 'В какво сме уникални', u_h: 'Даваме не програма, а продажби', u_l: 'CRM е таблица, която трябва да попълвате. Агенцията с ексклузивитет взима проекта. Огледко Build ви свързва с пазара, който вече работи в Огледко.',
 uq: [['1 екосистема', 'Брокерите и купувачите вече са тук', 'Брокерите от Варна и Бургас работят в Огледко Pro, купувачите от чужбина търсят жилище в портала Огледко. Вашият проект се появява при тях веднага, без реклама и бюлетини.'],
  ['Акт 14·15·16', 'Направено за България', 'Разсрочване по актове, капаро, предварителен договор, нотариус, въпросите на чужденците за покупката — всичко по местната практика, а не превод на чужда CRM.'],
  ['24/7', 'Рада продава и през нощта', 'ИИ консултантът знае вашите цени, промоции и график. Отговаря на три езика, записва за оглед и предава запитването на продажбите.'],
  ['0 спора', 'Честни правила за брокерите', 'Фиксиране на клиента с дата и час, видими за всички срокове и комисионни. Агенциите по-охотно продават на тези, които плащат по правила.'],
  ['×4 по-евтино', 'Цена за строител на 1–3 сгради', 'Подобни системи в Дубай струват от $1 350 на проект месечно. При нас — от €290, а брокерите и купувачите са безплатно.']],
 eco: [['Build', 'строител'], ['Pro', 'брокери'], ['Портал', 'купувачи BG/RU/EN'], ['Owner', 'собственик след Акт 16']],
 c_h: 'С какво се различаваме', c_cols: ['Excel + Viber', 'CRM (Bitrix и др.)', 'Агенция с ексклузивитет', 'Огледко Build'], c_set: 'настройване', c_hand: 'на ръка', c_ag: 'при агенцията', c_ex: 'ексклузивитет',
 c_rows: ['Жива шахматка за брокерите', 'Резервация без дубли, с таймер', 'Фиксиране на клиента на брокера', 'Разсрочване по актове', 'Готова мрежа от брокери и купувачи', 'ИИ консултант на 3 езика', 'Проектът остава ваш'],
 f_eb: 'Как да започнете', f_h: 'Първите резервации — още същата седмица',
 flow: [['Качете проекта', 'Блокове и етажи — апартаментите се създават сами. Или импорт от вашия Excel.', 'една вечер'], ['Поканете брокерите', 'Един линк за агенциите. Брокерът влиза в Огледко Pro и вижда шахматката.', '10 минути'], ['Публикувайте страницата', 'Снимки, описание, Рада. Проектът влиза в портала за чужденци.', '30 минути'], ['Водете сделките', 'Резервации, договори, график по актове, комисионни, кабинет на купувача.', 'всеки ден']],
 pr_eb: 'Цени', pr_h: 'Плащате за проекта, а не за брокерите', pr_l: 'Брокерите и купувачите са безплатно. Първият месец — безплатно за всички.', mo: '/ месец', first: 'Първи месец',
 plans: [['Пробен месец', '0 €', '1 месец', 'Всички 12 модула, помощ при старта', ['1 проект', 'Импорт на апартаментите правим ние', 'Запознаваме ви с брокерите в Огледко Pro', 'Без карта и без ангажимент'], 'Искам месец безплатно'],
  ['Проект', '€290', '/ месец', 'Един жилищен комплекс', ['Всички модули', 'Екип до 10 души', 'Всеки следващ човек +€29 / месец', 'Брокери без лимит', 'Рада на 3 езика'], 'Започни'],
  ['Строител', '€590', '/ месец', 'До 3 проекта едновременно', ['Всичко от „Проект“', 'Екип до 20 души', 'Всеки следващ човек +€29 / месец', 'Обща аналитика по проекти', 'Приоритетна поддръжка'], 'Започни']],
 pr_note: 'Цените са без ДДС. Над 3 проекта — индивидуално.',
 q_eb: 'Въпроси', q_h: 'Чести въпроси на строителите',
 faq: [['Брокерите ще видят ли вътрешните ми бележки?', 'Не. Брокерът вижда само наличност, цени, промоции и своите резервации. Бележките, клиентите на други брокери и плащанията са затворени на ниво база данни.'],
  ['Мога ли да продавам само през моя отдел?', 'Да. Брокерският канал се включва отделно, проектът може да не се показва в каталога на Pro.'],
  ['Не може ли с ChatGPT?', 'ChatGPT пише текстове, но не държи шахматката, резервациите с таймер, фиксирането на клиенти от брокерите и графика на плащанията по актове. Рада на проекта отговаря на купувачите 24/7 по живата наличност и цени, а запитванията отиват направо при продажбите.'],
  ['Всичко ми е в Excel. Дълго ли е прехвърлянето?', 'Не. Импорт на шахматката от Excel, а през пробния месец прехвърлянето го правим ние.'],
  ['Какво вижда купувачът?', 'Личен линк без регистрация: график на плащанията, документи, ход на строежа, чат с продажбите.'],
  ['Рада няма ли да обещае излишно?', 'Рада отговаря само по вашите данни: цени и наличност от шахматката, останалото от вашите бележки. Каквото не знае, предава на продажбите.'],
  ['Къде се пазят данните?', 'На сървъри в ЕС (Франкфурт). Всеки служител вижда само това, което ролята му позволява.']],
 fm_eb: 'Първият месец е безплатно', fm_h: 'Ще покажем вашия проект в Огледко Build за 20 минути', fm_l: 'Оставете контакт — ще се обадим, ще качим една секция от проекта ви и ще покажем как изглежда за брокерите и купувачите.',
 fm: { name: 'Име', co: 'Фирма и проект', ph: 'Телефон или Viber', em: 'Имейл (по желание)', units: 'Апартаменти в продажба', uo: ['до 50', '50–150', '150+'], consent: 'Съгласен съм да се свържете с мен за Огледко Build.', send: 'Искам месец безплатно', ok: 'Благодарим! Ще се свържем с вас до един работен ден.', err1: 'Моля, напишете име и телефон.', err2: 'Моля, отбележете съгласието.', err3: 'Не успяхме да изпратим заявката. Опитайте пак след малко.', php: 'Иван Петров', cop: 'Морска Строй, ЖК „Морска звезда“' },
 foot: 'Огледко — дигитална екосистема за недвижими имоти: портал, Pro за брокери, Owner за собственици, Build за строители.',
 title: 'Огледко Build · Продажби на ново строителство без хаос', desc: 'Шахматка, резервации с таймер, брокери, разсрочване по Акт 14/15/16 и ИИ консултант за купувачи. Първият месец е безплатно.'
},
ru: {
 nav: ['Проблемы', 'Решение', 'Почему мы', 'Цены', 'Вопросы'], login: 'Вход', pilot: 'Месяц бесплатно',
 eb: 'Для застройщиков новостроек',
 h1: 'Продавайте новостройку <span>без хаоса в продажах</span>',
 lead: 'Без Excel, двойных броней и споров с брокерами. Шахматка, брони с таймером, брокеры и покупатели из-за рубежа в одном кабинете, а рассрочка по Акт 14, 15 и 16 считается сама.',
 cta1: 'Месяц бесплатно', cta2: 'Смотреть демо-кабинет',
 trust: [['BG · RU · EN', 'интерфейс и Рада'], ['за вечер', 'импорт из Excel'], ['0 €', 'за брокеров и покупателей']],
 block: 'Блок А', acts: ['Акт 14 ✓', 'Акт 15 · 03.2027', 'Акт 16'], st: { f: 'Свободна', r: 'Бронь', c: 'Договор', s: 'Продана' }, stl: { r: 'бронь', c: 'договор', s: 'продана' },
 fl: [['Брокер Ирина Волкова забронировала А-4.3', 'до 07.12, 14:20 · клиент закреплён'], ['Рада, 02:14', '«Да, иностранец может купить. Рассрочка 30/40/30 по актам. Показ по видео в пятницу?»'], ['Платёж к Акт 15 · €57 000', 'напоминание покупателю отправлено']],
 p_eb: 'Знакомо?', p_h: 'Стройка идёт по плану. Продажи — нет.', p_l: 'Свободные квартиры, брони, брокеры и платежи живут в Excel, Viber и в голове одного менеджера. И всё это расходится.',
 pains: [
  ['🧩', 'Шахматка у каждого своя', 'В Excel отдела продаж одно, на сайте другое, у брокеров PDF-прайс месячной давности.', 'Что у вас ещё свободно с видом на море?'],
  ['⏳', 'Двойные брони', 'Одну квартиру держат два менеджера или два брокера. Просроченные брони никто не снимает.', 'Как продана? Мой клиент завтра с капаро!'],
  ['⚔️', 'Споры «чей клиент»', 'Брокер привёл покупателя, тот пришёл в офис напрямую. Комиссия и отношения с агентством рушатся.', 'Я показывал ему этот блок ещё в мае'],
  ['📣', 'Брокеров много, толку мало', 'Десятки агентств, рассылки прайсов, а кто реально продаёт — непонятно.', 'Пришлите актуальный прайс, пожалуйста'],
  ['🧾', 'Комиссии вручную', 'Разные проценты, бонусы, выплата после платежа клиента. Бухгалтер считает в таблице.', 'Когда мне выплатят за А-4.2?'],
  ['🏗️', 'Рассрочка по актам', 'Кто сколько заплатил, кому напомнить к Акт 14, кто просрочил — в голове и в банковской выписке.', 'А когда Акт 15? Мне надо готовить перевод'],
  ['🌍', 'Иностранцы пишут ночью', 'На русском, английском, польском. Не могут приехать, не понимают акты и расходы. Утром они уже у конкурента.', 'Can a foreigner buy? What are total costs?'],
  ['🤝', 'Покупатель «на зелено» нервничает', 'До нотариального акта у него только договор. Он хочет видеть, что стройка идёт, и звонит каждую неделю.', 'Пришлите фото, как там мой этаж']],
 stats: [['~20%', 'покупателей ушли с рынка осенью 2026: сделок меньше, хотя цены растут'], ['+15–18%', 'подорожала стройка за 2025 год, каждая непроданная квартира стоит дороже'], ['2–3%', 'комиссия брокеру: одна ошибка в споре — минус тысячи евро и минус агентство']],
 ba_eb: 'До и после', ba_h: 'Один экран вместо пяти таблиц и трёх чатов', ba_now: 'Сейчас', ba_us: 'С Огледко Build',
 bad: ['Excel-шахматка, которую обновляет один человек', 'Брони в Viber, снимаются «когда вспомнят»', 'PDF-прайсы брокерам по почте', 'Споры о клиентах решаются по памяти', 'Платежи по актам сверяются с выпиской', 'Иностранцам отвечают утром, если отвечают'],
 good: ['Живая шахматка: отдел продаж, брокеры и сайт видят одно и то же', 'Бронь с таймером, двойную бронь поставить невозможно', 'Брокеры видят наличие и цены в своём кабинете Огледко Pro', 'Клиент закрепляется за брокером с датой и временем', 'График по Акт 14/15/16, напоминания, просрочки, комиссии', 'Рада отвечает покупателям 24/7 на трёх языках и записывает на показ'],
 s_eb: 'Решение', s_h: 'Всё для продажи проекта: 12 модулей, уже работают', s_l: 'Включаете то, что нужно сейчас. Остальное ждёт, пока вырастете.',
 mods: [
  ['Продажи', 'Отдел продаж в одном окне', [['Шахматка', 'Блоки, входы, этажи, статусы, вид на море, импорт из Excel'], ['Бронь с таймером', '48–72 ч, автоснятие, продление, переход в договор'], ['Сделка и график', 'Капаро, договор, Акт 14/15/16, просрочки'], ['Цены и акции', 'Массовое изменение, акции со сроком, история цен, прайс в PDF']]],
  ['Брокеры', 'Сеть агентств без рассылок', [['Кабинет брокера', 'Наличие и цены в Огледко Pro, приглашение по ссылке'], ['Фиксация клиента', 'По телефону, кто первый — того клиент, срок защиты'], ['Комиссии', '% + бонус, «к выплате» после оплаты клиента, отметка выплаты']]],
  ['Покупатели', 'Продажи 24/7, в том числе за рубеж', [['Страница на портале', 'BG/RU/EN, живое наличие, заявки в кабинет'], ['Рада проекта', 'ИИ-консультант: цены, рассрочка, «может ли иностранец», запись'], ['Ход стройки', 'Фото, акты, готовность блоков, перевод на 3 языка'], ['Кабинет покупателя', 'График платежей, документы, переписка, без регистрации']]],
  ['Управление', 'Владельцу и команде', [['Аналитика', 'Темп продаж, деньги по графику вперёд, что уходит быстрее, лучшие брокеры'], ['Команда и роли', 'Руководитель, менеджеры, бухгалтер, технический руководитель: каждый видит своё']]]],
 u_eb: 'В чём уникальность', u_h: 'Мы даём не программу, а продажи', u_l: 'CRM — это таблица, которую надо наполнять. Агентство с эксклюзивом забирает проект. Огледко Build подключает вас к рынку, который уже работает в Огледко.',
 uq: [['1 экосистема', 'Брокеры и покупатели уже здесь', 'Брокеры Варны и Бургаса работают в Огледко Pro, покупатели из-за рубежа ищут жильё на портале Огледко. Ваш проект появляется у них сразу, без рекламы и рассылок.'],
  ['Акт 14·15·16', 'Сделано под Болгарию', 'Рассрочка по актам, капаро, предварительный договор, нотариус, вопросы иностранцев о покупке — всё по местной практике, а не перевод чужой CRM.'],
  ['24/7', 'Рада продаёт ночью', 'ИИ-консультант знает ваши цены, акции и график. Отвечает на трёх языках, записывает на показ и передаёт заявку отделу продаж.'],
  ['0 споров', 'Честные правила для брокеров', 'Фиксация клиента с датой и временем, видимые всем сроки и комиссии. Агентства охотнее продают тех, кто платит по правилам.'],
  ['×4 дешевле', 'Цена для застройщика на 1–3 дома', 'Похожие системы в Дубае стоят от $1 350 за проект в месяц. У нас — от €290, а брокеры и покупатели бесплатно.']],
 eco: [['Build', 'застройщик'], ['Pro', 'брокеры'], ['Портал', 'покупатели BG/RU/EN'], ['Owner', 'собственник после Акт 16']],
 c_h: 'Чем мы отличаемся', c_cols: ['Excel + Viber', 'CRM (Bitrix и т. п.)', 'Агентство с эксклюзивом', 'Огледко Build'], c_set: 'настраивать', c_hand: 'вручную', c_ag: 'у агентства', c_ex: 'эксклюзив',
 c_rows: ['Живая шахматка для брокеров', 'Бронь без дублей, с таймером', 'Фиксация клиента брокера', 'Рассрочка по актам', 'Готовая сеть брокеров и покупателей', 'ИИ-консультант на 3 языках', 'Проект остаётся вашим'],
 f_eb: 'Как начать', f_h: 'Первые брони — в ту же неделю',
 flow: [['Загрузите проект', 'Блоки и этажи — квартиры создадутся сами. Или импорт из вашего Excel.', 'вечер'], ['Позовите брокеров', 'Одна ссылка для агентств. Брокер входит в Огледко Pro и видит шахматку.', '10 минут'], ['Опубликуйте страницу', 'Фото, описание, Рада. Проект попадает на портал для иностранцев.', '30 минут'], ['Ведите сделки', 'Брони, договоры, график по актам, комиссии, кабинет покупателя.', 'каждый день']],
 pr_eb: 'Цены', pr_h: 'Платите за проект, а не за брокеров', pr_l: 'Брокеры и покупатели — бесплатно. Первый месяц — бесплатно для всех.', mo: '/ мес', first: 'Первый месяц',
 plans: [['Пробный месяц', '0 €', '1 месяц', 'Все 12 модулей, помощь с запуском', ['1 проект', 'Импорт квартир делаем мы', 'Знакомим с брокерами Огледко Pro', 'Без карты и обязательств'], 'Хочу месяц бесплатно'],
  ['Проект', '€290', '/ мес', 'Один жилой комплекс', ['Все модули', 'Команда до 10 человек', 'Каждый следующий +€29 / мес', 'Брокеры без лимита', 'Рада на 3 языках'], 'Начать'],
  ['Застройщик', '€590', '/ мес', 'До 3 проектов одновременно', ['Всё из «Проекта»', 'Команда до 20 человек', 'Каждый следующий +€29 / мес', 'Общая аналитика по проектам', 'Приоритетная поддержка'], 'Начать']],
 pr_note: 'Цены без НДС. Больше 3 проектов — индивидуально.',
 q_eb: 'Вопросы', q_h: 'Частые вопросы застройщиков',
 faq: [['Брокеры увидят мои внутренние заметки?', 'Нет. Брокер видит только наличие, цены, акции и свои брони. Заметки, клиенты других брокеров и платежи закрыты на уровне базы.'],
  ['Можно продавать только через свой отдел?', 'Да. Брокерский канал включается отдельно, проект можно не показывать в каталоге Pro.'],
  ['А нельзя обойтись ChatGPT?', 'ChatGPT пишет тексты, но не держит шахматку, брони с таймером, фиксацию клиентов от брокеров и график платежей по актам. Рада проекта отвечает покупателям 24/7 по живому наличию и ценам, а заявки сразу уходят в отдел продаж.'],
  ['У меня всё в Excel. Долго переносить?', 'Нет. Импорт шахматки из Excel, а в пробный месяц перенос делаем сами.'],
  ['Что видит покупатель?', 'Личную ссылку без регистрации: график платежей, документы, ход стройки, чат с отделом продаж.'],
  ['Рада не наобещает лишнего?', 'Рада отвечает только по вашим данным: цены и наличие из шахматки, остальное из ваших заметок. Всё, чего не знает, передаёт отделу продаж.'],
  ['Где хранятся данные?', 'На серверах в ЕС (Франкфурт). Каждый сотрудник видит только то, что разрешает его роль.']],
 fm_eb: 'Первый месяц бесплатно', fm_h: 'Покажем ваш проект в Огледко Build за 20 минут', fm_l: 'Оставьте контакт — созвонимся, загрузим одну секцию вашего проекта и покажем, как это выглядит для брокеров и покупателей.',
 fm: { name: 'Имя', co: 'Компания и проект', ph: 'Телефон или Viber', em: 'Имейл (по желанию)', units: 'Квартир в продаже', uo: ['до 50', '50–150', '150+'], consent: 'Согласен, чтобы со мной связались по Огледко Build.', send: 'Хочу месяц бесплатно', ok: 'Спасибо! Свяжемся с вами в течение рабочего дня.', err1: 'Напишите имя и телефон.', err2: 'Отметьте согласие.', err3: 'Не удалось отправить заявку. Попробуйте ещё раз чуть позже.', php: 'Иван Петров', cop: 'Морска Строй, ЖК «Морска звезда»' },
 foot: 'Огледко — цифровая экосистема для недвижимости: портал, Pro для брокеров, Owner для собственников, Build для застройщиков.',
 title: 'Огледко Build · Продажи новостроек без хаоса', desc: 'Шахматка, брони с таймером, брокеры, рассрочка по Акт 14/15/16 и ИИ-консультант для покупателей. Первый месяц бесплатно.'
},
en: {
 nav: ['Problems', 'Solution', 'Why us', 'Pricing', 'FAQ'], login: 'Sign in', pilot: 'First month free',
 eb: 'For new-build developers',
 h1: 'Sell your new development <span>without sales chaos</span>',
 lead: 'No Excel, no double reservations, no disputes with brokers. Chessboard, timed reservations, brokers and buyers from abroad in one workspace, and Act 14, 15 and 16 instalments are tracked for you.',
 cta1: 'First month free', cta2: 'See the demo workspace',
 trust: [['BG · RU · EN', 'interface and Rada'], ['one evening', 'Excel import'], ['€0', 'for brokers and buyers']],
 block: 'Block A', acts: ['Act 14 ✓', 'Act 15 · 03.2027', 'Act 16'], st: { f: 'Available', r: 'Reserved', c: 'Contract', s: 'Sold' }, stl: { r: 'reserved', c: 'contract', s: 'sold' },
 fl: [['Broker Irina Volkova reserved A-4.3', 'until 07.12, 14:20 · client registered'], ['Rada, 02:14', '“Yes, foreigners can buy. 30/40/30 instalments by act. Video viewing on Friday?”'], ['Act 15 payment · €57,000', 'reminder sent to the buyer']],
 p_eb: 'Sound familiar?', p_h: 'Construction is on schedule. Sales are not.', p_l: 'Available units, reservations, brokers and payments live in Excel, Viber and one manager’s head. And none of it matches.',
 pains: [
  ['🧩', 'Everyone has their own chessboard', 'The sales team’s Excel says one thing, the website another, brokers have last month’s PDF price list.', 'What’s still available with a sea view?'],
  ['⏳', 'Double reservations', 'Two managers or two brokers hold the same unit. Expired reservations are never released.', 'Sold? My client is coming tomorrow with a deposit!'],
  ['⚔️', '“Whose client is it?” disputes', 'A broker brought the buyer, who then walked into the office directly. The commission and the agency relationship fall apart.', 'I showed him this block back in May'],
  ['📣', 'Many brokers, few results', 'Dozens of agencies, price lists by email, and no idea who actually sells.', 'Please send the current price list'],
  ['🧾', 'Commissions by hand', 'Different rates, bonuses, payout after the client pays. The accountant tracks it in a spreadsheet.', 'When will I be paid for A-4.2?'],
  ['🏗️', 'Instalments by construction act', 'Who paid how much, whom to remind before Act 14, who is late — in someone’s head and the bank statement.', 'When is Act 15? I need to prepare the transfer'],
  ['🌍', 'Foreign buyers write at night', 'In Russian, English, Polish. They can’t come over and don’t understand acts and costs. By morning they’re with a competitor.', 'Can a foreigner buy? What are total costs?'],
  ['🤝', 'Off-plan buyers get nervous', 'Until the notary deed they only have a contract. They want to see progress and call every week.', 'Send a photo of my floor, please']],
 stats: [['~20%', 'of buyers left the market in autumn 2026: fewer deals even as prices rise'], ['+15–18%', 'rise in construction costs in 2025, so every unsold unit costs more'], ['2–3%', 'broker commission: one mistake in a dispute costs thousands and an agency']],
 ba_eb: 'Before and after', ba_h: 'One screen instead of five spreadsheets and three chats', ba_now: 'Today', ba_us: 'With Ogledko Build',
 bad: ['An Excel chessboard updated by one person', 'Reservations in Viber, released “when someone remembers”', 'PDF price lists emailed to brokers', 'Client disputes settled from memory', 'Act payments checked against the bank statement', 'Foreign buyers get a reply in the morning, if at all'],
 good: ['A live chessboard: sales, brokers and website see the same thing', 'Timed reservations, double booking is impossible', 'Brokers see availability and prices in their Ogledko Pro workspace', 'Each client is registered to a broker with date and time', 'Act 14/15/16 schedule, reminders, overdue payments, commissions', 'Rada answers buyers 24/7 in three languages and books viewings'],
 s_eb: 'The solution', s_h: 'Everything to sell your project: 12 modules, already live', s_l: 'Turn on what you need now. The rest is ready when you grow.',
 mods: [
  ['Sales', 'Your sales team on one screen', [['Chessboard', 'Blocks, entrances, floors, statuses, sea view, Excel import'], ['Timed reservation', '48–72 h, auto-release, extension, conversion to contract'], ['Deal and schedule', 'Deposit, contract, Act 14/15/16, overdue payments'], ['Prices and offers', 'Bulk changes, time-limited offers, price history, PDF price list']]],
  ['Brokers', 'An agency network without mailings', [['Broker workspace', 'Availability and prices in Ogledko Pro, invitation by link'], ['Client registration', 'By phone, first come first served, protection period'], ['Commissions', '% + bonus, “due” after the client pays, payout tracking']]],
  ['Buyers', 'Sales 24/7, including abroad', [['Portal page', 'BG/RU/EN, live availability, inquiries to your workspace'], ['Project Rada', 'AI consultant: prices, instalments, “can a foreigner buy”, bookings'], ['Construction updates', 'Photos, acts, block progress, translated into 3 languages'], ['Buyer cabinet', 'Payment schedule, documents, messages, no sign-up']]],
  ['Management', 'For the owner and the team', [['Analytics', 'Sales pace, cash by schedule, what sells faster, top brokers'], ['Team and roles', 'Head of sales, managers, accountant, site manager: each sees their part']]]],
 u_eb: 'What makes us different', u_h: 'We give you sales, not just software', u_l: 'A CRM is a spreadsheet you have to fill in. An exclusive agency takes over your project. Ogledko Build connects you to a market that already runs on Ogledko.',
 uq: [['1 ecosystem', 'Brokers and buyers are already here', 'Brokers in Varna and Burgas work in Ogledko Pro, and buyers from abroad search for homes on the Ogledko portal. Your project reaches them right away, with no ads or mailings.'],
  ['Act 14·15·16', 'Built for Bulgaria', 'Instalments by act, deposit, preliminary contract, notary, foreigners’ questions about buying — all following local practice, not a translated foreign CRM.'],
  ['24/7', 'Rada sells at night', 'The AI consultant knows your prices, offers and schedule. It answers in three languages, books viewings and passes the lead to sales.'],
  ['0 disputes', 'Fair rules for brokers', 'Client registration with date and time, deadlines and commissions visible to all. Agencies prefer to sell for developers who pay by the rules.'],
  ['4× cheaper', 'Pricing for developers with 1–3 buildings', 'Similar systems in Dubai cost from $1,350 per project per month. Ours start at €290, and brokers and buyers are free.']],
 eco: [['Build', 'developer'], ['Pro', 'brokers'], ['Portal', 'buyers BG/RU/EN'], ['Owner', 'owner after Act 16']],
 c_h: 'How we compare', c_cols: ['Excel + Viber', 'CRM (Bitrix etc.)', 'Exclusive agency', 'Ogledko Build'], c_set: 'set up yourself', c_hand: 'by hand', c_ag: 'agency only', c_ex: 'exclusive',
 c_rows: ['Live chessboard for brokers', 'Timed reservations, no duplicates', 'Broker client registration', 'Instalments by act', 'Ready network of brokers and buyers', 'AI consultant in 3 languages', 'The project stays yours'],
 f_eb: 'How to start', f_h: 'First reservations the same week',
 flow: [['Upload the project', 'Blocks and floors — units are created automatically. Or import your Excel.', 'one evening'], ['Invite brokers', 'One link for agencies. Brokers sign in to Ogledko Pro and see the chessboard.', '10 minutes'], ['Publish the page', 'Photos, description, Rada. The project appears on the portal for foreign buyers.', '30 minutes'], ['Run your deals', 'Reservations, contracts, act schedules, commissions, buyer cabinet.', 'every day']],
 pr_eb: 'Pricing', pr_h: 'Pay per project, not per broker', pr_l: 'Brokers and buyers are free. The first month is free for everyone.', mo: '/ month', first: 'First month',
 plans: [['Trial month', '€0', '1 month', 'All 12 modules, help with setup', ['1 project', 'We import your units', 'We introduce you to Ogledko Pro brokers', 'No card, no commitment'], 'Get a free month'],
  ['Project', '€290', '/ month', 'One residential complex', ['All modules', 'Team of up to 10 people', 'Each extra person +€29 / month', 'Unlimited brokers', 'Rada in 3 languages'], 'Start'],
  ['Developer', '€590', '/ month', 'Up to 3 projects at once', ['Everything in “Project”', 'Team of up to 20 people', 'Each extra person +€29 / month', 'Analytics across projects', 'Priority support'], 'Start']],
 pr_note: 'Prices exclude VAT. More than 3 projects — custom pricing.',
 q_eb: 'FAQ', q_h: 'Questions developers ask',
 faq: [['Will brokers see my internal notes?', 'No. Brokers see only availability, prices, offers and their own reservations. Notes, other brokers’ clients and payments are locked at the database level.'],
  ['Can I sell only through my own team?', 'Yes. The broker channel is switched on separately, and the project can stay out of the Pro catalogue.'],
  ['Can’t we just use ChatGPT?', 'ChatGPT writes texts, but it doesn’t keep the chessboard, timed reservations, broker client registration or the payment schedule by acts. The project’s Rada answers buyers 24/7 from live availability and prices, and inquiries go straight to sales.'],
  ['Everything is in Excel. Is migration slow?', 'No. Import the chessboard from Excel, and during the trial month we do the migration for you.'],
  ['What does the buyer see?', 'A personal link with no sign-up: payment schedule, documents, construction updates, chat with sales.'],
  ['Won’t Rada over-promise?', 'Rada answers only from your data: prices and availability from the chessboard, the rest from your notes. Anything it doesn’t know goes to your sales team.'],
  ['Where is the data stored?', 'On servers in the EU (Frankfurt). Each team member sees only what their role allows.']],
 fm_eb: 'First month free', fm_h: 'We’ll show your project in Ogledko Build in 20 minutes', fm_l: 'Leave your contact — we’ll call, load one section of your project and show how it looks for brokers and buyers.',
 fm: { name: 'Name', co: 'Company and project', ph: 'Phone or Viber', em: 'Email (optional)', units: 'Units for sale', uo: ['up to 50', '50–150', '150+'], consent: 'I agree to be contacted about Ogledko Build.', send: 'Get a free month', ok: 'Thank you! We’ll get back to you within one business day.', err1: 'Please enter your name and phone.', err2: 'Please tick the consent box.', err3: 'We couldn’t send your request. Please try again shortly.', php: 'Ivan Petrov', cop: 'Morska Stroy, Morska Zvezda complex' },
 foot: 'Ogledko — a digital real estate ecosystem: portal, Pro for brokers, Owner for owners, Build for developers.',
 title: 'Ogledko Build · New-build sales without chaos', desc: 'Chessboard, timed reservations, brokers, Act 14/15/16 instalments and an AI consultant for buyers. First month free.'
}};

(function () {
 const L = ['bg', 'ru', 'en'].includes(window.OG_LANG) ? window.OG_LANG : 'bg';
 const t = window.BLT[L];
 const $ = id => document.getElementById(id);
 const e = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
 document.documentElement.lang = L; document.title = t.title;
 const md = document.querySelector('meta[name=description]'); if (md) md.content = t.desc;
 const ids = ['pain', 'sol', 'why', 'price', 'faq'];
 $('nav').innerHTML = t.nav.map((n, i) => `<a href="#${ids[i]}">${e(n)}</a>`).join('');
 $('login').textContent = t.login; $('pilot').textContent = t.pilot;
 // hero
 $('hero').innerHTML = `<span class="eb">${e(t.eb)}</span><h1>${t.h1}</h1><p class="l">${e(t.lead)}</p>
  <div class="cta"><a class="btn p" href="#form">${e(t.cta1)}</a><a class="btn s" href="/build/app/?demo">${e(t.cta2)}</a></div>
  <div class="trust">${t.trust.map(x => `<span><b>${e(x[0])}</b>${e(x[1])}</span>`).join('')}</div>`;
 const stt = ['s', 's', 'c', 's', 'f', 's', 'r', 'f', 's', 'c', 'f', 'f', 's', 's', 'r', 'c', 'f', 's', 's', 'f', 'c', 'f', 's', 'r', 's', 's', 'f', 's', 's', 'c', 'f', 's', 's', 'f', 's', 'c', 's', 's', 'f', 'f'];
 const pr = [86, 152, 150, 203, 87, 145, 154, 198]; const A = L === 'en' ? 'A' : 'А'; let g = '';
 for (let f = 5; f >= 1; f--) { g += `<div class="fl">${f}</div>`; for (let k = 0; k < 8; k++) { const s = stt[(5 - f) * 8 + k]; g += `<div class="u ${s}${f === 4 && k === 2 ? ' hl' : ''}"><b>${A}-${f}.${k + 1}</b>${s === 'f' ? '€' + pr[k] + 'k' : e(t.stl[s])}</div>` } }
 $('board').innerHTML = `<div class="bh"><b>${e(t.block)}</b><div class="acts"><span>${e(t.acts[0])}</span><span class="n">${e(t.acts[1])}</span><span class="f">${e(t.acts[2])}</span></div></div>
  <div class="grid">${g}</div>
  <div class="lg">${[['f', 'var(--green-500)'], ['r', 'var(--amber-500)'], ['c', 'var(--blue-500)'], ['s', 'var(--linen-400)']].map(x => `<span><i style="background:${x[1]}"></i>${e(t.st[x[0]])}</span>`).join('')}</div>
  <div class="float f2"><b><span class="dot"></span>${e(t.fl[0][0])}</b><small>${e(t.fl[0][1])}</small></div>
  <div class="float f3"><b>${e(t.fl[1][0])}</b><small>${e(t.fl[1][1])}</small></div>
  <div class="float f1"><b>${e(t.fl[2][0])}</b><small>${e(t.fl[2][1])}</small></div>`;
 const sh = (eb, h, l, c) => `<div class="sh${c ? ' center' : ''}"><span class="eb">${e(eb)}</span><h2>${e(h)}</h2>${l ? `<p>${e(l)}</p>` : ''}</div>`;
 const SC = window.BPS ? BPS.html(L) : null;
 $('pain').innerHTML = `<div class="w">${sh(t.p_eb, t.p_h, t.p_l)}<div class="pains">${t.pains.map((p, i) => `<div class="pn${SC ? ' hs' : ''}">${SC ? SC[i] : `<div class="ic">${p[0]}</div>`}<h3>${e(p[1])}</h3><p>${e(p[2])}</p><q>${e(p[3])}</q></div>`).join('')}</div>
  <div class="stat">${t.stats.map(s => `<div><b>${e(s[0])}</b><span>${e(s[1])}</span></div>`).join('')}</div></div>`;
 if (SC) BPS.start($('pain'));
 $('ba').innerHTML = `<div class="w">${sh(t.ba_eb, t.ba_h, '', 1)}<div class="ba"><div class="col bad"><h3>${e(t.ba_now)}</h3><ul>${t.bad.map(x => `<li>${e(x)}</li>`).join('')}</ul></div><div class="arr">→</div>
  <div class="col good"><h3>${e(t.ba_us)}</h3><ul>${t.good.map(x => `<li>${e(x)}</li>`).join('')}</ul></div></div></div>`;
 $('sol').innerHTML = `<div class="w">${sh(t.s_eb, t.s_h, t.s_l)}<div class="mods">${t.mods.map((m, i) => `<div class="mg c${i + 1}"><h3><span class="n">${e(m[0])}</span></h3><p>${e(m[1])}</p>${m[2].map(x => `<div class="it"><b>${e(x[0])}</b><span>${e(x[1])}</span></div>`).join('')}</div>`).join('')}</div></div>`;
 const Y = '<td class="y">✓</td>', N = '<td class="no">—</td>', P = x => `<td class="pt">${e(x)}</td>`, U = '<td class="us">✓</td>';
 const rows = [[N, P(t.c_set), P(t.c_ag)], [N, P(t.c_set), N], [N, N, N], [P(t.c_hand), P(t.c_set), N], [N, N, Y], [N, N, N], [Y, Y, `<td class="no">${e(t.c_ex)}</td>`]];
 const u0 = t.uq[0];
 $('why').innerHTML = `<div class="w">${sh(t.u_eb, t.u_h, t.u_l)}<div class="uq">
  <div class="uc big"><div class="k">${e(u0[0])}</div><h3>${e(u0[1])}</h3><p>${e(u0[2])}</p><div class="eco">${t.eco.map(x => `<span>${e(x[0])}<small>${e(x[1])}</small></span>`).join('')}</div></div>
  ${t.uq.slice(1).map(u => `<div class="uc"><div class="k">${e(u[0])}</div><h3>${e(u[1])}</h3><p>${e(u[2])}</p></div>`).join('')}</div>
  <h3 style="font-size:20px;margin:40px 0 14px">${e(t.c_h)}</h3>
  <div style="overflow-x:auto"><table class="cmp"><tr><th></th>${t.c_cols.map((c, i) => `<th${i === 3 ? ' class="us"' : ''}>${e(c)}</th>`).join('')}</tr>
  ${t.c_rows.map((r, i) => `<tr><td>${e(r)}</td>${rows[i].join('')}${U}</tr>`).join('')}</table></div></div>`;
 $('start').innerHTML = `<div class="w">${sh(t.f_eb, t.f_h)}<div class="flow">${t.flow.map(f => `<div class="st"><h3>${e(f[0])}</h3><p>${e(f[1])}</p><small>${e(f[2])}</small></div>`).join('')}</div></div>`;
 $('price').innerHTML = `<div class="w">${sh(t.pr_eb, t.pr_h, t.pr_l, 1)}<div class="pr">${t.plans.map((p, i) => `<div class="pc${i === 0 ? ' hot' : ''}"${i === 0 ? ` data-first="${e(t.first)}"` : ''}><h3>${e(p[0])}</h3><div class="pp">${e(p[1])} <small>${e(p[2])}</small></div><span class="mute">${e(p[3])}</span><ul>${p[4].map(x => `<li>${e(x)}</li>`).join('')}</ul><a class="btn ${i === 0 ? 'p' : 's'}" href="#form">${e(p[5])}</a></div>`).join('')}</div><div class="note">${e(t.pr_note)}</div></div>`;
 $('faq').innerHTML = `<div class="w">${sh(t.q_eb, t.q_h)}<div class="faq">${t.faq.map(q => `<div class="fq"><b>${e(q[0])}</b><p>${e(q[1])}</p></div>`).join('')}</div></div>`;
 const m = t.fm;
 $('form').innerHTML = `<div class="w"><div class="final"><div><span class="eb" style="background:rgba(255,255,255,.12);color:#ffb3bf">${e(t.fm_eb)}</span><h2>${e(t.fm_h)}</h2><p>${e(t.fm_l)}</p></div>
  <form class="form" id="lf" novalidate><label>${e(m.name)}<input name="name" maxlength="80" autocomplete="name" placeholder="${e(m.php)}"></label><label>${e(m.co)}<input name="co" maxlength="160" autocomplete="organization" placeholder="${e(m.cop)}"></label>
  <div class="two"><label>${e(m.ph)}<input name="phone" type="tel" maxlength="40" autocomplete="tel" placeholder="+359 88 123 4567"></label><label>${e(m.em)}<input name="email" type="email" maxlength="120" autocomplete="email" placeholder="you@firm.bg"></label></div>
  <label>${e(m.units)}<select name="units">${m.uo.map(o => `<option>${e(o)}</option>`).join('')}</select></label>
  <input name="hp" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
  <label class="ck"><input type="checkbox" name="consent"> <span>${e(m.consent)}</span></label>
  <button class="btn p" type="submit" style="justify-content:center">${e(m.send)}</button><div class="err" id="lerr"></div><div class="okm" id="lok">${e(m.ok)}</div></form></div></div>`;
 $('foot').textContent = t.foot;
 const f = $('lf');
 f.addEventListener('submit', async ev => {
  ev.preventDefault(); const d = Object.fromEntries(new FormData(f)); const er = $('lerr'); er.style.display = 'none';
  if (!String(d.name || '').trim() || !String(d.phone || '').trim()) { er.textContent = m.err1; er.style.display = 'block'; return }
  if (!d.consent) { er.textContent = m.err2; er.style.display = 'block'; return }
  const b = f.querySelector('button'); b.disabled = true;
  const body = { act: 'investor_lead', ts: (window.OGTS ? await OGTS.token() : ''), kind: 'developer', name: d.name, phone: d.phone, email: d.email, amount: 'Build · ' + d.units, note: 'Огледко Build, месец безплатно. ' + (d.co || ''), hp: d.hp, consent: true, lang: L };
  try {
   const r = await fetch('https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?pub=1', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(body) });
   const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw 0;
   [...f.children].forEach(c => { if (c.id !== 'lok') c.style.display = 'none' }); $('lok').style.display = 'block';
  } catch (_) { er.textContent = m.err3; er.style.display = 'block'; b.disabled = false }
 });
})();
