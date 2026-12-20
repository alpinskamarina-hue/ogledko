// Mortgage calculator on the property page (live.html: portal and the broker's live link), approved mockup ds/mock-mortgage.html.
// Pure formula in the browser, no bank contract. Default rate: BNB average for new housing loans (via /api/rate, ECB MIR series).
// Citizenship: Bulgaria / other EU / non-EU. BG and EU: down payment from 15% (BNB: loan ≤ 85% of the price), non-EU from 30%.
// Own money = down payment + tax ~2.5% + notary ~1% (min €600) + translation €300 (not for Bulgarians) + bank ~€500.
// Income hint = payment × 2 (BNB: payment ≤ 50% of income). The lead button calls opts.onLead(state).
(function () {
  const RATE = { rate: 2.43, month: '2026-10' };
  const T = {
    ru: { mT: 'Ипотечный калькулятор', cit: 'Ваше гражданство', cbg: 'Болгария', eu: 'Другая ЕС', non: 'Не из ЕС', per: '/мес.',
      sub: (l, y, r) => `Кредит ${l} · ${y} · ${r}`, down: 'Первый взнос', term: 'Срок', rate: 'Ставка',
      yrs: n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'год' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'года' : 'лет'}`,
      bnb: m => `Средняя по БНБ, ${m}:`, reset: 'вернуть', lgL: 'Кредит', lgI: 'Проценты за весь срок', lgO: 'Ваши деньги',
      own: 'Сколько нужно своих денег', oDown: 'Первый взнос', oCost: 'Налог, нотариус, перевод', oCostBg: 'Налог, нотариус', oBank: 'Банк: оценка и оформление', ownT: 'Итого своих',
      inc: p => `Банк обычно даёт кредит, если платёж не больше половины дохода. Нужен доход семьи <b>от ${p}/мес.</b>`,
      nonW: 'Гражданам не из ЕС болгарские банки дают кредит реже. Первый взнос обычно 30–50%, нужны подтверждённые доходы и документы. Поэтому здесь взнос от 30%.',
      disc: 'Примерный расчёт, не предложение банка. Ставка — средняя по новым жилищным кредитам по данным БНБ, ваша может отличаться.',
      cta: 'Хочу консультацию по кредиту', ctaS: 'Бесплатно. Подскажем банк и проверим, дадут ли вам кредит.',
      teaser: p => `в ипотеку от ${p}/мес.`, teaserS: 'посчитать',
      shT: 'Консультация по кредиту', shS: 'С вами свяжутся и подскажут банк. Брокер объекта увидит заявку.', sum: (p, d, y) => `Расчёт: платёж ${p}/мес., взнос ${d}, срок ${y}`,
      ck: 'Отправляя заявку, вы соглашаетесь, что брокер объекта (и кредитный консультант-партнёр, если он есть) свяжется с вами по этому кредиту.', send: 'Отправить заявку',
      okT: 'Заявка отправлена', okS: 'Брокер свяжется с вами по кредиту, обычно в течение дня.' },
    bg: { mT: 'Ипотечен калкулатор', cit: 'Вашето гражданство', cbg: 'България', eu: 'Друга от ЕС', non: 'Извън ЕС', per: '/мес.',
      sub: (l, y, r) => `Кредит ${l} · ${y} · ${r}`, down: 'Самоучастие', term: 'Срок', rate: 'Лихва',
      yrs: n => `${n} ${n === 1 ? 'година' : 'години'}`,
      bnb: m => `Средна по БНБ, ${m}:`, reset: 'върни', lgL: 'Кредит', lgI: 'Лихви за целия срок', lgO: 'Ваши пари',
      own: 'Колко собствени пари трябват', oDown: 'Самоучастие', oCost: 'Данък, нотариус, превод', oCostBg: 'Данък, нотариус', oBank: 'Банка: оценка и такси', ownT: 'Общо собствени',
      inc: p => `Банката обикновено отпуска кредит, ако вноската е до половината от дохода. Нужен е доход на семейството <b>от ${p}/мес.</b>`,
      nonW: 'На граждани извън ЕС българските банки отпускат кредит по-рядко. Самоучастието обикновено е 30–50%, нужни са доказани доходи и документи. Затова тук е от 30%.',
      disc: 'Ориентировъчно изчисление, не е оферта на банка. Лихвата е средната за нови жилищни кредити по данни на БНБ, вашата може да е различна.',
      cta: 'Искам консултация за кредит', ctaS: 'Безплатно. Ще подскажем банка и ще проверим дали ще ви отпуснат кредит.',
      teaser: p => `с кредит от ${p}/мес.`, teaserS: 'изчисли',
      shT: 'Консултация за кредит', shS: 'Ще се свържат с вас и ще подскажат банка. Брокерът на имота ще види заявката.', sum: (p, d, y) => `Изчисление: вноска ${p}/мес., самоучастие ${d}, срок ${y}`,
      ck: 'С изпращането се съгласявате брокерът на имота (и кредитен консултант партньор, ако има) да се свърже с вас за този кредит.', send: 'Изпрати заявка',
      okT: 'Заявката е изпратена', okS: 'Брокерът ще се свърже с вас за кредита, обикновено до един ден.' },
    en: { mT: 'Mortgage calculator', cit: 'Your citizenship', cbg: 'Bulgaria', eu: 'Other EU', non: 'Non-EU', per: '/mo',
      sub: (l, y, r) => `Loan ${l} · ${y} · ${r}`, down: 'Down payment', term: 'Term', rate: 'Interest rate',
      yrs: n => `${n} ${n === 1 ? 'year' : 'years'}`,
      bnb: m => `BNB average, ${m}:`, reset: 'reset', lgL: 'Loan', lgI: 'Interest over the term', lgO: 'Your money',
      own: 'How much of your own money', oDown: 'Down payment', oCost: 'Tax, notary, translation', oCostBg: 'Tax, notary', oBank: 'Bank: valuation and fees', ownT: 'Your money in total',
      inc: p => `Banks usually lend if the payment is no more than half of your income. You need a household income <b>from ${p}/mo</b>.`,
      nonW: 'Bulgarian banks lend to non-EU citizens less often. The down payment is usually 30–50%, and proof of income and documents are needed. So here it starts at 30%.',
      disc: 'An approximate calculation, not a bank offer. The rate is the BNB average for new housing loans; yours may differ.',
      cta: 'Get advice on a mortgage', ctaS: 'Free. We suggest a bank and check whether you are likely to get a loan.',
      teaser: p => `with a mortgage from ${p}/mo`, teaserS: 'calculate',
      shT: 'Mortgage advice', shS: 'You will be contacted and pointed to a bank. The listing agent will see the request.', sum: (p, d, y) => `Estimate: ${p}/mo, down payment ${d}, term ${y}`,
      ck: 'By sending, you agree that the listing agent (and a partner mortgage adviser, if there is one) may contact you about this loan.', send: 'Send request',
      okT: 'Request sent', okS: 'The agent will contact you about the loan, usually within a day.' }
  };
  const LOC = { bg: 'bg-BG', ru: 'ru-RU', en: 'en-GB' };
  const L = lg => T[lg] ? lg : 'en';
  const MN = { bg: 'яну фев мар апр май юни юли авг сеп окт ное дек', ru: 'янв фев мар апр май июн июл авг сен окт ноя дек', en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec' };
  const MON = (m, lg) => { const [y, mo] = String(m).split('-'); const n = MN[L(lg)].split(' ')[+mo - 1]; return n ? `${n}${L(lg) === 'en' ? '' : '.'} ${y}` : m; };
  const eur = (n, lg) => '€' + Math.round(n).toLocaleString(LOC[L(lg)]).replace(/[\u00a0\u202f ]/g, ' ');
  const pct = (n, lg) => (+n).toLocaleString(LOC[L(lg)], { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  let S = null; // shared state: one calculator per page
  function load(lg) {
    if (S) return S;
    let s = {}; try { s = JSON.parse(localStorage.getItem('og-mg') || '{}') } catch (_) {}
    const c = ['bg', 'eu', 'non'].includes(s.c) ? s.c : (L(lg) === 'bg' ? 'bg' : 'eu');
    S = { c, d: +s.d || (c === 'non' ? 40 : 20), y: +s.y || 25, r: RATE.rate, rset: false };
    if (c === 'non' && S.d < 30) S.d = 40;
    return S;
  }
  function save() { try { localStorage.setItem('og-mg', JSON.stringify({ c: S.c, d: S.d, y: S.y })) } catch (_) {} }
  function calc(price, s) {
    const down = price * s.d / 100, Lo = price - down, n = s.y * 12, r = s.r / 100 / 12;
    const m = r ? Lo * r / (1 - Math.pow(1 + r, -n)) : Lo / n;
    const costs = price * .025 + Math.max(600, price * .01) + (s.c === 'bg' ? 0 : 300), bank = 500;
    return { down, L: Lo, m, int: m * n - Lo, costs, bank, own: down + costs + bank, inc: m * 2 };
  }
  const CSS = `.ogmg .mg-cit{font-size:12px;color:var(--mute);font-weight:700;margin-top:2px}
.ogmg .mg-seg{display:flex;background:var(--surface,#f6f2ea);border:1px solid var(--line);border-radius:12px;padding:3px;margin:4px 0 12px}
.ogmg .mg-seg button{flex:1;border:0;background:none;font:700 13.5px var(--font-text);padding:8px 4px;border-radius:9px;cursor:pointer;color:var(--mute);min-height:38px}
.ogmg .mg-seg button.on{background:var(--surface-2,#fff);color:var(--ink);box-shadow:0 1px 4px rgba(20,17,13,.12)}
.ogmg .mg-big{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.ogmg .mg-big b{font:700 30px/1.1 var(--font-display);color:var(--ink)}.ogmg .mg-big span{color:var(--mute);font-weight:600}
.ogmg .mg-sub{color:var(--mute);font-size:13px;margin:2px 0 12px}
.ogmg .mg-sl{margin:12px 0 2px}.ogmg .mg-sl .mg-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:14px}
.ogmg .mg-sl .mg-h span{color:var(--mute);font-weight:600}.ogmg .mg-sl .mg-h b{font-weight:800}.ogmg .mg-sl .mg-h b small{font-weight:600;color:var(--mute);margin-left:6px}
.ogmg input[type=range]{display:block;width:100%;accent-color:var(--brand-fill);margin:6px 0 0;height:26px;min-height:0;padding:0;border:0;background:none;box-shadow:none}
.ogmg .mg-rng{display:flex;justify-content:space-between;font-size:11.5px;color:var(--mute)}
.ogmg .mg-bnb{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;color:var(--mute);margin-top:2px}
.ogmg .mg-bnb i{font-style:normal;background:var(--ok-soft);color:var(--ink);border-radius:99px;padding:1px 8px;font-weight:700}
.ogmg .mg-bnb button{border:0;background:none;color:var(--brand);font:700 12px var(--font-text);cursor:pointer;padding:0;min-height:0}
.ogmg .mg-bar2{display:flex;height:10px;border-radius:99px;overflow:hidden;margin:14px 0 6px;background:var(--line)}
.ogmg .mg-bar2 i{display:block;transition:width .15s}.ogmg .mg-bar2 .mg-a{background:var(--ink)}.ogmg .mg-bar2 .mg-b{background:var(--brand-fill)}.ogmg .mg-bar2 .mg-c{background:var(--brand-soft)}
.ogmg .mg-lg{display:flex;gap:4px 12px;flex-wrap:wrap;font-size:12px;color:var(--mute)}.ogmg .mg-lg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px}
.ogmg .mg-own{border-top:1px dashed var(--line-strong);margin-top:14px;padding-top:12px}.ogmg .mg-own .mg-t{font-weight:800;font-size:14.5px;margin-bottom:6px}
.ogmg .mg-kv2{display:grid;grid-template-columns:1fr auto;gap:4px 14px;font-size:14px}.ogmg .mg-kv2 span{color:var(--mute)}
.ogmg .mg-tot{border-top:1px solid var(--line);margin-top:6px;padding-top:6px}.ogmg .mg-tot b{font:700 17px var(--font-display)}
.ogmg .mg-warn{background:var(--warn-soft);border-radius:10px;padding:9px 11px;font-size:13px;margin:0 0 10px;line-height:1.45}
.ogmg .mg-inc{background:var(--surface,#f6f2ea);border-radius:10px;padding:8px 11px;font-size:13px;margin-top:10px}.ogmg .mg-inc b{font-weight:800}
.ogmg .mg-disc{font-size:12px;color:var(--mute);margin-top:10px;line-height:1.45}
.ogmg .mg-cta{width:100%;margin-top:12px}.ogmg .mg-ctas{font-size:12px;color:var(--mute);text-align:center;margin-top:5px}
.ogmg-t{display:inline-flex;align-items:center;gap:6px;margin-top:8px;font:700 13.5px var(--font-text);color:var(--brand-strong);background:var(--brand-soft);border-radius:999px;padding:5px 12px;border:0;cursor:pointer;min-height:0}
.ogmg-t small{font-weight:600;color:var(--mute)}
@media(min-width:980px){.ogmg .mg-cols{display:grid;grid-template-columns:1fr 1fr;gap:0 28px}.ogmg .mg-own{border-top:0;margin-top:0;padding-top:0;border-left:1px dashed var(--line-strong);padding-left:24px}}`;
  function css() { if (document.getElementById('ogmg-css')) return; const st = document.createElement('style'); st.id = 'ogmg-css'; st.textContent = CSS; document.head.appendChild(st); }
  let OPTS = { onLead: null }, bound = false;
  // Card markup. Numbers are filled by upd(), so sliders keep working while dragged (no re-render).
  function card(price, lg) {
    css(); const t = T[L(lg)], s = load(lg), mn = s.c === 'non' ? 30 : 15;
    return `<div class="card ogmg" id="ogmg" data-price="${+price}" data-lg="${L(lg)}"><div class="lb">${t.mT}</div>
<div class="mg-cit">${t.cit}</div><div class="mg-seg" role="radiogroup">${[['bg', t.cbg], ['eu', t.eu], ['non', t.non]].map(([k, v]) => `<button type="button" role="radio" aria-checked="${s.c === k}" class="${s.c === k ? 'on' : ''}" data-mgc="${k}">${v}</button>`).join('')}</div>
<div class="mg-cols"><div><div class="mg-warn" data-mg="warn" ${s.c === 'non' ? '' : 'hidden'}>${t.nonW}</div>
<div class="mg-big"><b data-mg="m"></b><span>${t.per}</span></div><div class="mg-sub" data-mg="sub"></div>
<div class="mg-sl"><div class="mg-h"><span>${t.down}</span><b><span data-mg="dp" style="color:inherit;font-weight:800"></span><small data-mg="de"></small></b></div><input type="range" min="${mn}" max="70" step="1" value="${s.d}" data-mgk="d" aria-label="${t.down}"><div class="mg-rng"><span data-mg="mn">${mn}%</span><span>70%</span></div></div>
<div class="mg-sl"><div class="mg-h"><span>${t.term}</span><b data-mg="y"></b></div><input type="range" min="5" max="30" step="1" value="${s.y}" data-mgk="y" aria-label="${t.term}"><div class="mg-rng"><span>5</span><span>30</span></div></div>
<div class="mg-sl"><div class="mg-h"><span>${t.rate}</span><b data-mg="r"></b></div><input type="range" min="1.5" max="6" step="0.05" value="${s.r}" data-mgk="r" aria-label="${t.rate}">
<div class="mg-bnb"><span data-mg="bm"></span> <i data-mg="bv"></i><button type="button" data-mgreset hidden>${t.reset}</button></div></div>
<div class="mg-bar2" aria-hidden="true"><i class="mg-a" data-mg="wa"></i><i class="mg-b" data-mg="wb"></i><i class="mg-c" data-mg="wc"></i></div>
<div class="mg-lg"><span><i style="background:var(--ink)"></i>${t.lgO} <span data-mg="lo"></span></span><span><i style="background:var(--brand-fill)"></i>${t.lgL} <span data-mg="ll"></span></span><span><i style="background:var(--brand-soft)"></i>${t.lgI} <span data-mg="li"></span></span></div></div>
<div class="mg-own"><div class="mg-t">${t.own}</div><div class="mg-kv2"><span data-mg="odl"></span><b data-mg="od"></b><span data-mg="ocl"></span><b data-mg="oc"></b><span>${t.oBank}</span><b data-mg="ob"></b></div>
<div class="mg-kv2 mg-tot"><span style="color:var(--ink);font-weight:800">${t.ownT}</span><b data-mg="ot"></b></div><div class="mg-inc" data-mg="inc"></div>
<button type="button" class="btn pri mg-cta" data-mglead>${t.cta}</button><div class="mg-ctas">${t.ctaS}</div><div class="mg-disc">${t.disc}</div></div></div></div>`;
  }
  function teaser(price, lg) { css(); const t = T[L(lg)], c = calc(+price, load(lg)); return `<button type="button" class="ogmg-t" data-mgto><span>${t.teaser(`<span data-mg="tm">${eur(c.m, lg)}</span>`)}</span> <small>· ${t.teaserS} ↓</small></button>`; }
  function upd() {
    const el = document.getElementById('ogmg'); if (!el) return;
    const price = +el.dataset.price, lg = el.dataset.lg, t = T[lg], s = S, c = calc(price, s);
    const q = k => el.querySelector(`[data-mg="${k}"]`), set = (k, v, h) => { const x = q(k); if (x) x[h ? 'innerHTML' : 'textContent'] = v; };
    set('m', eur(c.m, lg)); set('sub', t.sub(eur(c.L, lg), t.yrs(s.y), pct(s.r, lg))); set('dp', s.d + '%'); set('de', eur(c.down, lg)); set('y', t.yrs(s.y)); set('r', pct(s.r, lg));
    set('bm', t.bnb(MON(RATE.month, lg))); set('bv', pct(RATE.rate, lg));
    const rb = el.querySelector('[data-mgreset]'); if (rb) rb.hidden = Math.abs(s.r - RATE.rate) < .001;
    const tot = c.L + c.int + c.own, w = x => (x / tot * 100).toFixed(1) + '%';
    q('wa').style.width = w(c.own); q('wb').style.width = w(c.L); q('wc').style.width = w(c.int);
    set('lo', eur(c.own, lg)); set('ll', eur(c.L, lg)); set('li', eur(c.int, lg));
    set('odl', `${t.oDown} ${s.d}%`); set('od', eur(c.down, lg)); set('ocl', s.c === 'bg' ? t.oCostBg : t.oCost); set('oc', eur(c.costs, lg)); set('ob', '~' + eur(c.bank, lg)); set('ot', '≈ ' + eur(c.own, lg));
    set('inc', t.inc(eur(c.inc, lg)), 1);
    q('warn').hidden = s.c !== 'non';
    el.querySelectorAll('[data-mgc]').forEach(b => { const on = b.dataset.mgc === s.c; b.classList.toggle('on', on); b.setAttribute('aria-checked', on) });
    const dI = el.querySelector('[data-mgk="d"]'), mn = s.c === 'non' ? 30 : 15; dI.min = mn; dI.value = s.d; set('mn', mn + '%');
    el.querySelector('[data-mgk="y"]').value = s.y; el.querySelector('[data-mgk="r"]').value = s.r;
    document.querySelectorAll('[data-mg="tm"]').forEach(x => x.textContent = eur(c.m, lg));
  }
  function state() { const el = document.getElementById('ogmg'); if (!el || !S) return null; const c = calc(+el.dataset.price, S); return { cit: S.c, d: S.d, y: S.y, r: S.r, m: Math.round(c.m), down: Math.round(c.down) }; }
  function bind(opts) {
    Object.assign(OPTS, opts || {}); upd();
    if (bound) return; bound = true;
    document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.mgk; if (!k || !S) return; S[k] = +e.target.value; if (k === 'r') S.rset = true; save(); upd(); });
    document.addEventListener('click', e => {
      const c = e.target.closest('[data-mgc]'); if (c && S) { const was = S.c; S.c = c.dataset.mgc; if (S.c === 'non' && S.d < 30) S.d = 40; if (S.c !== 'non' && was === 'non' && S.d === 40) S.d = 20; save(); upd(); return; }
      if (e.target.closest('[data-mgreset]') && S) { S.r = RATE.rate; S.rset = false; upd(); return; }
      if (e.target.closest('[data-mgto]')) { const m = document.getElementById('ogmg'); m && m.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (e.target.closest('[data-mglead]') && OPTS.onLead) OPTS.onLead(state());
    });
  }
  // Fresh BNB rate (cached a day at the edge); the page works with the built-in value until it comes.
  try { fetch('/api/rate').then(r => r.ok ? r.json() : null).then(j => { if (j && j.rate > 0) { RATE.rate = j.rate; RATE.month = j.month; if (S && !S.rset) S.r = j.rate; upd(); } }).catch(() => {}); } catch (_) {}
  window.OGMG = { card, teaser, bind, upd, state, T, L, eur, pct, RATE };
})();
