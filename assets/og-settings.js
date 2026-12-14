// Общи настройки за Pro (/app/), Owner (/owner/app/) и Build (/build/app/):
//   OGSET.notify({app, kinds, digest, btn, sec, onSet}) → html: известия на телефона (Web Push), Telegram, тихи часове, устройства.
//   OGSET.security({user, btn, sec, login}) → html: имейл, парола (OGAUTH.pwCard), изход, изход от всички устройства.
// Данните: secretary_settings (notify_kinds = Telegram, notify_push = телефон), push_subs (устройства), RPC push_subscribe.
// Текстовете са на български; i18n.js ги превежда на RU/EN по речника отдолу.
(function () {
  const D = {
    'Вход и сигурност': ['Вход и безопасность', 'Sign-in & security'], 'Език и вид': ['Язык и вид', 'Language & look'], 'Данни': ['Данные', 'Data'],
    'Къде да идват': ['Куда присылать', 'Where to send'],
    'Телефон': ['Телефон', 'Phone'], 'Този телефон': ['Этот телефон', 'This phone'], 'Това устройство': ['Это устройство', 'This device'],
    'Включени': ['Включены', 'On'], 'Изключени': ['Выключены', 'Off'], 'скоро': ['скоро', 'soon'], 'Имейл': ['Почта', 'Email'],
    'Включи': ['Включить', 'Turn on'], 'Изключи': ['Выключить', 'Turn off'],
    'Известията идват веднага, дори когато приложението е затворено.': ['Уведомления приходят сразу, даже когда приложение закрыто.', 'Notifications arrive right away, even when the app is closed.'],
    'На iPhone известията работят само в приложението от началния екран.': ['На iPhone уведомления работают только в приложении с экрана «Домой».', 'On iPhone notifications only work in the app from the Home Screen.'],
    'Как да го сложа': ['Как установить', 'How to add it'],
    'Този браузър не поддържа известия. Отворете кабинета в Chrome или Safari на телефона.': ['Этот браузер не поддерживает уведомления. Откройте кабинет в Chrome или Safari на телефоне.', 'This browser does not support notifications. Open the cabinet in Chrome or Safari on your phone.'],
    'Известията са забранени за ogledko.app. Разрешете ги в настройките на браузъра или телефона и опитайте пак.': ['Уведомления для ogledko.app запрещены. Разрешите их в настройках браузера или телефона и попробуйте снова.', 'Notifications for ogledko.app are blocked. Allow them in the browser or phone settings and try again.'],
    'Свържи Telegram': ['Подключить Telegram', 'Connect Telegram'], 'Свързах го': ['Подключил', 'Done'],
    'Отворете връзката от телефона и натиснете „Старт“ в бота.': ['Откройте ссылку на телефоне и нажмите «Старт» в боте.', 'Open the link on your phone and press “Start” in the bot.'],
    'свързан': ['подключён', 'connected'], 'Откачи': ['Отключить', 'Disconnect'],
    'Известия по имейл': ['Уведомления на почту', 'Email notifications'],
    'За какво да ви известяваме': ['О чём сообщать', 'What to notify about'], 'Събитие': ['Событие', 'Event'],
    'Тихи часове': ['Тихие часы', 'Quiet hours'], 'от': ['с', 'from'], 'до': ['до', 'to'],
    'Каквото дойде в тихите часове, ще пристигне наведнъж след тях. За отворени връзки не ви будим изобщо.': ['Что придёт в тихие часы, придёт одним сообщением после них. Из-за открытых ссылок не будим вовсе.', 'What arrives during quiet hours comes in one message afterwards. Opened links never wake you up.'],
    'Устройства с известия': ['Устройства с уведомлениями', 'Devices with notifications'],
    'Още няма. Натиснете „Включи“ на телефона, на който искате известия.': ['Пока нет. Нажмите «Включить» на телефоне, где хотите уведомления.', 'None yet. Press “Turn on” on the phone where you want notifications.'],
    'това устройство': ['это устройство', 'this device'], 'Махни': ['Убрать', 'Remove'],
    'Изпрати пробно': ['Прислать тестовое', 'Send a test'],
    'Пробно известие: така ще изглеждат новите заявки и огледи.': ['Тестовое уведомление: так будут выглядеть новые заявки и показы.', 'Test notification: this is how new requests and viewings will look.'],
    'Изпратено. Проверете телефона.': ['Отправлено. Проверьте телефон.', 'Sent. Check your phone.'],
    'Няма включени устройства. Първо натиснете „Включи“.': ['Нет включённых устройств. Сначала нажмите «Включить».', 'No devices are on. Press “Turn on” first.'],
    'Запазено.': ['Сохранено.', 'Saved.'], 'Началото и краят трябва да са различни.': ['Начало и конец должны отличаться.', 'Start and end must differ.'], 'Грешка:': ['Ошибка:', 'Error:'], 'Зареждане…': ['Загрузка…', 'Loading…'],
    'Известията на телефона са включени.': ['Уведомления на телефоне включены.', 'Phone notifications are on.'],
    'В демото известията не се включват.': ['В демо уведомления не включаются.', 'Notifications cannot be turned on in the demo.'],
    'Сутрешна сводка в': ['Утренняя сводка в', 'Morning summary at'], 'само в Telegram': ['только в Telegram', 'Telegram only'],
    'последно': ['последний раз', 'last'], 'днес': ['сегодня', 'today'],
    // събития
    'Нов клиент или заявка': ['Новый клиент или заявка', 'New client or request'], 'от секретаря, сайта и портала': ['от секретаря, сайта и портала', 'from the secretary, the site and the portal'],
    'Записан оглед': ['Запись на показ', 'Viewing booked'], 'Клиент пише или чака вас': ['Клиент пишет или ждёт вас', 'A client writes or waits for you'],
    'секретарят не успя да отговори': ['секретарь не смог ответить', 'the secretary could not answer'],
    'Напомняния за задачи': ['Напоминания о задачах', 'Task reminders'], 'и краят на наемите': ['и конец аренды', 'and lease endings'],
    'Предложения от собственици и колеги': ['Предложения от собственников и коллег', 'Offers from owners and colleagues'],
    'Клиент отвори връзка или подборка': ['Клиент открыл ссылку или подборку', 'A client opened a link or selection'],
    'Нов имот пасва на клиенти': ['Новый объект подходит клиентам', 'A new property matches clients'],
    'Купувач пише': ['Покупатель пишет', 'A buyer writes'], 'Рада отговори или чака вас': ['Рада ответила или ждёт вас', 'Рада answered or waits for you'],
    'Предложение от брокер': ['Предложение от брокера', 'Offer from a broker'], 'Някой отвори обявата': ['Кто-то открыл объявление', 'Someone opened the listing'],
    'Брокер резервира обект': ['Брокер забронировал объект', 'A broker reserved a unit'],
    'Запитване или нов клиент от брокер': ['Заявка или новый клиент от брокера', 'Inquiry or a new client from a broker'],
    'от сайта, портала и Рада': ['с сайта, портала и Рады', 'from the site, the portal and Рада'],
    'Купувач пише в кабинета си': ['Покупатель пишет в своём кабинете', 'A buyer writes in their cabinet'],
    // данни
    'Моите данни': ['Мои данные', 'My data'], 'Изтегли всичко': ['Скачать всё', 'Download everything'],
    'Един архив ZIP: всички таблици (Excel/CSV и JSON), снимките на имотите и документите.': ['Один архив ZIP: все таблицы (Excel/CSV и JSON), фото объектов и документы.', 'One ZIP archive: all tables (Excel/CSV and JSON), property photos and documents.'],
    'Подготвяме архива…': ['Готовим архив…', 'Preparing the archive…'], 'Архивът е изтеглен.': ['Архив скачан.', 'The archive is downloaded.'],
    'Данните ви са в ЕС (Франкфурт) и се виждат само от вас.': ['Ваши данные в ЕС (Франкфурт) и видны только вам.', 'Your data is in the EU (Frankfurt) and only you can see it.'],
    'Изтриване на акаунта': ['Удаление аккаунта', 'Delete account'], 'Изтрий акаунта': ['Удалить аккаунт', 'Delete account'],
    'Първо изтеглете архива. Акаунтът отива в кошчето за 14 дни: секретарят спира, а ако влезете отново, можете да го върнете. След 14 дни всичко се изтрива завинаги.': ['Сначала скачайте архив. Аккаунт попадёт в корзину на 14 дней: секретарь остановится, а если войдёте снова, сможете его вернуть. Через 14 дней всё удалится навсегда.', 'Download the archive first. The account goes to the bin for 14 days: the secretary stops, and if you sign in again you can restore it. After 14 days everything is deleted for good.'],
    'Напишете ИЗТРИЙ, за да потвърдите.': ['Напишите ИЗТРИЙ, чтобы подтвердить.', 'Type ИЗТРИЙ to confirm.'],
    'Изтрий след 14 дни': ['Удалить через 14 дней', 'Delete in 14 days'], 'Напишете ИЗТРИЙ с главни букви': ['Напишите ИЗТРИЙ заглавными буквами', 'Type ИЗТРИЙ in capitals'],
    'Акаунтът ще бъде изтрит на': ['Аккаунт будет удалён', 'The account will be deleted on'], 'Върни акаунта': ['Вернуть аккаунт', 'Restore account'],
    'Акаунтът е върнат. Включете секретаря отново, ако ви трябва.': ['Аккаунт возвращён. Включите секретаря снова, если он нужен.', 'The account is restored. Turn the secretary back on if you need it.'],
    // меню на профила
    'Снимка, контакти, за мен': ['Фото, контакты, о себе', 'Photo, contacts, about'], 'Часове, отпуск, комисиона, агенция': ['Часы, отпуск, комиссия, агентство', 'Hours, time off, commission, agency'],
    'Стил, готови отговори, обучение': ['Стиль, готовые ответы, обучение', 'Style, ready answers, training'], 'alo.bg и други сайтове': ['alo.bg и другие сайты', 'alo.bg and other sites'],
    'Телефон, Telegram, имейл': ['Телефон, Telegram, почта', 'Phone, Telegram, email'], 'Парола, код, устройства': ['Пароль, код, устройства', 'Password, code, devices'],
    'Език, тема, размер на текста': ['Язык, тема, размер текста', 'Language, theme, text size'], 'План и плащане': ['План и оплата', 'Plan and payment'],
    'Архив ZIP, изтриване на акаунта': ['Архив ZIP, удаление аккаунта', 'ZIP archive, delete account'], 'Име, телефон, град': ['Имя, телефон, город', 'Name, phone, city'],
    'Резервации, запитвания, купувачи': ['Брони, запросы, покупатели', 'Reservations, inquiries, buyers'], 'Покани колеги, права': ['Пригласить коллег, права', 'Invite colleagues, roles'],
    'В демото архивът не се сваля.': ['В демо архив не скачивается.', 'The archive is not downloaded in the demo.'], 'Собственик': ['Собственник', 'Owner'],
    'Авто': ['Авто', 'Auto'], 'Светла': ['Светлая', 'Light'], 'Тъмна': ['Тёмная', 'Dark'], 'Вкл.': ['Вкл.', 'On'], 'Изкл.': ['Выкл.', 'Off'],
    'Работа': ['Работа', 'Work'], 'Настройки': ['Настройки', 'Settings'], 'Акаунт': ['Аккаунт', 'Account'], 'Профил': ['Профиль', 'Profile'], 'Компания': ['Компания', 'Company'], 'Моите данни': ['Мои данные', 'My details'],
    // имейл
    'Смени': ['Сменить', 'Change'], 'Нов имейл': ['Новый email', 'New email'], 'Изпрати потвърждение': ['Отправить подтверждение', 'Send confirmation'],
    'Изпратихме писма на стария и на новия адрес. Потвърдете от двете писма и новият имейл ще заработи.': ['Мы отправили письма на старый и новый адрес. Подтвердите в обоих письмах, и новый email заработает.', 'We sent emails to the old and the new address. Confirm in both and the new email will start working.'],
    'Въведете правилен имейл.': ['Введите правильный email.', 'Enter a valid email.'],
    // 2FA и текст
    'Вход с код от приложение': ['Вход с кодом из приложения', 'Sign-in with an app code'],
    'Освен паролата при вход ще искаме 6 цифри от Google Authenticator или друго приложение за кодове. Така никой не влиза само с паролата ви.': ['Кроме пароля при входе спросим 6 цифр из Google Authenticator или другого приложения для кодов. Так никто не войдёт только с вашим паролем.', 'Besides the password we will ask for 6 digits from Google Authenticator or another code app. Nobody gets in with just your password.'],
    'Включено': ['Включено', 'On'], 'Изключи кода': ['Отключить код', 'Turn off the code'], 'Включи кода': ['Включить код', 'Turn on the code'],
    'Сканирайте кода с приложението (Google Authenticator, Microsoft Authenticator, 1Password) и въведете 6-те цифри.': ['Отсканируйте код приложением (Google Authenticator, Microsoft Authenticator, 1Password) и введите 6 цифр.', 'Scan the code with the app (Google Authenticator, Microsoft Authenticator, 1Password) and enter the 6 digits.'],
    'Или въведете ключа ръчно:': ['Или введите ключ вручную:', 'Or enter the key manually:'], 'Потвърди': ['Подтвердить', 'Confirm'],
    'Готово. При следващия вход ще искаме код.': ['Готово. При следующем входе спросим код.', 'Done. We will ask for a code at the next sign-in.'],
    'Кодът не е верен. Опитайте със следващия.': ['Код неверный. Попробуйте следующий.', 'Wrong code. Try the next one.'],
    'Размер на текста': ['Размер текста', 'Text size'], 'Обикновен': ['Обычный', 'Normal'], 'Едър': ['Крупный', 'Large'],
    // сигурност
    'Имейл за вход': ['Почта для входа', 'Sign-in email'], 'Парола': ['Пароль', 'Password'],
    'Устройства': ['Устройства', 'Devices'],
    'Изход': ['Выйти', 'Sign out'], 'Изход от всички устройства': ['Выйти на всех устройствах', 'Sign out on all devices'],
    'Излизате навсякъде: на телефона, компютъра и в инсталираните приложения. После влизате отново с имейл и парола или с линк.': ['Выход везде: на телефоне, компьютере и в установленных приложениях. Потом войдёте снова по email и паролю или по ссылке.', 'You will be signed out everywhere: phone, computer and installed apps. Then sign in again with email and password or a link.'],
    'Да изляза ли от всички устройства?': ['Выйти на всех устройствах?', 'Sign out on all devices?'], 'Да, излез навсякъде': ['Да, выйти везде', 'Yes, sign out everywhere'], 'Отказ': ['Отмена', 'Cancel'],
    'Устройства и входове': ['Устройства и входы', 'Devices and sign-ins'],
    'Тук са телефоните и компютрите, от които сте влизали. При вход от ново устройство ви известяваме в Telegram, на телефона и по имейл.': ['Здесь телефоны и компьютеры, с которых вы входили. При входе с нового устройства сообщим в Telegram, на телефон и на почту.', 'These are the phones and computers you signed in from. When a new device signs in, we notify you in Telegram, on your phone and by email.'],
    'Не познавате устройство? Излезте от всички устройства и сменете паролата.': ['Не узнаёте устройство? Выйдите на всех устройствах и смените пароль.', 'Don\'t recognise a device? Sign out on all devices and change your password.'],
    'Вход от ново устройство': ['Вход с нового устройства', 'Sign-in from a new device'], 'винаги, за сигурност': ['всегда, для безопасности', 'always, for security'],
    'Пробно писмо': ['Тестовое письмо', 'Test email'], 'Пробно писмо: така ще изглеждат известията на имейл.': ['Тестовое письмо: так будут выглядеть уведомления на почту.', 'Test email: this is how email notifications will look.'],
    'Писмото е изпратено. Проверете пощата.': ['Письмо отправлено. Проверьте почту.', 'Email sent. Check your inbox.'], 'Писмото не тръгна. Опитайте по-късно.': ['Письмо не ушло. Попробуйте позже.', 'The email was not sent. Try again later.'],
    'В демото писма не се изпращат.': ['В демо письма не отправляются.', 'Emails are not sent in the demo.'],
    'Забрави': ['Забыть', 'Forget'], 'Още няма записани входове.': ['Пока нет записанных входов.', 'No sign-ins recorded yet.'],
    'Журнал на действията': ['Журнал действий', 'Activity log'],
    'Кой кога какво е променил: етапи на клиенти, цени, сделки и огледи. Вижда го собственикът и мениджърите.': ['Кто, когда и что изменил: этапы клиентов, цены, сделки и показы. Видят владелец и менеджеры.', 'Who changed what and when: client stages, prices, deals and viewings. Visible to the owner and managers.'],
    'Кой кога какво е променил: резервации, цени и статуси на обектите, сделки и плащания.': ['Кто, когда и что изменил: брони, цены и статусы квартир, сделки и платежи.', 'Who changed what and when: reservations, unit prices and statuses, deals and payments.'],
    'Журнал': ['Журнал', 'Activity'],
    'Ако сте влизали от чужд телефон или компютър, излезте навсякъде.': ['Если входили с чужого телефона или компьютера, выйдите везде.', 'If you signed in on someone else’s phone or computer, sign out everywhere.'],
  };
  if (window.OG_ADD) OG_ADD(D);
  const T = s => (window.OG_T ? OG_T(s) : s);
  const P = location.pathname;
  const APP = P.startsWith('/owner/') ? 'owner' : P.startsWith('/build/') ? 'build' : 'pro';
  const DEMO = /[?&]demo\b/.test(location.search) || !!window.OG_DEMO;
  const ua = navigator.userAgent;
  const IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const STANDALONE = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const CAN = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ub64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
  const PUSH_OFF = { views: 1, match: 1, digest: 1 };
  const KINDS = {
    pro: [['new_client', 'Нов клиент или заявка', 'от секретаря, сайта и портала'], ['booking', 'Записан оглед'], ['chat', 'Клиент пише или чака вас', 'секретарят не успя да отговори'],
      ['reminders', 'Напомняния за задачи', 'и краят на наемите'], ['offers', 'Предложения от собственици и колеги'], ['views', 'Клиент отвори връзка или подборка'], ['match', 'Нов имот пасва на клиенти']],
    owner: [['chat', 'Купувач пише', 'Рада отговори или чака вас'], ['booking', 'Записан оглед'], ['offers', 'Предложение от брокер'], ['views', 'Някой отвори обявата']],
    build: [['b_res', 'Брокер резервира обект'], ['b_lead', 'Запитване или нов клиент от брокер', 'от сайта, портала и Рада'], ['b_chat', 'Купувач пише в кабинета си']],
  };
  const st = { set: undefined, subs: null, mine: null, perm: CAN() ? Notification.permission : 'na', o: {}, msg: '', busy: false };
  let css = false;
  function addCss() {
    if (css) return; css = true;
    const s = document.createElement('style');
    s.textContent = `.ogn h3.ogn-h,.ogs h3.ogn-h,.ogm-page h3.ogn-h{font:700 15px var(--font-display,inherit);margin:18px 2px 8px}.ogn h3.ogn-h:first-child,.ogs h3.ogn-h:first-child{margin-top:0}
.ogn-chs{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.ogn-ch{display:flex;gap:10px;align-items:flex-start;background:var(--surface-2,#fff);border:1.5px solid var(--line,#e7dcc8);border-radius:14px;padding:12px}
.ogn-ch.on{border-color:var(--brand,#c8102e);box-shadow:0 0 0 3px var(--brand-soft,#fbe7e6)}
.ogn-ci{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;color:#fff;flex:none}
.ogn-ci.p{background:var(--brand-fill,#c8102e)}.ogn-ci.t{background:var(--telegram,#2aa3df)}.ogn-ci.e{background:var(--ink-700,#352d24)}
.ogn-ch .tx{flex:1;min-width:0}.ogn-ch b{display:block;font-size:14px}.ogn-ch .s{font-size:12.5px;color:var(--mute,#6b6458);margin-top:2px}
.ogn-ch .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.ogn-ch .acts>*{min-height:34px;padding:5px 12px;font-size:13px}
.ogn-sw{width:40px;height:24px;border-radius:12px;background:var(--line-strong,#cfc0a6);position:relative;flex:none;border:0;padding:0;cursor:pointer}
.ogn-sw:after{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}
.ogn-sw.on{background:var(--brand-fill,#c8102e)}.ogn-sw.on:after{left:19px}.ogn-sw:disabled{opacity:.5;cursor:default}
.ogn-mx{width:100%;border-collapse:collapse;font-size:13.5px}
.ogn-mx th{font-size:11px;font-weight:700;color:var(--mute,#6b6458);text-transform:uppercase;letter-spacing:.04em;padding:4px;text-align:center;width:76px}
.ogn-mx th:first-child{text-align:left;width:auto}.ogn-mx td{padding:9px 4px;border-top:1px solid var(--line,#efe6d6);text-align:center;vertical-align:middle}
.ogn-mx td:first-child{text-align:left}.ogn-mx small{display:block;color:var(--mute,#6b6458);font-size:12px}
.ogn-ck{width:24px;height:24px;border-radius:7px;border:1.5px solid var(--line-strong,#cfc0a6);background:var(--surface-2,#fff);display:inline-grid;place-items:center;cursor:pointer;padding:0}
.ogn-ck.on{background:var(--brand-fill,#c8102e);border-color:var(--brand-fill,#c8102e)}
.ogn-ck.on:after{content:'';width:10px;height:5px;border-left:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(-45deg) translate(1px,-1px)}
.ogn-ck:disabled{opacity:.35;cursor:default}.ogn-na{color:var(--faint,#8f877a)}
.ogn-row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ogn select{display:inline-block!important;width:auto!important;margin:0 3px;vertical-align:middle;min-height:32px;padding:3px 8px;border-radius:8px;border:1px solid var(--line,#e7dcc8);background:var(--surface-2,#fff);color:inherit;font:inherit;font-weight:700}
.ogn-dev{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line,#efe6d6);font-size:13.5px}.ogn-dev:first-child{border-top:0}
.ogn-dev .di{width:32px;height:32px;border-radius:9px;background:var(--bg,#f7f1e6);display:grid;place-items:center;flex:none}
.ogn-dev .tx{flex:1;min-width:0}.ogn-dev .s{font-size:12px;color:var(--mute,#6b6458)}
.ogm{max-width:560px}.ogm-adm{display:flex;gap:12px;align-items:center;margin:12px 0 4px;padding:13px 14px;border-radius:16px;background:var(--brand-fill,#c8102e);color:#fff;text-decoration:none}.ogm-adm b{display:block;font-size:15px}.ogm-adm .ogm-tx small,.ogm-adm small{color:#fff;opacity:.88;font-size:12.5px;display:block}.ogm-adm .ogm-tx b{color:#fff}.ogm-adm .ogm-tx{flex:1}.ogm-adm .ogm-ic{background:rgba(255,255,255,.18);color:#fff}.ogm-adm .ogm-ch{color:#fff}.ogm-me{display:flex;gap:12px;align-items:center;background:var(--card,#fffdf9);border:1px solid var(--line,#efe6d6);border-radius:18px;padding:14px}
.ogm-av{width:56px;height:56px;border-radius:50%;background:#a9927a center/cover;flex:none;display:grid;place-items:center;color:#fff;font-weight:800;font-size:18px}
.ogm-mt{min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px}.ogm-mt b{font-size:16px}.ogm-ms{font-size:12.5px;color:var(--mute,#6b6458);word-break:break-all}
.ogm-chip{font-size:11.5px;font-weight:700;border-radius:8px;padding:2px 8px;background:var(--brand-soft,#fbe3e6);color:var(--brand-strong,#a30c25);margin-top:2px}
.ogm-gh{font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--mute,#8a8173);margin:18px 6px 6px}
.ogm-list{background:var(--card,#fffdf9);border:1px solid var(--line,#efe6d6);border-radius:16px;overflow:hidden}
.ogm button.ogm-it{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:12px;padding:11px 12px;border-top:1px solid var(--line,#f1e9dc);cursor:pointer;color:inherit;font:inherit}
.ogm .ogm-list>.ogm-it:first-child{border-top:0}.ogm button.ogm-it:hover{background:var(--bg,#f7f1e6)}.ogm button.ogm-it.on{background:var(--brand-soft,#fbe3e6)}
.ogm-ic{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;flex:none;background:var(--brand-soft,#fbe3e6);color:var(--brand,#c8102e)}.ogm-ic svg{width:19px;height:19px}
.ogm-ic.g{background:#e8efe6;color:#3f5a3a}.ogm-ic.b{background:#e6ecf5;color:#2f4f7f}.ogm-ic.y{background:#f4ecda;color:#8a5a00}
html[data-theme=dark] .ogm-ic.g,html[data-theme=dark] .ogm-ic.b,html[data-theme=dark] .ogm-ic.y{background:rgba(255,255,255,.08)}
.ogm-tx{flex:1;min-width:0;display:flex;flex-direction:column}.ogm-tx b{font-size:14.5px;font-weight:700}.ogm-tx small{font-size:12px;color:var(--mute,#6b6458);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ogm-v{font-size:12px;color:var(--mute,#6b6458);white-space:nowrap;max-width:40%;overflow:hidden;text-overflow:ellipsis}.ogm-v.ok{color:var(--ok,#16803c);font-weight:700}.ogm-v.w{color:var(--brand-strong,#a30c25);font-weight:700}
.ogm-ch{color:var(--mute,#b9ad99);opacity:.7;display:flex}.ogm-ch svg{width:16px;height:16px}
button.ogm-bk{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:4px;color:var(--brand-strong,#a30c25);font-weight:700;font-size:15px;padding:4px 0;margin:0 0 4px}.ogm-bk svg{width:18px;height:18px}
.ogm-h{margin:0 0 12px}
.ogm-split{display:grid;grid-template-columns:320px minmax(0,1fr);gap:28px;align-items:start}.ogm-side{position:sticky;top:12px}.ogm-side .ogm-ch{display:none}.ogm-main{min-width:0;max-width:720px}
.ogm-out{display:block;width:100%;margin-top:14px}
.oga-r{padding:10px 0;border-top:1px solid var(--line,#efe6d6);font-size:13.5px;line-height:1.4}.oga-r:first-child{border-top:0}.oga-r .s{font-size:12px;color:var(--mute,#6b6458);margin-top:2px}
.oga-ch{display:inline-block;margin:4px 6px 0 0;padding:2px 8px;border-radius:8px;background:var(--bg,#f7f1e6);font-size:12.5px}
.ogn-x{background:none;border:0;color:var(--brand-strong,#a30c25);font-weight:700;cursor:pointer;padding:4px}
.ogn-chip{display:inline-block;font-size:11.5px;font-weight:700;border-radius:999px;padding:2px 9px;background:var(--ok-soft,#e6f6ee);color:var(--ok,#007240)}
.ogn-chip.n{background:var(--bg,#efe6d6);color:var(--mute,#6b6458)}
.ogn-msg{font-size:13px;margin-top:8px;color:var(--ok,#007240);min-height:1em}.ogn-msg.err{color:var(--danger,#b42318)}
.ogn-hint{background:var(--warn-soft,#fff4e0);color:var(--warn,#8a5600);border-radius:10px;padding:8px 10px;font-size:12.5px;margin-top:8px}
.ogn button.ogn-sw,.ogn button.ogn-ck,.ogn button.ogn-x{min-height:0;min-width:0;box-shadow:none;margin:0;flex:none}
.ogn button.ogn-sw{width:40px;height:24px;padding:0;border-radius:12px}.ogn button.ogn-ck{width:24px;height:24px;padding:0;border-radius:7px}
.ogn button.ogn-x{width:auto;height:auto;padding:2px 4px;font-size:13px;line-height:1.3;border-radius:6px}
.ogn .ogn-ch .acts>a,.ogn .ogn-ch .acts>button{width:auto;flex:none}
.ogs-dg{color:var(--danger,#b42318)!important}`;
    document.head.appendChild(s);
  }
  const SV = {
    phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18h2"/></svg>',
    lap: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 19h20"/></svg>',
    tg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.7 4.3 3.4 11c-1.2.5-1.1 1.2-.2 1.5l4.4 1.4 1.7 5.2c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.2-2.1 4.5 3.3c.8.5 1.4.2 1.6-.8l2.9-13.7c.3-1.2-.4-1.7-1.6-1.3zM9 13.7l9-5.7-7.3 6.9-.3 3.2z"/></svg>',
    mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5 12 13l8.5-6.5"/></svg>',
  };
  function devName(u) {
    u = u || '';
    const os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS X|Macintosh/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : '';
    const br = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung' : /Firefox\//.test(u) ? 'Firefox' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : '';
    return [os, br].filter(Boolean).join(' · ') || T('Устройство');
  }
  const mobile = u => /iPhone|iPad|Android/.test(u || '');
  const when = d => { if (!d) return ''; const t = new Date(d), n = new Date(); return t.toDateString() === n.toDateString() ? T('днес') + ' ' + t.toTimeString().slice(0, 5) : t.toLocaleDateString(); };
  const hsel = (id, v) => `<select data-ogn-h="${id}">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === v ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}</select>`;

  async function load() {
    const { data: { user } } = await sb.auth.getUser();
    st.uid = user && user.id;
    let r = await sb.from('secretary_settings').select('*').eq('owner_id', st.uid).maybeSingle();
    if (!r.data && !r.error) r = await sb.from('secretary_settings').insert({ enabled: false }).select().single();
    st.set = r.data || {};
    const s = await sb.from('push_subs').select('id,endpoint,app,ua,created_at,last_ok_at').order('created_at', { ascending: false });
    st.subs = s.data || [];
    st.mine = null;
    if (CAN()) { try { const reg = await navigator.serviceWorker.getRegistration('/'); const sub = reg && await reg.pushManager.getSubscription(); st.mine = sub ? sub.endpoint : null; } catch (_) {} }
    st.perm = CAN() ? Notification.permission : 'na';
    try { st.mail = await fnCall({ action: 'mail_state' }); } catch (_) { st.mail = { ready: false }; }
  }
  function demoSet() { st.set = { notify_on: true, notify_chat_id: 1, notify_kinds: {}, notify_push: {}, digest_hour: 8, quiet_from: 22, quiet_to: 8 }; st.subs = [{ id: 'd1', endpoint: 'x', app: APP, ua: 'iPhone Safari', created_at: new Date().toISOString(), last_ok_at: new Date().toISOString() }]; st.mine = null; st.mail = { ready: true, email: 'demo@ogledko.bg' }; }
  function draw() {
    const el = document.getElementById('ogn'); if (!el) return;
    const o = st.o, s = st.set || {}, kinds = o.kinds || KINDS[APP];
    const on = st.mine && (st.subs || []).some(x => x.endpoint === st.mine);
    const phoneTx = !CAN() ? (IOS && !STANDALONE() ? T('На iPhone известията работят само в приложението от началния екран.') : T('Този браузър не поддържа известия. Отворете кабинета в Chrome или Safari на телефона.'))
      : st.perm === 'denied' ? T('Известията са забранени за ogledko.app. Разрешете ги в настройките на браузъра или телефона и опитайте пак.')
      : T('Известията идват веднага, дори когато приложението е затворено.');
    const phone = `<div class="ogn-ch ${on ? 'on' : ''}"><span class="ogn-ci p">${SV.phone}</span><div class="tx"><b>${T(mobile(ua) ? 'Този телефон' : 'Това устройство')}</b><div class="s">${esc(phoneTx)}</div>
      ${!CAN() && IOS && window.OGINSTALL ? `<div class="acts"><button type="button" class="${o.sec}" data-ogn-inst>${T('Как да го сложа')}</button></div>` : ''}</div>
      ${CAN() && st.perm !== 'denied' ? `<button type="button" class="ogn-sw ${on ? 'on' : ''}" data-ogn-push aria-pressed="${!!on}" aria-label="${T('Телефон')}" ${st.busy ? 'disabled' : ''}></button>` : ''}</div>`;
    const BOT = window.OGLEDKO_BOT, nl = BOT && s.notify_token ? `https://t.me/${BOT}?start=n_${s.notify_token}` : '';
    const tg = s.notify_chat_id
      ? `<div class="ogn-ch ${s.notify_on ? 'on' : ''}"><span class="ogn-ci t">${SV.tg}</span><div class="tx"><b>Telegram</b><div class="s">${T('свързан')} · <button type="button" class="ogn-x" style="padding:0" data-ogn-tgoff>${T('Откачи')}</button></div></div><button type="button" class="ogn-sw ${s.notify_on ? 'on' : ''}" data-ogn-tg aria-pressed="${!!s.notify_on}" aria-label="Telegram"></button></div>`
      : `<div class="ogn-ch"><span class="ogn-ci t">${SV.tg}</span><div class="tx"><b>Telegram</b><div class="s">${T('Отворете връзката от телефона и натиснете „Старт“ в бота.')}</div>
        <div class="acts">${nl ? `<a class="${o.btn}" href="${esc(nl)}" target="_blank" rel="noopener">${T('Свържи Telegram')}</a>` : ''}<button type="button" class="${o.sec}" data-ogn-reload>${T('Свързах го')}</button></div></div></div>`;
    const MR = st.mail && st.mail.ready, mon = MR && s.email_on !== false;
    const mail = MR
      ? `<div class="ogn-ch ${mon ? 'on' : ''}"><span class="ogn-ci e">${SV.mail}</span><div class="tx"><b>${T('Имейл')}</b><div class="s" style="word-break:break-all">${esc(st.mail.email || '')}</div></div><button type="button" class="ogn-sw ${mon ? 'on' : ''}" data-ogn-mail aria-pressed="${!!mon}" aria-label="${T('Имейл')}"></button></div>`
      : `<div class="ogn-ch"><span class="ogn-ci e">${SV.mail}</span><div class="tx"><b>${T('Имейл')}</b><div class="s">${T('Известия по имейл')}</div></div><span class="ogn-chip n">${T('скоро')}</span></div>`;
    const ev = k => !!(s.notify_email && s.notify_email[k]);
    const pv = k => s.notify_push && k in s.notify_push ? !!s.notify_push[k] : !PUSH_OFF[k];
    const tv = k => !(s.notify_kinds && s.notify_kinds[k] === false);
    const rows = kinds.map(([k, l, sub]) => `<tr><td>${T(l)}${sub ? `<small>${T(sub)}</small>` : ''}</td>
      <td><button type="button" class="ogn-ck ${pv(k) ? 'on' : ''}" data-ogn-k="p:${k}" aria-pressed="${pv(k)}" aria-label="${T('Телефон')}"></button></td>
      <td><button type="button" class="ogn-ck ${tv(k) ? 'on' : ''}" data-ogn-k="t:${k}" aria-pressed="${tv(k)}" aria-label="Telegram" ${s.notify_chat_id ? '' : 'disabled'}></button></td>${MR ? `<td><button type="button" class="ogn-ck ${ev(k) ? 'on' : ''}" data-ogn-k="e:${k}" aria-pressed="${ev(k)}" aria-label="${T('Имейл')}" ${mon ? '' : 'disabled'}></button></td>` : ''}</tr>`).join('')
      + (o.digest ? `<tr><td>${T('Сутрешна сводка в')} ${hsel('digest', s.digest_hour ?? 8)}<small>${T('само в Telegram')}</small></td><td class="ogn-na">—</td>
      <td><button type="button" class="ogn-ck ${tv('digest') ? 'on' : ''}" data-ogn-k="t:digest" aria-pressed="${tv('digest')}" aria-label="Telegram" ${s.notify_chat_id ? '' : 'disabled'}></button></td>${MR ? '<td class="ogn-na">—</td>' : ''}</tr>` : '')
      + (MR ? `<tr><td>${T('Вход от ново устройство')}<small>${T('винаги, за сигурност')}</small></td><td class="ogn-na">✓</td><td class="ogn-na">✓</td><td><button type="button" class="ogn-ck ${mon ? 'on' : ''}" disabled aria-pressed="${!!mon}" aria-label="${T('Имейл')}"></button></td></tr>` : '');
    const q = s.quiet_from != null && s.quiet_to != null;
    const devs = (st.subs || []).map(x => `<div class="ogn-dev"><span class="di">${mobile(x.ua) ? SV.phone : SV.lap}</span><div class="tx"><b>${esc(devName(x.ua))}</b> <span class="s">· ${x.app === 'owner' ? 'Owner' : x.app === 'build' ? 'Build' : 'Pro'}</span>
      <div class="s">${x.endpoint === st.mine ? T('това устройство') + ' · ' : ''}${x.last_ok_at ? T('последно') + ' ' + when(x.last_ok_at) : when(x.created_at)}</div></div><button type="button" class="ogn-x" data-ogn-rm="${esc(x.id)}">${T('Махни')}</button></div>`).join('');
    el.innerHTML = `<h3 class="ogn-h">${T('Къде да идват')}</h3><div class="ogn-chs">${phone}${tg}${mail}</div>
      <h3 class="ogn-h">${T('За какво да ви известяваме')}</h3>
      <div class="card" style="padding:6px 14px"><table class="ogn-mx"><tr><th>${T('Събитие')}</th><th>${T('Телефон')}</th><th>Telegram</th>${MR ? `<th>${T('Имейл')}</th>` : ''}</tr>${rows}</table></div>
      <h3 class="ogn-h">${T('Тихи часове')}</h3>
      <div class="card"><div class="ogn-row"><span>${q ? `${T('от')} ${hsel('qf', s.quiet_from)} ${T('до')} ${hsel('qt', s.quiet_to)}` : T('Тихи часове')}</span><button type="button" class="ogn-sw ${q ? 'on' : ''}" data-ogn-q aria-pressed="${q}" aria-label="${T('Тихи часове')}"></button></div>
      <div class="s" style="margin-top:8px;font-size:12.5px;color:var(--mute)">${T('Каквото дойде в тихите часове, ще пристигне наведнъж след тях. За отворени връзки не ви будим изобщо.')}</div></div>
      <h3 class="ogn-h">${T('Устройства с известия')}</h3>
      <div class="card">${devs || `<div class="s" style="color:var(--mute)">${T('Още няма. Натиснете „Включи“ на телефона, на който искате известия.')}</div>`}
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="${o.sec}" data-ogn-test>${T('Изпрати пробно')}</button>${MR ? `<button type="button" class="${o.sec}" data-ogn-mtest>${T('Пробно писмо')}</button>` : ''}</div><div class="ogn-msg" id="ogn-msg"></div></div>`;
  }
  function say(t, err) { const m = document.getElementById('ogn-msg'); if (m) { m.className = 'ogn-msg' + (err ? ' err' : ''); m.textContent = T(t); } else if (window.toast) toast(T(t)); }
  async function save(upd) {
    Object.assign(st.set, upd); draw();
    if (DEMO) return;
    const { error } = await sb.from('secretary_settings').update(upd).eq('owner_id', st.uid);
    if (error) { say(T('Грешка:') + ' ' + error.message, true); return; }
    st.o.onSet && st.o.onSet(st.set);
  }
  async function pushOn() {
    if (DEMO) { say('В демото известията не се включват.', true); return; }
    // iOS: разрешението трябва да се поиска веднага при докосването, без await преди това.
    const perm = await Notification.requestPermission();
    st.perm = perm;
    if (perm !== 'granted') { draw(); return; }
    st.busy = true; draw();
    try {
      const reg = (await navigator.serviceWorker.getRegistration('/')) || (await navigator.serviceWorker.register('/sw.js'));
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ub64(window.OGLEDKO_VAPID) });
      const j = sub.toJSON();
      const { error } = await sb.rpc('push_subscribe', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_app: APP, p_ua: ua });
      if (error) throw error;
      st.busy = false; await load(); draw(); say('Известията на телефона са включени.');
    } catch (e) { st.busy = false; draw(); say(T('Грешка:') + ' ' + (e.message || e), true); }
  }
  async function pushOff() {
    if (DEMO) return;
    st.busy = true; draw();
    try {
      const reg = await navigator.serviceWorker.getRegistration('/'); const sub = reg && await reg.pushManager.getSubscription();
      if (sub) { await sb.from('push_subs').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
    } catch (_) {}
    st.busy = false; await load(); draw();
  }
  let bound = false;
  function bind() {
    if (bound) return; bound = true;
    document.addEventListener('click', async e => {
      const t = e.target; if (!t.closest || !t.closest('#ogn')) return; let b;
      if (t.closest('[data-ogn-inst]')) { window.OGINSTALL && OGINSTALL.show(true); return; }
      if ((b = t.closest('[data-ogn-push]'))) { if (b.disabled) return; b.classList.contains('on') ? pushOff() : pushOn(); return; }
      if (t.closest('[data-ogn-tg]')) { save({ notify_on: !st.set.notify_on }); return; }
      if (t.closest('[data-ogn-mail]')) { save({ email_on: st.set.email_on === false }); return; }
      if ((b = t.closest('[data-ogn-mtest]'))) {
        if (DEMO) { say('В демото писма не се изпращат.', true); return; }
        b.disabled = true;
        try { const j = await fnCall({ action: 'mail_test', text: T('Пробно писмо: така ще изглеждат известията на имейл.') }); say(j.ok ? 'Писмото е изпратено. Проверете пощата.' : 'Писмото не тръгна. Опитайте по-късно.', !j.ok); }
        catch (err) { say(T('Грешка:') + ' ' + err.message, true); }
        b.disabled = false; return;
      }
      if (t.closest('[data-ogn-tgoff]')) { save({ notify_chat_id: null }); return; }
      if (t.closest('[data-ogn-reload]')) { if (!DEMO) await load(); draw(); return; }
      if ((b = t.closest('[data-ogn-k]'))) {
        if (b.disabled) return; const [c, k] = b.dataset.ognK.split(':');
        if (c === 'p') { const m = { ...(st.set.notify_push || {}) }; const cur = k in m ? !!m[k] : !PUSH_OFF[k]; m[k] = !cur; save({ notify_push: m }); }
        else if (c === 'e') { const m = { ...(st.set.notify_email || {}) }; m[k] = !m[k]; save({ notify_email: m }); }
        else { const m = { ...(st.set.notify_kinds || {}) }; m[k] = m[k] === false; save({ notify_kinds: m }); }
        return;
      }
      if (t.closest('[data-ogn-q]')) { const q = st.set.quiet_from != null && st.set.quiet_to != null; save(q ? { quiet_from: null, quiet_to: null } : { quiet_from: 22, quiet_to: 8 }); return; }
      if ((b = t.closest('[data-ogn-rm]'))) { if (DEMO) return; await sb.from('push_subs').delete().eq('id', b.dataset.ognRm); await load(); draw(); return; }
      if ((b = t.closest('[data-ogn-test]'))) {
        if (DEMO) { say('В демото известията не се включват.', true); return; }
        b.disabled = true;
        try {
          const { data: { session } } = await sb.auth.getSession();
          const r = await fetch(SB_URL + '/functions/v1/telegram', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ action: 'push_test', text: T('Пробно известие: така ще изглеждат новите заявки и огледи.') }) });
          const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
          say(j.sent ? 'Изпратено. Проверете телефона.' : 'Няма включени устройства. Първо натиснете „Включи“.', !j.sent);
        } catch (err) { say(T('Грешка:') + ' ' + err.message, true); }
        b.disabled = false; return;
      }
    });
    document.addEventListener('change', e => {
      const sel = e.target.closest && e.target.closest('#ogn [data-ogn-h]'); if (!sel) return;
      const v = +sel.value, k = sel.dataset.ognH;
      if (k === 'digest') save({ digest_hour: v });
      else { const u = k === 'qf' ? { quiet_from: v } : { quiet_to: v }; const f = u.quiet_from ?? st.set.quiet_from, to = u.quiet_to ?? st.set.quiet_to; if (f === to) { say('Началото и краят трябва да са различни.', true); draw(); return; } save(u); }
    });
  }
  function notify(o) {
    addCss(); bind();
    st.o = Object.assign({ btn: 'pri', sec: 'sec' }, o || {});
    const fill = async () => { if (DEMO) demoSet(); else { try { await load(); } catch (e) { console.error(e); st.set = {}; st.subs = []; } } draw(); };
    setTimeout(fill, 0);
    return `<div class="ogn" id="ogn"><p style="color:var(--mute)">${T('Зареждане…')}</p></div>`;
  }
  // 2FA (TOTP през Supabase MFA)
  const MF = { st: 'load', enroll: null };
  function mfaHtml(o) {
    if (MF.st === 'load') { setTimeout(mfaLoad, 0); return `<div style="color:var(--mute)">${T('Зареждане…')}</div>`; }
    const hint = `<div style="font-size:13px;color:var(--mute);margin:0 0 10px">${T('Освен паролата при вход ще искаме 6 цифри от Google Authenticator или друго приложение за кодове. Така никой не влиза само с паролата ви.')}</div>`;
    if (MF.st === 'on') return hint + `<div class="ogn-row"><span class="ogn-chip">${T('Включено')}</span><button type="button" class="${o.sec}" data-mfa-off>${T('Изключи кода')}</button></div><div class="ogn-msg" id="ogs-fmsg"></div>`;
    if (MF.enroll) return `<div style="font-size:13px;color:var(--mute);margin:0 0 10px">${T('Сканирайте кода с приложението (Google Authenticator, Microsoft Authenticator, 1Password) и въведете 6-те цифри.')}</div>
      <img src="${MF.enroll.qr}" alt="QR" width="180" height="180" style="background:#fff;border-radius:12px;padding:8px;display:block">
      <div style="font-size:12px;color:var(--mute);margin:8px 0">${T('Или въведете ключа ръчно:')} <code style="word-break:break-all;user-select:all">${esc(MF.enroll.secret)}</code></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="ogs-fcode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456" style="max-width:140px"><button type="button" class="${o.btn}" data-mfa-ok>${T('Потвърди')}</button><button type="button" class="${o.sec}" data-mfa-no>${T('Отказ')}</button></div><div class="ogn-msg" id="ogs-fmsg"></div>`;
    return hint + `<button type="button" class="${o.btn}" data-mfa-on>${T('Включи кода')}</button><div class="ogn-msg" id="ogs-fmsg"></div>`;
  }
  const mfaDraw = () => { const c = document.getElementById('ogs-mfa'); if (c) c.innerHTML = mfaHtml(st.so || {}); };
  async function mfaLoad() { try { const f = await sb.auth.mfa.listFactors(); MF.st = ((f.data && f.data.totp) || []).some(x => x.status === 'verified') ? 'on' : 'off'; } catch (_) { MF.st = 'off'; } mfaDraw(); }
  const fsay = (t, err) => { const m = document.getElementById('ogs-fmsg'); if (m) { m.className = 'ogn-msg' + (err ? ' err' : ''); m.textContent = t; } };
  document.addEventListener('click', async e => {
    const t = e.target; if (!t.closest || !t.closest('#ogs-mfa')) return;
    if (t.closest('[data-mfa-on]')) {
      const f = await sb.auth.mfa.listFactors(); for (const x of (f.data && f.data.all) || []) if (x.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: x.id });
      const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Огледко ' + Date.now().toString(36), issuer: 'Огледко' });
      if (error) { fsay(T('Грешка:') + ' ' + error.message, true); return; }
      MF.enroll = { id: data.id, qr: data.totp.qr_code, secret: data.totp.secret }; mfaDraw(); setTimeout(() => document.getElementById('ogs-fcode')?.focus(), 30); return;
    }
    if (t.closest('[data-mfa-no]')) { if (MF.enroll) await sb.auth.mfa.unenroll({ factorId: MF.enroll.id }); MF.enroll = null; mfaDraw(); return; }
    if (t.closest('[data-mfa-ok]')) {
      const code = (document.getElementById('ogs-fcode').value || '').replace(/\D/g, '');
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: MF.enroll.id, code });
      if (error) { fsay(T('Кодът не е верен. Опитайте със следващия.'), true); return; }
      MF.enroll = null; MF.st = 'on'; mfaDraw(); fsay(T('Готово. При следващия вход ще искаме код.')); return;
    }
    if (t.closest('[data-mfa-off]')) {
      const f = await sb.auth.mfa.listFactors(); let err = null;
      for (const x of (f.data && f.data.totp) || []) { const r = await sb.auth.mfa.unenroll({ factorId: x.id }); if (r.error) err = r.error; }
      if (err) { fsay(T('Грешка:') + ' ' + err.message, true); return; }
      MF.st = 'off'; mfaDraw(); return;
    }
  });
  // Ако профилът има код, а тази сесия още не е минала през него — към входа за кода.
  if (!DEMO && window.sb && sb.auth.mfa) sb.auth.mfa.getAuthenticatorAssuranceLevel().then(({ data }) => {
    if (data && data.nextLevel === 'aal2' && data.currentLevel !== 'aal2') location.replace(APP === 'owner' ? '/owner/login/' : APP === 'build' ? '/build/login/' : '/login/');
  }).catch(() => {});
  // Размер на текста
  function fontSize(o) {
    o = Object.assign({ btn: 'pri', sec: 'sec' }, o || {}); st.fo = o;
    const l = document.documentElement.getAttribute('data-fs') === 'l';
    return `<div id="ogs-fs" style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="${l ? o.sec : o.btn}" data-fs="n">${T('Обикновен')}</button><button type="button" class="${l ? o.btn : o.sec}" data-fs="l" style="font-size:1.12em">${T('Едър')}</button></div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#ogs-fs [data-fs]'); if (!b) return;
    const v = b.dataset.fs; try { localStorage.setItem('ogledko-fs', v); } catch (_) {}
    if (v === 'l') document.documentElement.setAttribute('data-fs', 'l'); else document.documentElement.removeAttribute('data-fs');
    document.getElementById('ogs-fs').outerHTML = fontSize(st.fo);
  });
  // Сигурност: имейл, парола, изход и изход от всички устройства.
  function security(o) {
    addCss(); o = Object.assign({ btn: 'pri', sec: 'sec', login: '/login/' }, o || {}); st.so = o;
    const u = o.user || {};
    return `<div class="ogs" id="ogs"><h3 class="ogn-h">${T('Имейл за вход')}</h3><div class="card" id="ogs-mail">${st.mailOpen
      ? `<label style="display:block;font-size:13px;color:var(--mute)">${T('Нов имейл')}<input type="email" id="ogs-new" autocomplete="email" style="margin-top:4px;max-width:340px"></label><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="${o.btn}" data-ogs-msend>${T('Изпрати потвърждение')}</button><button type="button" class="${o.sec}" data-ogs-mno>${T('Отказ')}</button></div><div class="ogn-msg" id="ogs-mmsg"></div>`
      : `<div class="ogn-row"><b style="word-break:break-all">${esc(u.email || '')}</b>${DEMO ? '' : `<button type="button" class="${o.sec}" data-ogs-mail>${T('Смени')}</button>`}</div>`}</div>
      <h3 class="ogn-h">${T('Парола')}</h3>${window.OGAUTH && !DEMO ? OGAUTH.pwCard(u, { btn: o.btn, sec: o.sec }) : ''}
      ${DEMO ? '' : `<h3 class="ogn-h">${T('Вход с код от приложение')}</h3><div class="card" id="ogs-mfa">${mfaHtml(o)}</div>`}
      <h3 class="ogn-h">${T('Устройства и входове')}</h3><div class="card"><div style="font-size:13px;color:var(--mute);margin:0 0 10px">${T('Тук са телефоните и компютрите, от които сте влизали. При вход от ново устройство ви известяваме в Telegram, на телефона и по имейл.')}</div>
      <div id="ogs-devs" style="margin:0 0 12px">${(setTimeout(logLoad, 0), '')}</div><div style="font-size:13px;color:var(--mute);margin:0 0 10px">${T('Не познавате устройство? Излезте от всички устройства и сменете паролата.')}</div>
      <div id="ogs-all"><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="${o.sec}" data-ogs-out>${T('Изход')}</button><button type="button" class="${o.sec} ogs-dg" data-ogs-all>${T('Изход от всички устройства')}</button></div></div></div></div>`;
  }
  document.addEventListener('click', async e => {
    const t = e.target; if (!t.closest || !t.closest('#ogs')) return;
    const o = st.so || {}, box = document.getElementById('ogs-all');
    if (t.closest('[data-ogs-out]')) { if (DEMO) { location.href = o.login; return; } await sb.auth.signOut(); location.replace(o.login); return; }
    if (t.closest('[data-ogs-all]')) {
      box.innerHTML = `<b>${T('Да изляза ли от всички устройства?')}</b><div style="font-size:13px;color:var(--mute);margin:6px 0 10px">${T('Излизате навсякъде: на телефона, компютъра и в инсталираните приложения. После влизате отново с имейл и парола или с линк.')}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="${o.btn}" data-ogs-go>${T('Да, излез навсякъде')}</button><button type="button" class="${o.sec}" data-ogs-no>${T('Отказ')}</button></div>`;
      return;
    }
    if (t.closest('[data-ogs-mail]')) { st.mailOpen = true; document.getElementById('ogs').outerHTML = security(o); setTimeout(() => document.getElementById('ogs-new')?.focus(), 30); return; }
    if (t.closest('[data-ogs-mno]')) { st.mailOpen = false; document.getElementById('ogs').outerHTML = security(o); return; }
    if (t.closest('[data-ogs-msend]')) {
      const v = (document.getElementById('ogs-new').value || '').trim().toLowerCase(), m = document.getElementById('ogs-mmsg');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { m.className = 'ogn-msg err'; m.textContent = T('Въведете правилен имейл.'); return; }
      const bt = t.closest('[data-ogs-msend]'); bt.disabled = true;
      const { error } = await sb.auth.updateUser({ email: v }, { emailRedirectTo: location.origin + o.login });
      bt.disabled = false;
      if (error) { m.className = 'ogn-msg err'; m.textContent = T('Грешка:') + ' ' + error.message; return; }
      m.className = 'ogn-msg'; m.textContent = T('Изпратихме писма на стария и на новия адрес. Потвърдете от двете писма и новият имейл ще заработи.'); return;
    }
    if (t.closest('[data-ogs-no]')) { document.getElementById('ogs').outerHTML = security(o); return; }
    if (t.closest('[data-ogs-go]')) {
      if (DEMO) { location.href = o.login; return; }
      t.disabled = true;
      try { const reg = await navigator.serviceWorker?.getRegistration('/'); const sub = reg && await reg.pushManager?.getSubscription(); if (sub) { await sb.from('push_subs').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); } } catch (_) {}
      await sb.auth.signOut({ scope: 'global' }); location.replace(o.login);
    }
  });
  // ---- Моите данни: архив ZIP и изтриване с кошче за 14 дни ----
  const TABLES = {
    pro: ['profiles', 'clients', 'client_tasks', 'showings', 'properties', 'property_prices', 'property_views', 'offers', 'selections', 'deals', 'secretary_settings', 'secretary_knowledge', 'conversations', 'messages', 'invoices', 'broker_offers'],
    owner: ['profiles', 'properties', 'property_views', 'broker_offers', 'conversations', 'messages', 'secretary_settings', 'invoices'],
    build: ['profiles', 'dev_projects'],
  };
  const DEV = ['dev_buildings', 'dev_units', 'dev_unit_prices', 'dev_reservations', 'dev_deals', 'dev_payments', 'dev_commissions', 'dev_deal_docs', 'dev_inquiries', 'dev_leads', 'dev_partners', 'dev_promos', 'dev_updates', 'dev_buyer_msgs', 'dev_team'];
  const loadJs = u => new Promise((ok, no) => { if (window.JSZip) return ok(); const x = document.createElement('script'); x.src = u; x.onload = ok; x.onerror = no; document.head.appendChild(x); });
  const csv = rows => {
    const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
    const cell = v => { if (v == null) return ''; if (typeof v === 'object') v = JSON.stringify(v); v = String(v); return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '\ufeff' + [cols.join(';'), ...rows.map(r => cols.map(c => cell(r[c])).join(';'))].join('\r\n');
  };
  async function exportZip(btn) {
    const o = st.do || {}, app = o.app || APP;
    const say2 = t => { const m = document.getElementById('ogd-msg'); if (m) { m.className = 'ogn-msg'; m.textContent = t; } };
    btn.disabled = true; say2(T('Подготвяме архива…'));
    try {
      await loadJs('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
      const { data: { user } } = await sb.auth.getUser(); const uid = user.id;
      const zip = new JSZip(), out = { exported_at: new Date().toISOString(), email: user.email, app };
      for (const n of TABLES[app]) {
        // Build: проектите, до които имате достъп — свои и на екипа, в който сте (RLS дава само позволеното от ролята).
        let r = app === 'build' && n === 'dev_projects' ? await sb.from(n).select('*') : await sb.from(n).select('*').eq(n === 'profiles' ? 'id' : 'owner_id', uid);
        if (r.error && n === 'broker_offers') r = await sb.from(n).select('*').eq('broker_id', uid);
        if (!r.error) out[n] = r.data || [];
      }
      if (app === 'build') {
        const ids = (out.dev_projects || []).map(x => x.id);
        for (const n of DEV) { if (!ids.length) break; const r = await sb.from(n).select('*').in('project_id', ids).limit(10000); if (!r.error) out[n] = r.data || []; }
      }
      zip.file('ogledko.json', JSON.stringify(out, null, 2));
      for (const [n, rows] of Object.entries(out)) if (Array.isArray(rows) && rows.length) zip.file('excel/' + n + '.csv', csv(rows));
      // файлове: снимки на имотите (публични) и документи (лични)
      const files = [];
      for (const p of out.properties || []) (p.photos || []).forEach((f, i) => files.push(['property-photos', f, 'photos/' + (p.code || p.id) + '/' + String(i + 1).padStart(2, '0') + '-' + String(f).split('/').pop()]));
      for (const d of out.deals || []) for (const [k, x] of Object.entries(d.docs || {})) for (const f of (x && x.files) || []) { const pth = typeof f === 'string' ? f : f && f.path; if (pth) files.push(['deal-docs', pth, 'documents/' + (d.id || 'deal').slice(0, 8) + '/' + k + '-' + pth.split('/').pop()]); }
      for (const x of out.dev_deal_docs || []) if (x.path) files.push(['build-docs', x.path, 'documents/' + String(x.deal_id || '').slice(0, 8) + '/' + (x.name || x.path.split('/').pop())]);
      if (app === 'owner') for (const p of out.properties || []) { const l = await sb.storage.from('owner-docs').list(uid + '/' + p.id, { limit: 100 }); for (const f of l.data || []) files.push(['owner-docs', uid + '/' + p.id + '/' + f.name, 'documents/' + (p.code || p.id) + '/' + f.name]); }
      const pr = (out.profiles || [])[0] || {};
      if (pr.photo_path) files.push(['brokers', pr.photo_path, 'profile/' + pr.photo_path.split('/').pop()]);
      if (pr.logo_path) files.push(['brokers', pr.logo_path, 'profile/' + pr.logo_path.split('/').pop()]);
      let i = 0, miss = [];
      for (const [b, pth, name] of files.slice(0, 1500)) {
        i++; if (i % 10 === 0) say2(T('Подготвяме архива…') + ' ' + i + '/' + files.length);
        try { const { data, error } = await sb.storage.from(b).download(pth); if (error) throw error; zip.file(name, data); } catch (_) { miss.push(b + '/' + pth); }
      }
      zip.file('README.txt', 'Огледко — архив на данните\r\n' + new Date().toLocaleString() + '\r\n\r\nogledko.json — всички данни\r\nexcel/*.csv — таблиците за Excel (разделител ;)\r\nphotos/ — снимките на имотите\r\ndocuments/ — документите\r\n' + (miss.length ? '\r\nНе успяхме да свалим:\r\n' + miss.join('\r\n') : ''));
      const blob = await zip.generateAsync({ type: 'blob' }, m => say2(T('Подготвяме архива…') + ' ' + Math.round(m.percent) + '%'));
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ogledko-' + app + '-' + new Date().toISOString().slice(0, 10) + '.zip'; document.body.appendChild(a); a.click(); a.remove();
      say2(T('Архивът е изтеглен.'));
    } catch (e) { const m = document.getElementById('ogd-msg'); if (m) { m.className = 'ogn-msg err'; m.textContent = T('Грешка:') + ' ' + (e.message || e); } }
    btn.disabled = false;
  }
  function data(o) {
    addCss(); o = Object.assign({ btn: 'pri', sec: 'sec', login: '/login/', app: APP }, o || {}); st.do = o;
    return `<div class="ogd" id="ogd"><h3 class="ogn-h">${T('Моите данни')}</h3><div class="card"><div style="font-size:13px;color:var(--mute);margin:0 0 10px">${T('Един архив ZIP: всички таблици (Excel/CSV и JSON), снимките на имотите и документите.')} ${T('Данните ви са в ЕС (Франкфурт) и се виждат само от вас.')}</div>
      <button type="button" class="${o.btn}" data-ogd-zip>${T('Изтегли всичко')}</button><div class="ogn-msg" id="ogd-msg"></div></div>
      <h3 class="ogn-h">${T('Изтриване на акаунта')}</h3><div class="card" id="ogd-del" style="border-color:var(--danger-soft,#f1c3be)"><div style="font-size:13px;color:var(--mute);margin:0 0 10px">${T('Първо изтеглете архива. Акаунтът отива в кошчето за 14 дни: секретарят спира, а ако влезете отново, можете да го върнете. След 14 дни всичко се изтрива завинаги.')}</div>
      ${st.delOpen ? `<div style="font-size:13px;margin:0 0 6px">${T('Напишете ИЗТРИЙ, за да потвърдите.')}</div><input id="ogd-conf" autocomplete="off" style="max-width:240px"><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button type="button" class="${o.btn}" data-ogd-go>${T('Изтрий след 14 дни')}</button><button type="button" class="${o.sec}" data-ogd-no>${T('Отказ')}</button></div><div class="ogn-msg" id="ogd-dmsg"></div>`
        : `<button type="button" class="${o.sec} ogs-dg" data-ogd-del>${T('Изтрий акаунта')}</button>`}</div></div>`;
  }
  async function fnCall(body) {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch(SB_URL + '/functions/v1/telegram', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.status); return j;
  }
  document.addEventListener('click', async e => {
    const t = e.target; if (!t.closest || !t.closest('#ogd')) return; const o = st.do || {}; let b;
    if ((b = t.closest('[data-ogd-zip]'))) { if (DEMO) return; exportZip(b); return; }
    if (t.closest('[data-ogd-del]')) { st.delOpen = true; document.getElementById('ogd').outerHTML = data(o); setTimeout(() => document.getElementById('ogd-conf')?.focus(), 30); return; }
    if (t.closest('[data-ogd-no]')) { st.delOpen = false; document.getElementById('ogd').outerHTML = data(o); return; }
    if ((b = t.closest('[data-ogd-go]'))) {
      const m = document.getElementById('ogd-dmsg');
      if ((document.getElementById('ogd-conf').value || '').trim() !== 'ИЗТРИЙ') { m.className = 'ogn-msg err'; m.textContent = T('Напишете ИЗТРИЙ с главни букви'); return; }
      if (DEMO) { location.href = o.login; return; }
      b.disabled = true;
      try { await fnCall({ action: 'delete_account' }); await sb.auth.signOut(); location.replace(o.login + '?deleted=1'); }
      catch (err) { b.disabled = false; m.className = 'ogn-msg err'; m.textContent = T('Грешка:') + ' ' + err.message; }
    }
  });
  // Плашка „Акаунтът ще бъде изтрит“ с бутон „Върни“ (показва се при вход, докато акаунтът е в кошчето).
  function pending(prof) {
    if (!prof || !prof.delete_at || document.getElementById('ogd-bar')) return;
    addCss();
    const d = document.createElement('div'); d.id = 'ogd-bar';
    d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:60;background:var(--danger,#b42318);color:#fff;border-radius:14px;padding:10px 12px 10px 16px;display:flex;gap:12px;align-items:center;box-shadow:0 10px 30px -10px rgba(0,0,0,.5);max-width:calc(100% - 24px);font-size:14px';
    d.innerHTML = `<span>${T('Акаунтът ще бъде изтрит на')} <b>${new Date(prof.delete_at).toLocaleDateString()}</b></span><button type="button" style="border:0;border-radius:10px;background:#fff;color:#b42318;font-weight:800;padding:8px 12px;cursor:pointer;white-space:nowrap">${T('Върни акаунта')}</button>`;
    d.querySelector('button').onclick = async () => {
      const { error } = await sb.from('profiles').update({ delete_at: null }).eq('id', prof.id);
      if (error) { alert(error.message); return; }
      prof.delete_at = null; d.remove(); (window.toast || alert)(T('Акаунтът е върнат. Включете секретаря отново, ако ви трябва.'));
    };
    document.body.appendChild(d);
  }
  // ---- Входове по устройства: записваме устройството веднъж на сесия; ново устройство → известие (054_activity_logins.sql) ----
  const devKey = () => { let k = null; try { k = localStorage.getItem('og-dev'); if (!k) { k = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('og-dev', k); } } catch (_) { k = null; } return k; };
  async function seen() {
    if (DEMO || !window.sb) return;
    try {
      const { data: { session } } = await sb.auth.getSession(); if (!session) return;
      const f = 'og-seen-' + session.user.id; if (sessionStorage.getItem(f)) return;
      const k = devKey(); if (!k) return;
      const { error } = await sb.rpc('login_seen', { p_dev: k, p_name: devName(ua), p_ua: ua.slice(0, 400), p_app: APP });
      if (!error) sessionStorage.setItem(f, '1');
    } catch (_) {}
  }
  setTimeout(seen, 1500);
  const LG = { list: null };
  async function logLoad() {
    if (DEMO) LG.list = [{ id: 1, dev: devKey(), name: devName(ua), app: APP, ip: '85.130.12.x', last_at: new Date().toISOString() }, { id: 2, dev: 'x', name: 'iPhone · Safari', app: APP, ip: '85.130.12.x', last_at: new Date(Date.now() - 864e5 * 2).toISOString() }];
    else { const r = await sb.from('login_devices').select('id,dev,name,app,ip,created_at,last_at').order('last_at', { ascending: false }).limit(30); LG.list = r.data || []; }
    logDraw();
  }
  function logDraw() {
    const c = document.getElementById('ogs-devs'); if (!c) return;
    if (LG.list === null) { c.innerHTML = `<div style="color:var(--mute)">${T('Зареждане…')}</div>`; return; }
    const me = devKey();
    c.innerHTML = LG.list.map(x => `<div class="ogn-dev"><span class="di">${/iPhone|iPad|Android/.test(x.name || '') ? SV.phone : SV.lap}</span><div class="tx"><b>${esc(x.name || T('Устройство'))}</b> <span class="s">· ${x.app === 'owner' ? 'Owner' : x.app === 'build' ? 'Build' : 'Pro'}</span>
      <div class="s">${x.dev === me ? `<b style="color:var(--ok,#16a34a)">${T('това устройство')}</b> · ` : ''}${T('последно')} ${when(x.last_at)}${x.ip ? ' · IP ' + esc(x.ip) : ''}</div></div>${x.dev === me ? '' : `<button type="button" class="ogn-x" data-ogs-forget="${x.id}">${T('Забрави')}</button>`}</div>`).join('')
      || `<div class="s" style="color:var(--mute)">${T('Още няма записани входове.')}</div>`;
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-ogs-forget]'); if (!b) return;
    if (!DEMO) await sb.from('login_devices').delete().eq('id', +b.dataset.ogsForget);
    LG.list = (LG.list || []).filter(x => String(x.id) !== b.dataset.ogsForget); logDraw();
  });

  // ---- Журнал на действията: агенция (Pro) и екип на строителя (Build) ----
  const L3 = () => { const l = (window.OG_LANG || document.documentElement.lang || 'bg').slice(0, 2); return l === 'ru' ? 1 : l === 'en' ? 2 : 0; };
  const W = (a) => a[L3()];
  const ACTX = {
    client: [['нов клиент', 'новый клиент', 'new client'], ['промяна по клиент', 'изменён клиент', 'client updated'], ['изтрит клиент', 'удалён клиент', 'client deleted']],
    property: [['нов имот', 'новый объект', 'new property'], ['промяна по имот', 'изменён объект', 'property updated'], ['изтрит имот', 'удалён объект', 'property deleted']],
    deal: [['нова сделка', 'новая сделка', 'new deal'], ['промяна по сделка', 'изменена сделка', 'deal updated'], ['изтрита сделка', 'удалена сделка', 'deal deleted']],
    showing: [['нов оглед', 'новый показ', 'new viewing'], ['промяна по оглед', 'изменён показ', 'viewing updated'], ['изтрит оглед', 'удалён показ', 'viewing deleted']],
    unit: [['нов обект', 'новая квартира', 'new unit'], ['промяна по обект', 'изменена квартира', 'unit updated'], ['изтрит обект', 'удалена квартира', 'unit deleted']],
    reservation: [['нова резервация', 'новая бронь', 'new reservation'], ['промяна по резервация', 'изменена бронь', 'reservation updated'], ['изтрита резервация', 'удалена бронь', 'reservation deleted']],
    dev_deal: [['нова сделка', 'новая сделка', 'new deal'], ['промяна по сделка', 'изменена сделка', 'deal updated'], ['изтрита сделка', 'удалена сделка', 'deal deleted']],
    payment: [['ново плащане', 'новый платёж', 'new payment'], ['промяна по плащане', 'изменён платёж', 'payment updated'], ['изтрито плащане', 'удалён платёж', 'payment deleted']],
  };
  const FLD = {
    stage: ['етап', 'этап', 'stage'], status: ['статус', 'статус', 'status'], price: ['цена', 'цена', 'price'], hot: ['горещ', 'горячий', 'hot'],
    owner_id: ['отговорник', 'ответственный', 'assignee'], budget_max: ['бюджет до', 'бюджет до', 'budget up to'], contract_to: ['договор до', 'договор до', 'contract until'],
    paid_at: ['комисионата е получена', 'комиссия получена', 'commission received'], starts_at: ['час', 'время', 'time'], outcome: ['резултат', 'результат', 'outcome'],
    expires_at: ['валидна до', 'действует до', 'valid until'], deposit: ['депозит', 'депозит', 'deposit'], notary_on: ['нотариус', 'нотариус', 'notary'],
    paid_on: ['платено на', 'оплачено', 'paid on'], paid_amount: ['платена сума', 'оплачено сумма', 'paid amount'], amount: ['сума', 'сумма', 'amount'],
  };
  const CODES = { free: 'Свободен', reserved: 'Резерв', contract: 'Договор', sold: 'Продаден', hidden: 'Скрит', active: 'Активна', expired: 'Изтекла', released: 'Освободена', converted: 'Сделка', prelim: 'Предварителен договор', notary: 'Нотариален акт', cancelled: 'Отказана', planned: 'Планиран', confirmed: 'Потвърден', done: 'Проведен' };
  const AS = { o: null, rows: null, who: 'all', more: false };
  function aVal(f, v) {
    if (v === null || v === undefined || v === '') return '—';
    if (f === 'owner_id') return esc(aWho(v));
    if (typeof v === 'boolean') return W(v ? ['да', 'да', 'yes'] : ['не', 'нет', 'no']);
    if (typeof v === 'number' || /^\d+(\.\d+)?$/.test(String(v))) return (+v).toLocaleString(LOCALE()) + (/price|amount|deposit|budget/.test(f) ? ' €' : '');
    if (/^\d{4}-\d\d-\d\d/.test(String(v))) { const d = new Date(v); return String(v).length > 10 ? d.toLocaleString(LOCALE(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(LOCALE(), { day: 'numeric', month: 'short', year: 'numeric' }); }
    return esc(T(CODES[v] || v));
  }
  const LOCALE = () => ['bg-BG', 'ru-RU', 'en-GB'][L3()];
  const aWho = id => { const o = AS.o || {}; if (!id) return W(['Секретар / система', 'Секретарь / система', 'Assistant / system']); if (id === o.me) return W(['Вие', 'Вы', 'You']); return (o.names || {})[id] || '—'; };
  async function aLoad(more) {
    const o = AS.o; if (!o) return;
    if (DEMO) { AS.rows = aDemo(); AS.more = false; aDraw(); return; }
    let q = sb.from('activity_log').select('*').eq('scope', o.scope).eq('scope_id', o.scopeId).order('created_at', { ascending: false }).limit(50);
    if (AS.who !== 'all') q = AS.who === 'sys' ? q.is('actor', null) : q.eq('actor', AS.who);
    if (more && AS.rows && AS.rows.length) q = q.lt('created_at', AS.rows[AS.rows.length - 1].created_at);
    const r = await q; const rows = r.data || [];
    AS.rows = more ? [...(AS.rows || []), ...rows] : rows; AS.more = rows.length === 50; aDraw();
  }
  function aDemo() {
    const o = AS.o, ids = Object.keys(o.names || {}), n = Date.now(); let a = ids.find(x => x !== o.me); if (!a) { a = 'demo-2'; o.names[a] = 'Мария Колева'; }
    return o.scope === 'dev'
      ? [{ actor: a, entity: 'reservation', action: 'add', label: 'А-12 · Петър Георгиев', created_at: new Date(n - 9e5).toISOString() }, { actor: o.me, entity: 'unit', action: 'edit', label: 'Б-4', detail: { price: [118000, 112000] }, created_at: new Date(n - 72e5).toISOString() }, { actor: a, entity: 'dev_deal', action: 'edit', label: 'А-7 · Елена Иванова', detail: { stage: ['prelim', 'notary'] }, created_at: new Date(n - 864e5).toISOString() }]
      : [{ actor: a, entity: 'client', action: 'edit', label: 'Мария Петрова', detail: { stage: ['Квалифициран', 'Оглед'] }, created_at: new Date(n - 6e5).toISOString() }, { actor: null, entity: 'client', action: 'add', label: 'Олег', created_at: new Date(n - 36e5).toISOString() }, { actor: o.me, entity: 'property', action: 'edit', label: 'VAR-104 · Двустаен Чайка', detail: { price: [145000, 139000] }, created_at: new Date(n - 864e5).toISOString() }];
  }
  function aDraw() {
    const c = document.getElementById('oga-list'); if (!c) return;
    if (AS.rows === null) { c.innerHTML = `<div style="color:var(--mute)">${T('Зареждане…')}</div>`; return; }
    const ai = { add: 0, edit: 1, del: 2 };
    c.innerHTML = AS.rows.map(x => {
      const ph = ACTX[x.entity] ? W(ACTX[x.entity][ai[x.action]]) : x.entity;
      const ch = Object.entries(x.detail || {}).map(([f, v]) => `<span class="oga-ch">${W(FLD[f] || [f, f, f])}: ${f === 'paid_at' && !v[0] ? aVal(f, v[1]) : aVal(f, v[0]) + ' → ' + aVal(f, v[1])}</span>`).join('');
      const pj = x.project_id && AS.o.projects ? AS.o.projects[x.project_id] : '';
      return `<div class="oga-r"><div class="oga-t"><b>${esc(aWho(x.actor))}</b> · ${esc(ph)}${x.label ? ` <span data-noi18n>„${esc(x.label)}“</span>` : ''}</div>${ch ? `<div>${ch}</div>` : ''}
        <div class="s">${when(x.created_at)}${pj ? ' · ' + esc(pj) : ''}</div></div>`;
    }).join('') || `<div class="s" style="color:var(--mute)">${W(['Още няма записи. Тук ще се вижда кой какво променя: етапи на клиенти, цени, сделки, огледи.', 'Пока нет записей. Здесь будет видно, кто что меняет: этапы клиентов, цены, сделки, показы.', 'Nothing yet. Here you will see who changes what: client stages, prices, deals, viewings.'])}</div>`;
    c.innerHTML += AS.more ? `<div style="margin-top:10px"><button type="button" class="${AS.o.sec}" data-oga-more>${W(['Още', 'Ещё', 'More'])}</button></div>` : '';
  }
  function activity(o) {
    addCss(); AS.o = Object.assign({ btn: 'pri', sec: 'sec', names: {} }, o || {}); AS.rows = null;
    const opts = [['all', W(['Всички', 'Все', 'Everyone'])], ...Object.entries(AS.o.names).map(([k, v]) => [k, k === AS.o.me ? W(['Вие', 'Вы', 'You']) : v]), ['sys', W(['Секретар / система', 'Секретарь / система', 'Assistant / system'])]];
    setTimeout(() => aLoad(), 0);
    return `<div class="oga" id="oga"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px"><span class="s" style="color:var(--mute);font-size:13px">${W(['Кой', 'Кто', 'Who'])}</span>
      <select data-oga-who style="width:auto;display:inline-block">${opts.map(([k, l]) => `<option value="${esc(k)}" ${AS.who === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div><div id="oga-list"><div style="color:var(--mute)">${T('Зареждане…')}</div></div></div>`;
  }
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-oga-who]'); if (!s) return; AS.who = s.value; AS.rows = null; aDraw(); aLoad(); });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-oga-more]')) aLoad(true); });
  // ---- Меню на профила: карточка „кой съм“ + списък с раздели (като настройките на телефона).
  // На телефона: списък → раздел на отделен екран с „‹ Профил“. На компютър (≥900px): списъкът вляво, разделът вдясно.
  // „Широко“ = мястото за съдържание е поне 860px (Pro на компютър е тесен като телефон, Build/Owner — широки).
  const wide = () => { const m = document.getElementById('main'); const w = m && m.clientWidth ? m.clientWidth : innerWidth; return w >= 860 && innerWidth >= 900; };
  const ico = n => (window.OGI ? OGI.svg(n) : '');
  function menu(o) {
    addCss();
    const m = o.me || {}, at = o.attr || 'data-mt';
    const card = `<div class="ogm-me">${m.photo ? `<span class="ogm-av" style="background-image:url('${esc(m.photo)}')"></span>` : `<span class="ogm-av">${esc(m.ini || '')}</span>`}
      <div class="ogm-mt"><b data-noi18n>${esc(m.name || '')}</b><span class="ogm-ms" data-noi18n>${esc(m.sub || '')}</span>${m.chip ? `<span class="ogm-chip">${esc(T(m.chip))}</span>` : ''}</div></div>`;
    const rows = (o.groups || []).map(([h, xs]) => `${h ? `<div class="ogm-gh">${T(h)}</div>` : ''}<div class="ogm-list">${xs.map(([k, ic, t, s, v, vc]) =>
      `<button type="button" class="ogm-it ${o.cur === k ? 'on' : ''}" ${at}="${esc(k)}"><span class="ogm-ic ${ic[1] || ''}">${ico(ic[0])}</span><span class="ogm-tx"><b>${T(t)}</b>${s ? `<small>${T(s)}</small>` : ''}</span>${v ? `<span class="ogm-v ${vc || ''}">${esc(T(String(v)))}</span>` : ''}<span class="ogm-ch">${ico('next')}</span></button>`).join('')}</div>`).join('');
    return `<div class="ogm">${card}${o.top || ''}${rows}${o.bottom || ''}</div>`;
  }
  // Super admin (profiles.is_admin): a red row at the top of the profile menu → /adm/ (057_superadmin.sql).
  const adminRow = () => `<a class="ogm-adm" href="/adm/"><span class="ogm-ic">${ico('lock')}</span><span class="ogm-tx"><b>${T('Админ панел')}</b><small>${T('Всички услуги: брокери, собственици, строители')}</small></span><span class="ogm-ch">${ico('next')}</span></a>`;
  // o: {menu, cur, title, content, back:'Профил', backAttr}
  function shell(o) {
    addCss();
    const back = `<button type="button" class="ogm-bk" ${o.backAttr || 'data-ogm-back'}>${ico('back')}${T(o.back || 'Профил')}</button>`;
    if (wide()) return `<div class="ogm-split"><aside class="ogm-side">${o.menu}</aside><section class="ogm-main">${o.title ? `<h1 class="ogm-h">${T(o.title)}</h1>` : ''}${o.content || ''}</section></div>`;
    if (!o.cur) return `${o.head || ''}${o.menu}`;
    return `<div class="ogm-page">${back}${o.title ? `<h1 class="ogm-h">${T(o.title)}</h1>` : ''}${o.content || ''}</div>`;
  }
  window.OGSET = { notify, security, data, pending, fontSize, activity, menu, shell, wide, adminRow, KINDS, reset: () => { st.set = undefined; } };
})();
