// Billing: Stripe Checkout (subscriptions), Customer Portal, webhooks, and the "you don't pay until it's added" trial.
//   • from the app (signed-in user):  { action: "checkout", profile_id, request_id?, return_url }  → { url }
//                                      { action: "portal", profile_id, return_url }                 → { url }
//   • from Stripe (Stripe-Signature header): webhook events → public.billing
//   • from the database (x-cron-secret): { action: "end_trial" | "cancel_trial", profile_id, request_id }
// Secrets: STRIPE_SECRET_KEY (Supabase secret). Webhook secret and price ids (stripe_price_standard, stripe_price_team) live in public.agent_secrets.
const SB = Deno.env.get("SUPABASE_URL")!;
const SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SK = Deno.env.get("STRIPE_SECRET_KEY") || "";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const COMMIT_MONTHS = 12;
// where the app may send people back to after Stripe
const RETURN_HOSTS = ["louisdeletraz.app", "www.louisdeletraz.app", "localhost", "127.0.0.1"];

async function db(path: string, opt: RequestInit = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...opt, headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, "Content-Type": "application/json", Prefer: "return=representation", ...(opt.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`db ${r.status}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
}
const secret = async (key: string) => (await db(`agent_secrets?key=eq.${key}&select=value`))[0]?.value || "";

// Stripe REST, form-encoded (nested objects and arrays the Stripe way)
function form(obj: Record<string, unknown>, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((x, i) => typeof x === "object" ? form(x as Record<string, unknown>, `${key}[${i}]`, out) : out.append(`${key}[${i}]`, String(x)));
    else if (typeof v === "object") form(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}
async function stripe(method: string, path: string, body?: Record<string, unknown>) {
  if (!SK) throw new Error("STRIPE_SECRET_KEY is not set");
  const r = await fetch(`https://api.stripe.com/v1/${path}`, { method, headers: { Authorization: `Bearer ${SK}`, "Content-Type": "application/x-www-form-urlencoded", "Stripe-Version": "2025-03-31.basil" }, body: body ? form(body) : undefined });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message || `stripe ${r.status}`);
  return j;
}

// ---------- webhook ----------
async function verify(raw: string, header: string) {
  const parts = Object.fromEntries(header.split(",").map(p => p.split("=") as [string, string]).filter(p => p.length === 2));
  const sigs = header.split(",").filter(p => p.startsWith("v1=")).map(p => p.slice(3));
  const t = parts.t;
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(await secret("stripe_webhook")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  const hex = [...mac].map(b => b.toString(16).padStart(2, "0")).join("");
  return sigs.some(s => s.length === hex.length && [...s].every((c, i) => c === hex[i]));
}
const ts = (n: number | null | undefined) => n ? new Date(n * 1000).toISOString() : null;
async function saveSub(sub: any) {
  const pid = sub.metadata?.profile_id;
  if (!pid) return;
  const item = sub.items?.data?.[0];
  const start = sub.start_date || sub.created;
  const commit = new Date(start * 1000); commit.setUTCMonth(commit.getUTCMonth() + COMMIT_MONTHS);
  // 12-month commitment: a cancellation before the end of it takes effect at the end of it
  if (sub.cancel_at_period_end && sub.status === "active" && commit.getTime() > ((item?.current_period_end || sub.current_period_end || 0) * 1000)) {
    sub = await stripe("POST", `subscriptions/${sub.id}`, { cancel_at: Math.floor(commit.getTime() / 1000) });
  }
  await db("billing?on_conflict=profile_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({
    profile_id: pid, stripe_customer_id: sub.customer, stripe_subscription_id: sub.id, status: sub.status,
    trial_end: ts(sub.trial_end), current_period_end: ts(item?.current_period_end || sub.current_period_end), cancel_at: ts(sub.cancel_at),
    commitment_end: commit.toISOString(), request_id: sub.metadata?.request_id || null, updated_at: new Date().toISOString() }) });
}
async function webhook(req: Request) {
  const raw = await req.text();
  if (!(await verify(raw, req.headers.get("stripe-signature") || ""))) return json({ error: "bad signature" }, 400);
  const ev = JSON.parse(raw), o = ev.data?.object || {};
  if (ev.type === "checkout.session.completed" && o.subscription) await saveSub(await stripe("GET", `subscriptions/${o.subscription}`));
  else if (ev.type.startsWith("customer.subscription.")) await saveSub(o);
  else if ((ev.type === "invoice.paid" || ev.type === "invoice.payment_failed")) {
    const sid = o.parent?.subscription_details?.subscription || o.subscription;
    if (sid) await saveSub(await stripe("GET", `subscriptions/${sid}`));
  }
  return json({ received: true });
}

