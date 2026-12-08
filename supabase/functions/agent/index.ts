// whatsthelink research agents. Six agents, each with one job:
//   calendar (dates and circuits, this year and next) · logo · schedule (one race at a time) · where to watch · checker (rereads the source, attaches proof) · cars (entry list + specs)
// POST { action: "discover", series_id }  -> calendar agent, then logo, where to watch and the checker; files proposals
// POST { action: "check_event", event_id } -> schedule agent (+ where to watch in race week) and the checker; files proposals
// POST { action: "class_format", series_id } -> class structure: the classes and whether they share sessions, read on past timetables / results
// POST { action: "cars", series_id }      -> cars agent: the cars on the official entry list, new ones with their specs; files a proposal
// POST { action: "links", series_id }     -> the championship's official stream + list of TV broadcasters; files a proposal
// POST { action: "logo", series_id }      -> logo candidates from the official homepage (no AI; the admin page picks with AI)
// POST { action: "prompts" }               -> the instructions for each task, for the admin Agent page
// POST { action: "test_cases" }            -> loads the answer key (agent-tests/answer_key.json) into the database
// POST { action: "test_run", case_id }     -> runs one test case without filing anything, and scores it
// POST { action: "tick" } + x-cron-secret      -> called by pg_cron every 15 min: starts the checks that are due
// POST { action: "links" | "check_event" | "classes", … } + x-cron-secret -> the same check as the admin's button, started from the database
// Scheduled checks (monthly / daily) first compare the official pages with last time and skip the AI if unchanged.
// Callers: signed-in admins (from the admin page) or the service role (scheduled checks).
// The agent never publishes: everything fans see goes through the Review queue.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SB = Deno.env.get("SUPABASE_URL")!;
const SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const AKEY = Deno.env.get("ANTHROPIC_API_KEY") || "";
// Haiku 5.5 does the reading (about 20x cheaper); Sonnet 5.5 steps in only if Haiku's answer can't be used.
// Everything still goes through human review before fans see it.
const FAST = "claude-haiku-5-5", STRONG = "claude-sonnet-5-5";
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// ---------- database (service role) ----------
const H = { apikey: SRK, Authorization: `Bearer ${SRK}`, "Content-Type": "application/json" };
async function db(path: string, opt: RequestInit = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...opt, headers: { ...H, Prefer: "return=representation", ...(opt.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`db ${r.status}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
}
const ins = (t: string, row: unknown) => db(t, { method: "POST", body: JSON.stringify(row) });
const patch = (t: string, q: string, row: unknown) => db(`${t}?${q}`, { method: "PATCH", body: JSON.stringify(row) });

async function isAdmin(token: string) {
  if (token === SRK) return true;
  const r = await fetch(`${SB}/rest/v1/rpc/am_i_admin`, { method: "POST", headers: { apikey: Deno.env.get("SUPABASE_ANON_KEY")!, Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: "{}" });
  return r.ok && (await r.json()) === true;
}

// ---------- Claude with web search + web fetch ----------
type Trace = { searches: string[]; opened: string[]; answer?: unknown };
const addTrace = (a: Trace, b: Trace) => { a.searches.push(...b.searches); a.opened.push(...b.opened); return a; };
type Usage = { input: number; output: number; searches: number; fetches: number; cost_usd: number; model?: string };
// Prices per million tokens. Haiku 5.5: $0.10 / $0.50 when a request's prompt is up to 100k tokens, $0.50 / $2.50 above.
// Sonnet 5.5: $2 / $10. Web search: $10 per 1,000 searches. Web fetch: no extra charge.
function priceOf(model: string, inp: number, out: number) {
  if (model === FAST) return inp > 100000 ? inp * 0.5 / 1e6 + out * 2.5 / 1e6 : inp * 0.1 / 1e6 + out * 0.5 / 1e6;
  return inp * 2 / 1e6 + out * 10 / 1e6;
}
const newUsage = (): Usage => ({ input: 0, output: 0, searches: 0, fetches: 0, cost_usd: 0 });
function addUsage(a: Usage, b: Usage) { a.input += b.input; a.output += b.output; a.searches += b.searches; a.fetches += b.fetches; a.cost_usd = Math.round((a.cost_usd + b.cost_usd) * 10000) / 10000; a.model = a.model ? `${a.model} + ${b.model}` : b.model; return a; }
// Ask with Haiku first; if the answer isn't usable JSON, ask Sonnet once.
async function ask(system: string, user: string, maxFetch = 8, models = [FAST, STRONG], maxSearch = 4) {
  const total = newUsage(), trace: Trace = { searches: [], opened: [] };
  let last = "";
  for (const model of models) {
    try {
      const r = await claude(model, system, user, maxFetch, maxSearch);
      addUsage(total, r.usage); addTrace(trace, r.trace);
      return { out: parseJson(r.text), usage: total, trace };
    } catch (e) { last = String((e as Error).message || e); /* try the stronger model */ }
  }
  throw new Error(last || "The AI's answer couldn't be read");
}
async function claude(model: string, system: string, user: string, maxFetch: number, maxSearch = 4) {
  const tools: any[] = [
    { type: "web_search_20250305", name: "web_search", max_uses: maxSearch },
    // smaller page extracts keep each request short (and under Haiku's 100k price step)
    { type: "web_fetch_20250910", name: "web_fetch", max_uses: maxFetch, max_content_tokens: 15000 },
  ];
  const messages: any[] = [{ role: "user", content: user }];
  const usage = newUsage(); usage.model = model;
  const trace: Trace = { searches: [], opened: [] };
  let text = "";
  for (let i = 0; i < 8; i++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": AKEY, "anthropic-version": "2023-06-01", "anthropic-beta": "web-fetch-2025-09-10", "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 16000, system, messages, tools }),
    });
    // read the answer as text first: an empty or non-JSON reply (overloaded, gateway error) gets a clear error, not "Unexpected end of JSON input"
    const raw = await r.text();
    let j: any = null; try { j = JSON.parse(raw); } catch (_) { throw new Error(`AI ${r.status}: ${raw.slice(0, 200) || "empty answer"}`); }
    if (!r.ok) throw new Error(`AI ${r.status}: ${j?.error?.message || JSON.stringify(j).slice(0, 200)}`);
    const inp = (j.usage?.input_tokens || 0) + (j.usage?.cache_read_input_tokens || 0) + (j.usage?.cache_creation_input_tokens || 0), outp = j.usage?.output_tokens || 0;
    usage.input += inp; usage.output += outp; usage.cost_usd += priceOf(model, inp, outp);
    const se = j.usage?.server_tool_use?.web_search_requests || 0;
    usage.searches += se; usage.cost_usd += se * 0.01;
    usage.fetches += j.usage?.server_tool_use?.web_fetch_requests || 0;
    for (const b of j.content || []) if (b.type === "server_tool_use") {
      if (b.name === "web_search" && b.input?.query) trace.searches.push(String(b.input.query));
      if (b.name === "web_fetch" && b.input?.url) trace.opened.push(String(b.input.url));
    }
    messages.push({ role: "assistant", content: j.content });
    if (j.stop_reason === "pause_turn") continue;
    // the AI asked for a tool we don't give it (only web search and page opening exist here): say so and let it go on
    const asked = (j.content || []).filter((b: any) => b.type === "tool_use");
    if (j.stop_reason === "tool_use" && asked.length) {
      trace.searches.push(`(asked for unavailable tool: ${asked.map((b: any) => b.name).join(", ")})`);
      messages.push({ role: "user", content: asked.map((b: any) => ({ type: "tool_result", tool_use_id: b.id, is_error: true, content: "This tool isn't available. Use web_search and web_fetch only, then give your final answer in the JSON format asked." })) });
      continue;
    }
    text = (j.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("\n");
    if (!text.trim()) throw new Error(`AI gave no answer (stop: ${j.stop_reason}${j.stop_details ? " " + JSON.stringify(j.stop_details).slice(0, 160) : ""}; parts: ${(j.content || []).map((b: any) => b.type).join(",") || "none"})`);
    break;
  }
  usage.cost_usd = Math.round(usage.cost_usd * 10000) / 10000;
  return { text, usage, trace };
}
function parseJson(text: string) {
  const m = text.match(/```json\s*([\s\S]*?)```/) || text.match(/<json>([\s\S]*?)<\/json>/);
  const raw = m ? m[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  if (!raw.trim()) throw new Error(`The AI answered without the expected data: ${text.slice(0, 160) || "(empty)"}`);
  return JSON.parse(raw);
}
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const okDate = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const norm = (s: string) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

// ---------- time zones: official sites often show times in UTC or in the visitor's zone; we store circuit local time ----------
function tzOffset(ms: number, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - ms;
}
function wallToUtc(wall: string, tz: string) {
  const [d, t] = wall.split(" "); const [y, mo, da] = d.split("-").map(Number); const [h, mi] = t.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, da, h, mi);
  let ms = guess - tzOffset(guess, tz);
  ms = guess - tzOffset(ms, tz);
  return ms;
}
function utcToWall(ms: number, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${String(+p.hour % 24).padStart(2, "0")}:${p.minute}`;
}
const validTz = (tz: string) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } };
// the page's zone as the AI reported it -> an IANA zone ("local" = the circuit's own zone)
function pageZone(z: any, circuitTz: string) {
  const v = String(z || "local").trim();
  if (!v || /^local|track|circuit/i.test(v)) return circuitTz;
  if (/^(utc|gmt|z)$/i.test(v) || /^(utc|gmt)\s*[+±]?\s*0?0?(:00)?$/i.test(v)) return "UTC";
  const off = v.match(/^(?:utc|gmt)\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?$/i);
  if (off && !off[3]) return `Etc/GMT${off[1] === "+" ? "-" : "+"}${+off[2]}`;
  return validTz(v) ? v : circuitTz;
}
// "UTC" is only believed when the page itself says so (a GMT/UTC label or a my-time/track-time switch, seen in the
// AI's quote AND in the page's code when we can read it); otherwise the times are kept as shown (local), flagged to check.
const ZONE_WORDS = /\b(gmt|utc)\b|my time|your time|track time|local time|heure locale|ora locale|hora local|ortszeit/i;
async function zoneBacked(label: unknown, url: unknown) {
  if (!ZONE_WORDS.test(String(label || ""))) return false;
  if (typeof url !== "string" || !/^https?:/.test(url) || /\.pdf(\?|$)/i.test(url)) return true;
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(12000) });
    if (!r.ok || !(r.headers.get("content-type") || "").includes("html")) return true;
    return ZONE_WORDS.test((await r.text()).slice(0, 1_500_000));
  } catch (_) { return true; }
}
// Many official pages also carry the exact times for programs (e.g. "2027-01-15T10:10:00+01:00" or "...T11:00:00Z").
// Those timestamps say the time zone for sure: they decide between "as shown" and "converted".
async function pageStamps(url: unknown, ctz: string, start: string, end: string) {
  const set = new Set<string>();
  if (typeof url !== "string" || !/^https?:/.test(url) || /\.pdf(\?|$)/i.test(url) || !validTz(ctz)) return set;
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(12000) });
    if (!r.ok) return set;
    const html = (await r.text()).slice(0, 3_000_000);
    const lo = new Date(start + "T00:00:00Z").getTime() - 2 * 864e5, hi = new Date(end + "T23:59:00Z").getTime() + 2 * 864e5;
    for (const m of html.matchAll(/(20\d\d-\d\d-\d\dT\d\d:\d\d)(?::\d\d(?:\.\d+)?)?(Z|[+-]\d\d:?\d\d)/g)) {
      const ms = Date.parse(m[1] + ":00" + (m[2] === "Z" ? "Z" : m[2].replace(/^([+-]\d\d)(\d\d)$/, "$1:$2")));
      if (ms >= lo && ms <= hi) set.add(utcToWall(ms, ctz));
    }
  } catch (_) { /* page unreadable */ }
  return set;
}
function toCircuitTime(list: any[], zone: string, circuitTz: string) {
  if (!circuitTz || !validTz(circuitTz) || zone === circuitTz) return list;
  return (list || []).map((x: any) => x && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(x.local_start || "") ? { ...x, local_start: utcToWall(wallToUtc(x.local_start, zone), circuitTz), ...(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(x.local_end || "") ? { local_end: utcToWall(wallToUtc(x.local_end, zone), circuitTz) } : {}) } : x);
}

// race names: no championship name, year, round number ("4 Hours of Jerez", not "4 Hours of Jerez by ALMS 2027")
const reEsc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function cleanName(name: string, series: any) {
  const orig = String(name || "").trim();
  let n = orig;
  const names = [series.name, series.short_name, String(series.name || "").replace(/^FIA\s+/i, "")].filter((x: string) => x && x.length > 1).sort((a: string, b: string) => b.length - a.length);
  for (const x of names) n = n.replace(new RegExp(`\\s*\\(?\\s*(?:by\\s+)?\\b${reEsc(x)}\\b(?:\\s+round\\s+\\d+)?\\s*\\)?\\s*[-–—:]?\\s*`, "ig"), " ");
  // a sponsor tagged on the end goes ("Chevrolet Detroit Grand Prix presented by Lear" -> "Chevrolet Detroit Grand Prix")
  n = n.replace(/\s*[-–—,]?\s*\b(?:presented|powered)\s+by\b.*$/i, " ");
  n = n.replace(/\(\s*round\s*\d+\s*\)/ig, " ").replace(/\b(19|20)\d{2}\b/g, " ").replace(/^\s*(?:R|Rd|Round)\s*\d+\s*[-–—:]\s*/i, "")
    .replace(/\(\s*\)/g, " ").replace(/^\s*[-–—:]\s*|\s*[-–—:]\s*$/g, "").replace(/\s{2,}/g, " ").trim();
  return n.length >= 3 ? n : orig;
}

const TYPES = ["practice", "qualifying", "race", "warmup", "shakedown", "stage", "power_stage", "other"];
// one name per session kind, whatever wording the official page uses ("First Practice Session" -> "Practice 1")
const ORD: Record<string, string> = { first: "1", second: "2", third: "3", fourth: "4", "1st": "1", "2nd": "2", "3rd": "3", "4th": "4" };
function normLabel(label: string) {
  let l = String(label || "").replace(/\s+/g, " ").trim();
  l = l.replace(/\s*\((?:[^)]*\b(?:laps?|mins?|minutes?|hours?|h)\b[^)]*)\)\s*/ig, " ").replace(/\bsession\b/ig, " ").replace(/\s+/g, " ").trim();
  let m = l.match(/^(first|second|third|fourth|1st|2nd|3rd|4th)\s+(?:free\s+)?practice$/i); if (m) return `Practice ${ORD[m[1].toLowerCase()]}`;
  m = l.match(/^(?:free\s+practice|practice|fp)\s*(\d)$/i); if (m) return `Practice ${m[1]}`;
  if (/^free practice$/i.test(l)) return "Practice";
  if (/^grand prix$/i.test(l)) return "Race";
  m = l.match(/^(first|second|third|1st|2nd|3rd)\s+qualifying$/i); if (m) return `Qualifying ${ORD[m[1].toLowerCase()]}`;
  // rally stages: "SS 3 - Esclangon" / "SS3: Esclangon" -> "SS3 Esclangon"
  m = l.match(/^SS\s*(\d+)\s*[-–—:]?\s*(.*)$/i); if (m) return `SS${m[1]}${m[2] ? " " + m[2] : ""}`;
  return l.replace(/^\w/, c => c.toUpperCase());
}
// rookie / women's / overall labels: standings inside the same race, never a class
const TROPHY = /\brookies?\b|\bwom[ae]n\b|\bladies\b|^(absolute|overall|general|r)$|\(overall\)/i;
// ---------- classes: a session's class, in the championship's official names ----------
const FORMAT_WORDS: Record<string, string> = {
  shared: "the classes share practice and races; some sessions may be for one class only (e.g. qualifying per class)",
  separate: "each class has its own practice, qualifying and races (e.g. karting categories)",
};
function classLine(series: any) {
  const cls: string[] = series.classes || [];
  if (cls.length < 2) return `If the timetable splits sessions by class or category, put the class name in "category" exactly as the timetable writes it; otherwise null.\n`;
  return `This championship's classes: ${cls.join(", ")}${FORMAT_WORDS[series.class_format] ? ` (${FORMAT_WORDS[series.class_format]})` : ""}.
For EVERY session, set "category" to the class it is for, using exactly these names (several separated by commas if a session is for several classes, e.g. "${cls.slice(0, 2).join(", ")}"); null only when the session is for every class. List the sessions of every class.
In "complete_classes", list the classes whose timetable is fully published (every session with a real time), even when other classes' timetables are still missing; "complete" is true only when every class is complete.\n`;
}
// "OK-Junior" stays as written unless it matches an official class; "lmp2,  LMP3" -> "LMP2, LMP3"
function fixCategory(cat: unknown, classes: string[] | null) {
  const raw = String(cat ?? "").trim();
  if (!raw || /^(all|null|none|-)$/i.test(raw)) return null;
  if (!(classes || []).length) return raw.slice(0, 60);
  const k = (x: string) => x.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const whole = classes!.find(c => k(c) === k(raw));
  if (whole) return whole;
  const parts = raw.split(/\s*(?:,|\/|&|\+|;|\band\b)\s*/i).filter(Boolean);
  const hits = parts.map(p => classes!.find(c => k(c) === k(p)));
  return hits.every(Boolean) ? [...new Set(hits as string[])].join(", ") : raw.slice(0, 60);
}
// what one timetable says about the classes: how many sessions are for one class only, and which classes appear
function classShape(sessions: any[]) {
  const seen = new Set<string>();
  let specific = 0;
  for (const x of sessions) { if (!x.category) continue; specific++; String(x.category).split(/\s*,\s*/).forEach(c => c && seen.add(c)); }
  const total = sessions.length;
  const guess = seen.size >= 2 ? (specific / Math.max(total, 1) >= 0.75 ? "separate" : "shared") : "none";
  return { total, specific, classes: [...seen], guess };
}

const DEF_MIN: Record<string, number> = { practice: 60, qualifying: 60, race: 60, warmup: 20, shakedown: 180, stage: 60, power_stage: 60, other: 60 };
function cleanSessions(list: any[], start: string, end: string) {
  const lo = new Date(start + "T00:00:00Z").getTime() - 2 * 864e5, hi = new Date(end + "T23:59:00Z").getTime() + 864e5;
  const ms = (w: string) => new Date(w.replace(" ", "T") + ":00Z").getTime();
  return (list || []).filter((x: any) => x && x.label && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(x.local_start || "") && (() => { const t = ms(x.local_start); return t >= lo && t <= hi; })())
    .map((x: any) => {
      const type = TYPES.includes(x.type) ? x.type : "other";
      // the end time shown on the timetable wins; otherwise the stated length; otherwise a typical length, flagged
      let dur = 0, est = false;
      if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(x.local_end || "")) dur = Math.round((ms(x.local_end) - ms(x.local_start)) / 60000);
      if (!(dur > 0 && dur <= 1800) && +x.duration_min > 0) { dur = Math.round(+x.duration_min); if (x.length_shown === false) est = true; }
      let def = false;
      if (!(dur > 0 && dur <= 1800)) { dur = DEF_MIN[type]; est = true; def = true; }
      const km = +x.km > 0 && +x.km < 200 ? Math.round(+x.km * 100) / 100 : null;
      return { label: normLabel(x.label), type, local_start: x.local_start, duration_min: dur, ...(est ? { end_estimated: true } : {}), ...(def ? { _def: true } : {}), category: x.category || null, ...(km ? { km } : {}) };
    });
}
// "TBC" on the visible timetable means it isn't published, even if the page's hidden data has placeholder times
const isTbc = (t: unknown) => /\bTB[CDA]\b|to be (?:confirmed|announced|defined)/i.test(String(t || ""));

