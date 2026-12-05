// Build landing: the 8 pains of «Знакомо?» as animated mini-scenes. Each loops: problem «Now» ~5 s → red stitch → «With Build» ~4 s.
// Plays only while visible; static with prefers-reduced-motion. Styles: assets/build-pains.css. Used by build-landing.js: BPS.html(lang), BPS.start().
(function () {
  const D = {
    ru: { now: 'Сейчас', fix: 'С Огледко Build', u: 'А-4.3',
      s1: ['Excel', 'Сайт', 'PDF брокерам', 'А-4.3: свободна? продана? в брони?', ['Отдел', 'Брокеры', 'Сайт'], 'Одна живая шахматка для всех'],
      s2: ['Бронь · менеджер', 'Бронь · брокер', 'Две брони на одну квартиру', 'Бронь', 'занято', 'Бронь с таймером, без дублей'],
      s3: ['Мой!', ['ИВ', 'Брокер'], ['ПК', 'Покупатель'], ['ОП', 'Офис'], 'Кто привёл клиента?', 'Закреплён 12.05 · 14:20', 'Фиксация по телефону: кто первый'],
      s4: ['34 рассылки<br>→ 1 продажа', 'Прайсы уходят всем, а кто продаёт?', ['Агентство А', 'Агентство Б', 'Брокер Иван', 'Свой отдел'], 'Видно, кто реально продаёт'],
      s5: ['2% + €500 + бонус', '3% после оплаты', 'Когда мне выплатят?', ['к 15.12', 'выплачено', 'ждёт платежа'], 'Комиссия считается сама'],
      s6: ['кто заплатил?', ['Акт 14', 'Акт 15', 'Акт 16'], 'Платежи по актам в голове и выписке', 'Напоминание к Акт 15 отправлено', 'График по актам и напоминания сами'],
      s7: ['утром → к конкуренту', 'Рада отвечает ночью на языке клиента'],
      s8: ['Как там мой этаж?', 'звонков: ', 'Ход стройки · 5 этаж готов', 'Покупатель видит стройку сам'] },
    bg: { now: 'Сега', fix: 'С Огледко Build', u: 'А-4.3',
      s1: ['Excel', 'Сайт', 'PDF брокери', 'А-4.3: свободен? продаден?', ['Отдел', 'Брокери', 'Сайт'], 'Една жива шахматка за всички'],
      s2: ['Резерв · мениджър', 'Резерв · брокер', 'Две резервации за един апартамент', 'Резерв', 'заето', 'Резервация с таймер, без дубли'],
      s3: ['Мой е!', ['ИВ', 'Брокер'], ['КП', 'Купувач'], ['ОФ', 'Офис'], 'Кой доведе клиента?', 'Фиксиран 12.05 · 14:20', 'Фиксиране по телефон: кой е пръв'],
      s4: ['34 имейла<br>→ 1 продажба', 'Цени до всички, а кой продава?', ['Агенция А', 'Агенция Б', 'Брокер Иван', 'Свой екип'], 'Виждате кой реално продава'],
      s5: ['2% + €500 + бонус', '3% след плащане', 'Кога ще ми платите?', ['до 15.12', 'изплатена', 'чака плащане'], 'Комисионната се смята сама'],
      s6: ['кой е платил?', ['Акт 14', 'Акт 15', 'Акт 16'], 'Плащанията по актове — по памет', 'Напомняне за Акт 15 е изпратено', 'График по актове и напомняния сами'],
      s7: ['сутринта → при конкурента', 'Рада отговаря нощем на езика на клиента'],
      s8: ['Как е моят етаж?', 'обаждания: ', 'Ход на строежа · 5 етаж готов', 'Купувачът вижда строежа сам'] },
    en: { now: 'Now', fix: 'With Ogledko Build', u: 'A-4.3',
      s1: ['Excel', 'Website', 'Broker PDF', 'A-4.3: free? sold? reserved?', ['Sales', 'Brokers', 'Website'], 'One live unit board for everyone'],
      s2: ['Reserved · manager', 'Reserved · broker', 'Two reservations, one unit', 'Reserved', 'taken', 'Timed reservation, no doubles'],
      s3: ['Mine!', ['IV', 'Broker'], ['BU', 'Buyer'], ['OF', 'Office'], 'Who brought the buyer?', 'Registered 12.05 · 14:20', 'Registered by phone: first one wins'],
      s4: ['34 price lists<br>→ 1 sale', 'Price lists to all, but who sells?', ['Agency A', 'Agency B', 'Broker Ivan', 'In-house team'], 'See who really sells'],
      s5: ['2% + €500 + bonus', '3% after payment', 'When do I get paid?', ['due 15.12', 'paid', 'awaits payment'], 'Commission calculates itself'],
      s6: ['who has paid?', ['Act 14', 'Act 15', 'Act 16'], 'Act payments tracked by memory', 'Act 15 reminder sent', 'Act schedule and reminders on autopilot'],
      s7: ['by morning → at a competitor', 'Rada replies at night in the buyer’s language'],
      s8: ['How is my floor?', 'calls: ', 'Progress · floor 5 done', 'Buyers see progress themselves'] }
  };
  const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const g3 = cls => `<div class="g3">${cls.split(' ').map(c => `<i class="${c === '-' ? '' : c}"></i>`).join('')}</div>`;
  function html(L) {
    const t = D[L] || D.bg;
    const fr = (n, inner, dark) => `<div class="sc s${n}"><span class="ph"><span class="n">${e(t.now)}</span><span class="y">${e(t.fix)}</span></span><span class="stitch"></span>${inner}</div>`;
    const U = L === 'en' ? ['A-4.2', 'B-2.1', 'A-1.4'] : ['А-4.2', 'Б-2.1', 'А-1.4'];
    const a = t.s1, b = t.s2, c = t.s3, d = t.s4, f = t.s5, h = t.s6, k = t.s7, m = t.s8;
    const ppl = `<div class="p s3l"><div class="av b">${e(c[1][0])}</div>${e(c[1][1])}</div><div class="p s3c"><div class="av c">${e(c[2][0])}</div>${e(c[2][1])}</div><div class="p s3r"><div class="av o">${e(c[3][0])}</div>${e(c[3][1])}</div>`;
    const curve = off => `<svg viewBox="0 0 240 164" preserveAspectRatio="none"><path class="ln" d="M38 76 Q80 40 120 68"/><path class="ln${off ? ' off' : ''}" d="M202 76 Q160 40 120 68"/></svg>`;
    const nodes = (x, y) => `<span class="nd n1"><b>${e(x[0])}${y ? ' ✓' : ''}</b></span><span class="nd n2"><b>${e(x[1])}${y ? ' · 03.27' : ''}</b></span><span class="nd n3"><b>${e(x[2])}</b></span>`;
    return [
      fr(1, `<div class="pb"><div class="mini m1">${g3('f s r s hot f c f s')}${e(a[0])}</div><span class="ne n1">≠</span><div class="mini m2">${g3('s s f r hot s c f f')}${e(a[1])}</div><span class="ne n2">≠</span><div class="mini m3">${g3('f f f s hot f f r s')}${e(a[2])}</div><div class="cap">${e(a[3])}</div></div>
       <div class="fxv"><div class="one">${g3('s f r s f c f s f r f s c f f')}<div class="who">${a[4].map(x => `<span class="tag t-b">${e(x)}</span>`).join('')}</div></div><div class="cap g">${e(a[5])}</div></div>`),
      fr(2, `<div class="pb"><div class="apt">${e(t.u)}</div><span class="x2">×2</span><span class="tag t-y ta">${e(b[0])}</span><span class="tag t-y tb">${e(b[1])}</span><div class="cap">${e(b[2])}</div></div>
       <div class="fxv"><div class="apt">${e(t.u)}</div><span class="tag t-y tm" data-timer="${e(b[3])}">${e(b[3])} · 47:59:30</span><span class="tag t-r bnc">${e(b[4])}</span><div class="cap g">${e(b[5])}</div></div>`),
      fr(3, `<div class="pb">${curve()}<span class="bub b1">${e(c[0])}</span><span class="bub b2">${e(c[0])}</span>${ppl}<div class="cap">${e(c[4])}</div></div>
       <div class="fxv">${curve(1)}${ppl}<span class="tag t-g fix">${e(c[5])}</span><div class="cap g">${e(c[6])}</div></div>`),
      fr(4, `<div class="pb"><div class="dots">${Array.from({ length: 18 }, (_, i) => `<i${i === 8 ? ' class="win"' : ''}></i>`).join('')}</div><span class="env"></span><span class="env e2"></span><span class="env e3"></span><div class="cnt">${d[0]}</div><div class="cap">${e(d[1])}</div></div>
       <div class="fxv"><div class="rank">${d[2].map((x, i) => `<div class="row"><span>${e(x)}</span><div class="bar" style="width:${[55, 35, 18, 42][i]}%${i === 3 ? ';background:var(--bl)' : ''}"></div>${[7, 4, 2, 5][i]}</div>`).join('')}</div><div class="cap g">${e(d[3])}</div></div>`),
      fr(5, `<div class="pb"><div class="tb"><div class="r"><span>${U[0]}</span><span class="typ">${e(f[0])}</span><b>?</b></div><div class="r s5e"><span>${U[1]}</span><span>${e(f[1])}</span><b>€4 190?</b></div><div class="r"><span>${U[2]}</span><span>2,5% …</span><b>?</b></div></div><span class="ask">${e(f[2])}</span></div>
       <div class="fxv"><div class="tb"><div class="r"><span>${U[0]}</span><span>2% + €500</span><span class="tag t-y">${e(f[3][0])}</span></div><div class="r"><span>${U[1]}</span><span>3%</span><span class="tag t-g">${e(f[3][1])}</span></div><div class="r"><span>${U[2]}</span><span>2,5%</span><span class="tag t-b">${e(f[3][2])}</span></div></div><div class="cap g">${e(f[4])}</div></div>`),
      fr(6, `<div class="pb"><span class="q tag t-r">${e(h[0])}</span><span class="bell">🔔</span><div class="tl"><span class="coin c1">€</span><span class="coin c2">€</span>${nodes(h[1])}</div><div class="cap">${e(h[2])}</div></div>
       <div class="fxv"><span class="tag t-g rem">${e(h[3])}</span><div class="tl"><span class="prog"></span>${nodes(h[1], 1)}</div><div class="cap g">${e(h[4])}</div></div>`),
      fr(7, `<span class="moon"></span><span class="clk">02:14</span><div class="pb"><span class="msg m1">Can a foreigner buy?</span><span class="msg m2">Сколько все расходы?</span><span class="msg m3">Czy jest widok na morze?</span><span class="unr" data-unread>3</span><span class="comp">${e(k[0])}</span></div>
       <div class="fxv"><span class="msg m1">Can a foreigner buy?</span><span class="ans">Yes! Instalments 30/40/30 by acts. Video viewing on Friday?</span><div class="cap g">${e(k[1])}</div></div>`),
      fr(8, `<div class="pb"><div class="bld"><i></i><i></i><i></i><i></i><i></i></div><span class="q8">${e(m[0])}</span><span class="ph2"></span><span class="calls" data-calls="${e(m[1])}">${e(m[1])}9</span></div>
       <div class="fxv"><div class="bld"><i></i><i></i><i></i><i></i><i></i></div><div class="feed"><b>${e(m[2])}</b><div class="ph3"><i></i><i></i><i></i></div></div><div class="cap g" style="left:90px">${e(m[3])}</div></div>`)
    ];
  }
  let io = null; const vis = new WeakMap(); const sl = ms => new Promise(r => setTimeout(r, ms));
  function tick(sc, fix) {
    const t = sc.querySelector('[data-timer]'); if (t && fix) { let s = 47 * 3600 + 59 * 60 + 30; const h = setInterval(() => { if (!sc.classList.contains('fx') || !sc.isConnected) { clearInterval(h); return } s--; t.textContent = t.dataset.timer + ' · ' + [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(x => String(x).padStart(2, '0')).join(':') }, 1000) }
    const u = sc.querySelector('[data-unread]'); if (u && !fix) { let n = 3; u.textContent = n; const h = setInterval(() => { if (sc.classList.contains('fx') || n >= 9) { clearInterval(h); return } u.textContent = ++n }, 600) }
    const c = sc.querySelector('[data-calls]'); if (c && !fix) { let n = 9; c.textContent = c.dataset.calls + n; const h = setInterval(() => { if (sc.classList.contains('fx') || n >= 14) { clearInterval(h); return } c.textContent = c.dataset.calls + (++n) }, 800) }
  }
  function start(root) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    if (!io) io = new IntersectionObserver(es => es.forEach(x => vis.set(x.target, x.isIntersecting)), { threshold: .3 });
    (root || document).querySelectorAll('.sc').forEach(async (sc, i) => {
      if (sc.dataset.on) return; sc.dataset.on = 1; io.observe(sc);
      await sl(i * 350);
      while (sc.isConnected) {
        while (!vis.get(sc)) { await sl(400); if (!sc.isConnected) return; }
        sc.classList.remove('fx', 'cut'); tick(sc, 0); await sl(5000);
        sc.classList.add('cut'); await sl(380); sc.classList.add('fx'); tick(sc, 1); await sl(4200);
      }
    });
  }
  window.BPS = { html, start };
})();
