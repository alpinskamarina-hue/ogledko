// Вкладка «Портал» в кабинете Pro (/app/#portal) и Owner (вкладка «Портал»): мои объекты на портале ogledko.app.
// Статус каждого объекта (показывается / не готов и чего не хватает / дубль под чужой карточкой / снят админом),
// место среди похожих (та же сортировка «Подходящие», что на портале: assets/og-portal-rank.js),
// открытия с портала, вопросы, избранное, записи (RPC portal_mine, 088_portal_mine.sql) и вход в портал в режиме брокера.
// OGPT.render(el, {sb, props, kind:'pro'|'owner', purl, reqs, edit(id), fresh(id), reqTab()}). Тексты на BG, перевод через OG_ADD.
(function () {
  const W = {
    'Портал Огледко': ['Портал Огледко', 'Ogledko portal'], 'отваря се': ['открывается', 'opening'],
    'Отвори портала': ['Открыть портал', 'Open the portal'], 'Моите имоти през очите на купувача': ['Мои объекты глазами покупателя', 'My listings as buyers see them'],
    'Купувачите търсят на ogledko.app на български, руски и английски. Активните ви имоти със снимки и цена влизат там сами. Запитванията и огледите идват при вас.':
      ['Покупатели ищут на ogledko.app на болгарском, русском и английском. Ваши активные объекты с фото и ценой попадают туда сами. Заявки и записи на показ приходят вам.',
       'Buyers search on ogledko.app in Bulgarian, Russian and English. Your active listings with photos and a price go there automatically. Enquiries and viewings come to you.'],
    'Купувачите търсят на ogledko.app на своя език. Обявата ви влиза там сама, щом има снимки и цена. Адресът и телефонът ви не се показват.':
      ['Покупатели ищут на ogledko.app на своём языке. Ваше объявление попадает туда само, когда есть фото и цена. Адрес и телефон не показываются.',
       'Buyers search on ogledko.app in their language. Your listing goes there on its own once it has photos and a price. Your address and phone are not shown.'],
    'имота на портала': ['объектов на портале', 'listings on the portal'], 'Когато стигнем 300, пускаме реклама в чужбина.': ['Когда наберём 300, запустим рекламу за рубежом.', 'At 300 we start advertising abroad.'],
    'ваши се показват': ['ваших показываются', 'of yours are shown'],
    'Отворени от портала': ['Открыли с портала', 'Opened from the portal'], '30 дни': ['30 дней', '30 days'],
    'Записвания и контакти': ['Записи и контакты', 'Viewings and contacts'], 'Въпроси в чата': ['Вопросы в чате', 'Chat questions'],
    'Заявки от портала': ['Заявки с портала', 'Portal requests'], 'чакат': ['ждут', 'waiting'], 'за седмицата': ['за неделю', 'this week'],
    'Всички': ['Все', 'All'], 'Показват се': ['Показываются', 'Shown'], 'Не са готови': ['Не готовы', 'Not ready'], 'Дубли': ['Дубли', 'Duplicates'], 'Изключени': ['Выключены', 'Off'],
    'Показва се на портала': ['Показывается на портале', 'Shown on the portal'], 'Не е готов: не се показва': ['Не готов: не показывается', 'Not ready: not shown'],
    'Дубъл: вие сте под чужда обява': ['Дубль: вы указаны под чужой карточкой', 'Duplicate: you are listed under another card'],
    'Свален от администратора': ['Снят администратором', 'Removed by the administrator'], 'Изключен от портала': ['Выключен с портала', 'Turned off for the portal'],
    'Черновата още не е публикувана': ['Черновик ещё не опубликован', 'The draft is not published yet'],
    'от {of} подобни в {city}': ['из {of} похожих в {city}', 'of {of} similar in {city}'], 'при подредба „Подходящи“': ['при сортировке «Подходящие»', 'in the “Best match” order'],
    'Ако попълните всичко': ['Если заполнить всё', 'With everything filled in'], 'по-високо в търсенето': ['выше в поиске', 'higher in search'],
    'задължително': ['обязательно', 'required'], 'Няма снимки': ['Нет фото', 'No photos'], 'Няма цена': ['Нет цены', 'No price'],
    'Статусът не е „Активен“': ['Статус не «Активен»', 'Status is not “Active”'], 'Не е потвърден като актуален повече от 30 дни': ['Не подтверждён как актуальный больше 30 дней', 'Not confirmed as current for over 30 days'],
    'Няма връзка за клиенти': ['Нет ссылки для клиентов', 'No client link yet'],
    'Отвори като купувач': ['Открыть как покупатель', 'Open as a buyer'], 'Намери на портала': ['Найти на портале', 'Find on the portal'], 'Редактирай': ['Редактировать', 'Edit'],
    'Актуален е': ['Актуален', 'Still available'], 'Добави снимки': ['Добавить фото', 'Add photos'], 'Покажи на портала': ['Показать на портале', 'Show on the portal'],
    'Отворили': ['Открыли', 'Opened'], 'Гледали над минута': ['Смотрели дольше минуты', 'Viewed over a minute'], 'В любими': ['В избранном', 'Saved'], 'В сравнение': ['В сравнении', 'Compared'],
    'Записали се / контакт': ['Записались / контакт', 'Booked / contact'], 'Въпроси': ['Вопросы', 'Questions'], 'Най-често на': ['Чаще всего на', 'Mostly in'],
    'Още никой не го е отварял от портала.': ['С портала его ещё никто не открывал.', 'Nobody has opened it from the portal yet.'],
    'Щом го оправите, имотът сам влиза на портала.': ['Как только исправите, объект сам встанет на портал.', 'Once fixed, the listing goes on the portal by itself.'],
    'Същият имот е и при друг брокер. Портала показва една обява: с ексклузивен договор, на собственика или по-пълната. Купувачът вижда ред „Предлагат и …“ с връзка към вас.':
      ['Тот же объект есть у другого брокера. Портал показывает одну карточку: с эксклюзивным договором, собственника или более полную. Покупатель видит строку «Предлагают и …» со ссылкой на вас.',
       'Another broker has the same property. The portal shows one card: the exclusive one, the owner’s, or the more complete one. Buyers see “Also offered by …” with a link to you.'],
    'Главна обява': ['Главная карточка', 'Main card'], 'от собственика': ['от собственника', 'direct from owner'], 'друг брокер': ['другой брокер', 'another broker'],
    'Как купувачът вижда картата': ['Так карточку видит покупатель', 'How buyers see the card'], 'Купувачите още не я виждат': ['Покупатели пока не видят', 'Buyers cannot see it yet'],
    'Още нямате имоти.': ['Объектов пока нет.', 'No listings yet.'], 'Зареждане…': ['Загрузка…', 'Loading…'], 'Ваш': ['Ваш', 'Yours'],
    'Няма имоти в този филтър.': ['Нет объектов в этом фильтре.', 'Nothing in this filter.'], 'Обнови': ['Обновить', 'Refresh'],
    'Порталът не отговори. Опитайте пак след малко.': ['Портал не ответил. Попробуйте чуть позже.', 'The portal did not answer. Try again shortly.'],
    'Вашите собствени отваряния не се броят.': ['Ваши собственные открытия не считаются.', 'Your own visits are not counted.'],
    'Брокерите в града виждат тези заявки на „Днес“.': ['Брокеры города видят эти заявки на «Сегодня».', 'Brokers in the city see these on “Today”.'],
    'Портал': ['Портал', 'Portal'],
    'Как купувачите виждат имотите ви, мястото им в търсенето, отваряния и заявки. Активните имоти със снимки и цена влизат там сами.':
      ['Как покупатели видят ваши объекты, их место в поиске, открытия и заявки. Активные объекты с фото и ценой попадают туда сами.',
       'How buyers see your listings, their place in search, views and requests. Active listings with photos and a price go there by themselves.'],
    'Порталът още не го показва. Промените се виждат до няколко минути.': ['Портал его пока не показывает. Изменения видны в течение нескольких минут.', 'The portal is not showing it yet. Changes appear within a few minutes.'],
    'Виж': ['Смотреть', 'View'], 'снимки': ['фото', 'photos'], 'с разходите': ['с расходами', 'with costs'],
  };
  if (window.OG_ADD) OG_ADD(W);
  const L = s => (window.OG_T ? OG_T(s) : s);
  const lang = () => ((window.OG_LOC || 'bg-BG').slice(0, 2));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = n => '€' + Math.round(+n || 0).toLocaleString('bg-BG').replace(/\u00a0|,/g, ' ');
  const FRESH = 30;
  const S = { items: null, at: 0, err: false, stats: null, f: 'all', busy: false };
  const portalUrl = q => ({ bg: '/', ru: '/ru/', en: '/en/' }[lang()] || '/') + (q ? '?' + q : '');
  const fresh = p => Math.max(Date.parse(p.checked_at || 0) || 0, Date.parse(p.updated_at || 0) || 0, Date.parse(p.portal_at || 0) || 0) >= Date.now() - FRESH * 864e5;
  const ttl = p => {
    const lg = lang();
    if (window.OGT && OGT.title) { try { return OGT.title(p, lg); } catch (_) {} }
    const r = +p.rooms, apt = p.type === 'Апартамент' && r;
    if (lg === 'ru') return apt ? ['', 'Однокомнатная', 'Двухкомнатная', 'Трёхкомнатная', 'Четырёхкомнатная'][r] || r + '-комн.' : L(p.type || '');
    if (lg === 'en') return apt ? r + '-room flat' : L(p.type || '');
    return apt ? r + '-стаен' : p.type || '';
  };

  let LP = null; // one request at a time: renders that come while it runs wait for the same answer
  function load(o, force) {
    if (LP) return LP;
    if (!force && S.items && Date.now() - S.at < 60e3) return Promise.resolve();
    return LP = load1(o).finally(() => { LP = null; });
  }
  async function load1(o) {
    S.busy = true;
    const SB = window.SB_URL || '';
    const [a, b] = await Promise.all([
      fetch(SB + '/functions/v1/telegram?portal=1').then(r => r.json()).catch(() => null),
      o.sb.rpc('portal_mine', { days: 30 }).then(r => r, () => ({ error: 1 })),
    ]);
    S.busy = false; S.at = Date.now();
    S.err = !a || !Array.isArray(a.items);
    S.items = S.err ? (S.items || []) : a.items; if (!S.err) S.n = +a.n || a.items.length;
    S.stats = {}; for (const x of (b && !b.error && b.data) || []) S.stats[x.property_id] = x;
  }

  // what happened to one of my listings on the portal
  function state(p) {
    const items = S.items || [], t = p.share_token;
    if (p.mod_hidden_at) return { k: 'adm' };
    const main = t && items.find(i => i.t === t);
    if (main) {
      const pl = window.OGPK ? OGPK.place(items, main) : null;
      const best = window.OGPK ? OGPK.place(items, main, 10) : null;
      return { k: 'on', it: main, pl, best };
    }
    const tw = t && items.find(i => (i.also || []).some(a => a.t === t));
    if (tw) return { k: 'twin', it: tw, mine: tw.also.find(a => a.t === t) };
    if (!p.on_portal) return { k: 'off' };
    const miss = [];
    if (p.by_owner && !p.published_at) miss.push(['Черновата още не е публикувана', 1]);
    if (!(p.photos || []).length) miss.push(['Няма снимки', 1, 'photos']);
    if (!(+p.price)) miss.push(['Няма цена', 1]);
    if (p.status !== 'Активен') miss.push(['Статусът не е „Активен“', 1]);
    else if (!fresh(p)) miss.push(['Не е потвърден като актуален повече от 30 дни', 1, 'fresh']);
    if (!t) miss.push(['Няма връзка за клиенти', 1]);
    return { k: 'nr', miss };
  }

  // tips that raise the card: missing listing-strength items (assets/og-quality.js)
  function tips(p) {
    if (!window.OGQ) return [];
    try { return OGQ.score(p, { photos: (p.photos || []).length, eqGo: 1 }).items.filter(x => x.got < 1).sort((a, b) => b.w * (1 - b.got) - a.w * (1 - a.got)).slice(0, 2); }
    catch (_) { return []; }
  }

  const CHIP = { on: ['ok', 'Показва се на портала'], nr: ['w', 'Не е готов: не се показва'], twin: ['n', 'Дубъл: вие сте под чужда обява'], adm: ['r', 'Свален от администратора'], off: ['n', 'Изключен от портала'] };
  function card(p, it, st, o) {
    const ph = it && it.photo ? it.photo : (p.photos || [])[0] ? o.purl((p.photos[0].path || p.photos[0])) : '';
    const n = it ? it.nph : (p.photos || []).length, price = it ? it.price : p.price;
    const b = it && it.b ? it.b : {};
    const who = st.k === 'twin' ? (b.owner ? L('от собственика') : [b.name, b.agency].filter(Boolean).join(' · ') || L('друг брокер')) : (b.owner ? b.name + ' · ' + L('от собственика') : [b.name, b.agency].filter(Boolean).join(' · '));
    return `<div class="ogpt-pc${st.k === 'on' ? ' mine' : ''}${st.k === 'nr' || st.k === 'off' || st.k === 'adm' ? ' dim' : ''}">
     <div class="im" style="${ph ? `background-image:url('${esc(ph)}')` : ''}"></div>${n ? `<span class="tg">${n} ${esc(L('снимки'))}${p.code ? ' · ' + esc(p.code) : ''}</span>` : ''}${st.k !== 'twin' ? `<span class="yo">${esc(L('Ваш'))}</span>` : ''}
     <div class="tx"><div class="pr">${price ? eur(price) : '—'}${p.deal === 'Наем' ? ' /' + ({ ru: 'мес', en: 'mo' }[lang()] || 'мес') : ''}</div><div class="tt">${esc(ttl(it || p))}${(it || p).area ? ', ' + esc((it || p).area) + ' м²' : ''}</div>
     <div class="lo">${esc([(it || p).city, (it || p).district].filter(Boolean).join(' · '))}</div>${who ? `<div class="bk">${esc(who)}${st.k === 'twin' && st.mine ? ` · <b>${esc(L('Ваш'))}: ${eur(st.mine.price)}</b>` : ''}</div>` : ''}</div></div>
     <div class="cap">${esc(L(st.k === 'on' || st.k === 'twin' ? 'Как купувачът вижда картата' : 'Купувачите още не я виждат'))}</div>`;
  }
  function stats(p, st) {
    const s = S.stats && S.stats[p.id];
    if (!s || !+s.views && !+s.fav && !+s.cmp && !+s.ask && !+s.book) return `<div class="ogpt-st"><div class="note">${esc(L(st.k === 'nr' ? 'Щом го оправите, имотът сам влиза на портала.' : 'Още никой не го е отварял от портала.'))}</div></div>`;
    const d = s.d7 || [], mx = Math.max(1, ...d);
    const lg = Object.entries(s.langs || {}).filter(([k]) => k !== '?').sort((a, b) => b[1] - a[1]);
    const LN = { bg: 'BG', ru: 'RU', en: 'EN' };
    return `<div class="ogpt-st"><div class="spark">${d.map((x, i) => `<i class="${i === d.length - 1 ? 'h' : ''}" style="height:${Math.max(6, Math.round(x / mx * 100))}%" title="${x}"></i>`).join('')}</div>
     <div class="l"><span>${esc(L('Отворили'))}</span><b>${+s.views}</b></div><div class="l"><span>${esc(L('Гледали над минута'))}</span><b>${+s.long_views}</b></div>
     <div class="l"><span>${esc(L('В любими'))}</span><b>${+s.fav}</b></div>${s.cmp != null ? `<div class="l"><span>${esc(L('В сравнение'))}</span><b>${+s.cmp}</b></div>` : ''}<div class="l"><span>${esc(L('Въпроси'))}</span><b>${+s.ask}</b></div><div class="l"><span>${esc(L('Записали се / контакт'))}</span><b>${+s.book}</b></div>
     ${lg.length ? `<div class="note">${esc(L('Най-често на'))} ${lg.slice(0, 2).map(([k, n]) => (LN[k] || k.toUpperCase()) + ' ' + Math.round(n / Math.max(1, +s.views) * 100) + '%').join(', ')}</div>` : ''}</div>`;
  }
  function row(p, o) {
    const st = state(p), [cc, ct] = CHIP[st.k];
    let mid = `<h4>${esc(ttl(p))}${p.district ? ', ' + esc(p.district) : ''}</h4><span class="ogpt-chip ${cc}">● ${esc(L(ct))}</span>`;
    const act = [];
    if (st.k === 'on') {
      if (st.pl) mid += `<div class="ogpt-place"><b>№ ${st.pl.n}</b><span>${esc(L('от {of} подобни в {city}')).replace('{of}', st.pl.of).replace('{city}', esc(st.it.city || ''))}<br>${esc(L('при подредба „Подходящи“'))}</span></div>`;
      const tp = tips(p);
      if (tp.length) mid += `<div class="ogpt-tips">${tp.map(x => `<div class="tip">${esc(L(x.l))}<i>→ ${esc(L('по-високо в търсенето'))}</i></div>`).join('')}${st.best && st.best.n < st.pl.n ? `<div class="tip"><b>${esc(L('Ако попълните всичко'))}</b><i>→ № ${st.best.n}</i></div>` : ''}</div>`;
    } else if (st.k === 'nr') {
      mid += st.miss.length ? `<div class="ogpt-tips">${st.miss.map(([t]) => `<div class="tip"><span class="x">×</span> ${esc(L(t))}<i class="r">${esc(L('задължително'))}</i></div>`).join('')}</div>`
        : `<div class="ogpt-twin">${esc(L('Порталът още не го показва. Промените се виждат до няколко минути.'))}</div>`;
      if (st.miss.some(x => x[2] === 'photos')) act.push(`<button class="ogpt-b p" data-ogpt="edit" data-id="${p.id}" data-what="photos">${esc(L('Добави снимки'))}</button>`);
      if (st.miss.some(x => x[2] === 'fresh')) act.push(`<button class="ogpt-b${act.length ? '' : ' p'}" data-ogpt="fresh" data-id="${p.id}">${esc(L('Актуален е'))} ✓</button>`);
    } else if (st.k === 'twin') {
      mid += `<div class="ogpt-twin">${esc(L('Същият имот е и при друг брокер. Портала показва една обява: с ексклузивен договор, на собственика или по-пълната. Купувачът вижда ред „Предлагат и …“ с връзка към вас.'))}</div>`;
    } else if (st.k === 'adm') {
      mid += p.mod_reason ? `<div class="ogpt-twin" style="color:var(--danger)">${esc(p.mod_reason)}</div>` : '';
    } else if (st.k === 'off' && o.kind === 'pro') {
      act.push(`<button class="ogpt-b p" data-ogpt="on" data-id="${p.id}">${esc(L('Покажи на портала'))}</button>`);
    }
    if (p.share_token && (st.k === 'on' || st.k === 'twin')) {
      const it = st.k === 'on' ? st.it : { ...p, t: p.share_token };
      const href = window.OG_SLUG ? OG_SLUG.prop(it, lang() === 'bg' ? '' : lang()) : '/p/' + p.share_token + '/';
      act.push(`<a class="ogpt-b" href="${esc(href)}?src=portal&preview=1${lang() === 'bg' ? '&l=bg' : ''}" target="_blank" rel="noopener">${esc(L('Отвори като купувач'))} ↗</a>`);
      if (st.k === 'on') act.push(`<button class="ogpt-b" data-ogpt="find" data-t="${esc(p.share_token)}">${esc(L('Намери на портала'))}</button>`);
    }
    act.push(`<button class="ogpt-b" data-ogpt="edit" data-id="${p.id}">${esc(L('Редактирай'))}</button>`);
    return `<div class="ogpt-row${o.kind === 'pro' ? ' ns' : ''}" data-k="${st.k}"><div>${card(p, st.it, st, o)}</div><div class="mid">${mid}<div class="acts">${act.join('')}</div></div>${o.kind === 'pro' ? '' : stats(p, st)}</div>`;
  }

  function html(o) {
    const mine = o.props.filter(p => p.status !== 'Архив' && p.status !== 'Продаден' && p.status !== 'Отдаден' || p.on_portal);
    const sts = mine.map(p => [p, state(p).k]);
    const cnt = k => sts.filter(x => x[1] === k).length;
    const on = cnt('on'), n = S.n || (S.items || []).length, pct = Math.min(100, Math.round(n / 300 * 100));
    const sum = k => mine.reduce((a, p) => a + (+((S.stats || {})[p.id] || {})[k] || 0), 0);
    const w0 = sum('w0'), w1 = sum('w1'), dw = w0 - w1;
    const reqs = o.reqs || [];
    const kp = (t, v, d, cl) => `<div class="k"><small>${esc(t)}</small><b>${v}</b>${d ? `<span class="d ${cl || ''}">${d}</span>` : ''}</div>`;
    const segs = [['all', 'Всички', mine.length], ['on', 'Показват се', on], ['nr', 'Не са готови', cnt('nr')], ['twin', 'Дубли', cnt('twin')], ['off', 'Изключени', cnt('off') + cnt('adm')]].filter(x => x[0] === 'all' || x[2]);
    const list = sts.filter(([, k]) => S.f === 'all' || k === S.f || (S.f === 'off' && k === 'adm'));
    return `<div class="ogpt">
     <div class="ogpt-bar"><h1>${esc(L('Портал Огледко'))} <span class="soon">${esc(L('отваря се'))}</span></h1>
      <a class="ogpt-b" href="${portalUrl('bm=1&mine=1')}" data-ogpt="go" target="_blank" rel="noopener">${esc(L('Моите имоти през очите на купувача'))}</a>
      <a class="ogpt-b p" href="${portalUrl('bm=1')}" data-ogpt="go" target="_blank" rel="noopener">${esc(L('Отвори портала'))} ↗</a></div>
     <div class="ogpt-sub">${esc(L(o.kind === 'owner' ? 'Купувачите търсят на ogledko.app на своя език. Обявата ви влиза там сама, щом има снимки и цена. Адресът и телефонът ви не се показват.' : 'Купувачите търсят на ogledko.app на български, руски и английски. Активните ви имоти със снимки и цена влизат там сами. Запитванията и огледите идват при вас.'))} ${esc(L('Вашите собствени отваряния не се броят.'))}</div>
     ${S.err ? `<div class="ogpt-err">${esc(L('Порталът не отговори. Опитайте пак след малко.'))} <button class="ogpt-b" data-ogpt="re">${esc(L('Обнови'))}</button></div>` : ''}
     <div class="ogpt-prog"><div class="t"><b>${n} / 300</b> ${esc(L('имота на портала'))}. ${esc(L('Когато стигнем 300, пускаме реклама в чужбина.'))}<div class="track"><i style="width:${pct}%"></i></div></div>
      <div class="r"><b>${on} / ${mine.length}</b><small>${esc(L('ваши се показват'))}</small></div></div>
     ${o.kind === 'pro' ? `<div class="ogpt-an"><a href="#" data-ogpt="an">${esc(L('Отваряния, въпроси и записвания по имоти'))}: <b>${esc(L('Анализ → Портал'))} ›</b></a>${reqs.filter(r => !r.mine && r.takes < 3).length ? `<a href="#" data-ogpt="reqs">${esc(L('Заявки от портала'))}: ${reqs.filter(r => !r.mine && r.takes < 3).length} ${esc(L('чакат'))} ›</a>` : ''}</div>` : `<div class="ogpt-kpis">${kp(L('Отворени от портала') + ' · ' + L('30 дни'), sum('views'), w0 || w1 ? (dw >= 0 ? '+' : '') + dw + ' ' + L('за седмицата') : '', dw < 0 ? 'm' : '')}
      ${kp(L('Записвания и контакти'), sum('book'))}${kp(L('Въпроси в чата'), sum('ask'))}
      ${o.kind === 'pro' ? kp(L('Заявки от портала'), reqs.length, reqs.filter(r => !r.mine && r.takes < 3).length ? `<a href="#" data-ogpt="reqs">${reqs.filter(r => !r.mine && r.takes < 3).length} ${esc(L('чакат'))} ›</a>` : '', 'b') : kp(L('В любими'), sum('fav'))}</div>`}
     ${mine.length ? `<div class="ogpt-seg">${segs.map(([k, t, c]) => `<button class="${S.f === k ? 'on' : ''}" data-ogpt="f" data-f="${k}">${esc(L(t))}<em>${c}</em></button>`).join('')}</div>
      ${list.length ? list.map(([p]) => row(p, o)).join('') : `<div class="ogpt-empty">${esc(L('Няма имоти в този филтър.'))}</div>`}` : `<div class="ogpt-empty">${esc(L('Още нямате имоти.'))}</div>`}
    </div>`;
  }

  const CSS = `.ogpt h1{display:flex;align-items:center;gap:8px;flex:1;margin:4px 0;font-size:22px;flex-wrap:wrap}.ogpt .soon{font:700 11px Manrope,sans-serif;background:var(--warn-soft);color:var(--warn);border-radius:99px;padding:2px 9px}
.ogpt-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ogpt-sub{color:var(--mute);margin:6px 0 14px;line-height:1.5;font-size:14px}
.ogpt-b{display:inline-flex;align-items:center;gap:6px;border-radius:10px;padding:7px 12px;font:700 13px Manrope,sans-serif;border:1px solid var(--line-strong,var(--line));background:var(--surface);color:var(--ink);cursor:pointer;white-space:nowrap;text-decoration:none}
.ogpt-b.p{background:var(--brand-fill);border-color:var(--brand-fill);color:#fff}.ogpt-err{background:var(--warn-soft);color:var(--warn);border-radius:12px;padding:10px 12px;margin-bottom:12px;display:flex;gap:10px;align-items:center;font-weight:700}
.ogpt-prog{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:12px;display:flex;gap:14px;align-items:center}.ogpt-prog .t{flex:1;font-size:13.5px}
.ogpt-prog .r{text-align:right}.ogpt-prog .r b{display:block;font:700 20px Unbounded,sans-serif}.ogpt-prog .r small{color:var(--mute)}
.ogpt .track{height:8px;background:var(--line);border-radius:99px;overflow:hidden;margin-top:6px}.ogpt .track i{display:block;height:100%;background:var(--brand-fill)}
.ogpt-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}.ogpt-kpis .k{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px 12px;min-width:0}
.ogpt-kpis .k small{display:block;color:var(--mute);font-weight:600;font-size:12px}.ogpt-kpis .k b{display:block;font:700 22px Unbounded,sans-serif;margin:2px 0}.ogpt-kpis .d{font-size:11.5px;font-weight:700;color:var(--ok)}.ogpt-kpis .d.m{color:var(--mute)}.ogpt-kpis .d.b a{color:var(--brand)}
.ogpt-seg{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap}.ogpt-seg button{padding:6px 11px;border-radius:99px;border:1px solid var(--line-strong,var(--line));font:700 12.5px Manrope,sans-serif;background:var(--surface);color:var(--ink);cursor:pointer}
.ogpt-seg button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}.ogpt-seg em{font-style:normal;opacity:.65;margin-left:5px}
.ogpt-an{display:flex;gap:8px 18px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:11px 14px;margin-bottom:14px;font-size:13.5px;font-weight:600}.ogpt-an a{color:var(--ink);text-decoration:none}.ogpt-an a b{color:var(--brand)}.ogpt-row.ns{grid-template-columns:240px 1fr}
.ogpt-row{display:grid;grid-template-columns:240px 1fr 220px;gap:16px;background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:12px;margin-bottom:12px;align-items:start}
.ogpt-pc{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface-2,var(--surface));position:relative}.ogpt-pc.mine{outline:3px solid var(--brand-fill);outline-offset:-1px}.ogpt-pc.dim{opacity:.5}
.ogpt-pc .im{height:120px;background:var(--line) center/cover}.ogpt-pc .tg{position:absolute;left:8px;top:8px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;font-weight:700;border-radius:7px;padding:2px 7px}
.ogpt-pc .yo{position:absolute;right:8px;top:8px;background:var(--brand-fill);color:#fff;font-size:11px;font-weight:800;border-radius:7px;padding:2px 7px}
.ogpt-pc .tx{padding:8px 10px 10px}.ogpt-pc .pr{font:700 15px Unbounded,sans-serif}.ogpt-pc .tt{font-weight:700;font-size:13px;margin-top:3px}.ogpt-pc .lo{color:var(--mute);font-size:12px}
.ogpt-pc .bk{font-size:11.5px;color:var(--mute);margin-top:6px;border-top:1px solid var(--line);padding-top:6px}.ogpt-pc .bk b{color:var(--brand)}.ogpt .cap{font-size:11px;color:var(--faint,var(--mute));text-align:center;margin-top:5px}
.ogpt-row .mid h4{margin:2px 0 6px;font-size:15px}.ogpt-chip{display:inline-flex;font-weight:800;font-size:12px;border-radius:99px;padding:3px 10px}.ogpt-chip.ok{background:var(--ok-soft);color:var(--ok)}.ogpt-chip.w{background:var(--warn-soft);color:var(--warn)}.ogpt-chip.n{background:var(--line);color:var(--mute)}.ogpt-chip.r{background:var(--danger-soft);color:var(--danger)}
.ogpt-place{margin:10px 0 4px;display:flex;align-items:baseline;gap:8px}.ogpt-place b{font:700 26px Unbounded,sans-serif;color:var(--brand);white-space:nowrap}.ogpt-place span{color:var(--mute);font-size:13px;line-height:1.35}
.ogpt-tips{margin-top:8px;display:flex;flex-direction:column;gap:5px}.ogpt-tips .tip{display:flex;gap:8px;align-items:center;font-size:12.5px;background:var(--bg);border-radius:9px;padding:6px 9px}
.ogpt-tips .tip i{font-style:normal;font-weight:800;color:var(--ok);margin-left:auto;white-space:nowrap}.ogpt-tips .tip i.r{color:var(--danger)}.ogpt-tips .x{color:var(--danger);font-weight:800}
.ogpt-twin{font-size:12.5px;background:var(--bg);border-radius:10px;padding:8px 10px;margin-top:8px;line-height:1.45}.ogpt-row .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.ogpt-row .acts .ogpt-b{padding:6px 10px;font-size:12.5px}
.ogpt-st{border-left:1px solid var(--line);padding-left:14px;font-size:13px}.ogpt-st .l{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed var(--line)}.ogpt-st .l b{font-weight:800}
.ogpt-st .spark{display:flex;gap:3px;align-items:flex-end;height:32px;margin:4px 0 8px}.ogpt-st .spark i{flex:1;background:var(--brand-soft);border-radius:3px 3px 0 0}.ogpt-st .spark i.h{background:var(--brand-fill)}
.ogpt-st .note{font-size:12px;color:var(--mute);margin-top:6px;line-height:1.45}.ogpt-empty{color:var(--mute);background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:18px}
@media(max-width:900px){.ogpt-row,.ogpt-row.ns{grid-template-columns:200px 1fr}.ogpt-st{grid-column:1/-1;border-left:0;padding-left:0;border-top:1px solid var(--line);padding-top:8px}.ogpt-kpis{grid-template-columns:repeat(2,1fr)}}
@media(max-width:560px){.ogpt-bar h1{flex:1 1 100%}.ogpt-row,.ogpt-row.ns{grid-template-columns:1fr}.ogpt-bar .ogpt-b{flex:1;justify-content:center}.ogpt-pc .im{height:150px}.ogpt h1{font-size:20px}.ogpt-prog{flex-direction:column;align-items:stretch}.ogpt-prog .r{text-align:left;display:flex;gap:8px;align-items:baseline}}`;
  function style() { if (document.getElementById('ogpt-css')) return; const s = document.createElement('style'); s.id = 'ogpt-css'; s.textContent = CSS; document.head.appendChild(s); }

  let O = null, EL = null;
  // cabinet → portal (same origin): which share tokens are mine, so the portal can mark them in broker mode
  function remember(o) {
    try { localStorage.setItem('og-mine', JSON.stringify({ tok: o.props.map(p => p.share_token).filter(Boolean).slice(0, 500), at: Date.now() })); } catch (_) {}
  }
  async function render(el, o) {
    style(); O = o; EL = el; remember(o);
    if (!S.items) el.innerHTML = `<div class="ogpt"><h1>${esc(L('Портал Огледко'))}</h1><p class="ogpt-sub">${esc(L('Зареждане…'))}</p></div>`;
    else el.innerHTML = html(o);
    await load(o);
    if (EL && EL.isConnected && O) EL.innerHTML = html(O);
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-ogpt]'); if (!b || !O || !EL || !EL.contains(b)) return;
    const a = b.dataset.ogpt, id = b.dataset.id;
    if (a === 'go') { remember(O); return; }
    e.preventDefault();
    if (a === 'f') { S.f = b.dataset.f; EL.innerHTML = html(O); return; }
    if (a === 're') { await load(O, true); EL.innerHTML = html(O); return; }
    if (a === 'find') { remember(O); window.open(portalUrl('bm=1&hl=' + encodeURIComponent(b.dataset.t)), '_blank', 'noopener'); return; }
    if (a === 'reqs') { O.reqTab && O.reqTab(); return; }
    if (a === 'an') { O.anTab && O.anTab(); return; }
    if (a === 'edit') { O.edit && O.edit(id, b.dataset.what); return; }
    if (a === 'fresh' || a === 'on') {
      b.disabled = true;
      const now = new Date().toISOString(), patch = a === 'fresh' ? { checked_at: now } : { on_portal: true, portal_at: now };
      const { error } = await O.sb.from('properties').update(patch).eq('id', id);
      if (error) { b.disabled = false; return; }
      const p = O.props.find(x => x.id === id); if (p) Object.assign(p, patch);
      O.changed && O.changed(id, patch);
      await load(O, true); if (EL && EL.isConnected) EL.innerHTML = html(O);
    }
  });
  window.OGPT = { render, state, load, reset: () => { S.items = null; S.at = 0; } };
})();
