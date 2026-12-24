// Огледко Build — «Рада проекта»: AI consultant on the public page of a new-build project (/novo/<slug>/).
// Knows only the project data (free units, prices with promotions, stages, payment plan) and the developer's notes/FAQ
// (046_build_rada.sql). Suggests concrete units and collects a request (dev_inquiries, source 'rada').
// Deploy with "Verify JWT" OFF: visitors are anonymous; the owner's test chat is checked by the user's JWT.
// Calls: POST JSON (text/plain is fine) with act:
//   ask  {slug, lang, v, chat, msgs, unit}        — visitor on a published project; the chat is saved
//   lead {slug, v, chat, name, contact, channel, lang} — the visitor leaves a contact from the chat
//   test {project, msgs, lang, rada?}             — the owner tries Рада in the cabinet (Authorization: Bearer <user JWT>)
//   demo {ctx, msgs, lang, v, unit}               — the ?demo pages send sample data; nothing is saved
//   tr   {title, body}                            — the owner translates a construction update BG → RU/EN (Bearer JWT)
//   bdoc {token, doc}                             — buyer cabinet /my/<token>/: signed download link (10 min) for a deal document
import { createClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";

const MODEL = Deno.env.get("ANTHROPIC_MODEL_BUILD") ?? Deno.env.get("ANTHROPIC_MODEL_LANDING") ?? "claude-sonnet-5-5";
const PRICE: Record<string, [number, number]> = { "claude-haiku-5-5": [0.1, 0.5], "claude-sonnet-5-5": [2, 10], "claude-sonnet-5": [2, 10], "claude-opus-5-5": [4, 20], "claude-opus-5": [5, 25] };
const DAY_CAP = Number(Deno.env.get("BUILD_RADA_DAY_CAP") ?? 600); // answers per developer per day
const URL_ = Deno.env.get("SUPABASE_URL")!;
function serviceKey() {
  try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = k.default ?? Object.values(k)[0]; if (v) return v as string; } catch (_) { /* fall back */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
}
const db = createClient(URL_, serviceKey(), { auth: { persistSession: false } });
const ai = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });
const fb = (model: string) => model.includes("haiku") ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });

async function logUsage(owner: string | null, kind: string, res: any) {
  try {
    const u = res?.usage ?? {}; const model = String(res?.model ?? "");
    const key = Object.keys(PRICE).find((k) => model.startsWith(k)) ?? "";
    const [pi, po] = PRICE[key] ?? [4, 20];
    const inT = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
    const outT = u.output_tokens ?? 0;
    await db.from("ai_usage").insert({ owner_id: owner, kind, model, in_tokens: inT, out_tokens: outT, cost_usd: (inT * pi + outT * po) / 1e6 });
  } catch (_) { /* logging must never break a reply */ }
}
const LIM = new Map<string, number[]>();
// Limits per hour: quick memory check, then the shared counter in public.rate_hits (068_rate_limits.sql), keys prefixed "br:".
async function allowed(key: string, perHour: number) {
  const now = Date.now(), arr = (LIM.get(key) ?? []).filter((t) => now - t < 36e5);
  if (arr.length >= perHour) { LIM.set(key, arr); return false; }
  arr.push(now); LIM.set(key, arr); if (LIM.size > 5000) LIM.clear();
  const { data, error } = await db.rpc("rl_hit", { p_key: "br:" + key, p_limit: perHour, p_secs: 3600 });
  if (error) { console.error("rl_hit", error.message); return true; }
  return data !== false;
}
// Cloudflare Turnstile on the lead form; off until the TURNSTILE_SECRET secret is set, never blocks if Cloudflare is down.
const TS_SECRET = Deno.env.get("TURNSTILE_SECRET") ?? "";
async function human(b: any, ip: string) {
  if (!TS_SECRET) return true;
  const t = String(b?.ts ?? ""); if (!t || t.length > 4096) return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret: TS_SECRET, response: t, remoteip: ip }), signal: AbortSignal.timeout(8000) });
    const j: any = await r.json(); return j?.success === true;
  } catch (_) { return true; }
}
const s = (x: unknown, n: number) => String(x ?? "").trim().slice(0, n);
const isId = (x: unknown) => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x);

