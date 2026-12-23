/* Огледко Pro — «Откъде гледат»: where visitors of a listing come from, and «Връзка за реклама» (links with UTM).
   Data: property_views.src / utm_* / ref_host and clients.src_code / src_campaign (supabase/117_sources.sql), promo_links.
   Macket: ds/mock-sources.html. The cabinet passes its helpers once: OGSRC.init({sb, clients, groups, grpLoad, prop, ptitle, myP, liveUrl, toast, loadScript, open}).
   OGSRC.tab(p) — html of the listing tab (fills itself), OGSRC.sheet(p) — the ad link sheet, OGSRC.stat(box, ownerIds, sinceMs) — card for «Анализ». */
(function () {
  let H = null;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IC = (n, z = 18) => window.OGI ? OGI.svg(n, { size: z }) : '';
  const LG = () => ({ ru: 1, en: 2 })[window.OG_LANG] || 0;
  const T = (bg, ru, en) => [bg, ru, en][LG()];
  const ST = { per: 30, cache: {} };
  const NAMES = {
    portal: ['Портал Огледко', 'Портал Огледко', 'Ogledko portal', '#c8102e', 'О'],
    wa: ['WhatsApp', 'WhatsApp', 'WhatsApp', 'var(--whatsapp,#1fa855)', 'WA'],
    vb: ['Viber', 'Viber', 'Viber', 'var(--viber,#7360f2)', 'Vb'],
    tg: ['Telegram', 'Telegram', 'Telegram', 'var(--telegram,#1f8fc7)', 'TG'],
    fb: ['Facebook', 'Facebook', 'Facebook', '#1877f2', 'FB'],
    ig: ['Instagram', 'Instagram', 'Instagram', '#c13584', 'IG'],
    ms: ['Messenger', 'Messenger', 'Messenger', '#0a7cff', 'Ms'],
    mail: ['Имейл', 'Email', 'Email', '#5b5348', '@'],
    qr: ['QR код в PDF', 'QR-код в PDF', 'QR code in the PDF', '#3d3730', 'QR'],
    pdf: ['Връзка в PDF', 'Ссылка в PDF', 'Link in the PDF', '#3d3730', 'PDF'],
    sel: ['Подборка', 'Подборка', 'Selection', '#8a5a00', 'П'],
    b: ['Вашата страница', 'Ваша страница', 'Your page', '#c8102e', 'B'],
    a: ['Страница на агенцията', 'Страница агентства', 'Agency page', '#c8102e', 'A'],
    blog: ['Наръчник', 'Наръчник', 'Guide', '#8a5a00', 'Н'],
    none: ['Без отметка', 'Без метки', 'No mark', '#9a9286', '?']
  };
  const UTMN = { facebook: 'Facebook', fb: 'Facebook', meta: 'Facebook', instagram: 'Instagram', ig: 'Instagram', google: 'Google', tiktok: 'TikTok', alo: 'alo.bg' };
  const UTMC = { facebook: '#1877f2', instagram: '#c13584', google: '#34a853', tiktok: '#111' };
  const SRCS = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['google', 'Google'], ['tiktok', 'TikTok'], ['other', T('Друг сайт', 'Другой сайт', 'Other site')]];

  // Channel of one opening / one client: a group, an ad (utm source + campaign), a cabinet mark, or none.
  const vKey = v => v.src && /^g-/.test(v.src) ? v.src : v.utm_source ? 'u:' + v.utm_source + '|' + (v.utm_campaign || '') : v.src && NAMES[v.src] ? v.src : 'none';
  const cKey = c => { const s = c.src_code || ''; return /^g-/.test(s) ? s : /^u:/.test(s) ? s + '|' + (c.src_campaign || '') : NAMES[s] ? s : 'none'; };
  function label(k, links) {
    if (/^g-/.test(k)) { const g = (H.groups() || []).find(x => window.OGG && OGG.src(x) === k); return { n: g ? (g.name || g.url) : T('Група', 'Группа', 'Group'), s: T('пост в група', 'пост в группе', 'post in a group'), c: '#1877f2', i: 'GR' }; }
    if (/^u:/.test(k)) {
      const [s0, camp] = k.slice(2).split('|'), l = (links || []).find(x => x.campaign === camp && (x.source === s0 || x.site === s0));
      const nm = UTMN[s0] || s0;
      return { n: (l ? T('Реклама', 'Реклама', 'Ad') + ' ' + (l.source === 'other' ? (l.site || nm) : nm) + (l.name ? ' · ' + l.name : '') : nm + (camp ? ' · ' + camp : '')), s: 'utm: ' + s0 + (camp ? ' / ' + camp : ''), c: UTMC[s0] || '#5b5348', i: l ? 'Ad' : (nm[0] || '?').toUpperCase() };
    }
    const x = NAMES[k] || NAMES.none, sub = { portal: T('търсене и карта', 'поиск и карта', 'search and map'), wa: T('бутон „Изпрати“', 'кнопка «Отправить»', '“Send” button'), vb: T('бутон „Изпрати“', 'кнопка «Отправить»', '“Send” button'), tg: T('бутон или секретар', 'кнопка или секретарь', 'button or secretary'), fb: T('бутон „Сподели“', 'кнопка «Поделиться»', '“Share” button'), qr: T('сканирали от хартия или екран', 'сканировали с бумаги или экрана', 'scanned from paper or screen'), none: T('копирана връзка, отметка липсва', 'скопированная ссылка без метки', 'copied link without a mark') }[k] || '';
    return { n: x[LG()], s: sub, c: x[3], i: x[4] };
  }
  const tm = s => s > 0 ? Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') : '—';
  const sinceIso = () => ST.per ? new Date(Date.now() - ST.per * 864e5).toISOString() : null;

  async function load(p) {
    let q = H.sb.from('property_views').select('src,utm_source,utm_medium,utm_campaign,ref_host,visitor,seconds,client_id,created_at').eq('property_id', p.id).order('created_at', { ascending: false }).limit(10000);
    const si = sinceIso(); if (si) q = q.gte('created_at', si);
    const [v, l] = await Promise.all([q, H.sb.from('promo_links').select('*').eq('property_id', p.id).order('created_at', { ascending: false })]);
    return { views: v.data || [], links: l.data || [] };
  }
  function crunch(views, clients) {
    const by = {}, vis = {}, hosts = {};
    for (const v of views) {
      const k = vKey(v), r = by[k] = by[k] || { k, n: 0, ppl: new Set(), sec: 0, sn: 0, cl: 0 };
      r.n++; r.ppl.add(v.visitor); if (v.seconds > 0) { r.sec += v.seconds; r.sn++; }
      vis[v.visitor] = Math.max(vis[v.visitor] || 0, v.seconds || 0);
      if (k === 'none' && v.ref_host) hosts[v.ref_host] = (hosts[v.ref_host] || 0) + 1;
    }
    for (const c of clients) { const k = cKey(c), r = by[k] = by[k] || { k, n: 0, ppl: new Set(), sec: 0, sn: 0, cl: 0 }; r.cl++; }
    const rows = Object.values(by).map(r => ({ ...r, ppl: r.ppl.size, avg: r.sn ? r.sec / r.sn : 0 }))
      .sort((a, b) => (a.k === 'none') - (b.k === 'none') || b.cl - a.cl || b.ppl - a.ppl || b.n - a.n);
    const people = Object.keys(vis).length, long = Object.values(vis).filter(s => s >= 60).length;
    return { rows, people, long, opens: views.length, clients: clients.length, hosts: Object.entries(hosts).sort((a, b) => b[1] - a[1]).slice(0, 6) };
  }
  function tip(rows, links) {
    const real = rows.filter(r => r.k !== 'none'), best = real.filter(r => r.cl > 0).sort((a, b) => b.cl - a.cl || b.ppl - a.ppl)[0] || null;
    const weak = real.filter(r => r.ppl >= 15 && !r.cl).sort((a, b) => b.ppl - a.ppl)[0] || null;
    const nm = r => '„' + label(r.k, links).n + '“';
    if (!best && !weak) return '';
    let t = '';
    if (best) t += T(`Най-добре работи ${nm(best)}: ${best.ppl} души и ${best.cl} клиент${best.cl > 1 ? 'а' : ''}.`, `Лучше всего работает ${nm(best)}: ${best.ppl} чел. и ${best.cl} клиент${best.cl > 1 ? (best.cl < 5 ? 'а' : 'ов') : ''}.`, `${nm(best)} works best: ${best.ppl} people and ${best.cl} client${best.cl > 1 ? 's' : ''}.`);
    if (weak) t += (t ? ' ' : '') + T(`${nm(weak)} даде ${weak.ppl} души, но никой не писа. Опитайте друга първа снимка или текст.`, `${nm(weak)} дал ${weak.ppl} чел., но никто не написал. Попробуйте другое первое фото или текст.`, `${nm(weak)} brought ${weak.ppl} people but nobody wrote. Try another first photo or text.`);
    return t;
  }
  const CSS = `.ogsrc .ot .r{display:grid;grid-template-columns:minmax(0,1fr) repeat(5,56px) minmax(0,130px);gap:8px;align-items:center;padding:9px 6px;border-bottom:1px dashed var(--line);font-size:13.5px;font-weight:700;text-align:right}.ogsrc .ot.pt .r{grid-template-columns:minmax(0,1fr) repeat(5,64px)}.ogsrc .ot .r>span:first-child{text-align:left}.ogsrc .ot .r:last-child{border:0}.ogsrc .ot .r.h{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--faint,var(--mute))}.ogsrc .ot .r[data-anpgo]{cursor:pointer;border-radius:10px}.ogsrc .ot .r[data-anpgo]:hover{background:var(--brand-soft)}.ogsrc .ot .nm small{display:block;color:var(--mute);font-weight:600;font-size:11.5px}.ogsrc .ot .tc{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.ogsrc .qt{font-style:normal;display:inline-block;margin-top:3px;font-size:11px;font-weight:800;border-radius:99px;padding:2px 8px;background:var(--warn-soft,#fdecc8);color:var(--warn,#8a5a00)}
@media(max-width:700px){.ogsrc .ot .r{grid-template-columns:minmax(0,1fr) 44px 44px 50px}.ogsrc .ot .r>span:nth-child(5),.ogsrc .ot .r>span:nth-child(6),.ogsrc .ot .r>span:nth-child(7){display:none}.ogsrc .ot.pt .r{grid-template-columns:minmax(0,1fr) 44px 44px 50px}}
.ogst{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:var(--card,var(--surface));border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin:10px 0 4px}.ogst .ogst-n{display:flex;gap:16px;align-items:center;flex:1;flex-wrap:wrap;min-width:0}.ogst .ogst-n>span{display:flex;flex-direction:column}.ogst .ogst-n b{font:700 18px var(--font-display,Unbounded)}.ogst .ogst-n small{color:var(--mute);font-weight:700;font-size:11.5px}.ogst .ogst-n .tp{display:block;font-size:13px;font-weight:600}.ogst .ogst-n .tp b{font:inherit;font-weight:800}.ogst .mu{color:var(--mute)}.ogst button{display:inline-flex;align-items:center;gap:6px}
@media(max-width:560px){.ogst button{width:100%;justify-content:center}}
.ogsrc .per{display:flex;gap:6px;margin:0 0 12px;flex-wrap:wrap}.ogsrc .per button{min-height:32px;padding:4px 12px;border-radius:99px;border:1px solid var(--line-strong);background:var(--card,var(--surface));color:var(--mute);font-weight:700;font-size:13px}.ogsrc .per button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.ogsrc .kp{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}.ogsrc .kp div{background:var(--card,var(--surface));border:1px solid var(--line);border-radius:14px;padding:10px 12px}.ogsrc .kp small{display:block;color:var(--mute);font-weight:600;font-size:12px}.ogsrc .kp b{font:700 21px var(--font-display,Unbounded)}
@media(max-width:620px){.ogsrc .kp{grid-template-columns:repeat(2,1fr)}}
.ogsrc .gr{display:grid;gap:12px}@media(min-width:1000px){.ogsrc .gr{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);align-items:start}}
.ogsrc .ch{display:grid;grid-template-columns:30px minmax(0,1fr) repeat(4,58px);gap:8px;align-items:center;padding:9px 0;border-bottom:1px dashed var(--line);font-size:13.5px}.ogsrc .ch:last-child{border:0}
.ogsrc .ch.h{font:700 11px var(--font-text,Manrope);text-transform:uppercase;letter-spacing:.05em;color:var(--faint,#8f877a);padding-top:0}.ogsrc .ch>span:nth-child(n+3){text-align:right;font-weight:700}
.ogsrc .ic{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;color:#fff;font:800 11px var(--font-text,Manrope)}
.ogsrc .nm b{display:block;overflow-wrap:anywhere}.ogsrc .nm small{display:block;color:var(--mute);font-size:12px}.ogsrc .bar{height:5px;background:var(--line);border-radius:9px;margin-top:5px;overflow:hidden}.ogsrc .bar i{display:block;height:100%;background:var(--brand-fill)}
.ogsrc .good{color:var(--ok)}.ogsrc .mu{color:var(--mute)}
@media(max-width:620px){.ogsrc .ch{grid-template-columns:30px minmax(0,1fr) 48px 48px}.ogsrc .ch>span:nth-child(5),.ogsrc .ch>span:nth-child(4){display:none}}
.ogsrc .fn{display:grid;grid-template-columns:110px 1fr 40px;gap:8px;align-items:center;margin:7px 0;font-size:13px;font-weight:700}.ogsrc .fn i{display:block;height:20px;border-radius:6px;background:var(--brand-fill)}.ogsrc .fn em{display:block;background:var(--line);border-radius:6px;overflow:hidden}
.ogsrc .hl{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--line);font-size:13px}.ogsrc .hl:last-child{border:0}
.ogsrc .rada{display:flex;gap:10px;background:var(--brand-soft);border-radius:12px;padding:11px 12px;line-height:1.45;font-size:13.5px}.ogsrc .rada .av{width:30px;height:30px;border-radius:50%;background:var(--brand-fill);color:#fff;display:grid;place-items:center;font-weight:800;flex:none}
.ogsrc .top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}.ogsrc .top .s{flex:1;min-width:200px}
#ogsrcsh{position:fixed;inset:0;z-index:96}#ogsrcsh .dim{position:absolute;inset:0;background:rgba(20,17,13,.45)}
#ogsrcsh .sh{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:min(560px,100%);max-height:92vh;overflow:auto;box-sizing:border-box;background:var(--card,var(--surface));border-radius:22px 22px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom))}
@media(min-width:900px){#ogsrcsh .sh{bottom:auto;top:50%;transform:translate(-50%,-50%);border-radius:22px}}
#ogsrcsh h3{margin:0 0 4px}#ogsrcsh .f{margin-top:14px}#ogsrcsh .f>b{display:block;font-size:13px;margin-bottom:6px}
#ogsrcsh .op{display:flex;gap:7px;flex-wrap:wrap}#ogsrcsh .op button{min-height:36px;padding:6px 12px;border-radius:10px;border:1px solid var(--line-strong);background:var(--card,var(--surface));color:var(--ink);font-weight:700}#ogsrcsh .op button.on{border-color:var(--brand);background:var(--brand-soft);color:var(--brand)}
#ogsrcsh input{margin:0}#ogsrcsh .url{border:1px dashed var(--brand);border-radius:12px;padding:10px 12px;font:600 12.5px ui-monospace,Menlo,monospace;word-break:break-all;background:var(--bg);line-height:1.5}
#ogsrcsh .qr{width:84px;height:84px;flex:none;border-radius:8px;background:#fff;padding:4px;border:1px solid var(--line)}#ogsrcsh .qr svg{width:100%;height:100%}
#ogsrcsh .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#ogsrcsh .ln{display:grid;grid-template-columns:minmax(0,1fr) 56px 56px 56px;gap:8px;padding:8px 0;border-bottom:1px dashed var(--line);font-size:13px;font-weight:700}#ogsrcsh .ln:last-child{border:0}#ogsrcsh .ln span:not(:first-child){text-align:right}#ogsrcsh .ln.h{font:700 11px var(--font-text,Manrope);text-transform:uppercase;color:var(--faint,#8f877a)}`;
  function css() { if (document.getElementById('ogsrc-css')) return; const s = document.createElement('style'); s.id = 'ogsrc-css'; s.textContent = CSS; document.head.appendChild(s); }

  function tab(p) {
    css(); setTimeout(() => fill(p), 0);
    const per = [[7, T('7 дни', '7 дней', '7 days')], [30, T('30 дни', '30 дней', '30 days')], [90, T('3 месеца', '3 месяца', '3 months')], [0, T('Всичко', 'Всё время', 'All time')]];
    return `<div class="ogsrc" data-noi18n id="ogsrc"><div class="top"><div class="s">${esc(T('Откъде идват хората, които отварят имота, и кой от тях става клиент. Връзките от кабинета се отбелязват сами.', 'Откуда приходят люди, которые открывают объект, и кто из них становится клиентом. Ссылки из кабинета помечаются сами.', 'Where the people who open this listing come from and who becomes a client. Links from the cabinet are marked automatically.'))}</div>${H.myP(p) ? `<button class="sec" data-srclink>${IC('link', 16)}${esc(T('Връзка за реклама', 'Ссылка для рекламы', 'Ad link'))}</button>` : ''}</div>
 <div class="per">${per.map(([d, l]) => `<button type="button" data-srcper="${d}" class="${ST.per === d ? 'on' : ''}">${esc(l)}</button>`).join('')}</div><div id="ogsrcb"><div class="card s">${esc(T('Зареждане…', 'Загрузка…', 'Loading…'))}</div></div></div>`;
  }
  async function fill(p) {
    const box = document.getElementById('ogsrcb'); if (!box) return;
    if (!H.groups()) { try { await H.grpLoad(); } catch (_) {} }
    const { views, links } = await load(p); ST.cache[p.id] = { links };
    const si = sinceIso(), cls = (H.clients() || []).filter(c => c.property_id === p.id && (!si || (c.created_at || '') >= si));
    const d = crunch(views, cls);
    if (!document.getElementById('ogsrcb')) return;
    paint(box, d, links, true);
  }
  // Channel table + path to a client (+ KPIs when kp). Used by the object («Анализ» with one listing) and by the whole base.
  function paint(box, d, links, kp, extra) {
    if (!d.opens && !d.clients) { box.innerHTML = `<div class="card s">${esc(T('За този период никой не е отварял имотите. Изпратете ги на клиент или в група.', 'За этот период объекты никто не открывал. Отправьте их клиенту или в группу.', 'Nobody opened the listings in this period. Send them to a client or a group.'))}</div>` + (extra || ''); return; }
    const mx = Math.max(1, ...d.rows.map(r => r.n)), pct = (a, b) => b ? Math.round(a * 100 / b) : 0, t = tip(d.rows, links);
    box.innerHTML = (kp ? `<div class="kp"><div><small>${esc(kp === 'all' ? T('Отвориха имотите', 'Открыли объекты', 'Listing opens') : T('Отвориха имота', 'Открыли объект', 'Opened'))}</small><b>${d.opens}</b></div><div><small>${esc(T('Различни хора', 'Разных людей', 'Different people'))}</small><b>${d.people}</b></div><div><small>${esc(T('Гледаха над 1 минута', 'Смотрели дольше 1 минуты', 'Watched over 1 minute'))}</small><b>${d.long}</b></div><div><small>${esc(T('Станаха клиенти', 'Стали клиентами', 'Became clients'))}</small><b>${d.clients}</b></div></div>` : '') + `
 <div class="gr"><div class="card"><h3 style="margin:0 0 8px">${esc(T('Канали', 'Каналы', 'Channels'))}</h3>
  <div class="ch h"><span></span><span>${esc(T('Откъде', 'Откуда', 'From'))}</span><span>${esc(T('Отв.', 'Откр.', 'Opens'))}</span><span>${esc(T('Хора', 'Люди', 'People'))}</span><span>${esc(T('Време', 'Время', 'Time'))}</span><span>${esc(T('Клиенти', 'Клиенты', 'Clients'))}</span></div>
  ${d.rows.map(r => { const L = label(r.k, links); return `<div class="ch"><span class="ic" style="background:${L.c}">${esc(L.i)}</span><span class="nm"><b>${esc(L.n)}</b>${L.s ? `<small>${esc(L.s)}</small>` : ''}<span class="bar"><i style="width:${Math.round(r.n * 100 / mx)}%"></i></span></span><span>${r.n}</span><span>${r.ppl}</span><span class="mu">${tm(r.avg)}</span><span class="${r.cl ? 'good' : 'mu'}">${r.cl || '—'}</span></div>`; }).join('')}
  <div class="s" style="margin-top:8px">${esc(T('Клиент: остави заявка, записа се за оглед или писа в чата на страницата. Каналът е от последното отваряне преди това.', 'Клиент: оставил заявку, записался на показ или написал в чат на странице. Канал берётся из последнего открытия до этого.', 'Client: left a request, booked a viewing or wrote in the page chat. The channel is the last opening before that.'))}</div></div>
 <div style="display:grid;gap:12px"><div class="card"><h3 style="margin:0 0 8px">${esc(T('Път до клиент', 'Путь до клиента', 'Path to a client'))}</h3>
  ${[[T('Отвориха', 'Открыли', 'Opened'), d.people], [T('Над 1 мин', 'Дольше 1 мин', 'Over 1 min'), d.long], [T('Клиенти', 'Клиенты', 'Clients'), d.clients]].map(([l, n]) => `<div class="fn"><span>${esc(l)}</span><em><i style="width:${Math.max(2, pct(n, d.people))}%"></i></em><span>${n}</span></div>`).join('')}</div>
  ${d.hosts.length ? `<div class="card"><h3 style="margin:0 0 6px">${esc(T('Дошли сами, без отметка', 'Пришли сами, без метки', 'Came on their own, no mark'))}</h3>${d.hosts.map(([h, n]) => `<div class="hl"><span>${esc(h)}</span><b>${n}</b></div>`).join('')}<div class="s" style="margin-top:6px">${esc(T('Сайтът, от който са дошли, когато връзката е без отметка.', 'Сайт, с которого пришли, когда у ссылки нет метки.', 'The site they came from when the link had no mark.'))}</div></div>` : ''}
  ${t ? `<div class="rada"><span class="av">${esc(window.OGH && OGH.who ? OGH.who()[0] : 'Р')}</span><div>${esc(t)}</div></div>` : ''}</div></div>` + (extra || '');
  }

  // ---- «Връзка за реклама» ----
  const SH = { p: null, src: 'facebook', site: '', name: '' };
  const slug = s => (window.OG_SLUG ? OG_SLUG.lat(s) : String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 40).replace(/^-+|-+$/g, '');
  function built() {
    const p = SH.p, us = SH.src === 'other' ? (slug(SH.site) || 'site') : SH.src, um = SH.src === 'other' ? 'listing' : 'paid';
    const camp = [slug(p.code || 'obekt'), slug(SH.name) || (SH.src === 'other' ? '' : us)].filter(Boolean).join('-').slice(0, 100) || 'obekt';
    const base = H.liveUrl(p), u = base + (base.includes('?') ? '&' : '?') + 'utm_source=' + encodeURIComponent(us) + '&utm_medium=' + um + '&utm_campaign=' + encodeURIComponent(camp);
    return { u, us, camp };
  }
  async function qrSvg(u) { try { await H.loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'); const q = qrcode(0, 'M'); q.addData(u); q.make(); return q; } catch (_) { return null; } }
  async function sheet(p) {
    css(); SH.p = p; let el = document.getElementById('ogsrcsh');
    if (!el) { el = document.createElement('div'); el.id = 'ogsrcsh'; el.setAttribute('data-noi18n', ''); document.body.appendChild(el); }
    const b = built(), links = (ST.cache[p.id] || {}).links || (await H.sb.from('promo_links').select('*').eq('property_id', p.id).order('created_at', { ascending: false })).data || [];
    ST.cache[p.id] = { links };
    let stats = {};
    if (links.length) {
      const { data } = await H.sb.from('property_views').select('utm_source,utm_campaign,visitor').eq('property_id', p.id).in('utm_campaign', links.map(l => l.campaign)).limit(10000);
      for (const v of data || []) { const k = v.utm_source + '|' + v.utm_campaign, s = stats[k] = stats[k] || { n: 0, ppl: new Set() }; s.n++; s.ppl.add(v.visitor); }
    }
    const cl = (H.clients() || []).filter(c => c.property_id === p.id && /^u:/.test(c.src_code || ''));
    el.innerHTML = `<div class="dim" data-srcx></div><div class="sh" role="dialog" aria-modal="true"><div style="display:flex;gap:10px;align-items:center"><b style="flex:1;font:700 18px var(--font-display,Unbounded)">${esc(T('Връзка за реклама', 'Ссылка для рекламы', 'Ad link'))}</b><button class="sec" data-srcx style="min-height:36px;padding:0 10px">${IC('close', 16)}</button></div>
 <div class="s">${esc(T('Сложете я в обявата или рекламата. В „Анализ“ ще видите колко хора са дошли точно оттам.', 'Вставьте её в объявление или рекламу. В «Аналитике» будет видно, сколько людей пришло именно оттуда.', 'Put it into the ad or listing. Analytics will show how many people came exactly from there.'))}</div>
 <div class="f"><b>${esc(T('Къде ще е рекламата', 'Где будет реклама', 'Where the ad will be'))}</b><div class="op">${SRCS.map(([k, l]) => `<button type="button" data-srcs="${k}" class="${SH.src === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div>
 ${SH.src === 'other' ? `<div class="f"><b>${esc(T('Име на сайта', 'Название сайта', 'Site name'))}</b><input id="srcsite" value="${esc(SH.site)}" placeholder="imoti.net" maxlength="40" autocomplete="off"></div>` : ''}
 <div class="f"><b>${esc(T('Име (по желание)', 'Название (необязательно)', 'Name (optional)'))}</b><input id="srcname" value="${esc(SH.name)}" placeholder="${esc(T('Коледна', 'Новогодняя', 'Christmas'))}" maxlength="40" autocomplete="off"></div>
 <div class="f"><b>${esc(T('Вашата връзка', 'Ваша ссылка', 'Your link'))}</b><div style="display:flex;gap:12px;align-items:center"><div class="url" id="srcurl" style="flex:1">${esc(b.u.replace(/^https?:\/\//, ''))}</div><div class="qr" id="srcqr"></div></div></div>
 <div class="acts"><button class="pri" data-srccopy>${IC('link', 16)}${esc(T('Копирай', 'Копировать', 'Copy'))}</button><button class="sec" data-srcqrdl>${esc(T('Свали QR', 'Скачать QR', 'Download QR'))}</button></div>
 ${links.length ? `<div class="f"><b>${esc(T('Вашите връзки за този имот', 'Ваши ссылки по этому объекту', 'Your links for this listing'))}</b>
  <div class="ln h"><span>${esc(T('Връзка', 'Ссылка', 'Link'))}</span><span>${esc(T('Отв.', 'Откр.', 'Opens'))}</span><span>${esc(T('Хора', 'Люди', 'People'))}</span><span>${esc(T('Клиенти', 'Клиенты', 'Clients'))}</span></div>
  ${links.map(l => { const us = l.source === 'other' ? slug(l.site) || 'site' : l.source, s = stats[us + '|' + l.campaign] || { n: 0, ppl: new Set() }, c = cl.filter(x => x.src_code === 'u:' + us && x.src_campaign === l.campaign).length; return `<div class="ln"><span>${esc((l.source === 'other' ? (l.site || '—') : (SRCS.find(x => x[0] === l.source) || [, l.source])[1]) + (l.name ? ' · ' + l.name : ''))}</span><span>${s.n}</span><span>${s.ppl.size}</span><span>${c}</span></div>`; }).join('')}</div>` : ''}
 </div>`;
    upd();
  }
  async function upd() {
    const b = built(), u = document.getElementById('srcurl'); if (u) u.textContent = b.u.replace(/^https?:\/\//, '');
    const q = await qrSvg(b.u), box = document.getElementById('srcqr'); if (q && box) box.innerHTML = q.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
  }
  async function save() {
    const p = SH.p, b = built();
    const r = await H.sb.from('promo_links').insert({ property_id: p.id, source: SH.src, site: SH.src === 'other' ? (SH.site || null) : null, name: SH.name || null, campaign: b.camp }).select('*').single();
    if (r.data) { const c = ST.cache[p.id] = ST.cache[p.id] || { links: [] }; c.links = [r.data, ...(c.links || [])]; }
    return b;
  }
  document.addEventListener('click', async e => {
    const t = e.target; let b;
    if ((b = t.closest('[data-srcper]'))) { ST.per = +b.dataset.srcper; const p = H.prop(H.open()); if (p) { document.querySelectorAll('[data-srcper]').forEach(x => x.classList.toggle('on', x === b)); fill(p); } return; }
    if (t.closest('[data-srclink]')) { const p = H.prop(H.open()); if (p) { SH.name = ''; SH.site = ''; sheet(p); } return; }
    if (t.closest('[data-srcx]')) { const el = document.getElementById('ogsrcsh'); if (el) el.remove(); if (SH.p && document.getElementById('ogsrcb')) fill(SH.p); return; }
    if ((b = t.closest('[data-srcs]'))) { SH.src = b.dataset.srcs; sheet(SH.p); return; }
    if (t.closest('[data-srccopy]')) { const r = await save(); try { await navigator.clipboard.writeText(r.u); H.toast(T('Връзката е копирана', 'Ссылка скопирована', 'Link copied')); } catch (_) { prompt(T('Копирайте връзката', 'Скопируйте ссылку', 'Copy the link'), r.u); } sheet(SH.p); return; }
    if (t.closest('[data-srcqrdl]')) { const r = await save(), q = await qrSvg(r.u); if (!q) return; const a = document.createElement('a'); a.href = q.createDataURL(8, 2); a.download = 'qr-' + r.camp + '.gif'; document.body.appendChild(a); a.click(); a.remove(); return; }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'srcname') { SH.name = e.target.value; upd(); }
    if (e.target.id === 'srcsite') { SH.site = e.target.value; upd(); }
  });

  // ---- «Анализ»: openings by channel and listings that are opened but bring nobody ----
  async function stat(box, owners, since) {
    if (!box) return; css();
    let q = H.sb.from('property_views').select('src,utm_source,utm_campaign,visitor,property_id,owner_id,created_at').order('created_at', { ascending: false }).limit(20000);
    if (owners) q = q.in('owner_id', owners); if (since) q = q.gte('created_at', new Date(since).toISOString());
    const { data } = await q; const v = data || [];
    if (!document.body.contains(box)) return;
    if (!v.length) { box.innerHTML = `<div class="s">${esc(T('Още няма отваряния за периода.', 'Пока нет открытий за период.', 'No openings in this period yet.'))}</div>`; return; }
    const ch = {}, pr = {};
    for (const x of v) {
      const k0 = vKey(x), k = /^g-/.test(k0) ? 'grp' : /^u:/.test(k0) ? 'u:' + x.utm_source : k0, r = ch[k] = ch[k] || { n: 0, ppl: new Set() }; r.n++; r.ppl.add(x.visitor);
      const pp = pr[x.property_id] = pr[x.property_id] || new Set(); pp.add(x.visitor);
    }
    const nm = k => k === 'grp' ? T('Групи FB/TG', 'Группы FB/TG', 'FB/TG groups') : /^u:/.test(k) ? T('Реклама', 'Реклама', 'Ad') + ' ' + (UTMN[k.slice(2)] || k.slice(2)) : label(k).n;
    const rows = Object.entries(ch).sort((a, b) => (a[0] === 'none') - (b[0] === 'none') || b[1].ppl.size - a[1].ppl.size), mx = Math.max(1, ...rows.map(r => r[1].ppl.size));
    const cl = (H.clients() || []).filter(c => c.property_id && (!since || new Date(c.created_at || 0).getTime() >= since));
    const quiet = Object.entries(pr).map(([id, s]) => [id, s.size, cl.filter(c => c.property_id === id).length]).filter(x => x[1] >= 20 && !x[2]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    box.setAttribute('data-noi18n', '');
    box.innerHTML = `<div class="ogsrc">${rows.map(([k, r]) => `<div class="fn" style="grid-template-columns:minmax(0,170px) 1fr 44px"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(nm(k))}</span><em><i style="width:${Math.max(2, Math.round(r.ppl.size * 100 / mx))}%"></i></em><span>${r.ppl.size}</span></div>`).join('')}
  <div class="s" style="margin-top:6px">${esc(T('Различни хора, отворили имотите, по канали.', 'Разные люди, открывшие объекты, по каналам.', 'Different people who opened the listings, by channel.'))}</div>
  ${quiet.length ? `<h4 style="margin:14px 0 4px">${esc(T('Гледат, но никой не пише', 'Смотрят, но никто не пишет', 'Opened, but nobody writes'))}</h4>${quiet.map(([id, n]) => { const p = H.prop(id); return p ? `<div class="hl" data-goprop="${esc(id)}" style="cursor:pointer"><span>${esc(H.ptitle(p))}${p.code ? ' · ' + esc(p.code) : ''}</span><b>${n} / 0</b></div>` : ''; }).join('')}<div class="s" style="margin-top:6px">${esc(T('Хора / нови клиенти. Повод да проверите цената или снимките.', 'Люди / новые клиенты. Повод проверить цену или фото.', 'People / new clients. A reason to check the price or photos.'))}</div>` : ''}</div>`;
  }


  // ---- «Анализ»: вкладки Обзор (по един имот) / Канали / Имоти / Портал. o = {owners, since (ms, 0 = всичко), pid, view} ----
  const AQ = { pm: null, pmAt: 0, ps: undefined };
  async function viewsFor(o, cols) {
    let q = H.sb.from('property_views').select(cols).order('created_at', { ascending: false }).limit(20000);
    if (o.pid) q = q.eq('property_id', o.pid); else if (o.owners) q = q.in('owner_id', o.owners);
    if (o.since) q = q.gte('created_at', new Date(o.since).toISOString());
    return (await q).data || [];
  }
  const inS = (o, d) => !o.since || new Date(d || 0).getTime() >= o.since;
  const clientsFor = o => (H.clients() || []).filter(c => (!o.pid || c.property_id === o.pid) && inS(o, c.created_at));
  const showsFor = o => (H.shows() || []).filter(v => v.status !== 'cancelled' && (!o.pid || v.property_id === o.pid) && inS(o, v.starts_at) && new Date(v.starts_at).getTime() <= Date.now());
  const kpi = (l, v, sub) => `<div><small>${esc(l)}</small><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const loading = () => `<div class="card s">${esc(T('Зареждане…', 'Загрузка…', 'Loading…'))}</div>`;
  async function an(box, o) {
    if (!box) return; css(); box.classList.add('ogsrc'); box.setAttribute('data-noi18n', ''); box.innerHTML = loading();
    try {
      if (o.view === 'ch') await anCh(box, o);
      else if (o.view === 'obj') await anObj(box, o);
      else if (o.view === 'portal') await anPortal(box, o);
      else if (o.view === 'one') await anOne(box, o);
    } catch (e) { if (document.body.contains(box)) box.innerHTML = `<div class="card s">${esc(T('Данните не се заредиха. Опитайте пак.', 'Данные не загрузились. Попробуйте ещё раз.', 'Could not load the data. Try again.'))}</div>`; }
  }
  async function anCh(box, o) {
    if (!H.groups()) { try { await H.grpLoad(); } catch (_) {} }
    let lq = H.sb.from('promo_links').select('*').order('created_at', { ascending: false }).limit(500); if (o.pid) lq = lq.eq('property_id', o.pid);
    const [views, l, ps] = await Promise.all([viewsFor(o, 'src,utm_source,utm_medium,utm_campaign,ref_host,visitor,seconds,client_id,created_at'), lq,
      o.pid || AQ.ps !== undefined ? Promise.resolve(AQ.ps) : H.sb.rpc('page_stats').then(r => r.error ? null : r.data, () => null)]);
    if (!o.pid) AQ.ps = ps;
    if (!document.body.contains(box)) return;
    const pg = !o.pid && ps ? [ps.b && ['b', T('Вашата страница', 'Ваша страница', 'Your page'), ps.b], ps.a && ['a', T('Страница на агенцията', 'Страница агентства', 'Agency page'), ps.a]].filter(Boolean) : [];
    const extra = pg.length ? `<div class="card" style="margin-top:12px"><h3 style="margin:0 0 8px">${esc(T('Вашите страници · 30 дни', 'Ваши страницы · 30 дней', 'Your pages · 30 days'))}</h3>${pg.map(([k, n, x]) => `<div class="hl"><span>${esc(n)}</span><b>${+x.views || 0} ${esc(T('отваряния', 'открытий', 'opens'))} · ${+x.leads || 0} ${esc(T('заявки', 'заявок', 'requests'))}</b></div>`).join('')}<div class="s" style="margin-top:6px">${esc(T('Отваряния на страницата ви и на агенцията, и клиенти, оставили заявка там.', 'Открытия вашей страницы и страницы агентства и клиенты, оставившие там заявку.', 'Openings of your page and the agency page, and clients who left a request there.'))}</div></div>` : '';
    paint(box, crunch(views, clientsFor(o)), l.data || [], o.pid ? false : 'all', extra);
  }
  async function anObj(box, o) {
    if (!H.groups()) { try { await H.grpLoad(); } catch (_) {} }
    const views = await viewsFor(o, 'property_id,src,utm_source,utm_campaign,visitor,created_at');
    if (!document.body.contains(box)) return;
    const cl = clientsFor(o), sh = showsFor(o), by = {};
    for (const p of H.props()) by[p.id] = { p, n: 0, ppl: new Set(), ch: {}, cl: 0, sh: 0 };
    for (const v of views) { const r = by[v.property_id]; if (!r) continue; r.n++; r.ppl.add(v.visitor); const k0 = vKey(v), k = /^g-/.test(k0) ? k0 : /^u:/.test(k0) ? 'u:' + v.utm_source + '|' + (v.utm_campaign || '') : k0; if (k !== 'none') r.ch[k] = (r.ch[k] || 0) + 1; }
    for (const c of cl) if (by[c.property_id]) by[c.property_id].cl++;
    for (const v of sh) if (by[v.property_id]) by[v.property_id].sh++;
    const rows = Object.values(by).filter(r => r.n || r.cl || r.sh || r.p.status === 'Активен').map(r => ({ ...r, ppl: r.ppl.size })).sort((a, b) => b.ppl - a.ppl || b.cl - a.cl);
    const ppl = new Set(views.map(v => v.visitor)).size, tc = rows.reduce((a, r) => a + r.cl, 0), ts = rows.reduce((a, r) => a + r.sh, 0);
    const days = p => Math.max(0, Math.round((Date.now() - new Date(p.created_at || Date.now())) / 864e5));
    box.innerHTML = `<div class="kp">${kpi(T('Отвориха имотите', 'Открыли объекты', 'Listing opens'), views.length)}${kpi(T('Различни хора', 'Разных людей', 'Different people'), ppl)}${kpi(T('Станаха клиенти', 'Стали клиентами', 'Became clients'), tc, ppl ? Math.round(tc * 1000 / ppl) / 10 + '%' : '')}${kpi(T('Огледи', 'Показы', 'Viewings'), ts)}</div>
 <div class="card"><h3 style="margin:0 0 8px">${esc(T('Кои имоти гледат', 'Какие объекты смотрят', 'Which listings are opened'))}</h3>
 ${rows.length ? `<div class="ot"><div class="r h"><span>${esc(T('Имот', 'Объект', 'Listing'))}</span><span>${esc(T('Отв.', 'Откр.', 'Opens'))}</span><span>${esc(T('Хора', 'Люди', 'People'))}</span><span>${esc(T('Клиенти', 'Клиенты', 'Clients'))}</span><span>${esc(T('Огледи', 'Показы', 'Viewings'))}</span><span>${esc(T('Дни', 'Дней', 'Days'))}</span><span>${esc(T('Главен канал', 'Главный канал', 'Top channel'))}</span></div>
 ${rows.map(r => { const top = Object.entries(r.ch).sort((a, b) => b[1] - a[1])[0], q = r.ppl >= 20 && !r.cl; return `<div class="r" data-anpgo="${esc(r.p.id)}" role="button" tabindex="0"><span class="nm"><b>${esc(H.ptitle(r.p))}</b>${r.p.code ? `<small>${esc(r.p.code)}</small>` : ''}${q ? `<em class="qt">${esc(T('не пишат', 'не пишут', 'nobody writes'))}</em>` : ''}</span><span>${r.n}</span><span>${r.ppl}</span><span class="${r.cl ? 'good' : 'mu'}">${r.cl || '—'}</span><span>${r.sh || '—'}</span><span class="mu">${days(r.p)}</span><span class="mu tc">${top ? esc(label(top[0]).n) : '—'}</span></div>`; }).join('')}</div>
 <div class="s" style="margin-top:8px">${esc(T('Натиснете имот: „Анализ“ ще показва само него. „Не пишат“: гледат 20+ души, но никой не е станал клиент. Проверете цената и първата снимка.', 'Нажмите объект: «Аналитика» покажет только его. «Не пишут»: смотрят 20+ человек, но никто не стал клиентом. Проверьте цену и первое фото.', 'Tap a listing to see only it. “Nobody writes”: 20+ people opened it but no one became a client. Check the price and the first photo.'))}</div>` : `<div class="s">${esc(T('Няма имоти за периода.', 'Нет объектов за период.', 'No listings in this period.'))}</div>`}</div>`;
  }
  async function anPortal(box, o) {
    if (!AQ.pm || Date.now() - AQ.pmAt > 60e3) { const r = await H.sb.rpc('portal_mine', { days: 30 }); AQ.pm = r.error ? [] : r.data || []; AQ.pmAt = Date.now(); }
    if (!document.body.contains(box)) return;
    const ids = new Set(H.props().map(p => p.id)), L = AQ.pm.filter(x => (o.pid ? x.property_id === o.pid : ids.has(x.property_id)));
    const sum = k => L.reduce((a, x) => a + (+x[k] || 0), 0), w0 = sum('w0'), w1 = sum('w1'), dw = w0 - w1;
    const rows = L.filter(x => +x.views || +x.fav || +x.ask || +x.book).sort((a, b) => b.views - a.views);
    const lgs = {}; for (const x of L) for (const [k, n] of Object.entries(x.langs || {})) if (k !== '?') lgs[k] = (lgs[k] || 0) + n;
    const lt = Object.values(lgs).reduce((a, b) => a + b, 0);
    box.innerHTML = `<div class="kp">${kpi(T('Отворени от портала', 'Открыли с портала', 'Opened from the portal'), sum('views'), w0 || w1 ? (dw >= 0 ? '+' : '') + dw + ' ' + esc(T('за седмицата', 'за неделю', 'this week')) : '')}${kpi(T('Гледали над минута', 'Смотрели дольше минуты', 'Watched over a minute'), sum('long_views'))}${kpi(T('Въпроси и любими', 'Вопросы и избранное', 'Questions and saves'), sum('ask') + sum('fav'))}${kpi(T('Записали се / контакт', 'Записались / контакт', 'Booked / contact'), sum('book'))}</div>
 <div class="card"><h3 style="margin:0 0 8px">${esc(T('Имоти на портала · 30 дни', 'Объекты на портале · 30 дней', 'Listings on the portal · 30 days'))}</h3>
 ${rows.length ? `<div class="ot pt"><div class="r h"><span>${esc(T('Имот', 'Объект', 'Listing'))}</span><span>${esc(T('Отв.', 'Откр.', 'Opens'))}</span><span>${esc(T('Над мин.', '> мин.', '> 1 min'))}</span><span>${esc(T('Любими', 'Избр.', 'Saved'))}</span><span>${esc(T('Въпроси', 'Вопросы', 'Questions'))}</span><span>${esc(T('Контакт', 'Контакт', 'Contact'))}</span></div>
 ${rows.map(x => { const p = H.prop(x.property_id); return `<div class="r" ${o.pid ? '' : `data-anpgo="${esc(x.property_id)}" role="button" tabindex="0"`}><span class="nm"><b>${esc(p ? H.ptitle(p) : '—')}</b>${p && p.code ? `<small>${esc(p.code)}</small>` : ''}</span><span>${+x.views}</span><span>${+x.long_views}</span><span>${+x.fav || '—'}</span><span>${+x.ask || '—'}</span><span class="${+x.book ? 'good' : 'mu'}">${+x.book || '—'}</span></div>`; }).join('')}</div>` : `<div class="s">${esc(T('Още никой не е отварял имотите от портала.', 'С портала объекты ещё никто не открывал.', 'Nobody has opened the listings from the portal yet.'))}</div>`}
 ${lt ? `<div class="s" style="margin-top:8px">${esc(T('Език на купувачите', 'Язык покупателей', 'Buyers’ language'))}: ${Object.entries(lgs).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => k.toUpperCase() + ' ' + Math.round(n * 100 / lt) + '%').join(', ')}</div>` : ''}
 <div class="s" style="margin-top:6px">${esc(T('Порталът винаги показва последните 30 дни. Какво да оправите в обявите, вижте в раздел „Портал“.', 'Портал всегда показывает последние 30 дней. Что исправить в объявлениях, смотрите в разделе «Портал».', 'The portal always shows the last 30 days. What to fix in the listings is in the “Portal” section.'))}</div></div>`;
  }
  // «Обзор» for one listing: KPIs, path to a client, viewings and who became a client
  async function anOne(box, o) {
    const p = H.prop(o.pid); if (!p) { box.innerHTML = ''; return; }
    const views = await viewsFor(o, 'src,utm_source,utm_campaign,visitor,seconds,client_id,created_at');
    if (!document.body.contains(box)) return;
    const cl = clientsFor(o), sh = showsFor(o), d = crunch(views, cl), oc = {};
    for (const v of sh) { const k = v.outcome || T('Без резултат', 'Без результата', 'No result'); oc[k] = (oc[k] || 0) + 1; }
    const pct = (a, b) => b ? Math.round(a * 100 / b) : 0, days = Math.max(0, Math.round((Date.now() - new Date(p.created_at || Date.now())) / 864e5));
    const fn = [[T('Отвориха', 'Открыли', 'Opened'), d.people], [T('Над 1 мин', 'Дольше 1 мин', 'Over 1 min'), d.long], [T('Клиенти', 'Клиенты', 'Clients'), cl.length], [T('Огледи', 'Показы', 'Viewings'), sh.length]];
    box.innerHTML = `<div class="kp">${kpi(T('Отвориха имота', 'Открыли объект', 'Opened'), d.opens)}${kpi(T('Различни хора', 'Разных людей', 'Different people'), d.people)}${kpi(T('Станаха клиенти', 'Стали клиентами', 'Became clients'), cl.length)}${kpi(T('Дни на пазара', 'Дней на рынке', 'Days on market'), days)}</div>
 <div class="gr"><div class="card"><h3 style="margin:0 0 8px">${esc(T('Път до клиент', 'Путь до клиента', 'Path to a client'))}</h3>${fn.map(([l, n]) => `<div class="fn"><span>${esc(l)}</span><em><i style="width:${Math.max(2, pct(n, d.people || n))}%"></i></em><span>${n}</span></div>`).join('')}
  ${sh.length ? `<h4 style="margin:14px 0 4px">${esc(T('Резултат от огледите', 'Итоги показов', 'Viewing results'))}</h4>${Object.entries(oc).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="hl"><span>${esc(k)}</span><b>${n}</b></div>`).join('')}` : ''}</div>
 <div class="card"><h3 style="margin:0 0 8px">${esc(T('Клиенти от имота', 'Клиенты по объекту', 'Clients from this listing'))}</h3>${cl.length ? cl.slice(0, 8).map(c => { const L = label(cKey(c)); return `<div class="hl"><span>${esc(c.name || '—')}</span><b class="mu">${esc(L.n)}</b></div>`; }).join('') : `<div class="s">${esc(T('За периода още няма клиенти от този имот.', 'За период клиентов по объекту пока нет.', 'No clients from this listing in this period yet.'))}</div>`}</div></div>`;
  }
  // Short line on top of a listing: last 7 days, people / wrote / viewings / top channel
  async function strip(p) {
    const el = document.getElementById('ogstrip'); if (!el) return; css();
    const o = { pid: p.id, since: Date.now() - 7 * 864e5 };
    const views = await viewsFor(o, 'src,utm_source,utm_campaign,visitor');
    const e2 = document.getElementById('ogstrip'); if (!e2 || e2.dataset.p !== p.id) return;
    const ppl = new Set(views.map(v => v.visitor)).size, cl = clientsFor(o).length, sh = (H.shows() || []).filter(v => v.property_id === p.id && v.status !== 'cancelled' && new Date(v.starts_at).getTime() >= o.since).length;
    const ch = {}; for (const v of views) { const k = vKey(v); if (k !== 'none') ch[k] = (ch[k] || 0) + 1; }
    const top = Object.entries(ch).sort((a, b) => b[1] - a[1])[0];
    e2.querySelector('.ogst-n').innerHTML = `<span><b>${ppl}</b><small>${esc(T('гледаха за 7 дни', 'смотрели за 7 дней', 'viewed in 7 days'))}</small></span><span><b>${cl}</b><small>${esc(T('писаха', 'написали', 'wrote'))}</small></span><span><b>${sh}</b><small>${esc(T('огледи', 'показы', 'viewings'))}</small></span>${top ? `<span class="tp">${esc(T('Най-много от', 'Больше всего из', 'Most from'))} <b>${esc(label(top[0]).n)}</b></span>` : ppl ? '' : `<span class="tp mu">${esc(T('Още никой не е отварял. Изпратете го в групи или на клиент.', 'Пока никто не открывал. Отправьте его в группы или клиенту.', 'Nobody opened it yet. Send it to groups or a client.'))}</span>`}`;
  }
  const stripHtml = p => { css(); setTimeout(() => strip(p), 0); return `<div class="ogst" id="ogstrip" data-p="${esc(p.id)}" data-noi18n><div class="ogst-n"><span><b>…</b><small>${esc(T('гледаха за 7 дни', 'смотрели за 7 дней', 'viewed in 7 days'))}</small></span></div><button type="button" class="sec" data-anobj="${esc(p.id)}">${IC('stat', 16)}${esc(T('Подробно в „Анализ“', 'Подробно в «Аналитике»', 'Details in Analytics'))}</button></div>`; };
  window.OGSRC = { init(h) { H = h; }, tab, sheet, stat, an, strip: stripHtml, vKey, cKey };
})();
