// Огледко — Здравко, технический директор Штаба (110_zdravko.sql).
// Каждые 5 минут (крон ogledko-tech → ?tick=1) проверяет сайты, кабинеты, живые ссылки, сервисы, кроны и защиту.
// Сам чинит безопасное: повторяет упавший крон, откатывает сайт на прошлую рабочую версию Vercel (если есть ключ).
// Ошибки в коде помечает need_code — их правит Claude. Владельца в Telegram зовёт, только если не смог сам или нужен он.
// Отдельная функция, а не часть telegram: сторож не должен падать вместе с тем, что сторожит.
// Deploy with "Verify JWT" OFF. Secrets: общие проекта (TELEGRAM_BOT_TOKEN, BREVO_API_KEY);
// по желанию VERCEL_TOKEN (ошибки выкладки, откат, срок домена) и SUPABASE_ACCESS_TOKEN (советы Supabase по защите).
// Calls:
//   POST ?tick=1  (x-cron)                 — обход по крону
//   POST {act:"run"}   Bearer <admin JWT>   — «Проверить сейчас» из Штаба
//   GET  ?code=<settings.code_key>          — открытые сбои, которые ждут правки кода (для сессии Claude)
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const REF = new URL(URL_).hostname.split(".")[0];
function serviceKey() {
  try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = k.default ?? Object.values(k)[0]; if (v) return v as string; } catch (_) { /* fall back */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
}
const KEY = serviceKey();
const db = createClient(URL_, KEY, { auth: { persistSession: false } });
const SITE = "https://ogledko.app";
const TG = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const VERCEL = Deno.env.get("VERCEL_TOKEN") ?? "";
const VTEAM = Deno.env.get("VERCEL_TEAM") ?? "habibi9";
const VPROJ = Deno.env.get("VERCEL_PROJECT") ?? "prj_SY9rCtx7XhBPzl7IDWwDKa2vX1Ee";
// имена с префиксом SUPABASE_ Supabase в секретах не разрешает, поэтому ключ лежит как SUPABASEACCESSTOKEN
const SBA = Deno.env.get("SUPABASEACCESSTOKEN") ?? Deno.env.get("SUPABASE_ACCESS_TOKEN") ?? "";
const BREVO = Deno.env.get("BREVO_API_KEY") ?? "";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
let BYPASS = ""; // settings.bypass: тайный заголовок x-zdravko, по нему правило Vercel Firewall пропускает Здравко мимо проверки ботов
const sofiaHour = () => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", hour: "2-digit", hour12: false }).format(new Date())) % 24;
const sofiaDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia" }).format(new Date());

type Res = { key: string; grp: string; label: string; ok: boolean; warn?: boolean; ms?: number; info?: string; crit?: boolean; code?: boolean; cron?: string };

// HTTP-проверка: статус, время, по желанию кусок текста. Vercel Bot Protection может ответить «challenge» роботу —
// это значит, что сайт отвечает, и считается «работает».
async function http(url: string, opt: { method?: string; want?: string; headers?: Record<string, string>; ok?: (r: Response) => boolean; timeout?: number } = {}) {
  const t0 = Date.now();
  try {
    const r = await fetch(url, { method: opt.method ?? "GET", headers: { "user-agent": "OgledkoZdravko/1 (+https://ogledko.app)", ...(BYPASS && url.startsWith(SITE) ? { "x-zdravko": BYPASS } : {}), ...(opt.headers ?? {}) }, redirect: "follow", signal: AbortSignal.timeout(opt.timeout ?? 15000) });
    const ms = Date.now() - t0;
    if (r.headers.get("x-vercel-mitigated") === "challenge") { await r.body?.cancel(); return { ok: true, warn: true, ms, status: r.status, info: "Vercel не пускает робота: видно только, что Vercel отвечает", r: null as any, text: "" }; }
    const text = opt.want ? await r.text() : (await r.body?.cancel(), "");
    const good = opt.ok ? opt.ok(r) : r.ok;
    const has = !opt.want || text.includes(opt.want);
    return { ok: good && has, warn: false, ms, status: r.status, info: !good ? "ответ " + r.status : !has ? "страница пустая или не та" : "", r, text };
  } catch (e) {
    return { ok: false, warn: false, ms: Date.now() - t0, status: 0, info: /timed? ?out|abort/i.test(String(e)) ? "нет ответа 15 с" : "не открывается: " + String(e).slice(0, 80), r: null as any, text: "" };
  }
}
const secs = (ms?: number) => ms == null ? "" : (ms / 1000).toFixed(2).replace(".", ",") + " с";

