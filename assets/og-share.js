/* «Поделиться» for portal pages (one home on a card or its page, a comparison).
   OGSH.open(button, {url, text, title, lang, onShare}) — on a phone the system share sheet; otherwise a small menu
   under the button: WhatsApp, Telegram, Viber, Messenger, Facebook, copy link. OGSH.icon — the share icon (SVG). */
(function () {
  const W = {
    bg: { copy: 'Копирай връзката', copied: 'Връзката е копирана', msg: 'Връзката е копирана. Поставете я в чата.' },
    ru: { copy: 'Копировать ссылку', copied: 'Ссылка скопирована', msg: 'Ссылка скопирована. Вставьте её в чат.' },
    en: { copy: 'Copy link', copied: 'Link copied', msg: 'Link copied. Paste it into the chat.' },
    de: { copy: 'Link kopieren', copied: 'Link kopiert', msg: 'Link kopiert. Fügen Sie ihn in den Chat ein.' },
    fr: { copy: 'Copier le lien', copied: 'Lien copié', msg: 'Lien copié. Collez-le dans la discussion.' },
    he: { copy: 'העתקת קישור', copied: 'הקישור הועתק', msg: 'הקישור הועתק. הדביקו אותו בצ׳אט.' },
  };
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth <= 900);
  let el = null, cur = null;
  function css() {
    if (document.getElementById('ogsh-css')) return;
    const s = document.createElement('style'); s.id = 'ogsh-css';
    s.textContent = `#ogsh{position:fixed;z-index:200;background:var(--surface,#fff);color:var(--ink,#1c1813);border:1px solid var(--line,#e3dccf);border-radius:14px;box-shadow:0 18px 44px -14px rgba(0,0,0,.4);padding:6px;display:grid;min-width:230px;font-family:var(--font-text,Manrope,system-ui,sans-serif)}
#ogsh a,#ogsh button{display:flex;align-items:center;gap:10px;border:0;background:none;color:inherit;text-decoration:none;font:700 14px var(--font-text,Manrope,system-ui,sans-serif);padding:9px 10px;border-radius:9px;cursor:pointer;text-align:left}
#ogsh a:hover,#ogsh button:hover{background:var(--surface-2,#f4efe6)}#ogsh i{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;color:#fff;flex:none}#ogsh i svg{width:15px;height:15px}
#ogsh .ok{font-size:12.5px;color:var(--mute,#8a8076);padding:4px 10px 6px;font-weight:600}`;
    document.head.appendChild(s);
  }
  const G = {
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.4 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.2 1.2z"/></svg>',
    tg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.4 4.3 2.9 11.4c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.8-1.4-1.4z"/></svg>',
    vb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 18l-1 3 3.5-1.5A9 9 0 1 0 5 18z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1.2-1 .8a4 4 0 0 1-2.6-2.6l.8-1-1.2-2z" fill="currentColor" stroke="none"/></svg>',
    ms: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.4 2 2 6.1 2 11.6c0 2.9 1.2 5.4 3.2 7.1V22l3-1.6c1.2.3 2.4.5 3.8.5 5.6 0 10-4.1 10-9.4S17.6 2 12 2zm1 12.6-2.6-2.7-5 2.7 5.5-5.8 2.6 2.7 4.9-2.7-5.4 5.8z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8V6.5c0-.8.2-1.3 1.4-1.3H17V2.3C16.7 2.2 15.6 2 14.4 2 11.8 2 10 3.6 10 6.4V8H7.5v3.3H10V22h4V11.3h2.8l.4-3.3H14z"/></svg>',
    cp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  };
  function close() { if (el) el.remove(); el = null; cur = null; }
  async function copy(url) { try { await navigator.clipboard.writeText(url); return true; } catch (_) { try { const i = document.createElement('textarea'); i.value = url; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); return true; } catch (__) { return false; } } }
  function open(btn, o) {
    o = o || {}; const L = W[o.lang] || W.en, url = o.url || location.href, text = o.text || '';
    if (cur === btn) { close(); return; }
    close();
    if (navigator.share && mobile()) { navigator.share({ title: o.title || document.title, text, url }).then(() => o.onShare && o.onShare('native')).catch(() => {}); return; }
    css();
    const u = encodeURIComponent(url), tx = encodeURIComponent((text ? text + '\n' : '') + url);
    const ms = mobile() ? 'fb-messenger://share/?link=' + u : '';
    el = document.createElement('div'); el.id = 'ogsh'; el.setAttribute('role', 'menu');
    el.innerHTML = [
      ['wa', '#25d366', 'WhatsApp', 'https://wa.me/?text=' + tx],
      ['tg', '#229ed9', 'Telegram', 'https://t.me/share/url?url=' + u + (text ? '&text=' + encodeURIComponent(text) : '')],
      ['vb', '#7360f2', 'Viber', 'viber://forward?text=' + tx],
      ['ms', '#0866ff', 'Messenger', ms],
      ['fb', '#1877f2', 'Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u],
    ].map(([k, c, n, h]) => h ? `<a href="${esc(h)}" ${h.startsWith('http') ? 'target="_blank" rel="noopener"' : ''} data-ogsh="${k}"><i style="background:${c}">${G[k]}</i>${n}</a>` : `<button type="button" data-ogsh="${k}"><i style="background:${c}">${G[k]}</i>${n}</button>`).join('')
      + `<button type="button" data-ogsh="cp"><i style="background:var(--ink-700,#3a332b)">${G.cp}</i><span>${esc(L.copy)}</span></button>`;
    document.body.appendChild(el); cur = btn;
    const r = btn.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    let x = Math.min(Math.max(8, r.right - w), innerWidth - w - 8), y = r.bottom + 6; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 6);
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.addEventListener('click', async e => {
      const a = e.target.closest('[data-ogsh]'); if (!a) return; const k = a.dataset.ogsh;
      if (k === 'cp' || k === 'ms') { e.preventDefault(); const ok = await copy(url); if (k === 'ms') { if (ok) el.insertAdjacentHTML('beforeend', `<div class="ok">${esc(L.msg)}</div>`); window.open('https://www.messenger.com/', '_blank', 'noopener'); } else { const s = a.querySelector('span'); if (s && ok) s.textContent = L.copied; } o.onShare && o.onShare(k); setTimeout(close, k === 'cp' ? 900 : 2500); return; }
      o.onShare && o.onShare(k); setTimeout(close, 50);
    });
  }
  document.addEventListener('click', e => { if (el && !e.target.closest('#ogsh') && e.target !== cur && !(cur && cur.contains(e.target))) close(); }, true);
  addEventListener('scroll', () => { if (el) close(); }, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.OGSH = { open, close, icon: ICON };
})();