// ---------- from the app ----------
async function userOf(req: Request) {
  const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return null;
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SRK, Authorization: `Bearer ${tok}` } });
  return r.ok ? await r.json() : null;
}
async function canEdit(userId: string, profileId: string) {
  const [m] = await db(`profile_members?profile_id=eq.${profileId}&user_id=eq.${userId}&select=role`);
  if (m) return true;
  const [a] = await db(`admins?user_id=eq.${userId}&select=user_id`);
  return !!a;
}
function safeReturn(u: string) {
  try { const x = new URL(u); if (RETURN_HOSTS.includes(x.hostname)) return x; } catch (_) { /* fall through */ }
  return new URL("https://louisdeletraz.app/app.html");
}
async function customerFor(profileId: string, user: any) {
  const [b] = await db(`billing?profile_id=eq.${profileId}&select=stripe_customer_id`);
  if (b?.stripe_customer_id) return b.stripe_customer_id;
  const [p] = await db(`profiles?id=eq.${profileId}&select=display_name`);
  const c = await stripe("POST", "customers", { email: user.email, name: p?.display_name || undefined, metadata: { profile_id: profileId, user_id: user.id } });
  await db("billing?on_conflict=profile_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ profile_id: profileId, stripe_customer_id: c.id, updated_at: new Date().toISOString() }) });
  return c.id;
}
async function checkout(user: any, b: any) {
  const pid = String(b.profile_id || "");
  if (!/^[0-9a-f-]{36}$/i.test(pid) || !(await canEdit(user.id, pid))) return json({ error: "not your page" }, 403);
  const [cur] = await db(`billing?profile_id=eq.${pid}&select=status`);
  if (cur && ["active", "trialing", "past_due"].includes(cur.status)) return json({ error: "already subscribed" }, 409);
  const [pk] = await db(`profiles?id=eq.${pid}&select=kind`).catch(() => []);
  const kind = pk?.kind === "team" ? "team" : "athlete";
  const ret = safeReturn(b.return_url || "");
  const ok = new URL(ret); ok.searchParams.set("billing", "done");
  const back = new URL(ret); back.searchParams.set("billing", "cancelled");
  const tax = await stripe("GET", "tax/settings").then(t => t.status === "active").catch(() => false);
  let reqId = /^[0-9a-f-]{36}$/i.test(b.request_id || "") ? b.request_id : null;
  // a championship still being added: nothing is charged until it's live (the trial ends then)
  if (!reqId) { const [r] = await db(`championship_requests?profile_id=eq.${pid}&status=in.(pending,adding)&select=id&order=created_at.asc&limit=1`).catch(() => []); reqId = r?.id || null; }
  const s = await stripe("POST", "checkout/sessions", {
    mode: "subscription", customer: await customerFor(pid, user), client_reference_id: pid,
    // teams have their own plan (Race Hub Team, 19.90 USD a month); athletes: Race Hub Standard
    line_items: [{ price: await secret(kind === "team" ? "stripe_price_team" : "stripe_price_standard"), quantity: 1 }],
    success_url: ok.toString(), cancel_url: back.toString(), allow_promotion_codes: true,
    ...(tax ? { automatic_tax: { enabled: true }, customer_update: { address: "auto", name: "auto" }, tax_id_collection: { enabled: true } } : {}),
    payment_method_collection: "always",
    subscription_data: {
      metadata: { profile_id: pid, plan: kind === "team" ? "team" : "standard", ...(reqId ? { request_id: reqId } : {}) },
      // a championship we don't have yet: card saved, nothing charged until it's added (the trial ends then)
      ...(reqId ? { trial_end: Math.floor(Date.now() / 1000) + 30 * 86400, trial_settings: { end_behavior: { missing_payment_method: "cancel" } } } : {})
    },
    ...(reqId ? { custom_text: { submit: { message: "Nothing is charged today. Your subscription starts when your championship is live on your page." } } } : {})
  });
  return json({ url: s.url });
}
async function portal(user: any, b: any) {
  const pid = String(b.profile_id || "");
  if (!/^[0-9a-f-]{36}$/i.test(pid) || !(await canEdit(user.id, pid))) return json({ error: "not your page" }, 403);
  const [cur] = await db(`billing?profile_id=eq.${pid}&select=stripe_customer_id`);
  if (!cur?.stripe_customer_id) return json({ error: "no subscription yet" }, 404);
  const s = await stripe("POST", "billing_portal/sessions", { customer: cur.stripe_customer_id, return_url: safeReturn(b.return_url || "").toString() });
  return json({ url: s.url });
}

// ---------- from the database: a championship request was decided ----------
async function trialDecision(b: any) {
  const [cur] = await db(`billing?profile_id=eq.${b.profile_id}&select=stripe_subscription_id,status,request_id`);
  if (!cur?.stripe_subscription_id || cur.status !== "trialing") return json({ ok: true, skipped: true });
  if (b.action === "end_trial") await saveSub(await stripe("POST", `subscriptions/${cur.stripe_subscription_id}`, { trial_end: "now" }));
  // declined: cancel only the trial that was waiting for this request (never a paying subscription)
  else if (!cur.request_id || cur.request_id === b.request_id) await saveSub(await stripe("DELETE", `subscriptions/${cur.stripe_subscription_id}`));
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    if (req.headers.get("stripe-signature")) return await webhook(req);
    const cron = req.headers.get("x-cron-secret");
    if (cron) {
      if (cron !== (await secret("cron"))) return json({ error: "bad secret" }, 403);
      const b = await req.json();
      if (b.action === "end_trial" || b.action === "cancel_trial") return await trialDecision(b);
      if (b.action === "health") { const t = await stripe("GET", "tax/settings"); return json({ stripe: "ok", livemode: t.livemode, tax: t.status, webhook: !!(await secret("stripe_webhook")) }); }
      return json({ error: "unknown action" }, 400);
    }
    const user = await userOf(req);
    if (!user) return json({ error: "sign in first" }, 401);
    const b = await req.json().catch(() => ({}));
    if (b.action === "checkout") return await checkout(user, b);
    if (b.action === "portal") return await portal(user, b);
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
