// Огледко: brokers (Pro) and owners suggest their own Facebook / Telegram / Viber / Instagram groups (079_group_suggestions.sql).
// The card sits at the end of «Публикуване в групи». A suggestion waits for the admin (/adm/groups/ → «Кандидаты»);
// once approved it joins the shared list of every broker and owner of that city.
// Use: OGSG.init({sb, toast, rerender, groups: () => list}) once; OGSG.html(p, {pri, sec}) in the screen; OGSG.load() to refresh "my suggestions".
window.OGSG = (() => {
  let C = { sb: null, toast: (m) => alert(m), rerender: () => {}, groups: () => [] }, MINE = null, OPEN = false, BUSY = false, LAST = null;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Texts are Bulgarian keys of the assets/i18n.js dictionary; the card is marked data-noi18n and translated here.
  const T = (x) => (window.OG_T ? OG_T(x) : x);
  const CITY = (c) => { const L = window.OG_LANG, t = window.OWN_CITY_TR && OWN_CITY_TR[c]; return t && (L === 'ru' || L === 'en') ? t[L === 'ru' ? 0 : 1] : c; };
  const NETS = { fb: 'Facebook група', tg: 'Telegram група / канал', vb: 'Viber общност', ig: 'Instagram' };
  function css() {
    if (document.getElementById('ogsg-css')) return;
    const st = document.createElement('style'); st.id = 'ogsg-css';
    st.textContent = `.ogsg{margin-top:18px;padding:16px;border:1.5px dashed var(--line-strong,#d9cdb8);border-radius:16px;background:var(--surface,#fff)}
.ogsg h3{margin:0 0 4px;font-size:16px}.ogsg p{margin:0 0 10px;color:var(--mute,#6b6257);font-size:13.5px;line-height:1.45}
.ogsg form{display:grid;gap:10px;margin-top:6px}.ogsg label.f{display:grid;gap:4px;font-size:12.5px;font-weight:700;color:var(--mute,#6b6257)}
.ogsg input[type=text],.ogsg input[type=url],.ogsg select{width:100%;box-sizing:border-box;font:inherit;font-size:14px;padding:9px 11px;border:1px solid var(--line,#e7dcc8);border-radius:10px;background:var(--bg,#fff);color:var(--ink,#1d1a16)}
.ogsg .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:520px){.ogsg .two{grid-template-columns:1fr}}
.ogsg .chk{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13.5px;font-weight:600;color:var(--ink,#1d1a16)}.ogsg .chk label{display:flex;gap:6px;align-items:center}
.ogsg .hint{font-size:12.5px;font-weight:600;min-height:16px}.ogsg .hint.ok{color:var(--ok,#2f7d4f)}.ogsg .hint.no{color:var(--danger,#c8102e)}.ogsg .hint.w{color:var(--warn,#9a6a00)}
.ogsg .mine{margin-top:14px;border-top:1px solid var(--line,#e7dcc8);padding-top:10px}.ogsg .mine h4{margin:0 0 6px;font-size:13px;color:var(--mute,#6b6257)}
.ogsg .mr{display:flex;gap:8px;align-items:center;padding:6px 0;font-size:13.5px}.ogsg .mr b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ogsg .st{font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:20px;white-space:nowrap}.ogsg .st.new{background:var(--warn-soft,#fff3d6);color:var(--warn,#9a6a00)}
.ogsg .st.approved{background:var(--ok-soft,#e5f3ea);color:var(--ok,#2f7d4f)}.ogsg .st.rejected{background:var(--line,#eee);color:var(--mute,#6b6257)}
.ogsg .res{margin-top:10px;padding:10px 12px;border-radius:12px;background:var(--brand-soft,#fbe9ec);font-size:13.5px;font-weight:600}`;
    document.head.appendChild(st);
  }
  function init(o) { Object.assign(C, o || {}); css(); }
  async function load() {
    if (!C.sb) return;
    const { data, error } = await C.sb.rpc('my_group_suggestions');
    MINE = error ? [] : data || [];
  }
  // Instant check while typing: is it a group link, and is it already in the list?
  function check(raw) {
    const v = String(raw || '').trim();
    if (!v) return { cls: '', t: '' };
    const d = window.OGG && OGG.detect(v);
    if (!d || d.network === 'other' || d.network === 'mp') return { cls: 'no', t: T('Това не е линк към група във Facebook, Telegram, Viber или Instagram.') };
    if (d.network === 'fb' && !/^(facebook\.com|fb\.com)\/groups\/|^fb\.me\//i.test(d.url)) return { cls: 'no', t: T('Това е страница, не група. Отворете групата във Facebook и копирайте линка от адресната лента.') };
    const k = d.url.toLowerCase(), g = (C.groups() || []).find((x) => String(x.url || '').toLowerCase() === k);
    if (g) return { cls: 'w', t: T('Тази група вече е в списъка') + ': ' + (g.name || g.url), d, dup: true };
    if ((MINE || []).some((x) => String(x.url).toLowerCase() === k)) return { cls: 'w', t: T('Вече сте я предложили.'), d, dup: true };
    return { cls: 'ok', t: '✓ ' + T(NETS[d.network]), d };
  }
  function whereOpts(v) {
    return (window.OWN_AREAS || []).map(([a, cs]) => `<optgroup label="${esc(T(a))}"><option value="${esc(a)}" ${v === a ? 'selected' : ''}>${esc(T(a))}</option>${cs.map((c) => `<option value="${esc(c)}" ${v === c ? 'selected' : ''}>${esc(CITY(c))}</option>`).join('')}</optgroup>`).join('')
      + `<option value="${esc(OGG.ALL)}" ${v === OGG.ALL ? 'selected' : ''}>${esc(T('Цяла България'))}</option>`;
  }
  const ST = { new: 'На проверка', approved: 'Добавена в списъка', rejected: 'Не е одобрена' };
  function mineHtml() {
    if (!MINE || !MINE.length) return '';
    return `<div class="mine"><h4>${esc(T('Вашите предложения'))} · ${MINE.length}</h4>${MINE.slice(0, 20).map((x) => `<div class="mr"><b data-noi18n title="${esc(x.url)}">${esc(x.name || x.url)}</b><span class="st ${esc(x.status)}">${esc(T(ST[x.status] || x.status))}</span></div>`).join('')}</div>`;
  }
  const RES = {
    sent: 'Благодарим! Групата е изпратена за проверка. След одобрение ще се появи в списъка на всички брокери и собственици в града.',
    voted: 'Тази група вече е предложена и чака проверка. Отбелязахме, че и вие я препоръчвате.',
    exists: 'Тази група вече е в списъка.',
    rejected: 'Тази група вече беше проверена и не е включена в списъка (неактивна или не приема обяви за имоти).',
    bad: 'Линкът не е към група. Отворете групата и копирайте адреса от адресната лента.',
    limit: 'Днес изпратихте много предложения. Опитайте отново утре.',
  };
  // p = the property the screen is about (its city and deal are the defaults).
  function html(p, o) {
    o = o || {}; const pri = o.pri || 'pri', sec = o.sec || 'sec';
    const where = (p && p.city) || '';
    return `<div class="ogsg" id="ogsg" data-noi18n><h3>${esc(T('Знаете група, която я няма тук?'))}</h3>
<p>${esc(T('Добавете я. След проверка от екипа на Огледко тя ще се появи в списъка за публикуване на всички брокери и собственици в града. Колкото повече групи, толкова повече хора виждат обявите.'))}</p>
${OPEN ? `<form id="ogsgF" novalidate>
 <label class="f">${esc(T('Линк към групата'))}<input type="url" name="url" placeholder="https://www.facebook.com/groups/… / https://t.me/…" autocomplete="off" required></label>
 <div class="hint" id="ogsgH"></div>
 <label class="f">${esc(T('Име на групата (по желание)'))}<input type="text" name="name" maxlength="160" placeholder="${esc(T('напр. Имоти Варна — продажба и наем'))}"></label>
 <div class="two"><label class="f">${esc(T('Град или регион'))}<select name="where">${whereOpts(where)}</select></label>
  <label class="f">${esc(T('Какви обяви приема'))}<select name="deal"><option value="sr">${esc(T('Продажба и наем'))}</option><option value="s">${esc(T('Продажба'))}</option><option value="r">${esc(T('Наем'))}</option></select></label></div>
 <div class="f" style="font-size:12.5px;font-weight:700;color:var(--mute,#6b6257)">${esc(T('Език на групата'))}</div>
 <div class="chk"><label><input type="checkbox" name="l_bg" checked> BG</label><label><input type="checkbox" name="l_ru"> RU</label><label><input type="checkbox" name="l_en"> EN</label></div>
 <div class="chk"><label><input type="checkbox" name="owners"> <span>${esc(T('Само собственици, без посредници'))}</span></label></div>
 <label class="f">${esc(T('Бележка за проверяващия (по желание)'))}<input type="text" name="note" maxlength="300" placeholder="${esc(T('напр. публикациите се одобряват от админ, обяви само в петък'))}"></label>
 <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="${pri}" type="submit">${esc(T('Изпрати за проверка'))}</button><button class="${sec}" type="button" data-sg-close>${esc(T('Откажи'))}</button></div>
</form>` : `<button class="${pri}" type="button" data-sg-open style="width:100%">+ <span>${esc(T('Добави група'))}</span></button>`}
${LAST ? `<div class="res">${esc(T(RES[LAST] || LAST))}</div>` : ''}
${mineHtml()}</div>`;
  }
  async function send(f) {
    const c = check(f.url.value);
    if (!c.d) { const h = document.getElementById('ogsgH'); if (h) { h.className = 'hint no'; h.textContent = c.t || T('Поставете линк към групата.'); } return; }
    if (c.dup) { LAST = (MINE || []).some((x) => String(x.url).toLowerCase() === c.d.url.toLowerCase()) ? 'voted' : 'exists'; OPEN = false; C.rerender(); return; }
    const w = OGG.where(f.where.value), langs = ['bg', 'ru', 'en'].filter((l) => f['l_' + l].checked).map((l) => l.toUpperCase()).join(', ') || 'BG';
    BUSY = true; const b = f.querySelector('[type=submit]'); if (b) { b.disabled = true; b.textContent = T('Изпращане…'); }
    const { data, error } = await C.sb.rpc('suggest_group', { p_url: c.d.url, p_name: f.name.value || null, p_city: w.city || null, p_area: w.area || OGG.ALL,
      p_deal: f.deal.value, p_lang: langs, p_owners: f.owners.checked, p_note: f.note.value || null });
    BUSY = false;
    if (error) { C.toast(T('Грешка') + ': ' + error.message); if (b) { b.disabled = false; b.textContent = T('Изпрати за проверка'); } return; }
    LAST = (data && data.st) || 'sent';
    if (LAST === 'bad' || LAST === 'limit') { const h = document.getElementById('ogsgH'); if (h) { h.className = 'hint no'; h.textContent = T(RES[LAST]); } if (b) { b.disabled = false; b.textContent = T('Изпрати за проверка'); } LAST = null; return; }
    OPEN = false;
    await load(); C.rerender();
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-sg-open]')) { e.preventDefault(); OPEN = true; LAST = null; C.rerender(); setTimeout(() => { const i = document.querySelector('#ogsgF [name=url]'); if (i) i.focus(); }, 30); return; }
    if (e.target.closest('[data-sg-close]')) { e.preventDefault(); OPEN = false; C.rerender(); }
  });
  document.addEventListener('input', (e) => {
    if (!e.target.matches || !e.target.matches('#ogsgF [name=url]')) return;
    const c = check(e.target.value), h = document.getElementById('ogsgH'); if (!h) return;
    h.className = 'hint ' + c.cls; h.textContent = c.t;
    const f = e.target.form, n = f && f.name;
    if (c.d && c.d.network === 'tg' && n && !n.value) { const m = c.d.url.match(/^t\.me\/([^/+]+)$/i); if (m) n.placeholder = '@' + m[1]; }
  });
  document.addEventListener('submit', (e) => { if (e.target.id !== 'ogsgF') return; e.preventDefault(); if (!BUSY) send(e.target); });
  return { init, load, html, check, mine: () => MINE };
})();
