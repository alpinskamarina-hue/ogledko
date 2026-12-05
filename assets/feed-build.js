// Огледко Build — «Ход на строежа»: construction feed (block readiness + updates with photos).
// One renderer for the cabinet, the portal project page and the broker page (047_build_updates.sql).
(function () {
  const T = s => (window.OG_T ? OG_T(s) : s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LANG = () => window.OG_LANG || 'bg';
  const LOC = () => window.OG_LOC || 'bg-BG';
  const photoUrl = x => !x ? '' : /^(https?:|blob:)/.test(x) ? x : x.startsWith('/storage/') ? (window.SB_URL || '') + x : x.startsWith('/') ? x : (window.SB_URL || '') + '/storage/v1/object/public/build/' + x;
  const loc = (u, k) => (LANG() === 'ru' && u[k + '_ru']) || (LANG() === 'en' && u[k + '_en']) || u[k] || '';
  const bname = n => LANG() === 'en' ? String(n || '').replace(/^Блок\s*/, 'Block ').replace(/А/g, 'A').replace(/Б/g, 'B').replace(/В/g, 'V') : String(n || '');
  const fdate = d => d ? new Date(d).toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const KIND = { progress: 'Напредък', act: 'Акт', news: 'Новина' };
  const ACT = { a14: 'Акт 14', a15: 'Акт 15', a16: 'Акт 16' };
  const AUD = { public: 'Всички', brokers: 'Само брокери', buyers: 'Само купувачи' };

  const css = `
.obf-bl{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;margin:0 0 14px}
.obf-b{border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--surface-2)}
.obf-b .h{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.obf-b .h b{font-size:15px}.obf-b .h span{font:700 20px var(--font-display);color:var(--ink)}
.obf-b .bar{height:8px;border-radius:99px;background:var(--line);overflow:hidden;margin:8px 0 6px}.obf-b .bar i{display:block;height:100%;background:linear-gradient(90deg,var(--brand),#e0485f);border-radius:99px}
.obf-b .s{font-size:12.5px;color:var(--mute)}
.obf{position:relative;display:flex;flex-direction:column;gap:14px;padding-left:22px;min-width:0}
.obf::before{content:'';position:absolute;left:6px;top:6px;bottom:6px;width:2px;background:var(--line)}
.obf-i{position:relative;min-width:0;overflow-wrap:anywhere}
.obf-i::before{content:'';position:absolute;left:-21px;top:5px;width:10px;height:10px;transform:rotate(45deg);background:var(--surface-2);border:2px solid var(--brand);border-radius:2px}
.obf-i.ia::before{background:var(--brand)}
.obf-i .m{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12.5px;color:var(--mute);margin-bottom:4px}
.obf-i .m .k{font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:10.5px;padding:2px 7px;border-radius:99px;background:var(--brand-soft);color:var(--brand-strong,var(--brand))}
.obf-i.ia .m .k{background:var(--brand-fill);color:#fff}
.obf-i .m .pc{font-weight:800;color:var(--ink)}
.obf-i .m .au{background:var(--warn-soft);color:var(--warn);font-weight:700;padding:2px 7px;border-radius:99px}
.obf-i h4{margin:0 0 4px;font-size:16px;line-height:1.3}
.obf-i p{margin:0;font-size:14.5px;line-height:1.5;white-space:pre-line}
.obf-ph{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px;margin-top:8px;max-width:560px}
.obf-ph button{aspect-ratio:4/3;border:0;border-radius:10px;background:var(--line) center/cover no-repeat;cursor:zoom-in;padding:0}
.obf-ph.one{grid-template-columns:minmax(0,1fr);max-width:420px}.obf-ph.one button{aspect-ratio:16/9}
.obf-i .ra{display:flex;gap:6px;margin-top:8px}
.obf-more{align-self:flex-start;margin-left:-22px}
.obf-lb{position:fixed;inset:0;z-index:200;background:rgba(10,8,6,.92);display:grid;place-items:center}
.obf-lb img{max-width:94vw;max-height:86vh;border-radius:8px}
.obf-lb button{position:absolute;background:rgba(255,255,255,.14);color:#fff;border:0;width:44px;height:44px;border-radius:50%;font-size:24px;cursor:pointer}
.obf-lb .x{top:16px;right:16px}.obf-lb .pv{left:16px;top:50%}.obf-lb .nx{right:16px;top:50%}
.obf-lb .c{position:absolute;bottom:18px;left:0;right:0;text-align:center;color:#fff;font-size:14px}
`;
  function addCss() { if (document.getElementById('obf-css')) return; const s = document.createElement('style'); s.id = 'obf-css'; s.textContent = css; document.head.appendChild(s); }

  function blocks(B, U) {
    if (!B || !B.length || !B.some(b => b.progress)) return '';
    const last = id => (U || []).find(u => u.building_id === id && u.progress != null);
    return `<div class="obf-bl">${B.map(b => { const l = last(b.id); const d = l ? l.happened_on : b.progress_at;
      return `<div class="obf-b"><div class="h"><b>${esc(bname(b.name))}</b><span>${b.progress || 0}%</span></div><div class="bar"><i style="width:${Math.max(0, Math.min(100, b.progress || 0))}%"></i></div><div class="s">${esc(T('готовност'))}${d ? ' · ' + esc(fdate(d)) : ''}</div></div>`; }).join('')}</div>`;
  }
  // o: {buildings, updates, limit, edit, audience, more}
  function html(o) {
    addCss();
    const U = o.updates || [], B = o.buildings || [];
    const bn = {}; for (const b of B) bn[b.id] = bname(b.name);
    const list = o.limit && !o.all ? U.slice(0, o.limit) : U;
    const items = list.map(u => {
      const ph = (u.photos || []).map(photoUrl).filter(Boolean);
      const title = loc(u, 'title'), body = loc(u, 'body');
      return `<div class="obf-i${u.kind === 'act' ? ' ia' : ''}"><div class="m"><span class="k">${esc(T(u.kind === 'act' && u.act ? ACT[u.act] : KIND[u.kind] || ''))}</span><span>${esc(fdate(u.happened_on))}</span>${u.building_id && bn[u.building_id] ? `<span>· ${esc(bn[u.building_id])}</span>` : ''}${u.progress != null ? `<span class="pc">· ${u.progress}%</span>` : ''}${o.audience && u.audience && u.audience !== 'public' ? `<span class="au">${esc(T(AUD[u.audience]))}</span>` : ''}</div>
        <h4>${esc(title)}</h4>${body ? `<p>${esc(body)}</p>` : ''}
        ${ph.length ? `<div class="obf-ph${ph.length === 1 ? ' one' : ''}">${ph.map((x, i) => `<button type="button" data-obfph="${esc(u.id)}:${i}" style="background-image:url('${esc(x)}')" aria-label="${esc(T('Снимка'))} ${i + 1}"></button>`).join('')}</div>` : ''}
        ${o.edit ? `<div class="ra"><button type="button" class="btn s sm" data-updedit="${esc(u.id)}">${esc(T('Редактирай'))}</button><button type="button" class="btn g sm" data-upddel="${esc(u.id)}">${esc(T('Изтрий'))}</button></div>` : ''}</div>`;
    }).join('');
    return `${blocks(B, U)}${U.length ? `<div class="obf">${items}${o.limit && !o.all && U.length > o.limit ? `<button type="button" class="btn s sm obf-more" data-obfmore>${esc(T('Покажи всички'))} (${U.length})</button>` : ''}</div>` : (o.empty ? `<div class="s">${esc(o.empty)}</div>` : '')}`;
  }
  // Lightbox for feed photos: call OGF.bind(() => updates) once per page
  function bind(get) {
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-obfph]'); if (!b) return;
      const [id, i] = b.dataset.obfph.split(':'); const u = (get() || []).find(x => String(x.id) === id); if (!u) return;
      const ph = (u.photos || []).map(photoUrl).filter(Boolean); let k = +i || 0;
      const d = document.createElement('div'); d.className = 'obf-lb';
      const draw = () => { d.innerHTML = `<img src="${esc(ph[k])}" alt=""><button class="x" aria-label="×">×</button>${ph.length > 1 ? '<button class="pv" aria-label="‹">‹</button><button class="nx" aria-label="›">›</button>' : ''}<div class="c">${esc(loc(u, 'title'))} · ${esc(fdate(u.happened_on))}${ph.length > 1 ? ` · ${k + 1}/${ph.length}` : ''}</div>`; };
      draw(); d.onclick = ev => { if (ev.target.closest('.pv')) { k = (k + ph.length - 1) % ph.length; draw(); } else if (ev.target.closest('.nx')) { k = (k + 1) % ph.length; draw(); } else if (ev.target.closest('.x') || ev.target === d || ev.target.tagName === 'IMG') d.remove(); };
      document.body.appendChild(d);
    });
  }
  // Sample feed for the ?demo pages: dates go back from today, the newest block readiness is copied to the blocks
  function demo(B) {
    const ago = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    const a = B[0] && B[0].id, b = B[1] && B[1].id;
    const U = [
      { id: 'up1', building_id: a, kind: 'progress', progress: 78, happened_on: ago(6), audience: 'public', photos: ['/assets/hero/sea.jpg'],
        title: 'Блок А: започна монтажът на дограмата', title_ru: 'Блок А: начался монтаж окон', title_en: 'Block A: window installation has started',
        body: 'Фасадната изолация е готова до 6-и етаж. Тази седмица започна монтажът на PVC дограмата отгоре надолу. На снимката — гледката от 8-и етаж.', body_ru: 'Утепление фасада готово до 6-го этажа. На этой неделе начали ставить окна ПВХ сверху вниз. На фото — вид с 8-го этажа.', body_en: 'Facade insulation is done up to the 6th floor. This week PVC window installation started from the top down. Photo: the view from the 8th floor.' },
      { id: 'up2', building_id: b, kind: 'progress', progress: 55, happened_on: ago(13), audience: 'public', photos: [],
        title: 'Блок Б: груб строеж на 6-и етаж', title_ru: 'Блок Б: каркас на 6-м этаже', title_en: 'Block B: structure reached the 6th floor',
        body: 'Бетонирана е плочата на последния етаж. Следва покривът.', body_ru: 'Залита плита последнего этажа. Дальше крыша.', body_en: 'The top-floor slab is poured. The roof is next.' },
      { id: 'up3', building_id: null, kind: 'news', happened_on: ago(20), audience: 'brokers', photos: [],
        title: 'Оглед на мострения апартамент за брокери', title_ru: 'Показ образцовой квартиры для брокеров', title_en: 'Show apartment tour for brokers',
        body: 'В събота от 11:00 показваме мострения апартамент А-3.2. Елате с клиенти.', body_ru: 'В субботу в 11:00 показываем образцовую квартиру А-3.2. Приходите с клиентами.', body_en: 'On Saturday at 11:00 we show the A-3.2 show apartment. Bring your clients.' },
      { id: 'up4', building_id: a, kind: 'act', act: 'a14', progress: 60, happened_on: ago(160), audience: 'public', photos: ['/assets/hero/sea-m.jpg', '/guide/cover.jpg'],
        title: 'Блок А получи Акт 14', title_ru: 'Блок А получил Акт 14', title_en: 'Block A received Act 14',
        body: 'Грубият строеж е приет от общината. Следващото плащане по разсрочването е при Акт 14.', body_ru: 'Каркас принят муниципалитетом. Следующий платёж по рассрочке — при Акте 14.', body_en: 'The rough structure has been accepted by the municipality. The next instalment is due at Act 14.' },
      { id: 'up6', building_id: a, kind: 'news', happened_on: ago(9), audience: 'buyers', photos: [],
        title: 'Избор на плочки и врати за купувачите', title_ru: 'Выбор плитки и дверей для покупателей', title_en: 'Choosing tiles and doors for buyers',
        body: 'До края на месеца изберете плочки за банята и интериорни врати в нашия шоурум или ни пишете тук. Без доплащане от стандартната колекция.', body_ru: 'До конца месяца выберите плитку для ванной и межкомнатные двери в нашем шоуруме или напишите нам здесь. Стандартная коллекция без доплаты.', body_en: 'By the end of the month, choose bathroom tiles and interior doors in our showroom or message us here. The standard range is included at no extra cost.' },
      { id: 'up5', building_id: null, kind: 'progress', happened_on: ago(300), audience: 'public', photos: [],
        title: 'Начало на строежа', title_ru: 'Начало стройки', title_en: 'Construction started',
        body: 'Изкопът и фундаментите са готови. Издадено е разрешение за строеж.', body_ru: 'Котлован и фундаменты готовы. Получено разрешение на строительство.', body_en: 'Excavation and foundations are done. The building permit has been issued.' }
    ];
    for (const x of B) { const l = U.find(u => u.building_id === x.id && u.progress != null); if (l) { x.progress = l.progress; x.progress_at = l.happened_on; } }
    return U;
  }
  window.OGF = { html, bind, demo, photoUrl, loc, KIND, ACT, AUD, fdate };
})();
