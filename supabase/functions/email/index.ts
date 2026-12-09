// Emails sent by the app, through Resend (key: RESEND_API_KEY, a Supabase secret).
//   • from the database (x-cron-secret): { action: "championship_live", request_id }
//     → tells the athlete who asked for a championship that it's now on their page.
//                                    { action: "invite", invite_id }
//     → invites someone to edit a page (Account → People). The link opens app.html?invite=<token>.
// Sender: whatsthelink <info@whatsthelink.app>, so a reply reaches Louis.
const SB = Deno.env.get("SUPABASE_URL")!;
const SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND = Deno.env.get("RESEND_API_KEY") || "";
const SITE = "https://whatsthelink.app";
const FROM = "whatsthelink <info@whatsthelink.app>";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });

async function db(path: string) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { headers: { apikey: SRK, Authorization: `Bearer ${SRK}` } });
  if (!r.ok) throw new Error(`db ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}
const secret = async (key: string) => (await db(`agent_secrets?key=eq.${key}&select=value`))[0]?.value || "";
async function userEmail(id: string) {
  const r = await fetch(`${SB}/auth/v1/admin/users/${id}`, { headers: { apikey: SRK, Authorization: `Bearer ${SRK}` } });
  return r.ok ? (await r.json()).email || "" : "";
}
const esc = (s: string) => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

async function send(to: string, subject: string, html: string, text: string) {
  if (!RESEND) throw new Error("RESEND_API_KEY is not set");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, text }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.message || `resend ${r.status}`);
  return j.id;
}

// one look for every email: dark card, whats[the]link wordmark, one orange button
function layout(title: string, body: string, button: string, href: string) {
  return `<!doctype html><html><body style="margin:0;background:#0b0c0f;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#e9eaee">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
<tr><td style="padding:0 4px 24px;font-size:18px;font-weight:700;letter-spacing:-.2px;color:#fff">whats<span style="color:#ff5a1f">[the]</span>link</td></tr>
<tr><td style="background:#15171c;border:1px solid #23262d;border-radius:18px;padding:32px 28px">
<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:700;color:#fff">${title}</h1>
<div style="font-size:15px;line-height:1.6;color:#b9bcc6">${body}</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:26px"><tr><td style="background:#ff5a1f;border-radius:999px">
<a href="${href}" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:600;color:#fff;text-decoration:none">${button}</a></td></tr></table>
</td></tr>
<tr><td style="padding:20px 4px 0;font-size:12px;line-height:1.5;color:#6d717c">Questions? Just reply to this email.<br><a href="${SITE}" style="color:#6d717c">whatsthelink.app</a></td></tr>
</table></td></tr></table></body></html>`;
}

async function championshipLive(requestId: string) {
  const [r] = await db(`championship_requests?id=eq.${requestId}&select=user_id,name,status,series(name),profiles(slug,first_name,display_name)`);
  if (!r) return { skipped: "no request" };
  if (r.status !== "added") return { skipped: "not added" };
  const to = await userEmail(r.user_id);
  if (!to) return { skipped: "no email" };
  const champ = r.series?.name || r.name;
  const first = r.profiles?.first_name || (r.profiles?.display_name || "").split(" ")[0] || "";
  const href = r.profiles?.slug ? `${SITE}/${r.profiles.slug}/edit` : `${SITE}/app.html`;
  const title = `${esc(champ)} is live`;
  const body = `<p style="margin:0 0 12px">${first ? `Hi ${esc(first)},` : "Hi,"}</p>
<p style="margin:0 0 12px">The championship you asked for is ready: <b style="color:#fff">${esc(champ)}</b> is now on whatsthelink, and its races are on your page.</p>
<p style="margin:0">Open your page to check your races and add your own details.</p>`;
  const text = `${first ? `Hi ${first},` : "Hi,"}\n\nThe championship you asked for is ready: ${champ} is now on whatsthelink, and its races are on your page.\n\nOpen your page: ${href}\n\nQuestions? Just reply to this email.`;
  const id = await send(to, `${champ} is live on your page`, layout(title, body, "Open my page", href), text);
  return { sent: id };
}

async function invite(inviteId: string) {
  const [v] = await db(`page_invites?id=eq.${inviteId}&select=email,token,invited_by,profiles(display_name)`);
  if (!v) return { skipped: "no invite" };
  let who = "Someone";
  if (v.invited_by) {
    const r = await fetch(`${SB}/auth/v1/admin/users/${v.invited_by}`, { headers: { apikey: SRK, Authorization: `Bearer ${SRK}` } });
    if (r.ok) { const u = await r.json(), md = u.user_metadata || {}; who = [md.first_name, md.last_name].filter(Boolean).join(" ").trim() || u.email || who; }
  }
  const page = v.profiles?.display_name || "a page";
  const href = `${SITE}/app.html?invite=${v.token}`;
  const title = `${esc(who)} invited you to edit ${esc(page)}`;
  const body = `<p style="margin:0 0 12px">You've been invited to edit <b style="color:#fff">${esc(page)}</b> on whatsthelink: races, schedules, photos and links.</p>
<p style="margin:0 0 12px">No account yet? You'll create one for free with this email address (${esc(v.email)}). Already have one? Just sign in.</p>
<p style="margin:0">This invite works for 14 days.</p>`;
  const text = `${who} invited you to edit ${page} on whatsthelink.\n\nAccept the invite: ${href}\n\nNo account yet? You'll create one for free with this email address (${v.email}). This invite works for 14 days.`;
  const id = await send(v.email, `${who} invited you to edit ${page} on whatsthelink`, layout(title, body, "Accept invite", href), text);
  return { sent: id };
}

Deno.serve(async req => {
  try {
    if (req.method !== "POST") return json({ error: "POST only" }, 405);
    const cron = req.headers.get("x-cron-secret");
    if (!cron || cron !== (await secret("cron"))) return json({ error: "bad secret" }, 403);
    const b = await req.json();
    if (b.action === "championship_live") return json(await championshipLive(b.request_id));
    if (b.action === "invite") return json(await invite(b.invite_id));
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