// Интервал крона в минутах из расписания (наши кроны простые).
function every(s: string) {
  const [m, h] = s.trim().split(/\s+/);
  if (m === "*") return 1;
  if (/^\*\/\d+$/.test(m)) return Number(m.slice(2));
  if (h === "*") return 60;
  if (/^\*\/\d+$/.test(h)) return 60 * Number(h.slice(2));
  return 1440;
}
const CRON_NAMES: Record<string, string> = {
  "ogledko-remind": "Напоминания брокерам", "ogledko-shtab": "Штаб (Рада, Стоян, Калина)", "ogledko-leads": "Заявки и звонки", "ogledko-groups": "Группы (Явор)",
  "ogledko-digest": "Сводки брокерам", "ogledko-auto": "CRM авто-задачи", "ogledko-build-expire": "Брони Build", "ogledko-tech": "Здравко сам (сторож)",
};

let manualRun = false;
async function runChecks(st: any): Promise<Res[]> {
  const out: Res[] = [];
  const page = (path: string, label: string, grp = "site", want = "<html") => http(SITE + path, { want }).then((x) =>
    out.push({ key: grp + ":" + path, grp, label, ok: x.ok, warn: x.warn || (x.ok && x.ms > 4000), ms: x.ms, info: x.info || (x.ms > 4000 ? "медленно" : ""), crit: path === "/" || path === "/pro/", code: x.status >= 500 }));
  const jobs: Promise<unknown>[] = [
    page("/", "ogledko.app (портал)"), page("/pro/", "Pro для брокеров"), page("/owner/", "Owner для собственников"), page("/build/", "Build для застройщиков"),
    page("/ru/", "Русская версия"), page("/en/", "Английская версия"), page("/blog/", "Блог"), page("/voprosy/", "Вопросы"), page("/ceni/", "Цены"),
    page("/sitemap.xml", "sitemap.xml", "site", "<urlset"),
    page("/login/", "Вход", "cab"), page("/app/", "Кабинет Pro", "cab"), page("/owner/app/", "Кабинет Owner", "cab"), page("/build/app/", "Кабинет Build", "cab"), page("/shtab/", "Штаб", "cab"),
  ];
  if (st?.sample?.share) jobs.push(http(SITE + "/p/" + st.sample.share + "/", { want: "<html" }).then((x) => out.push({ key: "cab:live", grp: "cab", label: "Живая ссылка объекта", ok: x.ok, warn: x.warn, ms: x.ms, info: x.info, code: x.status >= 500 })));
  // Сервисы Supabase
  jobs.push(http(URL_ + "/auth/v1/health", { headers: { apikey: KEY } }).then((x) => out.push({ key: "svc:auth", grp: "svc", label: "Вход по почте и паролю", ok: x.ok, ms: x.ms, info: x.info, crit: true })));
  jobs.push(http(URL_ + "/storage/v1/object/public/site/home-1.jpg", { method: "HEAD" }).then((x) => out.push({ key: "svc:storage", grp: "svc", label: "Фото и файлы", ok: x.ok, ms: x.ms, info: x.info })));
  jobs.push(http(URL_ + "/functions/v1/telegram", { want: "ok" }).then((x) => out.push({ key: "svc:fn-telegram", grp: "svc", label: "Функция telegram (Рада, бот, кабинеты)", ok: x.ok, warn: x.ok && x.ms > 5000, ms: x.ms, info: x.info, crit: true, code: x.status >= 500 })));
  jobs.push(http(URL_ + "/functions/v1/build-rada", { method: "OPTIONS", ok: (r) => r.status < 500 }).then((x) => out.push({ key: "svc:fn-build", grp: "svc", label: "Рада проекта Build", ok: x.ok, ms: x.ms, info: x.info, code: x.status >= 500 })));
  // Telegram-бот: вебхук стоит, ошибок за час нет
  if (TG) jobs.push((async () => {
    const t0 = Date.now();
    try {
      const w = (await (await fetch(`https://api.telegram.org/bot${TG}/getWebhookInfo`, { signal: AbortSignal.timeout(10000) })).json()).result ?? {};
      const err = w.last_error_date && Date.now() / 1000 - w.last_error_date < 3600 ? w.last_error_message : "";
      out.push({ key: "svc:tg", grp: "svc", label: "Telegram-бот", ok: !!w.url && !err, warn: (w.pending_update_count ?? 0) > 50, ms: Date.now() - t0, info: !w.url ? "вебхук не стоит" : err ? "ошибка: " + String(err).slice(0, 80) : (w.pending_update_count ?? 0) > 50 ? `в очереди ${w.pending_update_count}` : "", code: !!err });
    } catch (e) { out.push({ key: "svc:tg", grp: "svc", label: "Telegram-бот", ok: false, info: "Telegram не отвечает" }); }
  })());
  // ИИ: статус Anthropic (не наша поломка, только сообщаем) и расход за сутки против потолка
  jobs.push(http("https://status.claude.com/api/v2/status.json", { want: "indicator" }).then((x) => {
    let ind = "none"; try { ind = JSON.parse(x.text).status.indicator; } catch (_) { /* unknown */ }
    out.push({ key: "svc:ai", grp: "svc", label: "ИИ (Anthropic)", ok: x.ok ? ind !== "major" && ind !== "critical" : true, warn: !x.ok || ind === "minor", ms: x.ms, info: !x.ok ? "статус не узнать" : ind === "none" ? "" : "у Anthropic сбой: " + ind });
  }));
  const cap = Number(Deno.env.get("AI_DAILY_CAP_USD") ?? 40), spent = Number(st?.ai?.all ?? 0);
  out.push({ key: "svc:ai-cap", grp: "svc", label: "Расход ИИ за сутки", ok: spent < cap, warn: spent >= cap * 0.7, info: `$${spent.toFixed(2)} из $${cap}` });
  if (BREVO) jobs.push(http("https://api.brevo.com/v3/account", { headers: { "api-key": BREVO, accept: "application/json" }, ok: (r) => r.status < 500 }).then((x) => out.push({ key: "svc:mail", grp: "svc", label: "Почта Brevo", ok: x.ok, ms: x.ms, info: x.info })));
  // Фид alo.bg раз в час (тяжёлый)
  if (st?.sample?.feed && new Date().getMinutes() < 5) jobs.push(http(URL_ + "/functions/v1/telegram?feed=alo&k=" + st.sample.feed, { want: "[", timeout: 30000 }).then((x) => out.push({ key: "svc:alo", grp: "svc", label: "Фид alo.bg", ok: x.ok, ms: x.ms, info: x.info, code: x.status >= 500 })));
  // Vercel: последняя выкладка production
  if (VERCEL) jobs.push((async () => {
    try {
      const r = await fetch(`https://api.vercel.com/v6/deployments?projectId=${VPROJ}&target=production&limit=3&slug=${VTEAM}`, { headers: { authorization: "Bearer " + VERCEL }, signal: AbortSignal.timeout(10000) });
      if (!r.ok) { out.push({ key: "svc:vercel", grp: "svc", label: "Vercel (выкладки)", ok: true, warn: true, info: r.status === 401 || r.status === 403 ? "ключ не подходит" : "ответ " + r.status }); return; }
      const d = (await r.json()).deployments ?? [];
      const bad = d[0] && d[0].state === "ERROR";
      out.push({ key: "svc:vercel", grp: "svc", label: "Vercel (выкладки)", ok: !bad, info: bad ? "последняя выкладка упала при сборке" : "", code: bad });
    } catch (_) { out.push({ key: "svc:vercel", grp: "svc", label: "Vercel (выкладки)", ok: true, warn: true, info: "Vercel API не отвечает" }); }
  })());
  else out.push({ key: "svc:vercel", grp: "svc", label: "Vercel (выкладки)", ok: true, warn: true, info: "нет ключа VERCEL_TOKEN" });

  // Кроны: последняя попытка не упала и не отстала больше чем на 2 интервала
  for (const c of st?.crons ?? []) {
    const ev = every(c.schedule), last = c.last, ago = last?.start ? (Date.now() - Date.parse(last.start)) / 60000 : 1e9;
    const self = c.name === "ogledko-tech" && !manualRun, late = !self && !!last && ago > ev * 2 + 5, failed = last?.status === "failed";
    out.push({ key: "cron:" + c.name, grp: "cron", label: CRON_NAMES[c.name] ?? c.name, ok: self || (c.active && !failed && !late), warn: (c.fail24 ?? 0) > 0,
      info: self ? "идёт сейчас" : !last ? "ещё не запускался" : !c.active ? "выключен" : failed ? "упал: " + String(last?.msg ?? "").slice(0, 80) : late ? "давно не запускался" : `каждые ${ev < 60 ? ev + " мин" : ev === 60 ? "час" : "сутки"}` + ((c.fail24 ?? 0) ? ` · сбоев за сутки ${c.fail24}` : ""),
      cron: c.name });
  }
  if (st?.http) out.push({ key: "cron:http", grp: "cron", label: "Ответы функций на кроны", ok: true, warn: (st.http.bad ?? 0) > 0, info: (st.http.bad ?? 0) ? `ошибок за 30 мин: ${st.http.bad} из ${st.http.n}` : `за 30 мин: ${st.http.n ?? 0}, без ошибок` });

  // Защита
  const noRls: string[] = st?.no_rls ?? [];
  out.push({ key: "sec:rls", grp: "sec", label: "RLS на всех таблицах", ok: true, warn: noRls.length > 0, info: noRls.length ? "без RLS: " + noRls.slice(0, 5).join(", ") : `${st?.tables ?? 0} из ${st?.tables ?? 0}`, code: noRls.length > 0 });
  const pub = (st?.buckets ?? []).filter((b: any) => b.public).map((b: any) => b.id);
  const risky = pub.filter((id: string) => /doc|deal|priv|contract|passport/i.test(id));
  out.push({ key: "sec:buckets", grp: "sec", label: "Открытые хранилища", ok: true, warn: risky.length > 0, info: risky.length ? "открыты: " + risky.join(", ") : pub.join(", ") + " · ожидаемо", code: risky.length > 0 });
  jobs.push(http(SITE + "/supabase/110_zdravko.sql", { ok: (r) => r.status === 404 || r.status === 403 }).then((x) => out.push({ key: "sec:src", grp: "sec", label: "Исходники не видны с сайта", ok: true, warn: !x.ok, info: x.ok ? "/supabase/ → 404" : "сайт отдаёт исходники!", code: !x.ok })));
  jobs.push(http(SITE + "/", {}).then((x) => {
    if (!x.r) { out.push({ key: "sec:headers", grp: "sec", label: "Заголовки защиты и HTTPS", ok: true, warn: x.warn, info: x.warn ? "не проверить: Vercel не пускает робота" : x.info }); return; }
    const h = x.r?.headers; const okH = !!h && /nosniff/i.test(h.get("x-content-type-options") ?? "") && !!h.get("x-frame-options");
    const hsts = !!h?.get("strict-transport-security");
    out.push({ key: "sec:headers", grp: "sec", label: "Заголовки защиты и HTTPS", ok: true, warn: !!h && (!okH || !hsts), info: !h ? "" : okH && hsts ? "nosniff, frame, HSTS" : "не хватает: " + [!okH && "nosniff/frame", !hsts && "HSTS"].filter(Boolean).join(", ") });
  }));
  const top = (st?.hits ?? [])[0];
  out.push({ key: "sec:hits", grp: "sec", label: "Всплески запросов", ok: true, warn: !!top && top.n > 300, info: top && top.n > 300 ? `${top.n} запросов за час с одного адреса (лимит держит)` : "спокойно" });
  out.push({ key: "sec:logins", grp: "sec", label: "Входы за сутки", ok: true, info: String(st?.logins ?? 0) });
  if (VERCEL) jobs.push((async () => {
    try {
      const r = await fetch(`https://api.vercel.com/v5/domains/ogledko.app?slug=${VTEAM}`, { headers: { authorization: "Bearer " + VERCEL }, signal: AbortSignal.timeout(10000) });
      const d = r.ok ? (await r.json()).domain : null; const exp = d?.expiresAt ? new Date(d.expiresAt) : null; const days = exp ? (exp.getTime() - Date.now()) / 864e5 : null;
      out.push({ key: "sec:domain", grp: "sec", label: "Домен ogledko.app", ok: days == null || days > 7, warn: days != null && days < 45 && !d?.renew, info: exp ? "до " + exp.toLocaleDateString("ru-RU") + (d?.renew ? " · продлевается сам" : "") : "срок не узнать" });
    } catch (_) { /* skip */ }
  })());
  else out.push({ key: "sec:domain", grp: "sec", label: "Домен и SSL", ok: true, warn: true, info: "нет ключа VERCEL_TOKEN" });
  if (SBA) jobs.push((async () => {
    try {
      const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/advisors/security`, { headers: { authorization: "Bearer " + SBA }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) { out.push({ key: "sec:advisors", grp: "sec", label: "Советы Supabase", ok: true, warn: true, info: "ответ " + r.status }); return; }
      // по замыслу: RPC для вошедших сами проверяют auth.uid(), служебные таблицы без политик, pg_net в public, открытые публичные RPC
      const OK_LINT = new Set(["authenticated_security_definer_function_executable", "rls_enabled_no_policy", "extension_in_public", "auth_leaked_password_protection"]); // проверка утёкших паролей есть только на тарифе Pro
      const PUB_RPC = /`public\.(is_admin|dev_mine|founders_left|owner_early_left|dev_buyer_cabinet|dev_buyer_send|dev_public_inquiry|dev_public_project|dev_public_projects|dev_public_updates|dev_team_invite_info|qa_expert|qa_public_get|qa_public_list)\(/;
      const l = (((await r.json()).lints ?? []) as any[]).filter((x) => !OK_LINT.has(x.name) && !(x.name === "anon_security_definer_function_executable" && PUB_RPC.test(x.detail ?? ""))); const err = l.filter((x) => x.level === "ERROR"), wrn = l.filter((x) => x.level === "WARN");
      out.push({ key: "sec:advisors", grp: "sec", label: "Советы Supabase", ok: true, warn: err.length + wrn.length > 0, info: err.length + wrn.length ? `${err.length ? "важных " + err.length + ", " : ""}предупреждений ${wrn.length}: ` + [...err, ...wrn].slice(0, 3).map((x) => (x.title || x.name) + ((m) => m ? " (" + m[1] + ")" : "")(String(x.detail ?? "").match(/`([^`\\]+)/))).join("; ") : "замечаний нет", code: err.length > 0 });
    } catch (_) { /* skip */ }
  })());
  else out.push({ key: "sec:advisors", grp: "sec", label: "Советы Supabase", ok: true, warn: true, info: "нет ключа SUPABASEACCESSTOKEN" });
  await Promise.all(jobs);
  return out;
}

