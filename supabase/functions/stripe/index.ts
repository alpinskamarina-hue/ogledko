// Ogledko billing: Stripe webhook. Paid plans are sold with Stripe Payment Links that carry
// ?client_reference_id=<user id>; this function turns paid invoices into plan + paid_until and an invoice row.
// Secrets (Supabase → Edge Functions → Secrets): STRIPE_SECRET_KEY (restricted key, read access is enough),
// STRIPE_WEBHOOK_SECRET (whsec_…), optional STRIPE_PRICES = {"price_…":"start","price_…":"sec","price_…":"ag"}.
// Deploy with "Verify JWT" OFF: Stripe signs the request instead.
// Events to send: checkout.session.completed, invoice.paid, customer.subscription.deleted.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SK = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const WHSEC = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
let PRICES: Record<string, string> = {};
try { PRICES = JSON.parse(Deno.env.get("STRIPE_PRICES") ?? "{}"); } catch (_) { /* fall back to amounts */ }
// Monthly prices in cents (without VAT) when no price map is set.
const BY_AMOUNT: Record<number, string> = { 1500: "start", 3900: "sec", 2900: "ag" };
const PLANS = ["start", "sec", "ag"];

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json" } });
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

// Stripe-Signature: t=<unix>,v1=<hmac sha256 of "t.body">. Reject anything older than 5 minutes.
async function verify(body: string, header: string) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  const t = Number(parts.t);
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(WHSEC), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${body}`)));
  return sigs.some((s) => s.length === mac.length && [...s].every((c, i) => c === mac[i]));
}
async function stripe(path: string) {
  const r = await fetch("https://api.stripe.com/v1/" + path, { headers: { authorization: "Bearer " + SK } });
  if (!r.ok) throw new Error(`stripe ${path}: ${r.status}`);
  return r.json();
}
const isUid = (x: unknown) => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x);

// Which Ogledko user paid: the customer saved on the profile, else the checkout session of this subscription.
async function userFor(customer: string | null, subscription: string | null) {
  if (customer) {
    const p = (await db.from("profiles").select("id").eq("stripe_customer", customer).maybeSingle()).data;
    if (p) return p.id as string;
  }
  if (subscription && SK) {
    const s = await stripe(`checkout/sessions?subscription=${encodeURIComponent(subscription)}&limit=1`);
    const ref = s.data?.[0]?.client_reference_id;
    if (isUid(ref)) {
      if (customer) await db.from("profiles").update({ stripe_customer: customer }).eq("id", ref);
      return ref as string;
    }
  }
  return null;
}
function planOf(line: any) {
  const price = line?.pricing?.price_details?.price ?? line?.price?.id ?? "";
  if (PRICES[price]) return PRICES[price];
  const unit = Number(line?.pricing?.unit_amount_decimal ?? line?.price?.unit_amount ?? 0);
  return BY_AMOUNT[Math.round(unit)] ?? BY_AMOUNT[Math.round((line?.amount ?? 0) / Math.max(1, line?.quantity ?? 1))] ?? null;
}

async function onEvent(ev: any) {
  const o = ev.data?.object ?? {};
  if (ev.type === "checkout.session.completed") {
    if (isUid(o.client_reference_id) && o.customer) await db.from("profiles").update({ stripe_customer: o.customer }).eq("id", o.client_reference_id);
    return "linked";
  }
  if (ev.type === "invoice.paid") {
    const sub = o.parent?.subscription_details?.subscription ?? o.subscription ?? null;
    const uid = await userFor(o.customer ?? null, sub);
    if (!uid) { console.error("invoice without user", o.id); return "no_user"; }
    const line = (o.lines?.data ?? [])[0];
    const plan = planOf(line);
    const end = line?.period?.end ?? o.period_end;
    // one day of grace so a renewal that is a few hours late does not pause the secretary
    const until = new Date((end + 86400) * 1000).toISOString();
    const upd: Record<string, unknown> = { paid_until: until, updated_at: new Date().toISOString() };
    if (plan && PLANS.includes(plan)) upd.plan = plan;
    await db.from("profiles").update(upd).eq("id", uid);
    const exists = o.number ? (await db.from("invoices").select("id").eq("owner_id", uid).eq("number", o.number).maybeSingle()).data : null;
    if (!exists) await db.from("invoices").insert({ owner_id: uid, number: o.number ?? o.id, issued_at: new Date((o.status_transitions?.paid_at ?? o.created) * 1000).toISOString(),
      plan: plan ?? "sec", amount_eur: (o.amount_paid ?? 0) / 100, status: "paid", pdf_url: o.invoice_pdf ?? o.hosted_invoice_url ?? null });
    return "paid";
  }
  if (ev.type === "customer.subscription.deleted") {
    // Access simply runs until paid_until; nothing to cut early. Logged for the admin.
    console.log("subscription ended", o.id, o.customer);
    return "ended";
  }
  return "ignored";
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: true });
  if (!WHSEC) return json({ error: "STRIPE_WEBHOOK_SECRET is not set" }, 500);
  const body = await req.text();
  if (!(await verify(body, req.headers.get("stripe-signature") ?? ""))) return json({ error: "bad signature" }, 400);
  try { return json({ ok: true, result: await onEvent(JSON.parse(body)) }); }
  catch (e) { console.error("stripe", e); return json({ error: String(e) }, 500); } // 500 → Stripe retries
});