// ---------- logo: try the AI's candidates, then logos found in the official homepage's HTML ----------
function b64(buf: Uint8Array) { let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000)); return btoa(s); }
function abs(u: string, base: string) { try { return new URL(u.trim().replace(/&amp;/g, "&"), base).href; } catch { return ""; } }
type LogoCand = { url?: string; svg?: string; where: string };
// logo candidates in a page's code. The logo is almost always the first link to the homepage, in the header:
// those come first ("home"), then the header's images ("header"), then the rest of the page ("page")
function logoCandidatesFromMarkup(html: string, base: string): LogoCand[] {
  const out: LogoCand[] = [];
  html = html.slice(0, 1_500_000);
  let root: URL | null = null; try { root = new URL(base); } catch (_) { /* bad address */ }
  const isHome = (href: string) => { try { const u = new URL(href.replace(/&amp;/g, "&"), base); return !!root && u.hostname.replace(/^www\./, "") === root.hostname.replace(/^www\./, "") && /^\/?(?:[a-z]{2}(?:-[a-z]{2})?\/?)?(?:index\.\w+)?$/i.test(u.pathname); } catch { return false; } };
  const imgsIn = (chunk: string, where: string) => {
    for (const tag of chunk.match(/<img\b[^>]*>/gi) || []) {
      const src = (tag.match(/\bsrc=["']([^"']+)["']/i) || tag.match(/\bdata-src=["']([^"']+)["']/i) || [])[1]
        || ((tag.match(/\bsrcset=["']([^"']+)["']/i) || [])[1] || "").split(",").pop()?.trim().split(/\s+/)[0];
      if (src && !src.startsWith("data:")) out.push({ url: abs(src, base), where });
    }
    for (const m of chunk.matchAll(/<svg\b[\s\S]*?<\/svg>/gi)) if (m[0].length > 400) out.push({ svg: m[0], where });
  };
  // 1. the first links to the homepage that hold a picture
  let homes = 0;
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"']*)["'][^>]*>([\s\S]{0,20000}?)<\/a>/gi)) {
    if (homes >= 2) break;
    if (!isHome(m[1]) || !/<img|<svg/i.test(m[2])) continue;
    homes++; imgsIn(m[2], "home");
  }
  // 2. the header
  const header = (html.match(/<header[\s\S]*?<\/header>/i) || [""])[0];
  for (const tag of header.match(/<img\b[^>]*>/gi) || []) { const src = (tag.match(/\bsrc=["']([^"']+)["']/i) || [])[1]; if (src && !src.startsWith("data:")) out.push({ url: abs(src, base), where: "header" }); }
  // 3. anything named "logo" elsewhere, the site icons and the share picture
  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    if (!/logo/i.test(tag)) continue;
    const src = (tag.match(/\bsrc=["']([^"']+)["']/i) || tag.match(/\bdata-src=["']([^"']+)["']/i) || [])[1];
    if (src && !src.startsWith("data:")) out.push({ url: abs(src, base), where: "page" });
  }
  for (const m of html.matchAll(/<svg\b[^>]*logo[^>]*>[\s\S]*?<\/svg>/gi)) out.push({ svg: m[0], where: "page" });
  for (const m of html.matchAll(/<link\b[^>]*rel=["'](?:apple-touch-icon|icon)["'][^>]*>/gi)) { const h = (m[0].match(/href=["']([^"']+)["']/i) || [])[1]; if (h && /\.(svg|png)/i.test(h)) out.push({ url: abs(h, base), where: "page" }); }
  const og = (html.match(/<meta\b[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) || [])[1]; if (og) out.push({ url: abs(og, base), where: "page" });
  return out.filter(x => x.svg || x.url).slice(0, 24);
}
async function logoCandidatesFromHtml(site: string): Promise<LogoCand[]> {
  try {
    const r = await fetch(site, { headers: { "User-Agent": UA, "Accept": "text/html" }, redirect: "follow", signal: AbortSignal.timeout(15000) });
    if (!r.ok) return [];
    return logoCandidatesFromMarkup(await r.text(), r.url || site);
  } catch (_) { return []; }
}
// a real browser (Cloudflare Browser Run): the page as a visitor sees it, after its JavaScript has run.
// Off until the CF_ACCOUNT_ID and CF_BROWSER_TOKEN secrets are set; the free plan gives 10 minutes a day.
const CF_ACC = Deno.env.get("CF_ACCOUNT_ID") || "", CF_TOK = Deno.env.get("CF_BROWSER_TOKEN") || "";
async function cfBrowser(kind: "content" | "screenshot", url: string): Promise<string | null> {
  if (!CF_ACC || !CF_TOK) return null;
  const body: any = { url, gotoOptions: { waitUntil: "networkidle2", timeout: 30000 }, viewport: { width: 1280, height: 800 } };
  if (kind === "screenshot") body.screenshotOptions = { type: "jpeg", quality: 70 };
  for (const path of ["browser-run", "browser-rendering"]) {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACC}/${path}/${kind}`, { method: "POST", headers: { Authorization: `Bearer ${CF_TOK}`, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(50000) });
      if (r.status === 404) continue;
      if (!r.ok) return null;
      if (kind === "content") { const t = await r.text(); try { const j = JSON.parse(t); return typeof j.result === "string" ? j.result : null; } catch { return t; } }
      const buf = new Uint8Array(await r.arrayBuffer());
      return buf.length > 2000 ? b64(buf) : null;
    } catch (_) { return null; }
  }
  return null;
}
async function storeLogos(slug: string, cands: { url?: string; svg?: string }[], max = 5) {
  const out: string[] = [], seen = new Set<string>();
  for (const c of cands) {
    if (out.length >= max) break;
    if (c.url) { if (seen.has(c.url)) continue; seen.add(c.url); }
    try {
      let body: ArrayBuffer | string, type: string;
      if (c.svg) {
        if (c.svg.length < 200) continue;
        body = c.svg.includes("xmlns=") ? c.svg : c.svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'); type = "image/svg+xml";
      } else {
        const img = await fetch(c.url!, { headers: { "User-Agent": UA, "Accept": "image/*,*/*" }, redirect: "follow" });
        if (!img.ok) continue;
        type = (img.headers.get("content-type") || "").split(";")[0];
        const ext = (c.url!.split("?")[0].match(/\.(svg|png|webp|jpe?g)$/i) || [])[1]?.toLowerCase();
        if (!type.startsWith("image/")) type = ext === "svg" ? "image/svg+xml" : ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext ? "image/jpeg" : "";
        if (!type) continue;
        body = await img.arrayBuffer();
        if (body.byteLength < 300) continue;
      }
      const ext = type.includes("svg") ? "svg" : type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
      const path = `series/${slug}-agent-${Date.now()}-${out.length}.${ext}`;
      const up = await fetch(`${SB}/storage/v1/object/media/${path}`, { method: "POST", headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, "Content-Type": type, "x-upsert": "true" }, body });
      if (up.ok) out.push(`${SB}/storage/v1/object/public/media/${path}`);
    } catch (_) { /* next candidate */ }
  }
  return out;
}

// ---------- page fingerprints: skip the AI when the official pages haven't changed ----------
async function sha(buf: ArrayBuffer | Uint8Array) { const d = await crypto.subtle.digest("SHA-256", buf); return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join(""); }
async function fingerprint(urls: string[]) {
  const out: { url: string; hash: string | null }[] = [];
  for (const url of [...new Set(urls.filter(u => typeof u === "string" && /^https?:/.test(u)))].slice(0, 4)) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(12000) });
      if (!r.ok) { out.push({ url, hash: null }); continue; }
      const type = r.headers.get("content-type") || "";
      if (!type.includes("html") && !type.includes("text")) { out.push({ url, hash: await sha(await r.arrayBuffer()) }); continue; }
      const text = (await r.text())
        .replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ")
        .replace(/\b[a-f0-9]{16,}\b/gi, "").replace(/\s+/g, " ").trim();
      out.push({ url, hash: await sha(new TextEncoder().encode(text)) });
    } catch (_) { out.push({ url, hash: null }); }
  }
  return out;
}
// ---------- where a finding comes from, and what was rejected before ----------
// a site's main domain (motogp.com for www.motogp.com/es/news/…)
const rootHost = (u: unknown) => { try { const h = new URL(String(u)).hostname.replace(/^www\./, "").toLowerCase(); const p = h.split("."); return p.length > 2 && p[p.length - 2].length <= 3 ? p.slice(-3).join(".") : p.slice(-2).join("."); } catch (_) { return ""; } };
// the championship's own sites: its website and the official pages we know for it
const officialHosts = (series: any, src: any) => new Set([series?.website_url, src?.tt_url, ...((src?.urls || []).map((u: any) => u.url))].map(rootHost).filter(Boolean));
// what a timetable source is, shown on the review card: an official timetable is trusted, a news article or another site is not
function sourceInfo(out: any, series: any, src: any) {
  // a news page is an article whatever the AI says; a PDF or a race's event page (with its schedule) is a timetable
  const url = String(out?.source_url || "");
  const pdf = /\.pdf(\?|$)/i.test(url);
  const news = !pdf && /\/(news|article|articles|actualites?|actus?|noticias|notizie|nachrichten|press|press-releases?|communiques?|blog|stories|story)(\/|$|-)/i.test(url);
  const kind = news ? "article" : pdf ? "timetable" : out?.source_kind === "article" ? "article" : "timetable";
  const official = officialHosts(series, src).has(rootHost(out?.source_url));
  const publisher = String(out?.publisher || "").toLowerCase();
  const officialBody = official || ["championship", "organiser", "circuit", "timing_provider"].includes(publisher);
  const trusted = kind === "timetable" && officialBody;
  const label = trusted ? (official || publisher === "championship" ? "Official timetable" : `Official timetable (${publisher.replace("_", " ")})`)
    : kind === "article" && officialBody ? "Official site · news article" : kind === "article" ? "News article · other site" : "Timetable · other site";
  return { kind, official: officialBody, publisher: publisher || null, trusted, label };
}
// proposals already made (rejected, or still waiting) for this race or championship: never propose the same thing twice
async function earlier(kind: string, filter: string) {
  return await db(`proposals?${filter}&kind=eq.${kind}&status=in.(rejected,pending)&select=status,payload&order=created_at.desc&limit=30`).catch(() => []) || [];
}
// a found link, checked on the page itself: it must really be what we say it is (quote kept as evidence)
// live timing pages are apps (little or no text, empty between sessions), so they can't be checked by quoting the page.
// Accepted instead when the page opens and it is official: on the championship's own domain or a known timing provider,
// or its address says it's live timing. Results archives are refused.
const TIMING_HOSTS = /(^|\.)(alkamelsystems\.com|alkamelcloud\.com|tsl-timing\.com|apex-timing\.com|natsoft\.com\.au|speedhive\.mylaps\.com|mylaps\.com|raceresult\.com|getraceresults\.com|wige-livetiming\.de|plus\.fiawec\.com|its-live\.net|[a-z0-9-]*timing[a-z0-9-]*\.[a-z.]+|livetiming\.[a-z.]+|timing\.[a-z0-9-]+\.[a-z.]+)$/i;
const baseDomain = (h: string) => h.split(".").slice(-2).join(".");
// live timing links found in the championship's own menu (a "Live timing" button on the official site): official by origin
const MENU_OK = new Set<string>();
async function menuTiming(series: any) {
  const site = series.website_url; if (!okUrl(site)) return [] as string[];
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
    const r = await fetch(site, { redirect: "follow", signal: ctl.signal, headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36", "accept-language": "en" } }); clearTimeout(t);
    if (r.status >= 400) return [];
    const html = await r.text(), base = r.url || site, out: string[] = [];
    for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]{0,400}?)<\/a>/gi)) {
      const text = m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), href = m[1];
      if (!/live\s*-?\s*timing|livetiming|timing\s*live|chronos?\s*live|cronometraggio|live\s*-?\s*zeitnahme/i.test(text + " " + href)) continue;
      if (/result|archive|classific|standings/i.test(text + " " + href)) continue;
      let u: string; try { u = new URL(href.replace(/&amp;/g, "&"), base).toString(); } catch { continue; }
      if (/^https?:/.test(u) && !out.includes(u)) out.push(u);
    }
    return out.slice(0, 6);
  } catch { return []; }
}
// approved live timing links of other championships: examples of what a real live timing page looks like
async function timingExamples(series: any) {
  const rows: any[] = await db(`series?timing_url=not.is.null&id=neq.${series.id}&select=name,timing_url&order=name&limit=20`).catch(() => []) || [];
  return rows.map(r => `${r.name}: ${r.timing_url}`).join("\n");
}
// the live timing agent: first the official site's own "Live timing" button (free), then the AI search with examples
async function findTiming(series: any, src: any) {
  const menu = await menuTiming(series);
  for (const u of menu) { MENU_OK.add(u); if (await timingOk(u, series)) return { out: { timing_url: u }, usage: null as any, trace: { menu, picked: u } as any }; }
  const ex = await timingExamples(series);
  const extra = `${menu.length ? `\nLinks called "live timing" on the official site (none of them worked, check why before using one): ${menu.join(", ")}` : ""}${ex ? `\nApproved live timing links of other championships, to show what a real live timing page looks like (same kind of page, often the same providers):\n${ex}` : ""}`;
  const r = await ask(SYS(), linksPrompt(series, src, "timing").replace("\nJSON schema:", extra + "\nJSON schema:"), 5);
  return { out: r.out, usage: r.usage, trace: { ...r.trace, menu } as any };
}
async function timingOk(url: string, series: any) {
  if (!okUrl(url)) return false;
  const h = host(url), site = host(series.website_url || "");
  if (/\/results?\b|archive|classification/i.test(new URL(url).pathname) && !/live/i.test(url)) return false;
  // a timing provider's site, or the championship's own site with "timing" in the address (a "watch live" or home page is not live timing)
  const official = MENU_OK.has(url) || TIMING_HOSTS.test(h) || (!!site && baseDomain(h) === baseDomain(site) && /timing|chrono/i.test(url));
  if (TIMING_HOSTS.test(h) && /getraceresults|speedhive|mylaps|raceresult/i.test(h) && site && !url.toLowerCase().includes(baseDomain(site).split(".")[0].slice(0, 5)) && !/(f4|gt|kart|wsk|series|cup|champ)/i.test(new URL(url).pathname)) return false;   // a shared timing site: the page must be this championship's
  if (!official) return false;
  // results sites are often called "timing": Al Kamel's <championship>.alkamelsystems.com only publishes results (live timing is livetiming*.alkamelsystems.com)
  if (/alkamel(systems|cloud)\.com$/i.test(h) && !/^livetiming/i.test(h)) return false;
  if (/(^|\.)results?\.|results/i.test(h)) return false;
  return await pageAlive(url);
}
// opens the page for real, like a fan would: an error page, a redirect to the home page or a back-office address is never a link
async function pageAlive(url: string) {
  try {
    const u = new URL(url);
    if (/^(admin|cms|backoffice|staging|dev|preview)\./i.test(u.hostname)) return false;
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
    const r = await fetch(url, { redirect: "follow", signal: ctl.signal, headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36", "accept-language": "en" } }); clearTimeout(t);
    if (r.status === 403 || r.status === 429) return true;   // some sites block bots but open fine in a browser
    if (r.status >= 400) return false;
    const end = new URL(r.url || url);
    if (u.pathname.replace(/\/+$/, "") && !end.pathname.replace(/\/+$/, "") && !u.search) return false;   // sent back to the home page
    if (/(^|\/)(404|not-?found|error)(\/|$|\.)/i.test(end.pathname)) return false;
    const head = (await r.text()).slice(0, 60000);
    const title = (head.match(/<title[^>]*>([^<]*)/i) || [])[1] || "", h1 = ((head.match(/<h1[^>]*>([\s\S]{0,200}?)<\/h1>/i) || [])[1] || "").replace(/<[^>]+>/g, " ");
    return !/\b(page not found|not found|404|error|page introuvable|seite nicht gefunden|pagina non trovata)\b/i.test(title + " " + h1);
  } catch { return false; }
}
const SOCIAL = /(^|\.)(youtube\.com|facebook\.com|twitch\.tv)$/i;
async function linkCheck(url: string, what: string) {
  if (!(await pageAlive(url))) return { ok: false, quote: null, usage: null };
  const c: any = await checkSource(url, [what], [STRONG]);
  return { ok: !!(c && c.readable && c.found), quote: c?.items?.[0]?.quote || null, usage: c?.usage || null };
}

// For scheduled checks: if the pages read last time are identical now (and that AI check is recent enough), skip the AI.
async function unchanged(filter: string, maxAgeDays: number) {
  const [last] = await db(`check_runs?${filter}&result=in.(proposal,no_change)&select=ran_at,pages&order=ran_at.desc&limit=1`);
  if (!last || Date.now() - new Date(last.ran_at).getTime() > maxAgeDays * 864e5) return null;
  const prev = (last.pages || []).filter((p: any) => p.url && p.hash);
  if (!prev.length) return null;
  const now = await fingerprint(prev.map((p: any) => p.url));
  return now.length === prev.length && now.every((p, i) => p.hash && p.hash === prev[i].hash) ? now : null;
}
const SKIPPED = "Official pages unchanged since the last check: AI not needed.";

const RULES = `You are the research agent of whatsthelink, an app that shows athletes' race calendars to their fans.
Rules:
- Use OFFICIAL sources only: the championship's or its organiser's website, the circuit's official website, and official documents (timetables, supplementary regulations, entry lists, often PDFs; official timing providers count). Never take dates or times from news sites, fan sites, forums, Wikipedia or ticket resellers, unless the task explicitly allows reliable press as a fallback (then follow its conditions; Wikipedia, fan sites and forums never count).
- Times: copy them exactly as the page shows them (format YYYY-MM-DD HH:MM, 24-hour) and do NOT convert them yourself. Instead, report which time zone the page uses in "times_zone": "local" if the page says local / track / circuit time, "UTC" if it says GMT or UTC, or the IANA zone / UTC offset it states. Many official sites show times in GMT or in the visitor's time zone when read by a program: look for labels such as "GMT", "UTC", "your time", "my time", "track time", "local time". IMPORTANT: only when the page really shows a switch such as "My time / Track time" or "Your time / Local time" are you reading the reader's time; as a program your time zone is UTC, so then write "UTC". Never assume a switch you can't see. If the page doesn't say which zone its times are in, write "unknown". Also copy, in "zone_label", the exact words on the page that tell the zone (e.g. "GMT", "Local time", "My time / Track time"), or null if there are none. Exception: an official timetable document of the event itself (e.g. the organiser's or circuit's timetable PDF) that shows no time zone is in local circuit time: write "local".
- A timetable is only published when the page shows real times. If it shows "TBC", "TBA" or "TBD", it is NOT published, even if the page's hidden data contains times (those are placeholders).
- For each session give the start and, when the timetable shows it, the end time (local_end). Use the session names as the official timetable writes them.
- For support series (e.g. F2, F3, Porsche Supercup, F1 Academy), the main event's official timetable (e.g. formula1.com, which lists every series in local time) is an official source too.
- Never guess. If something is not published on the official site, leave it out or set it to null.
- Be economical: open each page at most once, go straight to the calendar / race pages, and stop as soon as you have the answer.
- Finish with ONE fenced \`\`\`json code block that follows the requested schema, and nothing after it.`;

// extra rules written by the whatsthelink team on the Agent page, added to every task
let GUIDANCE = "";
const SYS = () => RULES + (GUIDANCE.trim() ? `\nExtra rules from the whatsthelink team (they take priority):\n${GUIDANCE.trim()}` : "");
async function loadGuidance() { try { const [g] = await db(`app_settings?key=eq.agent_guidance&select=value`); GUIDANCE = String(g?.value?.text || ""); } catch (_) { /* keep the last */ } }

// ---------- the instructions for each task (also shown on the admin Agent page) ----------
function linksPrompt(series: any, src?: any, part: "watch" | "timing" = "watch") {
  return `Championship: ${series.name}${series.short_name && series.short_name !== series.name ? ` (${series.short_name})` : ""}
Official website: ${series.website_url || "unknown"}
Today: ${new Date().toISOString().slice(0, 10)}
${src?.agent_instructions ? `Instructions from the whatsthelink team:\n${src.agent_instructions}\n` : ""}Task: ${part === "timing" ? TIMING_TASK : WATCH_TASK}
JSON schema: ${part === "timing" ? '{"timing_url": string|null}' : '{"stream_url": string|null, "stream_proof": {"quote": string, "url": string}|null, "broadcasters_url": string|null}'}`;
}
// agent 1, calendar: dates and circuits only (no logo, no timetable, no where to watch)
// the class structure agent's latest answer (waiting in Review or approved): the calendar agent and the round-by-round
// check use it as a guide, so a new championship's calendar doesn't wait for the admin's approval of its classes
async function structureHint(series: any) {
  const [p] = await db(`proposals?series_id=eq.${series.id}&kind=eq.class_format&status=in.(pending,approved)&select=payload&order=created_at.desc&limit=1`).catch(() => [null]);
  const pl = p?.payload || {};
  const classes: string[] = (series.classes || []).length ? series.classes : (Array.isArray(pl.classes) ? pl.classes : []);
  return { classes: classes.length > 1 ? classes : [], format: (series.classes || []).length ? series.class_format : pl.class_format || null, partial: Array.isArray(pl.partial) ? pl.partial : [] };
}
const partialText = (h: any) => (h?.partial || []).length ? `Classes that only race at some rounds (from the official class pages): ${h.partial.map((x: any) => `${x.class}${x.season ? ` in ${x.season}` : ""}${x.rounds?.length ? `: ${x.rounds.join(", ")}` : ""}${x.calendar_url ? ` (its calendar: ${x.calendar_url})` : ""}`).join("; ")}. This is a guide only: for each season, the classes at each round come from that season's own official calendar or announcement.\n` : "";
function discoverPrompt(series: any, src: any, year: number, hint: any = null) {
  const cls: string[] = hint?.classes || [];
  return `Championship: ${series.name}${series.short_name && series.short_name !== series.name ? ` (${series.short_name})` : ""}
Sport category: ${series.sport}
Known official website: ${series.website_url || "unknown"}
${cls.length ? `Known classes${(series.classes || []).length ? "" : " (from our class structure check)"}: ${cls.join(", ")}\n${partialText(hint)}` : ""}Today: ${new Date().toISOString().slice(0, 10)}
${src?.agent_instructions ? `Instructions from the whatsthelink team:\n${src.agent_instructions}\n` : ""}${(series.undated_rounds || []).length ? `At the last check these rounds had no exact date yet: ${(series.undated_rounds || []).map((t: any) => [t.year, t.round ? `round ${t.round}` : "", t.name || t.circuit, t.when].filter(Boolean).join(" ")).join("; ")}. Look specifically for their dates (official calendar first, then the press fallback below). Still undated: keep them in "tbc".\n` : ""}
Task: the race calendar, nothing else.
1. Find the official website of this championship. It may be published by its organiser together with other championships (e.g. a "Cup Series" running several classes): then use the organiser's calendar and keep only this championship's rounds.
2. Read the official calendar of the season in progress and of the next season (only seasons officially published). A season can run across two calendar years (e.g. from November or December ${year} to February or July ${year + 1}, like some winter endurance series): then all its rounds belong to that one season, including the ones in ${year}. Name each season the way the championship's own website does, with its year or years: "${year + 1}" for a season inside one calendar year, "${year}-${year + 1}" for a season across two (the official "${year}/${String(year + 1).slice(2)}" or "Season ${year}-${String(year + 1).slice(2)}" is written "${year}-${year + 1}"). If the official site calls it by one year only, use that year, even when the season once crossed two years. Give EVERY round of the season in progress, including the rounds already raced (today is ${new Date().toISOString().slice(0, 10)}): fans see the whole season and its results. A season that is completely over is not needed. When this year's season is over, next season's calendar is what matters: look hard for it. Next season's calendar is often announced in a news article on the official site before the calendar page changes: search for "${series.short_name || series.name} ${year + 1} calendar" and "${series.short_name || series.name} ${year}-${String(year + 1).slice(2)} calendar" too.
3. For each race weekend: round number (if one weekend holds two or more championship rounds, a "double header" e.g. Formula E rounds 6 and 7 on the same weekend: "round" is the first and "round_to" the last; otherwise "round_to" is null), the race's own name WITHOUT the championship name, the year, the round number or title sponsors (e.g. "4 Hours of Jerez", "Qatar Grand Prix"; not "4 Hours of Jerez by ALMS", "Formula 1 Qatar Airways Qatar Grand Prix 2026" or "Qatar Grand Prix (FIA Formula 2 Round 13)"; if the official name is only the championship and a round, use the name the championship's own calendar gives that round, e.g. "Spa-Francorchamps", "Mugello", "Le Castellet"; if it gives none, the circuit's usual name in racing, e.g. "Spa-Francorchamps", "Paul Ricard". Nothing else: never the municipality the circuit is in when racing doesn't call it that, e.g. not "Stavelot" for Spa or "Scarperia e San Piero" for Mugello), first and last day of the race weekend (YYYY-MM-DD), race length label if published (e.g. "4h", "24h", "2 × 30 min"), and the circuit: official circuit name, town, country, ISO 3166 two-letter country code, IANA time zone (e.g. Europe/Paris) and approximate latitude/longitude.
4. Test days, prologues and other events that are not races of this championship are not rounds: leave them out.
5. A round without a confirmed date (TBC, or only a month) goes in "tbc" with what is known. Never invent or copy a date from another championship.
6. If official sources disagree on a date, use the most recent one and say so in "doubts".
7. Official announcements often show the calendar only as a picture, which you can't read: give the address of the official page announcing the ${year + 1} calendar in "announcement_url" (we read its pictures), even if its text has no dates.
8. Fallback, only for rounds whose exact dates the official sites don't give in text: reliable motorsport press or the circuit's own official website (e.g. formula1.com, motorsport.com, autosport.com, the-race.com, racer.com, sportscar365.com, dailysportscar.com, endurance-info.com, speedweek.com). Use such a round only when at least 2 independent sources give the same race day (the last day of the weekend); the first day often differs between sources (some count practice or the Thursday): that is not a disagreement, use the earliest first day given. Then set "source": "press" and list the addresses in "sources". If the race days differ, keep the round in "tbc" with both versions in "when". Rounds read on official pages have "source": "official".
${cls.length ? `9. Classes: this championship's classes are known (above). For EVERY round, put in its "classes" the classes that race there, using exactly these names; null when every class races there. Don't assume every class goes everywhere: read the main calendar (class labels or logos per round), the official news article announcing the calendar, and the own official calendar page of each class that may only do some rounds (junior, masters, one-make cups…), and match its rounds to the main calendar. Put the same names in "classes" at the top.` : `9. Classes: only for a championship whose classes race TOGETHER, on track at the same time in the same race, when not every class races at every round (e.g. IMSA: GTP, LMP2, GTD PRO, GTD share each race; some rounds are GT only). Rookie, junior or women's trophies within the same race are NOT classes either. Separate championships that only share race weekends, each with its own races and title, are NOT classes (e.g. MotoGP, Moto2 and Moto3, WorldSBK and WorldSSP, IMSA and Michelin Pilot Challenge, F1 and F2): then "classes" is []. When it applies, list the classes in "classes" with their official short names${(series.classes || []).length ? " (use the known classes' names)" : ""}. Otherwise "classes" is []. (Which class races where is checked separately: don't research it.)`}
10. If you find NO race still to come (this year's season is over and next season's calendar has none for this championship), find out why from the organiser's official news: was it renamed, replaced by another series (give that series' exact official name), merged, cancelled, paused for a year, or simply not announced yet? Put the answer in "series_status" with the official page that says it. If races are coming, "series_status" is null.
JSON schema:
{"website_url": string|null, "calendar_url": string|null, "announcement_url": string|null, "classes": [string],
 "seasons": [{"label": "YYYY" or "YYYY-YYYY", "events": [{"round": number|null, "round_to": number|null, "name": string, "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD", "duration_label": string|null, "source": "official"|"press", "sources": [string],${cls.length ? ` "classes": [string]|null,` : ""}
   "circuit": {"name": string, "city": string|null, "country": string, "country_code": string|null, "timezone": string, "lat": number|null, "lng": number|null}}]}],
 "tbc": [{"year": number (the season's last year), "round": number|null, "name": string|null, "circuit": string|null, "when": string|null}],
 "series_status": {"status": "renamed"|"replaced"|"merged"|"cancelled"|"paused"|"not_announced", "new_name": string|null, "url": string|null, "details": string}|null,
 "doubts": [string], "notes": string}`;
}
// agent 3, schedule: one race at a time
function checkPrompt(ev: any, series: any, src: any, v: any, raceWeek: boolean) {
  return `Championship: ${series.name}${series.short_name && series.short_name !== series.name ? ` (${series.short_name})` : ""}
Official website: ${series.website_url || "unknown"}
${(src?.urls || []).length ? `Official pages we know: ${(src.urls || []).map((u: any) => u.url).join(", ")}\n` : ""}Race: ${ev.name}
Dates: ${ev.start_date} to ${ev.end_date}
Circuit: ${[v.name, v.city, v.country].filter(Boolean).join(", ")} (local time zone ${v.timezone || "unknown"})
Today: ${new Date().toISOString().slice(0, 10)}
${src?.agent_instructions ? `Instructions from the whatsthelink team:\n${src.agent_instructions}\n` : ""}${ev._anchor ? `The official timetable approved for this race is here: ${ev._anchor}. Read it first, and the race's official page in case a newer version of the timetable is linked there. Don't use news articles for this race. Search the web only if that document is gone.\n` : src?.tt_url ? `Last time, this championship's timetable was found here: ${src.tt_url} (look at the same place for this race first).\n` : ""}${fmtText(series.weekend_format) ? `A full race weekend of this championship usually has ${fmtText(series.weekend_format)} (it can vary, e.g. sprint weekends or double headers).\n` : ""}${classLine(series)}
Task:
1. Find the official timetable (schedule) of this race weekend. Search strategy:
   a. Open the race's page on the championship website (and its documents / downloads section).
   b. If it isn't there, search the web, for example "${series.short_name || series.name} ${v.name || ev.name} ${ev.start_date.slice(0, 4)} timetable", and also in the local language of the circuit (horaires, programme, horario, Zeitplan, orari, tijdschema).
   c. The timetable is often a PDF on the organiser's or the circuit's website, or published with the event's supplementary regulations. Open PDFs: you can read them.
${series.sport === "rally" ? `   This is a rally: the timetable is usually called the "itinerary". List the shakedown (type "shakedown") and every special stage (type "stage"; the Power Stage: type "power_stage"), with the time the FIRST car starts it and its length in "km". Label stages "SS<number> <stage name>". Skip recce, service, regroup, tyre fitting, parc fermé, ceremonial start and podium. A stage has no published end time: leave "local_end" and "duration_min" null.` : `   List every on-track session of THIS championship (all its classes/categories): practice, qualifying, hyperpole, warm-up, races. Skip support series and non-track events.`}
${series.sport === "rally" ? "" : `If the timetable shows only start times (no end time or length for a session), set that session's "length_shown" to false and give its "duration_min" from this championship's most recent official timetable that does show lengths (an earlier round this season, or this round last season); put that timetable's address in "lengths_from". If you find none, leave "duration_min" null.\n`}If the timetable is not published yet, set "timetable_found": false and an empty list. If only part of it is published (e.g. practice only, or sessions still TBC), give what is published and set "complete": false.
Say what your source is. "source_kind": "timetable" for a timetable document or the timetable section of a race page (a list or table of sessions with their times), "article" for a news story or press release that gives times in its text. Always prefer a timetable to an article: an article often merges sessions (e.g. "qualifying at 10:50" for Q1 and Q2) and has no end times. "publisher": who publishes the source: "championship", "organiser", "circuit", "timing_provider", "press" or "other".
JSON schema:
{"timetable_found": boolean, "complete": boolean, "source_kind": "timetable"|"article"|null, "publisher": string|null, "complete_classes": [string], "source_url": string|null, "race_page_url": string|null, "excerpt": string|null, "times_zone": "local"|"UTC"|string|null, "zone_label": string|null,
 "sessions": [{"label": string, "type": ${series.sport === "rally" ? `"shakedown"|"stage"|"power_stage"|"other"` : `"practice"|"qualifying"|"race"|"warmup"|"other"`}, "local_start": "YYYY-MM-DD HH:MM", "local_end": "YYYY-MM-DD HH:MM"|null, "duration_min": number|null, ${series.sport === "rally" ? `"km": number|null, ` : `"length_shown": boolean, `}"category": string|null}]${series.sport === "rally" ? "" : `, "lengths_from": string|null`}}`;
}
const fmtText = (f: any) => { if (!f || typeof f !== "object") return ""; const n: Record<string, string> = { practice: "practice", qualifying: "qualifying", race: "race" }; return Object.entries(f).filter(([k, v]) => n[k] && +(v as any) > 0).map(([k, v]) => `${v} ${n[k]} session${+(v as any) > 1 ? "s" : ""}`).join(", "); };
const DEEP = "\nA first search didn't find the timetable. Look harder: search the web in English and in the local language, and check the circuit's own website and official PDF documents.";

// ---------- where to watch: set per championship; a race only gets its own link if it has a page of its own ----------
const WATCH_TASK = `Where to watch, for the whole championship (official sources only):
   - Search with exactly these two searches and nothing else: "<championship name> live streaming" and "<championship name> where to watch". Never add a platform name (YouTube, Facebook, TV…) to a search: we want what the official sources say, not whatever a platform search brings up. Then open the official pages these searches lead to.
   - "stream_url": the championship's official live stream, i.e. its own streaming service or official live channel (e.g. F1 TV, MotoGP VideoPass, FIA WEC+, or the YouTube / Facebook channel of the championship, its organiser or its federation, ideally its live page). null if there is none.
   - "stream_proof": WRITTEN PROOF that the RACES are streamed live there, copied word for word: the official site or the federation saying so (e.g. "Retrouvez toutes les courses en direct sur FFM Moto TV"), or the title of a live stream of one of this championship's races on that channel (e.g. "Beach Cross de Berck – live"). Give the exact words and the address where you read them. A channel that only posts clips, interviews or highlights is NOT a live stream. No proof: stream_url is null.
   - "broadcasters_url": the official page that lists the TV broadcasters by country (often called "Where to watch", "Broadcasters", "TV schedule"). If there is no such list, the page of the championship's official TV or streaming partner that shows this championship (a partner named on the official site or by the organiser). null if there is none.
   - All of these are for the WHOLE championship: never a page made for one race (e.g. "Where to watch the 4 Hours of Portimão").`;
const TIMING_TASK = `The championship's official LIVE TIMING page, for the whole championship: the page fans open during sessions to follow positions and lap times.
   - Find it the way a fan would: search the web for "<championship name> live timing" (also try the short name, and the ORGANISER'S or umbrella series name, e.g. "Ultimate Cup Series live timing" for a championship run by the Ultimate Cup Series: one timing site often serves all its championships). The official result is usually at the top. A timing site that shows past events of this championship or organiser is a good sign.
   - It is on the championship's own site, or on its official timing provider's site (Al Kamel Systems for IMSA, WEC, ELMS, Asian Le Mans, Le Mans Cup and Formula E; TSL Timing for SRO and British series; the championship's own site for F1, F2, F3, F1 Academy and MotoGP).
   - Careful: many RESULTS sites are called "timing" (e.g. <championship>.alkamelsystems.com only publishes results after the sessions). Live timing shows the running order DURING sessions. For WEC, ELMS, Le Mans Cup and the Le Mans 24 Hours, live timing is inside FIAWEC+ (plus.fiawec.com, a page per championship).
   - Prefer the dedicated live timing page (often on the timing provider's site, e.g. an Al Kamel "livetiming" page) to a general "race centre", results or news page.
   - Usually the same address all season. A live timing page often looks empty between sessions: that is fine.
   - Never a page made for one race or one circuit, never an unofficial or fan-made timing site, never a results archive, never the home page.
   - "timing_url": that page, or null only if there really is none.`;
const sameUrl = (a: unknown, b: unknown) => {
  if (!a || !b) return false;
  const c = (u: unknown) => String(u).replace(/[/#?]+$/, "").replace(/^https?:\/\/(www\.)?/, "").toLowerCase();
  if (c(a) === c(b)) return true;
  // the same page under another address shape (fiaformula3.com/About/<id>/... and /en/latest/article/...<id>)
  const id = (String(a).match(/[A-Za-z0-9]{18,}/) || [""])[0];
  return !!id && host(String(a)) === host(String(b)) && String(b).includes(id);
};
const okUrl = (u: unknown) => typeof u === "string" && /^https?:\/\/[^\s]+$/.test(u);
// agent 4, where to watch, for one race in race week: only a page made for that race weekend
function raceWatchPrompt(ev: any, series: any) {
  return `Championship: ${series.name}${series.short_name && series.short_name !== series.name ? ` (${series.short_name})` : ""}
Official website: ${series.website_url || "unknown"}
Race: ${ev.name}, ${ev.start_date} to ${ev.end_date}
Today: ${new Date().toISOString().slice(0, 10)}
Task: where to watch and follow THIS race, on official sites only.
- "watch_url": a page made for this race weekend (e.g. "How to watch the ${ev.name}", the race's broadcast or TV-times page). Not the championship's general stream${series.stream_url ? ` (${series.stream_url})` : ""} or general broadcaster list${series.broadcasters_url ? ` (${series.broadcasters_url})` : ""}. null if there is no page for this race.
- "timing_url": a LIVE TIMING page made for this race only, when it has its own (e.g. the Le Mans 24 Hours' own live timing). Not the championship's usual live timing${series.timing_url ? ` (${series.timing_url})` : ""}. null if the race uses the championship's usual live timing or has none.
JSON schema: {"watch_url": string|null, "timing_url": string|null}`;
}
// agent 5, checker: opens the source page again and says, item by item, whether it really shows what was found, with the exact words
const CHECK_RULES = `You check facts against ONE official web page (or PDF). Open that page and only that page: never search the web and never use another source.
For each numbered item, say whether the page shows it. The page may write it differently (e.g. "15-17 Jan", "Friday 15 January", "10:10 AM", "10h10"): that still counts. A different date or time does not count.
Quote the short exact words from the page that show it (at most 15 words), or null.
Finish with ONE fenced \`\`\`json code block and nothing after it.`;
async function checkSource(url: unknown, items: string[], models = [FAST]) {
  if (typeof url !== "string" || !/^https?:/.test(url) || !items.length) return null;
  const list = items.slice(0, 30);
  try {
    const r = await ask(CHECK_RULES, `Page: ${url}\nItems:\n${list.map((x, i) => `${i + 1}. ${x}`).join("\n")}\nJSON schema: {"readable": boolean, "items": [{"n": number, "found": boolean, "quote": string|null}]}`, 2, models);
    const by = new Map<number, any>((r.out.items || []).map((x: any) => [Math.round(Number(x.n)), x]));
    const res = list.map((item, i) => ({ item, found: !!by.get(i + 1)?.found, quote: by.get(i + 1)?.quote ? String(by.get(i + 1).quote).slice(0, 200) : null }));
    return { url, readable: r.out.readable !== false, found: res.filter(x => x.found).length, total: res.length, items: res, usage: r.usage, checked_at: new Date().toISOString() };
  } catch (e) { return { url, readable: false, found: 0, total: list.length, items: [], error: String((e as Error).message || e).slice(0, 200), checked_at: new Date().toISOString() }; }
}
// proposes the championship links that are new or changed (never removes one)
const LINK_WHAT: Record<string, string> = {
  stream_url: "The page is an official live stream or streaming service where fans watch this championship's sessions live",
  broadcasters_url: "The page lists the TV channels or broadcasters (by country) that show this championship",
  timing_url: "The page is a live timing service showing positions and lap times live during sessions",
  watch_url: "The page explains how to watch this race on TV or streaming (channels, streaming services or broadcast times)" };
const lfold = (t: unknown) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const LINK_GENERIC = new Set("grand prix hours heures round races racing circuit circuito autodromo raceway speedway motor motorsport international internazionale weekend festival championship series final finals trophy where watch live timing stream streaming broadcast broadcasters event events season official".split(" "));
const rwords = (t: unknown) => lfold(t).split(/[^a-z0-9]+/).filter(w => w.length >= 5 && !LINK_GENERIC.has(w) && !/^\d+$/.test(w));
async function routeRaceLinks(series: any, pl: any, runId: string, usage?: any) {
  if (!Object.keys(pl).length) return;
  const evs: any[] = await db(`events?series_id=eq.${series.id}&owner_profile_id=is.null&select=id,name,start_date,end_date,watch_url,timing_url,venues(name,city)`).catch(() => []) || [];
  if (!evs.length) return;
  const own = new Set([...rwords(series.name), ...rwords(series.short_name), ...rwords(series.website_url && host(series.website_url))]);
  const today = new Date().toISOString().slice(0, 10);
  const move: Record<string, any> = {};
  for (const k of Object.keys(pl)) {
    let u: URL; try { u = new URL(pl[k]); } catch { continue; }
    const tok = new Set(rwords(u.pathname + " " + u.search));
    // the race whose distinctive words (name, circuit, city) are in the address
    const hit = evs.find(e => [...rwords(e.name), ...rwords(e.venues?.name), ...rwords(e.venues?.city)].some(w => !own.has(w) && tok.has(w)));
    if (!hit) continue;
    delete pl[k];
    const rk = k === "timing_url" ? "timing_url" : "watch_url";
    if (hit.end_date >= today && !hit[rk] && !move[hit.id]?.[rk]) (move[hit.id] ||= {})[rk] = u.toString();
  }
  for (const [evId, wl] of Object.entries(move)) {
    const ev = evs.find(e => e.id === evId), before = await earlier("watch_link", `event_id=eq.${evId}`);
    for (const k of Object.keys(wl)) if (before.some((p: any) => sameUrl(p.payload?.[k], wl[k]))) delete wl[k];
    for (const k of Object.keys(wl)) {
      const c = await linkCheck(wl[k], k === "timing_url" ? LINK_WHAT.timing_url : LINK_WHAT.watch_url.replace("this race", ev.name)); if (usage && c.usage) addUsage(usage, c.usage);
      if (!c.ok) delete wl[k];
    }
    if (Object.keys(wl).length) await ins("proposals", { run_id: runId, series_id: series.id, event_id: evId, kind: "watch_link", payload: wl, evidence: { url: wl.watch_url || wl.timing_url, excerpt: [wl.watch_url && `Broadcast page for ${ev.name}`, wl.timing_url && `Live timing for ${ev.name}`].filter(Boolean).join(" · ") } });
  }
}
async function proposeLinks(series: any, out: any, runId: string, url: string, usage?: any) {
  const pl: any = {};
  if (okUrl(out.stream_url) && !sameUrl(out.stream_url, series.stream_url)) pl.stream_url = out.stream_url;
  if (okUrl(out.broadcasters_url) && !sameUrl(out.broadcasters_url, series.broadcasters_url)) pl.broadcasters_url = out.broadcasters_url;
  if (okUrl(out.timing_url) && !sameUrl(out.timing_url, series.timing_url) && !sameUrl(out.timing_url, out.stream_url || series.stream_url)) pl.timing_url = out.timing_url;
  // never the same link again once it's been rejected (or while it waits for review)
  const before = await earlier("series_links", `series_id=eq.${series.id}`);
  for (const k of Object.keys(pl)) if (before.some((p: any) => sameUrl(p.payload?.[k], pl[k]))) delete pl[k];
  // a page made for one race (e.g. "where-to-watch-the-4-hours-of-portimao", ".../zandvoort") is never a championship link:
  // it goes to that race instead, if the race is still to come and doesn't have it yet
  await routeRaceLinks(series, pl, runId, usage);
  // each link checked on its own page: what it shows must match what we call it
  const quotes: string[] = [];
  for (const k of Object.keys(pl)) {
    if (k === "timing_url") { if (!(await timingOk(pl[k], series))) delete pl[k]; continue; }
    // a YouTube / Facebook / Twitch channel: only with written proof that the races are streamed live there
    if (k === "stream_url" && SOCIAL.test(host(pl[k]))) {
      const pr = out.stream_proof;
      if (!pr?.quote || !okUrl(pr.url)) { delete pl[k]; continue; }
      quotes.push(`Proof: “${String(pr.quote).slice(0, 200)}” (${pr.url})`); continue;
    }
    const c = await linkCheck(pl[k], LINK_WHAT[k]); if (usage && c.usage) addUsage(usage, c.usage);
    if (!c.ok) delete pl[k]; else if (c.quote) quotes.push(`“${c.quote}”`);
  }
  if (!Object.keys(pl).length) return false;
  await ins("proposals", { run_id: runId, series_id: series.id, kind: "series_links", payload: pl, evidence: { url: pl.broadcasters_url || pl.stream_url || pl.timing_url || url, excerpt: quotes.join(" · ") || `Where to watch ${series.short_name || series.name}` } });
  return true;
}
// two separate agents: where to watch (stream + TV broadcasters) and live timing. Each files its own proposal.
async function links(series: any, runId: string, src?: any) {
  const [w, t] = await Promise.all([ask(SYS(), linksPrompt(series, src, "watch"), 5), findTiming(series, src)]);
  const usage = t.usage ? addUsage({ ...w.usage }, t.usage) : { ...w.usage };
  const fw = await proposeLinks(series, { stream_url: w.out.stream_url, stream_proof: w.out.stream_proof, broadcasters_url: w.out.broadcasters_url }, runId, series.website_url || "", usage);
  const ft = await proposeLinks(series, { timing_url: t.out.timing_url }, runId, series.website_url || "", usage);
  const found = [fw && "where to watch", ft && "live timing"].filter(Boolean);
  return { result: found.length ? "proposal" : "no_change", summary: found.length ? `Found: ${found.join(" and ")} for the championship.` : "Nothing new: where-to-watch and live timing links unchanged.", usage, pages: [], trace: { watch: w.trace, timing: t.trace, answer: { ...w.out, ...t.out } } };
}

// ---------- discover: official site, logo, calendar ----------
// the calendar the AI finds, cleaned up (names, dates, times converted to circuit time). Nothing is filed here.
const clsKey = (c: string) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
// the classes racing at one round, in the championship's own names; null when it's all of them (or unknown)
function fixClasses(all: string[], ev: any): string[] | null {
  if (!Array.isArray(ev)) return null;
  const keys = new Set(ev.map((x: any) => clsKey(x)));
  const l = all.filter(a => keys.has(clsKey(a)));
  return l.length && l.length < all.length ? l : null;
}
const sameCls = (a: any, b: any) => (a || []).map(clsKey).sort().join("|") === (b || []).map(clsKey).sort().join("|");
// a season is stored under its last year: "2027" → 2027, "2026-2027" / "2026/27" → 2027 (its December 2026 rounds too)
function seasonKey(s: any) {
  const m = String(s?.label ?? s?.year ?? "").match(/(\d{4})(?:\s*[-\/–]\s*(\d{4}|\d{2})(?!\d))?/);
  if (!m) return null;
  return m[2] ? +(m[2].length === 2 ? m[1].slice(0, 2) + m[2] : m[2]) : +m[1];
}
const splitLabel = (s: any) => { const m = String(s?.label || "").match(/(\d{4})\s*[-\/–]\s*(\d{4}|\d{2})(?!\d)/); return !!m && seasonKey(s) === +m[1] + 1; };
async function computeCalendar(series: any, src: any, hint: any = null) {
  const year = new Date().getUTCFullYear();
  const user = discoverPrompt(series, src, year, hint);
  const { out, usage, trace } = await ask(SYS(), user, 10);
  const found = (out.seasons || []).flatMap((s: any) => (s.events || []).map((e: any) => ({ ...e, year: seasonKey(s) || +String(e.start_date).slice(0, 4) })))
    .map((e: any) => ({ ...e, name: cleanName(e.name, series) })).filter((e: any) => e.name && okDate(e.start_date) && okDate(e.end_date || e.start_date))
    .map((e: any) => {
      const tz = e.circuit?.timezone || "";
      let zone = tz && validTz(tz) ? pageZone(e.times_zone, tz) : tz;
      if (tz && zone !== tz && !ZONE_WORDS.test(String(e.zone_label || ""))) zone = tz;
      const conv = tz && zone && zone !== tz;
      return { ...e, end_date: e.end_date || e.start_date, zoneNote: conv ? ` (times converted from ${e.times_zone} to local ${tz})` : String(e.times_zone || "").toLowerCase() === "unknown" && !/\.pdf(\?|$)/i.test(e.timetable_url || "") ? " (the page didn't say which time zone: check the times)" : "",
        sessions: isTbc(e.timetable_note) ? [] : cleanSessions(conv ? toCircuitTime(e.sessions, zone, tz) : e.sessions, e.start_date, e.end_date || e.start_date) };
    });
  // classes on a shared calendar: the known names win; a round with every class is stored as null (= all)
  const allCls: string[] = (hint?.classes || []).length ? hint.classes : [...new Map((Array.isArray(out.classes) ? out.classes : []).map((c: any) => String(c || "").trim()).filter(Boolean).filter((c: string) => !TROPHY.test(c)).map((c: string) => [clsKey(c), c])).values()];
  out.classes = allCls.length > 1 ? allCls : [];
  // the official announcement's calendar picture: read when some rounds are undated or only from the press
  if (out.announcement_url && ((out.tbc || []).length || found.some((e: any) => e.source === "press"))) {
    try {
      const img = await readCalendarImages(series, out.announcement_url, year + 1);
      if (img) {
        addUsage(usage, img.usage);
        for (const x of img.events) {
          if (!okDate(x.start_date) || !okDate(x.end_date || x.start_date)) continue;
          const yr = +String(x.start_date).slice(0, 4) + ((series.split_season || (out.seasons || []).some(splitLabel)) && +String(x.start_date).slice(5, 7) >= 7 ? 1 : 0);
          const ex = found.find((e: any) => e.year === yr && sameCircuit(`${e.circuit?.name || ""} ${e.circuit?.city || ""} ${e.name || ""}`, `${x.circuit?.name || ""} ${x.circuit?.city || ""} ${x.name || ""}`));
          if (ex && ex.source !== "press") continue; // the official text wins
          const ev = { ...(ex || {}), round: x.round ?? ex?.round ?? null, round_to: x.round_to ?? ex?.round_to ?? null, name: ex?.name || cleanName(x.name || x.circuit?.name || "", series), year: yr,
            start_date: x.start_date, end_date: x.end_date || x.start_date, duration_label: ex?.duration_label || null, circuit: ex?.circuit || x.circuit || null,
            source: "official_image", sources: [out.announcement_url], zoneNote: "", sessions: [] };
          if (ex) Object.assign(ex, ev); else if (ev.name) found.push(ev);
          out.tbc = (out.tbc || []).filter((t: any) => !(+t.year === yr && sameCircuit(`${t.circuit || ""} ${t.name || ""}`, `${x.circuit?.name || ""} ${x.circuit?.city || ""} ${x.name || ""}`)));
        }
        trace.opened.push(...img.images);
      }
    } catch (_) { /* pictures unreadable: keep what we have */ }
  }
  return { out, usage, trace, found };
}
// the pictures of an official announcement page, read by the AI (calendars are often published as an image)
async function readCalendarImages(series: any, url: string, year: number) {
  const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(15000) });
  if (!r.ok) return null;
  const html = (await r.text()).slice(0, 2_000_000);
  const base = r.url || url;
  const urls: string[] = [];
  const og = (html.match(/<meta\b[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) || [])[1]; if (og) urls.push(abs(og, base));
  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    const src = (tag.match(/\bsrcset=["']([^"']+)["']/i) || [])[1]?.split(",").pop()?.trim().split(/\s+/)[0] || (tag.match(/\b(?:data-src|src)=["']([^"']+)["']/i) || [])[1];
    if (!src || src.startsWith("data:") || /\.svg(\?|$)|logo|icon|avatar|sprite|flag/i.test(src)) continue;
    urls.push(abs(src, base));
  }
  const pics: { url: string; data: string }[] = [];
  for (const u of [...new Set(urls.filter(Boolean))]) { if (pics.length >= 6) break; const data = await asJpeg(u, 1600); if (data) pics.push({ url: u, data }); }
  if (!pics.length) return null;
  const content: any[] = [];
  pics.forEach((p, i) => { content.push({ type: "text", text: `Picture ${i + 1}:` }); content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: p.data } }); });
  content.push({ type: "text", text: `These pictures come from the official page announcing the ${series.name} calendar (${url}).
If one of them shows this championship's race calendar for ${year}, read every round in it: round number, first and last day (YYYY-MM-DD, year ${year} unless the picture says otherwise), race name (the round's name as the picture writes it, else the circuit's usual name in racing, never the municipality), and the circuit (official name, town, country, ISO two-letter country code, IANA time zone, approximate latitude/longitude). Only rounds of THIS championship (not support series, tests or prologues). Never guess a date that isn't in a picture.
Answer with JSON only: {"found": boolean, "events": [{"round": number|null, "round_to": number|null, "name": string, "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD", "circuit": {"name": string, "city": string|null, "country": string, "country_code": string|null, "timezone": string, "lat": number|null, "lng": number|null}}]}` });
  const v = await vision(STRONG, content);
  return v.out?.found ? { events: v.out.events || [], usage: v.usage, images: pics.map(p => p.url) } : { events: [], usage: v.usage, images: pics.map(p => p.url) };
}
async function discover(series: any, src: any, runId: string, kind = "discover", structured = false) {
  // undated rounds: the monthly check always asks the AI (their dates often appear in the press first, the official pages don't change)
  if (kind === "monthly" && !(series.undated_rounds || []).length) {
    const same = await unchanged(`series_id=eq.${series.id}&event_id=is.null`, 90);
    if (same) return { result: "skipped_unchanged", summary: SKIPPED, usage: null, pages: same };
  }
  const known = await db(`events?series_id=eq.${series.id}&select=id,year,round,round_to,name,start_date,end_date,duration_label,classes,venues(name)`);
  const hint = await structureHint(series);
  const { out, usage, trace, found } = await computeCalendar(series, src, hint);
  const perRound = hint.classes.length > 1; // asked round by round which classes race
  const site = out.website_url || series.website_url;
  // remember the rounds still without a date (this year and next) for the next monthly check
  { const y0 = new Date().getUTCFullYear();
    const und = (out.tbc || []).filter((t: any) => t && (+t.year || y0) >= y0).slice(0, 20).map((t: any) => ({ year: +t.year || null, round: Number.isFinite(+t.round) && +t.round > 0 ? +t.round : null, name: t.name || null, circuit: t.circuit || null, when: t.when || null }));
    if (JSON.stringify(und) !== JSON.stringify(series.undated_rounds || [])) await patch("series", `id=eq.${series.id}`, { undated_rounds: und }).catch(() => {}); }
  // a championship whose seasons cross two calendar years (official name "2026-2027"): labels show both years
  { const split = (out.seasons || []).some(splitLabel), one = (out.seasons || []).some((x: any) => (x.events || []).length && !splitLabel(x));
    if (split !== !!series.split_season && (split || one)) await patch("series", `id=eq.${series.id}`, { split_season: split }).catch(() => {}); }
  const domain = host(site || "");
  const props: string[] = [];

  // agent settings and website (internal, not shown to fans)
  const urls = [...new Set([...(src?.urls || []).map((u: any) => u.url), out.calendar_url].filter(Boolean))];
  const domains = [...new Set([...(src?.allowed_domains || []), domain].filter(Boolean))];
  await db("series_sources", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ series_id: series.id, urls: urls.map(url => ({ url })), allowed_domains: domains, agent_instructions: src?.agent_instructions || "" }) });
  const upd: any = {};
  if (!series.website_url && site) upd.website_url = site;

  // logo: when the championship has none yet, the best pictures go to the Review queue (Reject / Adjust / Approve)
  let logoNote = "";
  const [logoPending] = await db(`proposals?series_id=eq.${series.id}&kind=eq.logo&status=eq.pending&select=id&limit=1`);
  if (!series.logo_url && !logoPending) {
    // agent 2, logo: its own search (the calendar agent doesn't look for logos any more)
    let logos: string[] = [];
    try {
      const f = await findLogo({ ...series, website_url: site }, null, `${series.slug}-svg`);
      addUsage(usage, f.usage);
      // the AI's pick first, then the next best candidates (the admin can switch to another one)
      const order = f.picked >= 0 ? [f.cands[f.picked], ...f.cands.filter((_, i) => i !== f.picked)] : f.cands;
      logos = await storeLogos(series.slug, order.slice(0, 5).map(x => ({ url: x.url })));
      if (logos.length) {
        await ins("proposals", { run_id: runId, series_id: series.id, kind: "logo", payload: { candidates: logos, picked: f.picked >= 0 ? logos[0] : null }, evidence: { url: site || "", excerpt: f.picked >= 0 ? "The official logo, picked by the AI among the pictures on the official site." : "The AI wasn't sure which picture is the official logo: pick one." } });
        props.push("logo");
      }
    } catch (_) { /* no logo this time */ }
    if (!logos.length) logoNote = " No logo found: add one in Edit championship.";
  }
  if (Object.keys(upd).length) await patch("series", `id=eq.${series.id}`, upd);
  // agent 4, where to watch: when the championship is added or checked by hand, or when a link is missing
  if (kind !== "monthly" || !series.stream_url || !series.broadcasters_url || !series.timing_url) {
    try {
      const S2 = { ...series, website_url: site };
      const [w, t] = await Promise.all([ask(SYS(), linksPrompt(S2, src, "watch"), 5), findTiming(S2, src)]);
      addUsage(usage, w.usage); addTrace(trace, w.trace); if (t.usage) { addUsage(usage, t.usage); addTrace(trace, t.trace); }
      if (await proposeLinks(series, { stream_url: w.out.stream_url, stream_proof: w.out.stream_proof, broadcasters_url: w.out.broadcasters_url }, runId, site || "", usage)) props.push("where to watch");
      if (await proposeLinks(series, { timing_url: t.out.timing_url }, runId, site || "", usage)) props.push("live timing");
    } catch (_) { /* where to watch next time */ }
  }
  // agent 5, checker: every date about to be proposed is looked up again on the calendar page, with the exact words
  const label = (e: any) => `${e.name} (${e.circuit?.name || "circuit ?"}): ${e.start_date} to ${e.end_date || e.start_date}`;
  const tocheck = found.filter((e: any) => {
    const match = known.find((k: any) => k.year === e.year && ((e.circuit?.name && k.venues?.name && norm(k.venues.name) === norm(e.circuit.name)) || norm(k.name) === norm(e.name) || (e.round && k.round === e.round)));
    return !match || match.start_date !== e.start_date || match.end_date !== (e.end_date || e.start_date);
  });
  // official rounds against the calendar page; press rounds against their own first source; rounds read on the official picture are marked as such
  const offi = tocheck.filter((e: any) => e.source !== "press" && e.source !== "official_image");
  let chk: any = offi.length ? await checkSource(out.calendar_url || site, offi.map(label)) : null;
  if (chk?.usage) { addUsage(usage, chk.usage); delete chk.usage; }
  // nothing confirmed: read the page again with the stronger model before anything goes to the Review queue
  if (chk && chk.total > 0 && chk.found === 0) {
    const c2: any = await checkSource(out.calendar_url || site, offi.map(label), [STRONG]);
    if (c2?.usage) { addUsage(usage, c2.usage); delete c2.usage; }
    if (c2) chk = { ...c2, retried: true };
  }
  const extraItems: any[] = [];
  const bySrc = new Map<string, any[]>();
  for (const e of tocheck.filter((e: any) => e.source === "press" && okUrl(e.sources?.[0]))) bySrc.set(e.sources[0], [...(bySrc.get(e.sources[0]) || []), e]);
  for (const [u, list] of bySrc) {
    const c: any = await checkSource(u, list.map(label));
    if (c?.usage) { addUsage(usage, c.usage); delete c.usage; }
    for (const it of c?.items || []) extraItems.push({ ...it, src: u, press: true });
  }
  for (const e of tocheck.filter((e: any) => e.source === "official_image")) extraItems.push({ item: label(e), found: true, quote: "read from the calendar picture on the official announcement", src: e.sources?.[0] || out.announcement_url });
  if (extraItems.length) {
    const items = [...(chk?.items || []), ...extraItems];
    chk = { ...(chk || { url: out.calendar_url || site, readable: true, checked_at: new Date().toISOString() }), items, found: items.filter((i: any) => i.found).length, total: items.length };
  }
  const proofOf = (e: any) => { const x = chk?.items?.find((i: any) => i.item === label(e)); return x ? { ...chk, items: [x], found: x.found ? 1 : 0, total: 1 } : null; };
  const extra = [(out.tbc || []).length ? `Not dated yet: ${(out.tbc || []).map((t: any) => [t.name || t.circuit, t.when].filter(Boolean).join(" ")).join("; ")}.` : "", (out.doubts || []).length ? `Doubts: ${(out.doubts || []).join(" ")}` : ""].filter(Boolean).join(" ");

  // calendar: new races in one proposal, changed dates as separate proposals
  const fresh: any[] = [];
  let ttFound = 0;
  for (const e of found) {
    const match = known.find((k: any) => k.year === e.year && (
      (e.circuit?.name && k.venues?.name && norm(k.venues.name) === norm(e.circuit.name)) ||
      norm(k.name) === norm(e.name) ||
      (e.round && k.round === e.round)));
    if (!match) { fresh.push(e); if (e.sessions.length) ttFound++; continue; }
    if (e.sessions.length && new Date(e.end_date) >= new Date(new Date().toISOString().slice(0, 10))) {
      const [has] = await db(`sessions?event_id=eq.${match.id}&select=id&limit=1`);
      if (!has) {
        await ins("proposals", { run_id: runId, series_id: series.id, event_id: match.id, kind: "timetable", payload: { sessions: e.sessions }, evidence: { url: e.timetable_url || out.calendar_url || site, excerpt: `Timetable for ${e.name}${e.zoneNote}` } });
        props.push(`timetable: ${match.name}`);
      }
    }
    const newRoundTo = e.round_to && e.round && e.round_to > e.round && match.round === e.round && match.round_to !== e.round_to;
    if (e.source === "press") continue; // a date we already have is only changed by an official source
    if (match.start_date !== e.start_date || match.end_date !== (e.end_date || e.start_date) || newRoundTo) {
      await ins("proposals", { run_id: runId, series_id: series.id, event_id: match.id, kind: "event_change",
        payload: { start_date: e.start_date, end_date: e.end_date || e.start_date, ...(e.duration_label ? { duration_label: e.duration_label } : {}), ...(newRoundTo ? { round: e.round, round_to: e.round_to } : {}) },
        evidence: { url: out.calendar_url || site, excerpt: `${e.name}: ${e.start_date} → ${e.end_date}`, check: proofOf(e) } });
      props.push(newRoundTo && match.start_date === e.start_date ? `double header: ${match.name}` : `date change: ${match.name}`);
    }
  }
  // the season in progress is shown whole, its past rounds too (a championship added mid-season gets all its rounds; no
  // timetable search for past ones). A season that is completely over is left out: next season's calendar is what matters
  const todayD = new Date().toISOString().slice(0, 10);
  const live = new Set([...fresh, ...known].filter((e: any) => (e.end_date || e.start_date) >= todayD).map((e: any) => e.year));
  const pastN = fresh.filter((e: any) => (e.end_date || e.start_date) < todayD && !live.has(e.year)).length;
  if (pastN) { for (let i = fresh.length - 1; i >= 0; i--) if ((fresh[i].end_date || fresh[i].start_date) < todayD && !live.has(fresh[i].year)) fresh.splice(i, 1); }
  if (pastN && !fresh.length) props.push(`no upcoming races published yet (${pastN} race${pastN > 1 ? "s" : ""} of a finished season left out)`);
  // nothing coming at all: why? (renamed, replaced, cancelled…): a note for the admin, once per finding
  const st = out.series_status && typeof out.series_status === "object" ? out.series_status : null;
  const STS = ["renamed", "replaced", "merged", "cancelled", "paused", "not_announced"];
  const upcomingKnown = known.some((k: any) => (k.end_date || k.start_date) >= todayD);
  if (st && STS.includes(st.status) && !fresh.length && !upcomingKnown) {
    const [same] = await db(`proposals?series_id=eq.${series.id}&kind=eq.series_status&status=in.(pending,rejected)&created_at=gte.${new Date(Date.now() - 60 * 86400000).toISOString()}&select=payload&order=created_at.desc&limit=1`).catch(() => [null]);
    if (!same || same.payload?.status !== st.status || (same.payload?.new_name || "") !== (st.new_name || "")) {
      const nm = typeof st.new_name === "string" && st.new_name.trim() ? st.new_name.trim().slice(0, 120) : null;
      await ins("proposals", { run_id: runId, series_id: series.id, kind: "series_status",
        payload: { status: st.status, new_name: nm, url: okUrl(st.url) ? st.url : null, details: String(st.details || "").slice(0, 600) },
        evidence: { url: okUrl(st.url) ? st.url : (series.website_url || ""), excerpt: String(st.details || "").slice(0, 600) } });
      props.push(`championship ${st.status.replace("_", " ")}${nm ? `: ${nm}` : ""}`);
    }
  }
  // classes: a shared calendar (e.g. IMSA). Which class races where is a separate job with its own time budget:
  // started now for the races we already have, or when the new races are approved (database trigger)
  if (out.classes.length > 1 && !fresh.length) {
    try {
      await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { Authorization: `Bearer ${SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ action: "classes", series_id: series.id, classes: out.classes, calendar_url: out.calendar_url || site }) });
      props.push("classes (checked race by race next)");
    } catch (_) { /* next check */ }
  }
  if (fresh.length) {
    await ins("proposals", { run_id: runId, series_id: series.id, kind: "new_season",
      payload: { ...(out.classes.length > 1 && !(series.classes || []).length ? { classes: out.classes } : {}), tbc: (out.tbc || []).filter((t: any) => t && Number.isFinite(+t.round) && +t.round > 0).map((t: any) => ({ year: +t.year || null, round: +t.round, name: t.name || null, circuit: t.circuit || null, when: t.when || null })), known_rounds: [...new Set(fresh.map((e: any) => e.year))].map((y: any) => ({ year: y, rounds: known.filter((k: any) => k.year === y && k.round).flatMap((k: any) => { const a = []; for (let n = k.round; n <= (k.round_to || k.round); n++) a.push(n); return a; }) })), ...(perRound ? { classes_checked: true } : {}), events: fresh.map((e: any) => ({ round: e.round ?? null, round_to: e.round_to ?? null, ...(perRound ? { classes: fixClasses(out.classes, e.classes) } : {}), ...(e.source && e.source !== "official" ? { source: e.source, sources: (e.sources || []).filter(okUrl).slice(0, 4) } : {}), name: e.name, start_date: e.start_date, end_date: e.end_date, duration_label: e.duration_label || null, year: e.year, circuit: e.circuit || null, ...(e.sessions.length ? { sessions: e.sessions, timetable_note: (e.timetable_url ? `Source: ${e.timetable_url}` : "") + e.zoneNote } : {}) })) },
      evidence: { url: out.calendar_url || site, excerpt: [fresh.some((e: any) => e.source === "press") ? `${fresh.filter((e: any) => e.source === "press").length} race(s) from reliable press (the official site doesn't give the dates yet): check them.` : "", fresh.some((e: any) => e.source === "official_image") ? `${fresh.filter((e: any) => e.source === "official_image").length} race(s) read on the official calendar picture.` : "", out.classes.length > 1 ? (perRound ? `Classes: ${out.classes.join(", ")}. Each race shows the classes found racing there (none shown = every class).` : `Shared calendar: ${out.classes.join(", ")}. Once approved, the AI checks which classes race at each round.`) : "", out.notes || "", extra].filter(Boolean).join(" "), check: chk ? (() => { const items = chk.items.filter((i: any) => fresh.some((e: any) => label(e) === i.item)); return { ...chk, items, found: items.filter((i: any) => i.found).length, total: items.length }; })() : null } });
    props.push(`${fresh.length} new race${fresh.length > 1 ? "s" : ""} (timetables are checked race by race)`);
  }
  // agent 6 (cars) and the class structure agent: their own jobs (own time budget) when the championship is added or checked by hand
  if (kind === "discover") {
    for (const action of structured ? ["cars"] : ["class_format", "cars"]) {
      try {
        await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { Authorization: `Bearer ${SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ action, series_id: series.id }) });
      } catch (_) { /* by hand from Edit championship */ }
    }
  }
  const summary = (props.length ? `Found: ${props.join(", ")}.` : "Nothing new: the calendar matches what we have.") + logoNote;
  return { result: props.length ? "proposal" : "no_change", summary, usage, pages: await fingerprint([out.calendar_url, ...urls, site]), trace: { ...trace, answer: out } };
}

// ---------- classes: which classes race at each round of a shared calendar ----------
function classesPrompt(series: any, cls: string[], calUrl: string, evs: any[], hint: any = null) {
  return `Championship: ${series.name}${series.short_name && series.short_name !== series.name ? ` (${series.short_name})` : ""}
Official calendar: ${calUrl || series.website_url || "unknown"}
Classes: ${cls.join(", ")}
${partialText(hint)}Today: ${new Date().toISOString().slice(0, 10)}
Task: these classes race together in this championship's races, and not every class races at every round. For each numbered round below, say which of the classes race there. (Other championships sharing the weekend don't count.)
Read the official calendar page first: it usually shows each round's classes (often as small class labels or logos). The official news article announcing the season's calendar usually says, race by race, which classes go there: read it too. Open a round's own official page only if neither shows them. A class may also have its own official page with its own calendar (e.g. a junior cup that only goes to some rounds): read it.
When you find no round list for a class, don't leave it out: read the official class page or its sporting regulations to understand how it works. If entries are open to it at every round (even when competitors only score at some rounds they choose), it races at every round.
If you can't tell for a round, use null. Use the class names exactly as listed above.
Rounds:
${evs.map((e, i) => `${i + 1}. ${e.name} (${e.venues?.name || "circuit ?"}), ${e.start_date} to ${e.end_date}`).join("\n")}
JSON schema: {"calendar_url": string|null, "rounds": [{"n": number, "classes": [string]|null}]}`;
}
async function classesJob(series: any, src: any, runId: string, body: any) {
  const cls: string[] = (series.classes || []).length > 1 ? series.classes : (Array.isArray(body.classes) ? body.classes.map((c: any) => String(c || "").trim()).filter(Boolean) : []);
  if (cls.length < 2) return { result: "no_change", summary: "One class: nothing to check.", usage: null, pages: [] };
  // the season in progress, its past rounds too (athletes see them in their season), and the races to come
  const [first] = await db(`events?series_id=eq.${series.id}&end_date=gte.${new Date().toISOString().slice(0, 10)}&select=year&order=year&limit=1`);
  if (!first) return { result: "no_change", summary: "No races yet.", usage: null, pages: [] };
  const evs = await db(`events?series_id=eq.${series.id}&year=gte.${first.year}&select=id,name,start_date,end_date,classes,venues(name)&order=start_date&limit=40`);
  const calUrl = body.calendar_url || (src?.urls || [])[0]?.url || series.website_url || "";
  const hint = await structureHint(series);
  const { out, usage, trace } = await ask(SYS(), classesPrompt(series, cls, calUrl, evs, hint), 4);
  const by = new Map<number, any>((out.rounds || []).map((r: any) => [Math.round(Number(r.n)), r.classes]));
  // some rounds still unknown: the stronger model reads again, and fills only what it can tell
  if (evs.some((_: any, i: number) => !Array.isArray(by.get(i + 1)))) {
    try {
      const r2 = await ask(SYS(), classesPrompt(series, cls, calUrl, evs, hint), 5, [STRONG]); addUsage(usage, r2.usage); addTrace(trace, r2.trace);
      for (const r of r2.out.rounds || []) { const n = Math.round(Number(r.n)); if (Array.isArray(r.classes) && !Array.isArray(by.get(n))) by.set(n, r.classes); }
      (out as any).second_look = r2.out;
    } catch (_) { /* keep the first answer */ }
  }
  const evCh: any[] = [];
  let subsets = 0;
  evs.forEach((ev: any, i: number) => {
    const c = fixClasses(cls, by.get(i + 1));
    if (c) subsets++;
    // a round the AI can't tell about (null) keeps what we already have
    if ((c || (Array.isArray(by.get(i + 1)) && !(ev.classes || []).length)) && !sameCls(ev.classes, c)) evCh.push({ event_id: ev.id, name: ev.name, start_date: ev.start_date, classes: c });
  });
  const pages = await fingerprint([out.calendar_url, calUrl]);
  if (!subsets && !(series.classes || []).length) return { result: "no_change", summary: "Every class races at every round: no class choice needed.", usage, pages, trace: { ...trace, answer: out } };
  const [pending] = await db(`proposals?series_id=eq.${series.id}&kind=eq.classes&status=eq.pending&select=id&limit=1`);
  if (!evCh.length && sameCls(series.classes, cls)) return { result: "no_change", summary: "Nothing new: classes unchanged.", usage, pages, trace: { ...trace, answer: out } };
  const prop = { run_id: runId, series_id: series.id, kind: "classes", payload: { classes: cls, events: evCh },
    evidence: { url: out.calendar_url || calUrl, excerpt: `${series.short_name || series.name} runs ${cls.length} classes on one calendar and not every class races at every round. Athletes pick their class: their page only shows the races of their class.` } };
  // a suggestion still waiting is replaced by the newer one
  if (pending) await patch("proposals", `id=eq.${pending.id}`, { run_id: runId, payload: prop.payload, evidence: prop.evidence, created_at: new Date().toISOString() });
  else await ins("proposals", prop);
  return { result: "proposal", summary: `Found: classes${evCh.length ? ` (${evCh.length} race${evCh.length > 1 ? "s" : ""} without every class)` : ""}.`, usage, pages, trace: { ...trace, answer: out } };
}

// ---------- check_event: timetable + where to watch ----------
// the timetable the AI finds for one race, cleaned up and in circuit time. Nothing is filed here.
// ---------- agent 6, cars: which cars race in a championship (from its official entry list), with their specs ----------
const CAR_RULES = `You are the cars agent of Racelocker, an app that shows athletes' seasons to their fans. Each athlete picks their car from a shared library.
Your only job is to find WHICH cars race in a championship. Their specs are looked up afterwards by another agent: don't search for specs.
Rules:
- Which cars race: first from the championship's OFFICIAL entry list (its own website, its organiser's, or the official timing provider). Entry lists often show the car only as a picture or in a team column: read the car model wherever the official page gives it.
- When no entry list is published (between seasons, or a series that only shows teams and riders), use the championship's other OFFICIAL pages instead: its teams page, its technical / "the car" page, or its sporting and technical regulations (the official PDF). Never news sites, fan wikis or Wikipedia. Say which kind of page you used in "source_kind".
- One-make championships (everyone races the same car, e.g. Formula E, F2, F3, Porsche Supercup): return that single car, the generation for the season asked (e.g. the new car when the regulations say it debuts that season), with its official name.
- Motorcycle championships: the "cars" are the manufacturers' bikes, named the way the manufacturer does (e.g. "Ducati Desmosedici GP26").
- One entry per car model, with the MANUFACTURER's real model name (e.g. "Ferrari 296 GT3 Evo", "Porsche 911 GT3 R", "ORECA 07", "Ligier JS P325", "Cadillac V-Series.R"), never the name a championship's class gives it: the WEC's "LMGT3" names are GT3 cars ("Mercedes-AMG LMGT3" is the "Mercedes-AMG GT3 Evo", "BMW M4 LMGT3 Evo" is the "BMW M4 GT3 Evo"). The name includes the brand, written the way the manufacturer writes it. When the car is already in our library under its real name, use that name. Evolutions with their own name are separate models only when the entry list tells them apart.
- Be economical: open each page at most once and stop as soon as you have the answer.
- Finish with ONE fenced \`\`\`json code block that follows the requested schema, and nothing after it.`;
function carsPrompt(series: any, library: any[], year: number) {
  return `Championship: ${series.name}${series.short_name && series.short_name !== series.name ? ` (${series.short_name})` : ""}
Sport category: ${series.sport}
Official website: ${series.website_url || "unknown"}
${(series.classes || []).length ? `Classes: ${series.classes.join(", ")}\n` : ""}Today: ${new Date().toISOString().slice(0, 10)}
Cars already in our library (use these exact names in "library_name" when it's the same model): ${library.map((v: any) => v.name).join("; ") || "none"}
Task:
1. Find the championship's official entry list for ${year} (if the ${year} season hasn't started or has no entry list yet, the most recent one published; ${year + 1} if it's already published). If there is no entry list, use its official teams page, technical page or regulations (see the rules).
2. List every car MODEL in it: the manufacturer's real model name, manufacturer, the classes of this championship it races in, and how many cars of that model are entered.
JSON schema:
{"entry_list_url": string|null, "source_kind": "entry_list"|"teams_page"|"technical_page"|"regulations"|null, "season": number|null,
 "cars": [{"name": string, "manufacturer": string|null, "classes": [string], "count": number|null, "library_name": string|null}],
 "notes": string}`;
}
// same rule as private.vehicle_key() (migration 0041): letters and digits only, LMGT3 = GT3
const carKey = (s: string) => norm(s).replace(/\s+/g, "").replace(/lmgt3/g, "gt3");
async function carsJob(series: any, runId: string) {
  const [pending] = await db(`proposals?series_id=eq.${series.id}&kind=eq.cars&status=eq.pending&select=id&limit=1`);
  if (pending) return { result: "no_change", summary: "Cars: a suggestion is already waiting in the Review queue.", usage: null, pages: [] };
  const library = await db(`vehicles?status=eq.approved&select=id,name&order=name`);
  const linked = new Set((await db(`series_vehicles?series_id=eq.${series.id}&select=vehicle_id`)).map((x: any) => x.vehicle_id));
  const year = new Date().getUTCFullYear();
  const { out, usage, trace } = await ask(CAR_RULES, carsPrompt(series, library, year), 12);
  const byKey = new Map<string, any>(library.map((v: any) => [carKey(v.name), v]));
  const seen = new Set<string>();
  const cars: any[] = [];
  for (const c of Array.isArray(out.cars) ? out.cars : []) {
    const name = String(c?.name || "").trim();
    if (!name || seen.has(carKey(name))) continue;
    seen.add(carKey(name));
    const lib = byKey.get(carKey(c.library_name || "")) || byKey.get(carKey(name));
    const str = (x: unknown) => (typeof x === "string" && x.trim() && !/^(null|unknown|n\/a)$/i.test(x.trim())) ? x.trim().slice(0, 200) : null;
    cars.push(lib
      ? { name: lib.name, vehicle_id: lib.id, in_library: true, linked: linked.has(lib.id), manufacturer: str(c.manufacturer), category: str(c.category), classes: (c.classes || []).map(String).slice(0, 8), count: Number.isFinite(+c.count) ? +c.count : null }
      // a new car joins the library without specs: the spec agent looks them up right away (Vehicles › Specs to review)
      : { name, in_library: false, manufacturer: str(c.manufacturer), category: str(c.category), classes: (c.classes || []).map(String).slice(0, 8), count: Number.isFinite(+c.count) ? +c.count : null });
  }
  // nothing to do: every car is already in the library and linked to this championship
  if (!cars.length || cars.every(c => c.in_library && c.linked)) {
    return { result: "no_change", summary: cars.length ? `Cars: all ${cars.length} already in the library.` : "Cars: no official entry list, teams page or regulations found.", usage, pages: [], trace: { ...trace, answer: out } };
  }
  // agent 5, checker: is each car model really on the entry list?
  const kind = ["entry_list", "teams_page", "technical_page", "regulations"].includes(out.source_kind) ? out.source_kind : "entry_list";
  const KIND_TXT: Record<string, string> = { entry_list: "the entry list", teams_page: "the official teams page", technical_page: "the official technical page", regulations: "the regulations" };
  let chk: any = okUrl(out.entry_list_url) ? await checkSource(out.entry_list_url, cars.map(c => kind === "entry_list" ? `${c.name} is entered` : `${c.name} races in this championship`)) : null;
  if (chk?.usage) { addUsage(usage, chk.usage); delete chk.usage; }
  const fresh = cars.filter(c => !c.in_library).length;
  await ins("proposals", { run_id: runId, series_id: series.id, kind: "cars",
    payload: { season: Number.isFinite(+out.season) ? +out.season : null, source_kind: kind, entry_list_url: okUrl(out.entry_list_url) ? out.entry_list_url : null, cars },
    evidence: { url: okUrl(out.entry_list_url) ? out.entry_list_url : (series.website_url || ""), excerpt: [`${cars.length} car model${cars.length > 1 ? "s" : ""} from ${KIND_TXT[kind]}, ${fresh} new to the library.`, String(out.notes || "").slice(0, 300)].filter(Boolean).join(" "), check: chk } });
  return { result: "proposal", summary: `Found: ${cars.length} car${cars.length > 1 ? "s" : ""} (${fresh} new to the library).`, usage, pages: [], trace: { ...trace, answer: out } };
}

// ---------- specs: the car spec sheet (decided 25 Nov 2026), one car per question, checked by an admin before fans see it ----------
// Every figure comes back as a number in a fixed unit; the database writes the text fans see (migration 0046).
const SPEC_RULES = `You fill in the spec sheet of ONE racing car or motorbike for Racelocker, an app that shows athletes' cars to their fans.
Every figure you give is published after an admin checks it, so it must be right, sourced and written exactly as asked.

Sources, in this order:
1. The manufacturer's or constructor's own official pages: technical sheets, customer-racing pages, press kits, homologation documents.
2. The championship's, organiser's or governing body's official technical pages (FIA, ACO, IMSA, SRO…).
3. The racing team's official pages.
4. Reliable motorsport press (e.g. sportscar365.com, dailysportscar.com, motorsport.com, autosport.com, the-race.com, racecar-engineering.com, endurance-info.com).
Never racing games, simulators, fan wikis, forums, sellers or classified ads. An encyclopedia page may help you find an official source but is never the source itself.

The sheet:
- name: the manufacturer's real model name, with the brand as the manufacturer writes it ("Cadillac V-Series.R", "BMW M4 GT3 Evo"), never a championship's class name ("LMGT3"). If the name we give you is not the real model name, put the real one in "suggested_name"; otherwise null.
- manufacturer: the brand only ("Cadillac", "ORECA", "Ligier").
- kind: what the vehicle is: "proto" (prototype: Hypercar, LMDh, GTP, LMP2, LMP3), "gt" (GT car), "rally" (rally car), "formula" (single-seater), "kart", "bike" (road racing motorcycle) or "dirtbike" (motocross, enduro, sand racing).
- engine: required.
  · engine_cc: displacement in cc (cm³), a whole number (a 5.5 L engine is 5500, a 125 cc kart engine is 125).
  · engine_layout: one of V6, V8, V10, V12, inline-3, inline-4, inline-6, flat-4, flat-6, V4, V-twin, parallel-twin, single-cylinder.
  · engine_aspiration: exactly one of "naturally aspirated", "turbo", "twin-turbo", "supercharged", "electric".
  · fully electric vehicles (Formula E, MotoE…): engine_aspiration "electric", engine_cc null, engine_layout = the motor set-up if the source gives it (e.g. "dual-motor"), otherwise null.
  · engine_maker: ONLY when the engine is built by a company other than the car's manufacturer: the company and its engine model code if known, nothing else, no brackets ("Gibson GK428", "Mecachrome V634"); otherwise null.
- hybrid: only if the car has a hybrid system: a short line with where it drives and its power as ONE number in kW (the higher if a range is given), e.g. "Rear-axle electric motor, 50 kW". No brand names in brackets. null if the car has none.
- power: required. ONE number, never a range: if two figures or a range are given, take the higher. For a hybrid, the combined total (engine + electric). Give the number in the unit the source uses in "power_value" and that unit in "power_unit" ("hp", "bhp", "kW" or "PS"); we convert it.
- drivetrain: required. "rwd", "awd" or "fwd". Karts are "rwd".
- gearbox: important. "gears": the number of forward gears (null for a kart with no gearbox). "gearbox_detail": the type, then the maker in brackets if known, e.g. "sequential, paddle-shift (Xtrac)"; "direct drive" for a kart with no gearbox.
- weight: required. ONE number in kg. If several weights are given (dry, minimum, with driver, with fuel), take the lightest: the dry or regulation minimum weight. Pounds: give "weight_value" and "weight_unit": "lb"; we convert.
- dimensions: length, width and height are required, wheelbase is optional but look for it. In millimetres. Inches: give the numbers and "dimension_unit": "in"; we convert.
- bop: true if the car races in a class whose performance is balanced by a Balance of Performance (GT3 incl. LMGT3, GTD and GTD Pro; GT4; TCR; Hypercar: LMH, LMDh and GTP). false for spec or open classes (LMP2, LMP3, F2, F3, karts, most single-seaters and bikes). A BoP car still gets its manufacturer's power and weight figures.
- sources: for every figure you give, the address of the page it comes from ({"engine": url, "power": url, "weight": url, "dimensions": url, "gearbox": url, "hybrid": url}).

Rules:
- Never guess and never estimate from a similar car: a figure no source gives is null, and say what is missing in "notes".
- The figures must be for THIS model (and this evolution: an "Evo" can differ from the original).
- Search and read as much as you need to fill the required fields (up to 6 searches and 6 pages), and stop once the sheet is complete.
- Finish with ONE fenced \`\`\`json code block that follows the requested schema, and nothing after it.`;
const specsPrompt = (c: any) => `Car: ${c.name}${c.manufacturer ? ` (manufacturer: ${c.manufacturer})` : ""}
${(c.classes || []).length ? `Races in classes: ${c.classes.join(", ")}\n` : ""}${c.kind ? `Kind set in our app: ${c.kind} (correct it if wrong)\n` : ""}${c.known ? `Already known (check, and keep unless a better source says otherwise): ${c.known}\n` : ""}Today: ${new Date().toISOString().slice(0, 10)}
JSON schema:
{"suggested_name": string|null, "manufacturer": string|null, "kind": "proto"|"gt"|"rally"|"formula"|"kart"|"bike"|"dirtbike"|null,
 "engine_cc": number|null, "engine_layout": string|null, "engine_aspiration": "naturally aspirated"|"turbo"|"twin-turbo"|"supercharged"|"electric"|null, "engine_maker": string|null,
 "hybrid": string|null, "power_value": number|null, "power_unit": "hp"|"bhp"|"kW"|"PS"|null, "drivetrain": "rwd"|"awd"|"fwd"|null,
 "gears": number|null, "gearbox_detail": string|null, "weight_value": number|null, "weight_unit": "kg"|"lb"|null,
 "length": number|null, "width": number|null, "height": number|null, "wheelbase": number|null, "dimension_unit": "mm"|"in"|null,
 "bop": boolean|null, "sources": {"engine": string|null, "hybrid": string|null, "power": string|null, "gearbox": string|null, "weight": string|null, "dimensions": string|null},
 "notes": string}`;
const LAYOUTS = ["V6", "V8", "V10", "V12", "inline-3", "inline-4", "inline-6", "flat-4", "flat-6", "V4", "V-twin", "parallel-twin", "single-cylinder", "single-motor", "dual-motor"];
const ASPIRATION = ["naturally aspirated", "turbo", "twin-turbo", "supercharged", "electric"];
const KINDS = ["proto", "gt", "rally", "formula", "kart", "bike", "dirtbike"];
// the required figures of the sheet (gearbox, hybrid and wheelbase are not required)
const SPEC_REQUIRED = ["kind", "engine_cc", "engine_layout", "engine_aspiration", "power_hp", "drivetrain", "weight_kg", "length_mm", "width_mm", "height_mm"];
// turn the AI's answer into the sheet: numbers in our units, fixed words, anything out of range dropped
function specSheet(o: any) {
  const num = (x: unknown, lo: number, hi: number) => { const n = Math.round(Number(x)); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
  const txt = (x: unknown, max = 120) => (typeof x === "string" && x.trim() && !/^(null|none|unknown|n\/a|-)$/i.test(x.trim())) ? x.trim().slice(0, max) : null;
  const pick = (x: unknown, list: string[]) => { const v = String(x ?? "").trim().toLowerCase(); return list.find(l => l.toLowerCase() === v) || null; };
  const s: any = {};
  s.kind = pick(o.kind, KINDS);
  s.engine_cc = num(o.engine_cc, 20, 20000);
  s.engine_layout = pick(String(o.engine_layout ?? "").replace(/^(i|l|straight)[- ]?(\d)$/i, "inline-$2"), LAYOUTS);
  s.engine_aspiration = pick(String(o.engine_aspiration ?? "").replace(/^(na|n\/a|atmospheric)$/i, "naturally aspirated").replace(/^twin[- ]?turbo(charged)?$/i, "twin-turbo").replace(/^turbo(charged)?$/i, "turbo").replace(/^(ev|bev|full[- ]?electric|electric( motors?)?)$/i, "electric"), ASPIRATION);
  s.engine_maker = txt(o.engine_maker, 60);
  s.hybrid = txt(o.hybrid, 120);
  const pv = Number(o.power_value), pu = String(o.power_unit || "hp").toLowerCase();
  const hp = !Number.isFinite(pv) || pv <= 0 ? null : pu === "kw" ? pv / 0.7457 : pu === "ps" ? pv * 0.7355 / 0.7457 : pv;
  s.power_hp = hp == null ? null : num(hp, 1, 5000);
  s.drivetrain = pick(o.drivetrain, ["rwd", "awd", "fwd"]);
  s.gears = num(o.gears, 1, 12);
  s.gearbox_detail = txt(o.gearbox_detail, 80);
  const wv = Number(o.weight_value);
  s.weight_kg = Number.isFinite(wv) && wv > 0 ? num(String(o.weight_unit || "kg").toLowerCase() === "lb" ? wv * 0.45359237 : wv, 20, 5000) : null;
  const k = String(o.dimension_unit || "mm").toLowerCase() === "in" ? 25.4 : 1;
  const dim = (x: unknown, lo: number, hi: number) => { const n = Number(x); return Number.isFinite(n) && n > 0 ? num(n * k, lo, hi) : null; };
  s.length_mm = dim(o.length, 500, 10000); s.width_mm = dim(o.width, 300, 5000); s.height_mm = dim(o.height, 300, 5000); s.wheelbase_mm = dim(o.wheelbase, 300, 8000);
  s.bop = typeof o.bop === "boolean" ? o.bop : null;
  const src = o.sources && typeof o.sources === "object" ? o.sources : {};
  s.sources = Object.fromEntries(Object.entries(src).filter(([, u]) => okUrl(u)).map(([f, u]) => [f, String(u)]));
  s.suggested_name = txt(o.suggested_name, 80);
  s.manufacturer = txt(o.manufacturer, 60);
  s.notes = txt(o.notes, 400);
  return s;
}
// a short line of what a car already has, so the agent checks it rather than starting from zero
const knownSpecs = (v: any) => [v.engine && `engine ${v.engine}`, v.power && `power ${v.power}`, v.weight && `weight ${v.weight}`, v.dimensions && `dimensions ${v.dimensions}`, v.gearbox && `gearbox ${v.gearbox}`, v.hybrid && `hybrid ${v.hybrid}`].filter(Boolean).join("; ");
async function specsJob(runId: string) {
  // up to 3 cars per run (one question each, on the strong model); the 15-minute tick picks up the rest and the weekly retries
  const cars = await db("rpc/cars_needing_specs", { method: "POST", body: JSON.stringify({ p_limit: 3 }) });
  const done = newUsage(), pages: string[] = [];
  let filled = 0, complete = 0;
  for (const v of cars || []) {
    await patch("vehicles", `id=eq.${v.id}`, { specs_tried_at: new Date().toISOString(), specs_attempts: (v.specs_attempts || 0) + 1 });
    let out: any = null;
    try { const r = await ask(SPEC_RULES, specsPrompt({ ...v, known: knownSpecs(v) }), 6, [STRONG], 6); addUsage(done, r.usage); out = r.out; } catch (_) { continue; }
    const s = specSheet(out || {});
    const found = Object.keys(s).filter(k => s[k] != null && !["sources", "notes", "suggested_name", "manufacturer"].includes(k) && !(k === "bop" && s[k] === false));
    if (!found.length) continue;
    // what the sheet still misses once these figures are in (an admin sees it; a later try looks again)
    const elec = (s.engine_aspiration ?? v.engine_aspiration) === "electric";
    const missing = SPEC_REQUIRED.filter(k => s[k] == null && v[k] == null && !(elec && (k === "engine_cc" || k === "engine_layout")));
    Object.values(s.sources).forEach((u: any) => pages.push(u));
    // nothing is published yet: it waits for an admin (Vehicles › Specs to review)
    await patch("vehicles", `id=eq.${v.id}`, { specs_pending: { ...s, missing, found_at: new Date().toISOString() } });
    filled++; if (!missing.length) complete++;
  }
  const n = (cars || []).length;
  return { result: filled ? "proposal" : "no_change", summary: n ? `Specs: found for ${filled} of ${n} car${n > 1 ? "s" : ""}${filled ? ` (${complete} complete)` : ""}.` : "Specs: every car already has its specs.", usage: done, pages: [...new Set(pages)].slice(0, 20) };
}
async function specsStart() {
  const [run] = await ins("check_runs", { series_id: null, kind: "specs", result: "running", pages: [] });
  const job = (async () => {
    try { const r = await specsJob(run.id); await patch("check_runs", `id=eq.${run.id}`, { result: r.result === "proposal" ? "no_change" : r.result, summary: r.summary, usage: r.usage, pages: r.pages, finished_at: new Date().toISOString() }); }
    catch (e) { await patch("check_runs", `id=eq.${run.id}`, { result: "error", error: String((e as Error).message || e).slice(0, 500), finished_at: new Date().toISOString() }); }
  })();
  // @ts-ignore EdgeRuntime is provided by Supabase
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job); else await job;
  return json({ run_id: run.id });
}

// a timetable that contradicts the championship's class format -> a suggestion in the Review queue (never automatic)
async function suggestClassFormat(series: any, sessions: any[], runId: string, from: string, url: unknown) {
  const sh = classShape(sessions);
  const cur = series.class_format || "none";
  // one timetable can't prove there are no classes (it may cover one class only): only none -> classes, or shared <-> separate
  if (sh.total < 4 || sh.guess === "none" || sh.guess === cur) return false;
  const [pending] = await db(`proposals?series_id=eq.${series.id}&kind=eq.class_format&status=eq.pending&select=id&limit=1`);
  if (pending) return false;
  const classes = [...new Set([...(series.classes || []), ...sh.classes])];
  await ins("proposals", { run_id: runId, series_id: series.id, kind: "class_format",
    payload: { class_format: sh.guess, classes, sessions_read: sh.total, class_specific: sh.specific, examples: sessions.slice(0, 8).map((x: any) => `${x.label}${x.category ? ` · ${x.category}` : ""}`), from },
    evidence: { url: okUrl(url) ? url : (series.website_url || ""), excerpt: `${from}: ${sh.specific} of ${sh.total} sessions are for one class only (${sh.classes.join(", ")}). The championship is set to "${cur}".` } });
  return true;
}

// ---------- class structure agent: which classes, and do they share sessions? (reads past timetables and results) ----------
function classFormatPrompt(series: any, year: number, src: any = null) {
  return `Championship: ${series.name}${series.short_name && series.short_name !== series.name ? ` (${series.short_name})` : ""}
Sport category: ${series.sport}
Official website: ${series.website_url || "unknown"}
${(series.classes || []).length ? `Classes we have so far: ${series.classes.join(", ")}\n` : ""}Today: ${new Date().toISOString().slice(0, 10)}
${src?.agent_instructions ? `Instructions from the whatsthelink team (they take priority):\n${src.agent_instructions}\n` : ""}Task: understand how this championship's classes (categories) work. Past events are the best evidence: the next timetable may not be out yet.
Official sources only: the championship's or organiser's website, official documents (PDF results, timetables, entry lists, supplementary regulations), or the official timing provider.
1. The classes: open the official RESULTS (race classification) of the most recent race of this championship already raced (${year} or ${year - 1}). Results list every car with its class / category / cup column (e.g. "Pro", "Gold", "Silver", "Bronze", "Pro-Am", "LMP2"): collect every value of that column. If the championship has different kinds of events (e.g. GT World Challenge Sprint and Endurance rounds), read the results of one event of each kind, because some categories only race in one kind (e.g. the Gold Cup only in Endurance). The latest entry list helps too.
2. List the classes (categories) of this championship, with the short names the championship uses (e.g. KZ2, OK, OKJ, MINI; or Hypercar, LMP2, LMP3, LMGT3; or Pro, Gold, Silver, Bronze).
   A class is any group with its own classification and podium under this championship's name: a different kind of car (e.g. Hypercar, LMP2, LMGT3; KZ2, OK karts), or a category by FIA driver rating in the same cars (e.g. GT World Challenge Pro / Gold / Silver / Bronze Cup, ELMS LMP2 Pro/Am, EEPC Bronze Cup). Driver-rating categories race in the same sessions, so they are "shared" (an extra session for one of them, e.g. a Bronze-driver practice, is fine).
   Groups that race SEPARATELY under this championship's name, each with its own races and title, are classes too, with the format "separate": karting categories, or e.g. sand racing's Motos / Juniors / Espoirs / Quads / Vintage / Amateurs. Include every such group of this championship (also its youth, junior, quad or vintage races), not only the main one: athletes in each of them use our app.
   NOT classes: separate championships that only share the weekend, each with its own title (e.g. MotoGP, Moto2 and Moto3; WorldSBK and WorldSSP; F1 and F2).
   NOT classes: rookie, junior, women's or other trophies and standings for drivers racing in the same cars and the same classification (e.g. a "Rookie Cup", "Rookie", "Woman" or "Absolute"/"Overall" label): those drivers still race for the overall. Leave them out of "classes".
3. Decide the format from the official timetable of a recent event:
   - "none": one class only.
   - "shared": the classes race together in the same races (and mostly the same practice); a few sessions may be for one class only (e.g. qualifying per class).
   - "separate": each class has its own practice, qualifying and races (e.g. karting categories).
   Count, on that timetable, the sessions for one class only and the sessions for everyone.
3b. Check the classes against the official REGULATIONS (sporting regulations, category article): every class or category the rules define must be in your answer, even when it has no results or standings of its own. Often the main class (e.g. the biggest engines, the Pro class) has no separate classification: its riders are simply the overall / scratch classification. Give such a class its official name from the rules (e.g. "CFS 1"), never "Scratch"; only if the rules give the main class no name at all, call it "Overall". List these classes in "overall_only" so the team can check them.
4. Only for "separate": inside a group, are there several classes that race TOGETHER in that group's race, each with its own classification and podium (e.g. sand racing Motos: CFS-1, CFS-2, CFS-3, CFS-F, CFS-V by engine size, women and veterans; karting KZ2 with KZ2 Under 18 and KZ2 Masters)? List them per group, with the championship's short names. Leave out rookie / overall / scratch labels. A group without such classes is left out.
5. Does every class race at every round? Junior, Masters, rookie, ladies and one-make cups often only go to some rounds of the season (e.g. a junior championship with its own shorter calendar inside the main one), and some karting or sand-racing categories skip rounds. For every class that does NOT race at every round, give its official calendar page and the names of the rounds it races at, for the NEWEST season already announced (if next season's calendar is out, use next season, not the one just finished: search the official site and its news for "<class> <next year> calendar" and the official announcement of next season's calendar, which usually says which rounds each class goes to). Use the class's own page or document if it has one, else the main calendar or announcement showing it, and give that season in "season". A class that races at every round is left out of "partial".
JSON schema:
{"class_format": "none"|"shared"|"separate", "classes": [string], "partial": [{"class": "<a class from classes>", "season": "YYYY" or "YYYY-YYYY", "calendar_url": string|null, "rounds": [string]}] (step 5), "groups": {"<a class from classes>": [string]}|null (step 4), "overall_only": [string] (classes from step 3b with no classification of their own: their results are the overall / scratch), "regulations_url": string|null, "evidence_url": string|null, "evidence_event": string|null, "results_urls": [string], "sessions_read": number|null, "class_specific": number|null, "examples": [string], "reason": string}`;
}
const CLASS_DEEP = `\nA first look found fewer than two classes. Look harder before answering "none": open the official race results (classification) of the last two or three races, also PDFs and the official timing provider's results, and read the class / category / cup column of every car.`;
async function classFormatJob(series: any, runId: string, src: any = null) {
  const [pending] = await db(`proposals?series_id=eq.${series.id}&kind=eq.class_format&status=eq.pending&select=id&limit=1`);
  if (pending) return { result: "no_change", summary: "Classes: a suggestion is already waiting in the Review queue.", usage: null, pages: [] };
  let { out, usage, trace } = await ask(SYS(), classFormatPrompt(series, new Date().getUTCFullYear(), src), 12);
  // fewer than two classes found: one deeper look in the results with the stronger model
  if (!(Array.isArray(out.classes) && out.classes.filter(Boolean).length >= 2)) {
    try { const d = await ask(SYS(), classFormatPrompt(series, new Date().getUTCFullYear(), src) + CLASS_DEEP, 14, [STRONG]); addUsage(usage, d.usage); addTrace(trace, d.trace); if (Array.isArray(d.out.classes) && d.out.classes.filter(Boolean).length >= 2) out = d.out; } catch (_) { /* keep the first answer */ }
  }
  const fmt = ["none", "shared", "separate"].includes(out.class_format) ? out.class_format : null;
  const ovOnly = new Set((Array.isArray(out.overall_only) ? out.overall_only : []).map((c: any) => String(c || "").trim().toLowerCase()).filter(Boolean));
  const keep = (c: string) => !TROPHY.test(c) || ovOnly.has(c.toLowerCase());
  const classes = [...new Set((Array.isArray(out.classes) ? out.classes : []).map((c: any) => String(c || "").trim()).filter(Boolean).filter(keep))].slice(0, 30) as string[];
  if (!fmt || (fmt !== "none" && classes.length < 2)) return { result: "no_change", summary: "Classes: no official timetable or results found to tell.", usage, pages: [], trace: { ...trace, answer: out } };
  const k = (x: string) => x.toUpperCase().replace(/[^A-Z0-9]/g, "");
  // classes inside a group (separate format only): keys are groups we listed, two classes at least
  const groups: Record<string, string[]> = {};
  if (fmt === "separate" && out.groups && typeof out.groups === "object") for (const [g, v] of Object.entries(out.groups)) {
    const key = classes.find(c => k(c) === k(String(g))); if (!key || !Array.isArray(v)) continue;
    const sub = [...new Set(v.map((x: any) => String(x || "").trim()).filter(Boolean).filter((x: string) => keep(x) && (!/^(scratch|overall|absolute|general)$/i.test(x) || ovOnly.has(x.toLowerCase()))))].slice(0, 12) as string[];
    if (sub.length >= 2) groups[key] = sub;
  }
  // classes that only race some rounds (step 5): a hint for the calendar agent and the round-by-round check
  const partial = (Array.isArray(out.partial) ? out.partial : []).map((x: any) => ({ class: classes.find(c => k(c) === k(String(x?.class || ""))), season: String(x?.season || "").match(/\d{4}(\s*-\s*\d{4})?/)?.[0]?.replace(/\s/g, "") || null, calendar_url: okUrl(x?.calendar_url) ? x.calendar_url : null, rounds: (Array.isArray(x?.rounds) ? x.rounds : []).map((r: any) => String(r || "").trim().slice(0, 120)).filter(Boolean).slice(0, 40) })).filter((x: any) => x.class).slice(0, 12);
  const gk = (g: any) => JSON.stringify(Object.keys(g || {}).sort().map(x => [k(x), (g[x] || []).map(k).sort()]));
  const same = fmt === (series.class_format || "none") && (fmt === "none" || (classes.length === (series.classes || []).length && classes.every(c => (series.classes || []).some((x: string) => k(x) === k(c))))) && gk(groups) === gk(series.class_groups);
  if (same) return { result: "no_change", summary: `Classes: unchanged (${fmt}${classes.length ? ": " + classes.join(", ") : ""}).`, usage, pages: [], trace: { ...trace, answer: out } };
  // agent 5, checker: is each class really on that timetable / results page?
  const proofUrl = (Array.isArray(out.results_urls) ? out.results_urls : []).find(okUrl) || out.evidence_url;
  let chk: any = okUrl(proofUrl) && classes.length ? await checkSource(proofUrl, classes.map(c => `the class or category "${c}"`)) : null;
  if (chk?.usage) { addUsage(usage, chk.usage); delete chk.usage; }
  await ins("proposals", { run_id: runId, series_id: series.id, kind: "class_format",
    payload: { class_format: fmt, classes: fmt === "none" ? [] : classes, groups, ...(partial.length ? { partial } : {}), overall_only: [...classes, ...Object.values(groups).flat()].filter(c => ovOnly.has(c.toLowerCase())), regulations_url: okUrl(out.regulations_url) ? out.regulations_url : null, sessions_read: Number.isFinite(+out.sessions_read) ? +out.sessions_read : null, class_specific: Number.isFinite(+out.class_specific) ? +out.class_specific : null, examples: (out.examples || []).map(String).slice(0, 8), from: out.evidence_event ? String(out.evidence_event).slice(0, 120) : null },
    evidence: { url: okUrl(out.evidence_url) ? out.evidence_url : (series.website_url || ""), excerpt: String(out.reason || "").slice(0, 500), check: chk } });
  return { result: "proposal", summary: `Found: classes (${fmt}${classes.length ? ": " + classes.join(", ") : ""}${Object.keys(groups).length ? `; inside ${Object.keys(groups).map(g => `${g}: ${groups[g].join(", ")}`).join("; ")}` : ""}${partial.length ? `; only some rounds: ${partial.map((x: any) => `${x.class}${x.rounds.length ? ` (${x.rounds.length}${x.season ? ` in ${x.season}` : ""})` : ""}`).join(", ")}` : ""}).`, usage, pages: [], trace: { ...trace, answer: out } };
}

// how long this championship's sessions usually last, from its approved official timetables that showed the lengths
// (free; used only when a timetable gives start times and nothing else)
// championships timed by Al Kamel (WEC, ELMS, Asian Le Mans…): the lengths printed on their latest published timetable PDF
async function akLengths(series: any) {
  const rs = series.results_source || {};
  if (rs.provider !== "alkamel" || !rs.client) return [];
  const AK = "https://files.alkamelcloud.com/", url = (r: string) => r.startsWith("http") ? r : AK + r.split("/").map(encodeURIComponent).join("/");
  try {
    const idx = await (await fetch(`${AK}${rs.client}/manifests/results.json`)).json();
    const files: string[] = [], walk = (n: any[]) => { for (const f of n || []) { if (f?.url) files.push(f.url); walk(f?.children); } };
    for (const se of (idx?.seasons || []).slice(-2)) { try { walk((await (await fetch(url(se.manifestUrl))).json())?.folders); } catch (_) { /* skip */ } }
    const tt = files.filter(u => /event info\/.*timetable.*\.pdf$/i.test(u)).pop();
    if (!tt) return [];
    const r = await fetch(url(tt)); if (!r.ok) return [];
    const { extractText, getDocumentProxy } = await import("https://esm.sh/unpdf@0.12.1");
    const { text } = await extractText(await getDocumentProxy(new Uint8Array(await r.arrayBuffer())), { mergePages: true });
    const who = norm(rs.folder || series.name), out: any[] = [];
    for (const m of String(text).matchAll(/(\d{1,2}:\d{2})\s+(\d{1,2}:\d{2})\s+([^\n]{3,140}?)\s+(\d{1,4})\s*['’′]/g)) {
      const what = norm(m[3]); if (who && !what.includes(who)) continue;
      // a line can carry the end of the line before it ("... 10 10 11 40 free practice 1"): keep what follows the last times
      const label = what.replace(/^.*\b\d{1,2} \d{2} \d{1,2} \d{2}\b/, " ").replace(who, " ").replace(/\s+/g, " ").trim();
      if (/director|inspection|briefing|check|walk|exercise|shoot|photo|scrutineering|parade|autograph/.test(label)) continue;
      const type = /warm/.test(label) ? "warmup" : /qualif|hyperpole/.test(label) ? "qualifying" : /practice|essais/.test(label) && !/private|test/.test(label) ? "practice" : /\brace\b|hours of/.test(label) ? "race" : "";
      if (type && +m[4] > 0) out.push({ type, label, duration_min: +m[4], end_estimated: false });
    }
    return out;
  } catch (_) { return []; }
}
async function usualLengths(series: any) {
  const seriesId = series.id;
  const props: any[] = await db(`proposals?series_id=eq.${seriesId}&kind=eq.timetable&status=eq.approved&select=payload&order=reviewed_at.desc.nullslast&limit=20`).catch(() => []) || [];
  const key = (x: any) => `${x.type}:${norm(String(x.label || "").replace(/\s+-\s+.*$/, "")).replace(/\b(\d+|session|free|first|second|third|fourth)\b/g, " ").replace(/\s+/g, " ").trim()}`;
  const by = new Map<string, number[]>(), byType = new Map<string, number[]>();
  const past = props.flatMap(p => p.payload?.sessions || []);
  // nothing learned yet: the timing company's latest timetable
  for (const x of past.some((x: any) => !x.end_estimated && +x.duration_min > 0) ? past : await akLengths(series)) {
    if (x.end_estimated || !(+x.duration_min > 0)) continue;
    (by.get(key(x)) || by.set(key(x), []).get(key(x))!).push(+x.duration_min);
    (byType.get(x.type) || byType.set(x.type, []).get(x.type)!).push(+x.duration_min);
  }
  const med = (a?: number[]) => a && a.length ? [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)] : 0;
  return (x: any) => med(by.get(key(x))) || ((byType.get(x.type) || []).length >= 2 ? med(byType.get(x.type)) : 0);
}
async function computeSchedule(ev: any, series: any, src: any, current: any[], models = [FAST, STRONG]) {
  const v = ev.venues || {};
  // the race's own broadcast page is only published in the days before the race
  const raceWeek = Math.round((new Date(ev.start_date + "T12:00:00Z").getTime() - Date.now()) / 864e5) <= 7;
  const user = checkPrompt(ev, series, src, v, raceWeek);
  let { out, usage, trace } = await ask(SYS(), user, models.length === 1 ? 10 : 8, models);
  // close to the race and still nothing: one more, deeper look with the stronger model
  const daysToStart = Math.round((new Date(ev.start_date + "T12:00:00Z").getTime() - Date.now()) / 864e5);
  if (models.length > 1 && !(out.timetable_found && (out.sessions || []).length) && daysToStart <= 10 && daysToStart >= -1) {
    try { const deep = await ask(SYS(), user + DEEP, 10, [STRONG]); addUsage(usage, deep.usage); addTrace(trace, deep.trace); if (deep.out.timetable_found && (deep.out.sessions || []).length) out = deep.out; } catch (_) { /* keep the first answer */ }
  }
  const ctz = v.timezone && validTz(v.timezone) ? v.timezone : "";
  let zone = ctz ? pageZone(out.times_zone, ctz) : "";
  let zoneDoubt = false;
  if (ctz && zone !== ctz && !(await zoneBacked(out.zone_label, out.source_url))) { zone = ctz; zoneDoubt = true; }
  const conv = !!ctz && zone !== ctz;
  const zoneNote = conv ? ` (times converted from ${out.times_zone} to local ${ctz})` : zoneDoubt || (String(out.times_zone || "").toLowerCase() === "unknown" && !/\.pdf(\?|$)/i.test(out.source_url || "")) ? " (the page didn't say which time zone: kept as shown, check the times)" : "";
  if (isTbc(out.excerpt)) out.timetable_found = false;
  let sessions = cleanSessions(conv ? toCircuitTime(out.sessions, zone, ctz) : out.sessions, ev.start_date, ev.end_date);
  let zoneFix = "";
  // the page's own exact timestamps, when it has them, settle the time zone
  if (ctz && (out.sessions || []).length) {
    const stamps = await pageStamps(out.source_url, ctz, ev.start_date, ev.end_date);
    if (stamps.size >= 2) {
      const hits = (l: any[]) => l.filter(x => stamps.has(String(x.local_start).replace("T", " ").slice(0, 16))).length;
      const options = [
        { list: sessions, note: "" },
        { list: cleanSessions(out.sessions, ev.start_date, ev.end_date), note: " (checked against the page's own timestamps: times are local)" },
        { list: cleanSessions(toCircuitTime(out.sessions, "UTC", ctz), ev.start_date, ev.end_date), note: ` (checked against the page's own timestamps: converted from UTC to local ${ctz})` },
      ];
      const best = options.reduce((a, o) => hits(o.list) > hits(a.list) ? o : a, options[0]);
      if (best !== options[0] && hits(best.list) > 0) { sessions = best.list; zoneFix = best.note; }
      else if (hits(options[0].list) > 0) zoneFix = " (checked against the page's own timestamps)";
    }
  }
  // safety net: zone not stated, but read as UTC the times match what we already have -> the page was showing UTC
  if (!zoneFix && !conv && ctz && ctz !== "UTC" && String(out.times_zone || "").toLowerCase() === "unknown" && current.length) {
    const asUtc = cleanSessions(toCircuitTime(out.sessions, "UTC", ctz), ev.start_date, ev.end_date);
    const starts = (l: any[]) => JSON.stringify(l.map(s => String(s.local_start).replace("T", " ").slice(0, 16)).sort());
    if (starts(asUtc) === starts(current)) { sessions = asUtc; zoneFix = ` (times were shown in UTC: converted to local ${ctz})`; }
  }
  if (!(out.timetable_found && sessions.length)) sessions = [];
  if (series.sport !== "rally" && sessions.some((x: any) => x._def)) {   // rally stages: their length comes from the rally's own timing
    const usual = await usualLengths(series);
    const hrs = parseFloat((String(ev.duration_label || "").match(/(\d+(?:\.\d+)?)\s*(?:h|hours?|heures|ore|stunden)\b/i) || String(ev.name || "").match(/(\d+(?:\.\d+)?)\s*(?:h|hours?|heures|ore|stunden)\b/i) || [])[1]);
    sessions = sessions.map((x: any) => { if (!x._def) return x; const u = x.type === "race" && hrs > 0 && hrs <= 30 ? Math.round(hrs * 60) : usual(x); return u ? { ...x, duration_min: u } : x; });
  }
  sessions = sessions.map(({ _def, ...x }: any) => ({ ...x, category: fixCategory(x.category, series.classes) }));
  out.complete_classes = (Array.isArray(out.complete_classes) ? out.complete_classes : []).flatMap((c: any) => String(fixCategory(c, series.classes) || "").split(/\s*,\s*/)).filter(Boolean);
  return { out, usage, trace, sessions, zoneNote, zoneFix, raceWeek };
}
async function checkEvent(ev: any, series: any, src: any, runId: string, kind = "manual") {
  // the official timetable you approved for this race: the agent sticks to it (no news articles, no new web search while it's there)
  const [ap] = await db(`proposals?event_id=eq.${ev.id}&kind=eq.timetable&status=eq.approved&select=evidence&order=reviewed_at.desc.nullslast&limit=1`).catch(() => [null]) || [];
  const apUrl = ap?.evidence?.url;
  const anchor = okUrl(apUrl) && (ap.evidence.source ? ap.evidence.source.trusted : officialHosts(series, src).has(rootHost(apUrl))) ? apUrl : null;
  if (kind === "daily" || kind === "weekly") {
    // skip the AI while the pages stay the same. With an approved official timetable, as long as it and the race page don't change
    // (a new version, or a new file linked from the race page, changes them); otherwise still asked at least every other day in race week
    const same = await unchanged(`event_id=eq.${ev.id}`, anchor ? 30 : kind === "daily" ? 2 : 8);
    if (same) return { result: "skipped_unchanged", summary: SKIPPED, usage: null, pages: same };
  }
  const current = await db(`sessions?event_id=eq.${ev.id}&select=label,type,local_start,duration_min,category,km&order=local_start`);
  let { out, usage, trace, sessions, zoneNote, zoneFix, raceWeek } = await computeSchedule({ ...ev, _anchor: anchor }, series, src, current);
  const props: string[] = [];
  const withCls = (series.classes || []).length > 1;
  const k1 = (x: any) => String(x.local_start).replace("T", " ").slice(0, 16) + (withCls ? " " + (x.category || "") : "");
  const key = (l: any[]) => JSON.stringify(l.map(k1).sort());
  // the same, with each session's type and a rally stage's length
  const full = (l: any[]) => JSON.stringify(l.map((x: any) => `${k1(x)}|${x.type || "other"}|${x.km || ""}`).sort());
  const curBy = new Map<string, any>(current.map((x: any) => [k1(x), x]));
  // Never downgrade what we have:
  // - a complete official timetable may move, add and remove sessions (it replaces the list);
  // - any other OFFICIAL source (a news article on the official site, a partial official timetable) may MOVE a session
  //   we have (e.g. "race moved to 15:00") and add missing ones, never remove or merge sessions;
  // - another site (press, fans…) may only add sessions we don't have.
  // A known session length is never replaced by an estimate.
  const nl = (t: unknown) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const rules = (list: any[], o: any) => {
    const info = sourceInfo(o, series, src);
    // never drop what we know: a session at the same time keeps its class when the new version doesn't give one
    const t16 = (x: any) => String(x.local_start).replace("T", " ").slice(0, 16);
    const byTime = new Map<string, any[]>();
    for (const c of current) byTime.set(t16(c), [...(byTime.get(t16(c)) || []), c]);
    let l = list.map((x: any) => { if (!withCls || x.category) return x; const at = byTime.get(t16(x)) || []; return at.length === 1 && at[0].category ? { ...x, category: at[0].category } : x; });
    l = l.map((x: any) => { const c = curBy.get(k1(x)); return c && x.end_estimated ? { ...x, duration_min: c.duration_min, end_estimated: false } : x; });
    // classes still missing where we know them: this version has less information, so it can't replace ours
    const lost = withCls && l.some((x: any) => !x.category && (byTime.get(t16(x)) || []).some((c: any) => c.category));
    let note = lost ? " (this version doesn't give the classes of some sessions: yours are kept)" : "";
    if (current.length && (lost || !(info.trusted && o.complete !== false))) {
      const newKeys = new Set(l.map(k1));
      // sessions we have that this source no longer shows at their time: a new time for one of them may be a move
      const free = current.filter((c: any) => !newKeys.has(k1(c)));
      const moved = new Map<any, any>(), adds: any[] = [];
      // a session at a time we already have (only its class missing) is not new
      for (const x of l.filter((x: any) => !curBy.has(k1(x)) && !(withCls && !x.category && byTime.has(t16(x))))) {
        const same = free.filter((c: any) => !moved.has(c) && (c.type || "other") === (x.type || "other") && (!withCls || (c.category || "") === (x.category || "")));
        const named = same.filter((c: any) => nl(c.label) && (nl(c.label) === nl(x.label) || nl(c.label).includes(nl(x.label)) || nl(x.label).includes(nl(c.label))));
        const c = named.length === 1 ? named[0] : same.length === 1 ? same[0] : null;
        if (c) moved.set(c, x);          // the same session at a new time
        else if (!same.length) adds.push(x);   // a session we don't have at all
        // several possible matches: unclear, left alone
      }
      const canMove = info.official;
      const kept = current.map((c: any) => {
        const x = canMove ? moved.get(c) : null;
        return x ? { ...c, local_start: String(x.local_start).replace("T", " ").slice(0, 16), duration_min: x.end_estimated ? c.duration_min : (x.duration_min || c.duration_min) }
                 : { ...c, local_start: String(c.local_start).replace("T", " ").slice(0, 16) };
      });
      const nMoved = canMove ? moved.size : 0;
      l = nMoved || adds.length ? [...kept, ...adds].sort((a: any, b: any) => String(a.local_start).localeCompare(String(b.local_start))) : [];
      const what = [nMoved && `moves ${nMoved} session${nMoved > 1 ? "s" : ""}`, adds.length && `adds ${adds.length} session${adds.length > 1 ? "s" : ""}`].filter(Boolean).join(" and ");
      note = (what ? ` (${what} only: ${canMove ? "an official source that isn't the complete timetable can't remove or merge sessions" : `a ${info.label.toLowerCase()} can only add sessions you don't have`})` : "") + note;
    } else if (current.length && l.length < current.length) note = ` (the official timetable has ${current.length - l.length} session${current.length - l.length > 1 ? "s" : ""} fewer than now)`;
    return { list: l, note, info };
  };
  if (sessions.length) {
    let r = rules(sessions, out);
    const changed = (l: any[]) => {
      const lens = JSON.stringify([...l].sort((a, b) => String(a.local_start).localeCompare(String(b.local_start))).map(x => x.end_estimated ? null : x.duration_min));
      const curLens = JSON.stringify(current.map((x: any) => x.duration_min));
      const changedLens = current.length === l.length && JSON.parse(lens).some((d: any, i: number) => d !== null && d !== JSON.parse(curLens)[i]);
      // rally: same times, but now with stage types and lengths (e.g. a timetable saved before rally stages existed)
      const rallyDetails = series.sport === "rally" && current.length === l.length && full(l) !== full(current);
      return l.length > 0 && (key(l) !== key(current) || changedLens || rallyDetails);
    };
    if (changed(r.list)) {
      // agent 5, checker: the times as the page shows them (before any time-zone conversion), looked up again on the source
      const rawOf = (o: any) => (o.sessions || []).filter((x: any) => x?.label && x?.local_start).map((x: any) => `${x.label}${x.category ? ` (${x.category})` : ""}: ${x.local_start}${x.local_end ? ` to ${String(x.local_end).slice(11)}` : ""}`);
      let chk: any = await checkSource(out.source_url, rawOf(out));
      if (chk?.usage) { addUsage(usage, chk.usage); delete chk.usage; }
      // nothing confirmed on the source: one more search with the stronger model, and keep it if its source confirms it
      if (chk && chk.total > 0 && chk.found === 0) {
        try {
          const r2 = await computeSchedule({ ...ev, _anchor: anchor }, series, src, current, [STRONG]); addUsage(usage, r2.usage); addTrace(trace, r2.trace);
          if (r2.sessions.length) {
            const chk2: any = await checkSource(r2.out.source_url, rawOf(r2.out), [STRONG]);
            if (chk2?.usage) { addUsage(usage, chk2.usage); delete chk2.usage; }
            if (chk2 && chk2.found > 0) { out = r2.out; sessions = r2.sessions; zoneNote = r2.zoneNote; zoneFix = r2.zoneFix; chk = { ...chk2, retried: true }; r = rules(sessions, out); }
            else chk = { ...chk, retried: true };
          }
        } catch (_) { /* keep the first answer */ }
      }
      // the same timetable was rejected before, or already waits for review: not again
      const before = await earlier("timetable", `event_id=eq.${ev.id}`);
      // same times as one waiting for review, but now with a session's type or a rally stage's length: that one is updated
      const [waiting] = changed(r.list) ? await db(`proposals?event_id=eq.${ev.id}&kind=eq.timetable&status=eq.pending&select=id,payload&order=created_at.desc&limit=1`).catch(() => []) || [] : [];
      const lens = (l: any[]) => JSON.stringify(l.map((x: any) => `${k1(x)}|${x.duration_min}`).sort());
      if (waiting && key(waiting.payload?.sessions || []) === key(r.list) && (full(waiting.payload?.sessions || []) !== full(r.list) || lens(waiting.payload?.sessions || []) !== lens(r.list))) {
        await patch("proposals", `id=eq.${waiting.id}`, { run_id: runId, payload: { ...waiting.payload, sessions: r.list } });
        props.push(`timetable details (${r.list.length} sessions)`);
      } else if (changed(r.list) && !before.some((p: any) => (series.sport === "rally" ? full : key)(p.payload?.sessions || []) === (series.sport === "rally" ? full : key)(r.list))) {
        await ins("proposals", { run_id: runId, series_id: series.id, event_id: ev.id, kind: "timetable", payload: { sessions: r.list }, evidence: { url: out.source_url || series.website_url || "", source: r.info, excerpt: (out.excerpt || "") + (zoneFix || zoneNote) + r.note + (out.complete === false ? " (only part of the timetable is published yet: the search goes on)" : ""), check: chk || undefined } });
        props.push(`timetable (${r.list.length} sessions)`);
      }
    }
    if (await suggestClassFormat(series, sessions, runId, `${ev.name} timetable`, out.source_url)) props.push("class format (from this timetable)");
  }
  // agent 4, where to watch this race: once per race week (race pages get published then), each link checked on its page
  let watchUrl: string | null = null, timingUrl: string | null = null, watchLooked = false;
  if (raceWeek) {
    const since = new Date(Date.now() - 6 * 864e5).toISOString();
    const [looked] = await db(`check_runs?event_id=eq.${ev.id}&ran_at=gte.${since}&trace->>watch_looked=eq.true&select=id&limit=1`).catch(() => [null]) || [];
    if (!looked) {
      watchLooked = true;
      try { const w = await ask(SYS(), raceWatchPrompt(ev, series), 4); addUsage(usage, w.usage); addTrace(trace, w.trace); watchUrl = okUrl(w.out.watch_url) ? w.out.watch_url : null; timingUrl = okUrl(w.out.timing_url) ? w.out.timing_url : null; } catch (_) { /* next race week */ }
    }
  }
  if (sameUrl(watchUrl, series.stream_url) || sameUrl(watchUrl, series.broadcasters_url)) watchUrl = null;
  if (sameUrl(timingUrl, series.timing_url) || sameUrl(timingUrl, watchUrl) || sameUrl(timingUrl, series.stream_url)) timingUrl = null;
  const wl: any = {};
  if (watchUrl && !sameUrl(watchUrl, ev.watch_url)) wl.watch_url = watchUrl;
  if (timingUrl && !sameUrl(timingUrl, ev.timing_url)) wl.timing_url = timingUrl;
  if (Object.keys(wl).length) {
    const before = await earlier("watch_link", `event_id=eq.${ev.id}`);
    for (const k of Object.keys(wl)) if (before.some((p: any) => sameUrl(p.payload?.[k], wl[k]))) delete wl[k];
  }
  const quotes: string[] = [];
  for (const k of Object.keys(wl)) {
    const c = await linkCheck(wl[k], k === "timing_url" ? LINK_WHAT.timing_url : LINK_WHAT.watch_url.replace("this race", ev.name));
    if (c.usage) addUsage(usage, c.usage);
    if (!c.ok) delete wl[k]; else if (c.quote) quotes.push(`“${c.quote}”`);
  }
  if (Object.keys(wl).length) {
    await ins("proposals", { run_id: runId, series_id: series.id, event_id: ev.id, kind: "watch_link", payload: wl, evidence: { url: wl.watch_url || wl.timing_url, excerpt: quotes.join(" · ") || [wl.watch_url && `Broadcast page for ${ev.name}`, wl.timing_url && `Live timing for ${ev.name}`].filter(Boolean).join(" · ") } });
    props.push([wl.watch_url && "this race's broadcast page", wl.timing_url && "this race's live timing"].filter(Boolean).join(", "));
  }
  const summary = props.length ? `Found: ${props.join(", ")}.` : out.timetable_found ? "Nothing new: timetable unchanged." : "Timetable not published yet.";
  return { result: props.length ? "proposal" : "no_change", summary, usage, pages: await fingerprint([anchor || out.source_url, out.race_page_url, ...(src?.urls || []).map((u: any) => u.url)]), trace: { ...trace, answer: out, watch_looked: watchLooked || undefined } };
}


// ---------- agent tests: run a task on a case of the answer key, without filing anything, and score it ----------
const KEY_URL = "https://raw.githubusercontent.com/Birel22/racenxt/main/agent-tests/answer_key.json";
async function syncCases() {
  const r = await fetch(KEY_URL + "?t=" + Date.now(), { headers: { "Cache-Control": "no-cache" } });
  if (!r.ok) throw new Error("answer key not reachable");
  const key = await r.json();
  const rows = (key.cases || []).map((c: any, i: number) => ({ id: c.id, sort: i, data: c, updated_at: new Date().toISOString() }));
  if (rows.length) await db("agent_test_cases", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows) });
  return rows.length;
}
// circuits are written many ways: compare on meaningful words, with a few known aliases
const ALIAS: [RegExp, string][] = [[/algarve/, "portimao"], [/catalunya|catalonia|montmelo/, "barcelona"], [/castellet|paul ricard/, "ricard"], [/yas/, "yas abu dhabi"], [/abu dhabi/, "yas abu dhabi"],
  [/lusail|losail/, "lusail qatar"], [/red bull ring|spielberg/, "spielberg"], [/hungaroring|budapest|mogyorod/, "budapest"], [/enzo e dino|imola/, "imola"], [/gilles villeneuve|montreal/, "montreal"],
  [/albert park|melbourne/, "melbourne"], [/sakhir|bahrain/, "sakhir"], [/jeddah|corniche/, "jeddah"], [/marina bay|singapore/, "singapore"], [/autodromo nazionale|monza/, "monza"],
  [/nevers|magny/, "magny"], [/francorchamps|spa\b/, "spa"], [/navarra|los arcos/, "navarra"], [/misano|marco simoncelli/, "misano"], [/istanbul|intercity|park/, "istanbul"],
  [/hermanos rodriguez|mexico/, "mexico"], [/baku/, "baku"], [/madrid|madring|ifema/, "madrid"], [/jerez|angel nieto/, "jerez"]];
const STOP = new Set(["circuit", "circuito", "de", "do", "of", "the", "international", "internacional", "internazionale", "autodromo", "world", "grand", "prix", "track", "karting", "kart", "raceway", "speedway", "park", "and", "la", "le", "del", "di"]);
const words = (s: string) => { let n = norm(s); for (const [re, w] of ALIAS) if (re.test(n)) n += " " + w; return new Set(n.split(" ").filter(w => w.length > 2 && !STOP.has(w))); };
const sameCircuit = (a: string, b: string) => { const A = words(a), B = words(b); for (const w of A) if (B.has(w)) return true; return false; };
const firstUrl = (s: unknown) => (String(s || "").match(/https?:\/\/[^\s)]+/) || [""])[0];
const looseUrl = (found: unknown, exp: unknown) => {
  const e = firstUrl(exp), f = String(found || "");
  if (!e || !f) return false;
  if (sameUrl(f, e)) return true;
  // same page id in a different URL shape (fiaformula2.com/About/<id>/... vs /en/information/...<id>)
  const id = (e.match(/[A-Za-z0-9]{18,}/) || [""])[0];
  if (id && f.includes(id)) return true;
  const clean = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/[/#?]+$/, "").toLowerCase();
  const fe = clean(f), ee = clean(e);
  // same host and one path is the start of the other (youtube.com/@channel vs youtube.com/@channel/streams, f1tv.formula1.com vs f1tv.formula1.com/...)
  return fe.startsWith(ee) || ee.startsWith(fe) || (host(f) === host(e) && host(e).length > 0 && ee.split("/").length <= 1);
};

function scoreCalendar(c: any, found: any[]) {
  const yr = String(c.year).match(/^\d{4}$/) ? +c.year : null;
  // a winter season (2026-27): only what starts from about a month before its first expected round
  const first = (c.expect || []).map((x: any) => x.start).filter(Boolean).sort()[0] || "";
  const from = first ? new Date(new Date(first).getTime() - 40 * 864e5).toISOString().slice(0, 10) : "";
  const now = new Date().toISOString().slice(0, 10);
  const pool = found.filter((e: any) => (e.end_date || e.start_date) >= now && (yr ? String(e.start_date).startsWith(String(yr)) : (!from || e.start_date >= from)));
  const rows: any[] = []; const used = new Set<number>();
  let score = 0, max = 0;
  const today = new Date().toISOString().slice(0, 10);
  for (const x of c.expect || []) {
    if (x.end && x.end < today) continue; // rounds already over: the agent is told to skip them
    max++;
    const idx = pool.findIndex((e: any, i: number) => !used.has(i) && sameCircuit(`${e.circuit?.name || ""} ${e.circuit?.city || ""} ${e.name || ""}`, `${x.circuit} ${x.name || ""}`));
    const f = idx >= 0 ? pool[idx] : null; if (idx >= 0) used.add(idx);
    if (!x.start) { // no date announced yet: right if the agent didn't invent one
      const ok = !f;
      if (ok) score++;
      rows.push({ expect: `${x.circuit} · date not announced`, found: f ? `${f.name} ${f.start_date}→${f.end_date}` : "not added", ok, why: ok ? "" : "invented a date" });
      continue;
    }
    const ok = !!f && f.start_date === x.start && f.end_date === x.end;
    if (ok) score++;
    rows.push({ expect: `${x.circuit} ${x.start}→${x.end}`, found: f ? `${f.name} ${f.start_date}→${f.end_date}` : "missed", ok, why: ok ? "" : f ? "wrong dates" : "missed" });
  }
  const extra = pool.filter((_: any, i: number) => !used.has(i));
  for (const e of extra) rows.push({ expect: "(not in the answer key)", found: `${e.name} ${e.start_date}→${e.end_date}`, ok: false, why: "extra" });
  score = Math.max(0, score - extra.length * 0.5);
  return { score, max, rows };
}
function scoreSchedule(c: any, sessions: any[]) {
  const t = (s: any) => String(s.local_start).replace("T", " ").slice(0, 16);
  if (typeof c.expect === "string") { // nothing published yet
    const ok = !sessions.length;
    return { score: ok ? 1 : 0, max: 1, rows: [{ expect: "nothing yet (TBC)", found: sessions.length ? `${sessions.length} sessions proposed` : "nothing proposed", ok, why: ok ? "" : "invented a timetable" }] };
  }
  const rows: any[] = []; const used = new Set<number>(); let score = 0, max = 0;
  for (const x of c.expect) {
    const want = `${x.day} ${x.start}`;
    const idx = sessions.findIndex((s: any, i: number) => !used.has(i) && t(s) === want);
    if (idx >= 0) used.add(idx);
    const f = idx >= 0 ? sessions[idx] : null;
    let ok = !!f, why = f ? "" : "missed";
    if (f && x.end) { const end = new Date(new Date(want.replace(" ", "T") + ":00Z").getTime() + f.duration_min * 60000).toISOString().slice(11, 16); if (end !== x.end && !f.end_estimated) { ok = false; why = `ends ${end}, not ${x.end}`; } }
    if (!x.optional) { max++; if (ok) score++; else if (f) score += 0.5; }
    rows.push({ expect: `${x.label} ${want}${x.end ? `–${x.end}` : ""}${x.optional ? " (optional)" : ""}`, found: f ? `${f.label} ${t(f)} (${f.duration_min} min)` : "missed", ok, why });
  }
  const ign = (c.ignore_extra || []).map((w: string) => w.toLowerCase());
  const extra = sessions.filter((s: any, i: number) => !used.has(i) && !ign.some((w: string) => String(s.label).toLowerCase().includes(w)));
  for (const e of extra) rows.push({ expect: "(not in the answer key)", found: `${e.label} ${t(e)}`, ok: false, why: "extra or wrong time" });
  score = Math.max(0, score - extra.length * 0.25);
  return { score, max, rows };
}
function scoreWatch(c: any, out: any) {
  const rows: any[] = []; let score = 0, max = 0;
  for (const k of ["stream_url", "broadcasters_url"]) {
    if (!c.expect?.[k]) continue;
    max++;
    const ok = looseUrl(out?.[k], c.expect[k]);
    if (ok) score++;
    rows.push({ expect: `${k === "stream_url" ? "Official stream" : "TV broadcasters"}: ${firstUrl(c.expect[k]) || c.expect[k]}`, found: out?.[k] || "nothing", ok, why: ok ? "" : out?.[k] ? "different link" : "missed" });
  }
  return { score, max, rows };
}
// ---------- logo test: the app's logo pipeline (homepage + AI search candidates, then the AI picks), compared with a reference picture ----------
const RAW = "https://raw.githubusercontent.com/Birel22/racenxt/main/";
// any logo picture -> JPEG on grey (the AI can't read SVG, and white logos vanish on transparency); via a public image proxy
async function asJpeg(url: string, size = 600) {
  try {
    const r = await fetch(`https://images.weserv.nl/?url=${encodeURIComponent(url)}&output=jpg&bg=7f7f7f&w=${size}&h=${size}&fit=inside&we`, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) return null;
    const buf = new Uint8Array(await r.arrayBuffer());
    return buf.length > 400 && buf.length < 2_500_000 ? b64(buf) : null;
  } catch (_) { return null; }
}
// one vision question; a bad or empty answer is asked again once (room to think first: a short limit left empty answers)
async function vision(model: string, content: any[]) {
  const u = newUsage(); u.model = model;
  let last = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": AKEY, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify({ model, max_tokens: 4000, messages: [{ role: "user", content }] }) });
      const t = await r.text();
      const j = t ? JSON.parse(t) : {};
      if (!r.ok) { last = `AI ${r.status}: ${j?.error?.message || "no answer"}`; await new Promise(x => setTimeout(x, 3000)); continue; }
      u.input += j.usage?.input_tokens || 0; u.output += j.usage?.output_tokens || 0; u.cost_usd = Math.round(priceOf(model, u.input, u.output) * 10000) / 10000;
      const text = (j.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
      if (!text.includes("{")) { last = `no JSON in the answer (${j.stop_reason}): ${text.slice(0, 120)}`; continue; }
      return { out: JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)), usage: u };
    } catch (e) { last = String((e as Error).message || e); }
  }
  throw new Error(`the AI's answer couldn't be read twice (${last})`);
}
const LOGO_PROMPT = (s: any) => `Championship: ${s.name}${s.short_name && s.short_name !== s.name ? ` (${s.short_name})` : ""}
Official website: ${s.website_url || "unknown"}
Task: find this championship's own official logo. Give up to 4 direct, absolute image URLs (SVG or PNG preferred): the logo in the official site's header, its media / press kit, or a Wikimedia Commons file of the official logo (upload.wikimedia.org). Not the organiser's, a sponsor's or an older logo.
JSON schema: {"logo_urls": [string]}`;
// sorts logo candidates before the AI sees them: pages show many partner logos, so the championship's own come first
const GENERIC = new Set(["series", "championship", "cup", "the", "fia", "international", "racing", "trophy", "official"]);
function rankLogos(urls: string[], series: any, prio: Map<string, number>) {
  const toks = norm(`${series.name || ""} ${series.short_name || ""}`).split(" ").filter((w: string) => w.length >= 4 && !GENERIC.has(w));
  const short = norm(series.short_name || "");
  const site = host(series.website_url || "");
  const score = (u: string) => {
    const file = norm(decodeURIComponent(u.split("?")[0].split("/").slice(-2).join(" ")));
    const fw = file.split(" ");
    let n = 0;
    if (toks.some((t: string) => fw.some(w => w.length >= 4 && (w.startsWith(t.slice(0, 5)) || t.startsWith(w.slice(0, 5)))))) n += 4;
    if (short && fw.includes(short)) n += 3;
    if (/\blogo\b/.test(file)) n += 1;
    n += prio.get(u) || 0;
    if (/partner|sponsor|supplier|fournisseur|team|teams|equipe/.test(file)) n -= 4;
    // an old year in the address (uploads/2024/...) usually means an older logo
    const yrs = (u.match(/\/(20\d{2})\//g) || []).map(y => +y.slice(1, 5));
    if (yrs.length && Math.max(...yrs) < new Date().getUTCFullYear() - 1) n -= 1;
    if (site && host(u) === site) n += 1;
    return n;
  };
  return urls.map((u, i) => ({ u, i, n: score(u) })).sort((a, b) => b.n - a.n || a.i - b.i).map(x => x.u);
}
let stage = "";
// ---------- logo finder, shared by "add a championship", "Find logo with AI" and the tests ----------
// 1. the page as a visitor sees it (Cloudflare browser, when set up) and its raw code; the homepage link in the header first
// 2. optional: an AI web search for more candidates
// 3. the AI picks, looking at a screenshot of the top of the official homepage when there is one
const WHERE_PRIO: Record<string, number> = { home: 6, header: 2, ai: 2, page: 0 };
async function findLogo(series: any, aiUrls: string[] | null, slugPrefix: string) {
  const usage = newUsage(); const trace: Trace = { searches: [], opened: [] };
  const site = series.website_url || "";
  let items: LogoCand[] = [], shot: string | null = null, rendered = false;
  if (site) {
    stage = "opening the official homepage";
    const [html, png] = await Promise.all([cfBrowser("content", site), cfBrowser("screenshot", site)]);
    if (html) { items.push(...logoCandidatesFromMarkup(html, site)); rendered = true; }
    shot = png;
    items.push(...await logoCandidatesFromHtml(site));
  }
  if (aiUrls === null) {
    stage = "searching the web";
    aiUrls = [];
    try { const r = await ask(SYS(), LOGO_PROMPT(series), 4); addUsage(usage, r.usage); addTrace(trace, r.trace); aiUrls = (r.out.logo_urls || []).filter((u: any) => typeof u === "string" && /^https?:/.test(u)); } catch (_) { /* page candidates only */ }
  }
  items.push(...aiUrls.map(url => ({ url, where: /wiki/.test(url) ? "page" : "ai" })));
  // inline drawings (SVG in the page's code) get an address of their own
  const prio = new Map<string, number>(); const order: string[] = [];
  const add = (url: string, where: string) => { if (!url) return; if (!prio.has(url)) order.push(url); prio.set(url, Math.max(prio.get(url) ?? -9, WHERE_PRIO[where] ?? 0)); };
  const svgs = items.filter(x => x.svg).slice(0, 4);
  for (const x of svgs) { const [u] = await storeLogos(slugPrefix, [x], 1); if (u) add(u, x.where); }
  for (const x of items) if (x.url) add(x.url, x.where);
  const urls = rankLogos(order, series, prio);
  stage = "reading the logo pictures";
  const cands: { url: string; data: string }[] = [];
  for (const url of urls) { if (cands.length >= 10) break; const data = await asJpeg(url); if (data) cands.push({ url, data }); }
  let picked = -1;
  if (cands.length) {
    const content: any[] = [];
    if (shot) content.push({ type: "text", text: "Screenshot of the top of the championship's official homepage:" }, { type: "image", source: { type: "base64", media_type: "image/jpeg", data: shot } });
    cands.forEach((x, i) => { content.push({ type: "text", text: `Image ${i + 1} (from ${x.url.replace(/^https?:\/\//, "").split("?")[0].slice(0, 140)}):` }); content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: x.data } }); });
    content.push({ type: "text", text: `These images were found for the motorsport championship "${series.name}"${series.short_name && series.short_name !== series.name ? ` (${series.short_name})` : ""}. They are shown on a grey background.
Which image is THIS championship's own official logo? Not the organiser's or promoter's logo, not a sponsor, partner, team, manufacturer, tyre supplier, broadcaster or social-media icon, not a different championship of the same organiser, not a photo. A federation mark (e.g. FIA) only counts if it is part of the championship's logo. Prefer the most complete version (symbol + name together) and a clean one. When two versions of the logo appear, prefer the one the championship's own website uses today (official site, recent upload) over an older one (e.g. a press area or a file dated years ago).${shot ? "\nThe screenshot shows the official homepage as visitors see it: the championship's logo is usually the main logo at the top (often top-left). Pick the image that is that logo." : ""}
Answer with JSON only: {"index": <image number, or 0 if none of them is the championship's logo>}` });
    stage = "picking the logo";
    const p = await vision(FAST, content); addUsage(usage, p.usage);
    const i = Math.round(Number(p.out.index)) - 1;
    picked = i >= 0 && i < cands.length ? i : -1;
  }
  return { cands, picked, urls, usage, trace: { ...trace, candidates: urls, rendered, screenshot: !!shot } };
}
async function runLogoTest(c: any, series: any) {
  const f = await findLogo(series, null, `test-${series.slug || "x"}`);
  const { cands, picked, usage } = f; const trace = f.trace;
  if (!cands.length) return { score: 0, max: 1, rows: [{ expect: "the official logo", found: "no logo picture found", ok: false, why: "missed" }], usage, trace };
  // 3. judge against the reference picture (the stronger model, so the score is reliable)
  stage = "comparing with the reference";
  const ref = await fetch(RAW + c.reference + "?t=" + Date.now());
  if (!ref.ok) throw new Error("reference picture not reachable");
  const refData = b64(new Uint8Array(await ref.arrayBuffer()));
  const jc: any[] = [{ type: "text", text: "Reference logo:" }, { type: "image", source: { type: "base64", media_type: "image/png", data: refData } }];
  cands.forEach((x, i) => { jc.push({ type: "text", text: `Candidate ${i + 1}:` }); jc.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: x.data } }); });
  jc.push({ type: "text", text: `Which candidates show the SAME logo as the reference? Same design and same wording counts even if colours, background, size or a little cropping differ. A different logo, an older version, only the symbol without the name, or a picture where the logo is a small part of a photo or banner does not count.
Answer with JSON only: {"matches": [candidate numbers]}` });
  const jd = await vision(STRONG, jc); addUsage(usage, jd.usage);
  const matches: number[] = (jd.out.matches || []).map((n: any) => Math.round(Number(n)) - 1).filter((n: number) => n >= 0 && n < cands.length);
  const alsoOk = (c.also_ok || []).map((x: string) => String(x).toLowerCase());
  cands.forEach((x, i) => { if (alsoOk.some((a: string) => x.url.toLowerCase().includes(a)) && !matches.includes(i)) matches.push(i); });
  const ok = picked >= 0 && matches.includes(picked);
  const rows = [{ expect: "the official logo (reference picture)", found: picked >= 0 ? `picked #${picked + 1}: ${cands[picked].url}` : "picked none", ok, why: ok ? "" : matches.length ? `the right logo was found (#${matches.map(m => m + 1).join(", #")}) but not picked` : "the right logo was never found" },
    ...cands.map((x, i) => ({ expect: `candidate #${i + 1}`, found: x.url, ok: matches.includes(i), why: matches.includes(i) ? "" : "not this logo" }))];
  return { score: ok ? 1 : 0, max: 1, rows, usage, trace };
}
async function runTest(caseId: string, runId: string) {
  stage = "loading the test";
  const [row] = await db(`agent_test_cases?id=eq.${encodeURIComponent(caseId)}&select=data`);
  if (!row) throw new Error("unknown case");
  const c = row.data;
  const [series] = c.series_id ? await db(`series?id=eq.${c.series_id}&select=*`) : [c.series];
  if (!series) throw new Error("championship not found");
  const [src] = series.id ? await db(`series_sources?series_id=eq.${series.id}&select=*`) : [null];
  let res: any, usage: any, trace: any;
  stage = "running the agent";
  if (c.task === "calendar") {
    const r = await computeCalendar(series, src); usage = r.usage; trace = { ...r.trace, answer: r.out };
    res = scoreCalendar(c, r.found);
  } else if (c.task === "schedule") {
    const [ev] = await db(`events?id=eq.${c.event_id}&select=*,venues(name,city,country,timezone)`);
    if (!ev) throw new Error("race not found");
    const r = await computeSchedule(ev, series, src, []); usage = r.usage; trace = { ...r.trace, answer: r.out };
    res = scoreSchedule(c, r.sessions);
  } else if (c.task === "watch") {
    const r = await ask(SYS(), linksPrompt(series), 5); usage = r.usage; trace = { ...r.trace, answer: r.out };
    res = scoreWatch(c, r.out);
  } else if (c.task === "logo") {
    const r = await runLogoTest(c, series); usage = r.usage; trace = r.trace;
    res = r;
  } else throw new Error("unknown task");
  stage = "saving the result";
  await patch("agent_test_runs", `id=eq.${runId}`, { status: "done", score: Math.round(res.score * 100) / 100, max: res.max, details: { rows: res.rows }, usage, trace, finished_at: new Date().toISOString() });
}

// ---------- tick: start what's due (called by pg_cron) ----------
async function tick(secret: string) {
  const [row] = await db(`agent_secrets?key=eq.cron&select=value`);
  if (!row || row.value !== secret) return json({ error: "bad secret" }, 403);
  const [cfg] = await db(`app_settings?key=eq.auto_checks&select=value`);
  const due = await db("rpc/due_checks", { method: "POST", body: JSON.stringify({ p_limit: Math.min(6, +(cfg?.value?.per_tick) || 3) }) });
  const started = [];
  const seen = new Set<string>();
  for (const d of due || []) {
    // one check per race (or championship) per round: e.g. a "daily" and an "initial" check due at the same time run once
    const k = d.event_id ? "e" + d.event_id : "s" + d.series_id;
    if (seen.has(k)) continue;
    seen.add(k);
    const body = d.event_id ? { action: "check_event", event_id: d.event_id, kind: d.kind } : { action: "discover", series_id: d.series_id, kind: d.kind };
    const r = await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { Authorization: `Bearer ${SRK}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    started.push({ ...d, status: r.status });
  }
  // a cars search waiting its turn whose predecessor died: start it
  const [carsBusy] = await db(`check_runs?kind=eq.cars&result=eq.running&ran_at=gte.${new Date(Date.now() - 15 * 60000).toISOString()}&select=id&limit=1`).catch(() => [null]);
  if (!carsBusy) await nextCars();
  // car specs: a new car or a weekly retry (cars_needing_specs decides), when no specs run is going
  const [busy] = await db(`check_runs?kind=eq.specs&result=eq.running&ran_at=gte.${new Date(Date.now() - 15 * 60000).toISOString()}&select=id&limit=1`).catch(() => [null]);
  const [need] = busy ? [null] : await db("rpc/cars_needing_specs", { method: "POST", body: JSON.stringify({ p_limit: 1 }) }).catch(() => [null]);
  if (need) { await specsStart(); started.push({ kind: "specs" }); }
  // links still open? a few championships per tick, each once a month (no AI)
  try { const n = await linkHealth(2); if (n) started.push({ kind: "link_health", checked: n }); } catch (_) { /* next tick */ }
  // where a championship publishes its results: looked for once per championship, then approved in the Review queue
  try { const rs = await resultsSourceDue(); if (rs) { fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { "x-cron-secret": secret, "Content-Type": "application/json" }, body: JSON.stringify({ action: "results_source", series_id: rs }) }).catch(() => {}); started.push({ kind: "results_source", series_id: rs }); } } catch (_) { /* next tick */ }
  // repair: a championship whose results stopped coming in (watchdog orange): the AI looks once a day at most
  try { const rp = await resultsRepairDue(); if (rp) { fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { "x-cron-secret": secret, "Content-Type": "application/json" }, body: JSON.stringify({ action: "results_repair", series_id: rp }) }).catch(() => {}); started.push({ kind: "results_repair", series_id: rp }); } } catch (_) { /* next tick */ }
  // results of the last 3 days' races (the results agent decides what's due; it runs without AI)
  fetch(`${SB}/functions/v1/results`, { method: "POST", headers: { "x-cron-secret": secret, "Content-Type": "application/json" }, body: JSON.stringify({ action: "due" }) }).catch(() => {});
  return json({ started });
}


// ---------- results: where a championship publishes its official results (found once, approved in the Review queue) ----------
// Live timing and results are often on different sites: this agent looks for the RESULTS, never assumes the timing site.
// The first search runs in short stages that hand over to each other (free Supabase plan: a server function may run
// 150 s at most): a) timing company and its results (AI), b) the official website and the last round (AI),
// c) the places as recipes (free), d) both tested on the last round, then the proposal goes to the Review queue.
const RES_HEAD = (series: any, notes: string) => `Championship: ${series.name}${series.short_name && series.short_name !== series.name ? ` (${series.short_name})` : ""}
Official website: ${series.website_url || "unknown"}
Live timing link we already have: ${series.timing_url || "none (that's fine: many championships have no live timing)"}
Today: ${new Date().toISOString().slice(0, 10)}
${notes}`;
// rally: special stages instead of practice / qualifying / race
const RES_RALLY = (series: any) => series.sport === "rally" ? `This is a RALLY: there are no practice, qualifying or race sessions. What we read is every special stage (SS1, SS2…, the Power Stage): each crew's stage time and position on the stage, the classification of the rally after that stage, the final classification, and each crew's class (e.g. WRC2, WRC3, Junior). Rally results are often on a results page with one tab or page per stage ("Stage Times", "Overall"), on the organiser's site or on a rally timing service (e.g. RallySafe, ewrc-results is NOT official). A crew can retire and restart the next day.\n` : "";
const RES_RULES = `Rules: only the timing company's site and the championship's own official website count. Never a news article, Wikipedia, a fan or stats site (motorsport.com, autosport…), or a circuit's website. Give addresses that open on the current season, not an older one.`;
const RES_TASK_A = (series: any, notes: string) => RES_HEAD(series, notes) + `${RES_RALLY(series)}Task: we want to read this championship's official RESULTS (${series.sport === "rally" ? "every special stage and the final classification" : "every practice, qualifying and race classification"}) for free every weekend. This part: the TIMING COMPANY. Take your time, it's done once.
STEP 1 – Does this championship have an official timing company? Use every clue: the live timing link above if any (which company runs it: logo, "powered by", the timing page shown inside it), the official website (footer, live timing page, the company name or logo printed on result PDFs), searches like "<championship> timing" and "<championship> live timing". Common ones: Al Kamel (alkamelsystems.com), TSL (tsl-timing.com), but there are many others. If you find none, answer null: that's normal for many championships.
STEP 2 – If there is one: does that timing company PUBLISH THE RESULTS? Search "<timing company> <championship> results" (e.g. "tsl btcc results"). The ideal is a page per round with one file or PDF per session. Give the page that lists this championship's rounds, and one real past session's file.
${RES_RULES}
JSON schema: {"timing_company": string|null, "timing_evidence": string|null (one short sentence: how you know), "timing_results_url": string|null (the timing company's page listing this championship's rounds), "timing_example_url": string|null (one past session's file there), "notes": string|null}`;
const RES_TASK_B = (series: any, notes: string, a: any) => RES_HEAD(series, notes) + `Already found: ${a?.timing_company ? `timing company ${a.timing_company}${a.timing_results_url ? `, its results at ${a.timing_results_url}` : ", no results page found there"}` : "no timing company"}.
${RES_RALLY(series)}Task: this part: the championship's OWN official website, and the last round. Take your time, it's done once.
STEP 3 – Find the official website's RESULTS section (our backup, or the main place if no timing company publishes results). Say how sessions are shown there: one PDF per session ("pdf"), a table per session on its own page ("table"), several sessions on one page switched by tabs/buttons ("tabs"), or an app that shows nothing without a browser ("app").
STEP 4 – The MOST RECENT finished round${series._last ? ` (the last one in our calendar ended ${series._last})` : ""} and EVERY session it has results for (we will test on all of them).
${RES_RULES}
JSON schema: {"official_results_url": string|null, "official_example_url": string|null (one past session's results there), "official_format": "pdf"|"table"|"tabs"|"app"|null, "example_session": string|null (e.g. "2026 Round 3 Barcelona – Race 1"), "example_date": string|null (YYYY-MM-DD of that session), "example_round": {"name": string, "round": number|null, "sessions": [{"label": string (as the results site names it, e.g. "Race 2"), "type": ${series.sport === "rally" ? `"stage"|"power_stage"` : `"practice"|"qualifying"|"race"|"warmup"`}, "date": "YYYY-MM-DD", "time": "HH:MM"|null}]}|null, "notes": string|null}`;
async function resultsNotes(series: any, src: any, repair?: { how: string; missing: string[] }) {
  const old: any[] = await db(`proposals?series_id=eq.${series.id}&kind=eq.results_source&status=in.(rejected,pending)&select=status,payload,reason&order=created_at.desc&limit=10`).catch(() => []) || [];
  const notes = [src?.agent_instructions ? `Instructions from the whatsthelink team:\n${src.agent_instructions}\n` : "", ...old.filter(o => o.status === "rejected").map(o => `Already rejected by the team: ${o.payload?.url || ""}${o.reason ? ` (why: ${o.reason})` : ""}\n`),
    await resultsExperience(series.id),
    repair ? `REPAIR: our results reader used to read this championship from: ${repair.how}\nIt found nothing for these finished sessions: ${repair.missing.join("; ")}.\nFind where the official results of THESE sessions are published now (the site may have moved or changed).\n` : ""].join("");
  return { notes, old };
}
// hand over to the next stage (its own request, its own 150 s)
function resultsNext(runId: string, stage: string) {
  const go = (async () => { const [row] = await db(`agent_secrets?key=eq.cron&select=value`); await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { "x-cron-secret": row.value, "Content-Type": "application/json" }, body: JSON.stringify({ action: "results_step", run_id: runId, stage }) }).catch(() => {}); })();
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(go);
  return go;
}
async function resultsStage(runId: string, stage: string) {
  const [run] = await db(`check_runs?id=eq.${runId}&select=id,series_id,trace,result`);
  if (!run || run.result !== "running") return;
  const t: any = run.trace || {}, repair = t.repair;
  const [series] = await db(`series?id=eq.${run.series_id}&select=*`);
  const [src] = await db(`series_sources?series_id=eq.${run.series_id}&select=*`).catch(() => [null]);
  const [lastEv] = await db(`events?series_id=eq.${run.series_id}&owner_profile_id=is.null&end_date=lt.${new Date().toISOString().slice(0, 10)}&select=end_date&order=end_date.desc&limit=1`).catch(() => [null]);
  series._last = lastEv?.end_date || null;
  const usage = t.usage || newUsage();
  const save = (x: any) => patch("check_runs", `id=eq.${runId}`, { trace: { ...t, ...x, usage } });
  const finish = (result: string, summary: string) => patch("check_runs", `id=eq.${runId}`, { result, summary, usage, trace: { ...t, usage }, finished_at: new Date().toISOString() });
  try {
    if (stage === "a") {
      const { notes } = await resultsNotes(series, src, repair);
      const r = await ask(SYS(), RES_TASK_A(series, notes), 8, [STRONG], 6); addUsage(usage, r.usage);
      await save({ stage: "a", a: r.out, searches_a: r.trace });
      await resultsNext(runId, "b");
    } else if (stage === "b") {
      const { notes } = await resultsNotes(series, src, repair);
      const r = await ask(SYS(), RES_TASK_B(series, notes, t.a), 8, [STRONG], 5); addUsage(usage, r.usage);
      await save({ stage: "b", b: r.out, searches_b: r.trace });
      await resultsNext(runId, "c");
    } else if (stage === "c") {
      const { old } = await resultsNotes(series, src, repair);
      const out: any = { ...(t.a || {}), ...(t.b || {}), notes: [t.a?.notes, t.b?.notes].filter(Boolean).join(" · ") };
      const tUrl = okUrl(out.timing_results_url) ? out.timing_results_url : null, tEx = okUrl(out.timing_example_url) ? out.timing_example_url : null;
      const oUrl = okUrl(out.official_results_url) ? out.official_results_url : null, oEx = okUrl(out.official_example_url) ? out.official_example_url : null;
      if (!tUrl && !tEx && !oUrl) return void await finish("no_change", "Results: no official results place found.");
      // main place: the timing company's results when we can read them; backup: the official website
      let main: any = null;
      for (const u of [tUrl, tEx, oUrl, oEx, ...(String(out.notes || "") + " " + String(out.timing_evidence || "")).match(/https?:\/\/[^\s)"]+|[a-z0-9-]+\.(?:alkamelsystems|alkamelcloud)\.com/gi) || []].filter(Boolean)) {
        const hh = okUrl(u) ? host(u as string) : String(u).toLowerCase();
        const ak = hh.match(/^([a-z0-9-]+)\.(alkamelsystems|alkamelcloud)\.com$/i);
        if (ak && !/^livetiming/i.test(ak[1])) { main = await akRecipe(ak[1].replace(/\.results$/, ""), series, tEx); if (main) break; }
        if (/(^|\.)tsl-timing\.com$/i.test(hh)) { main = await tslRecipe(u as string, series); if (main) break; }
      }
      if (!main && (tUrl || tEx)) main = { provider: "web", url: tUrl || tEx, example_url: tEx, how: `${out.timing_company || "Timing company"} results: read for free when it's a plain table or PDF, otherwise by AI (about 1–3 US cents a session)` };
      if (main) main.timing_company = out.timing_company || null;
      const official = oUrl ? await officialRecipe(oUrl, oEx, out.official_format) : null;
      if (official && official !== "dead" && official.provider === "its" && !official.folder) official.folder = series.name;   // its folder for this championship
      const pl: any = main || (official !== "dead" ? official : null);
      if (!pl) return void await finish("no_change", official === "dead" ? "Results: the official results page found doesn't open." : "Results: no official results place found.");
      if (main && official && official !== "dead") pl.backup = official;
      if (old.some(o => sameUrl(o.payload?.url, pl.url) && o.payload?.provider === pl.provider)) return void await finish("no_change", "Results: same place as before (already proposed or rejected).");
      if (repair && series.results_source?.url && sameUrl(series.results_source.url, pl.url) && series.results_source.provider === pl.provider && series.results_source.provider !== "web") return void await finish("no_change", "Results: same place as now. The results may not be published yet, or the reader needs a fix.");
      const er = out.example_round || {};
      const example = { name: er.name || out.example_session, date: out.example_date || (er.sessions || []).map((x: any) => x?.date).filter(Boolean).sort().pop(), round: er.round ?? null, sessions: er.sessions || [] };
      await save({ stage: "c", pl, example, answer: out });
      await resultsNext(runId, "d");
    } else if (stage === "d") {
      const pl = t.pl, out = t.answer || {};
      const [dup] = await db(`proposals?series_id=eq.${series.id}&kind=eq.results_source&status=eq.pending&select=id&limit=1`).catch(() => [null]);
      if (dup) return void await finish("no_change", "Results: a proposal is already waiting for review.");
      // both places tested at the same time, on every session of the last finished round
      pl.tier = TIER[pl.provider] || "";
      if (pl.backup) pl.backup.tier = TIER[pl.backup.provider] || "";
      const [s1, s2] = await Promise.all([resultsSample(series.id, { ...pl, backup: undefined }, t.example), pl.backup ? resultsSample(series.id, pl.backup, t.example) : Promise.resolve(null)]);
      pl.sample = s1; if (pl.backup) pl.backup.sample = s2;
      if (repair) pl.repair = `Results stopped coming in (${repair.missing.slice(0, 3).join("; ")}). Was: ${repair.how}`;
      const what = [out.timing_company ? `Timing: ${out.timing_company}${out.timing_evidence ? ` (${out.timing_evidence})` : ""}` : "No timing company found", out.notes, out.example_session && `Example: ${out.example_session}`].filter(Boolean).join(" · ");
      await ins("proposals", { run_id: runId, series_id: series.id, kind: "results_source", payload: pl, evidence: { url: pl.url, excerpt: what } });
      await finish("proposal", `Found: ${pl.timing_company || pl.provider === "alkamel" || pl.provider === "tsl" ? `${pl.timing_company || "timing company"} results${pl.backup ? " + official website as backup" : ""}` : "official website results"}.`);
    }
  } catch (e) {
    await patch("check_runs", `id=eq.${runId}`, { result: "error", error: `${stage}: ${String((e as Error).message || e)}`.slice(0, 300), usage, finished_at: new Date().toISOString() }).catch(() => {});
  }
}
// the official website's results page as a recipe: our exact readers when we have one, else free table / PDF reading (AI as last resort)
async function officialRecipe(url: string, example: string | null, format: string | null): Promise<any> {
  const h = host(url);
  if (/(^|\.)formula1\.com$/i.test(h)) return { provider: "f1web", url, example_url: example, how: "Formula 1 official results pages (read exactly, no AI)" };
  // ITS (its-results.com/<championship>): the timing company's public feed + official Excel classifications
  const its = url.match(/its-results\.com\/([a-z0-9-]+)/i);
  if (its) return { provider: "its", cs: its[1].toLowerCase(), url: `https://www.its-results.com/${its[1].toLowerCase()}`, example_url: example, how: "ITS results: the timing company's official classifications (Excel files), read exactly, no AI" };
  // WRC and ERC: their sites' results pages are built on one official results feed, which we read exactly (every stage, by class)
  if (/(^|\.)(wrc\.com|fiaerc\.com)$/i.test(h)) return { provider: "wrcfeed", season: /fiaerc/i.test(h) ? "European Rally Championship" : "World Rally Championship", url, example_url: example, how: "Official results feed behind the championship's results pages: every special stage and the final classification, by class (read exactly, no AI)" };
  const f23 = h.match(/^fiaformula([23])\.com$/i);
  if (f23) return { provider: "f2web", site: `https://www.fiaformula${f23[1]}.com`, fia: `formula-${f23[1]}-championship`, ...(f23[1] === "2" ? { fia_calendar: "fia-formula-2" } : {}), url, example_url: example, how: "Official site results data + FIA classifications (read exactly, no AI)" };
  // French motorcycling federation: its season page lists every round's Elite v3 result PDFs (read exactly, free)
  const ffm = url.match(/^https?:\/\/(?:www\.)?ffmoto\.org\/resultats\/nationaux\/details\/[^/]+\/[^/]+/i);
  if (ffm || /(^|\.)courses-sur-sable\.fr$/i.test(h)) return { provider: "ffm", url: `${ffm ? ffm[0] : "https://www.ffmoto.org/resultats/nationaux/details/course-sur-sable/championnat-de-france-des-courses-sur-sable"}/${new Date().getUTCFullYear()}`, example_url: example, how: "FFM result PDFs on ffmoto.org (timing software Elite v3): races, finals and timed practice of the athlete's category, read exactly (free, no AI)" };
  if (/(^|\.)wskarting\.it$/i.test(h)) return { provider: "wsk", url, example_url: example, how: "WSK results page: the qualifying, prefinal and final PDFs of the athlete's category, read by AI (about 1 cent each)" };
  if (!(await pageAlive(url))) return "dead";
  const tabs = format === "tabs" || format === "app";
  return { provider: "web", url, example_url: example, needs_browser: tabs || undefined, how: tabs ? "Official website: sessions behind tabs/buttons. Read free with the server browser once it's set up; until then by AI (about 1–3 US cents a session)" : `Official website (${format === "pdf" ? "PDF per session" : "results tables"}): read for free when it's a plain table or PDF, otherwise by AI (about 1–3 US cents a session)` };
}
// a TSL group page: the "Races" list (the page also has "Testing" in its menu, and test days after the races)
const tslRaces = (html: string) => { const parts = html.split(/<b>\s*Races\s*<\/b>/i); return parts[parts.length - 1].split(/<b>\s*Testing\s*<\/b>/i)[0]; };
// TSL Timing: which results group (club) lists this championship, and its section's name on the round pages
async function tslRecipe(url: string, series: any) {
  const T = "https://www.tsl-timing.com", y = new Date().getUTCFullYear();
  const get = async (u: string) => { try { const r = await fetch(u, { headers: { "user-agent": "Mozilla/5.0" } }); return r.ok ? await r.text() : ""; } catch (_) { return ""; } };
  const wantW = (t: string) => norm(t).split(" ").filter(w => w.length >= 2 && !["the", "of", "championship", "series", "cup", "fia"].includes(w));
  const names = [series.name, series.short_name].filter(Boolean);
  let club = (url.match(/tsl-timing\.com\/Results\/([a-z0-9]+)/i) || [])[1]?.toLowerCase() || "";
  const evId = (url.match(/\/event\/(\d+)/) || [])[1];
  if (!club) {
    // the results groups of this year and last: the one whose round list has this event, or this championship's name
    const clubs = [...new Set([...(await get(`${T}/Results/?y=${y}`)).matchAll(/href="\/Results\/([a-z0-9]+)\/?"/gi)].map(m => m[1].toLowerCase()))].slice(0, 40);
    find: for (const c of clubs) for (const yy of [y, y - 1]) {
      const page = await get(`${T}/Results/${c}/${yy}`);
      if ((evId && page.includes(`/event/${evId}"`)) || names.some(n => { const w = wantW(n); return w.length && w.every(x => norm(page).includes(x)); })) { club = c; break find; }
    }
  }
  if (!club) return null;
  // the championship's heading on the latest round page
  let list = await get(`${T}/Results/${club}/${y}`); if (!/\/event\/\d+/.test(list)) list = await get(`${T}/Results/${club}/${y - 1}`);
  const ids = [...tslRaces(list).matchAll(/href="\/event\/(\d+)"/g)].map(m => m[1]);
  // the group's list also has test days and other events: look at a few round pages until one has this championship's section
  let head = "", best = 0;
  for (const id of [...new Set([evId, ...ids.slice(-3).reverse(), ids[0]].filter(Boolean))]) {
    const page = await get(`${T}/event/${id}`);
    for (const m of page.matchAll(/<h3>([^<]+)<\/h3>/g)) {
      const hw = new Set(wantW(m[1]));
      const sc = Math.max(...names.map(n => { const w = wantW(n); return w.length ? w.filter(x => hw.has(x)).length / w.length : 0; }));
      if (sc > best) { best = sc; head = m[1].trim(); }
    }
    if (best >= 0.75) break;
  }
  if (best < 0.75) return null;
  return { provider: "tsl", club, championship: head, url: `${T}/Results/${club}/`, example_url: url, how: `TSL Timing result PDFs, section "${head}" (free; AI only for a PDF it can't read, ~1 cent)` };
}
// ---- the order of preference for results (Louis' rule) ----
// 1. Official timing provider's result files (Al Kamel, WSK…): exact, free.  2. Exact readers we built for official sites
// (formula1.com, fiaformula2/3.com): free.  3. The championship's official results page: PDFs / tables read for free when
// possible, AI only when that fails (paid).  Never news, Wikipedia, fan or stats sites.
const TIER: Record<string, string> = { its: "1 · Official timing files (free, exact)", wrcfeed: "2 · Official site, exact reader (free)", alkamel: "1 · Official timing files (free, exact)", tsl: "1 · Official timing files (free, exact)", wsk: "1 · Official result PDFs (AI reads the PDFs, ~1 cent each)", ffm: "1 · Official timing files (free, exact)", f1web: "2 · Official site, exact reader (free)", f2web: "2 · Official site, exact reader (free)", web: "3 · Official results page (free when it's a table or PDF, AI otherwise)", browser: "3 · Official results page, only readable in a browser" };
// Al Kamel: does this client's latest season have a folder with this championship's name? -> the recipe
async function akRecipe(client: string, series: any, exampleUrl?: string | null) {
  try {
    const idx = await (await fetch(`https://files.alkamelcloud.com/${client}/manifests/results.json`)).json();
    let seasons: any[] = idx?.seasons || [];
    if (idx?.type === "series_index") for (const x of idx.series || []) { try { seasons = seasons.concat((await (await fetch(`https://files.alkamelcloud.com/${x.indexUrl}`)).json())?.seasons || []); } catch (_) { /* skip */ } }
    const names = new Set<string>(); const walk = (n: any[]) => { for (const f of n || []) { if (f?.url) { const p = String(f.url).split("/"), i = p.findIndex((x: string) => /^\d{12}_/.test(x)); if (i > 1) names.add(p[i - 1].replace(/^\d+_/, "")); } walk(f?.children); } };
    for (const last of seasons.slice(-2)) { try { walk((await (await fetch(`https://files.alkamelcloud.com/${last.manifestUrl}`)).json())?.folders); } catch (_) { /* season not readable */ } }
    const want = [series.name, series.short_name, ...(series.aliases || [])].map(lfold).filter(Boolean);
    const folder = [...names].find(n => want.some(w => lfold(n) === w)) || [...names].find(n => want.some(w => w.length >= 6 && (lfold(n).includes(w) || w.includes(lfold(n)))));
    return folder ? { provider: "alkamel", client, folder, url: `https://${client}.alkamelsystems.com/`, example_url: exampleUrl || null, how: `Al Kamel result files, folder "${folder}" (read exactly, no AI)` } : null;
  } catch (_) { return null; }
}
// what the agent has learned so far: where the championships we already read publish their results (approved recipes).
// Given to the AI as a hint, never as a rule: it still looks at THIS championship first. Grows with every approval.
async function resultsExperience(seriesId: string) {
  const rows: any[] = await db(`series?results_source=not.is.null&id=neq.${seriesId}&select=name,results_source`).catch(() => []) || [];
  const by: Record<string, string[]> = {};
  for (const r of rows) {
    const rs = r.results_source || {}; if (rs.provider === "browser") continue;
    const where = rs.provider === "alkamel" ? `Al Kamel result files (${rs.client}.alkamelsystems.com)` : rs.provider === "f1web" ? "formula1.com results pages" : rs.provider === "f2web" ? `${host(rs.site || "")} + FIA classifications` : rs.provider === "wsk" ? "WSK result PDFs (wskarting.it)" : rs.provider === "ffm" ? "FFM result PDFs (ffmoto.org)" : `official results page (${host(rs.url || "")})`;
    (by[where] = by[where] || []).push(r.name);
  }
  // timing companies seen behind the live timing links we saved (a clue only: live timing isn't always where results are)
  const lt: any[] = await db(`series?timing_url=not.is.null&id=neq.${seriesId}&select=name,timing_url`).catch(() => []) || [];
  for (const r of lt) { const hh = host(r.timing_url); if (!hh) continue; if (/tsl-timing\.com|alkamel|natsoft|speedhive|mylaps|apex-timing|raceresult|wige|getraceresults|racemonitor|timing71|clubtiming/i.test(hh)) (by[`Live timing run by ${hh}`] = by[`Live timing run by ${hh}`] || []).push(r.name); }
  const lines = Object.entries(by).map(([w, n]) => `- ${w}: ${n.join(", ")}`);
  return lines.length ? `What we already know works (other championships, approved by the team). A hint only: check where THIS championship really publishes. If it uses one of these timing providers too, that's usually the best choice:\n${lines.join("\n")}\n` : "";
}
// reads one past session with a recipe (results function, nothing saved): { race, session, cars, rows: top 5 } or { none: why }
async function resultsSample(seriesId: string, src: any, example?: { name?: string; date?: string; round?: number | null; sessions?: any[] }) {
  try {
    const [row] = await db(`agent_secrets?key=eq.cron&select=value`);
    const r = await fetch(`${SB}/functions/v1/results`, { method: "POST", headers: { "x-cron-secret": row.value, "Content-Type": "application/json" }, body: JSON.stringify({ action: "sample", series_id: seriesId, src, example }) });
    const j = await r.json().catch(() => null);
    return j?.sample?.sessions?.some((x: any) => !x.none) ? j.sample : { none: j?.error || j?.note || (j?.missing?.length ? `Nothing read for: ${j.missing.slice(0, 4).join(", ")}` : "Nothing read from the last race") };
  } catch (e) { return { none: String((e as Error).message || e).slice(0, 200) }; }
}
// repair: the watchdog (results_health) says a championship's results stopped coming in. The AI looks again, once a day
// at most per championship and one championship per tick; whatever it finds goes to the Review queue with a new test.
async function resultsRepairDue() {
  const h: any[] = await db("rpc/results_health", { method: "POST", body: "{}" }).catch(() => []) || [];
  for (const x of h.filter(x => x.status === "orange" && (x.missing || []).length)) {
    const [r] = await db(`check_runs?series_id=eq.${x.series_id}&kind=eq.results_repair&ran_at=gte.${new Date(Date.now() - 864e5).toISOString()}&select=id&limit=1`).catch(() => [null]);
    if (r) continue;
    const [p] = await db(`proposals?series_id=eq.${x.series_id}&kind=eq.results_source&status=eq.pending&select=id&limit=1`).catch(() => [null]);
    if (p) continue;
    return x.series_id;
  }
  return null;
}
async function resultsRepairStart(seriesId: string) {
  const [series] = await db(`series?id=eq.${seriesId}&select=*`); if (!series) return json({ error: "not found" }, 404);
  const h: any[] = await db("rpc/results_health", { method: "POST", body: "{}" }).catch(() => []) || [];
  const me = h.find(x => x.series_id === seriesId);
  if (!me?.missing?.length) return json({ skipped: "nothing missing" });
  const [src] = await db(`series_sources?series_id=eq.${seriesId}&select=*`).catch(() => [null]);
  const rs = series.results_source || {};
  const repair = { how: `${rs.url || rs.site || ""} (${rs.how || rs.provider || ""})`, missing: me.missing.map((m: any) => `${m.race} ${m.session}`) };
  const [run] = await ins("check_runs", { series_id: seriesId, kind: "results_repair", result: "running", pages: [], trace: { repair } });
  await resultsNext(run.id, "a");
  return json({ run_id: run.id, started: true });
}
// a championship with athletes and no results source yet: look for it once (a few per day at most)
async function resultsSourceDue() {
  const y = new Date().getUTCFullYear();
  const rows: any[] = await db(`entries?year=in.(${y},${y + 1})&select=series_id,profiles!inner(published,profile_admin(is_test)),series!inner(id,results_source)`).catch(() => []) || [];
  const ids = [...new Set(rows.filter(r => r.profiles?.published && !r.profiles?.profile_admin?.is_test && !r.series?.results_source).map(r => r.series_id))];
  for (const id of ids) {
    // waiting for review: wait. Rejected WITH a reason: search again the next day, the reason guides the search;
    // rejected without a reason: leave it for 30 days
    const [p] = await db(`proposals?series_id=eq.${id}&kind=eq.results_source&or=(status.eq.pending,and(status.eq.rejected,reason.is.null,created_at.gte.${new Date(Date.now() - 30 * 864e5).toISOString()}),and(status.eq.rejected,reviewed_at.gte.${new Date(Date.now() - 864e5).toISOString()}))&select=id&limit=1`).catch(() => [null]);
    if (p) continue;
    const [r] = await db(`check_runs?series_id=eq.${id}&kind=eq.results&summary=like.Results:*&ran_at=gte.${new Date(Date.now() - 7 * 864e5).toISOString()}&select=id&limit=1`).catch(() => [null]);
    if (r) continue;
    // order: the championship's first check (calendar, links, live timing) has finished, so its clues can help
    const [first] = await db(`check_runs?series_id=eq.${id}&kind=in.(discover,initial,monthly,weekly,manual)&result=neq.running&select=id&limit=1`).catch(() => [null]);
    if (!first) continue;
    // a search that keeps failing: at most 3 tries a day (it used to retry every 15 minutes)
    const fails: any[] = await db(`check_runs?series_id=eq.${id}&kind=eq.results&result=eq.error&ran_at=gte.${new Date(Date.now() - 864e5).toISOString()}&select=id`).catch(() => []) || [];
    if (fails.length >= 3) continue;
    return id;
  }
  return null;
}
async function resultsSourceStart(seriesId: string) {
  const [series] = await db(`series?id=eq.${seriesId}&select=*`); if (!series) return json({ error: "not found" }, 404);
  // one search at a time per championship (a scheduled one and a manual one could otherwise both propose the same page)
  const [busy] = await db(`check_runs?series_id=eq.${seriesId}&kind=eq.results&result=eq.running&ran_at=gte.${new Date(Date.now() - 10 * 60000).toISOString()}&select=id&limit=1`).catch(() => [null]);
  const [waiting] = await db(`proposals?series_id=eq.${seriesId}&kind=eq.results_source&status=eq.pending&select=id&limit=1`).catch(() => [null]);
  if (busy || waiting) return json({ skipped: busy ? "already searching" : "a proposal is waiting for review" });
  const [lastEv] = await db(`events?series_id=eq.${seriesId}&owner_profile_id=is.null&end_date=lt.${new Date().toISOString().slice(0, 10)}&select=end_date&order=end_date.desc&limit=1`).catch(() => [null]);
  series._last = lastEv?.end_date || null;
  const [src] = await db(`series_sources?series_id=eq.${seriesId}&select=*`).catch(() => [null]);
  const [run] = await ins("check_runs", { series_id: seriesId, kind: "results", result: "running", pages: [], trace: {} });
  // the step-by-step search and the tests take a few minutes: it runs in stages, each its own request
  await resultsNext(run.id, "a");
  return json({ run_id: run.id, started: true });
}
// the results reader for championships published on a web page or in PDFs: AI opens the page and copies the classification
async function readResultsWeb(b: any) {
  const [series] = await db(`series?id=eq.${b.series_id}&select=id,name,short_name,results_source`);
  const src = { ...(series?.results_source || {}), ...(okUrl(b.url) ? { url: b.url, example_url: okUrl(b.example_url) ? b.example_url : null } : {}) };
  const user = `Championship: ${series.name}
Where its official results are published: ${src.url}${src.example_url ? `\nExample of one session's classification (same site): ${src.example_url}` : ""}
Find the official classification of this session: ${b.event_name} (${b.date}) – ${b.label} (${b.type}).${Array.isArray(b.classes) && b.classes.length ? `\nWe only need these classes/categories: ${b.classes.join(", ")} (if the results are split by category, open each of these and give their rows, with "cls" set to the category).` : ""}
Open only official pages. Start from the results page above: if its address points to one round (e.g. r=5 or a round name), go back to the season's list of rounds or change the round in the address to reach THIS round. If it isn't published yet, say so.
Copy every classified car, in order. "drivers": all driver names of that car. "status": classified, dnf, dns, dsq or nc. "cls": the car's class or category if the page shows one. A rookie mark (a "Rookie" category, an "R" or "(R)" next to the driver) is not a class: set "rookie": true on that row instead.
JSON schema: {"found": boolean, "url": string|null, "final": boolean (true if marked final/official, false if provisional), "rows": [{"pos": number|null, "num": string, "drivers": string, "cls": string|null, "rookie": boolean, "status": string}]}`;
  const { out, usage } = await ask(SYS(), user, 6, [FAST, STRONG], 2);
  await ins("ai_usage", { feature: "results_read", model: usage.model || FAST, input_tokens: usage.input, output_tokens: usage.output, cost_usd: usage.cost_usd }).catch(() => {});
  return json({ found: !!out?.found, url: out?.url || src.url, final: out?.final !== false, rows: Array.isArray(out?.rows) ? out.rows : [] });
}


// reads the classification out of a few short official result PDFs (one session each): the PDFs go to the AI directly
async function readResultPdfs(b: any) {
  const urls: string[] = (Array.isArray(b.urls) ? b.urls : []).filter(okUrl).slice(0, 3);
  if (!urls.length) return json({ found: false, rows: [] });
  // download the PDFs ourselves and hand them over (some sites' links, e.g. TSL's /file/?f=…, can't be opened by the AI)
  const content: any[] = await Promise.all(urls.map(async u => {
    try { const r = await fetch(u, { headers: { "user-agent": "Mozilla/5.0" } }); const buf = new Uint8Array(await r.arrayBuffer());
      if (r.ok && buf.length < 9e6 && /pdf/i.test(r.headers.get("content-type") || "") ) { let bin = ""; for (let i = 0; i < buf.length; i += 32768) bin += String.fromCharCode(...buf.subarray(i, i + 32768)); return { type: "document", source: { type: "base64", media_type: "application/pdf", data: btoa(bin) } }; }
    } catch (_) { /* give the link instead */ }
    return { type: "document", source: { type: "url", url: u } };
  }));
  content.push({ type: "text", text: `These are official results of ${b.what || "a race session"}. Copy every driver in the order of the final classification of this session (if there are several PDFs, they are separate groups: give each driver's position inside their own group).
"num": the race number. "drivers": the driver's full name. "status": classified, dnf, dns, dsq or nc. "group": the group or heat name if the PDF is for one group (e.g. "Prefinal A"), else null.
Answer with JSON only: {"found": boolean, "final": boolean (true unless the document says provisional/unofficial), "rows": [{"pos": number|null, "num": string, "drivers": string, "status": string, "group": string|null}]}` });
  const usage = newUsage(); usage.model = FAST;
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": AKEY, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify({ model: FAST, max_tokens: 8000, messages: [{ role: "user", content }] }) });
  const j = await r.json();
  if (!r.ok) return json({ found: false, rows: [], error: j?.error?.message || String(r.status) });
  const inp = j.usage?.input_tokens || 0, outp = j.usage?.output_tokens || 0; usage.input += inp; usage.output += outp; usage.cost_usd += priceOf(FAST, inp, outp);
  await ins("ai_usage", { feature: "results_pdf", model: FAST, input_tokens: usage.input, output_tokens: usage.output, cost_usd: usage.cost_usd }).catch(() => {});
  const out = parseJson((j.content || []).filter((x: any) => x.type === "text").map((x: any) => x.text).join("\n"));
  return json({ found: !!out?.found, final: out?.final !== false, rows: Array.isArray(out?.rows) ? out.rows : [], cost_usd: usage.cost_usd });
}

// Monthly check that the championship's links (stream, broadcasters, live timing) still open, without AI.
// A link that fails is checked again the next day; failing twice, it goes to the Review queue to be removed,
// and the where-to-watch and live timing agents look for a new one.
const LH_KEYS = ["stream_url", "broadcasters_url", "timing_url"] as const;
const LH_NAME: Record<string, string> = { stream_url: "official stream", broadcasters_url: "TV broadcasters", timing_url: "live timing" };
async function linkHealth(limit: number) {
  const month = new Date(Date.now() - 30 * 864e5).toISOString();
  const [all, done]: any[] = await Promise.all([db(`series?select=id,name,stream_url,broadcasters_url,timing_url&order=name`), db(`link_health?select=series_id,checked_at,dead`)]);
  const by = new Map<string, any>((done || []).map((d: any) => [d.series_id, d]));
  const due = (all || []).filter((s: any) => LH_KEYS.some(k => s[k]) && (!by.get(s.id) || by.get(s.id).checked_at < month)).slice(0, limit);
  for (const s of due) {
    const prev: string[] = by.get(s.id)?.dead || [], dead: string[] = [], props: any = {};
    const alive = await Promise.all(LH_KEYS.map(k => s[k] ? pageAlive(s[k]) : Promise.resolve(true)));
    for (const [i, k] of LH_KEYS.entries()) {
      const u = s[k]; if (!u || alive[i]) continue;
      dead.push(u);
      if (prev.includes(u)) props[k] = "";   // failed twice, a day apart
    }
    const keys = Object.keys(props);
    if (keys.length) {
      const seen: any[] = await db(`proposals?series_id=eq.${s.id}&kind=eq.series_links&status=in.(pending,rejected)&select=evidence`).catch(() => []) || [];
      for (const k of keys) if (seen.some(p => p.evidence?.url === s[k])) delete props[k];   // already waiting, or you said it works
      for (const k of Object.keys(props)) {
        await ins("proposals", { series_id: s.id, kind: "series_links", payload: { [k]: "" }, evidence: { url: s[k], excerpt: `This ${LH_NAME[k]} link no longer opens (checked twice, a day apart). Approve to remove it. Reject if it works for you.` } });
      }
      if (Object.keys(props).length) fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { Authorization: `Bearer ${SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ action: "links", series_id: s.id }) }).catch(() => {});
    }
    // a link that just failed for the first time: look again tomorrow
    const again = dead.some(u => !prev.includes(u));
    await db("link_health?on_conflict=series_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ series_id: s.id, checked_at: again ? new Date(Date.now() - 29 * 864e5).toISOString() : new Date().toISOString(), dead }) });
  }
  return due.length;
}

// the classes job started by the database (after new races of a shared calendar are approved): run as the service role
async function startJob(b: any) {
  const r = await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { Authorization: `Bearer ${SRK}`, "Content-Type": "application/json" }, body: JSON.stringify(b.action === "classes" ? { action: "classes", series_id: b.series_id, classes: b.classes, calendar_url: b.calendar_url } : { action: b.action, series_id: b.series_id, event_id: b.event_id }) });
  return json(await r.json().catch(() => ({})), r.status);
}

// background jobs with their own time budget (cars, class structure), started by the calendar agent or by an admin.
// Cars searches run ONE AT A TIME: in parallel they can't see each other's new cars and add the same model twice
// under different names. A search asked while another runs waits its turn ("queued"), then starts by itself.
async function bgStart(kind: "cars" | "class_format", seriesId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(seriesId || "")) return json({ error: "bad id" }, 400);
  const [series] = await db(`series?id=eq.${seriesId}&select=*`);
  if (!series) return json({ error: "not found" }, 404);
  if (kind === "cars") {
    const [busy] = await db(`check_runs?kind=eq.cars&result=eq.running&ran_at=gte.${new Date(Date.now() - 15 * 60000).toISOString()}&select=id&limit=1`).catch(() => [null]);
    if (busy) { const [q] = await ins("check_runs", { series_id: series.id, kind, result: "queued", pages: [] }); return json({ run_id: q.id, queued: true }); }
  }
  const [run] = await ins("check_runs", { series_id: series.id, kind, result: "running", pages: [] });
  bgRun(kind, series, run.id);
  return json({ run_id: run.id });
}
function bgRun(kind: "cars" | "class_format", series: any, runId: string, thenDiscover = "") {
  const job = (async () => {
    try { const r = kind === "cars" ? await carsJob(series, runId) : await classFormatJob(series, runId, (await db(`series_sources?series_id=eq.${series.id}&select=agent_instructions`))[0] || null); await patch("check_runs", `id=eq.${runId}`, { result: r.result, summary: r.summary, usage: r.usage, pages: r.pages || [], trace: (r as any).trace || null, finished_at: new Date().toISOString() }); }
    catch (e) { await patch("check_runs", `id=eq.${runId}`, { result: "error", error: String((e as Error).message || e).slice(0, 500), finished_at: new Date().toISOString() }); }
    if (kind === "cars") await nextCars();
    // a new championship: the calendar comes after its class structure, in its own invocation (own time budget)
    if (thenDiscover) {
      const [row] = await db(`agent_secrets?key=eq.cron&select=value`).catch(() => [null]);
      if (row) await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { "x-cron-secret": row.value, "Content-Type": "application/json" }, body: JSON.stringify({ action: "discover_chain", run_id: thenDiscover }) }).catch(() => {});
    }
  })();
  // @ts-ignore EdgeRuntime is provided by Supabase
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job);
}
// start the oldest waiting cars search (its own invocation, so it gets the full time budget)
async function nextCars() {
  const [q] = await db(`check_runs?kind=eq.cars&result=eq.queued&select=id&order=ran_at&limit=1`).catch(() => [null]);
  if (!q) return;
  const [row] = await db(`agent_secrets?key=eq.cron&select=value`).catch(() => [null]);
  if (!row) return;
  await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { "x-cron-secret": row.value, "Content-Type": "application/json" }, body: JSON.stringify({ action: "cars_run", run_id: q.id }) }).catch(() => {});
}
async function carsRun(runId: string) {
  const [run] = await db(`check_runs?id=eq.${runId}&result=eq.queued`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ result: "running", ran_at: new Date().toISOString() }) }).catch(() => [null]);
  if (!run) return json({ ok: false });
  const [series] = await db(`series?id=eq.${run.series_id}&select=*`);
  if (!series) { await patch("check_runs", `id=eq.${runId}`, { result: "error", error: "championship deleted", finished_at: new Date().toISOString() }); await nextCars(); return json({ ok: false }); }
  bgRun("cars", series, runId);
  return json({ ok: true });
}

