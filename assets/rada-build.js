// Огледко Build — «Рада проекта»: chat widget for the public project page (/novo/<slug>/) and the cabinet test chat.
// The answers come from the edge function build-rada (046_build_rada.sql). The widget keeps its own DOM node, so the
// page can re-render around it: after each render move RADA.el back into its placeholder.
(function () {
  const T = s => (window.OG_T ? OG_T(s) : s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const FN = () => (window.SB_URL || '') + '/functions/v1/build-rada';

  // Flat portrait of Рада (same look as the helper in the broker cabinet)
  let uid = 0;
  function avatar() {
    const id = 'rbav' + (++uid), skin = '#efc8a6', skin2 = '#dcae8a', hair = '#3b2620', red = '#c8102e';
    const x = (cx, cy, s) => `M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`;
    const st = [[38, 79], [42, 83], [46, 87], [62, 79], [58, 83], [54, 87], [50, 91], [34, 84], [66, 84], [30, 90], [70, 90]].map(p => x(p[0], p[1], 1.6)).join('');
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#${id})">
<circle cx="50" cy="50" r="50" fill="#f5c6c4"/><path d="M27 46Q24 74 31 84L69 84Q76 74 73 46Q72 22 50 21Q28 22 27 46Z" fill="${hair}"/><rect x="43.5" y="58" width="13" height="16" rx="5" fill="${skin2}"/>
<path d="M14 104Q16 76 50 72Q84 76 86 104Z" fill="#fffdf8"/><path d="${st}" stroke="${red}" stroke-width="1.5" stroke-linecap="round"/>
<ellipse cx="50" cy="46" rx="16.5" ry="19" fill="${skin}"/><circle cx="44" cy="47" r="1.9" fill="#1b1a17"/><circle cx="56" cy="47" r="1.9" fill="#1b1a17"/>
<path d="M41 42.5Q44 41 47 42.5M53 42.5Q56 41 59 42.5" stroke="${hair}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
<circle cx="40" cy="53" r="3" fill="#f19a95" opacity=".55"/><circle cx="60" cy="53" r="3" fill="#f19a95" opacity=".55"/>
<path d="M45.5 55Q50 58.5 54.5 55" stroke="#7a091c" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="50" cy="20" r="8" fill="${hair}"/><path d="M33 47Q32 25 50 25Q68 25 67 47Q63 33 52 31Q44 36 33 47Z" fill="${hair}"/><circle cx="66" cy="39" r="2.2" fill="${red}"/><circle cx="68" cy="35" r="1.8" fill="#fff"/></g></svg>`;
  }
  // Short answers: paragraphs, "- " lists, **bold**
  function rich(t) {
    const b = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    let h = '', list = [];
    const flush = () => { if (list.length) { h += `<ul>${list.map(x => `<li>${b(x)}</li>`).join('')}</ul>`; list = []; } };
    for (const line of String(t || '').split('\n')) {
      const m = line.match(/^\s*[-•*]\s+(.*)$/);
      if (m) { list.push(m[1]); continue; }
      flush(); if (line.trim()) h += `<p>${b(line.trim())}</p>`;
    }
    flush(); return h;
  }
  async function call(body, jwt) {
    const h = jwt ? { Authorization: 'Bearer ' + jwt, 'content-type': 'application/json' } : undefined;
    const r = await fetch(FN(), { method: 'POST', headers: h, body: JSON.stringify(body) });
    let j; try { j = await r.json(); } catch (_) { j = { error: 'server' }; }
    if (!r.ok && !j.error) j.error = 'server';
    return j;
  }

  const css = `
.rbw{display:flex;flex-direction:column;padding:0!important;overflow:hidden}
.rbw .rh{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line)}
.rbw .rh svg{width:40px;height:40px;flex:none}
.rbw .rh b{display:block;font:700 16px var(--font-display)}
.rbw .rh small{display:flex;align-items:center;gap:5px;color:var(--mute);font-size:12.5px}
.rbw .rh small i{width:7px;height:7px;border-radius:50%;background:var(--ok);display:inline-block}
.rbw .rh .x{margin-left:auto;background:none;border:0;color:var(--mute);cursor:pointer;padding:7px;border-radius:10px;display:grid;place-items:center}.rbw .rh .x svg{width:18px;height:18px}
.rbw .rh .x:hover{background:var(--bg);color:var(--ink)}
.rbw .rl{display:flex;flex-direction:column;gap:10px;padding:14px;max-height:430px;min-height:150px;overflow-y:auto;scroll-behavior:smooth}
.rbw .m{max-width:88%;padding:9px 12px;border-radius:14px;font-size:14.5px;line-height:1.45}
.rbw .m p{margin:0 0 6px}.rbw .m p:last-child{margin:0}.rbw .m ul{margin:4px 0 6px;padding-left:18px}.rbw .m li{margin:2px 0}
.rbw .m.a{background:var(--bg);border-top-left-radius:4px;align-self:flex-start}
.rbw .m.u{background:var(--brand-fill,#c8102e);color:#fff;border-top-right-radius:4px;align-self:flex-end;white-space:pre-wrap}
.rbw .m.u .ru{display:block;font-size:12px;opacity:.85;margin-bottom:2px}
.rbw .m.e{background:none;border:1px dashed var(--line);color:var(--mute);font-size:13.5px}
.rbw .us{display:flex;flex-direction:column;gap:6px;align-self:stretch}
.rbw .uc{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1.5px solid var(--ok);background:var(--ok-soft);border-radius:12px;cursor:pointer;text-align:left;font:inherit;color:var(--ink);width:100%}
.rbw .uc:hover{filter:brightness(.97)}
.rbw .uc b{font-size:14.5px;min-width:52px}.rbw .uc span{flex:1;font-size:13px;color:var(--mute)}.rbw .uc em{font-style:normal;font-weight:800;font-size:14px;white-space:nowrap}
.rbw .uc s{font-size:12px;color:var(--mute);margin-left:4px;font-weight:500}
.rbw .op{display:flex;flex-wrap:wrap;gap:6px}
.rbw .op button{border:1.5px solid var(--line);background:var(--surface-2);color:var(--ink);border-radius:999px;padding:6px 11px;font:600 13px var(--font-body,inherit);cursor:pointer}
.rbw .op button:hover{border-color:var(--brand);color:var(--brand)}
.rbw .lf{align-self:stretch;border:1.5px solid var(--brand);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;background:var(--surface-2)}
.rbw .lf b{font-size:14px}.rbw .lf input,.rbw .lf select{width:100%;margin:0}
.rbw .lf .r2{display:grid;grid-template-columns:1fr 120px;gap:8px}
.rbw .lf .ok{color:var(--ok);font-weight:700}
.rbw .dots{display:inline-flex;gap:4px}.rbw .dots i{width:6px;height:6px;border-radius:50%;background:var(--mute);animation:rbd 1s infinite}.rbw .dots i:nth-child(2){animation-delay:.15s}.rbw .dots i:nth-child(3){animation-delay:.3s}
@keyframes rbd{0%,80%,100%{opacity:.25}40%{opacity:1}}
.rbw form.ri{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line);align-items:flex-end}
.rbw form.ri textarea{flex:1;resize:none;min-height:42px;max-height:120px;margin:0;font:inherit;font-size:14.5px;padding:10px 12px;border-radius:12px}
.rbw form.ri button{flex:none;width:42px;height:42px;border-radius:12px;border:0;background:var(--brand-fill,#c8102e);color:#fff;display:grid;place-items:center;cursor:pointer}
.rbw form.ri button:disabled{opacity:.5;cursor:default}
.rbw form.ri button svg{width:19px;height:19px}
.rbw .nt{padding:0 14px 10px;color:var(--mute);font-size:12px}
.radafab svg{width:26px;height:26px;border-radius:50%;flex:none}
`;
  function addCss() { if (document.getElementById('rada-css')) return; const s = document.createElement('style'); s.id = 'rada-css'; s.textContent = css; document.head.appendChild(s); }
  const SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg>';

  // o: {key, greeting, starters, sub, note, send(msgs, unit) → {text, units, opts, ask_contact, chat, error}, lead({name, contact, channel}) → true,
  //     unit(id) → {num, line, price, old} | null, onUnit(id)}
  function create(o) {
    addCss();
    let S = { msgs: [], chat: null, lead: false };
    try { const x = JSON.parse(sessionStorage.getItem(o.key) || 'null'); if (x && Array.isArray(x.msgs)) S = x; } catch (_) { /* fresh */ }
    const save = () => { try { sessionStorage.setItem(o.key, JSON.stringify(S)); } catch (_) { /* private mode */ } };
    let busy = false, formFor = -1;
    const el = document.createElement('div'); el.className = 'card rbw'; el.id = 'rada';
    const greet = () => o.greeting || T('Здравейте! Аз съм Рада, консултант на проекта. Ще ви помогна да изберете апартамент и ще обясня цените, разсрочването и разходите по покупката. Какво търсите?');
    function unitsHtml(ids) {
      const us = (ids || []).map(id => [id, o.unit && o.unit(id)]).filter(x => x[1]);
      return us.length ? `<div class="us">${us.map(([id, u]) => `<button type="button" class="uc" data-rcu="${esc(id)}"><b>${esc(u.num)}</b><span>${esc(u.line || '')}</span><em>${esc(u.price || '')}${u.old ? `<s>${esc(u.old)}</s>` : ''}</em></button>`).join('')}</div>` : '';
    }
    function leadHtml(i) {
      if (S.lead) return '';
      return `<form class="lf" data-rlead="${i}"><b>${esc(T('Оставете контакт и отдел продажби ще се свърже с вас'))}</b>
        <input name="name" required maxlength="120" autocomplete="name" placeholder="${esc(T('Вашето име'))}">
        <div class="r2"><input name="contact" required maxlength="120" autocomplete="tel" inputmode="tel" placeholder="${esc(T('Телефон или @username'))}">
        <select name="channel" aria-label="${esc(T('Как да се свържем'))}">${[['whatsapp', 'WhatsApp'], ['viber', 'Viber'], ['telegram', 'Telegram'], ['phone', T('Обаждане')], ['email', 'Email']].map(c => `<option value="${c[0]}">${esc(c[1])}</option>`).join('')}</select></div>
        <button class="btn p sm" type="submit">${esc(T('Изпрати'))}</button></form>`;
    }
    function draw() {
      const last = S.msgs.length - 1;
      const askAt = (() => { for (let i = last; i >= 0; i--) if (S.msgs[i].role === 'assistant') return S.msgs[i].ask ? i : -1; return -1; })();
      const list = [`<div class="m a">${rich(greet())}</div>`];
      if (!S.msgs.length && o.starters && o.starters.length) list.push(`<div class="op">${o.starters.map(s => `<button type="button" data-rq="${esc(s)}">${esc(s)}</button>`).join('')}</div>`);
      S.msgs.forEach((m, i) => {
        if (m.role === 'user') { const u = m.unit && o.unit && o.unit(m.unit); list.push(`<div class="m u">${u ? `<span class="ru">${esc(T('Апартамент'))} ${esc(u.num)}</span>` : ''}${esc(m.text)}</div>`); return; }
        list.push(`<div class="m ${m.err ? 'e' : 'a'}">${rich(m.text)}</div>`);
        list.push(unitsHtml(m.units));
        if (i === askAt || (m.err && i === last && formFor === i)) list.push(leadHtml(i));
        if (i === last && m.opts && m.opts.length) list.push(`<div class="op">${m.opts.map(s => `<button type="button" data-rq="${esc(s)}">${esc(s)}</button>`).join('')}</div>`);
      });
      if (busy) list.push(`<div class="m a"><span class="dots"><i></i><i></i><i></i></span></div>`);
      const keep = el.querySelector('form.ri textarea');
      const val = keep ? keep.value : '', had = keep && document.activeElement === keep;
      const lf = el.querySelector('form.lf'); const lv = lf ? Object.fromEntries(new FormData(lf)) : null;
      el.innerHTML = `<div class="rh">${avatar()}<div><b>${esc(T('Рада'))}</b><small><i></i>${esc(o.sub || T('ИИ консултант на проекта · отговаря веднага'))}</small></div>${S.msgs.length ? `<button type="button" class="x" data-rreset title="${esc(T('Нов разговор'))}" aria-label="${esc(T('Нов разговор'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg></button>` : ''}</div>
        <div class="rl">${list.join('')}</div>
        <form class="ri"><textarea rows="1" maxlength="800" placeholder="${esc(T('Напишете въпрос…'))}" aria-label="${esc(T('Напишете въпрос…'))}"></textarea><button type="submit" aria-label="${esc(T('Изпрати'))}"${busy ? ' disabled' : ''}>${SEND}</button></form>
        ${o.note ? `<div class="nt">${esc(o.note)}</div>` : ''}`;
      const ta = el.querySelector('form.ri textarea'); ta.value = val; if (had) ta.focus();
      const lf2 = el.querySelector('form.lf'); if (lv && lf2) for (const [k, v] of Object.entries(lv)) if (lf2.elements[k]) lf2.elements[k].value = v;
      const rl = el.querySelector('.rl'); rl.scrollTop = rl.scrollHeight;
    }
    async function ask(text, unit) {
      text = String(text || '').trim(); if (!text || busy) return;
      S.msgs.push({ role: 'user', text: text.slice(0, 800), unit: unit || null }); busy = true; save(); draw();
      let r;
      try { r = await o.send(S.msgs.map(m => ({ role: m.role, text: m.text })), unit || null, S.chat); } catch (e) { console.error(e); r = { error: 'server' }; }
      busy = false;
      if (!r || r.error || !r.text) {
        S.msgs.push({ role: 'assistant', err: true, ask: !S.lead, text: T(r && r.error === 'busy' ? 'Рада има много разговори в момента. Оставете контакт и отдел продажби ще ви отговори.' : 'Не успях да отговоря. Опитайте отново или оставете контакт.') });
      } else {
        if (r.chat) S.chat = r.chat;
        S.msgs.push({ role: 'assistant', text: r.text, units: r.units || [], opts: r.opts || [], ask: !!r.ask_contact });
      }
      save(); draw();
    }
    el.addEventListener('click', e => {
      const q = e.target.closest('[data-rq]'); if (q) { ask(q.dataset.rq); return; }
      const u = e.target.closest('[data-rcu]'); if (u) { o.onUnit && o.onUnit(u.dataset.rcu); return; }
      if (e.target.closest('[data-rreset]')) { S = { msgs: [], chat: null, lead: S.lead }; save(); draw(); }
    });
    el.addEventListener('keydown', e => { if (e.target.matches('form.ri textarea') && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); el.querySelector('form.ri').requestSubmit(); } });
    el.addEventListener('input', e => { if (e.target.matches('form.ri textarea')) { e.target.style.height = 'auto'; e.target.style.height = Math.min(120, e.target.scrollHeight) + 'px'; } });
    el.addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target;
      if (f.matches('form.ri')) { const ta = f.querySelector('textarea'); const v = ta.value; ta.value = ''; ta.style.height = ''; ask(v); return; }
      if (f.matches('form.lf')) {
        const v = Object.fromEntries(new FormData(f));
        if (String(v.contact || '').replace(/[^0-9A-Za-z@_]/g, '').length < 4) { f.elements.contact.focus(); f.elements.contact.setCustomValidity(T('Телефонът не е верен')); f.reportValidity(); f.elements.contact.setCustomValidity(''); return; }
        const b = f.querySelector('button'); b.disabled = true;
        try {
          const r = await o.lead({ name: v.name.trim(), contact: v.contact.trim(), channel: v.channel, chat: S.chat });
          if (r && r.error) throw new Error(r.error);
          S.lead = true; S.msgs.push({ role: 'assistant', text: T('Благодаря! Предадох въпроса на отдел продажби. Ще се свържат с вас скоро. Ако искате, продължете да питате тук.') }); save(); draw();
        } catch (err) { console.error(err); b.disabled = false; b.textContent = T('Опитайте отново'); }
      }
    });
    draw();
    return { el, ask, focus() { el.querySelector('form.ri textarea')?.focus({ preventScroll: true }); }, reset() { S = { msgs: [], chat: null, lead: false }; save(); draw(); } };
  }
  window.RADA = { create, call, avatar, rich };
})();
