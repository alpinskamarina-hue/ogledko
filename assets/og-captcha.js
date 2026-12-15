// Невидима проверка „човек ли е“ (Cloudflare Turnstile) за вход, регистрация и формите със заявки.
// OGTS.token() връща еднократен токен; ако ключ няма или Cloudflare не отговори, връща '' и формата работи както преди.
// Ключът на сайта е публичен (window.OGLEDKO_TURNSTILE в assets/sb.js); тайният ключ е само в Supabase.
(function () {
  if (window.OGTS) return;
  const KEY = () => window.OGLEDKO_TURNSTILE || '0x4AAAAAAGxLOek7P0_33yG3';
  let loading = null, box = null, wid = null;
  function load() {
    if (window.turnstile) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true; s.onload = () => ok(); s.onerror = () => { loading = null; no(new Error('turnstile')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  function place() {
    if (box) return box;
    box = document.createElement('div');
    box.id = 'og-ts';
    // Показва се само ако Cloudflare поиска да се щракне (рядко); иначе е невидимо.
    box.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000;';
    document.body.appendChild(box);
    return box;
  }
  const lang = () => { const l = (document.documentElement.lang || 'bg').slice(0, 2); return ['bg', 'ru', 'en'].includes(l) ? l : 'auto'; };
  async function token(timeout) {
    const key = KEY(); if (!key) return '';
    try { await load(); } catch (_) { return ''; }
    return await new Promise((done) => {
      let fin = false; const end = (t) => { if (fin) return; fin = true; clearTimeout(tm); done(t || ''); };
      const tm = setTimeout(() => end(''), timeout || 25000);
      try {
        place();
        if (wid !== null) { try { window.turnstile.remove(wid); } catch (_) {} wid = null; }
        wid = window.turnstile.render(box, {
          sitekey: key, appearance: 'interaction-only', language: lang(), 'refresh-expired': 'manual',
          callback: (t) => end(t), 'error-callback': () => { end(''); return true; }, 'timeout-callback': () => end(''),
        });
      } catch (_) { end(''); }
    });
  }
  // Токенът се взема предварително (когато човек започне да пише), за да не чака при натискане на бутона.
  // Важи 5 мин и е еднократен: използваме го до 4 мин и веднага искаме нов.
  let ready = null, readyAt = 0, warming = null;
  function warm() {
    if (warming || (ready && Date.now() - readyAt < 24e4)) return;
    warming = token().then((t) => { if (t) { ready = t; readyAt = Date.now(); } }).finally(() => { warming = null; });
  }
  async function take(timeout) {
    if (warming) await warming;
    if (ready && Date.now() - readyAt < 24e4) { const t = ready; ready = null; return t; }
    return await token(timeout);
  }
  window.OGTS = { token: take, warm, preload: () => load().catch(() => {}) };
})();
