// In-app helper for the broker: Рада (f) or Радо (m). A button with the avatar on every screen opens a chat panel.
// The helper answers how-to questions, highlights buttons on screen step by step, and prepares actions
// (new client, task, viewing) that run only after the broker presses "Да". The secretary for clients is separate.
// Needs window.OGAPP (bridge from app/index.html). Static UI text is Bulgarian and goes through OG_T (dictionary in i18n.js).
(function () {
  const T = s => (window.OG_T ? OG_T(s) : s);
  const HI = (n, z = 18, mono) => (window.OGI ? OGI.svg(n, { size: z, mono }) : ''); // иконки «Шев» (assets/og-icons.js)
  const LG = () => window.OG_LANG || 'bg';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.OGAPP;
  const NAME = { f: 'Рада', m: 'Радо' };
  const NAME_L = { f: { bg: 'Рада', ru: 'Рада', en: 'Rada' }, m: { bg: 'Радо', ru: 'Радо', en: 'Rado' } };
  const nm = k => NAME_L[k][LG()] || NAME[k];
  const nmAsk = k => ({ bg: 'Попитайте ' + nm(k), ru: 'Спросите ' + (k === 'f' ? 'Раду' : 'Радо'), en: 'Ask ' + nm(k) })[LG()] || nm(k);
  const persona = () => (A() && A().prof && A().prof.helper) || null;
  const pk = () => persona() || 'f';

  // ---- Avatar: flat portrait, white shirt with red cross-stitch (шевица) collar; Радо wears a black елек ----
  let uid = 0;
  function avatar(k) {
    const id = 'hav' + (++uid), skin = '#efc8a6', skin2 = '#dcae8a', hair = k === 'f' ? '#3b2620' : '#2e231c', red = '#c8102e';
    const x = (cx, cy, s) => `M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`;
    const st = [[38, 79], [42, 83], [46, 87], [62, 79], [58, 83], [54, 87], [50, 91], [34, 84], [66, 84], [30, 90], [70, 90]].map(p => x(p[0], p[1], 1.6)).join('');
    const back = k === 'f' ? `<path d="M27 46Q24 74 31 84L69 84Q76 74 73 46Q72 22 50 21Q28 22 27 46Z" fill="${hair}"/>` : '';
    const front = k === 'f'
      ? `<circle cx="50" cy="20" r="8" fill="${hair}"/><path d="M33 47Q32 25 50 25Q68 25 67 47Q63 33 52 31Q44 36 33 47Z" fill="${hair}"/><circle cx="66" cy="39" r="2.2" fill="${red}"/><circle cx="68" cy="35" r="1.8" fill="#fff"/>`
      : `<path d="M33 44Q31 23 50 23Q69 23 67 44Q66 34 60 31Q50 35 38 33Q34 37 33 44Z" fill="${hair}"/><path d="M35 50Q37 66 50 67Q63 66 65 50Q63 60 50 61Q37 60 35 50Z" fill="${hair}" opacity=".28"/><path d="M45 57Q50 55 55 57" stroke="${hair}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    const vest = k === 'm' ? `<path d="M18 100Q19 80 34 74L44 100Z M82 100Q81 80 66 74L56 100Z" fill="#1b1a17"/>` : '';
    const my = k === 'm' ? 59.5 : 55;
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#${id})">
<circle cx="50" cy="50" r="50" fill="#f5c6c4"/>${back}<rect x="43.5" y="58" width="13" height="16" rx="5" fill="${skin2}"/>
<path d="M14 104Q16 76 50 72Q84 76 86 104Z" fill="#fffdf8"/><path d="${st}" stroke="${red}" stroke-width="1.5" stroke-linecap="round"/>${vest}
<ellipse cx="50" cy="46" rx="16.5" ry="19" fill="${skin}"/><circle cx="44" cy="47" r="1.9" fill="#1b1a17"/><circle cx="56" cy="47" r="1.9" fill="#1b1a17"/>
<path d="M41 42.5Q44 41 47 42.5M53 42.5Q56 41 59 42.5" stroke="${hair}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
<circle cx="40" cy="53" r="3" fill="#f19a95" opacity=".55"/><circle cx="60" cy="53" r="3" fill="#f19a95" opacity=".55"/>
<path d="M45.5 ${my}Q50 ${my + 3.5} 54.5 ${my}" stroke="#7a091c" stroke-width="1.6" fill="none" stroke-linecap="round"/>${front}</g></svg>`;
  }

  // ---- Styles (design tokens from tokens.css) ----
  const css = `
#ogh-fab{position:fixed;right:16px;bottom:calc(78px + env(safe-area-inset-bottom));width:58px;height:58px;border-radius:50%;border:0;padding:3px;background:var(--brand-fill);box-shadow:0 10px 24px -8px rgba(122,9,28,.6);cursor:pointer;z-index:20;transition:transform var(--dur-1) var(--ease)}
#ogh-fab:active{transform:scale(.94)}#ogh-fab svg{width:100%;height:100%;display:block;border-radius:50%}
#ogh-fab:after{content:'';position:absolute;right:0;bottom:2px;width:12px;height:12px;border-radius:50%;background:var(--green-500);border:2.5px solid var(--surface)}
#ogh-fab:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
#ogh-tip{position:fixed;right:84px;bottom:calc(88px + env(safe-area-inset-bottom));max-width:min(250px,calc(100vw - 110px));background:var(--surface-2);color:var(--ink);border:1px solid var(--line);border-radius:16px 16px 4px 16px;padding:10px 30px 10px 12px;font:14px/1.4 var(--font-text);box-shadow:var(--sh-2);z-index:20;cursor:pointer;animation:oghIn .3s var(--ease-pop)}
#ogh-tip b{font:700 13.5px var(--font-display);display:block;margin-bottom:2px}#ogh-tip .x{position:absolute;right:6px;top:4px;border:0;background:none;color:var(--faint);font-size:16px;cursor:pointer;padding:4px}
@keyframes oghIn{from{opacity:0;transform:translateY(8px) scale(.96)}to{opacity:1;transform:none}}
#ogh{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;background:var(--surface);color:var(--ink);font:14px/1.45 var(--font-text);animation:oghIn .25s var(--ease)}
#ogh .hd{display:flex;gap:10px;align-items:center;padding:calc(12px + env(safe-area-inset-top)) 14px 10px;border-bottom:1px solid var(--line)}
#ogh .hd>svg{width:44px;height:44px;border-radius:50%;flex:none}#ogh .hd .on svg{width:10px;height:10px;vertical-align:-1px}#ogh .hd .n{font:700 16px var(--font-display)}
#ogh .hd .on{font-size:12px;color:var(--ok);font-weight:600}#ogh .hd .sp{flex:1}
#ogh .ib{width:38px;height:38px;border-radius:10px;border:0;background:none;color:var(--mute);font-size:18px;cursor:pointer;display:grid;place-items:center}
#ogh .ib:hover{background:var(--bg)}#ogh .ib svg{width:20px;height:20px}
#ogh .ctx{align-self:flex-start;margin:10px 14px 0;font-size:11.5px;font-weight:600;color:var(--mute);background:var(--bg);border-radius:999px;padding:4px 10px;max-width:calc(100% - 28px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ogh .ms{flex:1;overflow-y:auto;padding:4px 14px 10px;overscroll-behavior:contain}
#ogh .m{max-width:86%;padding:9px 12px;border-radius:15px;margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere}
#ogh .m.me{background:var(--brand-fill);color:var(--on-brand);margin-left:auto;border-bottom-right-radius:4px}
#ogh .m.ai{background:var(--surface-2);border:1px solid var(--line);border-bottom-left-radius:4px}
#ogh .m.ai{white-space:normal;line-height:1.45}#ogh .m.ai p{margin:0 0 8px}#ogh .m.ai p:last-of-type{margin-bottom:0}#ogh .m.ai ul{margin:0 0 8px;padding-left:18px}#ogh .m.ai li{margin:2px 0}#ogh .m.ai li::marker{color:var(--brand)}#ogh .m.ai b{font-weight:700;color:var(--ink)}#ogh .m.ai p.q{font-weight:600;color:var(--ink);border-top:1px solid var(--line);padding-top:8px}
#ogh .m.typing{color:var(--mute);font-style:italic}
#ogh .show{display:inline-flex;align-items:center;gap:5px;margin-top:8px;border:0;font:700 13px var(--font-text);color:var(--brand-strong);background:var(--brand-soft);border-radius:999px;padding:6px 12px;cursor:pointer}
#ogh .act{border:1.5px solid var(--brand);border-radius:14px;padding:10px 12px;background:var(--surface-2);margin:8px 0;max-width:92%}
#ogh .act .t{font:700 10.5px var(--font-text);letter-spacing:.06em;text-transform:uppercase;color:var(--brand)}
#ogh .act .kv{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;margin:6px 0 10px;font-size:13.5px}#ogh .act .kv span{color:var(--mute)}
#ogh .act .bt{display:flex;gap:7px;flex-wrap:wrap}#ogh .act.done{border-color:var(--line)}#ogh .act .res{font-weight:700;color:var(--ok)}#ogh .act .res.no{color:var(--mute)}
#ogh .b{min-height:36px;border-radius:10px;border:0;padding:0 12px;font:700 13px var(--font-text);cursor:pointer}
#ogh .b.pri{background:var(--brand-fill);color:var(--on-brand)}#ogh .b.sec{background:var(--brand-soft);color:var(--brand-strong)}
#ogh .sug{display:flex;gap:6px;overflow-x:auto;padding:0 12px 8px;scrollbar-width:none}
#ogh .sug button{flex:none;font:600 12.5px var(--font-text);border:1.5px solid var(--line);border-radius:999px;padding:6px 11px;background:var(--surface-2);color:var(--ink);cursor:pointer}
#ogh form{display:flex;gap:8px;align-items:flex-end;padding:8px 12px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line)}
#ogh textarea{flex:1;resize:none;max-height:120px;min-height:42px;border:1.5px solid var(--line);border-radius:21px;padding:10px 14px;font:15px/1.35 var(--font-text);background:var(--surface-2);color:var(--ink)}
#ogh textarea:focus{outline:none;border-color:var(--brand)}
#ogh .rb{width:42px;height:42px;border-radius:50%;border:0;flex:none;display:grid;place-items:center;cursor:pointer;font-size:17px}
#ogh .rb.mic{background:var(--bg);color:var(--ink)}#ogh .rb.mic.rec{background:var(--danger-soft);color:var(--danger);animation:oghP 1s infinite}
#ogh .rb.snd{background:var(--brand-fill);color:var(--on-brand)}#ogh .rb:disabled{opacity:.5}
@keyframes oghP{50%{opacity:.6}}
#ogh .vbar{display:flex;gap:8px;align-items:center;padding:8px 12px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line)}
#ogh .vbar .vx{background:var(--bg);color:var(--mute)}
#ogh .vbar .vmid{flex:1;min-width:0;min-height:42px;border-radius:21px;background:var(--danger-soft);color:var(--ink);padding:6px 14px;display:flex;flex-direction:column;justify-content:center}
#ogh .vbar .vt{display:flex;align-items:center;gap:8px;font:700 13px var(--font-text);color:var(--danger)}
#ogh .vbar .vt i{width:10px;height:10px;border-radius:50%;background:var(--danger);animation:oghP 1s infinite}
#ogh .vbar .vw{display:flex;gap:2px;align-items:center;height:16px;flex:1}#ogh .vbar .vw b{flex:1;max-width:3px;border-radius:2px;background:var(--danger);opacity:.55;animation:oghW 1s ease-in-out infinite}
@keyframes oghW{0%,100%{height:25%}50%{height:100%}}
#ogh .vbar .vtx{font-size:13px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
#ogh .vbar .vtx.on{color:var(--ink)}
#ogh .m.me .vic{opacity:.85;margin-right:4px}
#ogh .rb.mic{touch-action:none;user-select:none;-webkit-user-select:none}
#ogh .pick{padding:18px 16px;overflow-y:auto;flex:1}
#ogh .pick h2{font:700 20px/1.25 var(--font-display);margin:4px 0 6px}
.oghband{height:10px;background:var(--orn-band) center/auto 100% repeat-x;margin:0 -16px 14px;opacity:.9}
.oghp{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}
.oghp button{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:0;min-height:0;width:100%;border:2px solid var(--line);border-radius:18px;padding:12px 8px;text-align:center;background:var(--surface-2);color:var(--ink);position:relative;cursor:pointer;font:inherit}
.oghp button.on{border-color:var(--brand);box-shadow:0 0 0 4px var(--brand-soft)}
.oghp button.on:after{content:'✓';position:absolute;right:8px;top:8px;width:22px;height:22px;border-radius:50%;background:var(--brand-fill);color:var(--on-brand);font-weight:700;font-size:12px;display:grid;place-items:center}
.oghp svg{width:96px;height:96px;display:block;margin:0 auto 8px;border-radius:50%}
.oghp b{font:700 17px var(--font-display);display:block;color:var(--ink)}.oghp span{font-size:12px;color:var(--mute)}
.oghp.sm svg{width:64px;height:64px}.oghp.sm{margin:0}
#ogh .can{display:grid;grid-template-columns:auto 1fr;gap:7px 10px;font-size:13.5px;margin:4px 2px 16px}
#ogh .can i{font-style:normal;width:24px;height:24px;border-radius:7px;background:var(--brand-soft);display:grid;place-items:center;font-size:12px}
#ogh .pick .go{width:100%;min-height:46px;font-size:15px}
#ogh-ring{position:fixed;border-radius:12px;pointer-events:none;z-index:45;box-shadow:0 0 0 9999px rgba(20,17,13,.5),0 0 0 3px #fff,0 0 0 7px var(--brand-fill);transition:all .25s var(--ease)}
#ogh-coach{position:fixed;left:12px;right:12px;margin:0 auto;max-width:420px;z-index:46;background:var(--surface-2);color:var(--ink);border-radius:18px;padding:12px;box-shadow:var(--sh-3);display:flex;gap:10px;font:14px/1.4 var(--font-text);animation:oghIn .25s var(--ease)}
#ogh-coach svg{width:44px;height:44px;border-radius:50%;flex:none}#ogh-coach .st{font-size:11px;font-weight:700;color:var(--brand);letter-spacing:.05em;text-transform:uppercase}
#ogh-coach p{margin:3px 0 8px}#ogh-coach .bt{display:flex;gap:7px}
#ogh-coach .b{min-height:34px;border-radius:10px;border:0;padding:0 12px;font:700 13px var(--font-text);cursor:pointer}
#ogh-coach .b.pri{background:var(--brand-fill);color:var(--on-brand)}#ogh-coach .b.sec{background:var(--brand-soft);color:var(--brand-strong)}
@media(min-width:761px){
 #ogh-fab{right:calc(50% - 240px + 16px);bottom:84px}
 #ogh-tip{right:calc(50% - 240px + 84px);bottom:94px}
 #ogh{inset:auto;right:calc(50% - 240px + 12px);bottom:84px;width:420px;max-width:calc(100vw - 24px);height:min(660px,calc(100vh - 110px));border:1px solid var(--line);border-radius:22px;box-shadow:var(--sh-3);overflow:hidden}
 #ogh .hd{padding-top:12px}
}
@media(min-width:1200px){#ogh{right:auto;left:calc(50% + 256px);bottom:24px;height:min(720px,calc(100vh - 48px))}}
.ogh-pub #ogh-fab{right:20px;bottom:calc(20px + env(safe-area-inset-bottom));width:64px;height:64px}
.ogh-pub #ogh-tip{right:94px;bottom:calc(30px + env(safe-area-inset-bottom))}
@media(min-width:761px){.ogh-pub #ogh-fab{right:24px;bottom:24px}.ogh-pub #ogh-tip{right:100px;bottom:34px}
 .ogh-pub #ogh{left:auto;right:24px;bottom:100px;width:400px;height:min(620px,calc(100vh - 124px))}}
@media(prefers-reduced-motion:reduce){#ogh,#ogh-tip,#ogh-coach{animation:none}#ogh-ring{transition:none}}
#ogh-tip.nd{cursor:default;padding:12px 32px 12px 14px;max-width:min(290px,calc(100vw - 104px))}
#ogh-tip.nd .tx{cursor:pointer}#ogh-tip .chs{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
#ogh-tip .chs button{border:1px solid var(--brand-line,var(--line));background:var(--brand-soft);color:var(--brand-strong);border-radius:999px;padding:6px 11px;font:600 13px/1.2 var(--font-text);cursor:pointer}
#ogh-tip .chs button:hover{background:var(--brand-fill);color:var(--on-brand)}
#ogh-tip .typ{display:inline-flex;gap:4px;padding:6px 0 2px}#ogh-tip .typ i{width:7px;height:7px;border-radius:50%;background:var(--faint);animation:oghDot 1s infinite}
#ogh-tip .typ i:nth-child(2){animation-delay:.15s}#ogh-tip .typ i:nth-child(3){animation-delay:.3s}
@keyframes oghDot{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-3px)}}
#ogh-fab.nudge:before{content:'1';position:absolute;left:-2px;top:-2px;min-width:20px;height:20px;border-radius:10px;background:var(--brand-fill);color:var(--on-brand);font:700 12px/20px var(--font-text);text-align:center;border:2px solid var(--surface);z-index:1}
#ogh-fab.nudge{animation:oghWave 2.4s var(--ease) infinite}
@keyframes oghWave{0%,100%{box-shadow:0 10px 24px -8px rgba(122,9,28,.6),0 0 0 0 rgba(200,16,46,.45)}50%{box-shadow:0 10px 24px -8px rgba(122,9,28,.6),0 0 0 12px rgba(200,16,46,0)}}
@media(prefers-reduced-motion:reduce){#ogh-fab.nudge,#ogh-tip .typ i{animation:none}}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ---- State: the chat lives in this browser (last 40 messages), nothing is stored on the server ----
  const S = { open: false, busy: false, msgs: [], pick: false, rec: null, tour: null };
  const PUB = () => !!(A() && A().public);
  // Штаб: the visitor pressed the button Рада offered on a landing page (signup, demo, plus…): one beacon, no personal data
  function ctaHit(cta) {
    try {
      const m = PUB() && location.pathname.match(/^\/(pro|owner|build)\//); if (!m) return;
      if (window.OG_CONSENT) OG_CONSENT.event('rada_cta', { cta, page: m[1] }); // GA4, только с согласия
      if (!navigator.sendBeacon) return;
      navigator.sendBeacon('https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?pub=1', JSON.stringify({ act: 'rada_cta', page: m[1], cta, v: localStorage.getItem('og-hv') || '' }));
    } catch (_) {}
  }
  const key = () => PUB() ? (A().pubKey || 'og-helper-pub') : 'og-helper-' + (A() && A().user ? A().user.id : '');
  function load() { try { S.msgs = JSON.parse(localStorage.getItem(key()) || '[]'); } catch (_) { S.msgs = []; } }
  function save() { try { localStorage.setItem(key(), JSON.stringify(S.msgs.slice(-40))); } catch (_) {} }

  const ICON = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    clr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    sw: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',
  };

  function fab() {
    let b = document.getElementById('ogh-fab');
    if (!b) { b = document.createElement('button'); b.id = 'ogh-fab'; b.type = 'button'; b.onclick = () => (S.open ? close() : open()); document.body.appendChild(b); }
    b.innerHTML = avatar(pk()); b.setAttribute('aria-label', T('Помощник') + ' ' + nm(pk()));
    b.style.display = S.open ? 'none' : '';
  }

  // ---- Panel ----
  function open() { hideTip(); endTour(); const fb = document.getElementById('ogh-fab'); if (fb) fb.classList.remove('nudge'); S.open = true; S.pick = !persona() && !PUB(); load(); paint(); fab(); setTimeout(() => { const t = document.querySelector('#ogh textarea'); if (t && matchMedia('(min-width:761px)').matches) t.focus(); }, 50); }
  function close() { S.open = false; const p = document.getElementById('ogh'); if (p) p.remove(); stopRec(false); fab(); }

  function pickHtml(sm) {
    const cur = persona();
    return `<div class="oghp${sm ? ' sm' : ''}" data-noi18n>${['f', 'm'].map(k => `<button type="button" class="${(cur || (sm ? '' : 'f')) === k ? 'on' : ''}" data-hpick="${k}">${avatar(k)}<b>${esc(nm(k))}</b><span>${T(k === 'f' ? 'женски образ' : 'мъжки образ')}</span></button>`).join('')}</div>`;
  }
  function ctxLabel() {
    const c = A().ctxLabel ? A().ctxLabel() : '';
    return c ? `<div class="ctx">${T('Вие сте на:')} ${esc(c)}</div>` : '';
  }
  function greet() {
    const k = pk();
    if (PUB()) return A().pubGreet ? A().pubGreet(k) : T(k === 'f' ? 'Здравейте, аз съм Рада от Огледко!' : 'Здравейте, аз съм Радо от Огледко!') + ' ' + T('Питайте ме как работи приложението, колко струва и как да започнете. Можете и с глас.');
    return T(k === 'f' ? 'Здравейте, аз съм Рада!' : 'Здравейте, аз съм Радо!') + ' ' + T('Питайте ме къде какво има в Огледко и как се прави, или ме помолете: „добави клиент“, „запиши оглед“. Преди всяко действие ще ви питам.');
  }
  const SUG_PUB = ['Какво прави Огледко?', 'Колко струва?', 'Как работи ИИ секретарят?', 'Има ли пробен период?', 'Подходящо ли е за агенция?'];
  const SUG = ['Какво да направя днес?', 'Как да добавя имот?', 'Как да изпратя имот на клиент?', 'Как да направя PDF?', 'Как работи секретарят?'];

  function paint() {
    let p = document.getElementById('ogh');
    if (!p) { p = document.createElement('div'); p.id = 'ogh'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', T('Помощник')); p.setAttribute('data-noi18n', ''); document.body.appendChild(p); }
    const k = pk();
    if (S.pick) {
      p.innerHTML = `<div class="hd"><div class="sp"></div><button class="ib" data-hx aria-label="${T('Затвори')}">${ICON.x}</button></div>
<div class="pick"><div class="oghband"></div><h2>${T('Кой ще е вашият помощник?')}</h2>
<div style="color:var(--mute);font-size:13.5px">${T('Подсказва къде какво има в Огледко и върши рутината вместо вас. Двамата могат едно и също, изберете с кого ви е по-приятно.')}</div>
${pickHtml(false)}
<div class="can"><i>${HI('guide')}</i><span>${T('Показва къде е бутонът и води стъпка по стъпка')}</span><i>${HI('bolt')}</i><span>${T('Добавя клиент, оглед или задача, ако помолите')}</span><i>${HI('sun')}</i><span>${T('Сутрин подсказва какво е важно днес')}</span><i>${HI('lock')}</i><span>${T('Преди всяко действие пита „Да?“')}</span></div>
<button class="b pri go" data-hgo>${T(k === 'f' ? 'Избери Рада' : 'Избери Радо')}</button>
<div style="text-align:center;font-size:12.5px;color:var(--mute);margin-top:8px">${T('Можете да смените в Профил → Акаунт')}</div></div>`;
      return;
    }
    const msgs = S.msgs.length ? S.msgs : [{ role: 'ai', text: greet(), local: 1 }];
    p.innerHTML = `<div class="hd">${avatar(k)}<div><div class="n">${esc(nm(k))}</div><div class="on">${HI('dot',10,1)} ${T(PUB() ? 'ИИ консултант на Огледко' : 'ИИ помощник в Огледко')}</div></div><div class="sp"></div>
<button class="ib" data-hsw title="${T(k === 'f' ? 'Смени на Радо' : 'Смени на Рада')}" aria-label="${T(k === 'f' ? 'Смени на Радо' : 'Смени на Рада')}">${ICON.sw}</button>
<button class="ib" data-hclr title="${T('Изчисти разговора')}" aria-label="${T('Изчисти разговора')}">${ICON.clr}</button>
<button class="ib" data-hx aria-label="${T('Затвори')}">${ICON.x}</button></div>
${ctxLabel()}
<div class="ms" aria-live="polite">${msgs.map((m, i) => msgHtml(m, i)).join('')}${S.busy ? `<div class="m ai typing">${esc(nm(k))} ${T('пише…')}</div>` : ''}</div>
${S.msgs.length < 2 && !S.busy && !S.rec ? `<div class="sug">${(PUB() ? (A().pubSug || SUG_PUB) : SUG).map(s => `<button type="button" data-hsug>${T(s)}</button>`).join('')}</div>` : ''}
${S.rec ? voiceBar() : `<form id="oghf"><textarea rows="1" placeholder="${esc(nmAsk(k))}…" aria-label="${T('Съобщение')}"></textarea>
${SR ? `<button type="button" class="rb mic" data-hmic aria-label="${T('Гласово съобщение')}" title="${T('Натиснете или задръжте, за да говорите')}">${HI('mic',20,1)}</button>` : ''}
<button class="rb snd" ${S.busy ? 'disabled' : ''} aria-label="${T('Изпрати')}">${HI('send',20,1)}</button></form>`}`;
    const ms = p.querySelector('.ms'); ms.scrollTop = ms.scrollHeight;
  }

  function actRows(a) {
    const app = A(), r = [];
    if (a.type === 'add_client') { r.push(['Име', a.name]); if (a.phone) r.push(['Телефон', a.phone]); if (a.note) r.push(['Бележка', a.note]); }
    if (a.type === 'add_task') { r.push(['Клиент', app.cliName(a.client_id)]); r.push(['Задача', a.text]); if (a.when) r.push(['Кога', app.fmtWhen(a.when)]); }
    if (a.type === 'add_showing') { r.push(['Клиент', app.cliName(a.client_id)]); if (a.property_id) r.push(['Имот', app.propName(a.property_id)]); r.push(['Кога', app.fmtWhen(a.when)]); if (a.place) r.push(['Място', a.place]); }
    return r;
  }
  const CTA0 = { signup: ['Вземи ранен достъп', '/login/'], demo: ['Виж демото', '/app/?demo'], pricing: ['Виж цените', '/pro/ceni/'], features: ['Виж възможностите', '#vazmozhnosti'] };
  const CTA = new Proxy(CTA0, { get: (o, k) => (A() && A().pubCta && A().pubCta[k]) || o[k] }); // a public page may bring its own buttons
  const ATITLE = { add_client: 'Да добавя ли клиент?', add_task: 'Да добавя ли задача?', add_showing: 'Да запиша ли оглед?' };
  // Light formatting for AI replies: paragraphs (blank line), "- " bullets, **bold**. Escaped first, so no HTML from the model.
  function rich(t) {
    const b = x => esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    const ps = String(t || '').trim().split(/\n\s*\n/);
    return ps.map((par, k) => {
      const ls = par.split('\n').map(l => l.trim()).filter(Boolean);
      if (ls.length && ls.every(l => /^([-•*]|\d+[.)])\s+/.test(l))) return '<ul>' + ls.map(l => '<li>' + b(l.replace(/^([-•*]|\d+[.)])\s+/, '')) + '</li>').join('') + '</ul>';
      return '<p' + (k && k === ps.length - 1 && /\?\s*$/.test(par) ? ' class="q"' : '') + '>' + ls.map(l => /^([-•*])\s+/.test(l) ? '• ' + b(l.replace(/^[-•*]\s+/, '')) : b(l)).join('<br>') + '</p>';
    }).join('');
  }
  function msgHtml(m, i) {
    if (m.role === 'me') return `<div class="m me">${m.voice ? '<span class="vic">'+HI('mic',14,1)+'</span>' : ''}${esc(m.text)}</div>`;
    let h = `<div class="m ai">${rich(m.text)}${m.cta && CTA[m.cta] ? `<div><button type="button" class="show" data-hcta="${m.cta}">${T(CTA[m.cta][0])}</button></div>` : ''}${m.steps && m.steps.length ? `<div><button type="button" class="show" data-hshow="${i}">${HI('next',16)} ${T('Покажи на екрана')}</button></div>` : ''}</div>`;
    const a = m.action;
    if (a && a.type && a.type !== 'none') {
      const rows = actRows(a).map(([k, v]) => `<span>${T(k)}</span><b>${esc(v)}</b>`).join('');
      h += `<div class="act${m.done ? ' done' : ''}"><div class="t">${T(ATITLE[a.type])}</div><div class="kv">${rows}</div>${m.done === 'yes' ? `<div class="bt"><span class="res">${HI('check',14,1)} ${T('Готово')}</span>${m.ref ? `<button type="button" class="b sec" data-hopen="${i}">${T('Отвори')}</button>` : ''}</div>` : m.done === 'no' ? `<div class="res no">${T('Отказано')}</div>` : `<div class="bt"><button type="button" class="b pri" data-hyes="${i}">${T('Да, направи го')}</button><button type="button" class="b sec" data-hno="${i}">${T('Не')}</button></div>`}</div>`;
    }
    return h;
  }

  // ---- Talking to the model (action "helper" in the telegram function) ----
  async function ask(text, voice) {
    text = String(text || '').trim(); if (!text || S.busy) return;
    S.msgs.push({ role: 'me', text, voice: !!voice }); S.busy = true; save(); paint();
    try {
      await A().ensureData();
      const hist = S.msgs.filter(m => !m.local).slice(-16).map(m => ({ role: m.role === 'me' ? 'me' : 'ai', text: m.text }));
      const j = await A().fnCall({ action: 'helper', msgs: hist, lang: LG(), persona: pk(), ctx: A().ctx() });
      if (j.error) throw new Error(j.error);
      const m = { role: 'ai', text: j.reply || '…', cta: j.cta && j.cta !== 'none' ? j.cta : null, steps: (j.steps || []).filter(s => TG[s.target]), go: j.go && j.go.tab ? j.go : null, ids: j.go ? { client: j.go.client_id || '', property: j.go.property_id || '' } : null, action: j.action && j.action.type !== 'none' ? j.action : null };
      if (m.action && !validAction(m.action)) m.action = null;
      S.msgs.push(m);
      if (m.go && !m.steps.length && !m.action) { S.busy = false; save(); A().go(m.go.tab, { client: m.go.client_id, property: m.go.property_id }); if (!wide()) close(); else paint(); return; }
    } catch (e) {
      S.msgs.push({ role: 'ai', text: T('Нещо се обърка, не успях да отговоря. Опитайте пак след малко.'), local: 1 });
    }
    S.busy = false; save(); if (S.open) paint();
  }
  const wide = () => matchMedia('(min-width:1200px)').matches;
  function validAction(a) {
    const app = A();
    if (a.type === 'add_client') return !!String(a.name || '').trim();
    if (a.type === 'add_task') return app.hasClient(a.client_id) && !!String(a.text || '').trim();
    if (a.type === 'add_showing') return app.hasClient(a.client_id) && !isNaN(new Date(a.when));
    return false;
  }
  async function doAction(i) {
    const m = S.msgs[i]; if (!m || !m.action || m.done) return;
    m.done = 'busy'; paint();
    try {
      const ref = await A().run(m.action);
      if (!ref) throw new Error('fail');
      m.done = 'yes'; m.ref = ref;
    } catch (e) { m.done = null; A().toast(T('Не успях. Проверете данните и опитайте пак.')); }
    save(); paint();
  }

  // ---- On-screen steps: open the screen, highlight the button, explain; clicking the button goes on ----
  const TG = {
    nav_home: { sel: '#nav [data-t="home"]' }, nav_sec: { sel: '#nav [data-t="sec"]' }, nav_cli: { sel: '#nav [data-t="cli"]' },
    nav_cal: { sel: '#nav [data-t="cal"]' }, nav_obj: { sel: '#nav [data-t="obj"]' }, nav_me: { sel: '#nav [data-t="me"]' },
    cli_new: { go: 'cli', sel: '[data-new]' }, cli_book: { go: 'cli', need: 'client', sel: '[data-book]' }, cli_edit: { go: 'cli', need: 'client', sel: '[data-cedit]' },
    cal_new: { go: 'cal', sel: '[data-slot=""]' }, obj_new: { go: 'obj', sel: '[data-pnew]' },
    obj_edit: { go: 'obj', need: 'property', sel: '[data-pedit]' }, obj_pdf: { go: 'obj', need: 'property', sel: '[data-ppdf]' },
    obj_link_copy: { go: 'obj', need: 'property', sel: '[data-plink]' }, obj_link_send: { go: 'obj', need: 'property', sel: '[data-pshare]' },
    obj_book: { go: 'obj', need: 'property', sel: '[data-pbook]' }, deal_new: { go: 'deal', sel: '[data-dnew]' }, stat: { go: 'deal', sel: '.bar [data-t="stat"]' },
    me_card: { go: 'me', sel: '.mtabs [data-mt="card"]' }, me_work: { go: 'me', sel: '.mtabs [data-mt="work"]' }, me_sec: { go: 'me', sel: '.mtabs [data-mt="sec"]' },
    me_plan: { go: 'me', sel: '.mtabs [data-mt="plan"]' }, me_portals: { go: 'me', sel: '.mtabs [data-mt="portals"]' }, me_acc: { go: 'me', sel: '.mtabs [data-mt="acc"]' },
  };
  function startTour(m) {
    const ctx = A().ctxIds();
    const ids = m.ids || {}, app = A();
    S.tour = { steps: m.steps, i: 0, client: (app.hasClient(ids.client) && ids.client) || ctx.client || '', property: (app.hasProp(ids.property) && ids.property) || ctx.property || '' };
    close(); showStep();
  }
  function endTour() { S.tour = null; ['ogh-ring', 'ogh-coach'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); }); removeEventListener('scroll', place, true); removeEventListener('resize', place); }
  let tEl = null;
  async function showStep() {
    const t = S.tour; if (!t) return;
    const s = t.steps[t.i], g = TG[s.target], app = A();
    let note = '';
    if (g.go) {
      const here = app.where();
      if (g.need === 'client') { if (t.client) { if (here.tab !== 'cli' || here.client !== t.client) app.go('cli', { client: t.client }); } else { app.go('cli', {}); note = T('Първо отворете клиента от списъка.'); } }
      else if (g.need === 'property') { if (t.property) { if (here.tab !== 'obj' || here.property !== t.property) app.go('obj', { property: t.property }); } else { app.go('obj', {}); note = T('Първо отворете имота от списъка.'); } }
      else if (g.go === 'me') { if (here.tab !== 'me') app.go('me', {}); }
      else if (here.tab !== g.go || here.client || here.property) app.go(g.go, {});
    }
    const me = S.tour;
    tEl = await waitFor(note ? null : g.sel);
    if (S.tour !== me || me.steps[me.i] !== s) return;
    if (tEl) { tEl.scrollIntoView({ block: 'center', behavior: 'instant' }); tEl.addEventListener('click', onTargetClick, { once: true }); }
    coach(s.text + (note ? ' ' + note : ''), t.i, t.steps.length);
    place(); addEventListener('scroll', place, true); addEventListener('resize', place);
  }
  function onTargetClick() { const t = S.tour; if (!t) return; setTimeout(() => next(), 350); }
  function next() { const t = S.tour; if (!t) return; if (tEl) tEl.removeEventListener('click', onTargetClick); t.i++; if (t.i >= t.steps.length) { endTour(); return; } showStep(); }
  function waitFor(sel) {
    return new Promise(ok => { if (!sel) return ok(null); const t0 = Date.now(); (function f() { const e = document.querySelector(sel); if (e && e.offsetParent !== null) return ok(e); if (Date.now() - t0 > 3000) return ok(null); setTimeout(f, 80); })(); });
  }
  function coach(text, i, n) {
    let c = document.getElementById('ogh-coach'); if (!c) { c = document.createElement('div'); c.id = 'ogh-coach'; c.setAttribute('data-noi18n', ''); c.setAttribute('role', 'dialog'); document.body.appendChild(c); }
    c.innerHTML = `${avatar(pk())}<div style="flex:1;min-width:0">${n > 1 ? `<div class="st">${T('Стъпка')} ${i + 1} / ${n}</div>` : ''}<p>${esc(text)}</p><div class="bt"><button type="button" class="b pri" data-hnext>${T(i + 1 < n ? 'Напред' : 'Разбрах')}</button><button type="button" class="b sec" data-hend>${T('Затвори')}</button></div></div>`;
    let r = document.getElementById('ogh-ring'); if (!r) { r = document.createElement('div'); r.id = 'ogh-ring'; document.body.appendChild(r); }
  }
  function place() {
    const r = document.getElementById('ogh-ring'), c = document.getElementById('ogh-coach'); if (!r || !c) return;
    if (!tEl || !tEl.isConnected) { r.style.cssText = 'left:50%;top:40%;width:0;height:0'; c.style.top = ''; c.style.bottom = 'calc(90px + env(safe-area-inset-bottom))'; return; }
    const b = tEl.getBoundingClientRect(), pad = 5;
    r.style.left = (b.left - pad) + 'px'; r.style.top = (b.top - pad) + 'px'; r.style.width = (b.width + pad * 2) + 'px'; r.style.height = (b.height + pad * 2) + 'px';
    const h = c.offsetHeight || 120, below = b.bottom + 14;
    if (below + h < innerHeight - 8) { c.style.top = below + 'px'; c.style.bottom = 'auto'; } else { c.style.top = Math.max(8, b.top - h - 14) + 'px'; c.style.bottom = 'auto'; }
  }

  // ---- Voice messages, like in a messenger: tap the mic (or hold it) and speak; the words appear live, then send.
  // Recognition runs in the browser (Web Speech API: Chrome, Edge, Safari); where it is missing the mic is hidden.
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const V = { fin: '', tmp: '', t0: 0, tick: null, hold: false, send: false };
  function voiceBar() {
    const sec = Math.floor((Date.now() - V.t0) / 1000), tm = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    const txt = (V.fin + ' ' + V.tmp).trim();
    return `<div class="vbar"><button type="button" class="rb vx" data-hvx aria-label="${T('Откажи')}">${HI('close',18,1)}</button>
<div class="vmid"><div class="vt"><i></i><span class="vtm">${tm}</span><span class="vw">${Array.from({ length: 18 }, (_, k) => `<b style="animation-delay:-${((k * 0.37) % 1).toFixed(2)}s"></b>`).join('')}</span></div>
<div class="vtx${txt ? ' on' : ''}">${esc(tail(txt) || T(V.hold ? 'Говорете… пуснете, за да изпратите' : 'Говорете…'))}</div></div>
<button type="button" class="rb snd" data-hvs aria-label="${T('Изпрати')}">${HI('send',20,1)}</button></div>`;
  }
  const tail = t => (t.length > 34 ? '…' + t.slice(-33) : t);
  function vRefresh() {
    const b = document.querySelector('#ogh .vbar'); if (!b) return;
    const sec = Math.floor((Date.now() - V.t0) / 1000); b.querySelector('.vtm').textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    const txt = (V.fin + ' ' + V.tmp).trim(), x = b.querySelector('.vtx'); if (txt) { x.textContent = tail(txt); x.classList.add('on'); }
  }
  function startRec(hold) {
    if (!SR || S.rec || S.busy) return;
    const r = new SR(); r.lang = { bg: 'bg-BG', ru: 'ru-RU', en: 'en-GB' }[LG()]; r.interimResults = true; r.continuous = true;
    Object.assign(V, { fin: '', tmp: '', t0: Date.now(), hold: !!hold, send: false });
    r.onresult = e => { let fin = '', tmp = ''; for (const x of e.results) (x.isFinal ? (fin += x[0].transcript + ' ') : (tmp += x[0].transcript)); V.fin = fin.trim(); V.tmp = tmp; vRefresh(); };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') A().toast(T('Разрешете микрофона в браузъра, за да говорите с помощника.')); else if (e.error === 'no-speech') A().toast(T('Не чух нищо. Опитайте пак.')); };
    r.onend = () => { const send = V.send, txt = (V.fin + ' ' + V.tmp).trim(); clearInterval(V.tick); S.rec = null; if (S.open) paint(); if (send && txt) ask(txt, true); };
    S.rec = r; try { r.start(); } catch (_) { S.rec = null; return; }
    V.tick = setInterval(vRefresh, 500); paint();
  }
  // send = true: stop and send what was said; false: discard.
  function stopRec(send) { if (!S.rec) return; V.send = !!send; try { S.rec.stop(); } catch (_) { S.rec.onend(); } }
  let pressT = 0;
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('#ogh [data-hmic]'); if (!b) return; e.preventDefault(); pressT = Date.now(); startRec(true); });
  document.addEventListener('pointerup', () => { if (!pressT) return; const held = Date.now() - pressT > 600; pressT = 0; if (!S.rec) return; if (held) stopRec(true); else { V.hold = false; vRefresh(); const x = document.querySelector('#ogh .vtx:not(.on)'); if (x) x.textContent = T('Говорете…'); } });

  // ---- Morning tip on the home screen, once a day, from local data (no AI cost) ----
  function hideTip() { const t = document.getElementById('ogh-tip'); if (t) t.remove(); }
  function maybeTip() {
    const app = A(); if (!app || !app.where || S.open || app.where().tab !== 'home') return;
    const d = new Date().toISOString().slice(0, 10), k = 'og-helper-tip-' + (app.user ? app.user.id : '');
    try { if (localStorage.getItem(k) === d) return; } catch (_) { return; }
    const s = app.todaySummary(); if (!s) return;
    try { localStorage.setItem(k, d); } catch (_) {}
    const t = document.createElement('div'); t.id = 'ogh-tip'; t.setAttribute('data-noi18n', '');
    t.innerHTML = `<b>${T(pk() === 'f' ? 'Здравейте, аз съм Рада!' : 'Здравейте, аз съм Радо!')}</b>${esc(s)}<button class="x" type="button" aria-label="${T('Затвори')}">${HI('close',16,1)}</button>`;
    t.onclick = e => { if (e.target.closest('.x')) { hideTip(); return; } open(); if (persona()) ask(T('Какво да направя днес?')); };
    document.body.appendChild(t); setTimeout(hideTip, 12000);
  }

  // ---- Events ----
  document.addEventListener('click', async e => {
    const t = e.target; let b;
    if (b = t.closest('[data-hpick]')) {
      const k = b.dataset.hpick; b.parentElement.querySelectorAll('[data-hpick]').forEach(x => x.classList.toggle('on', x === b));
      if (!t.closest('#ogh')) { await A().setHelper(k); fab(); A().toast(T(k === 'f' ? 'Вашият помощник е Рада' : 'Вашият помощник е Радо')); return; }
      S.pickTmp = k; const g = document.querySelector('#ogh [data-hgo]'); if (g) g.textContent = T(k === 'f' ? 'Избери Рада' : 'Избери Радо'); return;
    }
    if (!t.closest('#ogh, #ogh-coach')) return;
    if (t.closest('[data-hgo]')) { const k = S.pickTmp || 'f'; await A().setHelper(k); S.pick = false; fab(); paint(); return; }
    if (t.closest('[data-hx]')) { close(); return; }
    if (b = t.closest('[data-hcta]')) { ctaHit(b.dataset.hcta); const u = CTA[b.dataset.hcta][1]; if (u[0] === '#') { if (!matchMedia('(min-width:1200px)').matches) close(); const el = document.querySelector(u); if (el) el.scrollIntoView({ behavior: 'smooth' }); } else location.href = u; return; }
    if (t.closest('[data-hsw]')) { await A().setHelper(pk() === 'f' ? 'm' : 'f'); fab(); paint(); return; }
    if (t.closest('[data-hclr]')) { S.msgs = []; save(); paint(); return; }
    if (b = t.closest('[data-hsug]')) { ask(b.textContent); return; }
    if (b = t.closest('[data-hshow]')) { const m = S.msgs[+b.dataset.hshow]; if (m && m.steps) startTour(m); return; }
    if (b = t.closest('[data-hyes]')) { doAction(+b.dataset.hyes); return; }
    if (b = t.closest('[data-hno]')) { const m = S.msgs[+b.dataset.hno]; if (m) { m.done = 'no'; save(); paint(); } return; }
    if (b = t.closest('[data-hopen]')) { const m = S.msgs[+b.dataset.hopen]; if (m && m.ref) { A().go(m.ref.tab, m.ref); if (!wide()) close(); } return; }
    if (t.closest('[data-hmic]') && e.detail === 0) { startRec(false); return; }
    if (t.closest('[data-hvs]')) { stopRec(true); return; }
    if (t.closest('[data-hvx]')) { stopRec(false); return; }
    if (t.closest('[data-hnext]')) { next(); return; }
    if (t.closest('[data-hend]')) { endTour(); return; }
  });
  document.addEventListener('submit', e => { if (e.target.id !== 'oghf') return; e.preventDefault(); const ta = e.target.querySelector('textarea'); const v = ta.value; ta.value = ''; ask(v); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (S.tour) endTour(); else if (S.rec) stopRec(false); else if (S.open) close(); return; }
    if (e.target.matches && e.target.matches('#ogh textarea') && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.target.form.requestSubmit(); }
  });
  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('#ogh textarea')) { e.target.style.height = 'auto'; e.target.style.height = Math.min(120, e.target.scrollHeight) + 'px'; } });

  // ---- Public pages: Рада writes first (window.OGAPP.pubNudge). Max 3 per session, each once; X stops them for the session. ----
  function nudges(cfg) {
    const SK = 'og-nudge-' + (A().pubKey || 'pub');
    let st = {}; try { st = JSON.parse(sessionStorage.getItem(SK) || '{}'); } catch (_) {}
    const keep = () => { try { sessionStorage.setItem(SK, JSON.stringify(st)); } catch (_) {} };
    let last = 0;
    const can = id => !st.off && !st[id] && (st.n || 0) < (cfg.max || 3) && !S.open && !document.getElementById('ogh-tip') && Date.now() - last > 20000;
    function show(id, n) {
      if (!can(id)) return false;
      st[id] = 1; st.n = (st.n || 0) + 1; keep(); last = Date.now();
      const fb = document.getElementById('ogh-fab'); if (fb) fb.classList.add('nudge');
      const t = document.createElement('div'); t.id = 'ogh-tip'; t.className = 'nd'; t.setAttribute('data-noi18n', ''); t.setAttribute('role', 'status');
      const x = `<button class="x" type="button" aria-label="${T('Затвори')}">${HI('close',16,1)}</button>`;
      t.innerHTML = `<b>${esc(nm(pk()))}</b><span class="typ"><i></i><i></i><i></i></span>${x}`;
      t.onclick = e => {
        if (e.target.closest('.x')) { hideTip(); st.off = 1; keep(); const f = document.getElementById('ogh-fab'); if (f) f.classList.remove('nudge'); return; }
        const c = e.target.closest('[data-nch]'); if (c) { open(); ask(c.textContent); return; }
        open();
      };
      document.body.appendChild(t);
      setTimeout(() => { if (!document.body.contains(t)) return; const txt = typeof n.text === 'function' ? n.text(pk()) : n.text;
        t.innerHTML = `<b>${esc(nm(pk()))}</b><div class="tx">${esc(txt)}</div>${(n.chips || []).length ? `<div class="chs">${n.chips.map(c => `<button type="button" data-nch>${esc(c)}</button>`).join('')}</div>` : ''}${x}`; }, 1300);
      return true;
    }
    if (cfg.first) setTimeout(() => show('first', cfg.first), cfg.first.delay || 6000);
    (cfg.sections || []).forEach((n, i) => {
      const el = document.querySelector(n.sel); if (!el || !('IntersectionObserver' in window)) return;
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && Date.now() > (cfg.first ? (cfg.first.delay || 6000) + 2000 : 0) + T0) { if (show('s' + i, n)) io.disconnect(); } }, { threshold: .35 });
      io.observe(el);
    });
    if (cfg.exit && matchMedia('(pointer:fine)').matches) document.addEventListener('mouseout', e => { if (!e.relatedTarget && e.clientY <= 0) show('exit', cfg.exit); });
  }
  const T0 = Date.now();
  function pubTip() {
    if (A().pubNudge) { nudges(A().pubNudge); return; }
    try { if (sessionStorage.getItem('og-helper-pubtip')) return; sessionStorage.setItem('og-helper-pubtip', '1'); } catch (_) { return; }
    setTimeout(() => {
      if (S.open || document.getElementById('ogh-tip')) return;
      const t = document.createElement('div'); t.id = 'ogh-tip'; t.setAttribute('data-noi18n', '');
      t.innerHTML = `<b>${T(pk() === 'f' ? 'Здравейте, аз съм Рада!' : 'Здравейте, аз съм Радо!')}</b>${A().pubTip ? A().pubTip() : T('Да ви покажа как Огледко отговаря на клиентите вместо вас?')}<button class="x" type="button" aria-label="${T('Затвори')}">${HI('close',16,1)}</button>`;
      t.onclick = e => { if (e.target.closest('.x')) { hideTip(); return; } open(); };
      document.body.appendChild(t); setTimeout(hideTip, 15000);
    }, 9000);
  }
  window.OGH = {
    avatar, pickHtml: () => pickHtml(true), open, ask,
    // Called by the app once the cabinet is shown and after each render.
    mount() { if (PUB()) { document.documentElement.classList.add('ogh-pub'); pubTip(); } fab(); },
    rendered() { if (S.tour) return; setTimeout(maybeTip, 600); if (S.open) { const c = document.querySelector('#ogh .ctx'); if (c) c.outerHTML = ctxLabel(); } },
  };
})();
