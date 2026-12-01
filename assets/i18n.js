// Ogledko UI translations. Source language is Bulgarian; the page is rendered in BG and
// text nodes / placeholders are swapped to RU or EN. User data and client documents are not touched.
(function () {
  const D = {
    // navigation and common
    'Днес': ['Сегодня', 'Today'], 'Секретар': ['Секретарь', 'Secretary'], 'Клиенти': ['Клиенты', 'Clients'],
    'Огледи': ['Показы', 'Viewings'], 'Имоти': ['Объекты', 'Properties'], 'Профил': ['Профиль', 'Profile'],
    'Кабинет · Огледко': ['Кабинет · Огледко', 'Dashboard · Ogledko'], 'Огледко': ['Огледко', 'Ogledko'],
    'Зареждане…': ['Загрузка…', 'Loading…'], 'Запази': ['Сохранить', 'Save'], 'Запазено': ['Сохранено', 'Saved'],
    'Запазено.': ['Сохранено.', 'Saved.'], 'Отказ': ['Отмена', 'Cancel'], 'Назад': ['Назад', 'Back'], 'Напред': ['Далее', 'Next'],
    'Изтрий': ['Удалить', 'Delete'], 'Редактирай': ['Редактировать', 'Edit'], 'Редактиране': ['Редактирование', 'Editing'],
    'Промени': ['Изменить', 'Edit'], 'Копирай': ['Копировать', 'Copy'], 'Изпрати': ['Отправить', 'Send'], 'Обнови': ['Обновить', 'Refresh'],
    'Готово': ['Готово', 'Done'], 'Изчисти': ['Очистить', 'Clear'], 'Махни': ['Убрать', 'Remove'], 'Изход': ['Выйти', 'Sign out'],
    'Всички': ['Все', 'All'], 'Нови': ['Новые', 'New'], 'скоро': ['скоро', 'soon'], 'Търси': ['Ищет', 'Looking for'],
    'Грешка:': ['Ошибка:', 'Error:'], 'Грешка при зареждане:': ['Ошибка загрузки:', 'Loading error:'],
    'Не успяхме да запазим:': ['Не удалось сохранить:', 'Could not save:'], 'Не успяхме да запишем:': ['Не удалось записать:', 'Could not book:'],
    'Не успяхме:': ['Не получилось:', 'Failed:'], 'Не се изпрати:': ['Не отправлено:', 'Not sent:'],
    'Сигурни ли сте? Натиснете пак': ['Вы уверены? Нажмите ещё раз', 'Are you sure? Tap again'],
    'Сигурни ли сте? Натиснете пак, за да изтриете': ['Вы уверены? Нажмите ещё раз, чтобы удалить', 'Are you sure? Tap again to delete'],
    'Сигурни ли сте? Снимките също ще се изтрият. Натиснете пак': ['Вы уверены? Фото тоже удалятся. Нажмите ещё раз', 'Are you sure? Photos will be deleted too. Tap again'],
    'Браузърът не позволи копиране': ['Браузер не разрешил копирование', 'The browser blocked copying'],
    'Предишна седмица': ['Предыдущая неделя', 'Previous week'], 'Следваща седмица': ['Следующая неделя', 'Next week'],
    'днес': ['сегодня', 'today'], 'ден': ['день', 'day'], 'дни': ['дней', 'days'], 'мин': ['мин', 'min'], 'огл.': ['пок.', 'view.'],
    'на месец': ['в месяц', 'per month'], 'мес.': ['мес.', 'mo.'], 'до': ['до', 'until'], 'от': ['из', 'of'],

    // onboarding / profile form
    'Добре дошли!': ['Добро пожаловать!', 'Welcome!'],
    'Няколко данни за вас. Ще ги използваме в PDF презентациите и когато секретарят се представя на клиентите.': ['Немного о вас. Это попадёт в PDF-презентации, и так секретарь будет представляться клиентам.', 'A few details about you. We use them in PDF presentations and when the secretary introduces itself to clients.'],
    'Име и фамилия': ['Имя и фамилия', 'Full name'], 'Агенция': ['Агентство', 'Agency'], 'Агенция, ако има': ['Агентство, если есть', 'Agency, if any'],
    'Град': ['Город', 'City'], 'Телефон за клиенти': ['Телефон для клиентов', 'Phone for clients'], 'Профилът е създаден': ['Профиль создан', 'Profile created'],

    // today
    'Огледи днес': ['Показы сегодня', "Today's viewings"], 'Днес няма огледи.': ['Сегодня показов нет.', 'No viewings today.'],
    'Запишете оглед': ['Запишите показ', 'Book a viewing'], 'Отворени задачи': ['Открытые задачи', 'Open tasks'],
    'Няма отворени задачи': ['Открытых задач нет', 'No open tasks'], 'Първи стъпки': ['Первые шаги', 'First steps'],
    'Добавете първия клиент': ['Добавьте первого клиента', 'Add your first client'], 'Запишете първия оглед': ['Запишите первый показ', 'Book your first viewing'],
    'Добавете първия имот': ['Добавьте первый объект', 'Add your first property'], 'Първият клиент в Telegram': ['Первый клиент в Telegram', 'First client in Telegram'],
    'Включете известията в Telegram': ['Включите уведомления в Telegram', 'Turn on Telegram notifications'], 'Публикувайте в alo.bg': ['Опубликуйте на alo.bg', 'Publish on alo.bg'],
    'Искате да видите как ще изглежда всичко?': ['Хотите посмотреть, как всё будет выглядеть?', 'Want to see how everything will look?'], 'Отворете демото': ['Откройте демо', 'Open the demo'],
    'Чакат вас': ['Ждут вас', 'Waiting for you'], 'Чака вас': ['Ждёт вас', 'Waiting for you'], 'Нови клиенти за денонощие': ['Новые клиенты за сутки', 'New clients, last 24 h'],
    'Секретарят предаде разговора на вас': ['Секретарь передал разговор вам', 'The secretary handed the chat to you'],
    'Известия': ['Уведомления', 'Notifications'], 'Известия в Telegram': ['Уведомления в Telegram', 'Telegram notifications'],
    'Включени': ['Включены', 'On'], 'Изключени': ['Выключены', 'Off'], 'Включи': ['Включить', 'Turn on'], 'Изключи': ['Выключить', 'Turn off'],
    'Включи известия': ['Включить уведомления', 'Turn on notifications'], 'Включих ги': ['Я включил', "I've turned them on"],
    'Нов клиент, разговор, който чака вас, записан оглед, и сводка всяка сутрин в 8:00.': ['Новый клиент, разговор, который ждёт вас, записанный показ и сводка каждое утро в 8:00.', 'New client, a chat waiting for you, a booked viewing, and a summary every morning at 8:00.'],
    'Секретарят ще ви пише, когато клиент чака вас или е записан оглед, а всяка сутрин в 8:00 ще идва сводка за деня. Отворете връзката от телефона и натиснете „Старт“.': ['Секретарь напишет вам, когда клиент ждёт вас или записан показ, а каждое утро в 8:00 придёт сводка дня. Откройте ссылку на телефоне и нажмите «Старт».', 'The secretary will message you when a client is waiting or a viewing is booked, and every morning at 8:00 you get a summary of the day. Open the link on your phone and tap “Start”.'],
    'Известията са включени': ['Уведомления включены', 'Notifications on'], 'Известията са изключени': ['Уведомления выключены', 'Notifications off'],

    // secretary
    'Включен': ['Включён', 'On'], 'Изключен': ['Выключен', 'Off'], 'Включи или изключи секретаря': ['Включить или выключить секретаря', 'Turn the secretary on or off'],
    'Секретарят е включен': ['Секретарь включён', 'Secretary is on'], 'Секретарят е изключен': ['Секретарь выключен', 'Secretary is off'],
    'Дайте тази връзка на клиентите или я сложете в обявите. Който пише по нея, говори с вашия секретар.': ['Дайте эту ссылку клиентам или поставьте в объявления. Кто пишет по ней, говорит с вашим секретарём.', 'Give this link to clients or put it in your listings. Whoever writes through it talks to your secretary.'],
    'Ботът още не е свързан. Щом го включим, тук ще се появи вашата лична връзка за клиентите.': ['Бот ещё не подключён. Как только включим, здесь появится ваша личная ссылка для клиентов.', "The bot isn't connected yet. Once it is, your personal client link will appear here."],
    'Връзката е копирана': ['Ссылка скопирована', 'Link copied'], 'и Viber идват по-късно.': ['и Viber появятся позже.', 'and Viber are coming later.'],
    'Разговори': ['Разговоры', 'Chats'], 'Настройки': ['Настройки', 'Settings'], 'Секретарят води': ['Ведёт секретарь', 'Secretary handling'],
    'Вие водите': ['Ведёте вы', 'You are handling'], 'Приключени': ['Завершённые', 'Closed'], 'Приключен': ['Завершён', 'Closed'], 'Поемам аз': ['Беру на себя', "I'll take it"],
    'Карта на клиента ›': ['Карточка клиента ›', 'Client card ›'], 'Няма съобщения': ['Сообщений нет', 'No messages'], 'Няма разговори тук': ['Здесь нет разговоров', 'No chats here'],
    'Още няма разговори': ['Разговоров пока нет', 'No chats yet'], 'Клиент': ['Клиент', 'Client'], 'Вие': ['Вы', 'You'],
    'Когато клиент пише на секретаря в Telegram, разговорът ще се появи тук, а клиентът ще влезе в „Клиенти“.': ['Когда клиент напишет секретарю в Telegram, разговор появится здесь, а клиент попадёт в «Клиенты».', 'When a client writes to the secretary in Telegram, the chat appears here and the client is added to “Clients”.'],
    'Напишете на клиента. Отива направо в Telegram, а секретарят спира да отговаря.': ['Напишите клиенту. Сообщение уйдёт прямо в Telegram, а секретарь перестанет отвечать.', 'Write to the client. It goes straight to Telegram and the secretary stops replying.'],
    'Изпратено в Telegram': ['Отправлено в Telegram', 'Sent to Telegram'],
    'Тон': ['Тон', 'Tone'], 'Приятелски': ['Дружелюбный', 'Friendly'], 'Делови': ['Деловой', 'Business'], 'Кратък': ['Краткий', 'Short'],
    'Езици, на които отговаря': ['Языки, на которых отвечает', 'Reply languages'], 'Нужен е поне един език': ['Нужен хотя бы один язык', 'At least one language is required'],
    'Какво да пита клиента': ['О чём спрашивать клиента', 'What to ask the client'], 'Кога да предаде на вас': ['Когда передавать вам', 'When to hand over to you'], 'Правила': ['Правила', 'Rules'],
    'Допълнително за секретаря': ['Дополнительно для секретаря', 'Extra instructions'],
    'Напр.: комисионна 3%, не работя с имоти извън Варна, огледите в неделя само следобед': ['Напр.: комиссия 3%, не работаю с объектами за пределами Варны, показы в воскресенье только после обеда', 'E.g. 3% commission, no properties outside Varna, Sunday viewings only in the afternoon'],
    'Бюджет': ['Бюджет', 'Budget'], 'Плащане: в брой или ипотека': ['Оплата: наличные или ипотека', 'Payment: cash or mortgage'],
    'Кога планира да купи или да се нанесе': ['Когда планирует купить или въехать', 'When they plan to buy or move in'],
    'За наем: деца и домашни любимци': ['Для аренды: дети и домашние животные', 'For rent: children and pets'],
    'Телефон, ако пише от портал': ['Телефон, если пишет с портала', 'Phone, if writing from a portal'],
    'Пазарлък за цената': ['Торг по цене', 'Price negotiation'], 'Правни въпроси и документи': ['Юридические вопросы и документы', 'Legal questions and documents'],
    'Оплаквания и недоволство': ['Жалобы и недовольство', 'Complaints'], 'Молба за обаждане': ['Просьба перезвонить', 'Call-back request'],
    'Клиентът иска жив човек': ['Клиент хочет живого человека', 'Client wants a human'],
    'Точен адрес само след потвърден оглед': ['Точный адрес только после подтверждённого показа', 'Exact address only after a confirmed viewing'],
    'Записва само в свободни часове от календара': ['Записывает только в свободные часы календаря', 'Books only free calendar slots'],
    'Ако имотът е продаден, предлага подобни': ['Если объект продан, предлагает похожие', 'If a property is sold, suggests similar ones'],
    'Не обещава отстъпки и срокове за сделка': ['Не обещает скидок и сроков сделки', 'Never promises discounts or deal dates'],
    'Разговор със секретаря': ['Разговор с секретарём', 'Chat with the secretary'],
    'Тук ще е историята на разговора, когато секретарят започне да води клиентите.': ['Здесь будет история разговора, когда секретарь начнёт вести клиентов.', 'The chat history will appear here once the secretary starts handling clients.'],

    // clients
    'Добави клиент': ['Добавить клиента', 'Add client'], 'Добави клиента': ['Добавить клиента', 'Add client'], 'Нов клиент': ['Новый клиент', 'New client'],
    'Търсене по име, телефон или имот': ['Поиск по имени, телефону или объекту', 'Search by name, phone or property'],
    'Още няма клиенти': ['Клиентов пока нет', 'No clients yet'],
    'Добавете първия клиент ръчно. Когато секретарят заработи, клиентите от WhatsApp и Telegram ще се появяват тук сами.': ['Добавьте первого клиента вручную. Когда секретарь заработает, клиенты из WhatsApp и Telegram будут появляться здесь сами.', 'Add your first client by hand. Once the secretary is running, clients from WhatsApp and Telegram will show up here on their own.'],
    'Клиентите ще се появяват тук сами, щом секретарят започне да води разговорите.': ['Клиенты будут появляться здесь сами, как только секретарь начнёт вести разговоры.', 'Clients will appear here on their own once the secretary starts handling chats.'],
    'Никого не намерихме. Опитайте друг етап или име.': ['Никого не нашли. Попробуйте другой этап или имя.', 'Nobody found. Try another stage or name.'],
    'Нов': ['Новый', 'New'], 'Квалифициран': ['Квалифицирован', 'Qualified'], 'Оглед': ['Показ', 'Viewing'], 'Преговори': ['Переговоры', 'Negotiation'],
    'Сделка': ['Сделка', 'Deal'], 'Сделки': ['Сделки', 'Deals'], 'Фуния': ['Воронка', 'Pipeline'], 'Етап': ['Этап', 'Stage'],
    'Горещ': ['Горячий', 'Hot'], 'Горещ клиент': ['Горячий клиент', 'Hot client'], 'Име*': ['Имя*', 'Name*'], 'Телефон': ['Телефон', 'Phone'], 'Имейл': ['Email', 'Email'],
    'Какво търси': ['Что ищет', 'Looking for'], 'Какъв имот търси': ['Какой объект ищет', 'What property they want'],
    'Плащане': ['Оплата', 'Payment'], 'Срокове': ['Сроки', 'Timing'], 'Език': ['Язык', 'Language'], 'Източник': ['Источник', 'Source'], 'Бележка': ['Заметка', 'Note'],
    'Задачи': ['Задачи', 'Tasks'], 'Задачи:': ['Задачи:', 'Tasks:'], 'Още няма задачи': ['Задач пока нет', 'No tasks yet'],
    'Нова задача, напр. „Изпрати плана“': ['Новая задача, напр. «Отправить план»', 'New task, e.g. “Send the floor plan”'],
    'Изтрий клиента': ['Удалить клиента', 'Delete client'], 'Клиентът е изтрит': ['Клиент удалён', 'Client deleted'], 'Клиентът е обновен': ['Клиент обновлён', 'Client updated'],
    'Изтрит клиент': ['Удалённый клиент', 'Deleted client'], 'Обади се': ['Позвонить', 'Call'], 'Препоръка': ['Рекомендация', 'Referral'], 'Обаждане': ['Звонок', 'Phone call'],
    'В брой': ['Наличные', 'Cash'], 'Ипотека': ['Ипотека', 'Mortgage'], 'Ипотека, одобрена': ['Ипотека одобрена', 'Mortgage approved'], 'няма телефон': ['нет телефона', 'no phone'],
    'Предстоящи огледи ·': ['Предстоящие показы ·', 'Upcoming viewings ·'], 'Запиши оглед': ['Записать на показ', 'Book viewing'],
    'Запиши оглед за имота': ['Записать на показ по объекту', 'Book a viewing for this property'],
    'Добавена е задача „Да се обадя след 2 дни“.': ['Добавлена задача «Позвонить через 2 дня».', 'Task added: “Call back in 2 days”.'],
    'Клиентът е преместен в етап „Преговори“.': ['Клиент переведён на этап «Переговоры».', 'Client moved to “Negotiation”.'],
    'Клиентът е върнат в етап „Квалифициран“, за да му предложите други имоти.': ['Клиент возвращён на этап «Квалифицирован», чтобы предложить ему другие объекты.', 'Client moved back to “Qualified” so you can offer other properties.'],

    // viewings
    'Нов оглед': ['Новый показ', 'New viewing'], 'Свободно · запиши клиент': ['Свободно · записать клиента', 'Free · book a client'],
    'Няма записани огледи': ['Записанных показов нет', 'No booked viewings'], 'Още няма огледи': ['Показов пока нет', 'No viewings yet'],
    'Първо добавете клиент': ['Сначала добавьте клиента', 'Add a client first'], 'Огледът се записва за конкретен клиент.': ['Показ записывается на конкретного клиента.', 'A viewing is booked for a specific client.'],
    'Дата и час': ['Дата и время', 'Date and time'], 'Продължителност': ['Длительность', 'Duration'], 'Адрес': ['Адрес', 'Address'], 'Имот': ['Объект', 'Property'],
    'Имот от вашите': ['Объект из ваших', 'One of your properties'], 'Запиши огледа': ['Записать показ', 'Book viewing'], 'Огледът е записан': ['Показ записан', 'Viewing booked'],
    'Огледът е изтрит': ['Показ удалён', 'Viewing deleted'], 'Изтрий огледа': ['Удалить показ', 'Delete viewing'], 'Маршрут': ['Маршрут', 'Directions'], 'Статус': ['Статус', 'Status'],
    'Планиран': ['Запланирован', 'Planned'], 'Потвърден': ['Подтверждён', 'Confirmed'], 'Мина': ['Прошёл', 'Done'], 'Отменен': ['Отменён', 'Cancelled'],
    'Хареса': ['Понравилось', 'Liked it'], 'Мисли': ['Думает', 'Thinking'], 'Не става': ['Не подходит', 'Not a fit'],
    'Резултат от огледа · обновява клиента': ['Итог показа · обновляет клиента', 'Viewing result · updates the client'], 'Отбележете след огледа.': ['Отметьте после показа.', 'Mark after the viewing.'],
    'Лист за оглед': ['Лист показа', 'Viewing sheet'], 'Отвори листа за оглед': ['Открыть лист показа', 'Open viewing sheet'], 'Листът е подписан': ['Лист подписан', 'Sheet signed'],
    'Подпиши': ['Подписать', 'Sign'], 'Подписан': ['Подписан', 'Signed'], 'Подпис на клиента': ['Подпись клиента', "Client's signature"],
    'Клиентът се подписва с пръст на вашия телефон, че е видял имота чрез вас.': ['Клиент расписывается пальцем на вашем телефоне, что видел объект через вас.', 'The client signs with a finger on your phone that they saw the property through you.'],
    'Нужен е подпис: клиентът се подписва с пръст в полето.': ['Нужна подпись: клиент расписывается пальцем в поле.', 'A signature is needed: the client signs with a finger in the box.'],
    'Подписът се пази в огледа. После можете да го разпечатате или запазите като PDF.': ['Подпись хранится в показе. Потом её можно распечатать или сохранить в PDF.', 'The signature is stored with the viewing. You can print it or save it as PDF later.'],
    'Печат или PDF': ['Печать или PDF', 'Print or PDF'], 'Печат или запази PDF': ['Печать или сохранить PDF', 'Print or save PDF'],
    'В прозореца за печат изберете „Запази като PDF“.': ['В окне печати выберите «Сохранить как PDF».', 'In the print dialog choose “Save as PDF”.'],
    'Скоро секретарят сам ще иска потвърждение от клиента и ще му напомня ден преди огледа.': ['Скоро секретарь сам будет просить у клиента подтверждение и напоминать за день до показа.', 'Soon the secretary will ask the client to confirm and remind them a day before.'],
    'Тук ще са огледите, записани от секретаря, и листовете за оглед с подпис.': ['Здесь будут показы, записанные секретарём, и подписанные листы показа.', 'Viewings booked by the secretary and signed viewing sheets will be here.'],
    'не е избран —': ['не выбран —', 'not selected —'], 'без имот от списъка —': ['без объекта из списка —', 'no listed property —'],

    // properties
    'Добави имот': ['Добавить объект', 'Add property'], 'Нов имот': ['Новый объект', 'New property'], 'Още няма имоти': ['Объектов пока нет', 'No properties yet'],
    'Добавете имот със снимки. От него ще направите PDF за клиента, а скоро и обяви в порталите.': ['Добавьте объект с фото. Из него сделаете PDF для клиента, а скоро и объявления на порталах.', 'Add a property with photos. You can make a client PDF from it, and soon portal listings.'],
    'Няма имоти с този статус.': ['Нет объектов с таким статусом.', 'No properties with this status.'],
    'Активен': ['Активен', 'Active'], 'Капаро': ['Задаток', 'Reserved'], 'Продаден': ['Продан', 'Sold'], 'Архив': ['Архив', 'Archive'],
    'Продажба': ['Продажа', 'Sale'], 'Наем': ['Аренда', 'Rent'], 'Вид': ['Тип', 'Type'], 'Апартамент': ['Квартира', 'Apartment'], 'Студио': ['Студия', 'Studio'],
    'Мезонет': ['Мезонет', 'Maisonette'], 'Къща': ['Дом', 'House'], 'Парцел': ['Участок', 'Land plot'], 'Офис': ['Офис', 'Office'], 'Магазин': ['Магазин', 'Shop'], 'Гараж': ['Гараж', 'Garage'],
    'Стаи': ['Комнаты', 'Rooms'], 'Площ': ['Площадь', 'Area'], 'Площ, м²': ['Площадь, м²', 'Area, m²'], 'Етаж': ['Этаж', 'Floor'], 'Квартал': ['Район', 'District'],
    'Цена': ['Цена', 'Price'], 'Цена, €': ['Цена, €', 'Price, €'], 'Цена по договаряне': ['Цена по договорённости', 'Price on request'], 'Особености': ['Особенности', 'Features'],
    'изглед към морето, асансьор, паркинг': ['вид на море, лифт, парковка', 'sea view, lift, parking'], 'Параметри': ['Параметры', 'Details'],
    'Снимки, до 20': ['Фото, до 20', 'Photos, up to 20'], 'Най-много 20 снимки': ['Не больше 20 фото', 'At most 20 photos'], 'Няма снимки': ['Нет фото', 'No photos'],
    'Качване на снимки': ['Загрузка фото', 'Uploading photos'], 'снимки не се качиха': ['фото не загрузились', 'photos failed to upload'],
    'Описание': ['Описание', 'Description'], 'Български': ['Болгарский', 'Bulgarian'], 'Руски': ['Русский', 'Russian'], 'Английски': ['Английский', 'English'],
    'По шаблон': ['По шаблону', 'From template'], 'Напиши с ИИ': ['Написать с ИИ', 'Write with AI'], 'ИИ пише…': ['ИИ пишет…', 'AI is writing…'],
    'ИИ пише на три езика от параметрите и особеностите. Ако вече има текст на български, го подобрява. Прегледайте преди да запазите.': ['ИИ пишет на трёх языках по параметрам и особенностям. Если уже есть текст на болгарском, улучшает его. Проверьте перед сохранением.', 'AI writes in three languages from the details and features. If there is already Bulgarian text, it improves it. Review before saving.'],
    'Описанието е готово. Прегледайте го.': ['Описание готово. Проверьте его.', 'The description is ready. Please review it.'], 'ИИ не успя:': ['ИИ не справился:', 'AI failed:'],
    'Няма описание на този език. Натиснете „Промени“.': ['Нет описания на этом языке. Нажмите «Изменить».', 'No description in this language. Tap “Edit”.'],
    'Засега е празно. Натиснете „Редактирай“.': ['Пока пусто. Нажмите «Редактировать».', 'Empty for now. Tap “Edit”.'],
    'Запази имота': ['Сохранить объект', 'Save property'], 'Имотът е запазен': ['Объект сохранён', 'Property saved'], 'Имотът е изтрит': ['Объект удалён', 'Property deleted'], 'Изтрий имота': ['Удалить объект', 'Delete property'],
    'Клиенти за имота ·': ['Клиенты по объекту ·', 'Clients for this property ·'], 'Засега никой. Изберете имота в картата на клиента.': ['Пока никого. Выберите объект в карточке клиента.', 'Nobody yet. Pick the property in a client card.'],
    'Копирай обявата': ['Скопировать объявление', 'Copy listing'], 'Текстът на обявата е копиран': ['Текст объявления скопирован', 'Listing text copied'],
    'Публикуване в портали': ['Публикация на порталах', 'Portal publishing'], 'Публикуване в порталите': ['Публикация на порталах', 'Portal publishing'],
    'и другите: публикуване с едно натискане идва скоро. Дотогава „Копирай обявата“ дава готов текст за поставяне.': ['и другие: публикация в одно касание скоро. Пока «Скопировать объявление» даёт готовый текст для вставки.', 'and others: one-tap publishing is coming soon. Until then “Copy listing” gives you ready text to paste.'],
    'Без адрес': ['Без адреса', 'No address'], 'Без адрес: удобно преди огледа, за да не отиде клиентът направо при собственика.': ['Без адреса: удобно до показа, чтобы клиент не пошёл напрямую к собственнику.', 'No address: handy before the viewing so the client does not go straight to the owner.'],
    'С адрес: за клиенти, които вече са записани за оглед.': ['С адресом: для клиентов, уже записанных на показ.', 'With address: for clients already booked for a viewing.'],
    'презентация': ['презентация', 'presentation'], 'Скоро тук ще добавяте имоти, а ИИ ще пише описанията на три езика.': ['Скоро здесь вы будете добавлять объекты, а ИИ будет писать описания на трёх языках.', 'Soon you will add properties here and AI will write descriptions in three languages.'],

    // profile and plans
    'Вашият план': ['Ваш тариф', 'Your plan'], 'Планове': ['Тарифы', 'Plans'], 'Безплатен': ['Бесплатный', 'Free'], 'Старт': ['Старт', 'Start'], 'ИИ секретар': ['ИИ-секретарь', 'AI secretary'], 'Агенция ': ['Агентство', 'Agency'],
    'Без срок, без карта': ['Без срока, без карты', 'No time limit, no card'], 'Без срок': ['Без срока', 'No expiry'], 'супер админ': ['супер-админ', 'super admin'],
    'Отговори на секретаря този месец': ['Ответов секретаря в этом месяце', 'Secretary replies this month'], 'Текущ': ['Текущий', 'Current'],
    'До 10 имота': ['До 10 объектов', 'Up to 10 properties'], 'PDF презентация и лист за оглед': ['PDF-презентация и лист показа', 'PDF presentation and viewing sheet'], 'Базова CRM': ['Базовая CRM', 'Basic CRM'],
    'Всичко от безплатния': ['Всё из бесплатного', 'Everything in Free'], 'Имоти без лимит': ['Объекты без лимита', 'Unlimited properties'],
    'ИИ пише и превежда описанията': ['ИИ пишет и переводит описания', 'AI writes and translates descriptions'], 'Всичко от «Старт»': ['Всё из «Старт»', 'Everything in Start'],
    'Telegram бот, по-късно WhatsApp': ['Telegram-бот, позже WhatsApp', 'Telegram bot, WhatsApp later'],
    'Отговор до клиента до минута, на неговия език': ['Ответ клиенту за минуту, на его языке', "Replies within a minute, in the client's language"],
    'Записване за оглед, CRM се попълва сама': ['Запись на показ, CRM заполняется сама', 'Books viewings, CRM fills itself'],
    'Секретар за целия екип': ['Секретарь для всей команды', 'Secretary for the whole team'], 'Разпределяне на клиенти': ['Распределение клиентов', 'Client routing'],
    'Отчети за ръководителя': ['Отчёты для руководителя', 'Reports for the manager'], 'на брокер': ['за брокера', 'per broker'], 'от €29': ['от €29', 'from €29'],
    '14 дни безплатно': ['14 дней бесплатно', '14 days free'], 'Започни 14 дни безплатно': ['Начать 14 дней бесплатно', 'Start 14 days free'],
    'Цените са без ДДС. Плащане с карта през Stripe, фактура всеки месец. Можете да откажете по всяко време.': ['Цены без НДС. Оплата картой через Stripe, счёт каждый месяц. Отказаться можно в любой момент.', 'Prices exclude VAT. Card payment via Stripe, invoice every month. Cancel any time.'],
    'Плащането с карта се включва в следващите дни. Дотогава всичко работи безплатно.': ['Оплата картой включится в ближайшие дни. До этого всё работает бесплатно.', 'Card payment is coming in the next few days. Until then everything is free.'],
    'Пробният период започна. Секретарят е включен.': ['Пробный период начался. Секретарь включён.', 'Your trial has started. The secretary is on.'],
    'Пробният период приключи. Секретарят е на пауза, докато не изберете план.': ['Пробный период закончился. Секретарь на паузе, пока вы не выберете тариф.', 'Your trial has ended. The secretary is paused until you choose a plan.'],
    'Фактури': ['Счета', 'Invoices'], 'Още няма фактури. Ще се появят тук след първото плащане.': ['Счетов пока нет. Они появятся здесь после первой оплаты.', 'No invoices yet. They will appear here after the first payment.'],
    'Лични данни': ['Личные данные', 'Personal details'], 'Фактури на фирма': ['Счета на компанию', 'Company invoices'],
    'Попълнете, ако фактурите трябва да са на фирма. Иначе ги издаваме на ваше име.': ['Заполните, если счета должны быть на компанию. Иначе выставляем на ваше имя.', 'Fill in if invoices should be issued to a company. Otherwise we issue them in your name.'],
    'Фирма': ['Компания', 'Company'], 'ЕИК': ['ЕИК', 'Company ID (EIK)'], 'ДДС номер': ['НДС-номер', 'VAT number'], 'Адрес на регистрация': ['Юридический адрес', 'Registered address'],
    'МОЛ': ['Ответственное лицо (МОЛ)', 'Managing person (MOL)'], 'Имейл за фактури': ['Email для счетов', 'Invoice email'], 'ЕИК е 9 или 13 цифри.': ['ЕИК — 9 или 13 цифр.', 'EIK is 9 or 13 digits.'],
    'Запазено. Фактурите са на ваше име.': ['Сохранено. Счета выставляются на ваше имя.', 'Saved. Invoices are in your name.'],
    'Данни и акаунт': ['Данные и аккаунт', 'Data and account'], 'Вашите данни са в ЕС (Франкфурт) и се виждат само от вас.': ['Ваши данные хранятся в ЕС (Франкфурт) и видны только вам.', 'Your data is stored in the EU (Frankfurt) and only you can see it.'],
    'Изтегли моите данни': ['Скачать мои данные', 'Download my data'], 'Файлът е изтеглен': ['Файл скачан', 'File downloaded'], 'Изтрий акаунта': ['Удалить аккаунт', 'Delete account'],
    'Изтриване на акаунта': ['Удаление аккаунта', 'Delete account'],
    'Изтриват се завинаги клиентите, огледите, имотите със снимките, разговорите и профилът. Това не може да се върне. Напишете ИЗТРИЙ, за да потвърдите.': ['Навсегда удаляются клиенты, показы, объекты с фото, разговоры и профиль. Это нельзя вернуть. Напишите ИЗТРИЙ, чтобы подтвердить.', 'Clients, viewings, properties with photos, chats and the profile are deleted forever. This cannot be undone. Type ИЗТРИЙ to confirm.'],
    'Изтрий завинаги': ['Удалить навсегда', 'Delete forever'], 'Напишете ИЗТРИЙ с главни букви': ['Напишите ИЗТРИЙ заглавными буквами', 'Type ИЗТРИЙ in capitals'],
    'Инсталирай като приложение': ['Установить как приложение', 'Install as app'], 'Огледко е инсталиран като приложение': ['Огледко установлен как приложение', 'Ogledko is installed as an app'],
    'Език на приложението': ['Язык приложения', 'App language'],

    // login
    'Вход · Огледко': ['Вход · Огледко', 'Sign in · Ogledko'], 'Вход в Огледко': ['Вход в Огледко', 'Sign in to Ogledko'],
    'ИИ секретар и CRM за брокери на имоти. Без парола: изпращаме ви линк или код по имейл.': ['ИИ-секретарь и CRM для риелторов. Без пароля: присылаем ссылку или код на email.', 'AI secretary and CRM for real estate brokers. No password: we email you a link or code.'],
    'Изпрати линк за вход': ['Отправить ссылку для входа', 'Send sign-in link'], 'Изпратихме писмо на': ['Мы отправили письмо на', 'We sent an email to'],
    'Отворете линка от писмото или въведете кода от него.': ['Откройте ссылку из письма или введите код из него.', 'Open the link in the email or enter the code from it.'],
    'Код от писмото': ['Код из письма', 'Code from the email'], 'Влез': ['Войти', 'Sign in'], 'Друг имейл': ['Другой email', 'Different email'],
    'Кодът не е верен или е изтекъл.': ['Код неверный или устарел.', 'The code is wrong or has expired.'], 'Не успяхме да изпратим писмото:': ['Не удалось отправить письмо:', 'Could not send the email:'],
    'Нямате профил? Той се създава автоматично при първия вход.': ['Нет профиля? Он создаётся автоматически при первом входе.', "No account? It's created automatically when you first sign in."],
    'Твърде много опити. Опитайте отново след малко.': ['Слишком много попыток. Попробуйте чуть позже.', 'Too many attempts. Please try again shortly.'], 'Към демото': ['К демо', 'To the demo'],
    // added after coverage check
    'В процес': ['В процессе', 'In progress'], 'Частен брокер': ['Частный брокер', 'Private broker'],
    'Ключът е при съседката': ['Ключ у соседки', 'The key is with the neighbour'],
    'Да се обадя след 2 дни': ['Позвонить через 2 дня', 'Call back in 2 days'], 'Особенности:': ['Особенности:', 'Features:'],
    'ИИ секретарят идва скоро': ['ИИ-секретарь скоро появится', 'The AI secretary is coming soon'],
    'Тук ще свържете WhatsApp и Telegram, и секретарят ще започне да отговаря на клиентите ви.': ['Здесь вы подключите WhatsApp и Telegram, и секретарь начнёт отвечать вашим клиентам.', 'Here you will connect WhatsApp and Telegram, and the secretary will start answering your clients.'],
    'Telegram бот, по-късно WhatsApp': ['Бот в Telegram, позже WhatsApp', 'Telegram bot, WhatsApp later'],
    'от €29': ['от €29', 'from €29'], 'до март': ['до марта', 'by March'], 'до €150 000': ['до €150 000', 'up to €150,000'],
    'WhatsApp и Viber идват по-късно.': ['WhatsApp и Viber появятся позже.', 'WhatsApp and Viber are coming later.'],
    '2-стаен в Левски, до 5 етаж': ['2-комн. в Левски, до 5 этажа', '2-room in Levski, up to 5th floor'],
    'BG…, ако има': ['BG…, если есть', 'BG…, if any'], 'Район': ['Район', 'District'],
    // super admin panel
    'Администрация': ['Администрирование', 'Administration'], 'Всички брокери, тарифи, отговори на секретаря и разходи за ИИ.': ['Все брокеры, тарифы, ответы секретаря и расходы на ИИ.', 'All brokers, plans, secretary replies and AI costs.'],
    'Отвори админ панела': ['Открыть админ-панель', 'Open admin panel'], 'Админ панел': ['Админ-панель', 'Admin panel'], 'Брокери': ['Брокеры', 'Brokers'],
    'Плащащи': ['Платящие', 'Paying'], 'На пробен период': ['На пробном периоде', 'On trial'], 'Разходи за ИИ този месец': ['Расходы на ИИ в этом месяце', 'AI costs this month'],
    'Средно на отговор': ['В среднем за ответ', 'Average per reply'], 'Търсене по име, имейл, агенция или град': ['Поиск по имени, email, агентству или городу', 'Search by name, email, agency or city'],
    'Промени тарифа': ['Изменить тариф', 'Change plan'], 'Тариф': ['Тариф', 'Plan'], 'Тарифът е променен': ['Тариф изменён', 'Plan changed'], 'Изтекъл': ['Истёк', 'Expired'],
    'Никого не намерихме.': ['Никого не нашли.', 'Nobody found.'], 'Отговори': ['Ответы', 'Replies'], 'Разговори': ['Разговоры', 'Conversations'],
    'Секретар вкл.': ['Секретарь вкл.', 'Secretary on'], 'Секретар изкл.': ['Секретарь выкл.', 'Secretary off'], 'Известия да': ['Уведомления: да', 'Notifications: yes'], 'Известия не': ['Уведомления: нет', 'Notifications: no'],
    'Безплатен': ['Бесплатный', 'Free'], 'ИИ секретар': ['ИИ-секретарь', 'AI secretary'], 'Агенция': ['Агентство', 'Agency'], 'Старт': ['Старт', 'Start'],
    // portals and new property fields
    'Строителство': ['Тип строения', 'Construction'], 'Обзавеждане': ['Мебель', 'Furnishing'], 'Етажност': ['Этажность', 'Floors'],
    'Тухла': ['Кирпич', 'Brick'], 'Панел': ['Панель', 'Panel'], 'ЕПК': ['ЕПК (монолит)', 'EPK (cast concrete)'], 'ПК': ['ПК (каркас)', 'PK (frame)'], 'Гредоред': ['Гредоред (деревянные перекрытия)', 'Timber-beam'],
    'Необзаведен': ['Без мебели', 'Unfurnished'], 'Обзаведен': ['С мебелью', 'Furnished'], 'Частично обзаведен': ['Частично с мебелью', 'Partly furnished'],
    'Етаж от къща': ['Этаж дома', 'Floor of a house'], 'Едноетажна къща': ['Одноэтажный дом', 'Single-storey house'], 'Двуетажна къща': ['Двухэтажный дом', 'Two-storey house'],
    'Триетажна къща': ['Трёхэтажный дом', 'Three-storey house'], 'Четириетажна и по-голяма': ['Четыре этажа и больше', 'Four storeys or more'],
    'Портали': ['Порталы', 'Portals'], 'Не публикувай': ['Не публиковать', "Don't publish"], 'Публикувай': ['Публиковать', 'Publish'],
    'Не се поддържа': ['Не поддерживается', 'Not supported'], 'Изключен': ['Выключен', 'Off'], 'Не е готов': ['Не готов', 'Not ready'],
    'Само активните имоти отиват в портала': ['В портал уходят только активные объекты', 'Only active properties go to the portal'],
    'Влиза в обявите за alo.bg': ['Попадает в объявления для alo.bg', 'Included in the alo.bg listings'],
    'За alo.bg засега се изпращат апартаменти, студиа, мезонети и къщи.': ['Для alo.bg пока отправляются квартиры, студии, мезонеты и дома.', 'For alo.bg we currently send apartments, studios, maisonettes and houses.'],
    'Обявите се обновяват по вашата връзка за импорт. Настройка: „Профил“ → „Портали“.': ['Объявления обновляются по вашей ссылке для импорта. Настройка: «Профиль» → «Порталы».', 'Listings update through your import link. Setup: “Profile” → “Portals”.'],
    'imot.bg, bazar.bg и другите нямат отворен импорт. За тях „Копирай обявата“ дава готов текст за поставяне.': ['У imot.bg, bazar.bg и других нет открытого импорта. Для них «Копировать объявление» даёт готовый текст для вставки.', 'imot.bg, bazar.bg and others have no open import. For them, “Copy listing” gives ready text to paste.'],
    'Огледко подготвя вашите активни имоти във формата за импорт на alo.bg. Поставете тази връзка в alo.bg → „Импорт на обяви“ → „Импорт от URL“. Обявите без нужните полета се пропускат; в картата на имота пише какво липсва.': ['Огледко готовит ваши активные объекты в формате импорта alo.bg. Вставьте эту ссылку в alo.bg → «Импорт на обяви» → импорт по URL. Объявления без нужных полей пропускаются; в карточке объекта написано, чего не хватает.', 'Ogledko prepares your active properties in the alo.bg import format. Paste this link in alo.bg → “Импорт на обяви” → import from URL. Listings missing required fields are skipped; the property card shows what is missing.'],
    'Отвори импорта в alo.bg': ['Открыть импорт на alo.bg', 'Open the alo.bg import'],
    'Влизате с вашия профил в alo.bg. След промени пуснете импорта отново.': ['Входите со своим профилем alo.bg. После изменений запустите импорт снова.', 'Sign in with your alo.bg account. After changes, run the import again.'],
  };
  const R = [ // dynamic phrases: [regex, ru(m), en(m)]
    [/^Здравейте, (.+)$/, m => 'Здравствуйте, ' + m[1], m => 'Hello, ' + m[1]],
    [/^(\d+) огл\.$/, m => m[1] + ' пок.', m => m[1] + ' view.'],
    [/^Пробен период: още (\d+) (ден|дни), до (.+)$/, m => `Пробный период: ещё ${m[1]} дн., до ${m[3]}`, m => `Trial: ${m[1]} day(s) left, until ${m[3]}`],
    [/^Платен до (.+)$/, m => 'Оплачен до ' + m[1], m => 'Paid until ' + m[1]],
    [/^Плати (€\d+) на месец$/, m => `Оплатить ${m[1]} в месяц`, m => `Pay ${m[1]} per month`],
    [/^(\d+) от 10$/, m => m[1] + ' из 10', m => m[1] + ' of 10'],
    [/^Запазено\. Следващата фактура ще е на (.+)\.$/, m => `Сохранено. Следующий счёт будет на ${m[1]}.`, m => `Saved. The next invoice will be issued to ${m[1]}.`],
    [/^(\d+) огледа?$/, m => m[1] + ' показ(а)', m => m[1] + ' viewing(s)'],
    [/^(\d+) клиенти$/, m => m[1] + ' клиент(ов)', m => m[1] + ' client(s)'],
    [/^Запазено, но (\d+) снимки не се качиха$/, m => `Сохранено, но ${m[1]} фото не загрузились`, m => `Saved, but ${m[1]} photo(s) failed to upload`],
    [/^Качване на снимки (\d+) от (\d+)…$/, m => `Загрузка фото ${m[1]} из ${m[2]}…`, m => `Uploading photos ${m[1]} of ${m[2]}…`],
    [/^(\d+) мин$/, m => m[1] + ' мин', m => m[1] + ' min'],
    [/^(\d+)-стаен(.*)$/, m => m[1] + '-комн.' + m[2], m => m[1] + '-room' + m[2]],
    [/^ИИ (\$[\d.]+)$/, m => 'ИИ ' + m[1], m => 'AI ' + m[1]],
    [/^Регистрация (.+)$/, m => 'Регистрация ' + m[1], m => 'Signed up ' + m[1]],
    [/^последен вход (.+)$/, m => 'последний вход ' + m[1], m => 'last sign-in ' + m[1]],
    [/^Пробен до (.+)$/, m => 'Пробный до ' + m[1], m => 'Trial until ' + m[1]],
    [/^Попълнете: (.+)\.$/, m => 'Заполните: ' + m[1].replace(/цена/,'цена').replace(/площ/,'площадь').replace(/град/,'город').replace(/стаи/,'комнаты').replace(/строителство/,'тип строения').replace(/обзавеждане/,'мебель').replace(/етажност/,'этажность') + '.', m => 'Fill in: ' + m[1].replace(/цена/,'price').replace(/площ/,'area').replace(/град/,'city').replace(/стаи/,'rooms').replace(/строителство/,'construction').replace(/обзавеждане/,'furnishing').replace(/етажност/,'floors') + '.'],
    [/^днес (\d\d:\d\d)$/, m => 'сегодня ' + m[1], m => 'today ' + m[1]],
  ];
  let L = 'bg';
  try { L = localStorage.getItem('ogledko-lang') || (navigator.language || '').slice(0, 2); } catch (_) {}
  if (!['bg', 'ru', 'en'].includes(L)) L = 'bg';
  const idx = () => (L === 'ru' ? 0 : 1);
  function tr(s) {
    if (L === 'bg' || !s) return null;
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], t = s.trim();
    if (!t || !/[А-Яа-я]/.test(t)) return null;
    let out = D[t] ? D[t][idx()] : null;
    if (!out) for (const [re, ru, en] of R) { const m = t.match(re); if (m) { out = (L === 'ru' ? ru : en)(m); break; } }
    if (!out && t.includes(' · ')) { const parts = t.split(' · '); const p2 = parts.map(p => tr(p) ?? p); if (p2.some((p, i) => p !== parts[i])) out = p2.join(' · '); }
    if (!out) { const m = t.match(/^(.+?) (\d+)$/); if (m && D[m[1]]) out = D[m[1]][idx()] + ' ' + m[2]; }
    if (!out) { const m = t.match(/^(.+?:) (.+)$/); if (m && D[m[1]]) out = D[m[1]][idx()] + ' ' + m[2]; }
    if (!out) { const m = t.match(/^([✨+←—] )(.+)$/); if (m) { const r = tr(m[2]); if (r != null) out = m[1] + r; } }
    return out == null ? null : lead + out + trail;
  }
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'DATALIST', 'OPTION_SKIP']);
  function skip(el) { for (let e = el; e && e !== document.body; e = e.parentElement) { if (SKIP.has(e.tagName) || e.id === 'print' || e.isContentEditable || (e.classList && (e.classList.contains('bub') || e.hasAttribute('data-noi18n')))) return true; } return false; }
  function walk(root) {
    if (L === 'bg') return;
    if (root.nodeType === 3) { if (!skip(root.parentElement)) { const n = tr(root.nodeValue); if (n != null && n !== root.nodeValue) root.nodeValue = n; } return; }
    if (root.nodeType !== 1 || skip(root)) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
    for (const t of nodes) { if (skip(t.parentElement)) continue; const n = tr(t.nodeValue); if (n != null && n !== t.nodeValue) t.nodeValue = n; }
    const els = root.querySelectorAll ? [root, ...root.querySelectorAll('[placeholder],[aria-label],[title]')] : [];
    for (const e of els) { if (!e.getAttribute || skip(e.tagName === 'TEXTAREA' ? e.parentElement : e)) continue; for (const a of ['placeholder', 'aria-label', 'title']) { const v = e.getAttribute(a); if (v) { const n = tr(v); if (n != null && n !== v) e.setAttribute(a, n); } } }
  }
  window.OG_LANG = L;
  window.OG_LOC = { bg: 'bg-BG', ru: 'ru-RU', en: 'en-GB' }[L];
  window.OG_T = s => tr(s) ?? s;
  window.setLang = l => { try { localStorage.setItem('ogledko-lang', l); } catch (_) {} location.reload(); };
  window.OG_LANGBAR = () => '<div class="stages" data-noi18n style="margin:0">' + [['bg', 'Български'], ['ru', 'Русский'], ['en', 'English']].map(([k, n]) => `<button type="button" class="${k === L ? 'on' : ''}" onclick="setLang('${k}')">${n}</button>`).join('') + '</div>';
  document.documentElement.lang = L;
  function start() {
    if (L === 'bg') return;
    const t = tr(document.title); if (t) document.title = t;
    walk(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') walk(m.target); else m.addedNodes.forEach(walk); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
