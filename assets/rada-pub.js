// Рада on the Pro and Owner landings: friendly greeting and «Рада пишет первой» (helper.js pubNudge). Texts by OG_LANG.
// Use after window.OGAPP is defined: OG_RADA_PUB('pro') or OG_RADA_PUB('owner').
(function () {
  const L = () => (window.OG_LANG || 'bg'), P = o => o[L()] || o.bg;
  const C = {
    pro: {
      greet: k => P({ bg: (k === 'f' ? 'Здравейте! Аз съм Рада' : 'Здравейте! Аз съм Радо') + ' от Огледко Pro. Как сте днес? С удоволствие ще ви помогна да разберете програмата: секретар за клиентите, CRM, огледи, портал. Питайте каквото искате.',
        ru: (k === 'f' ? 'Здравствуйте! Я Рада' : 'Здравствуйте! Я Радо') + ' из Огледко Pro. Как ваши дела? С радостью помогу разобраться в программе: секретарь для клиентов, CRM, показы, портал. Спрашивайте что угодно.',
        en: (k === 'f' ? 'Hi! I am Rada' : 'Hi! I am Rado') + ' from Ogledko Pro. How are you today? I am happy to walk you through the program: a secretary for your clients, CRM, viewings, the portal. Ask me anything.' }),
      first: { t: { bg: 'Здравейте! Как сте? Ще ви покажа как Огледко отговаря на клиентите вместо вас.', ru: 'Здравствуйте! Как ваши дела? Покажу, как Огледко отвечает клиентам вместо вас.', en: 'Hi! How are you? Let me show you how Ogledko answers your clients for you.' },
        c: { bg: ['Какво прави Огледко?', 'Колко струва?', 'Покажи демото'], ru: ['Что умеет Огледко?', 'Сколько стоит?', 'Покажи демо'], en: ['What does Ogledko do?', 'How much is it?', 'Show me the demo'] } },
      sections: [
        { sel: '#vazmozhnosti', t: { bg: 'Коя функция ви интересува най-много? Ще ви покажа как работи.', ru: 'Какая функция интересует больше всего? Покажу, как работает.', en: 'Which feature interests you most? I will show you how it works.' },
          c: { bg: ['ИИ секретар', 'Клиенти и огледи', 'Портал за купувачи'], ru: ['ИИ-секретарь', 'Клиенты и показы', 'Портал для покупателей'], en: ['AI secretary', 'Clients and viewings', 'Buyer portal'] } },
        { sel: '#ranen', t: { bg: 'Ранният достъп е безплатен. Да ви разкажа какво включва?', ru: 'Ранний доступ бесплатный. Рассказать, что в него входит?', en: 'Early access is free. Shall I tell you what it includes?' },
          c: { bg: ['Какво включва?', 'Има ли договор?'], ru: ['Что входит?', 'Нужен ли договор?'], en: ['What is included?', 'Is there a contract?'] } }],
      exit: { t: { bg: 'Вече тръгвате? Регистрацията е за минута, без карта.', ru: 'Уже уходите? Регистрация за минуту, без карты.', en: 'Leaving already? Signing up takes a minute, no card.' },
        c: { bg: ['Как да започна?'], ru: ['Как начать?'], en: ['How do I start?'] } }
    },
    owner: {
      greet: k => P({ bg: (k === 'f' ? 'Здравейте! Аз съм Рада' : 'Здравейте! Аз съм Радо') + ' от Огледко Owner. Как сте днес? Ще ви помогна да продадете или отдадете имота си без комисиона. Питайте каквото искате.',
        ru: (k === 'f' ? 'Здравствуйте! Я Рада' : 'Здравствуйте! Я Радо') + ' из Огледко Owner. Как ваши дела? Помогу продать или сдать ваше жильё без комиссии. Спрашивайте что угодно.',
        en: (k === 'f' ? 'Hi! I am Rada' : 'Hi! I am Rado') + ' from Ogledko Owner. How are you today? I will help you sell or rent out your home without a commission. Ask me anything.' }),
      first: { t: { bg: 'Здравейте! Как сте? Продавате или отдавате имот?', ru: 'Здравствуйте! Как ваши дела? Продаёте или сдаёте жильё?', en: 'Hi! How are you? Selling or renting out a home?' },
        c: { bg: ['Искам да продам', 'Искам да отдам', 'Колко струва?'], ru: ['Хочу продать', 'Хочу сдать', 'Сколько стоит?'], en: ['I want to sell', 'I want to rent out', 'How much is it?'] } },
      sections: [
        { sel: '#problemi', t: { bg: 'Познато ли ви е? Кажете какво ви притеснява, ще ви подскажа.', ru: 'Знакомо? Скажите, что беспокоит, подскажу.', en: 'Sound familiar? Tell me what worries you and I will help.' },
          c: { bg: ['Звънят агенции', 'Каква цена да поискам?', 'Документи'], ru: ['Звонят агентства', 'Какую цену ставить?', 'Документы'], en: ['Agencies keep calling', 'What price to ask?', 'Documents'] } },
        { sel: '#ceni', t: { bg: 'Да ви покажа колко ще спестите без комисиона?', ru: 'Показать, сколько сэкономите без комиссии?', en: 'Want to see how much you save without a commission?' },
          c: { bg: ['Колко ще спестя?', 'Какво е Owner Plus?'], ru: ['Сколько сэкономлю?', 'Что такое Owner Plus?'], en: ['How much will I save?', 'What is Owner Plus?'] } }],
      exit: { t: { bg: 'Вече тръгвате? Обявата се публикува безплатно за 15 минути.', ru: 'Уже уходите? Объявление публикуется бесплатно за 15 минут.', en: 'Leaving already? Your listing goes live for free in 15 minutes.' },
        c: { bg: ['Как да започна?'], ru: ['Как начать?'], en: ['How do I start?'] } }
    }
  };
  const N = n => ({ text: () => P(n.t), chips: P(n.c) });
  window.OG_RADA_PUB = key => {
    const c = C[key], A = window.OGAPP; if (!c || !A) return;
    A.pubGreet = c.greet;
    A.pubNudge = { max: 3, first: Object.assign({ delay: 7000 }, N(c.first)), sections: c.sections.map(s => Object.assign({ sel: s.sel }, N(s))), exit: N(c.exit) };
  };
})();