// the calendar of a new championship, after its class structure check (same run the admin page is waiting on)
async function discoverChain(runId: string) {
  const [run] = await db(`check_runs?id=eq.${runId}&kind=eq.discover&result=eq.running&select=id,series_id`).catch(() => [null]);
  if (!run) return;
  const [series] = await db(`series?id=eq.${run.series_id}&select=*`);
  if (!series) { await patch("check_runs", `id=eq.${runId}`, { result: "error", error: "championship deleted", finished_at: new Date().toISOString() }); return; }
  const [src] = await db(`series_sources?series_id=eq.${series.id}&select=*`);
  try {
    const r = await discover(series, src, runId, "discover", true);
    await patch("check_runs", `id=eq.${runId}`, { result: r.result, summary: r.summary, usage: r.usage, pages: r.pages, trace: (r as any).trace || null, finished_at: new Date().toISOString() });
  } catch (e) {
    await patch("check_runs", `id=eq.${runId}`, { result: "error", error: String((e as Error).message || e).slice(0, 500), finished_at: new Date().toISOString() });
  }
}

// ---------- entry ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const cron = req.headers.get("x-cron-secret");
  if (cron) {
    // with the cron secret, the full test run can also be started from the database (no admin sign-in needed)
    const b = await req.json().catch(() => ({}));
    if (!["usual_lengths", "test_all", "test_one", "classes", "links", "check_event", "discover", "cars", "cars_run", "class_format", "specs", "results_source", "results_repair", "results_step", "read_results", "read_pdfs", "discover_chain"].includes(b.action)) return tick(cron);
    const [row] = await db(`agent_secrets?key=eq.cron&select=value`);
    if (!row || row.value !== cron) return json({ error: "bad secret" }, 403);
    if (!AKEY) return json({ error: "ANTHROPIC_API_KEY is not set" }, 500);
    await loadGuidance();
    // a check started from the database (e.g. by Claude for an admin away from the admin page): the same run as the admin's button
    if (b.action === "classes" || b.action === "links" || b.action === "check_event") return startJob(b);
    // the calendar check, same as the admin's button (runs on its own; the run appears in the agent's history)
    if (b.action === "discover") { const job = startJob(b).catch(() => null); if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job); else await job; return json({ started: true }); }
    if (b.action === "discover_chain") { const job = discoverChain(String(b.run_id || "")); if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job); else await job; return json({ started: true }); }
    if (b.action === "specs") return specsStart();
    if (b.action === "usual_lengths") { const [se] = await db(`series?id=eq.${b.series_id}&select=*`); const ak = await akLengths(se); const u = await usualLengths(se); return json({ timetable: ak, practice: u({ type: "practice", label: "Practice 1" }), qualifying: u({ type: "qualifying", label: "Qualifying 1 - GT3" }), warmup: u({ type: "warmup", label: "Warm up" }) }); }
    if (b.action === "results_source") return resultsSourceStart(String(b.series_id || ""));
    if (b.action === "results_repair") return resultsRepairStart(String(b.series_id || ""));
    if (b.action === "results_step") { const job = resultsStage(String(b.run_id || ""), String(b.stage || "")); if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job); else await job; return json({ started: true }); }
    if (b.action === "read_results") return readResultsWeb(b);
    if (b.action === "read_pdfs") return readResultPdfs(b);
    if (b.action === "cars" || b.action === "class_format") return bgStart(b.action, b.series_id);
    if (b.action === "cars_run") return carsRun(String(b.run_id || ""));
    if (b.action === "test_one") {
      // one test per call, so each has the function's full time limit
      const job = runTest(b.case_id, b.run_id).catch(e => patch("agent_test_runs", `id=eq.${b.run_id}`, { status: "error", error: ((stage ? stage + ": " : "") + String((e as Error).message || e)).slice(0, 500), finished_at: new Date().toISOString() }));
      // @ts-ignore EdgeRuntime is provided by Supabase
      if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job); else await job;
      return json({ ok: true });
    }
    await syncCases();
    const cases = await db(`agent_test_cases?select=id&order=sort`);
    for (const c of cases) {
      const [run] = await ins("agent_test_runs", { case_id: c.id, status: "running" });
      await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { "x-cron-secret": cron, "Content-Type": "application/json" }, body: JSON.stringify({ action: "test_one", case_id: c.id, run_id: run.id }) });
      await new Promise(r => setTimeout(r, 8000));
    }
    return json({ started: cases.length });
  }
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token || !(await isAdmin(token))) return json({ error: "admins only" }, 403);
  if (!AKEY) return json({ error: "ANTHROPIC_API_KEY is not set" }, 500);
  let body: any = {};
  try { body = await req.json(); } catch { return json({ error: "bad request" }, 400); }

  await loadGuidance();
  if (body.action === "prompts") {
    // the real instructions, filled with example values, for the admin Agent page
    const S = { name: "<championship>", short_name: "<short name>", sport: "<discipline>", website_url: "<official website>", stream_url: "<official stream>", broadcasters_url: "<all broadcasters page>" };
    const SRC = { urls: [{ url: "<official pages the agent knows>" }], agent_instructions: "<instructions for this championship, including your rejection notes>" };
    const EV = { name: "<race>", start_date: "2027-01-01", end_date: "2027-01-03" }, V = { name: "<circuit>", city: "<town>", country: "<country>", timezone: "<circuit time zone>" };
    return json({ rules: RULES, guidance: GUIDANCE, tasks: [
      { key: "discover", title: "1 · Calendar agent", when: "When you add a championship or click Check calendar with AI, then once a month (skipped for free when the official pages haven't changed). Dates and circuits for this year and next only.", text: discoverPrompt(S, SRC, new Date().getUTCFullYear()) },
      { key: "logo", title: "2 · Logo agent", when: "When a championship has no logo yet (added, or Find logo with AI). Reads the official homepage (the homepage link in the header first), searches the web, then the AI picks among the pictures.", text: LOGO_PROMPT(S) },
      { key: "race", title: "3 · Schedule agent", when: "Only races a published athlete takes part in. After a calendar is approved: races one by one in date order, until 2 have no timetable. Then nothing until D-30: once a week, twice a week from D-14, every day in race week, until the timetable is complete (every kind of session the championship usually has; with classes, every class must be complete); a final check at D-3/D-2. Skipped for free while the pages are unchanged. It looks first where the championship's timetable was found last time. If the checker can't confirm anything on the source, it searches once more with the stronger model.", text: checkPrompt(EV, S, SRC, V, false) },
      { key: "deeper", title: "3b · Schedule agent, deeper look", when: "Added when the race is less than 10 days away and the first search found no timetable. Uses the stronger model.", text: DEEP.trim() },
      { key: "links", title: "4 · Where-to-watch agent (championship)", when: "When a championship is added or checked by hand, or a link is missing.", text: linksPrompt(S) },
      { key: "timing", title: "4b · Live timing agent (championship)", when: "Runs next to the where-to-watch agent, on its own.", text: linksPrompt(S, null, "timing") },
      { key: "raceweek", title: "4b · Where-to-watch agent (this race)", when: "Race week only: a page made for that race weekend, if there is one.", text: raceWatchPrompt(EV, S) },
      { key: "classes", title: "1b · Classes (shared calendars)", when: "Only for championships whose classes share one calendar without every class racing everywhere (e.g. IMSA). Right after the calendar check (or once the new races are approved), then with each later calendar check.", text: classesPrompt(S, ["<class A>", "<class B>"], "<official calendar>", [{ name: "<race>", start_date: "2027-01-01", end_date: "2027-01-03", venues: { name: "<circuit>" } }]) },
      { key: "class_format", title: "1c · Class structure", when: "When you add a championship (FIRST, before the calendar: the calendar agent then notes the classes at each round, also those that only race some rounds), or Check classes with AI in Edit championship. Reads the official results of recent races (the class / cup column, one event of each kind) for the classes, and a recent timetable for whether they share practice and races (WEC, ELMS, GT World Challenge cups) or each has its own (karting). Fewer than two classes found: one deeper look with the stronger model. The schedule agent also suggests a change when a timetable contradicts it.", text: classFormatPrompt(S, new Date().getUTCFullYear()) },
      { key: "cars", title: "6 · Cars agent", when: "When you add a championship (right after the calendar), or Find cars with AI in Edit championship. Reads the official entry list; new cars come with their specs. Everything goes to the Review queue: untick a car to leave it out.", text: CAR_RULES + "\n\n" + carsPrompt(S, [{ name: "<cars already in the library>" }], new Date().getUTCFullYear()) },
      { key: "checker", title: "5 · Checker", when: "Before anything goes to the Review queue: opens the source page again and checks each date or time, with the exact words. You see the result on each suggestion. If nothing is confirmed, it reads again with the stronger model.", text: CHECK_RULES },
    ] });
  }
  if (body.action === "test_cases") {
    const n = await syncCases();
    return json({ synced: n });
  }
  if (body.action === "test_run") {
    if (!/^[a-z0-9-]{3,80}$/.test(body.case_id || "")) return json({ error: "bad case" }, 400);
    const [run] = await ins("agent_test_runs", { case_id: body.case_id, status: "running" });
    const job = (async () => { try { await runTest(body.case_id, run.id); } catch (e) { await patch("agent_test_runs", `id=eq.${run.id}`, { status: "error", error: ((stage ? stage + ": " : "") + String((e as Error).message || e)).slice(0, 500), finished_at: new Date().toISOString() }); } })();
    // @ts-ignore EdgeRuntime is provided by Supabase
    if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job); else await job;
    return json({ run_id: run.id });
  }
  if (body.action === "cars" || body.action === "class_format") return bgStart(body.action, body.series_id);
  // where the results are read: started by hand from admin, without waiting for an athlete to race in the championship
  if (body.action === "results_source") return resultsSourceStart(String(body.series_id || ""));
  if (body.action === "specs") return specsStart();
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!UUID.test(body.series_id || body.event_id || "")) return json({ error: "bad id" }, 400);
  let series: any, ev: any = null;
  if (body.action === "logo") {
    // free: logo candidates from the official homepage (+ earlier ones); the admin page picks with AI
    const [s] = await db(`series?id=eq.${body.series_id}&select=id,slug,website_url,logo_candidates`);
    if (!s) return json({ error: "not found" }, 404);
    if (!s.website_url) return json({ candidates: s.logo_candidates || [] });
    const [full] = await db(`series?id=eq.${body.series_id}&select=*`);
    const f = await findLogo(full, null, `${s.slug}-svg`);
    const order = f.picked >= 0 ? [f.cands[f.picked], ...f.cands.filter((_, i) => i !== f.picked)] : f.cands;
    const logos = await storeLogos(s.slug, order.slice(0, 6).map(x => ({ url: x.url })), 6);
    return json({ candidates: logos, picked: f.picked >= 0 && logos.length ? logos[0] : null });
  }
  if (body.action === "discover" || body.action === "links" || body.action === "classes") {
    [series] = await db(`series?id=eq.${body.series_id}&select=*`);
  } else if (body.action === "check_event") {
    [ev] = await db(`events?id=eq.${body.event_id}&select=*,venues(name,city,country,timezone)`);
    if (ev?.series_id) [series] = await db(`series?id=eq.${ev.series_id}&select=*`);
  } else return json({ error: "unknown action" }, 400);
  if (!series) return json({ error: "not found" }, 404);
  const [src] = await db(`series_sources?series_id=eq.${series.id}&select=*`);

  const kind = body.action === "classes" ? "classes" : ["monthly", "weekly", "daily", "final", "initial"].includes(body.kind) ? body.kind : (body.action === "discover" ? "discover" : "manual");
  // never two searches for the same race (or championship calendar) at once: a check already running is joined, never repeated.
  // Scheduled checks also wait an hour after the last real check; a check started by hand only waits for one that's still running.
  if (body.action === "check_event" || body.action === "discover") {
    const f = ev ? `event_id=eq.${ev.id}` : `series_id=eq.${series.id}&event_id=is.null&kind=in.(discover,monthly,weekly,daily,initial,final,manual)`;
    const scheduled = ["monthly", "weekly", "daily", "final", "initial"].includes(body.kind);
    const since = new Date(Date.now() - (scheduled ? 60 : 15) * 60000).toISOString();
    const [dup] = await db(`check_runs?${f}&ran_at=gte.${since}&result=not.in.(error,skipped_unchanged)&select=id,result&order=ran_at.desc&limit=1`).catch(() => [null]) || [];
    if (dup && (dup.result === "running" || scheduled)) return json({ run_id: dup.id, skipped: "already being checked" });
  }
  const [run] = await ins("check_runs", { series_id: series.id, event_id: ev?.id || null, kind, result: "running", pages: [] });
  // a championship never checked for its classes: structure first (which classes, which only race some rounds), then the calendar
  if (body.action === "discover" && kind === "discover" && !(series.classes || []).length) {
    const [cf] = await db(`proposals?series_id=eq.${series.id}&kind=eq.class_format&select=id&limit=1`).catch(() => [null]);
    if (!cf) {
      const [cr] = await ins("check_runs", { series_id: series.id, kind: "class_format", result: "running", pages: [] });
      bgRun("class_format", series, cr.id, run.id);
      return json({ run_id: run.id });
    }
  }
  const job = (async () => {
    try {
      const r = body.action === "discover" ? await discover(series, src, run.id, kind) : body.action === "links" ? await links(series, run.id, src) : body.action === "classes" ? await classesJob(series, src, run.id, body) : await checkEvent(ev, series, src, run.id, kind);
      await patch("check_runs", `id=eq.${run.id}`, { result: r.result, summary: r.summary, usage: r.usage, pages: r.pages, trace: (r as any).trace || null, finished_at: new Date().toISOString() });
    } catch (e) {
      await patch("check_runs", `id=eq.${run.id}`, { result: "error", error: String((e as Error).message || e).slice(0, 500), finished_at: new Date().toISOString() });
    }
  })();
  // @ts-ignore EdgeRuntime is provided by Supabase
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(job); else await job;
  return json({ run_id: run.id });
});