// ---- Telegram владельцу ----
async function owners() {
  const a = ((await db.from("profiles").select("id").eq("is_admin", true)).data ?? []).map((x: any) => x.id);
  if (!a.length) return [];
  return ((await db.from("secretary_settings").select("notify_chat_id,notify_on").in("owner_id", a)).data ?? []).filter((s: any) => s.notify_chat_id && s.notify_on).map((s: any) => s.notify_chat_id);
}
async function tell(text: string) {
  if (!TG) return 0;
  let n = 0;
  for (const chat of await owners()) {
    const r = await fetch(`https://api.telegram.org/bot${TG}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: "🩺 Здравко · Огледко\n\n" + text + "\n\nhttps://ogledko.app/shtab/#zdravko", disable_web_page_preview: true }) }).catch(() => null);
    if (r?.ok) n++;
  }
  return n;
}
async function card(title: string, body: string, kind = "info", payload: any = {}) {
  await db.from("shtab_decisions").insert({ agent: "zdravko", kind, title, body, payload });
}

// ---- Откат сайта: вернуть прошлую рабочую выкладку production (Vercel instant rollback) ----
async function vercelRollback(): Promise<{ ok: boolean; note: string }> {
  if (!VERCEL) return { ok: false, note: "нет ключа VERCEL_TOKEN" };
  const H = { authorization: "Bearer " + VERCEL, "content-type": "application/json" };
  const r = await fetch(`https://api.vercel.com/v6/deployments?projectId=${VPROJ}&target=production&state=READY&limit=5&slug=${VTEAM}`, { headers: H });
  if (!r.ok) return { ok: false, note: "Vercel ответил " + r.status };
  const d = (await r.json()).deployments ?? [];
  if (d.length < 2) return { ok: false, note: "нет прошлой рабочей выкладки" };
  const [cur, prev] = d;
  if (Date.now() - Number(cur.created) > 6 * 3600e3) return { ok: false, note: "последняя выкладка старше 6 часов: сбой не из-за неё" };
  const rb = await fetch(`https://api.vercel.com/v9/projects/${VPROJ}/rollback/${prev.uid}?slug=${VTEAM}`, { method: "POST", headers: H });
  return rb.ok ? { ok: true, note: `вернул выкладку ${prev.url} (была ${cur.url})` } : { ok: false, note: "откат не прошёл: " + rb.status };
}

// ---- Обход ----
async function tick(manual = false) {
  const t0 = Date.now();
  const ag: any = (await db.from("shtab_agents").select("on_,settings").eq("key", "zdravko").maybeSingle()).data ?? {};
  if (!ag.on_ && !manual) return { off: true };
  const set = ag.settings ?? {};
  BYPASS = String(set.bypass ?? ""); manualRun = manual;
  const { data: st, error: stErr } = await db.rpc("tech_db_state");
  const res = await runChecks(st ?? {});
  res.push({ key: "svc:db", grp: "svc", label: "База Supabase", ok: !stErr, info: stErr ? "база не отвечает: " + stErr.message.slice(0, 80) : "", crit: true });

  const prev = new Map(((await db.from("tech_checks").select("*")).data ?? []).map((c: any) => [c.key, c]));
  const now = new Date().toISOString();
  const rows = res.map((x) => {
    const p: any = prev.get(x.key);
    const fails = x.ok ? 0 : (p?.fails ?? 0) + 1;
    const same = p && p.ok === x.ok && p.warn === !!x.warn;
    return { key: x.key, grp: x.grp, label: x.label, ok: x.ok, warn: !!x.warn, ms: x.ms ?? null, info: x.info ?? "", fails, since: same ? p.since : now, at: now };
  });
  await db.from("tech_checks").upsert(rows);
  const keys = new Set(rows.map((r) => r.key));
  const gone = [...prev.keys()].filter((k) => !keys.has(k as string) && !(k as string).startsWith("svc:alo"));
  if (gone.length) await db.from("tech_checks").delete().in("key", gone);
  const bad = res.filter((x) => !x.ok), warn = res.filter((x) => x.ok && x.warn);
  await db.from("tech_runs").insert({ at: now, total: res.length, bad: bad.length, warn: warn.length, ms: Date.now() - t0 });

  // Сбои: открыть, починить что можно, закрыть прошедшие
  const open = new Map(((await db.from("tech_incidents").select("*").is("ended_at", null)).data ?? []).map((i: any) => [i.key, i]));
  const fixedNow: string[] = [];
  const minAlert = Number(set.alert_min ?? 3);
  const h = sofiaHour(), quiet = h >= Number(set.quiet_from ?? 23) || h < Number(set.quiet_to ?? 8);
  const siteDown = bad.filter((x) => x.grp === "site" && x.info && /ответ 5|не открывается|нет ответа/.test(x.info));
  for (const x of bad) {
    let inc: any = open.get(x.key);
    if (!inc) {
      const ins = await db.from("tech_incidents").insert({ key: x.key, title: x.label + ": " + (x.info || "не работает"), body: "", level: x.crit ? "crit" : "warn",
        need_code: !!x.code, code_note: x.code ? `${x.label} (${x.key}): ${x.info}` : "", status: x.code ? "code" : "open" }).select().single();
      inc = ins.data; if (!inc) continue;
    }
    const acts: any[] = inc.actions ?? [];
    // 1) упавший крон: повторить, не чаще раза в 30 минут
    if (x.cron && !acts.some((a) => a.what === "rerun" && Date.now() - Date.parse(a.at) < 30 * 60e3)) {
      const { data: okR } = await db.rpc("tech_cron_rerun", { p_name: x.cron });
      acts.push({ at: now, what: "rerun", ok: !!okR, note: okR ? "повторил крон" : "повторить не вышло" });
    }
    // 2) сайт падает два обхода подряд на нескольких страницах: откат последней выкладки
    if (x.grp === "site" && siteDown.length >= 2 && (prev.get(x.key) as any)?.fails >= 1 && !acts.some((a) => a.what === "rollback") && x.key === siteDown[0].key) {
      const rb = await vercelRollback();
      acts.push({ at: now, what: "rollback", ok: rb.ok, note: rb.note });
      if (rb.ok) await db.from("tech_incidents").update({ need_code: true, status: "code", code_note: `После выкладки сайт отдавал ошибки (${siteDown.map((s) => s.key).join(", ")}). Здравко откатил: ${rb.note}. Найти причину в последнем коммите main. ВАЖНО: после отката Vercel не ставит новые выкладки на домен сам — следующую выкладку production нужно promote.` }).eq("id", inc.id);
    }
    const mins = (Date.now() - Date.parse(inc.started_at)) / 60000;
    const needAlert = !inc.alerted_at && mins >= minAlert && (x.crit || mins >= 30) && (!quiet || (x.crit && x.grp === "site"));
    const upd: any = { actions: acts };
    if (needAlert) {
      const did = acts.filter((a) => a.what !== "closed").map((a) => a.note).join("; ");
      const n = await tell(`${x.label} не работает уже ${Math.round(mins)} мин (${x.info || "ошибка"}).${did ? "\nЧто сделал: " + did + "." : ""}${inc.need_code ? "\nПравку кода передал Claude." : "\nСлежу и напишу, когда поднимется."}`);
      if (n) upd.alerted_at = now;
    }
    await db.from("tech_incidents").update(upd).eq("id", inc.id);
    open.delete(x.key);
  }
  for (const inc of Array.from(open.values()) as any[]) {
    const acts: any[] = inc.actions ?? [];
    const me = acts.some((a) => a.ok && (a.what === "rerun" || a.what === "rollback"));
    await db.from("tech_incidents").update({ ended_at: now, status: inc.need_code ? "code" : me ? "fixed" : "gone" }).eq("id", inc.id);
    const mins = Math.max(1, Math.round((Date.now() - Date.parse(inc.started_at)) / 60000));
    if (inc.alerted_at) await tell(`Поднялось: ${inc.title.split(":")[0]}. Простой ${mins} мин.`);
    if (me || mins >= 10) fixedNow.push(`${inc.title} — ${me ? acts.filter((a) => a.ok).map((a) => a.note).join("; ") : "прошло само"}, ${mins} мин`);
  }
  if (fixedNow.length) await card(fixedNow.length === 1 ? "Здравко: сбой закрыт" : `Здравко: закрыто сбоев ${fixedNow.length}`, fixedNow.map((t) => "• " + t).join("\n"));

  // Нужен владелец: ключи. Одна карточка на ключ, пока её не закрыли.
  const missing = res.filter((x) => /нет ключа|ключ не подходит/.test(x.info ?? "")).map((x) => (x.info ?? "").match(/[A-Z_]{6,}/)?.[0] ?? (x.key === "svc:vercel" ? "VERCEL_TOKEN" : "")).filter(Boolean);
  for (const k of [...new Set(missing)]) {
    const has = (await db.from("shtab_decisions").select("id").eq("agent", "zdravko").eq("status", "open").contains("payload", { secret: k }).limit(1)).data ?? [];
    if (has.length) continue;
    const how = k === "VERCEL_TOKEN"
      ? "Без него я не вижу ошибки выкладки, срок домена и не могу откатить сайт. Создай ключ: vercel.com/account/settings/tokens → Create (Scope: команда Habibi, срок «No expiration») и вставь в Supabase → Edge Functions → Secrets как VERCEL_TOKEN."
      : "Без него я не вижу советы Supabase по защите и скорости. Создай ключ: supabase.com/dashboard/account/tokens → Generate new token и вставь в Supabase → Edge Functions → Secrets как SUPABASEACCESSTOKEN.";
    await card(`Здравко просит ключ ${k}`, how + " Это 1 минута, всё остальное сделаю сам.", "tech", { secret: k });
  }

  // Вечером короткий отчёт в «Команда сделала сама»
  if (h === Number(set.report_hour ?? 20) && set.report_day !== sofiaDay()) {
    const since = new Date(Date.now() - 864e5).toISOString();
    const inc = (await db.from("tech_incidents").select("title,status").gte("started_at", since)).data ?? [];
    const runs = (await db.from("tech_runs").select("bad").gte("at", since)).data ?? [];
    const up = runs.length ? Math.round(1000 * runs.filter((r: any) => !r.bad).length / runs.length) / 10 : 100;
    if (set.evening !== "bad" || inc.length) await card(`Здравко за день: ${inc.length ? "сбоев " + inc.length : "без сбоев"}, доступность ${String(up).replace(".", ",")}%`,
      inc.length ? inc.map((i: any) => `• ${i.title} (${({ fixed: "починил", gone: "прошло само", code: "правка кода", owner: "нужен ты", open: "идёт" } as any)[i.status] ?? i.status})`).join("\n") : `Проверок за сутки: ${runs.length}. Всё открывалось.`);
    await db.from("shtab_agents").update({ settings: { ...set, report_day: sofiaDay() } }).eq("key", "zdravko");
    await db.rpc("tech_purge");
  }
  return { total: res.length, bad: bad.length, warn: warn.length, ms: Date.now() - t0 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);
  if (url.searchParams.has("tick")) {
    const { data: ok } = await db.rpc("check_cron_key", { k: req.headers.get("x-cron") ?? "" });
    if (!ok) return json({ error: "forbidden" }, 403);
    try { return json(await tick()); } catch (e) { console.error("tick", e); return json({ error: String(e) }, 500); }
  }
  if (req.method === "GET" && url.searchParams.has("code")) { // для сессии Claude: что ждёт правки кода
    const ag: any = (await db.from("shtab_agents").select("settings").eq("key", "zdravko").maybeSingle()).data;
    const k = ag?.settings?.code_key;
    if (!k || url.searchParams.get("code") !== k) return json({ error: "forbidden" }, 403);
    const inc = (await db.from("tech_incidents").select("id,key,title,code_note,actions,started_at,ended_at").eq("need_code", true).eq("status", "code").order("started_at", { ascending: false }).limit(20)).data ?? [];
    return json({ incidents: inc });
  }
  if (req.method === "POST") {
    const auth = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    const { data: u } = await db.auth.getUser(auth);
    if (!u?.user) return json({ error: "unauthorized" }, 401);
    const pr: any = (await db.from("profiles").select("is_admin").eq("id", u.user.id).maybeSingle()).data;
    if (!pr?.is_admin) return json({ error: "forbidden" }, 403);
    const b = await req.json().catch(() => ({}));
    if (b.act === "run") { try { return json(await tick(true)); } catch (e) { console.error("run", e); return json({ error: String(e) }, 500); } }
    return json({ error: "unknown act" }, 400);
  }
  return json({ ok: true });
});