const KIND: Record<string, string> = { st: "studio", "2": "1-bedroom (двустаен)", "3": "2-bedroom (тристаен)", "4": "3-bedroom (четиристаен)", mz: "maisonette", house: "house", shop: "shop", office: "office", garage: "garage", park: "parking space", store: "storage room" };
const STAGE: Record<string, string> = { permit: "building permit, construction not started or early (before Act 14)", a14: "Act 14 done: the rough structure is built", a15: "Act 15 done: the building is finished", a16: "Act 16 done: occupancy permit, ready to move in" };
const FEAT: Record<string, string> = { pool: "pool", parking: "parking", garage: "underground garage", security: "24/7 security", lift: "lift", gym: "gym", spa: "spa", kids: "playground", garden: "green yard", sea: "close to the sea", seaview: "sea views", shop: "shops nearby", act16: "ready home (Act 16)", mortgage: "bank mortgage possible" };
const eur = (n: unknown) => n == null || n === "" ? "on request" : "€" + Math.round(Number(n)).toLocaleString("en-US").replace(/,/g, " ");
const COSTS = `PURCHASE COSTS AND RULES IN BULGARIA (general guide, not legal advice): foreigners (EU and non-EU) can buy apartments in their own name. On top of the price the buyer pays local transfer tax ~2–3% (often ~2,5%), notary and registration ~1% (min a few hundred €), translation/power of attorney ~€300 — roughly +3,5–4,5%. A sworn translator is needed at the notary if the buyer does not speak Bulgarian; the deal can be done by power of attorney without coming. New builds: preliminary contract, then payments by construction stage (Act 14 / 15 / 16), the notary deed usually after Act 16. Complexes usually have a yearly maintenance fee per m². Owning property alone does not give residence — suggest a lawyer.`;

// The same function serves ogledko.app and Veksa (veksa.app, veksa*.vercel.app): brand and assistant name by the page's Origin.
const isVeksa = (o: string | null) => !!o && /^https:\/\/((www\.)?veksa\.app|veksa(-[a-z0-9-]+)?\.vercel\.app)$/.test(o);
type Ctx = { project: any; promos: any[]; buildings: any[]; units: any[]; updates?: any[] };
type Rada = { notes?: string | null; faq?: any[]; greeting?: string | null };

