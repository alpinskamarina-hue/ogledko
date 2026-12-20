// Listing strength ("Сила на обявата"): how complete a property card is, 0–100.
// Nothing is required to save. Missing "must" items are highlighted with the reason buyers care,
// "good" items add the rest. Source text is Bulgarian; i18n.js translates it.
// OGQ.score(p, {photos:n}) → {pct, lvl, items:[{k,l,w,got,must,why,go}], miss}
(function () {
  const APT = ['Апартамент', 'Студио', 'Мезонет'];
  const LIVE = [...APT, 'Къща'];
  const WHY = { reg: 'Първият въпрос за парцел: в регулация ли е.', util: 'Ток и вода решават дали може да се строи веднага.', suit: 'Без това обявата не излиза в търсенето за офис или магазин.',
    gtype: 'Гараж или паркомясто, подземно или открито: купувачите търсят точно така.', atype: 'Нива, лозе или гора: различни купувачи.', level: 'Подземно или на открито.',
    yard: 'Дворът е сред първите въпроси за къща.', year: 'Годината на строеж влияе на цената.', cond: 'Нужен ли е ремонт: това пита всеки купувач.', heat: 'Отоплението е важно за сметките.',
    purp: 'Какво може да се строи: къща, вила или хотел.', pdoc: 'Виза и проект спестяват месеци на купувача.', gfeat: 'Автоматична врата, ток, зарядна станция.', cfeat: 'Витрина и трифазен ток решават за търговците.', autil: 'Вода и път до земята.' };
  const has = v => v != null && String(v).trim() !== '' && !(typeof v === 'number' && !v);
  function items(p, o) {
    o = o || {};
    const n = o.photos != null ? o.photos : (p.photos || []).length;
    const rent = p.deal === 'Наем', apt = APT.includes(p.type), live = LIVE.includes(p.type), house = p.type === 'Къща';
    const furn = p.furniture === 'Обзаведен' || p.furniture === 'Частично обзаведен';
    const dl = (p.desc_bg || '').trim().length;
    const fr = ['desc_ru', 'desc_en'].filter(k => (p[k] || '').trim().length >= 80).length;
    const L = [
      { k: 'photos', l: 'Снимки', w: 18, must: 1, got: Math.min(1, n / 8), go: 'p_files',
        cnt: n ? n + '/8' : '', why: n ? 'Добавете до 8+: всички стаи, баня, кухня, гледка, вход.' : 'Без снимки обявата почти не се отваря. Нужни са поне 8.' },
      { k: 'price', l: 'Цена', w: 10, must: 1, got: +has(p.price), go: 'p_price', why: 'Без цена повечето купувачи превъртат нататък.' },
      { k: 'area', l: 'Площ', w: 8, must: 1, got: +has(p.area), go: 'p_area', why: 'Купувачите филтрират по площ. Без нея обявата не излиза в търсенето.' },
      { k: 'map', l: 'Точка на картата', w: 12, must: 1, got: +(p.lat != null && p.lat !== ''), go: 'p_map',
        why: 'Огледко само изчислява разстоянията до морето, училища, магазини и спирки. Клиентите виждат района, не адреса.' },
      { k: 'district', l: 'Квартал', w: 6, must: 1, got: +has(p.district), go: 'p_district', why: 'Първият въпрос на купувача е „къде“.' },
      live && { k: 'furn', l: 'Обзавеждане', w: 6, must: 1, got: +has(p.furniture), go: 'p_furn',
        why: rent ? 'Наемателите търсят първо по обзавеждане.' : 'Купувачите питат веднага: с мебели ли е.' },
      live && furn && { k: 'equip', l: 'Мебел и техника', w: 6, must: o.eqGo ? 1 : 0, got: Math.min(1, (p.equipment || []).length / 4), go: o.eqGo || null,
        why: o.eqGo ? 'Отговаря на „има ли пералня, климатик“ преди огледа. Рада ги намира по снимките.' : o.eqSaved ? 'Отбелязва се в картата на имота: Рада ги намира по снимките.' : 'След запазване Рада ще намери мебелта и техниката по снимките.' },
      { k: 'desc', l: 'Описание на български', w: 10, must: 1, got: Math.min(1, dl / 300), go: 'p_desc_bg',
        why: dl ? 'Кратко е. Поне 300 знака: ИИ го пише за секунди.' : 'Без описание обявата изглежда празна. ИИ го пише за секунди.' },
      ['Апартамент', 'Мезонет'].includes(p.type) && { k: 'rooms', l: 'Стаи', w: 5, got: +has(p.rooms), go: 'p_rooms', why: 'Купувачите търсят по брой стаи.' },
      apt && { k: 'floor', l: 'Етаж', w: 4, got: +has(p.floor), go: 'p_floor', why: 'Етажът е сред първите въпроси.' },
      (apt || ['Офис', 'Магазин', 'Гараж'].includes(p.type)) && !rent && { k: 'constr', l: 'Строителство', w: 4, got: +has(p.construction), go: 'p_constr', why: 'Тухла или панел: важно за цената, нужно и за alo.bg.' },
      house && { k: 'hfl', l: 'Етажност', w: 2, got: +has(p.house_floors), go: 'p_hfl', why: 'Колко етажа е къщата.' },
      { k: 'addr', l: 'Адрес', w: 3, got: +has(p.address), go: 'p_address', why: 'За точката и огледите. Клиентите не го виждат.' },
      { k: 'foreign', l: 'Описание на руски и английски', w: 6, got: fr / 2, go: 'p_desc_ru', why: 'Купувачите от чужбина четат на своя език. ИИ превежда с едно натискане.' },
      { k: 'extra', l: 'Особености', w: 3, got: +(has(p.extra) || (p.features || []).length > 0), go: 'p_extra', why: 'Гледка, асансьор, паркинг: това продава.' },
      // поля своего типа (assets/og-types.js): регуляция участка, вид гаража, категория земли…
      ...(window.OGT ? OGT.quality(p).map(x => ({ k: 't_' + x.id, l: x.l, w: x.r ? 6 : 2, must: x.r ? 1 : 0, got: +x.got, go: 'p_' + x.id, why: WHY[x.id] || 'Купувачите филтрират и по това поле.' })) : []),
    ].filter(Boolean);
    return L;
  }
  function score(p, o) {
    const L = items(p, o);
    const tot = L.reduce((s, x) => s + x.w, 0), got = L.reduce((s, x) => s + x.w * x.got, 0);
    const pct = Math.round(got / tot * 100);
    L.forEach(x => { x.gain = Math.round(x.w * (1 - x.got) / tot * 100) });
    const miss = L.filter(x => x.got < 1).sort((a, b) => b.must - a.must || b.gain - a.gain);
    const lvl = pct >= 100 ? 'top' : pct >= 80 ? 'good' : pct >= 50 ? 'mid' : 'low';
    return { pct, lvl, items: L, miss, must: miss.filter(x => x.must) };
  }
  const LV = { low: 'Слаба обява', mid: 'Средна обява', good: 'Силна обява', top: 'Отлична обява' };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Full block: used in the property form and on the property card.
  function box(q, opt) {
    opt = opt || {};
    const show = opt.all ? q.miss : q.miss.slice(0, opt.max || 4), more = q.miss.length - show.length;
    const row = x => `<button type="button" class="ogq-it${x.must ? ' m' : ''}" ${x.go ? `data-ogqgo="${x.go}"` : 'disabled'}><i></i><span class="tx"><b>${esc(x.l)}</b>${x.cnt ? ` <span class="c" data-noi18n>${esc(x.cnt)}</span>` : ''}<small>${esc(x.why)}</small></span>${x.gain ? `<em data-noi18n>+${x.gain}%</em>` : ''}</button>`;
    const head = q.pct >= 100
      ? '<span class="s">Всичко е попълнено. Такива обяви събират най-много обаждания.</span>'
      : q.must.length
        ? `<span class="s">Без отбелязаното в червено купувачите рядко се обаждат.</span>`
        : `<span class="s">Основното е готово. Още малко и обявата ще е отлична.</span>`;
    return `<div class="ogq ${q.lvl}${opt.cls ? ' ' + opt.cls : ''}" id="${opt.id || ''}">
 <div class="ogq-h"><div class="ogq-n" data-noi18n>${q.pct}%</div><div style="flex:1;min-width:0"><b>${LV[q.lvl]}</b><div class="ogq-bar"><i style="width:${q.pct}%"></i></div></div>${opt.btn || ''}</div>
 ${head}
 ${show.length ? `<div class="ogq-l">${show.map(row).join('')}</div>` : ''}
 ${more > 0 ? `<button type="button" class="link ogq-more" data-ogqall><span>Още</span> <span data-noi18n>${more}</span></button>` : ''}
</div>`;
  }
  // Slim sticky meter for long forms.
  function stick(q) {
    return `<div class="ogq-stk ${q.lvl}"><b data-noi18n>${q.pct}%</b><span>${LV[q.lvl]}</span><div class="ogq-bar"><i style="width:${q.pct}%"></i></div></div>`;
  }
  // Tiny meter for list cards.
  function mini(q) {
    return `<div class="ogq-mini ${q.lvl}" title="${esc(LV[q.lvl])}"><div class="ogq-bar"><i style="width:${q.pct}%"></i></div><span data-noi18n>${q.pct}%</span></div>`;
  }

  const CSS = `.ogq{border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:0 0 14px;background:var(--card,#fff)}
.ogq-h{display:flex;gap:12px;align-items:center;margin-bottom:4px}.ogq-h b{font-size:15px}
.ogq-n{font:800 26px/1 Unbounded,Manrope,system-ui,sans-serif;min-width:64px;color:var(--q)}
.ogq-bar{height:8px;border-radius:9px;background:var(--line);overflow:hidden;margin-top:6px}.ogq-bar i{display:block;height:100%;background:var(--q);border-radius:9px;transition:width .35s}
.ogq{--q:var(--brand)}.ogq.mid,.ogq-mini.mid{--q:var(--warn)}.ogq.good,.ogq-mini.good{--q:var(--warn)}.ogq.top,.ogq-mini.top{--q:var(--ok)}.ogq-mini{--q:var(--brand)}
.ogq.low{background:var(--brand-soft);border-color:transparent}
.ogq>.s{display:block;font-size:13px;margin:2px 0 6px}
.ogq-l{display:grid;gap:6px}
.ogq-it{display:flex;gap:10px;align-items:flex-start;text-align:left;width:100%;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px 10px;cursor:pointer;color:inherit;font:inherit;min-height:0}
.ogq-it:disabled{cursor:default;opacity:1}
.ogq-it>i{flex:none;width:9px;height:9px;margin-top:5px;transform:rotate(45deg);border:1.75px solid var(--mute);border-radius:2px}
.ogq-it.m>i{border-color:var(--brand);background:var(--brand)}
.ogq-it .tx{flex:1;min-width:0}.ogq-it b{font-size:14px}.ogq-it .c{font-size:12px;color:var(--mute);font-weight:700}
.ogq-it small{display:block;font-size:12.5px;color:var(--mute);line-height:1.35;margin-top:1px}
.ogq-it em{flex:none;font-style:normal;font-weight:800;font-size:13px;color:var(--q);margin-top:1px}
.ogq-it:not(:disabled):hover{border-color:var(--brand)}
.ogq-more{margin-top:6px;font-size:13px}
.ogq-mini{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:12px;font-weight:800;color:var(--q)}.ogq-mini .ogq-bar{flex:1;margin:0;height:5px}
.ogq-need>input,.ogq-need>select,.ogq-need>textarea,#p_map.ogq-need{border-color:var(--brand)!important;box-shadow:0 0 0 3px var(--brand-soft)}
.ogq-flash{animation:ogqf 1.2s}@keyframes ogqf{0%,60%{box-shadow:0 0 0 4px var(--brand)}100%{box-shadow:none}}
.ogq-stkw{position:sticky;top:0;z-index:5;height:0;transition:opacity .2s}.ogq-stkw.off{opacity:0;pointer-events:none}.ogq-stk{display:flex;align-items:center;gap:8px;margin:-6px -6px 10px;padding:8px 10px;border-radius:10px;background:var(--card,#fff);box-shadow:0 2px 10px rgba(0,0,0,.08);font-size:13px;font-weight:700;--q:var(--brand)}.ogq-stk.mid,.ogq-stk.good{--q:var(--warn)}.ogq-stk.top{--q:var(--ok)}.ogq-stk b{color:var(--q);font-size:15px}.ogq-stk span{white-space:nowrap}.ogq-stk .ogq-bar{flex:1;margin:0;height:6px}
.ogq-it.hq{align-items:center;padding:10px 12px}.ogq-it.hq em{color:var(--brand)}.ogq-it.hq .ogq-mini{margin-top:4px;max-width:220px}
.ogq-save{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}`;
  if (!document.getElementById('ogq-css')) { const st = document.createElement('style'); st.id = 'ogq-css'; st.textContent = CSS; document.head.appendChild(st); }
  window.OGQ = { score, items, box, mini, stick, LV, on: p => !['Продаден', 'Отдаден', 'Архив'].includes(p.status) };
})();
