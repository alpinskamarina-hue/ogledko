// Огледко Owner · Нощувки (посуточно), блок 1: календар, цени, правила, брони, синхронизация с Booking/Airbnb (061_short_stay.sql).
// Runs inside /owner/app/ and uses its globals: D, prof, user, sb, fn, T, esc, fmtEur, toast, ptitle, OWN_CITY, isRent, render, VIEW_AS.
(function () {
  const S = { set: {}, days: {}, bk: [], pid: null, ym: null, a: null, b: null, mode: 'price', open: null, err: null };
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
    const [a, b, c] = await Promise.all([
      sb.from('stay_settings').select('*').in('property_id', ids),
      sb.from('stay_days').select('*').in('property_id', ids).gte('day', from).limit(5000),
      sb.from('stay_bookings').select('*').in('property_id', ids).gte('check_out', from).order('check_in').limit(2000)]);
    if (a.error) { S.err = a.error.message; return }
    for (const x of a.data || []) S.set[x.property_id] = x;
    for (const x of b.data || []) S.days[x.property_id + '|' + x.day] = x;
    S.bk = b.error ? [] : (c.data || []);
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
     <div class="stgrid"><div>${cal(p, st)}${panel(p, st)}</div><div>${upcoming(p, st)}${rules(p, st)}${sync(p, st)}</div></div>`;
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
    if (S.open) {
      const b = S.bk.find(x => x.id === S.open); if (!b) { S.open = null; return '' }
      const n = nights(b.check_in, b.check_out), ext = b.source === 'booking' || b.source === 'airbnb';
      return `<div class="card stpan"><div class="bar2" style="margin:0"><b style="flex:1;font-size:16px">${esc(b.guest_name || SRC[b.source])}</b><span class="tag ${ext ? 'l' : 'ok'}">${esc(T(SRC[b.source]))}</span></div>
       <div class="s" style="margin:4px 0 10px">${esc(fmtD(b.check_in))} – ${esc(fmtD(b.check_out))} · ${n} ${T(n === 1 ? 'нощ' : 'нощи')}${b.guests ? ' · ' + b.guests + ' ' + T('гости') : ''}${b.total ? ' · ' + esc(fmtEur(b.total)) : ''}</div>
       ${b.guest_phone ? `<div class="s">${T('Телефон')}: <a href="tel:${esc(b.guest_phone)}">${esc(b.guest_phone)}</a></div>` : ''}${b.note ? `<div class="s">${esc(b.note)}</div>` : ''}
       ${ext ? `<div class="s" style="margin-top:8px">${T('Бронята идва от')} ${esc(SRC[b.source])}. ${T('Промени и отказ се правят там, тук се обновява сама.')}</div>` :
        `<div class="seg" style="margin-top:10px">${['no', 'part', 'full'].map(k => `<button class="${b.paid === k ? 'on' : ''}" data-stpaid="${k}">${T(PAID[k])}</button>`).join('')}</div>
         <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn s sm" data-stcancel>${T('Откажи бронята')}</button><button class="btn g sm" data-stclose>${T('Затвори')}</button></div>
         <div class="s" style="margin-top:8px">${T('Онлайн плащане с карта')} <span class="tag w">${T('скоро')}</span></div>`}</div>`;
    }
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
    const t = e.target.closest('[data-stday],[data-stm],[data-stmode],[data-stclear],[data-stclose],[data-stbk],[data-stsetp],[data-stresetp],[data-stclosed],[data-stbook],[data-stpaid],[data-stcancel],[data-ston],[data-stsave],[data-sten],[data-stzadd],[data-stzdel],[data-stsw],[data-stsync],[data-stcopy],#st_gpaid button');
    if (!t) return;
    const st = S.set[S.pid];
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
      const paid = (document.querySelector('#st_gpaid .on') || {}).dataset?.v || 'no';
      const r = await q(sb.from('stay_bookings').insert({ property_id: S.pid, owner_id: user.id, source: 'manual', check_in: a, check_out: out, guest_name: document.getElementById('st_gn').value.trim() || null, guest_phone: document.getElementById('st_gp').value.trim() || null, guests: num(document.getElementById('st_gc').value), total: num(document.getElementById('st_gt').value), paid }).select().single());
      if (r) { S.bk.push(r); S.bk.sort((x, y) => x.check_in < y.check_in ? -1 : 1); S.a = S.b = null; S.open = r.id; toast(T('Бронята е запазена')); rerender() } return
    }
    if (t.dataset.stpaid) { const b = S.bk.find(x => x.id === S.open); const r = await q(sb.from('stay_bookings').update({ paid: t.dataset.stpaid }).eq('id', b.id).select().single()); if (r) { Object.assign(b, r); rerender() } return }
    if (t.hasAttribute('data-stcancel')) { if (!confirm(T('Да откажем ли бронята? Дните ще станат свободни.'))) return; const b = S.bk.find(x => x.id === S.open); const r = await q(sb.from('stay_bookings').update({ status: 'cancelled' }).eq('id', b.id).select().single()); if (r) { Object.assign(b, r); S.open = null; rerender() } return }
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