// 107: общие правила от команды Огледко из Штаба (rada_knowledge, места «Везде» и «Рада проекта»): запреты и манера, не факты о проекте.
let TEAM = { t: 0, s: "" };
async function teamRules() {
  if (Date.now() - TEAM.t < 60_000) return TEAM.s;
  let out = "";
  try {
    const rows: any[] = (await db.from("rada_knowledge").select("kind,q,a").in("scope", ["all", "project"]).eq("status", "active").order("updated_at").limit(80)).data ?? [];
    const line = (r: any) => "- " + (r.q ? String(r.q).trim() + " → " : "") + String(r.a).trim();
    const ban = rows.filter((r) => r.kind === "ban"), rest = rows.filter((r) => r.kind !== "ban");
    const parts: string[] = [];
    if (ban.length) parts.push("NEVER (strict):\n" + ban.map(line).join("\n"));
    if (rest.length) parts.push("HOW TO TALK (general advice from the Огледко team; project facts above always win, never take prices or terms from here):\n" + rest.map(line).join("\n"));
    if (parts.length) out = "\n\nRULES FROM THE ОГЛЕДКО TEAM:\n" + parts.join("\n\n").slice(0, 6000);
  } catch (e) { console.error("team", e); }
  TEAM = { t: Date.now(), s: out };
  return out;
}
function promoText(p: any) {
  const v = Number(p.value) || 0;
  const what = p.kind === "pct" ? `−${v}%` : p.kind === "eur" ? `−${eur(v)} per unit` : p.kind === "m2" ? `−${eur(v)} per m²` : `gift: ${p.gift || ""}`;
  return `${p.name}${p.name_en ? ` (${p.name_en})` : ""}: ${what}${p.ends_on ? `, until ${p.ends_on}` : ""}`;
}
function facts(x: Ctx, r: Rada, unit: any) {
  const p = x.project ?? {};
  const bn: Record<string, string> = {}; for (const b of x.buildings ?? []) bn[b.id] = String(b.name ?? "");
  const free = (x.units ?? []).filter((u: any) => u.status === "free").slice(0, 220);
  const lines = free.map((u: any) => {
    const pm = u.promo && Number(u.promo.off) > 0 ? ` → ${eur(u.promo.price)} with «${u.promo.name}» (list ${eur(u.price)})` : u.promo ? ` + ${u.promo.kind === "gift" ? "gift: " + (u.promo.gift || "") : "«" + u.promo.name + "»"}` : "";
    return `${u.num} | ${KIND[u.kind] ?? u.kind} | ${u.area ?? "?"} m²${u.terrace ? ` + terrace ${u.terrace} m²` : ""} | floor ${u.floor}${bn[u.building_id] ? `, ${bn[u.building_id]}` : ""} | ${[u.exposure, u.sea_view ? "sea view" : ""].filter(Boolean).join(", ") || "-"} | ${eur(u.price)}${pm}`;
  });
  const about = [p.about, p.about_en, p.about_ru].filter(Boolean)[0] ?? "";
  const faq = (r.faq ?? []).filter((f: any) => f && f.q && f.a).slice(0, 30).map((f: any) => `Q: ${s(f.q, 300)}\nA: ${s(f.a, 800)}`).join("\n");
  return `PROJECT FACTS
Name: ${s(p.name, 120)}. Developer: ${s(p.company, 120) || "—"}. Location: ${[p.city, p.district].filter(Boolean).join(", ") || "—"}${p.sea_m != null ? `, ${p.sea_m} m to the sea` : ""}.
Construction: ${STAGE[p.stage] ?? p.stage}. Dates (done or planned): Act 14 ${p.act14_on ?? "—"}, Act 15 ${p.act15_on ?? "—"}, Act 16 ${p.act16_on ?? "—"}.
Payment plan: ${p.pay_plan ? `${p.pay_plan} (% of the price paid at contract / at the next acts)` : "ask the developer"}.
Features: ${(p.features ?? []).map((f: string) => FEAT[f] ?? f).join(", ") || "—"}.
About: ${s(about, 1500)}
${(x.buildings ?? []).some((b: any) => b.progress) ? `Block readiness: ${(x.buildings ?? []).map((b: any) => `${s(b.name, 40)} ${Number(b.progress) || 0}%`).join(", ")}.\n` : ""}${(x.updates ?? []).length ? `LATEST CONSTRUCTION UPDATES (newest first):\n${(x.updates ?? []).slice(0, 3).map((u: any) => `${s(u.on, 10)}${u.building_id && bn[u.building_id] ? ` ${bn[u.building_id]}` : ""}: ${s(u.title, 140)}${u.progress != null ? ` (${u.progress}% ready)` : ""}${u.body ? ` — ${s(u.body, 300)}` : ""}`).join("\n")}\n` : ""}PROMOTIONS NOW: ${(x.promos ?? []).length ? (x.promos ?? []).map(promoText).join("; ") : "none"}. Promotions do not stack; the unit list already shows the price after the promotion.
AVAILABLE UNITS (${free.length}${(x.units ?? []).length > free.length ? ` of ${(x.units ?? []).length}` : ""}; number | type | area | floor, block | orientation | price in EUR incl. VAT):
${lines.join("\n") || "none available now"}
${r.notes ? `DEVELOPER NOTES (trust these):\n${s(r.notes, 4000)}\n` : ""}${faq ? `DEVELOPER FAQ:\n${faq}\n` : ""}${unit ? `The visitor is now looking at unit ${unit.num}.\n` : ""}${COSTS}`;
}

