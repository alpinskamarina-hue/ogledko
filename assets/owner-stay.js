// Огледко Owner · Нощувки (посуточно), блок 1: календар, цени, правила, брони, синхронизация с Booking/Airbnb (061_short_stay.sql).
// Runs inside /owner/app/ and uses its globals: D, prof, user, sb, fn, T, esc, fmtEur, toast, ptitle, OWN_CITY, isRent, render, VIEW_AS.
(function () {
  const S = { v: 'cal', f: 'next', mlang: null, set: {}, days: {}, bk: [], pid: null, ym: null, a: null, b: null, mode: 'price', open: null, err: null, cl: null, cls: [], clr: [], urls: {}, cadd: false, adv: {}, af: 'all', ai: null, abusy: false, gs: [], tax: {}, lp: 'today', ny: null, gopen: null };
  const iso = d => d.toISOString().slice(0, 10);
  const add = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const today = () => { const d = new Date(); return iso(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); };
  const nights = (a, b) => Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5);
  const fmtD = s => { const d = new Date(s + 'T00:00:00Z'); return d.toLocaleDateString(OG_LOC, { day: 'numeric', month: 'short', timeZone: 'UTC' }); };
  const MON = () => [...Array(12)].map((_, i) => new Date(Date.UTC(2026, i, 1)).toLocaleDateString(OG_LOC, { month: 'long', timeZone: 'UTC' }));
  const WD = () => [...Array(7)].map((_, i) => new Date(Date.UTC(2026, 10, 30 + i)).toLocaleDateString(OG_LOC, { weekday: 'short', timeZone: 'UTC' })); // 30.11.2026 = Monday
  const SRC = { ogledko: 'Огледко', manual: 'Ръчно', booking: 'Booking', airbnb: 'Airbnb' };
  const PAID = { no: 'Не е платено', part: 'Капаро', full: 'Платено', ext: 'Плаща се в Booking/Airbnb' };
  const num = v => { if (v == null || String(v).trim() === '') return null; const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : null; };
  const RO = () => typeof VIEW_AS !== 'undefined' && VIEW_AS;
  const props = () => D.props.filter(p => p.status !== 'Архив' && (isRent(p) || S.set[p.id]));
  const icalUrl = st => location.origin + '/ical/' + st.ical_token + '.ics';

  async function load() {
    const ids = D.props.map(p => p.id); S.set = {}; S.days = {}; S.bk = [];
    if (!ids.length) return;
    const from = add(today(), -120);
    const [a, b, c, d, e] = await Promise.all([
      sb.from('stay_settings').select('*').in('property_id', ids),
      sb.from('stay_days').select('*').in('property_id', ids).gte('day', from).limit(5000),
      sb.from('stay_bookings').select('*').in('property_id', ids).gte('check_out', from).order('check_in').limit(2000),
      sb.from('stay_cleanings').select('*').in('property_id', ids).gte('day', add(today(), -60)).order('day').limit(1000),
      sb.from('stay_cleaners').select('*').order('created_at')]);
    if (a.error) { S.err = a.error.message; return }
    for (const x of a.data || []) S.set[x.property_id] = x;
    for (const x of b.data || []) S.days[x.property_id + '|' + x.day] = x;
    S.bk = b.error ? [] : (c.data || []);
    S.cls = d.error ? [] : (d.data || []); S.clr = e.error ? [] : (e.data || []);
  }
  const show = () => D.props.some(p => isRent(p) || S.set[p.id]);

  // ---------- prices ----------
  function seasonOf(st, day) {
    const md = day.slice(5);
    for (const z of st.seasons || []) { if (!z.from || !z.to || z.price == null) continue; if (z.from <= z.to ? md >= z.from && md <= z.to : md >= z.from || md <= z.to) return z; }
    return null;
  }
  function price(st, pid, day) {
    const o = S.days[pid + '|' + day]; if (o && o.price != null) return Number(o.price);
    const z = seasonOf(st, day), base = z ? Number(z.price) : Number(st.base_price || 0);
    const wd = new Date(day + 'T00:00:00Z').getUTCDay();
    return base + ((wd === 5 || wd === 6) ? Number(st.weekend_add || 0) : 0);
  }
  function quote(st, pid, a, b) {
    let t = 0; for (let d = a; d < b; d = add(d, 1)) t += price(st, pid, d);
    const n = nights(a, b); if (st.long_from && n >= st.long_from && st.long_pct) t = t * (1 - st.long_pct / 100);
    return Math.round(t + Number(st.cleaning_fee || 0));
  }
  const bookingOn = (pid, day) => S.bk.find(x => x.property_id === pid && x.status === 'confirmed' && x.check_in <= day && day < x.check_out);
  const checkoutOn = (pid, day) => S.bk.some(x => x.property_id === pid && x.status === 'confirmed' && x.check_out === day);

  // ---------- render ----------
  function render_(m) {
    if (S.err) { m.innerHTML = `<h1>${T('Нощувки')}</h1><div class="card">${esc(T('Модулът още не е включен на сървъра.'))} <span class="s">${esc(S.err)}</span></div>`; return }
    const L = props();
    if (!L.length) {
      m.innerHTML = `<h1>${T('Нощувки')}</h1><p class="mute">${T('Отдавате жилище посуточно? Календар, цени и брони на едно място, комисиона само 3%.')}</p>
      <div class="card" style="max-width:640px"><b>${T('Първо добавете имот под наем')}</b><div class="s" style="margin:6px 0 12px">${T('След това тук включвате нощувките.')}</div><button class="btn p" data-wnew onclick="sessionStorage.setItem('og-deal','Наем')">${T('Добави имот под наем')}</button></div>`; return
    }
    if (!S.pid || !L.some(p => p.id === S.pid)) S.pid = (L.find(p => S.set[p.id]) || L[0]).id;
    const p = L.find(x => x.id === S.pid), st = S.set[p.id];
    const pick = L.length > 1 ? `<select class="stpick" data-stpick>${L.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(ptitle(x))} · ${esc(OWN_CITY(x.city))}</option>`).join('')}</select>` : '';
    if (!st) { m.innerHTML = `<div class="bar2"><h1 style="margin:0;flex:1">${T('Нощувки')}</h1>${pick}</div>` + intro(p); return }
    m.innerHTML = `<div class="bar2"><h1 style="margin:0;flex:1">${T('Нощувки')}</h1>${pick}</div>
     <div class="s" style="margin:-6px 0 14px">${esc(ptitle(p))}, ${esc(OWN_CITY(p.city))}${st.base_price ? ' · ' + T('от') + ' ' + esc(fmtEur(st.base_price)) + T('/нощ') : ''}${st.enabled ? '' : ' · <b>' + T('изключено') + '</b>'}</div>
     <div class="seg stv">${[['cal', 'Календар'], ['bk', 'Брони'], ['money', 'Пари'], ['clean', 'Почистване'], ['adv', 'Съвети'], ['law', 'Закон'], ['terms', 'Условия']].map(([k, l]) => `<button class="${S.v === k ? 'on' : ''}" data-stv="${k}">${T(l)}</button>`).join('')}</div>
     ${S.v === 'bk' ? `<div class="stgrid"><div>${bkList(p, st)}</div><div>${S.open ? panel(p, st) : `<div class="card s">${T('Изберете бронь от списъка.')}</div>`}</div></div>`
      : S.v === 'money' ? money(p, st) : S.v === 'clean' ? clean(p, st) : S.v === 'adv' ? advice(p, st) : S.v === 'law' ? law(p, st) : S.v === 'terms' ? terms(p, st)
      : `<div class="stgrid"><div>${cal(p, st)}${panel(p, st)}</div><div>${upcoming(p, st)}${rules(p, st)}${sync(p, st)}</div></div>`}`;
  }
  function intro(p) {
    return `<div class="card" style="max-width:680px"><h3 style="margin:0 0 6px">${T('Отдавайте посуточно през Огледко')}</h3>
     <div class="s">${T('Календар със свободни дни и цена за всеки ден, брони, синхронизация с Booking и Airbnb, за да няма двойни брони.')}</div>
     <div class="stcmp"><div class="us"><span class="s">Огледко</span><b>3%</b>${T('от бронята')}</div><div><span class="s">Booking / Airbnb</span><b>~15%</b>${T('от бронята')}</div></div>
     <div class="stf"><label>${T('Цена за нощ, €')}<input id="st_base" inputmode="decimal" placeholder="45"></label><label>${T('Минимум нощи')}<input id="st_min" inputmode="numeric" value="2"></label><label>${T('Гости до')}<input id="st_g" inputmode="numeric" placeholder="3"></label></div>
     <button class="btn p" data-ston="${p.id}" style="margin-top:12px">${T('Включи нощувките')}</button></div>`;
  }
  function cal(p, st) {
    const t = today(); if (!S.ym) S.ym = t.slice(0, 7);
    const [y, mo] = S.ym.split('-').map(Number), first = `${S.ym}-01`, dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const lead = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7;
    let booked = 0, inc = 0, free = 0, cells = WD().map(w => `<div class="w">${esc(w)}</div>`).join('') + '<div class="x"></div>'.repeat(lead);
    const [ra, rb] = S.a && S.b ? (S.a <= S.b ? [S.a, S.b] : [S.b, S.a]) : [S.a, S.a];
    for (let i = 1; i <= dim; i++) {
      const day = `${S.ym}-${String(i).padStart(2, '0')}`, bk = bookingOn(p.id, day), o = S.days[p.id + '|' + day], cl = !bk && o && o.closed;
      if (bk) { booked++; if (bk.total) inc += Number(bk.total) / nights(bk.check_in, bk.check_out) } else if (!cl) free++;
      const c = [bk ? 'b-' + bk.source : '', cl ? 'cl' : '', day < t ? 'past' : '', day === t ? 'now' : '', ra && day >= ra && day <= rb ? 'sel' : '', checkoutOn(p.id, day) ? 'co' : '', o && o.price != null && !bk ? 'own' : ''].filter(Boolean).join(' ');
      cells += `<button class="d ${c}" data-stday="${day}"><i>${i}</i><em>${bk ? esc(bk.guest_name ? bk.guest_name.split(' ')[0] : SRC[bk.source]) : cl ? '—' : '€' + Math.round(price(st, p.id, day))}</em></button>`;
    }
    const occ = Math.round(booked / Math.max(1, dim) * 100), M = MON();
    return `<div class="card stcal"><div class="stats3"><div><b>${esc(fmtEur(Math.round(inc)))}</b><span>${T('приход за месеца')}</span></div><div><b>${occ}%</b><span>${T('заетост')}</span></div><div><b>${free}</b><span>${T('свободни нощи')}</span></div></div>
     <div class="stmh"><button class="btn g sm" data-stm="-1" aria-label="‹">‹</button><b>${esc(M[mo - 1])} ${y}</b><button class="btn g sm" data-stm="1" aria-label="›">›</button></div>
     <div class="stc">${cells}</div>
     <div class="stleg"><span class="l-og">Огледко</span><span class="l-bk">Booking</span><span class="l-ab">Airbnb</span><span class="l-cl">${T('затворено')}</span><span class="l-co">${T('освобождаване')}</span></div>
     <div class="s" style="margin-top:6px">${T('Натиснете ден или два дни за период: цена, затваряне или ръчна бронь.')}</div></div>`;
  }
  function panel(p, st) {
    if (S.open) { const b = S.bk.find(x => x.id === S.open); if (!b) { S.open = null; return '' } return bookingCard(b, st) }
    if (!S.a) return '';
    const [a, b0] = S.b ? (S.a <= S.b ? [S.a, S.b] : [S.b, S.a]) : [S.a, S.a], b = add(b0, 1), n = nights(a, b);
    const busy = (() => { for (let d = a; d < b; d = add(d, 1)) if (bookingOn(p.id, d)) return true; return false })();
    const ttl = n === 1 ? fmtD(a) : `${fmtD(a)} – ${fmtD(b0)}`;
    const tabs = `<div class="seg" style="margin:10px 0">${[['price', 'Цена'], ['close', 'Затвори дни'], ['book', 'Ръчна бронь']].map(([k, l]) => `<button class="${S.mode === k ? 'on' : ''}" data-stmode="${k}">${T(l)}</button>`).join('')}</div>`;
    let body = '';
    if (S.mode === 'price') {
      const cur = [...new Set([...Array(n)].map((_, i) => Math.round(price(st, p.id, add(a, i)))))].sort((x, y) => x - y);
      body = `<div class="stf"><label>${T('Цена за нощ, €')}<input id="st_dp" inputmode="decimal" placeholder="${cur[0] || ''}"></label></div><div class="s">${T('Сега')}: €${cur.length > 1 ? cur[0] + '–' + cur[cur.length - 1] : cur[0]}</div>
       <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn p sm" data-stsetp>${T('Запази цената')}</button><button class="btn s sm" data-stresetp>${T('Върни обичайната')}</button></div>`;
    } else if (S.mode === 'close') {
      const allC = [...Array(n)].every((_, i) => (S.days[p.id + '|' + add(a, i)] || {}).closed);
      body = `<div class="s">${T('Затворените дни не се дават за бронь и се затварят и в Booking и Airbnb, ако са свързани.')}</div><button class="btn ${allC ? 's' : 'p'} sm" style="margin-top:10px" data-stclosed="${allC ? 0 : 1}">${T(allC ? 'Отвори дните' : 'Затвори дните')}</button>`;
    } else {
      const out = n === 1 ? b : b0, nn = nights(a, out), q = quote(st, p.id, a, out);
      let bb = false; for (let d = a; d < out; d = add(d, 1)) if (bookingOn(p.id, d)) bb = true;
      body = bb ? `<div class="s" style="color:var(--danger);font-weight:700">${T('В този период вече има бронь.')}</div>` :
        `<div class="s">${T('Изберете деня на настаняване и деня на напускане.')} ${esc(fmtD(a))} – ${esc(fmtD(n === 1 ? b : b0))} · ${nn} ${T(nn === 1 ? 'нощ' : 'нощи')}</div>
        ${st.min_nights && nn < st.min_nights ? `<div class="s" style="color:var(--warn);font-weight:700">${T('По-малко от минимума')}: ${st.min_nights}</div>` : ''}
        <div class="stf"><label>${T('Гост')}<input id="st_gn" maxlength="80"></label><label>${T('Телефон')}<input id="st_gp" type="tel" maxlength="30"></label><label>${T('Гости')}<input id="st_gc" inputmode="numeric" value="2"></label><label>${T('Сума, €')}<input id="st_gt" inputmode="decimal" value="${q}"></label></div>
        <div class="seg" id="st_gpaid" style="margin-top:8px">${['no', 'part', 'full'].map((k, i) => `<button class="${i === 0 ? 'on' : ''}" data-v="${k}">${T(PAID[k])}</button>`).join('')}</div>
        <button class="btn p sm" style="margin-top:10px" data-stbook>${T('Запази бронята')}</button>`;
    }
    return `<div class="card stpan"><div class="bar2" style="margin:0"><b style="flex:1;font-size:16px">${esc(ttl)}</b><button class="btn g sm" data-stclear aria-label="${esc(T('Затвори'))}">✕</button></div><div class="s">${n} ${T(n === 1 ? 'ден' : 'дни')}${busy && S.mode !== 'book' ? ' · ' + T('има бронь') : ''}</div>${tabs}${body}</div>`;
  }
  function upcoming(p, st) {
    const t = today(), L = S.bk.filter(x => x.property_id === p.id && x.status === 'confirmed' && x.check_out >= t).slice(0, 6);
    const row = b => `<button class="strow" data-stbk="${b.id}"><span class="sav s-${b.source}">${esc((b.guest_name || SRC[b.source]).slice(0, 1).toUpperCase())}</span><span style="flex:1;min-width:0"><b>${esc(b.guest_name || SRC[b.source])} · ${esc(fmtD(b.check_in))}–${esc(fmtD(b.check_out))}</b><small>${nights(b.check_in, b.check_out)} ${T('нощи')}${b.total ? ' · ' + esc(fmtEur(b.total)) : ''} · ${esc(T(SRC[b.source]))}</small></span><span class="tag ${b.paid === 'full' ? 'ok' : b.paid === 'ext' ? 'l' : 'w'}">${esc(T(b.paid === 'ext' ? SRC[b.source] : PAID[b.paid]))}</span></button>`;
    return `<div class="card"><b>${T('Предстоящи брони')}</b>${L.length ? L.map(row).join('') : `<div class="s" style="margin-top:6px">${T('Още няма брони. Добавете ръчна бронь от календара или свържете Booking и Airbnb.')}</div>`}</div>`;
  }
  function rules(p, st) {
    const z = st.seasons || [];
    return `<details class="card stdet" ${S.det ? 'open' : ''}><summary><span class="stmore">${T('Промени')} ›</span><b>${T('Цени и правила')}</b><span class="s">${st.base_price ? esc(fmtEur(st.base_price)) : '—'} · ${T('мин.')} ${st.min_nights} ${T('нощи')} · ${esc(st.checkin)}/${esc(st.checkout)}</span></summary>
     <div class="stf"><label>${T('Обичайна цена, €')}<input id="sr_base" inputmode="decimal" value="${st.base_price ?? ''}"></label><label>${T('Петък и събота, + €')}<input id="sr_we" inputmode="decimal" value="${st.weekend_add || ''}"></label>
      <label>${T('Минимум нощи')}<input id="sr_min" inputmode="numeric" value="${st.min_nights}"></label><label>${T('Гости до')}<input id="sr_g" inputmode="numeric" value="${st.max_guests ?? ''}"></label>
      <label>${T('Настаняване')}<input id="sr_in" type="time" value="${esc(st.checkin)}"></label><label>${T('Напускане')}<input id="sr_out" type="time" value="${esc(st.checkout)}"></label>
      <label>${T('Отстъпка от … нощи')}<input id="sr_lf" inputmode="numeric" value="${st.long_from ?? ''}" placeholder="7"></label><label>${T('Отстъпка, %')}<input id="sr_lp" inputmode="decimal" value="${st.long_pct ?? ''}" placeholder="10"></label>
      <label>${T('Почистване, €')}<input id="sr_cf" inputmode="decimal" value="${st.cleaning_fee ?? ''}"></label></div>
     <b style="display:block;margin-top:12px">${T('Сезони')}</b><div class="s">${T('Дати в годината, ДД.ММ. Цената на сезона замества обичайната.')}</div>
     <div id="sr_z">${z.map(zr).join('')}</div><button class="btn g sm" data-stzadd>+ ${T('Сезон')}</button>
     <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn p sm" data-stsave>${T('Запази')}</button><button class="btn s sm" data-sten="${st.enabled ? 0 : 1}">${T(st.enabled ? 'Спри нощувките' : 'Включи нощувките')}</button></div></details>`;
  }
  const dm = s => s ? s.slice(3, 5) + '.' + s.slice(0, 2) : '';
  const zr = z => `<div class="stz"><input data-z="name" maxlength="30" placeholder="${esc(T('Лято'))}" value="${esc(z.name || '')}"><input data-z="from" placeholder="01.06" value="${dm(z.from)}" maxlength="5"><input data-z="to" placeholder="30.09" value="${dm(z.to)}" maxlength="5"><input data-z="price" inputmode="decimal" placeholder="€" value="${z.price ?? ''}"><button class="btn g sm" data-stzdel aria-label="✕">✕</button></div>`;
  function sync(p, st) {
    const sw = (k, on) => `<button class="stsw ${on ? 'on' : ''}" data-stsw="${k}" role="switch" aria-checked="${on}"></button>`;
    const ch = (k, lg, name, hint, on, link) => `<div class="stch"><div class="hd2"><span class="lg ${lg}">${lg === 'bk' ? 'B.' : 'A'}</span><span style="flex:1;min-width:0"><b>${name}</b><small>${T(hint)}</small></span>${sw(k, on)}</div>
      ${on ? `<label class="stl">${T('Връзка към календара от')} ${name} (iCal)<input id="sy_${k}" type="url" placeholder="https://…" value="${esc(link || '')}"></label>
       <div class="s">${T(k === 'booking' ? 'В Booking: Extranet → Цени и наличност → Синхронизиране на календари. Копирайте връзката за износ тук, а нашата връзка поставете там.' : 'В Airbnb: Обяви → Наличност → Свързване на календари. Копирайте връзката на Airbnb тук, а нашата връзка поставете там.')}</div>` : ''}</div>`;
    const any = st.sync_booking || st.sync_airbnb;
    return `<div class="card"><b>${T('Къде ви резервират')}</b><div class="s">${T('Бронь от всяко място затваря дните навсякъде. Двойни брони няма.')}</div>
     <div class="stch"><div class="hd2"><span class="lg og">О</span><span style="flex:1;min-width:0"><b>Огледко</b><small>${T('вашата страница за брони · комисиона 3%')}</small></span><span class="tag ok">${T('вкл.')}</span></div></div>
     ${ch('booking', 'bk', 'Booking.com', 'комисиона на Booking ~15%', st.sync_booking, st.ical_booking)}
     ${ch('airbnb', 'ab', 'Airbnb', 'комисиона на Airbnb ~15%', st.sync_airbnb, st.ical_airbnb)}
     ${any ? `<label class="stl">${T('Нашата връзка за Booking и Airbnb')}<div style="display:flex;gap:6px"><input readonly value="${esc(icalUrl(st))}" id="sy_our"><button class="btn s sm" data-stcopy>${T('Копирай')}</button></div></label>
      <div style="display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap"><button class="btn p sm" data-stsync>${T('Запази и синхронизирай')}</button><span class="s">${st.synced_at ? T('Последно') + ': ' + esc(new Date(st.synced_at).toLocaleString(OG_LOC, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) : ''}${st.sync_error ? ' · <b style="color:var(--danger)">' + esc(st.sync_error) + '</b>' : ''}</span></div>
      <div class="s" style="margin-top:6px">${T('Обновява се само на всеки 30 минути.')}</div>` : ''}
     <div class="stch"><div class="hd2"><span class="lg rd">Р</span><span style="flex:1;min-width:0"><b>${T('Рада отговаря на гостите')}</b><small>${T('знае свободните дати и цените')}</small></span>${sw('rada', st.rada_guests)}</div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><span class="tag ok">${T('Сайт и Telegram')}</span><span class="tag w">WhatsApp · ${T('скоро')}</span></div></div>
     <div class="stnote">${T('Брони през Огледко ви струват 3% вместо около 15%. Booking може да остане за нови гости, а на редовните гости давайте връзката на Огледко.')}</div></div>`;
  }

  // ---------- block 2: payment ----------
  const CANCEL = { flex: [1, 'Гъвкави'], moderate: [5, 'Умерени'], strict: [14, 'Строги'] };
  const PMODE = { full: 'Цялата сума предварително', prepay: 'Капаро', arrival: 'При настаняване' };
  const METH = { cash: 'В брой', bank: 'Банков превод', card: 'Карта', other: 'Друго' };
  const own = b => b.source === 'ogledko' || b.source === 'manual';
  const prepayOf = (st, b) => st.pay_mode === 'full' ? Number(b.total || 0) : st.pay_mode === 'arrival' ? 0 : Math.round(Number(b.total || 0) * (st.prepay_pct || 0) / 100);
  const balanceDue = (st, b) => add(b.check_in, -(st.balance_days || 0));
  const left = b => Math.max(0, Number(b.total || 0) - Number(b.paid_amount || 0));
  function refundOf(st, b) { // what goes back to the guest if the owner cancels for the guest today
    const paid = Number(b.paid_amount || 0), days = nights(today(), b.check_in), [free] = CANCEL[st.cancel_policy] || CANCEL.moderate;
    if (days >= free) return paid;
    if (st.cancel_policy === 'strict') return 0;
    if (st.cancel_policy === 'flex') return Math.max(0, paid - Math.round(Number(b.total || 0) / Math.max(1, nights(b.check_in, b.check_out))));
    return Math.max(0, paid - prepayOf(st, b));
  }
  function policyText(st, L) {
    const [d] = CANCEL[st.cancel_policy] || CANCEL.moderate;
    const t = {
      bg: { flex: `Безплатен отказ до ${d} ден преди настаняване. По-късно се задържа цената на първата нощ.`, moderate: `Безплатен отказ до ${d} дни преди настаняване. По-късно капарото не се връща.`, strict: `Безплатен отказ до ${d} дни преди настаняване. По-късно платената сума не се връща.` },
      ru: { flex: `Бесплатная отмена за ${d} день до заезда. Позже удерживается цена первой ночи.`, moderate: `Бесплатная отмена за ${d} дней до заезда. Позже предоплата не возвращается.`, strict: `Бесплатная отмена за ${d} дней до заезда. Позже оплаченная сумма не возвращается.` },
      en: { flex: `Free cancellation up to ${d} day before arrival. Later, the first night is charged.`, moderate: `Free cancellation up to ${d} days before arrival. Later, the prepayment is not refunded.`, strict: `Free cancellation up to ${d} days before arrival. Later, the amount paid is not refunded.` } };
    return t[L][st.cancel_policy] || t[L].moderate;
  }
  const gUrl = b => location.origin + '/g/' + b.guest_token;
  const gLine = (st, b, L) => !b.guest_token || st.guest_data_req === false ? '' : L === 'ru' ? `\nДля регистрации по закону заполните данные гостей (адрес и код сейфа появятся после этого): ${gUrl(b)}` : L === 'en' ? `\nPlease fill in the guest details required by law (the address and key box code show after that): ${gUrl(b)}` : `\nПо закон попълнете данните на гостите (адресът и кодът на сейфа се показват след това): ${gUrl(b)}`;
  function guestMsg(st, b, L) {
    const p = D.props.find(x => x.id === b.property_id) || {}, rest = left(b), pre = Math.max(0, prepayOf(st, b) - Number(b.paid_amount || 0));
    const due = pre > 0 ? pre : rest, when = pre > 0 ? null : st.balance_days ? balanceDue(st, b) : 'arr';
    const d = s => new Date(s + 'T00:00:00Z').toLocaleDateString(L === 'bg' ? 'bg-BG' : L === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    const how = st.pay_note ? '\n' + st.pay_note : st.payout_iban ? `\nIBAN: ${st.payout_iban}${st.payout_name ? ' (' + st.payout_name + ')' : ''}` : '';
    const nm = b.guest_name ? ', ' + b.guest_name.split(' ')[0] : '', P = ptitle(p) + (p.city ? ', ' + OWN_CITY(p.city) : '');
    if (L === 'ru') return `Здравствуйте${nm}! Ваша бронь: ${P}, ${d(b.check_in)} – ${d(b.check_out)}, сумма €${Math.round(b.total || 0)}.` + (due > 0 ? ` ${pre > 0 ? 'Предоплата' : 'Остаток'}: €${due}${when === 'arr' ? ', при заезде' : when ? ', до ' + d(when) : ''}.${how}` : ' Всё оплачено, спасибо!') + `\nЗаезд с ${st.checkin}, выезд до ${st.checkout}.` + gLine(st, b, 'ru');
    if (L === 'en') return `Hello${nm}! Your booking: ${P}, ${d(b.check_in)} – ${d(b.check_out)}, total €${Math.round(b.total || 0)}.` + (due > 0 ? ` ${pre > 0 ? 'Deposit' : 'Balance'}: €${due}${when === 'arr' ? ', on arrival' : when ? ', by ' + d(when) : ''}.${how}` : ' Everything is paid, thank you!') + `\nCheck-in from ${st.checkin}, check-out by ${st.checkout}.` + gLine(st, b, 'en');
    return `Здравейте${nm}! Вашата резервация: ${P}, ${d(b.check_in)} – ${d(b.check_out)}, сума €${Math.round(b.total || 0)}.` + (due > 0 ? ` ${pre > 0 ? 'Капаро' : 'Остатък'}: €${due}${when === 'arr' ? ', при настаняване' : when ? ', до ' + d(when) : ''}.${how}` : ' Всичко е платено, благодарим!') + `\nНастаняване от ${st.checkin}, напускане до ${st.checkout}.` + gLine(st, b, 'bg');
  }
  const phoneDigits = s => String(s || '').replace(/[^\d+]/g, '').replace(/^00/, '+').replace(/^0(?=8)/, '+359').replace(/^\+/, '');
  function bookingCard(b, st) {
    const n = nights(b.check_in, b.check_out), ext = !own(b), L = S.mlang || (OG_LANG === 'ru' ? 'ru' : OG_LANG === 'en' ? 'en' : 'bg');
    const head = `<div class="bar2" style="margin:0"><b style="flex:1;font-size:16px">${esc(b.guest_name || SRC[b.source])}</b><span class="tag ${b.status === 'cancelled' ? 'k' : ext ? 'l' : 'ok'}">${esc(T(b.status === 'cancelled' ? 'Отказана' : SRC[b.source]))}</span></div>
       <div class="s" style="margin:4px 0 10px">${esc(fmtD(b.check_in))} – ${esc(fmtD(b.check_out))} · ${n} ${T(n === 1 ? 'нощ' : 'нощи')}${b.guests ? ' · ' + b.guests + ' ' + T('гости') : ''}</div>
       ${b.guest_phone ? `<div class="s">${T('Телефон')}: <a href="tel:${esc(b.guest_phone)}">${esc(b.guest_phone)}</a></div>` : ''}${b.note ? `<div class="s">${esc(b.note)}</div>` : ''}`;
    if (ext) return `<div class="card stpan">${head}<div class="s" style="margin-top:8px">${T('Бронята идва от')} ${esc(SRC[b.source])}. ${T('Промени и отказ се правят там, тук се обновява сама.')} ${T('Гостът плаща там, парите идват от')} ${esc(SRC[b.source])}.</div><button class="btn g sm" style="margin-top:10px" data-stclose>${T('Затвори')}</button></div>`;
    if (b.status === 'cancelled') return `<div class="card stpan">${head}<div class="s">${T('Отказана')}${b.cancelled_at ? ' ' + esc(new Date(b.cancelled_at).toLocaleDateString(OG_LOC)) : ''}${b.refund_eur != null ? ' · ' + T('върнато') + ' ' + esc(fmtEur(b.refund_eur)) : ''}</div><button class="btn g sm" style="margin-top:10px" data-stclose>${T('Затвори')}</button></div>`;
    const tot = Number(b.total || 0), paid = Number(b.paid_amount || 0), pre = prepayOf(st, b), rest = left(b);
    const due = paid < pre ? [pre - paid, T('Капаро'), T('сега')] : rest > 0 ? [rest, T('Остатък'), st.balance_days ? T('до') + ' ' + fmtD(balanceDue(st, b)) : T('при настаняване')] : null;
    const pct = tot ? Math.min(100, Math.round(paid / tot * 100)) : 0;
    const msg = guestMsg(st, b, L), ph = phoneDigits(b.guest_phone);
    return `<div class="card stpan">${head}
      <div class="stpay"><div class="kv2"><span>${T('Сума')}</span><b>${esc(fmtEur(tot))}</b><span>${T('Платено')}</span><b>${esc(fmtEur(paid))}</b><span>${T('Остава')}</span><b>${esc(fmtEur(rest))}</b></div>
       <div class="stbar"><i style="width:${pct}%"></i></div>
       ${due ? `<div class="s" style="margin-top:6px"><b>${due[1]}: ${esc(fmtEur(due[0]))}</b> · ${esc(due[2])}</div>` : `<div class="s" style="margin-top:6px;color:var(--ok);font-weight:800">${T('Всичко е платено')}</div>`}</div>
      <div class="stf"><label>${T('Сума на бронята, €')}<input id="sp_tot" inputmode="decimal" value="${tot || ''}"></label><label>${T('Платено, €')}<input id="sp_paid" inputmode="decimal" value="${paid || ''}"></label>
       <label>${T('Как плати')}<select id="sp_m"><option value="">—</option>${Object.entries(METH).map(([k, l]) => `<option value="${k}" ${b.pay_method === k ? 'selected' : ''}>${esc(T(l))}</option>`).join('')}</select></label></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${pre > paid && pre < tot ? `<button class="btn s sm" data-stpq="${pre}">${T('Капаро')} ${esc(fmtEur(pre))}</button>` : ''}${rest > 0 ? `<button class="btn s sm" data-stpq="${tot}">${T('Цялата сума')}</button>` : ''}<button class="btn p sm" data-stpsave>${T('Запази плащането')}</button></div>
      ${st.deposit_eur ? `<div class="stch"><b>${T('Депозит')} ${esc(fmtEur(st.deposit_eur))}</b><div class="seg" style="margin-top:6px">${[['none', 'Няма'], ['held', 'Взет'], ['returned', 'Върнат'], ['kept', 'Задържан']].map(([k, l]) => `<button class="${b.deposit_state === k ? 'on' : ''}" data-stdep="${k}">${T(l)}</button>`).join('')}</div></div>` : ''}
      <div class="stch"><div class="hd2"><b style="flex:1">${T('Съобщение до госта')}</b><span class="seg sm">${['bg', 'ru', 'en'].map(k => `<button class="${L === k ? 'on' : ''}" data-stml="${k}">${k.toUpperCase()}</button>`).join('')}</span></div>
       <textarea id="sp_msg" rows="7">${esc(msg)}</textarea>
       <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${ph ? `<a class="btn s sm" target="_blank" rel="noopener" href="https://wa.me/${esc(ph)}?text=${encodeURIComponent(msg)}" data-strem>WhatsApp</a><a class="btn s sm" href="viber://chat?number=%2B${esc(ph)}" data-strem>Viber</a>` : ''}<button class="btn s sm" data-stmcopy>${T('Копирай')}</button><button class="btn s sm" data-stprint>${T('Потвърждение PDF')}</button></div>
       ${b.reminded_at ? `<div class="s" style="margin-top:6px">${T('Напомнено')}: ${esc(new Date(b.reminded_at).toLocaleString(OG_LOC, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}</div>` : ''}</div>
      <div class="s" style="margin-top:10px">${T('Онлайн плащане с карта')} <span class="tag w">${T('скоро')}</span> · ${T('парите отиват направо по вашата сметка, Огледко задържа 3%')}</div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn s sm" data-stcancel>${T('Откажи бронята')}</button><button class="btn g sm" data-stclose>${T('Затвори')}</button></div></div>`;
  }
  function bkList(p, st) {
    const t = today(), all = S.bk.filter(x => x.property_id === p.id);
    const F = { next: x => x.status === 'confirmed' && x.check_in > t, now: x => x.status === 'confirmed' && x.check_in <= t && x.check_out >= t, past: x => x.status === 'confirmed' && x.check_out < t, unpaid: x => x.status === 'confirmed' && own(x) && left(x) > 0 && x.check_out >= t, cancel: x => x.status === 'cancelled' };
    const L = all.filter(F[S.f] || F.next).sort((a, b) => S.f === 'past' || S.f === 'cancel' ? (a.check_in < b.check_in ? 1 : -1) : (a.check_in < b.check_in ? -1 : 1));
    const cnt = k => all.filter(F[k]).length;
    const row = b => { const r = own(b) ? left(b) : 0;
      return `<button class="strow ${S.open === b.id ? 'on' : ''}" data-stbk="${b.id}"><span class="sav s-${b.source}">${esc((b.guest_name || SRC[b.source]).slice(0, 1).toUpperCase())}</span><span style="flex:1;min-width:0"><b>${esc(b.guest_name || SRC[b.source])} · ${esc(fmtD(b.check_in))}–${esc(fmtD(b.check_out))}</b><small>${nights(b.check_in, b.check_out)} ${T('нощи')}${b.total ? ' · ' + esc(fmtEur(b.total)) : ''} · ${esc(T(SRC[b.source]))}${r > 0 ? ' · ' + T('остава') + ' ' + esc(fmtEur(r)) : ''}</small></span><span class="tag ${b.status === 'cancelled' ? 'k' : b.paid === 'full' ? 'ok' : b.paid === 'ext' ? 'l' : 'w'}">${esc(T(b.status === 'cancelled' ? 'Отказана' : b.paid === 'ext' ? SRC[b.source] : PAID[b.paid]))}</span></button>` };
    return `<div class="card"><div class="stchips">${[['next', 'Предстоящи'], ['now', 'Сега'], ['unpaid', 'Неплатени'], ['past', 'Минали'], ['cancel', 'Отказани']].map(([k, l]) => `<button class="${S.f === k ? 'on' : ''}" data-stf="${k}">${T(l)} <em>${cnt(k)}</em></button>`).join('')}</div>
     ${L.length ? L.map(row).join('') : `<div class="s" style="margin-top:10px">${T('Няма брони тук.')}</div>`}
     <div class="s" style="margin-top:10px">${T('Нова бронь: в „Календар“ натиснете деня на настаняване и деня на напускане.')}</div></div>`;
  }
  function money(p, st) {
    const ym = S.ym || today().slice(0, 7), [y, mo] = ym.split('-').map(Number), M = MON();
    const inM = b => b.status === 'confirmed' && b.check_in.slice(0, 7) === ym;
    const L = S.bk.filter(x => x.property_id === p.id && inM(x)), O = L.filter(own), X = L.filter(b => !own(b));
    const sum = (a, f) => a.reduce((s, b) => s + Number(f(b) || 0), 0);
    const tot = sum(O, b => b.total), paid = sum(O, b => b.paid_amount), wait = tot - paid, og = sum(L.filter(b => b.source === 'ogledko'), b => b.total);
    const ex = Math.round(tot * 0.15), ours = Math.round(tot * 0.03);
    const pending = S.bk.filter(b => b.property_id === p.id && b.status === 'confirmed' && own(b) && left(b) > 0 && b.check_out >= today()).sort((a, b) => a.check_in < b.check_in ? -1 : 1).slice(0, 6);
    return `<div class="stgrid"><div>
      <div class="card"><div class="stmh" style="margin-top:0"><button class="btn g sm" data-stm="-1" aria-label="‹">‹</button><b>${esc(M[mo - 1])} ${y}</b><button class="btn g sm" data-stm="1" aria-label="›">›</button></div>
       <div class="stbig"><span class="s">${T('Получено')}</span><b>${esc(fmtEur(Math.round(paid)))}</b></div>
       <div class="kv2"><span>${T('Брони през Огледко и ръчни')}</span><b>${esc(fmtEur(Math.round(tot)))}</b><span>${T('Очаква се още')}</span><b>${esc(fmtEur(Math.round(wait)))}</b><span>${T('Брони от Booking и Airbnb')}</span><b>${X.length}</b>${(() => { const C = S.cls.filter(c => c.property_id === p.id && c.status === 'done' && c.day.slice(0, 7) === ym), f = C.reduce((s, c) => s + Number(c.fee || 0), 0); return C.length ? `<span>${T('Почистване')} (${C.length})</span><b>−${esc(fmtEur(f))}</b>` : '' })()}<span>${T('Комисиона Огледко 3%')} <span class="tag w">${T('скоро')}</span></span><b>${og ? esc(fmtEur(Math.round(og * 0.03))) : '€0'}</b></div>
       <div class="s" style="margin-top:8px">${T('Комисионата се удържа само при онлайн плащане през Огледко. Докато то не е включено, не плащате нищо.')}</div></div>
      <div class="card"><b>${T('Колко спестявате')}</b><div class="stcmp" style="max-width:none"><div class="us"><span class="s">Огледко 3%</span><b>${esc(fmtEur(ours))}</b>${T('от')} ${esc(fmtEur(Math.round(tot)))}</div><div><span class="s">Booking / Airbnb ~15%</span><b>${esc(fmtEur(ex))}</b>${T('от')} ${esc(fmtEur(Math.round(tot)))}</div></div>
       <div class="s">${T('Разлика за месеца')}: <b style="color:var(--ok)">${esc(fmtEur(ex - ours))}</b></div></div>
     </div><div>
      <div class="card"><b>${T('Чакат плащане')}</b>${pending.length ? pending.map(b => `<button class="strow" data-stbk2="${b.id}"><span class="sav s-${b.source}">${esc((b.guest_name || '?').slice(0, 1).toUpperCase())}</span><span style="flex:1;min-width:0"><b>${esc(b.guest_name || SRC[b.source])} · ${esc(fmtD(b.check_in))}</b><small>${T('остава')} ${esc(fmtEur(left(b)))} ${T('от')} ${esc(fmtEur(b.total))}</small></span><span class="tag w">${esc(T(PAID[b.paid]))}</span></button>`).join('') : `<div class="s" style="margin-top:6px">${T('Всичко е платено.')}</div>`}</div>
      <div class="card"><div class="hd2" style="display:flex;gap:8px;align-items:center"><b style="flex:1">${T('Онлайн плащане с карта')}</b><span class="tag w">${T('скоро')}</span></div>
       <div class="s" style="margin-top:6px">${T('Гостът плаща с карта на страницата за бронь. Парите отиват направо по вашата сметка, Огледко задържа 3% автоматично и не държи вашите пари.')}</div>
       <div class="stf"><label>${T('Титуляр на сметката')}<input id="sp_pn" maxlength="80" value="${esc(st.payout_name || '')}"></label><label style="grid-column:1/-1">IBAN<input id="sp_iban" maxlength="34" placeholder="BG80 BNBG 9661 1020 3456 78" value="${esc(st.payout_iban || '')}"></label></div>
       <button class="btn p sm" style="margin-top:10px" data-stiban>${T('Запази сметката')}</button>
       <div class="s" style="margin-top:6px">${T('Докато онлайн плащането не е включено, IBAN се показва на госта в съобщението за плащане.')}</div></div>
     </div></div>`;
  }
  function terms(p, st) {
    const seg = (id, cur, opts) => `<div class="seg" id="${id}">${opts.map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" data-v="${k}">${T(l)}</button>`).join('')}</div>`;
    return `<div class="stgrid"><div>
      <div class="card"><b>${T('Плащане')}</b><div class="s" style="margin:4px 0 8px">${T('Условията влизат в съобщението и в потвърждението до госта.')}</div>
       ${seg('tm_mode', st.pay_mode, Object.entries(PMODE))}
       <div class="stf"><label>${T('Капаро, %')}<input id="tm_pct" inputmode="numeric" value="${st.prepay_pct}"></label><label>${T('Остатъкът — дни преди настаняване')}<input id="tm_bd" inputmode="numeric" value="${st.balance_days || 0}"></label></div>
       <div class="s">${T('0 дни = остатъкът се плаща при настаняване.')}</div></div>
      <div class="card"><b>${T('Депозит за щети')}</b><div class="s" style="margin:4px 0 8px">${T('Връща се след напускане, ако всичко е наред. Празно = без депозит.')}</div>
       <div class="stf"><label>${T('Депозит, €')}<input id="tm_dep" inputmode="decimal" value="${st.deposit_eur ?? ''}" placeholder="100"></label></div></div>
     </div><div>
      <div class="card"><b>${T('Отказ')}</b>${seg('tm_cp', st.cancel_policy, [['flex', 'Гъвкави'], ['moderate', 'Умерени'], ['strict', 'Строги']])}
       <div class="s" style="margin-top:8px" id="tm_cpt">${esc(policyText(st, OG_LANG === 'ru' ? 'ru' : OG_LANG === 'en' ? 'en' : 'bg'))}</div></div>
      <div class="card"><b>${T('Как да платят гостите сега')}</b><div class="s" style="margin:4px 0 8px">${T('Например: банков превод, Revolut, в брой при настаняване. Влиза в съобщението до госта.')}</div>
       <textarea id="tm_note" rows="3" maxlength="400">${esc(st.pay_note || '')}</textarea></div>
      <button class="btn p" data-stterms>${T('Запази условията')}</button>
     </div></div>`;
  }
  function printConfirm(b, st, L) {
    const p = D.props.find(x => x.id === b.property_id) || {}, d = s => new Date(s + 'T00:00:00Z').toLocaleDateString(L === 'bg' ? 'bg-BG' : L === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const W = { bg: ['Потвърждение на резервация', 'Обект', 'Гост', 'Настаняване', 'Напускане', 'Нощи', 'Гости', 'Сума', 'Платено', 'Остава', 'Условия за отказ', 'Домакин', 'Как да платите', 'Депозит'], ru: ['Подтверждение брони', 'Объект', 'Гость', 'Заезд', 'Выезд', 'Ночей', 'Гостей', 'Сумма', 'Оплачено', 'Остаток', 'Условия отмены', 'Хозяин', 'Как оплатить', 'Залог'], en: ['Booking confirmation', 'Property', 'Guest', 'Check-in', 'Check-out', 'Nights', 'Guests', 'Total', 'Paid', 'Balance', 'Cancellation', 'Host', 'How to pay', 'Security deposit'] }[L];
    const r = (k, v) => v == null || v === '' ? '' : `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`;
    const how = st.pay_note || (st.payout_iban ? 'IBAN ' + st.payout_iban + (st.payout_name ? ', ' + st.payout_name : '') : '');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(W[0])}</title><style>body{font:15px/1.5 Arial,sans-serif;color:#1d1a16;max-width:640px;margin:32px auto;padding:0 20px}h1{font-size:22px;margin:0 0 4px}.n{color:#c8102e;font-weight:700;letter-spacing:.04em}table{width:100%;border-collapse:collapse;margin:18px 0}th{text-align:left;color:#6b6258;font-weight:600;width:42%;padding:7px 0;border-bottom:1px solid #eee;vertical-align:top}td{padding:7px 0;border-bottom:1px solid #eee;font-weight:600}.f{font-size:12px;color:#8a8178;margin-top:24px}</style></head><body>
     <div class="n">${L === 'en' ? 'OGLEDKO' : 'ОГЛЕДКО'}</div><h1>${esc(W[0])}</h1><div>№ ${esc(String(b.id).slice(0, 8).toUpperCase())} · ${esc(new Date().toLocaleDateString(L === 'bg' ? 'bg-BG' : L === 'ru' ? 'ru-RU' : 'en-GB'))}</div>
     <table>${r(W[1], ptitle(p) + (p.city ? ', ' + OWN_CITY(p.city) : ''))}${r(W[2], b.guest_name)}${r(W[3], d(b.check_in) + ', ' + st.checkin)}${r(W[4], d(b.check_out) + ', ' + st.checkout)}${r(W[5], nights(b.check_in, b.check_out))}${r(W[6], b.guests)}
      ${r(W[7], '€' + Math.round(b.total || 0))}${r(W[8], '€' + Math.round(b.paid_amount || 0))}${r(W[9], '€' + left(b))}${st.deposit_eur ? r(W[13], '€' + Math.round(st.deposit_eur)) : ''}${left(b) > 0 ? r(W[12], how) : ''}${r(W[10], policyText(st, L))}${r(W[11], prof.full_name + (prof.phone ? ', ' + prof.phone : ''))}</table>
     <div class="f">ogledko.app</div><script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`;
    const w = open('', '_blank'); if (!w) { toast(T('Разрешете изскачащите прозорци')); return } w.document.write(html); w.document.close();
  }

  async function markReminded() { if (RO()) return; const b = S.bk.find(x => x.id === S.open); if (!b) return; const r = await sb.from('stay_bookings').update({ reminded_at: new Date().toISOString() }).eq('id', b.id).select().single(); if (!r.error && r.data) Object.assign(b, r.data) }
  // ---------- block 3: cleaning ----------
  const CST = { planned: ['Планирано', 'w'], sent: ['Изпратено', 'l'], done: ['Готово', 'ok'], cancelled: ['Отменено', 'k'] };
  const DEF_ITEMS = { linen: 'Спално бельо и кърпи сменени', kitchen: 'Кухня и съдове', bath: 'Баня', supplies: 'Консумативи', room: 'Общ вид на стаята' };
  const cleanUrl = c => location.origin + '/u/' + c.token;
  const cleanerOf = c => S.clr.find(x => x.id === c.cleaner_id);
  const nextIn = c => S.bk.filter(b => b.property_id === c.property_id && b.status === 'confirmed' && b.check_in >= c.day).sort((a, b) => a.check_in < b.check_in ? -1 : 1)[0];
  const prevOut = c => c.booking_id ? S.bk.find(b => b.id === c.booking_id) : null;
  const photoN = c => Object.values(c.checks || {}).reduce((n, v) => n + ((v && v.photos) || []).length, 0);
  const itemT = it => DEF_ITEMS[it.k] === it.t ? T(it.t) : it.t;
  function cleanWhen(c, st) {
    const nx = nextIn(c), same = nx && nx.check_in === c.day;
    return `${fmtD(c.day)}, ${esc(st.checkout)}${same ? '–' + esc(st.checkin) : ''}`;
  }
  function cleanSub(c, st) {
    const pv = prevOut(c), nx = nextIn(c), nm = b => b ? esc(b.guest_name ? b.guest_name.split(' ')[0] : SRC[b.source]) : '';
    const a = pv ? T('напуска') + ' ' + nm(pv) : T('без бронь');
    const b = nx ? (nx.check_in === c.day ? T('настаняване') + ' ' + nm(nx) + ' ' + T('в') + ' ' + esc(st.checkin) : T('следващ гост') + ' ' + esc(fmtD(nx.check_in))) : T('няма следващ гост');
    return a + ' → ' + b;
  }
  function cleanMsg(c, st, L) {
    const p = D.props.find(x => x.id === c.property_id) || {}, cr = cleanerOf(c), nx = nextIn(c), same = nx && nx.check_in === c.day;
    const d = new Date(c.day + 'T00:00:00Z').toLocaleDateString(L === 'bg' ? 'bg-BG' : L === 'ru' ? 'ru-RU' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
    const nm = cr ? ', ' + cr.name.split(' ')[0] : '', P = ptitle(p) + (p.city ? ', ' + OWN_CITY(p.city) : ''), u = cleanUrl(c);
    if (L === 'ru') return `Здравствуйте${nm}! Уборка: ${P}, ${d}, с ${st.checkout}${same ? ' до ' + st.checkin + ' (заезд гостей)' : ''}.\nОтметьте пункты и сделайте фото по ссылке: ${u}`;
    if (L === 'en') return `Hello${nm}! Cleaning: ${P}, ${d}, from ${st.checkout}${same ? ' until ' + st.checkin + ' (guests arrive)' : ''}.\nTick the checklist and add photos here: ${u}`;
    return `Здравей${nm}! Почистване: ${P}, ${d}, от ${st.checkout}${same ? ' до ' + st.checkin + ' (идват гости)' : ''}.\nОтбележи точките и снимай тук: ${u}`;
  }
  function clean(p, st) {
    const t = today(), L = S.cls.filter(c => c.property_id === p.id);
    const up = L.filter(c => c.status !== 'cancelled' && c.status !== 'done' && c.day >= add(t, -1)), done = L.filter(c => c.status === 'done').sort((a, b) => a.day < b.day ? 1 : -1).slice(0, 8);
    const card = c => { const cr = cleanerOf(c), ds = Number(c.day.slice(8)), tg = CST[c.status] || CST.planned, n = photoN(c);
      return `<button class="strow" data-stcl="${c.id}"><span class="sav" style="background:${c.status === 'done' ? 'var(--ok)' : 'var(--warn)'}">${ds}</span><span style="flex:1;min-width:0"><b>${cleanWhen(c, st)}</b><small>${cleanSub(c, st)}</small><small>${cr ? esc(cr.name) : T('няма почистващ')}${c.fee ? ' · ' + esc(fmtEur(c.fee)) : ''}${c.status === 'done' ? ' · ' + n + ' ' + T('снимки') + (c.note ? ' · ' + T('има забележка') : '') : c.opened_at ? ' · ' + T('отворил връзката') : ''}</small></span><span class="tag ${tg[1]}">${T(tg[0])}</span></button>` };
    const left = `<div class="card"><div class="bar2" style="margin:0"><b style="flex:1">${T('Почиствания')}</b><button class="btn g sm" data-stcadd>+ ${T('Почистване')}</button></div>
      ${S.cadd ? `<div class="stf"><label>${T('Дата')}<input id="cl_day" type="date" value="${t}"></label></div><button class="btn p sm" style="margin-top:6px" data-stcnew>${T('Добави')}</button>` : ''}
      ${up.length ? up.map(card).join('') : `<div class="s" style="margin-top:6px">${T(st.clean_auto ? 'След всяко напускане почистването се създава само.' : 'Автоматичното почистване е изключено. Добавете ръчно или го включете в правилата.')}</div>`}
      ${done.length ? `<div class="s" style="margin:12px 0 0;font-weight:800">${T('Готови')}</div>${done.map(card).join('')}` : ''}</div>`;
    const c = S.cl && S.cls.find(x => x.id === S.cl);
    return `<div class="stgrid"><div>${c ? cleanCard(c, st) : ''}${left}${buyList(st)}</div><div>${cleaners(p)}${cleanRules(st)}</div></div>`;
  }
  function cleanCard(c, st) {
    const cr = cleanerOf(c), L = S.mlang || (cr && cr.lang) || (OG_LANG === 'ru' ? 'ru' : OG_LANG === 'en' ? 'en' : 'bg'), msg = cleanMsg(c, st, L), ph = cr ? phoneDigits(cr.phone) : '', tg = CST[c.status] || CST.planned;
    const head = `<div class="bar2" style="margin:0"><b style="flex:1;font-size:16px">${T('Почистване')} · ${cleanWhen(c, st)}</b><span class="tag ${tg[1]}">${T(tg[0])}</span><button class="btn g sm" data-stclx aria-label="${esc(T('Затвори'))}">✕</button></div><div class="s" style="margin:4px 0 10px">${cleanSub(c, st)}</div>`;
    const list = (st.clean_list || []).map(it => { const v = (c.checks || {})[it.k] || {}, ps = v.photos || [];
      return `<div class="stck ${v.ok ? 'ok' : ''}"><span class="bx">${v.ok ? '✓' : ''}</span><span style="flex:1;min-width:0"><b>${esc(itemT(it))}</b>${it.ph && !ps.length ? ` <small>${T('нужна е снимка')}</small>` : ''}</span></div>
       ${ps.length ? `<div class="stphs">${ps.map(x => S.urls[x] ? `<a href="${esc(S.urls[x])}" target="_blank" rel="noopener" style="background-image:url('${esc(S.urls[x])}')"></a>` : `<span></span>`).join('')}</div>` : ''}` }).join('');
    if (c.status === 'done') return `<div class="card stpan">${head}<div class="s" style="color:var(--ok);font-weight:800">${T('Готово за настаняване')} · ${esc(new Date(c.done_at).toLocaleString(OG_LOC, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}${cr ? ' · ' + esc(cr.name) : ''}</div>${list}
      ${c.note ? `<div class="stnote" style="margin-top:10px"><b>${T('Забележка')}:</b> ${esc(c.note)}<div style="margin-top:6px"><button class="btn s sm" data-stbuyadd="${esc(c.note.slice(0, 120))}">${T('Добави в покупките')}</button></div></div>` : ''}
      ${c.fee ? `<div class="stch"><div class="hd2"><b style="flex:1">${T('Плащане на почистващия')} ${esc(fmtEur(c.fee))}</b><button class="stsw ${c.fee_paid ? 'on' : ''}" data-stfeep role="switch" aria-checked="${!!c.fee_paid}"></button></div><div class="s">${T(c.fee_paid ? 'Платено' : 'Не е платено')}</div></div>` : ''}</div>`;
    return `<div class="card stpan">${head}
      <div class="stf"><label>${T('Почистващ')}<select id="cl_who"><option value="">—</option>${S.clr.map(x => `<option value="${x.id}" ${x.id === c.cleaner_id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><label>${T('Дата')}<input id="cl_d" type="date" value="${c.day}"></label><label>${T('Плащане, €')}<input id="cl_fee" inputmode="decimal" value="${c.fee ?? ''}"></label></div>
      <button class="btn s sm" style="margin-top:8px" data-stclsave>${T('Запази')}</button>
      <div class="stch"><div class="hd2"><b style="flex:1">${T('Връзка за почистващия')}</b><span class="seg sm">${['bg', 'ru', 'en'].map(k => `<button class="${L === k ? 'on' : ''}" data-stml="${k}">${k.toUpperCase()}</button>`).join('')}</span></div>
       <div class="s">${T('Без регистрация и без приложение: отбелязва точките, снима и натиска «Готово».')}</div>
       <textarea id="cl_msg" rows="4" style="margin-top:6px">${esc(msg)}</textarea>
       <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${ph ? `<a class="btn s sm" target="_blank" rel="noopener" href="https://wa.me/${esc(ph)}?text=${encodeURIComponent(msg)}" data-stclsent>WhatsApp</a><a class="btn s sm" href="viber://chat?number=%2B${esc(ph)}" data-stclsent>Viber</a>` : ''}<a class="btn s sm" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(cleanUrl(c))}&text=${encodeURIComponent(msg.split('\n')[0])}" data-stclsent>Telegram</a><button class="btn s sm" data-stclcopy>${T('Копирай')}</button><a class="btn g sm" href="${esc(cleanUrl(c))}" target="_blank" rel="noopener">${T('Отвори като почистващ')}</a></div>
       <div class="s" style="margin-top:6px">${c.sent_at ? T('Изпратено') + ': ' + esc(new Date(c.sent_at).toLocaleString(OG_LOC, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) : ''}${c.opened_at ? ' · ' + T('отворил връзката') : ''}</div>
       <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><span class="tag ok">Viber / WhatsApp / Telegram</span><span class="tag w">${T('SMS и WhatsApp автоматично')} · ${T('скоро')}</span></div></div>
      <div style="margin-top:10px">${list}</div>
      <button class="btn g sm" style="margin-top:10px;color:var(--danger)" data-stclcancel>${T('Отмени почистването')}</button></div>`;
  }
  function cleaners(p) {
    const row = x => `<div class="strow" style="cursor:default"><span class="sav" style="background:${x.is_main ? 'var(--ink)' : 'var(--line-strong)'}">${esc(x.name.slice(0, 1).toUpperCase())}</span><span style="flex:1;min-width:0"><b>${esc(x.name)}</b><small>${esc(x.phone || '')}${x.fee ? ' · ' + esc(fmtEur(x.fee)) + ' ' + T('на почистване') : ''} · ${x.lang.toUpperCase()}</small></span>${x.is_main ? `<span class="tag ok">${T('основен')}</span>` : `<button class="btn g sm" data-stcrmain="${x.id}">${T('Основен')}</button>`}<button class="btn g sm" data-stcrdel="${x.id}" aria-label="${esc(T('Изтрий'))}">✕</button></div>`;
    return `<div class="card"><b>${T('Моите почистващи')}</b>${S.clr.length ? S.clr.map(row).join('') : `<div class="s" style="margin-top:6px">${T('Добавете човека, който чисти. Основният получава всяко ново почистване.')}</div>`}
      <div class="stf" style="margin-top:8px"><label>${T('Име')}<input id="cr_n" maxlength="80"></label><label>${T('Телефон')}<input id="cr_p" type="tel" maxlength="30" placeholder="+359 88…"></label><label>${T('Плащане, €')}<input id="cr_f" inputmode="decimal" placeholder="20"></label><label>${T('Език')}<select id="cr_l"><option value="bg">BG</option><option value="ru">RU</option><option value="en">EN</option></select></label></div>
      <button class="btn s sm" style="margin-top:8px" data-stcradd>+ ${T('Добави почистващ')}</button></div>
     <div class="card"><div class="hd2" style="display:flex;gap:8px;align-items:center"><span style="flex:1;min-width:0"><b>${T('Намерете почистващ в')} ${esc(OWN_CITY(p.city) || '')}</b><small class="s" style="display:block">${T('проверени хора наблизо')}</small></span><span class="tag w">${T('скоро')}</span></div></div>`;
  }
  function cleanRules(st) {
    const items = st.clean_list || [];
    return `<details class="card stdet" ${S.det ? 'open' : ''}><summary><span class="stmore">${T('Промени')} ›</span><b>${T('Правила за почистване')}</b><span class="s">${items.length} ${T('точки')} · ${T('снимки')}: ${items.filter(x => x.ph).length}</span></summary>
      <div class="stch"><div class="hd2"><span style="flex:1;min-width:0"><b>${T('Почистване след всяко напускане')}</b><small>${T('и за брони от Booking и Airbnb')}</small></span><button class="stsw ${st.clean_auto ? 'on' : ''}" data-stclauto role="switch" aria-checked="${!!st.clean_auto}"></button></div></div>
      <div class="stf"><label style="grid-column:1/-1">${T('Вход и ключове')}<input id="cl_acc" maxlength="300" value="${esc(st.access_note || '')}" placeholder="${esc(T('вход Б, ет. 3, ап. 7'))}"></label><label>${T('Код на сейфа')}<input id="cl_safe" maxlength="20" value="${esc(st.safe_code || '')}"></label></div>
      <div class="s">${T('Адресът и кодът се виждат от почистващия само в деня на почистването.')}</div>
      <b style="display:block;margin-top:12px">${T('Чек-лист')}</b>
      <div id="cl_items">${items.map(itemRow).join('')}</div><button class="btn g sm" data-stciadd>+ ${T('Точка')}</button>
      <div class="kv2" style="margin-top:12px"><span>${T('Напомняне на мен, ако не е готово')}</span><b>${T('1 ч преди настаняване')}</b><span>${T('Напомняне на почистващия вечерта преди')}</span><b><span class="tag w">${T('скоро')}</span></b></div>
      <button class="btn p sm" style="margin-top:12px" data-stclrules>${T('Запази')}</button></details>`;
  }
  const itemRow = it => `<div class="stz stci" data-k="${esc(it.k || '')}"><input data-i="t" maxlength="80" value="${esc(it.t ? itemT(it) : '')}" placeholder="${esc(T('Балкон'))}" style="grid-column:span 3"><label class="stphk"><input type="checkbox" data-i="ph" ${it.ph ? 'checked' : ''}> ${T('снимка')}</label><button class="btn g sm" data-stcidel aria-label="✕">✕</button></div>`;
  function buyList(st) {
    const L = st.buy_list || [];
    return `<div class="card"><b>${T('Покупки')}</b><div class="s">${T('Какво да купите или поправите. Забележките на почистващия идват тук с един бутон.')}</div>
      ${L.map((x, i) => `<div class="stck ${x.done ? 'ok' : ''}"><button class="bx" data-stbuy="${i}">${x.done ? '✓' : ''}</button><span style="flex:1;min-width:0">${esc(x.t)}</span><button class="btn g sm" data-stbuydel="${i}" aria-label="✕">✕</button></div>`).join('')}
      <div style="display:flex;gap:6px;margin-top:8px"><input id="buy_t" maxlength="120" placeholder="${esc(T('Капсули за кафе'))}" style="flex:1"><button class="btn s sm" data-stbuyadd="">${T('Добави')}</button></div></div>`;
  }
  async function loadCl() {
    const ids = D.props.map(p => p.id); if (!ids.length) return;
    const [d, e] = await Promise.all([sb.from('stay_cleanings').select('*').in('property_id', ids).gte('day', add(today(), -60)).order('day').limit(1000), sb.from('stay_cleaners').select('*').order('created_at')]);
    if (!d.error) S.cls = d.data || []; if (!e.error) S.clr = e.data || [];
  }
  async function cleanUrls(c) {
    const ps = Object.values(c.checks || {}).flatMap(v => (v && v.photos) || []).filter(x => !S.urls[x]);
    if (!ps.length) return;
    const { data } = await sb.storage.from('stay-clean').createSignedUrls(ps, 3600);
    for (const x of data || []) if (x.signedUrl && x.path) S.urls[x.path] = x.signedUrl;
  }
  async function clUpd(c, patch) { const r = await q(sb.from('stay_cleanings').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', c.id).select().single()); if (r) Object.assign(c, r); return r }
  document.addEventListener('click', async e => {
    if (typeof tab === 'undefined' || tab !== 'stay' || S.v !== 'clean' || !e.target.closest) return;
    const t = e.target.closest('[data-stcl],[data-stclx],[data-stcadd],[data-stcnew],[data-stclsave],[data-stclsent],[data-stclcopy],[data-stclcancel],[data-stfeep],[data-stcradd],[data-stcrmain],[data-stcrdel],[data-stclauto],[data-stciadd],[data-stcidel],[data-stclrules],[data-stbuy],[data-stbuydel],[data-stbuyadd]');
    if (!t) return;
    const st = S.set[S.pid], c = S.cl && S.cls.find(x => x.id === S.cl);
    if (t.dataset.stcl) { S.cl = t.dataset.stcl; S.mlang = null; const cc = S.cls.find(x => x.id === S.cl); if (cc && cc.status === 'done') await cleanUrls(cc).catch(() => null); rerender(); scrollTo(0, 0); return }
    if (t.hasAttribute('data-stclx')) { S.cl = null; rerender(); return }
    if (t.hasAttribute('data-stcadd')) { S.cadd = !S.cadd; rerender(); return }
    if (t.hasAttribute('data-stciadd')) { document.getElementById('cl_items').insertAdjacentHTML('beforeend', itemRow({})); return }
    if (t.hasAttribute('data-stcidel')) { t.closest('.stci').remove(); return }
    if (t.hasAttribute('data-stclcopy')) { const v = document.getElementById('cl_msg').value; try { await navigator.clipboard.writeText(v); toast(T('Копирано')) } catch (_) { document.getElementById('cl_msg').select() } }
    if (RO()) { if (!t.hasAttribute('data-stclcopy')) toast(T('Режим на преглед: промените са изключени')); return }
    if (t.hasAttribute('data-stclcopy') || t.hasAttribute('data-stclsent')) { if (c && c.status === 'planned') { await clUpd(c, { status: 'sent', sent_at: new Date().toISOString() }); rerender() } return }
    if (t.hasAttribute('data-stcnew')) { const d = document.getElementById('cl_day').value; if (!d) return; const mn = S.clr.find(x => x.is_main);
      const r = await q(sb.from('stay_cleanings').insert({ property_id: S.pid, owner_id: user.id, day: d, cleaner_id: mn ? mn.id : null, fee: mn ? mn.fee : null }).select().single());
      if (r) { S.cls.push(r); S.cls.sort((a, b) => a.day < b.day ? -1 : 1); S.cadd = false; S.cl = r.id; toast(T('Запазено')); rerender() } return }
    if (t.hasAttribute('data-stclsave') && c) { const who = document.getElementById('cl_who').value || null, cr = S.clr.find(x => x.id === who), fee = num(document.getElementById('cl_fee').value);
      if (await clUpd(c, { cleaner_id: who, day: document.getElementById('cl_d').value || c.day, fee: fee ?? (who !== c.cleaner_id && cr ? cr.fee : null) })) { toast(T('Запазено')); rerender() } return }
    if (t.hasAttribute('data-stclcancel') && c) { if (!confirm(T('Да отменим ли почистването?'))) return; if (await clUpd(c, { status: 'cancelled' })) { S.cl = null; rerender() } return }
    if (t.hasAttribute('data-stfeep') && c) { if (await clUpd(c, { fee_paid: !c.fee_paid })) rerender(); return }
    if (t.hasAttribute('data-stcradd')) { const n = document.getElementById('cr_n').value.trim(); if (!n) { toast(T('Въведете име')); return }
      const r = await q(sb.from('stay_cleaners').insert({ owner_id: user.id, name: n, phone: document.getElementById('cr_p').value.trim() || null, fee: num(document.getElementById('cr_f').value), lang: document.getElementById('cr_l').value, is_main: !S.clr.some(x => x.is_main) }).select().single());
      if (r) { S.clr.push(r); if (r.is_main) { const ids = S.cls.filter(x => !x.cleaner_id && (x.status === 'planned')).map(x => x.id); if (ids.length) { const u = await q(sb.from('stay_cleanings').update({ cleaner_id: r.id, fee: r.fee }).in('id', ids).select()); if (u) for (const x of u) Object.assign(S.cls.find(y => y.id === x.id), x) } } toast(T('Запазено')); rerender() } return }
    if (t.dataset.stcrmain) { const r = await q(sb.from('stay_cleaners').update({ is_main: true }).eq('id', t.dataset.stcrmain).select().single()); if (r) { S.clr.forEach(x => x.is_main = x.id === r.id); rerender() } return }
    if (t.dataset.stcrdel) { if (!confirm(T('Да изтрием ли почистващия?'))) return; const r = await q(sb.from('stay_cleaners').delete().eq('id', t.dataset.stcrdel)); if (r) { S.clr = S.clr.filter(x => x.id !== t.dataset.stcrdel); S.cls.forEach(x => { if (x.cleaner_id === t.dataset.stcrdel) x.cleaner_id = null }); rerender() } return }
    if (t.hasAttribute('data-stclauto')) { if (await saveSet({ clean_auto: !st.clean_auto })) rerender(); return }
    if (t.hasAttribute('data-stclrules')) {
      const used = new Set(), slug = s => { let k = (DEF_ITEMS_KEY(s) || 'i' + Math.random().toString(36).slice(2, 7)); while (used.has(k)) k += 'x'; used.add(k); return k };
      const list = [...document.querySelectorAll('#cl_items .stci')].map(r => { const tt = r.querySelector('[data-i="t"]').value.trim(); if (!tt) return null; const k0 = r.dataset.k, def = (st.clean_list || []).find(x => x.k === k0);
        const k = k0 && !used.has(k0) ? (used.add(k0), k0) : slug(tt); const t2 = def && itemT(def) === tt ? def.t : tt; return { k, t: t2, ...(def && def.d && def.t === t2 ? { d: def.d } : {}), ph: r.querySelector('[data-i="ph"]').checked } }).filter(Boolean);
      if (!list.length) { toast(T('Добавете поне една точка')); return }
      if (await saveSet({ clean_list: list, access_note: document.getElementById('cl_acc').value.trim() || null, safe_code: document.getElementById('cl_safe').value.trim() || null })) { toast(T('Запазено')); rerender() } return }
    if (t.dataset.stbuy != null && t.hasAttribute('data-stbuy')) { const L = [...(st.buy_list || [])], i = +t.dataset.stbuy; L[i] = { ...L[i], done: !L[i].done }; if (await saveSet({ buy_list: L })) rerender(); return }
    if (t.dataset.stbuydel != null && t.hasAttribute('data-stbuydel')) { const L = (st.buy_list || []).filter((_, i) => i !== +t.dataset.stbuydel); if (await saveSet({ buy_list: L })) rerender(); return }
    if (t.hasAttribute('data-stbuyadd')) { const v = (t.dataset.stbuyadd || document.getElementById('buy_t').value).trim(); if (!v) return; const L = [...(st.buy_list || []), { t: v.slice(0, 120), at: new Date().toISOString(), done: false, from: t.dataset.stbuyadd ? 'clean' : 'me' }].slice(-50); if (await saveSet({ buy_list: L })) { toast(T('Добавено в покупките')); rerender() } return }
  });
  const DEF_ITEMS_KEY = s => Object.keys(DEF_ITEMS).find(k => DEF_ITEMS[k] === s || T(DEF_ITEMS[k]) === s);

  // ---------- block 4: Rada's advice ----------
  const AK = { buy: 'Купи', do: 'Направи', listing: 'Обява' }, AP = { high: ['Важно', ''], mid: ['Полезно', 'l'], low: ['По желание', 'k'] };
  async function loadAdv() {
    const ids = D.props.map(p => p.id); if (!ids.length) return;
    const { data, error } = await sb.from('stay_advice').select('*').in('property_id', ids).order('created_at', { ascending: false }).limit(40);
    if (error) return; S.adv = {}; for (const x of data || []) if (!S.adv[x.property_id]) S.adv[x.property_id] = x;
  }
  const eur = (a, b) => a || b ? (a === b || !b ? '€' + a : '€' + a + '–' + b) : '€0';
  function advice(p, st) {
    const A = S.adv[p.id];
    const ask = `<button class="btn ${A ? 's' : 'p'} sm" data-stadv ${S.abusy ? 'disabled' : ''}>${S.abusy ? T('Рада гледа снимките и пазара…') : T(A ? 'Преизчисли' : 'Вземи съветите на Рада')}</button>`;
    if (!A) return `<div class="card" style="max-width:680px"><div class="strada"><span class="face">Р</span><div><b>${T('Какво да купите и подобрите')}</b><div class="s" style="margin-top:4px">${T('Рада гледа снимките, описанието, календара, забележките на почистващия и подобни жилища наблизо. Дава списък с цена и полза.')}</div></div></div>
      <div style="margin-top:12px">${ask}</div><div class="s" style="margin-top:8px">${T('Отнема около минута.')}</div></div>`;
    const d = A.data || {}, pt = d.parts || {}, items = (d.items || []).map((x, i) => ({ ...x, i, s: (A.state || {})[i] }));
    const cnt = k => items.filter(x => k === 'all' || x.kind === k).length;
    const L = items.filter(x => S.af === 'all' || x.kind === S.af).sort((a, b) => (a.s === 'done') - (b.s === 'done'));
    const dash = Math.round((d.score || 0) * 2.83);
    const kv = [['Снимки', pt.photos != null ? pt.photos + '/10' : '—'], ['Обзавеждане', pt.equipment != null ? pt.equipment + '/10' : '—'], ['Описание', pt.description != null ? pt.description + '/10' : '—'], ['Отзиви', pt.reviews != null ? pt.reviews + '/10' : T('още няма')], ['Цена спрямо съседите', pt.price || '—']];
    const card = x => { const op = S.ai === x.i, pr = AP[x.prio] || AP.mid;
      return `<div class="strec ${x.s === 'done' ? 'dn' : ''} ${op ? 'op' : ''}"><button class="hd" data-stai="${x.i}"><span class="tag ${pr[1]}">${T(x.s === 'done' ? 'Готово' : x.s === 'later' ? 'По-късно' : pr[0])}</span><b>${esc(x.title)}</b></button>
       <div class="s">${esc(x.why)}</div><div class="m"><span>≈ ${esc(eur(x.cost_min, x.cost_max))}</span><strong>${esc(x.gain || '')}</strong><span class="s">${T(AK[x.kind] || '')}</span></div>
       ${op ? `<div class="kv2">${x.payback ? `<span>${T('Изплаща се')}</span><b>${esc(x.payback)}</b>` : ''}${x.where ? `<span>${T('Къде')}</span><b style="text-align:right;font-weight:600">${esc(x.where)}</b>` : ''}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${x.s === 'done' ? `<button class="btn s sm" data-stast="">${T('Върни')}</button>` : `<button class="btn p sm" data-stast="done">${T(x.kind === 'buy' ? 'Купих' : 'Готово')}</button><button class="btn s sm" data-stast="later">${T('По-късно')}</button>${x.kind === 'buy' ? `<button class="btn s sm" data-stabuy>${T('В покупките')}</button>` : ''}`}</div>` : ''}</div>` };
    return `<div class="stgrid"><div>
      <div class="card"><b>${T('Готовност за гости')}</b><div class="stscore"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" class="bg"/><circle cx="50" cy="50" r="45" class="fg" stroke-dasharray="${dash} 283"/></svg><b>${d.score || 0}</b></div>
       <div class="s" style="text-align:center">${esc(d.summary || '')}${d.uplift ? ` <b style="color:var(--ink)">${esc(d.uplift)}</b>` : ''}</div>
       <div class="kv2">${kv.map(([a, b]) => `<span>${T(a)}</span><b>${esc(b)}</b>`).join('')}</div></div>
      ${d.rada ? `<div class="card strada"><span class="face">Р</span><div class="s" style="color:var(--ink)">${esc(d.rada)}${d.market && d.market.n ? `<div class="s" style="margin-top:4px">${T('Подобни наблизо')}: ${d.market.n}${d.market.low ? ' · €' + d.market.low + (d.market.high && d.market.high !== d.market.low ? '–' + d.market.high : '') + T('/нощ') : ''}</div>` : ''}</div></div>` : ''}
      <div class="card">${ask}<div class="s" style="margin-top:6px">${T('Последно')}: ${esc(new Date(A.created_at).toLocaleString(OG_LOC, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))} · ${T('снимки')}: ${d.photos_seen ?? 0}</div><div class="s" style="margin-top:6px">${T('Отзивите на гостите ще влизат в оценката, когато започнем да ги събираме.')}</div></div>
     </div><div><div class="card"><b>${T('Списъкът на Рада')}</b>
      <div class="stchips" style="margin-top:8px">${[['all', 'Всички'], ['buy', 'Купи'], ['do', 'Направи'], ['listing', 'Обява']].map(([k, l]) => `<button class="${S.af === k ? 'on' : ''}" data-staf="${k}">${T(l)} ${cnt(k)}</button>`).join('')}</div>
      ${L.length ? L.map(card).join('') : `<div class="s" style="margin-top:8px">${T('Няма точки.')}</div>`}</div></div></div>`;
  }
  document.addEventListener('click', async e => {
    if (typeof tab === 'undefined' || tab !== 'stay' || S.v !== 'adv' || !e.target.closest) return;
    const t = e.target.closest('[data-stadv],[data-stai],[data-staf],[data-stast],[data-stabuy]'); if (!t) return;
    const A = S.adv[S.pid];
    if (t.dataset.staf) { S.af = t.dataset.staf; rerender(); return }
    if (t.dataset.stai != null && t.hasAttribute('data-stai')) { S.ai = S.ai === +t.dataset.stai ? null : +t.dataset.stai; rerender(); return }
    if (RO()) { toast(T('Режим на преглед: промените са изключени')); return }
    if (t.hasAttribute('data-stadv')) { if (S.abusy) return; S.abusy = true; rerender();
      try { const j = await fn({ action: 'stay_advice', property_id: S.pid, lang: OG_LANG === 'ru' ? 'ru' : OG_LANG === 'en' ? 'en' : 'bg' });
        if (j.error) toast(j.error === 'wait' ? T('Рада вече гледа. Опитайте след 10 минути.') : j.error === 'limit' ? T('Днес вече питахте Рада няколко пъти. Опитайте утре.') : T('Грешка') + ': ' + j.error);
        else { S.adv[S.pid] = j; S.ai = null; S.af = 'all' } } catch (err) { toast(T('Грешка') + ': ' + err.message) }
      S.abusy = false; rerender(); return }
    if (!A || S.ai == null) return;
    const it = (A.data.items || [])[S.ai];
    if (t.dataset.stast != null && t.hasAttribute('data-stast')) { const stt = { ...(A.state || {}) }; if (t.dataset.stast) stt[S.ai] = t.dataset.stast; else delete stt[S.ai];
      const r = await q(sb.from('stay_advice').update({ state: stt }).eq('id', A.id).select().single()); if (r) { S.adv[S.pid] = r; if (t.dataset.stast) S.ai = null; rerender() } return }
    if (t.hasAttribute('data-stabuy') && it) { const st = S.set[S.pid], Lb = [...(st.buy_list || []), { t: it.title.slice(0, 120), at: new Date().toISOString(), done: false, from: 'rada' }].slice(-50); if (await saveSet({ buy_list: Lb })) toast(T('Добавено в покупките')); return }
  });

  // ---------- block 5: law and taxes ----------
  const CAT = { none: 'Няма', registered: 'Регистрация', categorized: 'Категория' };
  const CITY_TAX = { 'Варна': [0.26, 'Варна: 0,26 € за 1–2 звезди, 0,31 € за 3 звезди (наредба на ОбС Варна)'] };
  const DOCN = { id: 'Лична карта', passport: 'Паспорт', driver: 'Шофьорска книжка' };
  const EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH'.split(' ');
  async function loadLaw() {
    const ids = D.props.map(p => p.id); if (!ids.length) return;
    const [g, t] = await Promise.all([sb.from('stay_guests').select('*').in('property_id', ids).limit(2000), sb.from('stay_tax').select('*').in('property_id', ids).limit(500)]);
    if (!g.error) S.gs = g.data || []; if (!t.error) { S.tax = {}; for (const x of t.data || []) S.tax[x.property_id + '|' + x.ym] = x }
  }
  const gOf = b => S.gs.filter(x => x.booking_id === b.id);
  const need = b => Math.max(1, Number(b.guests || 1));
  const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); return iso(d).slice(0, 7) };
  function guestNights(pid, ym) { // guest-nights in a month: tourist tax is per guest per night
    const a = ym + '-01', z = ymAdd(ym, 1) + '-01'; let n = 0, ext = 0;
    for (const b of S.bk) { if (b.property_id !== pid || b.status !== 'confirmed') continue; const i = b.check_in > a ? b.check_in : a, o = b.check_out < z ? b.check_out : z; if (o <= i) continue;
      const k = nights(i, o) * (gOf(b).length || need(b)); n += k; if (!own(b) && !b.guests) ext++ }
    return { n, ext };
  }
  const rateOf = (st, p) => st.tax_rate != null ? Number(st.tax_rate) : (CITY_TAX[p.city] || [null])[0];
  const dmy = s => s ? s.slice(8, 10) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4) : '';
  function law(p, st) {
    const t = today(), ym = t.slice(0, 7), prev = ymAdd(ym, -1), rate = rateOf(st, p), pv = guestNights(p.id, prev), txp = S.tax[p.id + '|' + prev];
    const due = ym + '-15', dueIn = nights(t, ym + '-15');
    const arrivals = S.bk.filter(b => b.property_id === p.id && b.status === 'confirmed' && own(b) && b.check_out >= t).slice(0, 8);
    const monthB = S.bk.filter(b => b.property_id === p.id && b.status === 'confirmed' && own(b) && b.check_in.slice(0, 7) === ym && b.check_in <= t);
    const missM = monthB.filter(b => gOf(b).length < need(b)), todayIn = arrivals.filter(b => b.check_in === t);
    const yr = S.ny || String(new Date().getFullYear()), YB = S.bk.filter(b => b.property_id === p.id && b.status === 'confirmed' && b.check_in.slice(0, 4) === yr);
    const inc = YB.filter(own).reduce((s, b) => s + Number(b.total || 0), 0), nYr = YB.reduce((s, b) => s + nights(b.check_in, b.check_out), 0);
    const row = (n, ok, ttl, sub, tags) => `<div class="stlaw"><span class="n" style="background:${ok === 1 ? 'var(--ok)' : ok === 0 ? 'var(--warn)' : 'var(--line-strong)'}">${n}</span><div style="flex:1;min-width:0"><b>${ttl}</b><div class="s">${sub}</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${tags}</div></div></div>`;
    const tg = (c, x) => `<span class="tag ${c}">${x}</span>`;
    const taxAmt = rate != null ? Math.round(pv.n * rate * 100) / 100 : null;
    const status = `<div class="card"><b>${T('Закон и данъци')}</b><div class="s">${esc(ptitle(p))}, ${esc(OWN_CITY(p.city))}</div>
      ${row(1, st.cat_kind !== 'none' ? 1 : 0, T('Категоризация в общината'), st.cat_kind !== 'none' ? esc(T(CAT[st.cat_kind])) + (st.cat_no ? ' № ' + esc(st.cat_no) : '') + (st.cat_date ? ' · ' + esc(dmy(st.cat_date)) : '') : T('Без нея не може да се отдава посуточно.'), st.cat_kind !== 'none' ? tg('ok', T('Готово')) : tg('w', T('Направете'))) }
      ${row(2, missM.length || todayIn.some(b => gOf(b).length < need(b)) ? 0 : 1, T('Регистрация на гостите в ЕСТИ'), `${esc(MON()[Number(ym.slice(5)) - 1])}: ${monthB.reduce((s, b) => s + need(b), 0)} ${T('гости')}, ${T('без данни')}: ${missM.length}`, (st.esti_uin ? '' : tg('w', T('Въведете УИН на обекта'))) + (todayIn.length ? tg('w', todayIn.length + ' ' + T('настаняване днес')) : '') + (missM.length ? '' : tg('ok', T('В ред'))))}
      ${row(3, (txp && txp.paid_at) || !pv.n ? 1 : 0, T('Туристически данък'), `${esc(MON()[Number(prev.slice(5)) - 1])}: ${pv.n} ${T('нощувки')}${taxAmt != null ? ' · ' + esc(fmtEur(taxAmt)) : ''} · ${T('до')} ${esc(dmy(due))}`, txp && txp.paid_at ? tg('ok', T('Платено')) : !pv.n ? tg('ok', T('Няма нощувки')) : dueIn >= 0 && dueIn <= 3 ? tg('w', dueIn === 0 ? T('Днес е срокът') : T('Срок след') + ' ' + dueIn + ' ' + T('дни')) : dueIn < 0 ? tg('k', T('Просрочено')) : tg('l', T('до 15-о число')))}
      ${row(4, -1, T('Доход за НАП'), `${yr}: ${esc(fmtEur(Math.round(inc)))} · ${T(st.nap_mode === 'patent' ? 'патентен данък' : 'декларация до 30 юни')} ${Number(yr) + 1}`, tg('l', T(st.nap_mode === 'patent' ? 'Патент' : 'ЗДДФЛ')))}</div>`;
    const urgent = todayIn.find(b => gOf(b).length < need(b)) ? T('Днес пристига гост без данни за ЕСТИ. Изпратете му връзката за регистрация.') : !(txp && txp.paid_at) && dueIn >= 0 && dueIn <= 3 && pv.n ? T('Наближава срокът за туристическия данък. Сумата и данните за плащане са по-долу.') : st.cat_kind === 'none' ? T('Първата стъпка е категоризация или регистрация в общината. Списъкът с документи е по-долу.') : T('Всичко е наред. Ще ви напомня за сроковете.');
    // ESTI
    const glist = arrivals.map(b => { const g = gOf(b), ok = g.length >= need(b), op = S.gopen === b.id;
      return `<div class="strow" style="cursor:default;flex-wrap:wrap"><span class="sav s-${b.source}">${esc((b.guest_name || '?').slice(0, 1).toUpperCase())}</span><span style="flex:1;min-width:0"><b>${esc(b.guest_name || SRC[b.source])} · ${esc(fmtD(b.check_in))}–${esc(fmtD(b.check_out))}</b><small>${g.length} ${T('от')} ${need(b)} ${T('гости')}${g.some(x => x.esti_dirty) ? ' · ' + T('за промяна в ЕСТИ') : g.length && g.every(x => x.esti_at) ? ' · ' + T('във файл') : ''}</small></span>${tg(ok ? 'ok' : 'w', T(ok ? 'Получено' : 'Чакаме'))}
       <span style="display:flex;gap:6px;flex-wrap:wrap;width:100%;margin-top:6px"><button class="btn s sm" data-stgcopy="${b.id}">${T('Копирай връзката')}</button>${b.guest_phone ? `<a class="btn s sm" target="_blank" rel="noopener" href="https://wa.me/${esc(phoneDigits(b.guest_phone))}?text=${encodeURIComponent(gLine(st, b, OG_LANG === 'ru' ? 'ru' : OG_LANG === 'en' ? 'en' : 'bg').trim())}">WhatsApp</a>` : ''}<a class="btn g sm" target="_blank" rel="noopener" href="${esc(gUrl(b))}">${T('Попълни вместо госта')}</a>${g.length ? `<button class="btn g sm" data-stgopen="${b.id}">${T(op ? 'Скрий' : 'Данни')}</button>` : ''}</span>
       ${op ? `<div class="s" style="width:100%;margin-top:6px">${g.map(x => `${esc(x.first_name)} ${esc(x.last_name)} · ${esc(x.citizenship || '')} · ${esc(T(DOCN[x.doc_type] || '—'))} ${x.doc_no ? '•••' + esc(x.doc_no.slice(-3)) : ''}${x.is_child ? ' · ' + T('дете') : ''}`).join('<br>')}</div>` : ''}</div>` }).join('');
    const esti = `<div class="card"><b>${T('Регистрация на гостите (ЕСТИ)')}</b><div class="s">${T('Законът изисква данните на всеки гост при настаняване. Гостът ги попълва сам по връзка, на своя език.')}</div>
      <div class="stf"><label>${T('УИН на обекта в ЕСТИ')}<input id="lw_uin" maxlength="40" value="${esc(st.esti_uin || '')}"></label></div>
      <div class="stch"><div class="hd2"><span style="flex:1;min-width:0"><b>${T('Без данни не настаняваме')}</b><small>${T('адресът и кодът на сейфа се показват на госта само след попълване')}</small></span><button class="stsw ${st.guest_data_req ? 'on' : ''}" data-stgreq role="switch" aria-checked="${!!st.guest_data_req}"></button></div></div>
      ${glist || `<div class="s" style="margin-top:8px">${T('Няма предстоящи брони през Огледко или ръчни.')}</div>`}
      <div class="s" style="margin-top:6px">${T('Гостите от Booking и Airbnb: изпратете им връзката от тяхната бронь в Огледко или ги впишете в ЕСТИ сами.')}</div>
      <b style="display:block;margin-top:12px">${T('Файл за ЕСТИ')}</b><div class="seg sm" style="margin-top:6px">${[['today', 'Днес'], ['week', '7 дни'], ['month', 'Този месец'], ['new', 'Само нови']].map(([k, l]) => `<button class="${S.lp === k ? 'on' : ''}" data-stlp="${k}">${T(l)}</button>`).join('')}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn p sm" data-stesti>${T('Свали CSV за ЕСТИ')}</button><a class="btn s sm" href="https://esti.tourism.government.bg/" target="_blank" rel="noopener">${T('Отвори ЕСТИ')}</a><button class="btn s sm" data-stlsave>${T('Запази')}</button></div>
      <div class="s" style="margin-top:6px">${T('В ЕСТИ: «Прикачи CSV файл». Министерството не публикува образеца на файла: ако ЕСТИ откаже, пратете ни грешката.')}</div>
      <div class="stch"><div class="hd2"><span style="flex:1;min-width:0"><b>${T('Автоматично подаване, без вас')}</b><small>${T('връзка «система–система» с министерството, заявява се с КЕП за всеки обект')}</small></span><span class="tag w">${T('скоро')}</span></div></div>
      <div class="s" style="margin-top:6px">${T('Паспортните данни се изтриват автоматично 90 дни след напускане.')}</div></div>`;
    // tax
    const ct = CITY_TAX[p.city];
    const months = [0, -1, -2, -3].map(i => ymAdd(ym, i)).map(m => { const g = guestNights(p.id, m), x = S.tax[p.id + '|' + m], amt = rate != null ? Math.round(g.n * rate * 100) / 100 : null;
      return `<div class="strow" style="cursor:default"><span style="flex:1;min-width:0"><b>${esc(MON()[Number(m.slice(5)) - 1])} ${m.slice(0, 4)}</b><small>${g.n} ${T('нощувки')} (${T('гости × нощи')})${g.ext ? ' · ' + T('за') + ' ' + g.ext + ' ' + T('брони от Booking/Airbnb броят гости не е известен') : ''} · ${T('до')} ${esc(dmy(ymAdd(m, 1) + '-15'))}</small></span><b>${amt != null ? esc(fmtEur(amt)) : '—'}</b>${m === ym ? tg('l', T('текущ')) : !g.n && !(x && x.paid_at) ? tg('ok', T('Няма нощувки')) : `<button class="btn ${x && x.paid_at ? 's' : 'p'} sm" data-sttax="${m}" data-n="${g.n}" data-a="${amt ?? ''}">${T(x && x.paid_at ? 'Платено' : 'Платих')}</button>`}</div>` }).join('');
    const tax = `<div class="card"><b>${T('Туристически данък')}</b><div class="s">${T('Общината го изчислява по нощувките в ЕСТИ: гости × нощи × ставката. Плаща се до 15-о число на следващия месец.')}</div>
      <div class="stf"><label>${T('Ставка, € на нощувка')}<input id="lw_rate" inputmode="decimal" value="${st.tax_rate ?? ''}" placeholder="${ct ? ct[0] : ''}"></label></div>${ct ? `<div class="s">${T(ct[1])}</div>` : `<div class="s">${T('Вижте ставката в наредбата на вашата община.')}</div>`}
      ${months}
      ${p.city === 'Варна' ? `<div class="stnote"><b>${T('Плащане към Община Варна')}</b><br>IBAN BG49 CECB 9790 8462 1500 00 · BIC CECBBGSF<br>${T('Код за плащане')} 442800 · ${T('туристически данък')}<br>${T('или на касите: бул. Сливница 191, бул. Ген. Колев 92, пл. Мусала')}</div>` : ''}
      <div class="s" style="margin-top:8px">${T('Всяка година до 30 януари: декларация по чл. 61р, ал. 5 от ЗМДТ в общината за предходната година.')}</div></div>`;
    // categorization
    const cat = `<details class="card stdet" ${S.det ? 'open' : ''}><summary><span class="stmore">${T('Промени')} ›</span><b>${T('Категоризация или регистрация')}</b><span class="s">${esc(T(CAT[st.cat_kind]))}${st.cat_no ? ' · № ' + esc(st.cat_no) : ''}</span></summary>
      <div class="s" style="margin-top:6px">${T('Апартамент за гости се отдава посуточно само след категоризация или регистрация в общината (Закон за туризма).')}</div>
      <div class="seg" id="lw_ck" style="margin-top:8px">${Object.entries(CAT).map(([k, l]) => `<button class="${st.cat_kind === k ? 'on' : ''}" data-v="${k}">${T(l)}</button>`).join('')}</div>
      <div class="stf"><label>${T('Номер на удостоверението')}<input id="lw_no" maxlength="60" value="${esc(st.cat_no || '')}"></label><label>${T('Дата')}<input id="lw_cd" type="date" value="${st.cat_date || ''}"></label><label>${T('Звезди')}<input id="lw_cs" inputmode="numeric" maxlength="1" value="${st.cat_stars ?? ''}"></label></div>
      <b style="display:block;margin-top:10px">${T('Какво обикновено се иска')}</b>
      ${['Заявление по образец на общината', 'Документ за собственост или право на ползване', 'Схема или скица на жилището', 'Платена такса за категоризация', 'Подаване: лично в общината или с електронен подпис (КЕП)'].map(x => `<div class="stck"><span class="bx"></span><span>${T(x)}</span></div>`).join('')}
      <div class="s" style="margin-top:6px">${T('Точният списък и таксата са в общината по адреса на жилището.')}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px"><button class="btn p sm" data-stlsave>${T('Запази')}</button><span class="tag w">${T('«Ще го оформим вместо вас»')} · ${T('скоро')}</span></div></details>`;
    // NAP
    const yrs = [...new Set([String(new Date().getFullYear()), ...S.bk.filter(b => b.property_id === p.id).map(b => b.check_in.slice(0, 4))])].sort().reverse().slice(0, 3);
    const nap = `<div class="card"><b>${T('Доход за НАП')}</b><div class="seg sm" style="margin-top:6px">${yrs.map(y => `<button class="${yr === y ? 'on' : ''}" data-stny="${y}">${y}</button>`).join('')}</div>
      <div class="kv2"><span>${T('Брони през Огледко и ръчни')}</span><b>${esc(fmtEur(Math.round(inc)))}</b><span>${T('Брони от Booking и Airbnb')}</span><b>${YB.filter(b => !own(b)).length}</b><span>${T('Нощи')}</span><b>${nYr}</b></div>
      <div class="s" style="margin-top:6px">${T('Сумите от Booking и Airbnb вижте в техните годишни справки.')}</div>
      <div class="seg" id="lw_nap" style="margin-top:10px">${[['zddfl', 'ЗДДФЛ, годишна декларация'], ['patent', 'Патентен данък']].map(([k, l]) => `<button class="${st.nap_mode === k ? 'on' : ''}" data-v="${k}">${T(l)}</button>`).join('')}</div>
      <div class="s" style="margin-top:6px">${T(st.nap_mode === 'patent' ? 'Патентен данък: при оборот до 100 000 лв. (51 129 €) за предходната година. Декларация в общината до 31 януари, а годишна декларация по чл. 50 до 30 юни.' : 'НАП приема нощувките като хотелиерска услуга. Физическото лице подава годишна декларация по чл. 50 от ЗДДФЛ (Приложение 2) от 1 март до 30 юни на следващата година.')}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button class="btn s sm" data-stnap>${T('Свали справка за годината (CSV)')}</button><button class="btn s sm" data-stlsave>${T('Запази')}</button></div></div>`;
    return `<div class="stgrid"><div>${status}<div class="card strada"><span class="face">Р</span><div class="s" style="color:var(--ink)">${esc(urgent)}</div></div>${tax}${nap}</div><div>${esti}${cat}
      <div class="stnote">${T('Огледко помага и напомня, но отговорността по закон остава на собственика. Проверявайте сроковете и сумите в общината и НАП.')}</div></div></div>`;
  }
  function dl(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 500) }
  const csvq = v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s };
  function estiRows(p, st) {
    const t = today(), from = S.lp === 'today' ? t : S.lp === 'week' ? add(t, -6) : S.lp === 'month' ? t.slice(0, 7) + '-01' : '0000';
    const B = S.bk.filter(b => b.property_id === p.id && b.status === 'confirmed' && b.check_in >= from && b.check_in <= t);
    const out = [];
    for (const b of B) for (const g of gOf(b)) { if (S.lp === 'new' && g.esti_at && !g.esti_dirty) continue;
      const grp = g.citizenship === 'BG' ? 'Български гражданин' : EU.includes(g.citizenship) ? 'Гражданин на ЕС, ЕИП или Швейцария' : 'Гражданин на трета държава';
      const avg = b.total ? Math.round(Number(b.total) / Math.max(1, nights(b.check_in, b.check_out)) * 100) / 100 : '';
      out.push({ g, cells: [st.esti_uin || '', grp, g.citizenship || '', g.first_name, g.middle_name || '', g.last_name, g.sex === 'm' ? 'М' : g.sex === 'f' ? 'Ж' : '', g.egn || '', dmy(g.birth), DOCN[g.doc_type] || '', g.doc_no || '', dmy(g.doc_date), dmy(b.check_in), dmy(b.check_in), dmy(b.check_out), p.floor || '', '1', avg, 'Не'] }) }
    return out;
  }
  document.addEventListener('click', async e => {
    if (typeof tab === 'undefined' || tab !== 'stay' || S.v !== 'law' || !e.target.closest) return;
    const t = e.target.closest('[data-stgcopy],[data-stgopen],[data-stlp],[data-stesti],[data-stlsave],[data-stgreq],[data-sttax],[data-stny],[data-stnap],#lw_ck button,#lw_nap button'); if (!t) return;
    const st = S.set[S.pid], p = D.props.find(x => x.id === S.pid);
    if (t.closest('#lw_ck,#lw_nap')) { t.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === t)); return }
    if (t.dataset.stgcopy) { const b = S.bk.find(x => x.id === t.dataset.stgcopy); try { await navigator.clipboard.writeText(gUrl(b)); toast(T('Копирано')) } catch (_) { prompt('', gUrl(b)) } return }
    if (t.dataset.stgopen) { S.gopen = S.gopen === t.dataset.stgopen ? null : t.dataset.stgopen; rerender(); return }
    if (t.dataset.stlp) { S.lp = t.dataset.stlp; rerender(); return }
    if (t.dataset.stny) { S.ny = t.dataset.stny; rerender(); return }
    if (t.hasAttribute('data-stnap')) { const yr = S.ny || String(new Date().getFullYear()), Y = S.bk.filter(b => b.property_id === p.id && b.status === 'confirmed' && b.check_in.slice(0, 4) === yr);
      const head = ['Настаняване', 'Напускане', 'Нощи', 'Източник', 'Гост', 'Гости', 'Сума €', 'Платено €', 'Начин на плащане'];
      dl(`ogledko-nap-${yr}.csv`, '﻿' + [head, ...Y.map(b => [dmy(b.check_in), dmy(b.check_out), nights(b.check_in, b.check_out), SRC[b.source], b.guest_name || '', b.guests || '', b.total ?? '', b.paid_amount ?? '', b.pay_method || ''])].map(r => r.map(csvq).join(';')).join('\r\n')); return }
    if (RO()) { toast(T('Режим на преглед: промените са изключени')); return }
    if (t.hasAttribute('data-stesti')) { const R = estiRows(p, st); if (!R.length) { toast(T('Няма гости с данни за този период')); return }
      if (!st.esti_uin) toast(T('Въведете УИН на обекта в ЕСТИ'));
      const head = ['УИН на обекта', 'Данни за', 'Гражданство', 'Име', 'Презиме', 'Фамилия', 'Пол', 'ЕГН/ЛНЧ', 'Дата на раждане', 'Вид документ', 'Номер на документ', 'Дата на издаване', 'Дата на регистрация', 'Дата на пристигане', 'Дата на отпътуване', 'Етаж', 'Стая', 'Средна цена на нощувка', 'Туристически пакет'];
      dl(`esti-${today()}.csv`, [head, ...R.map(r => r.cells)].map(r => r.map(csvq).join(';')).join('\r\n'));
      const ids = R.map(r => r.g.id), r = await q(sb.from('stay_guests').update({ esti_at: new Date().toISOString(), esti_dirty: false }).in('id', ids).select());
      if (r) for (const x of r) Object.assign(S.gs.find(y => y.id === x.id) || {}, x); rerender(); return }
    if (t.hasAttribute('data-stgreq')) { if (await saveSet({ guest_data_req: !st.guest_data_req })) rerender(); return }
    if (t.hasAttribute('data-stlsave')) { const v = id => (document.getElementById(id) || {}).value, on = id => (document.querySelector('#' + id + ' .on') || {}).dataset?.v, patch = {};
      if (v('lw_uin') !== undefined) patch.esti_uin = v('lw_uin').trim() || null;
      if (v('lw_rate') !== undefined) { const r = num(v('lw_rate')); patch.tax_rate = r }
      if (document.getElementById('lw_ck')) { patch.cat_kind = on('lw_ck') || 'none'; patch.cat_no = v('lw_no').trim() || null; patch.cat_date = v('lw_cd') || null; const cs = num(v('lw_cs')); patch.cat_stars = cs && cs >= 1 && cs <= 5 ? cs : null }
      if (document.getElementById('lw_nap')) patch.nap_mode = on('lw_nap') || 'zddfl';
      if (await saveSet(patch)) { toast(T('Запазено')); rerender() } return }
    if (t.dataset.sttax) { const m = t.dataset.sttax, k = p.id + '|' + m, x = S.tax[k], paid = !(x && x.paid_at);
      const r = await q(sb.from('stay_tax').upsert({ property_id: p.id, ym: m, owner_id: user.id, nights: +t.dataset.n || 0, amount: num(t.dataset.a), paid_at: paid ? new Date().toISOString() : null }).select().single());
      if (r) { S.tax[k] = r; rerender() } return }
  });

  // ---------- actions ----------
  async function q(x) { const r = await x; if (r.error) { toast(r.error.message.includes('stay_overlap') ? T('В този период вече има бронь.') : T('Грешка') + ': ' + r.error.message); return null } return r.data ?? true }
  const rerender = () => render();
  async function setDays(patch) {
    const p = S.pid, [a, b0] = S.b ? (S.a <= S.b ? [S.a, S.b] : [S.b, S.a]) : [S.a, S.a], rows = [];
    for (let d = a; d <= b0; d = add(d, 1)) { const o = S.days[p + '|' + d] || {}; rows.push({ property_id: p, day: d, owner_id: user.id, price: o.price ?? null, closed: !!o.closed, ...patch }) }
    const r = await q(sb.from('stay_days').upsert(rows).select()); if (!r) return;
    for (const x of r) S.days[x.property_id + '|' + x.day] = x;
    toast(T('Запазено')); rerender();
  }
  function readRules(st) {
    const v = id => (document.getElementById(id) || {}).value;
    const md = s => { const m = String(s || '').trim().match(/^(\d{1,2})[.\/-](\d{1,2})$/); return m ? m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : null };
    const seasons = [...document.querySelectorAll('#sr_z .stz')].map(r => { const g = k => r.querySelector(`[data-z="${k}"]`).value; return { name: g('name').trim(), from: md(g('from')), to: md(g('to')), price: num(g('price')) } }).filter(z => z.from && z.to && z.price != null);
    return { base_price: num(v('sr_base')), weekend_add: num(v('sr_we')) || 0, min_nights: Math.max(1, Math.min(60, num(v('sr_min')) || 1)), max_guests: num(v('sr_g')), checkin: v('sr_in') || '14:00', checkout: v('sr_out') || '11:00', long_from: num(v('sr_lf')), long_pct: num(v('sr_lp')), cleaning_fee: num(v('sr_cf')), seasons, updated_at: new Date().toISOString() };
  }
  async function saveSet(patch) { const r = await q(sb.from('stay_settings').update(patch).eq('property_id', S.pid).select().single()); if (r) { S.set[S.pid] = r; return r } return null }

  document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('stdet')) S.det = e.target.open }, true);
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-stpick]')) { S.pid = e.target.value; S.a = S.b = S.open = null; rerender() } });
  document.addEventListener('click', async e => {
    if (typeof tab === 'undefined' || tab !== 'stay' || !e.target.closest) return;
    const t = e.target.closest('[data-stday],[data-stm],[data-stmode],[data-stclear],[data-stclose],[data-stbk],[data-stsetp],[data-stresetp],[data-stclosed],[data-stbook],[data-stpaid],[data-stcancel],[data-ston],[data-stsave],[data-sten],[data-stzadd],[data-stzdel],[data-stsw],[data-stsync],[data-stcopy],#st_gpaid button,[data-stv],[data-stf],[data-stbk2],[data-stpq],[data-stpsave],[data-stdep],[data-stml],[data-strem],[data-stmcopy],[data-stprint],[data-stiban],[data-stterms],#tm_mode button,#tm_cp button');
    if (!t) return;
    const st = S.set[S.pid];
    if (t.closest('#tm_mode,#tm_cp')) { t.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === t)); if (t.closest('#tm_cp')) document.getElementById('tm_cpt').textContent = policyText({ ...st, cancel_policy: t.dataset.v }, OG_LANG === 'ru' ? 'ru' : OG_LANG === 'en' ? 'en' : 'bg'); return }
    if (t.dataset.stv) { S.v = t.dataset.stv; S.a = S.b = null; if (S.v !== 'bk' && S.v !== 'cal') S.open = null; if (S.v === 'clean') await loadCl().catch(() => null); if (S.v === 'adv') await loadAdv().catch(() => null); if (S.v === 'law') await loadLaw().catch(() => null); rerender(); return }
    if (t.dataset.stf) { S.f = t.dataset.stf; rerender(); return }
    if (t.dataset.stbk2) { S.v = 'bk'; S.f = 'unpaid'; S.open = t.dataset.stbk2; rerender(); scrollTo(0, 0); return }
    if (t.dataset.stpq) { document.getElementById('sp_paid').value = t.dataset.stpq; return }
    if (t.dataset.stml) { S.mlang = t.dataset.stml; rerender(); return }
    if (t.hasAttribute('data-stmcopy')) { const v = document.getElementById('sp_msg').value; try { await navigator.clipboard.writeText(v); toast(T('Копирано')) } catch (_) { document.getElementById('sp_msg').select() } markReminded(); return }
    if (t.hasAttribute('data-stprint')) { const b = S.bk.find(x => x.id === S.open); printConfirm(b, st, S.mlang || (OG_LANG === 'ru' ? 'ru' : OG_LANG === 'en' ? 'en' : 'bg')); return }
    if (t.hasAttribute('data-strem')) { markReminded(); return }
    if (t.closest('#st_gpaid')) { t.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === t)); return }
    if (t.dataset.stm) { const [y, m] = S.ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + Number(t.dataset.stm), 1)); S.ym = iso(d).slice(0, 7); rerender(); return }
    if (t.dataset.stday) {
      const d = t.dataset.stday, bk = bookingOn(S.pid, d);
      if (bk && !S.a) { S.open = bk.id; rerender(); return }
      S.open = null;
      if (!S.a || S.b) { S.a = d; S.b = null } else if (d === S.a) { S.b = null } else S.b = d;
      rerender(); return
    }
    if (t.dataset.stbk) { S.open = t.dataset.stbk; S.a = S.b = null; rerender(); scrollTo(0, 0); return }
    if (t.dataset.stmode) { S.mode = t.dataset.stmode; rerender(); return }
    if (t.hasAttribute('data-stclear') || t.hasAttribute('data-stclose')) { S.a = S.b = S.open = null; rerender(); return }
    if (t.dataset.stzadd != null && t.hasAttribute('data-stzadd')) { document.getElementById('sr_z').insertAdjacentHTML('beforeend', zr({})); return }
    if (t.hasAttribute('data-stzdel')) { t.closest('.stz').remove(); return }
    if (RO()) { toast(T('Режим на преглед: промените са изключени')); return }
    if (t.dataset.ston) {
      const base = num(document.getElementById('st_base').value); if (!base) { toast(T('Въведете цена за нощ')); return }
      const r = await q(sb.from('stay_settings').upsert({ property_id: t.dataset.ston, owner_id: user.id, base_price: base, min_nights: Math.max(1, num(document.getElementById('st_min').value) || 1), max_guests: num(document.getElementById('st_g').value) }).select().single());
      if (r) { S.set[r.property_id] = r; toast(T('Нощувките са включени')); rerender() } return
    }
    if (t.hasAttribute('data-stsetp')) { const v = num(document.getElementById('st_dp').value); if (v == null) { toast(T('Въведете цена за нощ')); return } await setDays({ price: v }); return }
    if (t.hasAttribute('data-stresetp')) { await setDays({ price: null }); return }
    if (t.dataset.stclosed != null && t.hasAttribute('data-stclosed')) { await setDays({ closed: t.dataset.stclosed === '1' }); return }
    if (t.hasAttribute('data-stbook')) {
      const [a, b0] = S.b ? (S.a <= S.b ? [S.a, S.b] : [S.b, S.a]) : [S.a, S.a], out = S.b ? b0 : add(a, 1);
      const pv = (document.querySelector('#st_gpaid .on') || {}).dataset?.v || 'no', tt = num(document.getElementById('st_gt').value), paid_amount = pv === 'full' ? (tt || 0) : pv === 'part' ? prepayOf(st, { total: tt }) : 0;
      const r = await q(sb.from('stay_bookings').insert({ property_id: S.pid, owner_id: user.id, source: 'manual', check_in: a, check_out: out, guest_name: document.getElementById('st_gn').value.trim() || null, guest_phone: document.getElementById('st_gp').value.trim() || null, guests: num(document.getElementById('st_gc').value), total: tt, paid_amount }).select().single());
      if (r) { S.bk.push(r); S.bk.sort((x, y) => x.check_in < y.check_in ? -1 : 1); S.a = S.b = null; S.open = r.id; toast(T('Бронята е запазена')); rerender() } return
    }
    if (t.dataset.stpaid) { const b = S.bk.find(x => x.id === S.open); const r = await q(sb.from('stay_bookings').update({ paid: t.dataset.stpaid }).eq('id', b.id).select().single()); if (r) { Object.assign(b, r); rerender() } return }
    if (t.hasAttribute('data-stpsave')) { const b = S.bk.find(x => x.id === S.open); const r = await q(sb.from('stay_bookings').update({ total: num(document.getElementById('sp_tot').value), paid_amount: num(document.getElementById('sp_paid').value) || 0, pay_method: document.getElementById('sp_m').value || null }).eq('id', b.id).select().single()); if (r) { Object.assign(b, r); toast(T('Запазено')); rerender() } return }
    if (t.dataset.stdep) { const b = S.bk.find(x => x.id === S.open); const r = await q(sb.from('stay_bookings').update({ deposit_state: t.dataset.stdep }).eq('id', b.id).select().single()); if (r) { Object.assign(b, r); rerender() } return }
    if (t.hasAttribute('data-stcancel')) { const b = S.bk.find(x => x.id === S.open), rf = refundOf(st, b);
      if (!confirm(T('Да откажем ли бронята? Дните ще станат свободни.') + (Number(b.paid_amount) > 0 ? '\n' + T('По условията за отказ на госта се връщат') + ' ' + fmtEur(rf) + '.' : ''))) return;
      const r = await q(sb.from('stay_bookings').update({ status: 'cancelled', refund_eur: Number(b.paid_amount) > 0 ? rf : null }).eq('id', b.id).select().single()); if (r) { Object.assign(b, r); S.open = null; rerender() } return }
    if (t.hasAttribute('data-stiban')) { const v = document.getElementById('sp_iban').value.replace(/\s/g, '').toUpperCase(); if (v && !/^[A-Z]{2}[0-9]{2}[A-Z0-9]{8,30}$/.test(v)) { toast(T('Проверете IBAN')); return } if (await saveSet({ payout_iban: v || null, payout_name: document.getElementById('sp_pn').value.trim() || null })) { toast(T('Запазено')); rerender() } return }
    if (t.hasAttribute('data-stterms')) { const g = id => (document.querySelector('#' + id + ' .on') || {}).dataset?.v;
      if (await saveSet({ pay_mode: g('tm_mode') || 'prepay', prepay_pct: Math.max(0, Math.min(100, num(document.getElementById('tm_pct').value) ?? 30)), balance_days: Math.max(0, Math.min(60, num(document.getElementById('tm_bd').value) || 0)), deposit_eur: num(document.getElementById('tm_dep').value), cancel_policy: g('tm_cp') || 'moderate', pay_note: document.getElementById('tm_note').value.trim() || null })) { toast(T('Запазено')); rerender() } return }
    if (t.hasAttribute('data-stsave')) { if (await saveSet(readRules(st))) { toast(T('Запазено')); rerender() } return }
    if (t.dataset.sten != null && t.hasAttribute('data-sten')) { if (await saveSet({ enabled: t.dataset.sten === '1' })) rerender(); return }
    if (t.dataset.stsw) { const k = t.dataset.stsw, col = k === 'rada' ? 'rada_guests' : 'sync_' + k; if (await saveSet({ [col]: !st[col] })) rerender(); return }
    if (t.hasAttribute('data-stcopy')) { try { await navigator.clipboard.writeText(icalUrl(st)); toast(T('Копирано')) } catch (_) { document.getElementById('sy_our').select() } return }
    if (t.hasAttribute('data-stsync')) {
      const lk = id => { const e = document.getElementById(id); return e ? (e.value.trim() || null) : undefined };
      const patch = {}; const b = lk('sy_booking'), a = lk('sy_airbnb');
      for (const [k, v, re] of [['ical_booking', b, /^https:\/\/([a-z0-9-]+\.)*booking\.com\//i], ['ical_airbnb', a, /^https:\/\/([a-z0-9-]+\.)*airbnb\.[a-z.]+\//i]]) { if (v === undefined) continue; if (v && !re.test(v)) { toast(T('Връзката не изглежда като календар на') + ' ' + (k === 'ical_booking' ? 'Booking' : 'Airbnb')); return } patch[k] = v }
      if (!(await saveSet(patch))) return;
      t.disabled = true; try { const j = await fn({ action: 'stay_sync', property_id: S.pid }); toast(j.error ? T('Грешка') + ': ' + j.error : T('Синхронизирано') + ': ' + j.imported); await load() } catch (err) { toast(T('Грешка') + ': ' + err.message) }
      rerender(); return
    }
  });

  window.OST = { load, render: render_, show, S };
})();
