// Country passports: everything in the agent's cabinet, the PDF and the live link that depends on the country.
// To add a country: fill one entry below, add it to COUNTRY in supabase/functions/telegram/index.ts and to the check in supabase/119_country.sql.
// Cyprus sources (checked 2026-12-24): transfer fees — Department of Lands and Surveys, portal.dls.moi.gov.cy (Rights-and-Fees_EN.pdf);
// stamp duty abolished from 1 Jan 2026 — kpmg.com (tnf-cyprus-repeal-of-stamp-duty-laws); permit for non-EU buyers — gov.cy/moi/en/purchasing-property;
// licence numbers in every advertisement — businessincyprus.gov.cy/business-sectors/real-estate-agent.
(() => {
  const L3 = (bg, ru, en) => ({ bg, ru, en });
  const C = {
    BG: {
      flag: '🇧🇬', name: L3('България', 'Болгария', 'Bulgaria'), own: 'България', dial: '+359', phone: '+359 88 123 4567', region: 'bg',
      center: [43.2141, 27.9147], city: L3('Варна', 'Варна', 'Варна'),
    },
    CY: {
      flag: '🇨🇾', name: L3('Кипър', 'Кипр', 'Cyprus'), own: 'Кипър', dial: '+357', phone: '+357 99 123456', region: 'cy',
      center: [34.7071, 33.0226], city: L3('Лимасол', 'Лимассол', 'Limassol'),
      cities: { bg: ['Лимасол', 'Пафос', 'Ларнака', 'Никозия', 'Айя Напа', 'Протарас'], ru: ['Лимассол', 'Пафос', 'Ларнака', 'Никосия', 'Айя-Напа', 'Протарас'], en: ['Limassol', 'Paphos', 'Larnaca', 'Nicosia', 'Ayia Napa', 'Protaras'] },
      license: true,
      steps: L3(
        ['Оглед и резервация', 'Адвокат проверява титула и тежестите', 'Договор за покупка', 'Договорът се вписва в Департамента по земите', 'Прехвърляне на титула и ключове'],
        ['Показ и бронь', 'Юрист проверяет титул и обременения', 'Договор купли-продажи', 'Договор регистрируют в Земельном департаменте', 'Переоформление титула и ключи'],
        ['Viewing and reservation', 'Your lawyer checks the title and encumbrances', 'Contract of sale', 'Contract deposited at the Land Registry', 'Title transfer and keys']),
      faq: {
        bg: [
          { k: 'lnch', q: 'Мога ли да купя като чужденец?', a: 'Да. Гражданите на ЕС купуват без разрешение. Ако сте извън ЕС, нужно е разрешение от Областната администрация; адвокатът подава документите. Разрешението е за ограничен брой имоти.' },
          { k: 'mortgage', q: 'Може ли ипотека за чужденци?', a: 'Зависи от банката, дохода и гражданството. Мога да ви свържа с кредитен консултант.' },
          { k: 'costs', q: 'Какви са разходите при покупка?', a: 'При препродажба таксата за прехвърляне е 3% до €85 000, 5% от €85 000 до €170 000 и 8% над това, с 50% намаление. При ново жилище с ДДС тази такса не се плаща, но има ДДС. Отделно е адвокатът.' },
          { k: 'remote', q: 'Може ли да купя дистанционно?', a: 'Да, с пълномощно на вашия адвокат. Ще ви обясним стъпките.' }],
        ru: [
          { k: 'lnch', q: 'Может ли иностранец купить жильё?', a: 'Да. Граждане ЕС покупают без разрешения. Если вы не из ЕС, нужно разрешение Районной администрации, документы подаёт юрист. Разрешение даётся на ограниченное число объектов.' },
          { k: 'mortgage', q: 'Дают ли ипотеку иностранцам?', a: 'Зависит от банка, дохода и гражданства. Могу связать с кредитным консультантом.' },
          { k: 'costs', q: 'Какие расходы при покупке?', a: 'На вторичном рынке сбор за переоформление: 3% до €85 000, 5% от €85 000 до €170 000 и 8% выше, со скидкой 50%. За новое жильё с НДС этот сбор не платят, но есть НДС. Отдельно оплачивается юрист.' },
          { k: 'remote', q: 'Можно ли купить удалённо?', a: 'Да, по доверенности на вашего юриста. Расскажем все шаги.' }],
        en: [
          { k: 'lnch', q: 'Can a foreigner buy property?', a: 'Yes. EU citizens buy without a permit. Non-EU buyers need permission from the District Administration; your lawyer files the application. The permission covers a limited number of properties.' },
          { k: 'mortgage', q: 'Can foreigners get a mortgage?', a: 'It depends on the bank, your income and citizenship. I can put you in touch with a mortgage adviser.' },
          { k: 'costs', q: 'What are the buying costs?', a: 'On a resale the transfer fee is 3% up to €85,000, 5% from €85,000 to €170,000 and 8% above that, with a 50% reduction. A new home sold with VAT has no transfer fee, but VAT applies. The lawyer is paid separately.' },
          { k: 'remote', q: 'Can I buy remotely?', a: 'Yes, with a power of attorney for your lawyer. We will explain the steps.' }],
      },
    },
  };
  const get = cc => C[cc] || C.BG;
  const lang = () => ({ ru: 'ru', en: 'en' })[window.OG_LANG] || 'bg';
  const pick = (o, l) => o[l] || o.en || o.bg;
  // Cyprus transfer fee for one buyer, resale without VAT: 3/5/8% bands, half price by law.
  const cyFee = p => (Math.min(p, 85000) * .03 + Math.max(0, Math.min(p, 170000) - 85000) * .05 + Math.max(0, p - 170000) * .08) / 2;
  // Buying costs other than Bulgaria's (Bulgaria keeps its own table in the pages). null = use the page's table.
  function costs(cc, price, isNew, l) {
    if (cc !== 'CY') return null;
    const t = (bg, ru, en) => pick(L3(bg, ru, en), l), fee = isNew ? 0 : Math.round(cyFee(+price));
    const rows = isNew
      ? [[t('Такса за прехвърляне', 'Сбор за переоформление', 'Transfer fee'), t('не се плаща при ДДС', 'не платится при НДС', 'none when VAT applies')]]
      : [[t('Такса за прехвърляне (с 50% намаление)', 'Сбор за переоформление (со скидкой 50%)', 'Transfer fee (after the 50% reduction)'), fee]];
    rows.push([t('Гербов налог', 'Гербовый сбор', 'Stamp duty'), t('отменен от 2026 г.', 'отменён с 2026 г.', 'abolished from 2026')]);
    rows.push([t('Адвокат', 'Юрист', 'Lawyer'), t('по договаряне', 'по договорённости', 'by agreement')]);
    return { rows, extra: fee, note: isNew
      ? t('Попитайте дали цената е с ДДС. Точните суми потвърждава адвокатът.', 'Уточните, входит ли НДС в цену. Точные суммы подтвердит юрист.', 'Ask whether the price includes VAT. Your lawyer confirms the exact amounts.')
      : t('Ориентировъчно, за един купувач и продажба без ДДС. Точните суми потвърждава адвокатът.', 'Ориентировочно, для одного покупателя и продажи без НДС. Точные суммы подтвердит юрист.', 'Estimate for one buyer and a sale without VAT. Your lawyer confirms the exact amounts.') };
  }
  // Hints on a foreign client's card. eu: true | false | null
  function hints(cc, { eu, remote, translator }, l) {
    if (cc !== 'CY') return null;
    const t = (bg, ru, en) => pick(L3(bg, ru, en), l), o = [];
    if (eu === false) o.push([1, t('Извън ЕС: нужно е разрешение от Областната администрация (формуляр COMM 145). Без него титулът не се прехвърля.', 'Не из ЕС: нужно разрешение Районной администрации (форма COMM 145). Без него титул не переоформят.', 'Non-EU: permission from the District Administration is required (form COMM 145). Without it the title is not transferred.')],
      [0, t('Разрешението е за парцел до 4 000 м² за собствено жилище или до два имота.', 'Разрешение даётся на участок до 4 000 м² для своего дома или не более чем на два объекта.', 'The permission covers a plot of up to 4,000 m² for an own home, or up to two units.')]);
    else if (eu) o.push([0, t('Гражданин на ЕС: купува без разрешение и без ограничение на броя.', 'Гражданин ЕС: покупает без разрешения и без ограничения по числу объектов.', 'EU citizen: buys without a permit and with no limit on the number of properties.')]);
    o.push([0, t('Документи за произхода на парите: банката и адвокатът ще ги поискат.', 'Документы о происхождении денег: их запросят банк и юрист.', 'Proof of the source of funds: the bank and the lawyer will ask for it.')]);
    if (remote) o.push([0, t('Пълномощно за адвоката, заверено и с апостил.', 'Доверенность на юриста, заверенная и с апостилем.', 'A power of attorney for the lawyer, certified and with an apostille.')]);
    if (translator) o.push([0, t('Нужен е преводач при подписването.', 'Нужен переводчик на подписании.', 'An interpreter is needed at signing.')]);
    return o;
  }
  // Document checklist of a sale. Keys stay stable: files are stored under them.
  function docs(cc, { eu, foreign, remote, isNew }, l) {
    if (cc !== 'CY') return null;
    const t = (bg, ru, en) => pick(L3(bg, ru, en), l);
    const prop = [['title', t('Титул (Title Deed)', 'Титул (Title Deed)', 'Title deed')], ['search', t('Справка за тежести от Департамента по земите', 'Справка об обременениях из Земельного департамента', 'Land Registry search certificate')]];
    if (isNew) prop.push(['permit', t('Разрешение за строеж', 'Разрешение на строительство', 'Building permit')], ['vat', t('Документи за ДДС', 'Документы по НДС', 'VAT documents')]);
    const buyer = [['id', t('Паспорт / лична карта', 'Паспорт или ID-карта', 'Passport or ID card')], ['funds', t('Произход на парите', 'Происхождение денег', 'Source of funds')]];
    if (foreign && eu === false) buyer.push(['comm145', t('Разрешение за покупка (COMM 145)', 'Разрешение на покупку (COMM 145)', 'Acquisition permit (COMM 145)')]);
    if (remote) buyer.push(['poa', t('Пълномощно (апостил)', 'Доверенность (апостиль)', 'Power of attorney (apostille)')]);
    const deal = [['res', t('Договор за резервация', 'Договор бронирования', 'Reservation agreement')], ['pc', t('Договор за покупка', 'Договор купли-продажи', 'Contract of sale')], ['dep', t('Вписване на договора', 'Регистрация договора', 'Contract deposited at the Land Registry')], ['tr', t('Прехвърляне на титула', 'Переоформление титула', 'Title transfer')]];
    return [[t('Имот', 'Объект', 'Property'), prop], [t('Купувач', 'Покупатель', 'Buyer'), buyer], [t('Сделка', 'Сделка', 'Deal'), deal]];
  }
  window.OGC = { list: C, get, lang, pick, costs, hints, docs, cyFee, codes: Object.keys(C) };
})();