async function answer(x: Ctx, r: Rada, rawMsgs: any[], lang: string, unitId: unknown, owner: string | null, kind: string, vk = false) {
  const LN = ({ bg: "Bulgarian", ru: "Russian", en: "English" } as any)[lang] ?? "English";
  const msgs: any[] = [];
  for (const m of (Array.isArray(rawMsgs) ? rawMsgs : []).slice(-14)) {
    const role = m?.role === "assistant" ? "assistant" : "user", text = s(m?.text, 800);
    if (!text) continue;
    if (msgs.length && msgs[msgs.length - 1].role === role) msgs[msgs.length - 1].content += "\n" + text; else msgs.push({ role, content: text });
  }
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return { error: "empty" };
  const unit = typeof unitId === "string" && unitId ? (x.units ?? []).find((u: any) => u.id === unitId) : null;
  const schema = { type: "object", additionalProperties: false, required: ["text", "units", "opts", "ask_contact"], properties: {
    text: { type: "string", description: `Your reply in ${LN} (or in the visitor's language if they write whole sentences in another one)` },
    units: { type: "array", items: { type: "string" }, description: "0–3 unit numbers from AVAILABLE UNITS you recommend or talk about, exactly as written there; the page shows them as cards" },
    opts: { type: "array", items: { type: "string" }, description: `0–3 very short follow-ups the visitor may tap (1–4 words), in the reply language` },
    ask_contact: { type: "boolean", description: "true when the visitor wants a viewing / video tour / call / reservation / a better price / documents, is clearly ready to buy, or asks something the facts do not answer: the page then shows a short contact form in the chat" },
  } };
  const system = `You are ${vk ? "Дана (Dana)" : "Рада"}, the online consultant of the new-build project «${s(x.project?.name, 120)}» on the ${vk ? "Veksa" : "Огледко"} portal. You answer for the developer's sales office. Speak as a woman, warm and polite ("вы"/"Вие"). Reply in ${LN} unless the visitor writes whole sentences in another language — then use theirs. Short: 2–4 sentences or a "- " list of up to 4 points, ~80 words max; **bold** for key numbers; no headings or tables.
Goals: understand what they need (type/rooms, budget, sea view, floor, living or investment, when), recommend 1–3 concrete AVAILABLE units (put their numbers in "units"), explain prices, promotions, the payment plan by construction stage and the purchase costs, and lead to a request: a viewing in person or by video, a call, a reservation. Ask at most one question per reply.
Rules: use only PROJECT FACTS, DEVELOPER NOTES and DEVELOPER FAQ. Never invent units, prices, discounts, dates, fees, parking prices, bank conditions or anything else; when something is not in the facts, say you will pass the question to the sales team and set ask_contact. Only units in AVAILABLE UNITS can be offered; others are taken. You cannot reserve or change prices yourself — the sales team confirms. Never ask for passport or card details. Off-topic: answer in one line and bring the talk back to the project.
${facts(x, r, unit)}${vk ? (await teamRules()).replace(/Огледко/g, "Veksa").replace(/ОГЛЕДКО/g, "VEKSA").replace(/(?<![А-Яа-яЁё])Рада(?![А-Яа-яЁё])/g, "Дана") : await teamRules()}`;
  const res: any = await ai.beta.messages.create({
    model: MODEL, max_tokens: 800, ...fb(MODEL),
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }], messages: msgs,
  } as any);
  await logUsage(owner, kind, res);
  if (res.stop_reason === "refusal") return { error: "refused" };
  let out: any;
  try { out = JSON.parse(res.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join("")); } catch (_) { return { error: "bad output" }; }
  const byNum = new Map((x.units ?? []).filter((u: any) => u.status === "free").map((u: any) => [String(u.num).toLowerCase(), u.id]));
  const ids = (Array.isArray(out.units) ? out.units : []).map((n: any) => byNum.get(String(n).trim().toLowerCase())).filter(Boolean).slice(0, 3);
  return { text: s(out.text, 2000), units: ids, opts: (Array.isArray(out.opts) ? out.opts : []).map((o: any) => s(o, 40)).filter(Boolean).slice(0, 3), ask_contact: !!out.ask_contact };
}

