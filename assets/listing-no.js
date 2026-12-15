// Огледко: номер на обява VAR-10457 (2026-12-15, 060_listing_no.sql).
// Цифрите са един общ пореден номер за цялата система (Pro, Owner): никога не се повтарят и сами намират обявата.
// Буквите са кодът на града (3 латински букви). Ако градът се смени, сменят се само буквите; старият код също се намира.
// Същият списък е в базата (таблица city_codes) и копие на parse() е във функцията telegram.
(function (root) {
  // BG име → код. RU/EN имената от owner-cities.js също водят към същия код (в базата са отделни ключове).
  const CODES = {
    'Варна': 'VAR', 'Аксаково': 'AKS', 'Белослав': 'BEL', 'Бяла': 'BYA', 'Ветрино': 'VET', 'Вълчи дол': 'VDL', 'Девня': 'DEV',
    'Долни чифлик': 'DCH', 'Дългопол': 'DLG', 'Провадия': 'PRV', 'Суворово': 'SUV', 'Игнатиево': 'IGN', 'Златни пясъци': 'ZPY',
    'Св. Константин и Елена': 'SKE', 'Камчия': 'KAM', 'Шкорпиловци': 'SHK', 'Старо Оряхово': 'SOR',
    'Балчик': 'BAL', 'Албена': 'ALB', 'Кранево': 'KRV', 'Каварна': 'KAV', 'Шабла': 'SHB',
    'Бургас': 'BUR', 'Айтос': 'AYT', 'Камено': 'KMN', 'Карнобат': 'KRN', 'Малко Търново': 'MTR', 'Несебър': 'NES', 'Поморие': 'POM',
    'Приморско': 'PRM', 'Руен': 'RUE', 'Созопол': 'SOZ', 'Средец': 'SRD', 'Сунгурларе': 'SNG', 'Царево': 'TSA', 'Ахелой': 'AHL',
    'Ахтопол': 'AHT', 'Българово': 'BLG', 'Китен': 'KIT', 'Лозенец': 'LOZ', 'Обзор': 'OBZ', 'Равда': 'RAV', 'Свети Влас': 'SVL',
    'Слънчев бряг': 'SBR', 'Черноморец': 'CHM', 'Каблешково': 'KBL', 'Елените': 'ELN', 'Синеморец': 'SNM',
    'София': 'SOF', 'Пловдив': 'PLD', 'Русе': 'RSE', 'Стара Загора': 'SZG', 'Плевен': 'PLV', 'Велико Търново': 'VTR', 'Шумен': 'SHU',
    'Добрич': 'DOB', 'Сливен': 'SLN', 'Ямбол': 'YAM', 'Хасково': 'HAS', 'Благоевград': 'BLA', 'Пазарджик': 'PAZ', 'Габрово': 'GAB',
    'Банско': 'BAN', 'Боровец': 'BOR', 'Пампорово': 'PAM', 'Сандански': 'SAN', 'Велинград': 'VEL', 'Кюстендил': 'KUS', 'Перник': 'PER',
    'Враца': 'VRA', 'Монтана': 'MON', 'Видин': 'VID', 'Ловеч': 'LOV', 'Търговище': 'TRG', 'Разград': 'RAZ', 'Силистра': 'SIL',
    'Кърджали': 'KRD', 'Смолян': 'SML'
  };
  const MIN = 10001;
  // «VAR-10457», «var 10457», «вар-10457», «OG-10457», «№10457», «10457» → 10457 (или null).
  function parse(q) {
    const s = String(q == null ? '' : q).trim().replace(/[–—]/g, '-');
    const m = s.match(/^(?:обява|обявата|объявление|listing|ad|номер|код|code)?\s*(?:№|#|no\.?|n\.?)?\s*(?:[a-zа-яё]{2,4}\s*-?\s*)?(\d{5,7})$/i);
    if (!m) return null;
    const n = +m[1];
    return n >= MIN ? n : null;
  }
  // В свободен текст (чат с Рада, секретар): само с букви на града или с дума «обява/объявление/№»,
  // за да не вземем цена «85000» или телефон за номер.
  function find(text) {
    const s = String(text == null ? '' : text).replace(/[–—]/g, '-');
    let m = s.match(/(?:^|[^a-zа-яё0-9])(?:og-)?[a-zа-яё]{3}\s?-\s?(\d{5,7})(?!\d)/i);
    if (!m) m = s.match(/(?:обяв\S*|объявлени\S*|listing|ad|номер\S*|код\S*|code|№|#)\s*(?:№|#|no\.?)?\s*(?:[a-zа-яё]{3}\s?-?\s?)?(\d{5,7})(?!\d)/i);
    const n = m ? +m[1] : null;
    return n && n >= MIN ? n : null;
  }
  const norm = c => String(c || '').toLowerCase().replace(/ё/g, 'е').replace(/^(гр\.|град|с\.|село|к\.к\.|кк)\s*/, '').replace(/[-\s]+/g, ' ').trim();
  const KEYS = {}; for (const k in CODES) KEYS[norm(k)] = CODES[k];
  function cityCode(city) {
    if (root.OWN_CITY_TR) for (const k in root.OWN_CITY_TR) if (CODES[k] && !KEYS[norm(root.OWN_CITY_TR[k][0])]) { KEYS[norm(root.OWN_CITY_TR[k][0])] = CODES[k]; KEYS[norm(root.OWN_CITY_TR[k][1])] = CODES[k]; }
    return KEYS[norm(city)] || null;
  }
  // Номерът за показване: от базата (p.code), иначе от listing_no.
  const label = p => p ? (p.code && /^[A-Z]{2,3}-\d{5,}$/.test(p.code) ? p.code : p.listing_no ? (cityCode(p.city) || 'BG') + '-' + p.listing_no : '') : '';
  const api = { CODES, MIN, parse, find, cityCode, label, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OGNO = api;
})(typeof window !== 'undefined' ? window : globalThis);
