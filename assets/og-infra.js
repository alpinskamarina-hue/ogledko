/* Огледко — инфраструктура объекта (сграда, комплекс, имот).
   Значения хранятся в properties.features как болгарские подписи (как и раньше: 'Паркинг', 'Асансьор',
   'Морска гледка', 'Ново строителство'), поэтому подбор клиентов (match.js), портал и функция telegram
   продолжают работать. OGINF добавляет к ним ключ, подписи RU/EN и иконку в стиле «Шев»
   (сетка 24, линия 1.75, ромб, один красный «стежок»).
   Что рядом (море, школа, магазин, остановка, парк, больница) по-прежнему считается автоматически (nearby). */
(function () {
  const x = (cx, cy, s = 1.5) => `M${cx - s} ${cy - s}l${2 * s} ${2 * s}M${cx + s} ${cy - s}l${-2 * s} ${2 * s}`;
  const rh = (cx, cy, r) => `M${cx} ${cy - r}l${r} ${r}-${r} ${r}-${r}-${r}z`;
  const P = (d, cls, at = '') => `<path${cls ? ` class="${cls}"` : ''}${at} d="${d}"/>`;
  const A = d => P(d, 'a', ' stroke="#c8102e"');
  const S = d => P(d, 'a s', ' stroke="#c8102e" stroke-dasharray="1.1 3.5"');
  const M = d => P(d);
  const wave = (y, x0 = 3, x1 = 21, h = 1.75) => { let d = `M${x0} ${y}`; for (let i = x0, up = 1; i < x1 - .01; i += 2.25, up = !up) d += `l2.25 ${up ? -h : h}`; return d; };

  const ICON = {
    lift: M('M5 3.5h14v17H5zM12 3.5v17') + A('M7 11l1.75-1.75L10.5 11M13.5 13l1.75 1.75L17 13'),
    parking: M('M4 4h16v16H4z') + A('M9.5 16.5v-9h3.25a2.6 2.6 0 010 5.2H9.5'),
    garage: M('M3 20.5V9.5L12 4l9 5.5v11M7 20.5v-8h10v8') + S('M9 15.5h6M9 18.3h6'),
    gated: M('M4.5 20.5V8.5l1.75-2 1.75 2v12M11 20.5V8.5l1-1.2 1 1.2v12M16 20.5V8.5l1.75-2 1.75 2v12') + S('M3 12h18M3 17h18'),
    security: M('M12 3l7.5 3v5.5c0 4.6-3.2 7.9-7.5 9.5-4.3-1.6-7.5-4.9-7.5-9.5V6z') + A(rh(12, 11.6, 2.6)),
    cctv: M('M3.5 8.8l11.6-3.4 1.7 5.6-11.6 3.4zM10.3 12.9l1.1 3.6H6.5M4 14.5v6') + A('M18.6 6.6l2.4-.9M19.2 10.1l2.5.5'),
    reception: M('M3 20.5h18M4.5 17.5h15M5.8 17.5a6.2 6.2 0 0112.4 0M12 11.3V9M10.4 9h3.2') + A(x(12, 14.4, 1.1)),
    storage: M('M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9') + S('M8 6l8 4'),
    pool: M('M7.5 15V6a2 2 0 014 0M14.5 15V6a2 2 0 014 0M7.5 9h7M7.5 12.3h7') + A(wave(19)),
    gym: M('M6 8v8M9 6.5v11M15 6.5v11M18 8v8M3.5 12H6M18 12h2.5') + A('M9.5 12h5'),
    spa: M('M12 20c-4.2 0-7.6-2.6-8.5-6.6 3.8 0 6.9 2.3 8.5 6.6zM12 20c4.2 0 7.6-2.6 8.5-6.6-3.8 0-6.9 2.3-8.5 6.6z') + A('M12 4.5l3 6-3 8-3-8z'),
    kids: M('M3.5 20.5L8 4h8l4.5 16.5M10 4v9.5M14 4v9.5') + A('M8.8 13.5h6.4'),
    garden: M('M12 21v-8.5M12 12.5c0-4.2 3-7.3 7.5-7.8 0 4.7-3.4 7.8-7.5 7.8zM12 15c-.4-3.1-2.9-5.2-6.5-5.2 0 3.6 2.6 5.6 6.5 5.2') + S('M4 21h16'),
    bbq: M('M4 10h16c0 3.6-3.6 6.5-8 6.5S4 13.6 4 10zM8.2 15.6l-2 4.9M15.8 15.6l2 4.9M12 16.5v4') + A('M9.3 7.2c-.9-1 .9-2 0-3.2M14.7 7.2c-.9-1 .9-2 0-3.2'),
    balcony: M('M8 13.5V4h8v9.5M3 13.5h18M3 20.5h18M5 13.5v7M10 13.5v7M14 13.5v7M19 13.5v7') + A(x(12, 8.5, 1.2)),
    seaview: M('M3.5 4.5h17v15h-17z' + wave(16.3, 6, 18, 1.5)) + A(wave(12.3, 6, 18, 1.5)),
    mtnview: M('M3.5 4.5h17v15h-17zM6 16.8l4.3-5.6 2.9 3.8 1.9-2.4 3 4.2') + A(x(15.8, 8.6, 1.1)),
    heat: M('M3.5 11.5L12 4l8.5 7.5M5.5 10v10.5h13V10') + A('M9.6 18.4c-1-1.2 1-2.3 0-3.6M14.4 18.4c-1-1.2 1-2.3 0-3.6'),
    gas: M('M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 2.6-5.4 3.8-9.4 2 1.4 2.9 3.4 2.9 5.2 1-.8 1.6-2 1.7-3.2 2 1.8 3.6 4.4 3.6 7.4 0 3.2-2.4 5.6-6 5.6z') + A(rh(12, 16.6, 2.1)),
    newbuild: M('M6 21V4M6 4h14M6 7.6L9.6 4M15.5 4v5.2M3 21h7') + A(rh(15.5, 12, 2.3)),
    act16: M('M6 3.5h8.5l4 4v13H6zM14.5 3.5v4h4') + A('M9 14.2l2.2 2.2 4.3-4.3'),
    beach: M('M3.5 11.5C4.6 7 8 4 12 4s7.4 3 8.5 7.5zM12 4c-1.8 2-2.6 4.6-2.6 7.5M12 4c1.8 2 2.6 4.6 2.6 7.5M12 11.5v6') + A(wave(20)),
  };

  /* [ключ, BG (храним в features), RU, EN] по группам */
  const GROUPS = [
    ['bld', { bg: 'Сграда', ru: 'Дом', en: 'Building' }, [
      ['lift', 'Асансьор', 'Лифт', 'Lift'],
      ['parking', 'Паркинг', 'Парковка', 'Parking'],
      ['garage', 'Подземен гараж', 'Подземный гараж', 'Underground garage'],
      ['storage', 'Мазе / склад', 'Кладовая', 'Storage room'],
      ['newbuild', 'Ново строителство', 'Новостройка', 'New build'],
      ['act16', 'Акт 16', 'Акт 16 (дом сдан)', 'Completed (Act 16)'],
    ]],
    ['cpx', { bg: 'Комплекс', ru: 'Комплекс', en: 'Complex' }, [
      ['gated', 'Затворен комплекс', 'Закрытый комплекс', 'Gated complex'],
      ['security', 'Охрана 24/7', 'Охрана 24/7', '24/7 security'],
      ['cctv', 'Видеонаблюдение', 'Видеонаблюдение', 'CCTV'],
      ['reception', 'Рецепция', 'Ресепшн', 'Reception'],
      ['pool', 'Басейн', 'Бассейн', 'Pool'],
      ['gym', 'Фитнес', 'Фитнес', 'Gym'],
      ['spa', 'СПА', 'СПА', 'Spa'],
      ['kids', 'Детска площадка', 'Детская площадка', 'Playground'],
      ['garden', 'Зелен двор', 'Зелёный двор', 'Garden'],
      ['bbq', 'Барбекю зона', 'Зона барбекю', 'BBQ area'],
    ]],
    ['home', { bg: 'Имотът', ru: 'Квартира', en: 'The home' }, [
      ['balcony', 'Тераса', 'Терраса', 'Terrace'],
      ['seaview', 'Морска гледка', 'Вид на море', 'Sea view'],
      ['mtnview', 'Гледка към планина', 'Вид на горы', 'Mountain view'],
      ['beach', 'Първа линия', 'Первая линия', 'Beachfront'],
      ['heat', 'Централно отопление', 'Центральное отопление', 'Central heating'],
      ['gas', 'Газово отопление', 'Газовое отопление', 'Gas heating'],
    ]],
  ];

  const BY = {}, BYBG = {};
  for (const [, , items] of GROUPS) for (const [k, bg, ru, en] of items) { BY[k] = { k, bg, ru, en }; BYBG[bg] = BY[k]; }

  const L = lg => (lg === 'ru' || lg === 'en') ? lg : 'bg';
  function svg(k, o = {}) {
    const d = ICON[k]; if (!d) return '';
    const sz = o.size || 24;
    return `<svg class="ogi${o.mono ? ' ogi--mono' : ''}${o.cls ? ' ' + o.cls : ''}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${o.mono ? d.split(' stroke="#c8102e"').join('') : d}</svg>`;
  }
  /* подпись по сохранённому значению (BG) или ключу; неизвестное значение остаётся как есть */
  const label = (v, lg) => { const it = BYBG[v] || BY[v]; return it ? it[L(lg)] : String(v || ''); };
  const key = v => (BYBG[v] || BY[v] || {}).k || null;
  const groups = lg => GROUPS.map(([id, t, items]) => ({ id, t: t[L(lg)], items: items.map(([k]) => BY[k]) }));
  /* сохранённые features → [{k, bg, label, icon}] в порядке групп; свои значения в конце */
  function list(features, lg) {
    const have = new Set(features || []), out = [];
    for (const [, , items] of GROUPS) for (const [k, bg] of items) if (have.has(bg)) { out.push({ k, bg, label: BY[k][L(lg)], icon: svg(k) }); have.delete(bg); }
    for (const v of have) out.push({ k: null, bg: v, label: v, icon: '' });
    return out;
  }

  /* ── стили (свои, чтобы работало в Pro, Owner, живой ссылке и портале) ── */
  function css() {
    if (document.getElementById('oginf-css')) return;
    const st = document.createElement('style'); st.id = 'oginf-css';
    st.textContent = `.oginf-f{margin:0 0 14px}.oginf-f summary{list-style:none;cursor:pointer}.oginf-f summary::-webkit-details-marker{display:none}
.oginf-gl{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:var(--mute,#6b6b6b);margin:10px 0 6px}.oginf-gl em{font-style:normal;margin-left:auto;color:var(--brand,#c8102e)}
.oginf-gl:after{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);margin:0 2px 3px 6px}details[open]>summary .oginf-gl:after{transform:rotate(-135deg);margin-bottom:-2px}
.oginf-ch{display:flex;flex-wrap:wrap;gap:6px}
.oginf-c{position:relative;margin:0!important;cursor:pointer;display:inline-flex}
.oginf-c input{position:absolute;opacity:0;width:1px;height:1px;margin:0;min-height:0}
.oginf-c span{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;line-height:1.2;color:var(--ink,#1a1a1a);padding:6px 11px 6px 8px;border-radius:999px;border:1px solid var(--line-strong,var(--line,#ddd));background:var(--surface,#fff);transition:background .15s,border-color .15s}
.oginf-c .ogi{width:18px;height:18px}
.oginf-c input:checked+span{background:var(--brand-soft,#fbe7ea);border-color:var(--brand,#c8102e);color:var(--brand,#c8102e)}
.oginf-c input:focus-visible+span{outline:2px solid var(--brand,#c8102e);outline-offset:2px}
.oginf-v{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 12px}
@media(min-width:980px){.oginf-v.w3{grid-template-columns:repeat(3,minmax(0,1fr))}}
.oginf-v div{display:flex;gap:9px;align-items:center;font-size:14px;font-weight:600;line-height:1.2;min-width:0}
.oginf-v .ogi{width:24px;height:24px}
.oginf-v .gt{grid-column:1/-1;font-size:11px;font-weight:700;color:var(--mute,#6b6b6b);text-transform:uppercase;letter-spacing:.06em;margin-top:4px}
.oginf-v .gt:first-child{margin-top:0}
.oginf-p{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:600;padding:3px 8px 3px 5px;border-radius:999px;background:var(--bg,#f6f1e8);border:1px solid var(--line,#ddd);white-space:nowrap}
.oginf-p .ogi{width:15px;height:15px}`;
    document.head.appendChild(st);
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NOCPX = /Къща|Вила|Парцел|Земя|Гараж|Паркомясто/;
  /* форма: отметки по группам. name — имя чекбоксов; свои старые значения сохраняются скрыто */
  function form(name, features, type) {
    css();
    const have = new Set(features || []);
    let h = GROUPS.map(([id, t, items]) => {
      const on = items.filter(([, bg]) => have.has(bg)).length;
      const chips = `<div class="oginf-ch">${items.map(([k, bg]) => `<label class="oginf-c"><input type="checkbox" name="${name}" value="${esc(bg)}"${have.has(bg) ? ' checked' : ''}><span>${svg(k)}${esc(bg)}</span></label>`).join('')}</div>`;
      const open = on || !((id === 'cpx' && NOCPX.test(type || '')) || (id !== 'bld' && /Парцел|Земеделска|Гараж|Паркомясто/.test(type || ''))); // участок, земля, гараж: только «Сграда» раскрыта
      return `<details class="oginf-f"${open ? ' open' : ''}><summary><div class="oginf-gl">${t.bg}${on ? `<em>${on}</em>` : ''}</div></summary>${chips}</details>`;
    }).join('');
    for (const v of have) if (!BYBG[v]) h += `<input type="checkbox" name="${name}" value="${esc(v)}" checked hidden>`;
    return h;
  }
  const read = name => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(x => x.value);
  /* просмотр: сетка с иконками по группам */
  function view(features, lg, o = {}) {
    css();
    const have = new Set(features || []); if (!have.size) return '';
    let h = '';
    for (const [, t, items] of GROUPS) {
      const its = items.filter(([, bg]) => have.has(bg)); if (!its.length) continue;
      if (o.groups !== false) h += `<div class="gt">${esc(t[L(lg)])}</div>`;
      h += its.map(([k]) => `<div>${svg(k)}<span>${esc(BY[k][L(lg)])}</span></div>`).join('');
    }
    for (const v of have) if (!BYBG[v]) h += `<div><span>${esc(v)}</span></div>`;
    return `<div class="oginf-v${o.w3 ? ' w3' : ''}">${h}</div>`;
  }
  /* плашки для карточки портала: n главных + «+N» */
  const PRI = ['beach', 'seaview', 'pool', 'gated', 'security', 'parking', 'garage', 'lift', 'newbuild', 'act16', 'gym', 'spa', 'kids', 'garden', 'balcony', 'mtnview', 'heat', 'gas', 'cctv', 'reception', 'storage', 'bbq'];
  function pills(features, lg, n = 4) {
    css();
    const have = new Set(features || []);
    const ks = PRI.filter(k => have.has(BY[k].bg));
    if (!ks.length) return '';
    return ks.slice(0, n).map(k => `<span class="oginf-p">${svg(k)}${esc(BY[k][L(lg)])}</span>`).join('') + (ks.length > n ? `<span class="oginf-p" style="padding:3px 8px">+${ks.length - n}</span>` : '');
  }
  if (window.OGI && window.OGI.list) for (const k in ICON) if (!window.OGI.list['inf_' + k]) window.OGI.list['inf_' + k] = [BY[k].bg, ICON[k]];
  window.OGINF = { svg, label, key, groups, list, form, read, view, pills, css, icons: ICON, all: BY, BG: Object.keys(BYBG) };
})();