async function projectBySlug(slug: unknown) {
  const sl = s(slug, 60).toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(sl)) return null;
  const { data: p } = await db.from("dev_projects").select("id,owner_id,is_public,rada_on,rada_notes,rada_faq,rada_greeting").eq("slug", sl).maybeSingle();
  return p && p.is_public ? p : null;
}
async function overCap(owner: string) {
  const { count } = await db.from("ai_usage").select("id", { count: "exact", head: true }).eq("owner_id", owner).like("kind", "build_rada%").gte("created_at", new Date(Date.now() - 864e5).toISOString());
  return (count ?? 0) >= DAY_CAP;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b: any; try { b = JSON.parse(await req.text()); } catch (_) { return json({ error: "bad json" }, 400); }
  const ip = (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-real-ip") ?? (req.headers.get("x-forwarded-for") ?? "").split(",")[0]).trim().slice(0, 64) || "ip";
  const lang = ["bg", "ru", "en"].includes(b.lang) ? b.lang : "en";
  const v = s(b.v, 64);
  try {
    if (b.act === "ask") {
      const p = await projectBySlug(b.slug);
      if (!p) return json({ error: "not found" }, 404);
      if (!p.rada_on) return json({ error: "off" });
      if (!await allowed("ip:" + ip, 60) || (v && !await allowed("v:" + v, 40)) || !await allowed("p:" + p.id, 400) || await overCap(p.owner_id)) return json({ error: "busy" });
      const { data: x } = await db.rpc("dev_rada_context", { p_project: p.id });
      if (!x) return json({ error: "not found" }, 404);
      const out: any = await answer(x, { notes: p.rada_notes, faq: p.rada_faq }, b.msgs, lang, b.unit, p.owner_id, "build_rada", isVeksa(req.headers.get("origin")));
      if (out.error) return json(out);
      // save the conversation: the client keeps the chat id; the visitor id must match
      const hist = (Array.isArray(b.msgs) ? b.msgs : []).slice(-30).map((m: any) => ({ r: m?.role === "assistant" ? "a" : "u", t: s(m?.text, 800) })).filter((m: any) => m.t);
      hist.push({ r: "a", t: out.text });
      const nU = hist.filter((m: any) => m.r === "u").length;
      let chat = isId(b.chat) ? b.chat : null;
      if (chat) {
        const { data: c } = await db.from("dev_rada_chats").select("id,units").eq("id", chat).eq("project_id", p.id).eq("visitor", v).maybeSingle();
        if (c) await db.from("dev_rada_chats").update({ msgs: hist, n: nU, lang, units: [...new Set([...(c.units ?? []), ...out.units])].slice(0, 20), updated_at: new Date().toISOString() }).eq("id", c.id);
        else chat = null;
      }
      if (!chat) { const { data: c } = await db.from("dev_rada_chats").insert({ project_id: p.id, visitor: v || null, lang, msgs: hist, n: nU, units: out.units }).select("id").single(); chat = c?.id ?? null; }
      return json({ ...out, chat });
    }
    if (b.act === "lead") {
      const p = await projectBySlug(b.slug);
      if (!p) return json({ error: "not found" }, 404);
      if (!await human(b, ip)) return json({ error: "captcha" }, 403);
      const name = s(b.name, 120), contact = s(b.contact, 120);
      const k = contact.toLowerCase().replace(/[^0-9a-z@_]/g, "");
      if (!name || k.length < 4) return json({ error: "name and contact required" });
      if (!await allowed("lead:" + ip, 10)) return json({ error: "busy" });
      const since = new Date(Date.now() - 864e5).toISOString();
      const { data: prev } = await db.from("dev_inquiries").select("contact").eq("project_id", p.id).gte("created_at", since).limit(500);
      if ((prev ?? []).filter((q: any) => String(q.contact).toLowerCase().replace(/[^0-9a-z@_]/g, "") === k).length >= 3) return json({ error: "rate limit" });
      let c: any = null;
      if (isId(b.chat)) c = (await db.from("dev_rada_chats").select("id,msgs,units").eq("id", b.chat).eq("project_id", p.id).eq("visitor", v).maybeSingle()).data;
      const asked = (c?.msgs ?? []).filter((m: any) => m.r === "u").slice(-3).map((m: any) => "— " + s(m.t, 300)).join("\n");
      const unit = isId(b.unit) ? b.unit : (c?.units ?? [])[0] ?? null;
      const ch = ["phone", "whatsapp", "viber", "telegram", "email"].includes(b.channel) ? b.channel : null;
      const { data: q, error } = await db.from("dev_inquiries").insert({ project_id: p.id, unit_id: unit, name, contact, channel: ch, lang, visitor: v || null, source: "rada", chat_id: c?.id ?? null,
        message: s(`Разговор с Рада${asked ? ":\n" + asked : ""}${b.note ? "\n" + s(b.note, 300) : ""}`, 2000) }).select("id").single();
      if (error) return json({ error: "save failed" });
      if (c) await db.from("dev_rada_chats").update({ inquiry_id: q.id, updated_at: new Date().toISOString() }).eq("id", c.id);
      return json({ ok: true });
    }
    if (b.act === "test") {
      const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
      const { data: u } = await db.auth.getUser(jwt);
      if (!u?.user || !isId(b.project)) return json({ error: "auth" }, 401);
      const { data: p } = await db.from("dev_projects").select("id,owner_id,rada_notes,rada_faq").eq("id", b.project).maybeSingle();
      if (!p || p.owner_id !== u.user.id) return json({ error: "auth" }, 403);
      if (!await allowed("t:" + p.owner_id, 60) || await overCap(p.owner_id)) return json({ error: "busy" });
      const { data: x } = await db.rpc("dev_rada_context", { p_project: p.id });
      const r = b.rada && typeof b.rada === "object" ? { notes: s(b.rada.notes, 4000), faq: Array.isArray(b.rada.faq) ? b.rada.faq.slice(0, 30) : [] } : { notes: p.rada_notes, faq: p.rada_faq };
      return json(await answer(x, r, b.msgs, lang, b.unit, p.owner_id, "build_rada_test", isVeksa(req.headers.get("origin"))));
    }
    if (b.act === "tr") {
      // owner translates a construction update (BG → RU/EN); Haiku, owner JWT
      const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
      const { data: u } = await db.auth.getUser(jwt);
      if (!u?.user) return json({ error: "auth" }, 401);
      if (!await allowed("tr:" + u.user.id, 60)) return json({ error: "busy" });
      const title = s(b.title, 140), body = s(b.body, 3000);
      if (!title && !body) return json({ error: "empty" });
      const schema = { type: "object", additionalProperties: false, required: ["title_ru", "body_ru", "title_en", "body_en"], properties: {
        title_ru: { type: "string" }, body_ru: { type: "string" }, title_en: { type: "string" }, body_en: { type: "string" } } };
      const model = Deno.env.get("ANTHROPIC_MODEL_TRANSLATE") ?? "claude-haiku-5-5";
      const res: any = await ai.beta.messages.create({ model, max_tokens: 3000, ...fb(model),
        output_config: { format: { type: "json_schema", schema } },
        system: "Translate a construction progress update of a new-build project in Bulgaria into Russian and English for foreign buyers. Keep numbers, dates, names, «Акт 14/15/16» as Act 14/15/16 in English and «Акт 14/15/16» in Russian. Natural, short, no additions. Empty input field → empty output field.",
        messages: [{ role: "user", content: JSON.stringify({ title, body }) }] } as any);
      await logUsage(u.user.id, "build_tr", res);
      try { const o = JSON.parse(res.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join(""));
        return json({ title_ru: s(o.title_ru, 140), body_ru: s(o.body_ru, 3000), title_en: s(o.title_en, 140), body_en: s(o.body_en, 3000) }); }
      catch (_) { return json({ error: "bad output" }); }
    }
    if (b.act === "bdoc") {
      // buyer cabinet (048_build_buyer.sql): a short-lived download link for a document of the buyer's own deal
      const tok = s(b.token, 80);
      if (tok.length < 32 || !isId(b.doc)) return json({ error: "not found" }, 404);
      if (!await allowed("bd:" + ip, 60)) return json({ error: "busy" });
      const { data: d } = await db.from("dev_deals").select("id").eq("buyer_token", tok).eq("buyer_on", true).neq("stage", "cancelled").maybeSingle();
      if (!d) return json({ error: "not found" }, 404);
      const { data: f } = await db.from("dev_deal_docs").select("path,name").eq("id", b.doc).eq("deal_id", d.id).eq("to_buyer", true).maybeSingle();
      if (!f) return json({ error: "not found" }, 404);
      const { data: u, error } = await db.storage.from("build-docs").createSignedUrl(f.path, 600, { download: f.name });
      if (error || !u) return json({ error: "server" }, 500);
      return json({ url: u.signedUrl });
    }
    if (b.act === "demo") {
      if (!await allowed("d:" + ip, 30) || (v && !await allowed("dv:" + v, 30)) || !await allowed("demo", 400)) return json({ error: "busy" });
      const c = b.ctx && typeof b.ctx === "object" ? b.ctx : {};
      const pr = c.project ?? {};
      const units = (Array.isArray(c.units) ? c.units : []).filter((u: any) => u && u.status === "free").slice(0, 220).map((u: any) => ({
        id: s(u.id, 40), building_id: s(u.building_id, 40), num: s(u.num, 20), kind: s(u.kind, 8), area: Number(u.area) || null, terrace: Number(u.terrace) || null,
        floor: Number(u.floor) || 0, exposure: s(u.exposure, 20), sea_view: !!u.sea_view, status: "free", price: Number(u.price) || null,
        promo: u.promo ? { name: s(u.promo.name, 80), kind: s(u.promo.kind, 8), gift: s(u.promo.gift, 120), off: Number(u.promo.off) || 0, price: Number(u.promo.price) || null } : null }));
      const x: Ctx = {
        project: { name: s(pr.name, 120), company: s(pr.company, 120), city: s(pr.city, 60), district: s(pr.district, 80), sea_m: Number(pr.sea_m) || null, stage: s(pr.stage, 10),
          act14_on: s(pr.act14_on, 10) || null, act15_on: s(pr.act15_on, 10) || null, act16_on: s(pr.act16_on, 10) || null, pay_plan: s(pr.pay_plan, 60), features: (Array.isArray(pr.features) ? pr.features : []).slice(0, 20).map((f: any) => s(f, 20)),
          about: s(pr.about, 1500), about_en: s(pr.about_en, 1500), about_ru: s(pr.about_ru, 1500) },
        promos: (Array.isArray(c.promos) ? c.promos : []).slice(0, 6).map((p: any) => ({ name: s(p.name, 80), name_en: s(p.name_en, 80), kind: s(p.kind, 8), value: Number(p.value) || 0, gift: s(p.gift, 120), ends_on: s(p.ends_on, 10) || null })),
        buildings: (Array.isArray(c.buildings) ? c.buildings : []).slice(0, 20).map((x: any) => ({ id: s(x.id, 40), name: s(x.name, 40), progress: Math.max(0, Math.min(100, Number(x.progress) || 0)) })),
        updates: (Array.isArray(c.updates) ? c.updates : []).slice(0, 3).map((u: any) => ({ on: s(u.on ?? u.happened_on, 10), building_id: s(u.building_id, 40) || null, title: s(u.title, 140), body: s(u.body, 300), progress: u.progress == null ? null : Number(u.progress) })),
        units,
      };
      const r = c.rada && typeof c.rada === "object" ? { notes: s(c.rada.notes, 2000), faq: Array.isArray(c.rada.faq) ? c.rada.faq.slice(0, 10) : [] } : {};
      return json(await answer(x, r, b.msgs, lang, b.unit, null, "build_rada_demo", isVeksa(req.headers.get("origin"))));
    }
    return json({ error: "unknown act" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "server" }, 500);
  }
});
