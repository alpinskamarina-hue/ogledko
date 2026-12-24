// Вход в Veksa: имейл + парола (основно), линк/код по имейл (резервно), регистрация, „Забравена парола“,
// и блок „Парола“ за профила. Общо за Pro (/login/), Собственик (/owner/login/) и Build (/build/login/).
// Текстовете са на български; i18n.js ги превежда на RU/EN по речника отдолу.
(function () {
  // Turnstile (assets/og-captcha.js): невидима проверка срещу ботове при вход, регистрация и нова парола.
  if (!window.OGTS && !document.querySelector('script[src*="og-captcha.js"]')) { const cs = document.createElement('script'); cs.src = '/assets/og-captcha.js?v=2'; document.head.appendChild(cs); }
  const captcha = async () => { try { return (window.OGTS ? await window.OGTS.token() : '') || undefined; } catch (_) { return undefined; } };
  const D = {
    'Вход': ['Вход', 'Sign in'], 'Моля, приемете Общите условия.': ['Пожалуйста, примите Общие условия.', 'Please accept the Terms of Use.'], 'Регистрация': ['Регистрация', 'Sign up'],
    'Парола': ['Пароль', 'Password'], 'Имейл': ['Email', 'Email'],
    'Влез': ['Войти', 'Sign in'], 'Създай профил': ['Создать аккаунт', 'Create account'],
    'Забравена парола?': ['Забыли пароль?', 'Forgot password?'],
    'Вход без парола — с линк по имейл': ['Войти без пароля — по ссылке на почту', 'Sign in without a password — by email link'],
    'Вход с парола': ['Войти с паролем', 'Sign in with password'],
    'Поне 8 знака': ['Минимум 8 символов', 'At least 8 characters'],
    'Покажи паролата': ['Показать пароль', 'Show password'],
    'Изпрати линк за вход': ['Отправить ссылку для входа', 'Send sign-in link'],
    'Изпрати линк за нова парола': ['Отправить ссылку для нового пароля', 'Send reset link'],
    'Нова парола': ['Новый пароль', 'New password'], 'Повторете паролата': ['Повторите пароль', 'Repeat password'],
    'Запази паролата': ['Сохранить пароль', 'Save password'],
    'Въведете имейла си — ще изпратим линк и код за нова парола.': ['Введите email — пришлём ссылку и код для нового пароля.', 'Enter your email and we will send a link and a code to set a new password.'],
    'Изпратихме писмо на': ['Мы отправили письмо на', 'We sent an email to'],
    '. Отворете линка от писмото или въведете кода от него.': ['. Откройте ссылку из письма или введите код из него.', '. Open the link in it or enter the code.'],
    'Код от писмото': ['Код из письма', 'Code from the email'], 'Продължи': ['Продолжить', 'Continue'],
    'Друг имейл': ['Другой email', 'Another email'], 'Назад към входа': ['Назад ко входу', 'Back to sign in'],
    'Измислете нова парола за': ['Придумайте новый пароль для', 'Choose a new password for'],
    'Потвърдете имейла': ['Подтвердите email', 'Confirm your email'],
    '. Отворете линка в него, за да активирате профила.': ['. Откройте ссылку в нём, чтобы активировать аккаунт.', '. Open the link in it to activate your account.'],
    'Грешен имейл или парола.': ['Неверный email или пароль.', 'Wrong email or password.'],
    'Ако досега сте влизали с линк, все още нямате парола: влезте с линк и я задайте в Профил, или натиснете „Забравена парола?“.': ['Если раньше вы входили по ссылке, пароля ещё нет: войдите по ссылке и задайте его в Профиле или нажмите «Забыли пароль?».', 'If you used to sign in by link, you have no password yet: sign in by link and set one in Profile, or tap “Forgot password?”.'],
    'Този имейл вече има профил. Влезте или възстановете паролата.': ['Этот email уже зарегистрирован. Войдите или восстановите пароль.', 'This email already has an account. Sign in or reset your password.'],
    'Паролата трябва да е поне 8 знака.': ['Пароль должен быть не короче 8 символов.', 'The password must be at least 8 characters.'],
    'Паролите не съвпадат.': ['Пароли не совпадают.', 'The passwords do not match.'],
    'Проверката срещу ботове не мина. Опреснете страницата и опитайте пак.': ['Проверка от ботов не прошла. Обновите страницу и попробуйте снова.', 'The bot check did not pass. Refresh the page and try again.'],
    'Паролата е твърде лесна. Добавете букви и цифри.': ['Пароль слишком простой. Добавьте буквы и цифры.', 'The password is too weak. Mix letters and digits.'],
    'Имейлът още не е потвърден. Отворете писмото от Veksa.': ['Email ещё не подтверждён. Откройте письмо от Veksa.', 'Your email is not confirmed yet. Open the email from Veksa.'],
    'Твърде много опити. Опитайте отново след малко.': ['Слишком много попыток. Попробуйте чуть позже.', 'Too many attempts. Try again in a moment.'],
    'Кодът не е верен или е изтекъл.': ['Код неверный или устарел.', 'The code is wrong or expired.'],
    'Не успяхме:': ['Не получилось:', 'Failed:'],
    'Паролата е запазена.': ['Пароль сохранён.', 'Password saved.'],
    'Код от приложението': ['Код из приложения', 'Code from the app'], 'Код': ['Код', 'Code'],
    'Отворете Google Authenticator (или друго приложение за кодове) и въведете 6-те цифри за Veksa.': ['Откройте Google Authenticator (или другое приложение для кодов) и введите 6 цифр для Veksa.', 'Open Google Authenticator (or another code app) and enter the 6 digits for Veksa.'],
    'Въведете 6-те цифри.': ['Введите 6 цифр.', 'Enter the 6 digits.'], 'Кодът не е верен. Опитайте със следващия.': ['Код неверный. Попробуйте следующий.', 'Wrong code. Try the next one.'],
    // профил
    'ИИ секретар и CRM за брокери на имоти. Влезте с имейл и парола или с линк по имейл.': ['ИИ-секретарь и CRM для брокеров недвижимости. Войдите по email и паролю или по ссылке на почту.', 'AI secretary and CRM for real estate agents. Sign in with email and password or with an email link.'],
    'Нямате профил? Изберете „Регистрация“ или влезте с линк — профилът се създава при първия вход.': ['Нет профиля? Выберите «Регистрация» или войдите по ссылке — профиль создаётся при первом входе.', 'No account? Choose “Sign up” or sign in by link — the account is created on first sign-in.'],
    'Влезте с имейл и парола или с линк по имейл. Профилът се създава при първия вход.': ['Войдите по email и паролю или по ссылке на почту. Профиль создаётся при первом входе.', 'Sign in with email and password or with an email link. The account is created on first sign-in.'],
    'Парола за вход': ['Пароль для входа', 'Sign-in password'], 'или': ['или', 'or'],
    'Още нямате парола. Задайте я, за да влизате с имейл и парола, без да чакате писмо.': ['Пароля ещё нет. Задайте его, чтобы входить по email и паролю, не дожидаясь письма.', 'No password yet. Set one to sign in with email and password, without waiting for an email.'],
    'Паролата е зададена. Входът с линк по имейл също работи.': ['Пароль задан. Вход по ссылке на почту тоже работает.', 'Password is set. Signing in by email link still works.'],
    'Задай парола': ['Задать пароль', 'Set password'], 'Смени паролата': ['Сменить пароль', 'Change password'], 'Отказ': ['Отмена', 'Cancel'],
  };
  if (window.OG_ADD) OG_ADD(D);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const css = `.oga-tabs{display:flex;gap:4px;padding:4px;border-radius:12px;background:color-mix(in srgb,var(--ink,#0f172a) 6%,transparent);margin:0 0 16px}
.oga-tabs button{flex:1;border:0;background:none;padding:9px 8px;border-radius:9px;font:700 14px Manrope,system-ui,sans-serif;color:var(--mute,#566074);cursor:pointer}
.oga-tabs button.on{background:var(--paper,var(--surface,#fff));color:var(--ink,#0f172a);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.oga-pw{position:relative;display:block}.oga-pw input{padding-right:44px!important;width:100%;box-sizing:border-box}
.oga-eye{position:absolute;right:6px;bottom:6px;width:34px;height:34px;border:0;background:none;cursor:pointer;color:var(--mute,#566074);display:grid;place-items:center;border-radius:8px}
.oga-eye:hover{color:var(--ink,#0f172a)}
.oga-links{display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:12px;font-size:14px}
.oga-links button{border:0;background:none;padding:4px;color:var(--brand,var(--red,#1f5bd8));font:600 14px Manrope,system-ui,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.oga-links .sep{display:flex;align-items:center;gap:10px;width:100%;color:var(--mute,#566074);font-size:12px;margin:4px 0}.oga-links .sep:before,.oga-links .sep:after{content:"";flex:1;height:1px;background:var(--line,#dde3ec)}
.oga-hint{font-size:13px;color:var(--mute,#566074);margin:-4px 0 12px}
.oga-msg{margin-top:10px;font-size:14px}.oga-msg.err{color:var(--danger,#b42318)}.oga-msg.ok{color:var(--ok,#1f7a4d)}
.oga-msg small{display:block;color:var(--mute,#566074);margin-top:4px}
.oga form label{display:block;margin-bottom:12px}
.oga .oga-go{width:100%}
.oga form label.oga-ok{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.45;color:var(--mute,#566074);margin:2px 0 14px;cursor:pointer}
.oga-ok input{width:18px;height:18px;margin:1px 0 0;flex:none;accent-color:var(--brand,#1f5bd8)}
.oga-ok a,.oga-legal a{color:inherit;text-decoration:underline;text-underline-offset:2px}
.oga-legal{font-size:12.5px;line-height:1.45;color:var(--mute,#566074);margin:12px 0 0;text-align:center}`;
  function addCss() { if (document.getElementById('oga-css')) return; const s = document.createElement('style'); s.id = 'oga-css'; s.textContent = css; document.head.appendChild(s); }
  const EYE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><path d="M12 9l3 3-3 3-3-3z"/></svg>';
  const pw = (id, ac, ph) => `<span class="oga-pw"><input id="${id}" type="password" autocomplete="${ac}" minlength="8" required${ph ? ` placeholder="${esc(ph)}"` : ''}><button type="button" class="oga-eye" data-eye="${id}" aria-label="Покажи паролата" title="Покажи паролата">${EYE}</button></span>`;
  function errText(e) {
    const m = (e && (e.code || e.message) || '') + '';
    if (e && e.status === 429) return 'Твърде много опити. Опитайте отново след малко.';
    if (/invalid_credentials|Invalid login/i.test(m)) return 'Грешен имейл или парола.';
    if (/email_not_confirmed|not confirmed/i.test(m)) return 'Имейлът още не е потвърден. Отворете писмото от Veksa.';
    if (/weak_password|weak/i.test(m)) return 'Паролата е твърде лесна. Добавете букви и цифри.';
    if (/same_password/i.test(m)) return null;
    if (/captcha/i.test(m)) return 'Проверката срещу ботове не мина. Опреснете страницата и опитайте пак.';
    return 'Не успяхме: ' + (e && e.message || '');
  }

  // ---------- Съгласие с общите условия (версия = дата на документите, tools/legal/company.json) ----------
  const TERMS_V = '2026-12-07';
  function lgLang() { const l = (window.OG_LANG || document.documentElement.lang || 'bg').slice(0, 2); return l === 'ru' || l === 'en' ? l : 'bg'; }
  function lgUrl(s) { const l = lgLang(); return l === 'bg' ? `/${s}/?lang=bg` : `/${s}/${l}/`; }
  function consentText(box) {
    const l = lgLang(), a = (s, x) => `<a href="${lgUrl(s)}" target="_blank" rel="noopener">${x}</a>`;
    const T = {
      bg: [`Приемам ${a('pravila', 'Общите условия')} и се запознах с ${a('poveritelnost', 'Политиката за поверителност')}.`, `Продължавайки, приемате ${a('pravila', 'Общите условия')} и ${a('poveritelnost', 'Политиката за поверителност')}.`],
      ru: [`Принимаю ${a('pravila', 'Общие условия')} и ознакомлен(а) с ${a('poveritelnost', 'Политикой конфиденциальности')}.`, `Продолжая, вы принимаете ${a('pravila', 'Общие условия')} и ${a('poveritelnost', 'Политику конфиденциальности')}.`],
      en: [`I accept the ${a('pravila', 'Terms of Use')} and have read the ${a('poveritelnost', 'Privacy Policy')}.`, `By continuing you accept the ${a('pravila', 'Terms of Use')} and the ${a('poveritelnost', 'Privacy Policy')}.`],
    }[l];
    return box ? `<label class="oga-ok" data-noi18n><input id="ot" type="checkbox" required><span>${T[0]}</span></label>` : `<p class="oga-legal" data-noi18n>${T[1]}</p>`;
  }
  // brand: на кой сайт е регистрацията; сървърът пише известията от това име
  const termsMeta = () => ({ terms_v: TERMS_V, terms_at: new Date().toISOString(), brand: /^veksa/.test(location.hostname) ? 'veksa' : 'ogledko' });

  // ---------- Карта за вход ----------
  // OGAUTH.mount(el, {app:'/app/', btn:'pri'|'btn p w', link:'link'|'btn g'})
  function mount(el, o) {
    addCss();
    o = Object.assign({ app: '/app/', btn: 'pri', link: 'link' }, o || {});
    const back = location.origin + location.pathname;
    let mode = /[?&#](reset|type=recovery)/.test(location.search + location.hash) ? 'newpw' : 'in', email = '', recovering = mode === 'newpw';
    try { email = localStorage.getItem('og-last-email') || ''; } catch (_) {}
    const $ = id => el.querySelector('#' + id);
    const msg = (id, cls, html) => { const m = $(id); if (m) { m.className = 'oga-msg ' + cls; m.innerHTML = html; } };
    const remember = v => { try { localStorage.setItem('og-last-email', v); } catch (_) {} };
    // Двуфакторен вход: ако профилът има код от приложение, първо искаме кода.
    const go = async () => {
      try { const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (data && data.nextLevel === 'aal2' && data.currentLevel !== 'aal2') { if (mode !== 'mfa') show('mfa'); return; } } catch (_) {}
      location.replace(o.app);
    };
    const emailField = `<label>${'Имейл'}<input id="oe" type="email" autocomplete="email" required placeholder="you@mail.bg" value="${esc(email)}"></label>`;
    const V = {
      in: () => `<div class="oga-tabs"><button type="button" class="on">Вход</button><button type="button" data-m="up">Регистрация</button></div>
        <form id="f">${emailField}<label>Парола${pw('op', 'current-password')}</label>
        <button class="${o.btn} oga-go">Влез</button><div id="m"></div></form>
        <div class="oga-links"><button type="button" data-m="forgot">Забравена парола?</button><span class="sep">или</span><button type="button" data-m="link">Вход без парола — с линк по имейл</button></div>`,
      up: () => `<div class="oga-tabs"><button type="button" data-m="in">Вход</button><button type="button" class="on">Регистрация</button></div>
        <form id="f">${emailField}<label>Парола${pw('op', 'new-password', 'Поне 8 знака')}</label>
        ${consentText(true)}
        <button class="${o.btn} oga-go">Създай профил</button><div id="m"></div></form>
        <div class="oga-links"><span class="sep">или</span><button type="button" data-m="link">Вход без парола — с линк по имейл</button></div>`,
      link: () => `<form id="f">${emailField}<button class="${o.btn} oga-go">Изпрати линк за вход</button><div id="m"></div></form>
        <div class="oga-links"><button type="button" data-m="in">Вход с парола</button></div>${consentText(false)}`,
      forgot: () => `<p class="oga-hint">Въведете имейла си — ще изпратим линк и код за нова парола.</p>
        <form id="f">${emailField}<button class="${o.btn} oga-go">Изпрати линк за нова парола</button><div id="m"></div></form>
        <div class="oga-links"><button type="button" data-m="in">Назад към входа</button></div>`,
      code: () => `<p style="margin:0 0 14px">Изпратихме писмо на <b data-noi18n>${esc(email)}</b>. Отворете линка от писмото или въведете кода от него.</p>
        <form id="f"><label>Код от писмото<input id="oc" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="123456"></label>
        <button class="${o.btn} oga-go">Продължи</button><div id="m"></div></form>
        <div class="oga-links"><button type="button" data-m="${recovering ? 'forgot' : 'link'}">Друг имейл</button></div>`,
      confirm: () => `<p style="margin:0"><b>Потвърдете имейла</b></p><p style="margin:6px 0 0">Изпратихме писмо на <b data-noi18n>${esc(email)}</b>. Отворете линка в него, за да активирате профила.</p>
        <div class="oga-links"><button type="button" data-m="in">Назад към входа</button></div>`,
      mfa: () => `<p style="margin:0 0 14px"><b>Код от приложението</b><br>Отворете Google Authenticator (или друго приложение за кодове) и въведете 6-те цифри за Veksa.</p>
        <form id="f"><label>Код<input id="oc" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456"></label>
        <button class="${o.btn} oga-go">Влез</button><div id="m"></div></form>
        <div class="oga-links"><button type="button" data-mfaout>Изход</button></div>`,
      newpw: () => `<p style="margin:0 0 14px">Измислете нова парола за <b data-noi18n id="ne">${esc(email)}</b></p>
        <form id="f"><label>Нова парола${pw('op', 'new-password', 'Поне 8 знака')}</label><label>Повторете паролата${pw('op2', 'new-password')}</label>
        <button class="${o.btn} oga-go">Запази паролата</button><div id="m"></div></form>`,
    };
    function show(m) { if (m) mode = m; el.innerHTML = `<div class="oga">${V[mode]()}</div>`; const f = $('oe') && !$('oe').value ? $('oe') : ($('op') || $('oc') || $('oe')); if (f && mode !== 'confirm') setTimeout(() => f.focus(), 30); }
    async function submit(e) {
      e.preventDefault(); const b = el.querySelector('.oga-go'); if (b) b.disabled = true; msg('m', '', '');
      try {
        if ($('oe')) { email = $('oe').value.trim(); remember(email); }
        if (mode === 'in') {
          const { error } = await sb.auth.signInWithPassword({ email, password: $('op').value, options: { captchaToken: await captcha() } });
          if (error) { const t1 = errText(error); msg('m', 'err', esc(t1) + (/Грешен/.test(t1) ? `<small>Ако досега сте влизали с линк, все още нямате парола: влезте с линк и я задайте в Профил, или натиснете „Забравена парола?“.</small>` : '')); return; }
          return go();
        }
        if (mode === 'up') {
          const p = $('op').value; if ($('ot') && !$('ot').checked) { msg('m', 'err', 'Моля, приемете Общите условия.'); return; } if (p.length < 8) { msg('m', 'err', 'Паролата трябва да е поне 8 знака.'); return; }
          const { data, error } = await sb.auth.signUp({ email, password: p, options: { emailRedirectTo: location.origin + o.app, data: Object.assign({ has_pw: true }, termsMeta()), captchaToken: await captcha() } });
          if (error) { msg('m', 'err', esc(errText(error))); return; }
          if (window.OG_CONSENT && !(data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)) OG_CONSENT.event('sign_up', { method: 'password', app: o.app }); // GA4, только с согласия
          if (data.session) return go();
          if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) { msg('m', 'err', 'Този имейл вече има профил. Влезте или възстановете паролата.'); return; }
          return show('confirm');
        }
        if (mode === 'link') {
          const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + o.app, data: termsMeta(), captchaToken: await captcha() } });
          if (error) { msg('m', 'err', esc(errText(error))); return; }
          recovering = false; return show('code');
        }
        if (mode === 'forgot') {
          const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: back + '?reset=1', captchaToken: await captcha() });
          if (error) { msg('m', 'err', esc(errText(error))); return; }
          recovering = true; return show('code');
        }
        if (mode === 'code') {
          const token = $('oc').value.trim(); if (!token) return;
          const { error } = await sb.auth.verifyOtp({ email, token, type: recovering ? 'recovery' : 'email' });
          if (error) { msg('m', 'err', 'Кодът не е верен или е изтекъл.'); return; }
          return recovering ? show('newpw') : go();
        }
        if (mode === 'mfa') {
          const code = $('oc').value.replace(/\D/g, ''); if (code.length !== 6) { msg('m', 'err', 'Въведете 6-те цифри.'); return; }
          const f = await sb.auth.mfa.listFactors(); const fa = ((f.data && f.data.totp) || []).find(x => x.status === 'verified');
          if (!fa) { location.replace(o.app); return; }
          const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code });
          if (error) { msg('m', 'err', 'Кодът не е верен. Опитайте със следващия.'); return; }
          location.replace(o.app); return;
        }
        if (mode === 'newpw') {
          const p = $('op').value; if (p.length < 8) { msg('m', 'err', 'Паролата трябва да е поне 8 знака.'); return; }
          if (p !== $('op2').value) { msg('m', 'err', 'Паролите не съвпадат.'); return; }
          const { error } = await sb.auth.updateUser({ password: p, data: { has_pw: true } });
          if (error && !/same_password/.test(error.code || '')) { msg('m', 'err', esc(errText(error))); return; }
          msg('m', 'ok', 'Паролата е запазена.'); setTimeout(go, 700); return;
        }
      } finally { if (b) b.disabled = false; }
    }
    el.addEventListener('focusin', () => { if (window.OGTS && OGTS.warm) OGTS.warm(); });
    el.addEventListener('submit', submit);
    el.addEventListener('click', e => {
      const eye = e.target.closest('[data-eye]'); if (eye) { const i = $(eye.dataset.eye); i.type = i.type === 'password' ? 'text' : 'password'; return; }
      if (e.target.closest('[data-mfaout]')) { sb.auth.signOut().then(() => show('in')); return; }
      const m = e.target.closest('[data-m]'); if (m) { if ($('oe')) email = $('oe').value.trim(); show(m.dataset.m); }
    });
    // Сесия: при обикновен вход — към кабинета; при линк за нова парола — форма за нова парола.
    sb.auth.onAuthStateChange((ev, s) => {
      if (ev === 'PASSWORD_RECOVERY') { recovering = true; email = s && s.user && s.user.email || email; return show('newpw'); }
      if (s && !recovering && mode !== 'newpw') go();
    });
    sb.auth.getSession().then(({ data }) => { if (data.session && mode === 'newpw') { email = data.session.user.email; show(); } else if (data.session && !recovering) go(); });
    show();
  }

  // ---------- Блок „Парола“ в профила ----------
  // OGAUTH.pwCard(user, {btn:'pri', sec:'sec'}) → html; OGAUTH.bindPw() — веднъж, при зареждане.
  const st = { open: false, has: false };
  if (document.readyState !== 'loading') setTimeout(() => bindPw(), 0); else document.addEventListener('DOMContentLoaded', () => bindPw());
  function pwCard(user, o) {
    addCss(); o = Object.assign({ btn: 'pri', sec: 'sec' }, o || {}); st.user = user; st.o = o;
    const has = st.has || !!(user && user.user_metadata && user.user_metadata.has_pw);
    return `<div class="card oga" id="oga-card"><div class="s" style="margin:0 0 10px">${has ? 'Паролата е зададена. Входът с линк по имейл също работи.' : 'Още нямате парола. Задайте я, за да влизате с имейл и парола, без да чакате писмо.'}</div>
      ${st.open ? `<div id="oga-pf" style="max-width:360px"><input type="email" autocomplete="username" value="${esc(user && user.email)}" style="display:none" tabindex="-1" aria-hidden="true">
        <label>Нова парола${pw('oga-p1', 'new-password', 'Поне 8 знака')}</label><label>Повторете паролата${pw('oga-p2', 'new-password')}</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="${o.btn}" data-pws>Запази паролата</button><button type="button" class="${o.sec}" data-pwx>Отказ</button></div><div class="oga-msg" id="oga-pm"></div></div>`
        : `<button type="button" class="${has ? o.sec : o.btn}" data-pwo>${has ? 'Смени паролата' : 'Задай парола'}</button>`}</div>`;
  }
  let bound = false;
  function bindPw(root) {
    if (bound) return; bound = true; root = root || document;
    const rerender = () => { const c = document.getElementById('oga-card'); if (c) c.outerHTML = pwCard(st.user, st.o); };
    root.addEventListener('click', e => {
      const eye = e.target.closest('#oga-card [data-eye]'); if (eye) { const i = document.getElementById(eye.dataset.eye); i.type = i.type === 'password' ? 'text' : 'password'; return; }
      if (e.target.closest('[data-pwo]')) { st.open = true; rerender(); setTimeout(() => document.getElementById('oga-p1')?.focus(), 30); }
      if (e.target.closest('[data-pwx]')) { st.open = false; rerender(); }
      if (e.target.closest('[data-pws]')) save(e.target.closest('[data-pws]'));
    });
    root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest && e.target.closest('#oga-pf')) { e.preventDefault(); save(document.querySelector('#oga-pf [data-pws]')); } });
    async function save(b) {
      const m = document.getElementById('oga-pm'), p = document.getElementById('oga-p1').value;
      const say = (c, s) => { m.className = 'oga-msg ' + c; m.textContent = window.OG_T ? OG_T(s) : s; };
      if (p.length < 8) return say('err', 'Паролата трябва да е поне 8 знака.');
      if (p !== document.getElementById('oga-p2').value) return say('err', 'Паролите не съвпадат.');
      b.disabled = true; const { error } = await sb.auth.updateUser({ password: p, data: { has_pw: true } }); b.disabled = false;
      if (error && !/same_password/.test(error.code || '')) return say('err', errText(error));
      st.open = false; st.has = true; rerender();
      setTimeout(() => { const c = document.getElementById('oga-card'); if (c) { const d = document.createElement('div'); d.className = 'oga-msg ok'; d.textContent = window.OG_T ? OG_T('Паролата е запазена.') : 'Паролата е запазена.'; c.appendChild(d); } }, 50);
    }
  }
  window.OGAUTH = { mount, pwCard, bindPw };
})();
