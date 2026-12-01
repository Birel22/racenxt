// whatsthelink: looks at a photo once and says where the athlete is, so share cards put their text around them.
// POST { url: <public photo URL in our storage>, profile_id? }  ->  { subject:[l,t,r,b], face:[l,t,r,b]|null, calm:"top"|"bottom", cached }
// Signed-in users only. Claude Haiku 5.5 vision; each call's tokens and cost are written to public.ai_usage.
// Results are kept per photo in public.photo_layouts, so the same photo is never paid for twice.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const AKEY = Deno.env.get("ANTHROPIC_API_KEY") || "";
const SURL = Deno.env.get("SUPABASE_URL") || "";
const SKEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const MODEL = "claude-haiku-5-5";
const PRICE_IN = 0.10 / 1e6, PRICE_OUT = 0.50 / 1e6;   // USD per token (prompts under 100K tokens)
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const db = (path: string, opt: RequestInit = {}) => fetch(`${SURL}/rest/v1/${path}`, { ...opt, headers: { apikey: SKEY, Authorization: `Bearer ${SKEY}`, "Content-Type": "application/json", ...(opt.headers || {}) } });
const PROMPT = `This photo will be the background of a vertical social-media story about an athlete. Text panels will be placed over part of it.
Find the main person (the athlete) and their face.
Answer with JSON only:
{"subject": [left, top, right, bottom], "face": [left, top, right, bottom] or null, "calm": "top" or "bottom"}
- subject: box around the main person (whole visible body, plus anything they hold or lean on that matters, like a trophy or helmet), as fractions 0..1 of the image width and height.
- face: box around their face, or null if no face is visible.
- calm: which half of the image has fewer important things (sky, ground, blurred background) and is better for covering with text.`;
const box = (b: any) => Array.isArray(b) && b.length === 4 ? b.map((n: any) => Math.max(0, Math.min(1, Number(n) || 0))) : null;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!AKEY || !SKEY) return json({ error: "not configured" }, 500);
  // who is asking (signed-in users only)
  const auth = req.headers.get("authorization") || "";
  const u = await fetch(`${SURL}/auth/v1/user`, { headers: { apikey: SKEY, Authorization: auth } }).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!u?.id) return json({ error: "sign in first" }, 401);
  let body: any = {}; try { body = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  const url = String(body.url || "");
  if (!url.startsWith(`${SURL}/storage/v1/object/public/`)) return json({ error: "photo must be uploaded to the app first" }, 400);
  const pid = /^[0-9a-f-]{36}$/.test(String(body.profile_id || "")) ? body.profile_id : null;

  const hit = await db(`photo_layouts?url=eq.${encodeURIComponent(url)}&select=result`).then(r => r.json()).catch(() => []);
  if (Array.isArray(hit) && hit[0]) return json({ ...hit[0].result, cached: true });

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": AKEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, max_tokens: 1000, messages: [{ role: "user", content: [
        { type: "image", source: { type: "url", url } }, { type: "text", text: PROMPT }] }] }),
    });
    const j = await r.json();
    if (!r.ok) return json({ error: j?.error?.message || String(r.status) }, 502);
    const inT = j.usage?.input_tokens || 0, outT = j.usage?.output_tokens || 0;
    await db("ai_usage", { method: "POST", body: JSON.stringify({ feature: "photo-layout", model: MODEL, user_id: u.id, profile_id: pid, input_tokens: inT, output_tokens: outT, cost_usd: +(inT * PRICE_IN + outT * PRICE_OUT).toFixed(6) }) }).catch(() => {});
    const text = (j.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
    const out = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    const result = { subject: box(out.subject), face: box(out.face), calm: out.calm === "top" ? "top" : "bottom" };
    await db("photo_layouts", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ url, result }) }).catch(() => {});
    return json({ ...result, cached: false });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
