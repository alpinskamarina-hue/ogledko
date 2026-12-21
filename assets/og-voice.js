/* Огледко Pro → «Глас» (/app/#voice, 106_pro_voice.sql).
   Брокерът вижда статиите от „Въпроси“, които чакат глас, и пише или диктува 2–5 изречения към раздел.
   Гласът отива при Калина за проверка; на сайта излиза с име, снимка и страница на брокера.
   OGVOICE.render(main, {sb, SB_URL, toast, user}) — рисува и държи състоянието си сам. */
(function () {
  const L = s => (window.OG_T ? OG_T(s) : s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const IC = (n, s) => (window.OGI ? OGI.svg(n, s || 18) : '');
  const V = { d: null, err: '', open: null, ed: {}, busy: {}, rec: null, recKey: '', ctx: null };
  const AUD = { in: 'В България', abroad: 'От чужбина', both: 'За всички' };
  const ST = { draft: ['Чернова', ''], sent: ['На проверка', 'w'], ok: ['Публикуван', 'ok'], hidden: ['Скрит', 'x'] };
  const LANG = { bg: 'BG', ru: 'RU', en: 'EN' };

  // Markdown на статията → раздели: '' = краткият отговор в началото, после всеки «## заглавие»
  function sections(md) {
    let s = String(md || '').replace(/\r/g, '');
    if (s.startsWith('---\n')) { const e = s.indexOf('\n---', 4); if (e > 0) s = s.slice(e + 4); }
    const out = []; let cur = { title: '', body: [] };
    for (const line of s.split('\n')) {
      const m = line.match(/^##\s+(.+?)\s*#*$/);
      if (m) { out.push(cur); cur = { title: m[1].trim(), body: [] }; } else cur.body.push(line);
    }
    out.push(cur);
    return out.map(x => {
      const txt = x.body.join('\n'), hints = [];
      const clean = txt.replace(/^>\s*\[!GOLOS\]\s*([^\n]*)((?:\n>[^\n]*)*)/gim, (_, a, b) => { hints.push((a + ' ' + b.replace(/\n>\s?/g, ' ')).trim()); return ''; });
      const plain = clean.replace(/^#.*$/gm, '').replace(/[*_`>|]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
      return { title: x.title, hint: hints.join(' '), text: plain };
    }).filter(x => x.title || x.text || x.hint);
  }
  const key = (a, sec) => a + '|' + sec;
  function mineOf(aid, sec) { return ((V.d && V.d.mine) || []).find(v => v.article_id === aid && v.section === sec); }
  function edOf(aid, sec) {
    const k = key(aid, sec);
    if (!V.ed[k]) { const m = mineOf(aid, sec); V.ed[k] = m ? { id: m.id, body: m.body, kind: m.kind, checked: m.checked, mine: m.status !== 'draft', status: m.status } : { body: '', kind: 'voice', checked: false, mine: false }; }
    return V.ed[k];
  }

  async function load() {
    const { data, error } = await V.ctx.sb.rpc('pro_voice_list');
    V.err = error ? error.message : ''; V.d = data || { open: [], mine: [], stats: {} };
  }
  async function fn(body) {
    const { data: { session } } = await V.ctx.sb.auth.getSession();
    const r = await fetch(V.ctx.SB_URL + '/functions/v1/telegram', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.msg || j.error || r.status); return j;
  }

  function statsHtml() {
    const s = V.d.stats || {};
    return `<div class="ogv-st"><div><b>${s.ok || 0}</b><span>${esc(L('публикувани гласа'))}</span></div><div><b>${s.wait || 0}</b><span>${esc(L('на проверка'))}</span></div><div><b>${s.leads30 || 0}</b><span>${esc(L('заявки от „Въпроси“ за 30 дни'))}</span></div>
      <div class="${s.ok ? 'xp on' : 'xp'}">${IC('star', 20)}<span>${esc(s.ok ? L('Имате значка „Експерт“ на страницата си и под статиите') : L('Първият приет глас дава значка „Експерт“'))}</span></div></div>`;
  }
  function listHtml() {
    const open = V.d.open || [], mine = V.d.mine || [];
    const wait = open.filter(a => !a.mine_n), done = open.filter(a => a.mine_n);
    const card = a => `<button class="ogv-a" data-vopen="${esc(a.id)}"><span class="t">${esc(a.title)}</span><span class="s">${esc(L(AUD[a.audience] || AUD.both))} · ${LANG[a.lang] || a.lang}${a.v_ok ? ' · ' + a.v_ok + ' ' + esc(L(a.v_ok === 1 ? 'глас вече има' : 'гласа вече има')) : ' · ' + esc(L('още няма глас'))}${a.stage === 'published' ? ' · ' + esc(L('на сайта')) : ''}</span><span class="go">›</span></button>`;
    return `${!V.d.handle ? `<div class="msg">${esc(L('Задайте @ник в Профил → Акаунт: под гласа ви ще има линк към вашата страница и бутон „Попитайте брокера“.'))}</div>` : ''}
      <h3>${esc(L('Чакат вашия глас'))} · ${wait.length}</h3>${wait.length ? wait.map(card).join('') : `<div class="card s">${esc(L('Засега няма нови въпроси. Калина ще добави, щом подготви структурата.'))}</div>`}
      ${done.length ? `<h3>${esc(L('Вече отговорихте'))} · ${done.length}</h3>${done.map(card).join('')}` : ''}
      ${mine.length ? `<h3>${esc(L('Моите гласове'))}</h3>${mine.map(v => `<div class="ogv-m"><div><b>${esc(v.title)}</b>${v.section ? ' · ' + esc(v.section) : ''}<p>${esc(v.body.slice(0, 220))}${v.body.length > 220 ? '…' : ''}</p></div><div class="r"><span class="ogv-chip ${(ST[v.status] || ST.draft)[1]}">${esc(L((ST[v.status] || ST.draft)[0]))}</span>${v.status === 'ok' && v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(L('Виж'))} ↗</a>` : ''}<button class="lnk" data-vopen="${esc(v.article_id)}">${esc(L('Отвори'))}</button></div></div>`).join('')}` : ''}`;
  }
  function secHtml(a, s, i) {
    const e = edOf(a.id, s.title), k = key(a.id, s.title), oth = (a.others || []).filter(v => v.section === s.title), sr = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    const rec = V.rec && V.recKey === k, b = V.busy[k];
    return `<div class="ogv-sec" data-k="${esc(k)}"><div class="h"><b>${i ? i + '. ' + esc(s.title) : esc(L('Кратък отговор'))}</b>${e.status ? `<span class="ogv-chip ${(ST[e.status] || ST.draft)[1]}">${esc(L((ST[e.status] || ST.draft)[0]))}</span>` : ''}</div>
      ${s.text ? `<p class="tx">${esc(s.text.slice(0, 320))}${s.text.length > 320 ? '…' : ''}</p>` : ''}
      ${oth.map(v => `<div class="ogv-o"><b>${esc(v.name)}</b>: ${esc(v.body.slice(0, 200))}${v.body.length > 200 ? '…' : ''}</div>`).join('')}
      ${s.hint ? `<div class="ogv-hint">${IC('mic', 16)} ${esc(s.hint)}</div>` : ''}
      <div class="ogv-k"><label><input type="radio" name="vk${i}" data-vkind="voice" ${e.kind !== 'case' ? 'checked' : ''}> ${esc(L('Съвет'))}</label><label><input type="radio" name="vk${i}" data-vkind="case" ${e.kind === 'case' ? 'checked' : ''}> ${esc(L('Случай от практиката'))}</label></div>
      <div class="ogv-ta"><textarea rows="4" maxlength="1500" data-vbody placeholder="${esc(L('Вашият глас: 2–5 изречения със свои думи. Без имена на клиенти, телефони и точни адреси.'))}">${esc(e.body)}</textarea>
        ${sr ? `<button class="mic ${rec ? 'on' : ''}" data-vmic title="${esc(L('Диктувай'))}">${IC('mic', 20)}</button>` : ''}</div>
      <div class="ogv-row"><span class="s" data-vlen>${e.body.length}/1500</span><button class="lnk" data-vtidy ${b ? 'disabled' : ''}>${IC('ai', 14)} ${esc(b === 'tidy' ? L('Рада подрежда…') : L('Подреди с Рада'))}</button></div>
      <label class="ogv-c"><input type="checkbox" data-vchk ${e.checked ? 'checked' : ''}> ${esc(L('Проверих фактите в този раздел'))}</label>
      <label class="ogv-c"><input type="checkbox" data-vmine ${e.mine ? 'checked' : ''}> <b>${esc(L('Това са моите думи и моят опит'))}</b></label>
      <div class="ogv-row"><button class="pri" data-vsend ${b ? 'disabled' : ''}>${esc(b === 'send' ? L('Изпращане…') : e.status === 'ok' ? L('Изпрати поправката') : L('Изпрати гласа'))}</button><button class="sec" data-vdraft ${b ? 'disabled' : ''}>${esc(L('Запази чернова'))}</button>${e.id && e.status !== 'ok' ? `<button class="lnk" data-vdel>${esc(L('Изтрий'))}</button>` : ''}</div></div>`;
  }
  function editorHtml(a) {
    const secs = sections(a.md);
    return `<button class="back" data-vback>${IC('back')}${esc(L('Глас'))}</button>
      <div class="ogv-head"><span class="ogv-chip">${esc(L(AUD[a.audience] || AUD.both))} · ${LANG[a.lang] || a.lang}</span><h2>${esc(a.title)}</h2>
      <p class="s">${esc(L('Структурата и фактите са готови. Добавете своя опит към един или няколко раздела: и един глас е достатъчно.'))}</p></div>
      ${secs.map((s, i) => secHtml(a, s, i)).join('')}
      <div class="ogv-note">${IC('ai', 16)} ${esc(L('Ако в раздел има грешка във фактите, напишете „тук не е така“ и защо: Калина ще провери. Гласът излиза на сайта след проверка, с вашето име, снимка и страница.'))}</div>`;
  }
  function draw() {
    const m = V.m; if (!m || !m.isConnected) return;
    if (V.err) { m.innerHTML = `<h1>${esc(L('Глас'))}</h1><div class="msg err">${esc(L('Грешка'))}: ${esc(V.err)}</div>`; return; }
    const a = V.open && (V.d.open || []).find(x => x.id === V.open);
    m.innerHTML = `<div id="ogv">${a ? editorHtml(a) : `<h1>${esc(L('Глас във „Въпроси“'))}</h1><p class="mute">${esc(L('Купувачи от България и чужбина питат, а вие отговаряте със свой опит. Името, снимката и страницата ви се появяват в статията и в Google, а заявките от бутона „Попитайте брокера“ идват направо в CRM.'))}</p>${statsHtml()}${listHtml()}`}</div>`;
  }

  function secEl(t) { return t.closest('.ogv-sec'); }
  function edByEl(el) { const [aid, ...rest] = el.dataset.k.split('|'); return { aid, sec: rest.join('|'), e: edOf(aid, rest.join('|')), k: el.dataset.k }; }

  async function save(el, status) {
    const { aid, sec, e, k } = edByEl(el), T = V.ctx.toast || alert;
    V.busy[k] = 'send'; draw();
    const p = { id: e.id || null, article_id: aid, section: sec, kind: e.kind, body: e.body, checked: e.checked, mine: e.mine, status };
    const { data, error } = await V.ctx.sb.rpc('pro_voice_save', { p });
    V.busy[k] = '';
    if (error) { draw(); T(L(error.message)); return; }
    e.id = data.id; e.status = data.status;
    await load(); draw();
    T(status === 'sent' ? L('Гласът е изпратен. Калина ще го провери, после излиза на сайта.') : L('Черновата е запазена'));
  }
  function mic(el) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
    if (V.rec) { try { V.rec.stop(); } catch (_) {} return; }
    const { e, k, aid } = edByEl(el), a = (V.d.open || []).find(x => x.id === aid);
    const r = new SR(); r.lang = ({ ru: 'ru-RU', en: 'en-US' })[(a && a.lang) || window.OG_LANG] || 'bg-BG'; r.continuous = true; r.interimResults = true;
    const base = e.body ? e.body.replace(/\s*$/, ' ') : ''; let fin = '';
    r.onresult = ev => { let im = ''; for (let i = ev.resultIndex; i < ev.results.length; i++) { const x = ev.results[i]; if (x.isFinal) fin += x[0].transcript + ' '; else im += x[0].transcript; } e.body = (base + fin + im).trimStart().slice(0, 1500); const ta = document.querySelector(`.ogv-sec[data-k="${CSS.escape(k)}"] textarea`); if (ta) ta.value = e.body; };
    r.onerror = ev => { if (ev.error === 'not-allowed') (V.ctx.toast || alert)(L('Разрешете микрофона в браузъра')); };
    r.onend = () => { V.rec = null; V.recKey = ''; e.body = (base + fin).trim() || e.body; draw(); };
    V.rec = r; V.recKey = k; try { r.start(); } catch (_) { V.rec = null; } draw();
  }
  async function tidy(el) {
    const { e, k, sec } = edByEl(el), T = V.ctx.toast || alert;
    if ((e.body || '').trim().length < 20) { T(L('Първо напишете или надиктувайте няколко изречения')); return; }
    V.busy[k] = 'tidy'; draw();
    try { const j = await fn({ action: 'voice_tidy', text: e.body, section: sec }); if (j.text) e.body = j.text.slice(0, 1500); if (j.removed && j.removed.length) T(L('Рада махна лични данни') + ': ' + j.removed.join(', ')); }
    catch (er) { T(L('Грешка') + ': ' + er.message); }
    V.busy[k] = ''; draw();
  }

  let wired = false;
  function wire() {
    if (wired) return; wired = true;
    document.addEventListener('click', async ev => {
      const t = ev.target; if (!t.closest || !t.closest('#ogv')) return;
      let b;
      if ((b = t.closest('[data-vopen]'))) { V.open = b.dataset.vopen; draw(); scrollTo(0, 0); return; }
      if (t.closest('[data-vback]')) { V.open = null; draw(); return; }
      const el = secEl(t); if (!el) return;
      if (t.closest('[data-vmic]')) { ev.preventDefault(); mic(el); return; }
      if (t.closest('[data-vtidy]')) { ev.preventDefault(); tidy(el); return; }
      if (t.closest('[data-vsend]')) { ev.preventDefault(); save(el, 'sent'); return; }
      if (t.closest('[data-vdraft]')) { ev.preventDefault(); save(el, 'draft'); return; }
      if (t.closest('[data-vdel]')) {
        ev.preventDefault(); const { e, k } = edByEl(el);
        const { error } = await V.ctx.sb.rpc('pro_voice_delete', { p_id: e.id });
        if (error) { (V.ctx.toast || alert)(L(error.message)); return; }
        delete V.ed[k]; await load(); draw(); return;
      }
    });
    document.addEventListener('input', ev => {
      const t = ev.target; if (!t.closest || !t.closest('#ogv')) return;
      const el = secEl(t); if (!el) return; const { e } = edByEl(el);
      if (t.matches('[data-vbody]')) { e.body = t.value; const n = el.querySelector('[data-vlen]'); if (n) n.textContent = e.body.length + '/1500'; }
    });
    document.addEventListener('change', ev => {
      const t = ev.target; if (!t.closest || !t.closest('#ogv')) return;
      const el = secEl(t); if (!el) return; const { e } = edByEl(el);
      if (t.matches('[data-vkind]')) e.kind = t.dataset.vkind;
      if (t.matches('[data-vchk]')) e.checked = t.checked;
      if (t.matches('[data-vmine]')) e.mine = t.checked;
    });
  }

  window.OGVOICE = {
    async render(m, ctx) {
      V.m = m; V.ctx = ctx; wire();
      if (!V.d) { m.innerHTML = `<h1>${esc(L('Глас'))}</h1><p class="mute">${esc(L('Зареждане…'))}</p>`; await load(); draw(); return; }
      draw();
      if (!V.open) load().then(() => { if (!V.open) draw(); }); // свежи данни при всяко отваряне на списъка
    },
    count() { return V.d ? (V.d.open || []).filter(a => !a.mine_n).length : 0; },
    _sections: sections,
  };
})();
