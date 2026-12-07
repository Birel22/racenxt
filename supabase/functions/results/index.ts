// Results agent: reads the official result files of the timing company and puts each subscribed athlete's
// practice, qualifying and race results on their page. No AI: Al Kamel (IMSA, WEC family, ELMS, Asian Le Mans, Le Mans Cup…)
// publishes CSV classifications listed in a public manifest.
//
// POST { action: "due" }                      + x-cron-secret -> called by the agent's tick: races of the last 3 days
// POST { action: "series", series_id, year }  + x-cron-secret -> a whole season (first fill, or a manual check)
// POST { action: "event", event_id }          + x-cron-secret or admin -> one race weekend
// The athlete's name in the official file decides (car number and class only help choose). Results go live without review.
const SB = Deno.env.get("SUPABASE_URL")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SRK, Authorization: `Bearer ${SRK}`, "Content-Type": "application/json" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type, x-cron-secret, apikey" } });
async function db(path: string, opt: RequestInit = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...opt, headers: { ...H, Prefer: "return=representation", ...(opt.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`db ${r.status}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
}
const ins = (t: string, row: unknown) => db(t, { method: "POST", body: JSON.stringify(row) });
const norm = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const carNo = (s: unknown) => String(s ?? "").replace(/[^0-9a-z]/gi, "").replace(/^0+(?=\d)/, "").toUpperCase();
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

// ---------- Al Kamel ----------
const AK = "https://files.alkamelcloud.com/";
const akUrl = (rel: string) => rel.startsWith("http") ? rel : AK + rel.split("/").map(encodeURIComponent).join("/");
async function getJson(url: string) { const r = await fetch(url, { headers: { "cache-control": "no-cache" } }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); }
// every file of the seasons that cover these years: [{ rel, name }]
async function akFiles(client: string, years: number[]) {
  const idx = await getJson(`${AK}${client}/manifests/results.json?_=${Date.now()}`);
  let seasons: any[] = idx?.seasons || [];
  if (idx?.type === "series_index") for (const s of idx.series || []) { try { const i2 = await getJson(akUrl(s.indexUrl)); seasons = seasons.concat(i2?.seasons || []); } catch (_) { /* skip */ } }
  const want = seasons.filter(s => years.some(y => String(s.name || s.id).includes(String(y))));
  const files: { rel: string; name: string }[] = [];
  const walk = (n: any[]) => { for (const f of n || []) { if (f?.url) files.push({ rel: f.url, name: f.name || "" }); walk(f?.children); } };
  for (const s of want) { try { const m = await getJson(akUrl(s.manifestUrl) + `?_=${Date.now()}`); walk(m?.folders); } catch (_) { /* season not readable */ } }
  return files;
}
// session folders of one championship: { key, when (local yyyy-mm-ddThh:mm), date, label, type, files[] }
function akSessions(files: { rel: string }[], folder: string) {
  const want = norm(folder), by = new Map<string, any>();
  for (const f of files) {
    const p = f.rel.split("/"), i = p.findIndex(x => /^\d{12}_/.test(x));
    if (i < 2) continue;
    const champ = norm(p[i - 1].replace(/^\d+_/, ""));
    if (!(champ === want || champ.includes(want) || want.includes(champ))) continue;
    const key = p.slice(0, i + 1).join("/");
    if (!by.has(key)) {
      const m = p[i].match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})_(.+)$/)!;
      const label = m[6].trim();
      const type = /2nd best/i.test(label) ? null : /qualif/i.test(label) ? "qualifying" : (/\brace\b|\bcourse\b|\bgara\b|\brennen\b/i.test(label) && !/practice|warm|test|pre-?race/i.test(label)) ? "race"
        : /warm/i.test(label) ? "warmup" : /practice|essais|libre|libera|training|\bFP\s*\d|\bP\d\b/i.test(label) && !/test/i.test(label) ? "practice" : null;
      by.set(key, { key, folder: p[i], label, type, date: `${m[1]}-${m[2]}-${m[3]}`, when: `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`, files: [] });
    }
    by.get(key).files.push({ rel: f.rel, sub: p.slice(i + 1, -1).join("/"), base: p[p.length - 1] });
  }
  return [...by.values()].filter(s => s.type);
}
// the classification CSV to read: official first, then provisional, then the last hour of the race
function akPick(sess: any) {
  const c = sess.files.filter((f: any) => /\.csv$/i.test(f.base)).map((f: any) => ({ ...f, b: f.base.replace(/^\d+_/, "") }))
    .filter((f: any) => /^(classification|results)[_ ]/i.test(f.b) && !/bycategory|by ?class|by ?hour|driver|lap|sector|speed|pit|time ?card|weather|flag|grid/i.test(f.b));
  if (!c.length) return null;
  const rank = (f: any) => (/official/i.test(f.b) && !/unofficial/i.test(f.b) ? 3 : /provisional/i.test(f.b) ? 2 : /unofficial/i.test(f.b) ? 1 : 2.5) * 1000 + (f.sub ? (+((f.sub.match(/(\d+)\s*$/) || [])[1] || 0)) : 999);
  c.sort((a: any, b: any) => rank(b) - rank(a));
  const f = c[0];
  return { url: akUrl(f.rel), official: /official/i.test(f.b) && !/unofficial/i.test(f.b) || (!/provisional|unofficial/i.test(f.b)) };
}
function parseCsv(txt: string) {
  const lines = txt.replace(/^﻿/, "").split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return { head: [] as string[], rows: [] as string[][] };
  const d = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ";" : ",";
  const split = (l: string) => { const out: string[] = []; let cur = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === d && !q) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out.map(x => x.trim()); };
  return { head: split(lines[0]).map(h => h.toUpperCase().replace(/\s+/g, "_")), rows: lines.slice(1).map(split) };
}
function readClassification(txt: string) {
  const { head, rows } = parseCsv(txt);
  const col = (re: RegExp) => head.findIndex(h => re.test(h));
  const iPos = col(/^(POSITION|POS)$/), iNum = col(/^(NUMBER|NO|CAR_?(NUMBER|NO)|NR)$/), iSt = col(/^STATUS$/), iCls = col(/^(CLASS|CATEGORY|CAT)$/), iPic = col(/^(POSITION_IN_CLASS|CLASS_POSITION|PIC|POS_IN_CLASS|CLASS_POS)$/);
  const iDrv = head.map((h, i) => (/DRIVER/.test(h) && (/NAME/.test(h) || /^DRIVERS?_?\d*$/.test(h))) ? i : -1).filter(i => i >= 0);
  const iRk = head.map((h, i) => /ROOKIE/.test(h) ? i : -1).filter(i => i >= 0);
  if (iNum < 0) return [];
  const seen = new Map<string, number>();
  return rows.filter(r => r[iNum]).map(r => {
    const cls = iCls >= 0 ? r[iCls] : "";
    const st = (iSt >= 0 ? r[iSt] : "") || "";
    const status = /disq|dsq|excl/i.test(st) ? "dsq" : /did not start|dns/i.test(st) ? "dns" : /not classified|^nc$/i.test(st) ? "nc" : /retired|dnf|did not finish/i.test(st) ? "dnf" : "classified";
    const pos = parseInt(iPos >= 0 ? r[iPos] : "", 10);
    let pic = iPic >= 0 ? parseInt(r[iPic], 10) : NaN;
    if (isNaN(pic) && status === "classified" && !isNaN(pos)) { const k = norm(cls); pic = (seen.get(k) || 0) + 1; seen.set(k, pic); }
    const rookie = iRk.some(i => /^(y|yes|x|r|1|true|rookie)$/i.test((r[i] || "").trim())) || iDrv.some(i => /\(r\)/i.test(r[i] || ""));
    return { pos: isNaN(pos) ? null : pos, pic: isNaN(pic) ? null : pic, num: carNo(r[iNum]), cls, status, drivers: norm(iDrv.map(i => (r[i] || "").replace(/\(r\)/gi, "")).join(" ")), rookie };
  });
}

// ---------- rookies: not a class. A rookie races for the overall; the rookie position comes on top ----------
const ROOKIE = /\brookies?\b|^(r|rk)$/i;
function rookieFix(rows: any[]) {
  const isR = (r: any) => !!r.rookie || ROOKIE.test(String(r.cls || "").trim());
  if (!rows.some(isR)) return rows;
  const real = new Set(rows.filter(r => !isR(r)).map(r => norm(r.cls)));
  const oneClass = real.size <= 1, mainCls = oneClass ? (rows.find(r => !isR(r))?.cls || "") : "";
  let rk = 0; const order = [...rows].sort((a, b) => (a.pos ?? 1e9) - (b.pos ?? 1e9));
  for (const r of order) {
    const rookie = isR(r);
    if (rookie) { r.rookie = true; r.rookie_pos = r.status === "classified" && r.pos ? ++rk : null; r.cls = mainCls; }
    // one real class (or none): everybody's main result is the overall position, rookies counted in
    if ((oneClass || rookie) && r.status === "classified") r.pic = r.pos ?? r.pic;
  }
  return rows;
}

// ---------- Formula 1: the official results pages on formula1.com ----------
const F1 = "https://www.formula1.com";
const strip = (h: string) => h.replace(/<(svg|script|style)[\s\S]*?<\/\1>/gi, "").replace(/<span class="md:hidden">[^<]*<\/span>/gi, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
function htmlTable(html: string) {
  const t = html.match(/<table[\s\S]*?<\/table>/i)?.[0] || "";
  const head: string[] = [...t.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)].map(m => strip(m[1]).toUpperCase().replace(/[.\s]+$/, ""));
  const rows = [...t.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(m => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(c => strip(c[1]))).filter(r => r.length);
  if (!head.length && rows.length) head.push(...rows.shift()!.map(h => h.toUpperCase().replace(/[.\s]+$/, "")));   // header written as a normal row
  return { head, rows, raw: t };
}
const MON: Record<string, string> = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };
async function f1Sessions(events: any[], years: number[]) {
  const out: any[] = [];
  for (const y of years) {
    const r = await fetch(`${F1}/en/results/${y}/races`, { headers: { "user-agent": "Mozilla/5.0" } }); if (!r.ok) continue;
    const html = await r.text(), { raw } = htmlTable(html);
    // each finished Grand Prix: its link and its date
    const races = [...raw.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(m => {
      const href = m[1].match(/href="(\/en\/results\/\d{4}\/races\/(\d+)\/([^/"]+))\/race-result"/);
      const d = strip(m[1]).match(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i);
      return href && d ? { base: href[1], id: href[2], slug: href[3], date: `${y}-${MON[d[2].toLowerCase()]}-${d[1].padStart(2, "0")}` } : null;
    }).filter(Boolean) as any[];
    // the table only lists a Grand Prix once its race is over; the race menu above it lists every one, in calendar order.
    // A weekend in progress (practice, qualifying done, race not yet) is found there.
    const menu: { base: string; id: string; slug: string }[] = [];
    for (const m of html.matchAll(new RegExp(`href="(/en/results/${y}/races/(\\d+)/([a-z0-9-]+))/race-result"`, "g"))) if (!menu.some(x => x.id === m[2])) menu.push({ base: m[1], id: m[2], slug: m[3] });
    const open = menu.filter(x => !races.some(f => f.id === x.id));
    for (const ev of events.filter(e => +e.start_date.slice(0, 4) === y)) {
      let race = races.find(x => x.date >= ev.start_date && x.date <= addDays(ev.end_date || ev.start_date, 1));
      if (!race && ev.start_date <= today() && today() <= addDays(ev.end_date || ev.start_date, 1) && open.length) {
        // by name (menu "abu-dhabi" = our "Abu Dhabi Grand Prix", or the venue's city / country); else the next race on the calendar
        const [vv] = await db(`events?id=eq.${ev.id}&select=venues(name,city,country)`).catch(() => [null]);
        const words = " " + norm([ev.name, vv?.venues?.name, vv?.venues?.city, vv?.venues?.country].filter(Boolean).join(" ")) + " ";
        race = open.find(x => words.includes(" " + x.slug.replace(/-/g, " ") + " ")) || open[0];
      }
      if (!race) continue;
      const ours: any[] = await db(`sessions?event_id=eq.${ev.id}&type=in.(practice,qualifying,race,warmup,stage,power_stage)&select=id,type,label,local_start&order=local_start`);
      const prac = ours.filter(o => o.type === "practice");
      for (const o of ours) {
        if (o.type === "warmup") continue;
        const sprint = /sprint/i.test(o.label), page = o.type === "practice" ? `practice/${prac.indexOf(o) + 1}` : o.type === "race" ? (sprint ? "sprint-results" : "race-result") : (sprint ? "sprint-qualifying" : "qualifying");
        const url = `${F1}${race.base}/${page}`;
        out.push({ event_id: ev.id, folder: `f1-${race.id}-${page.replace("/", "-")}`, label: o.label, type: o.type, date: o.local_start.slice(0, 10), when: o.local_start.slice(0, 16), load: async () => {
        const p = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } }); if (!p.ok) return null;
          const { head, rows } = htmlTable(await p.text());
          const iPos = head.findIndex(h => /^POS/.test(h)), iNo = head.findIndex(h => /^NO/.test(h)), iDrv = head.findIndex(h => /DRIVER/.test(h)), iTime = head.findIndex(h => /TIME|RETIRED/.test(h));
          if (iNo < 0 || iDrv < 0) return null;
          return { url, official: true, rows: rows.map(c => {
            const pos = parseInt(c[iPos], 10), t = (c[iTime] || "") + " " + (c[iPos] || "");
            const status = /\bDQ|DSQ/i.test(t) ? "dsq" : /\bDNS/i.test(t) ? "dns" : /\bDNF/i.test(t) ? "dnf" : isNaN(pos) ? "nc" : "classified";
            return { pos: isNaN(pos) ? null : pos, pic: isNaN(pos) ? null : pos, num: carNo(c[iNo]), cls: "", status, drivers: norm(c[iDrv]) };
          }) };
        } });
      }
    }
  }
  return out;
}


// ---------- WRC (wrc.com): the official results feed behind wrc.com's results pages (exact and free) ----------
// One "session" per special stage: the crew's time and position on the stage, and the classification of the rally
// after that stage. Then the final classification. Positions in a class (WRC2, WRC3, Junior WRC…) are counted here
// from each crew's eligibility on the entry list ("WRC2 (D/C)", "JWRC / WRC3"); Rally1 cars are the top class.
const WRCF = "https://p-p.redbull.com/rb-wrccom-lintegration-yv-prod/api";
async function wrcSessions(series: any, src: any, events: any[], years: number[]) {
  const out: any[] = [];
  const seasons: any[] = await getJson(`${WRCF}/seasons.json`).catch(() => []);
  const classes: string[] = series.classes || (await db(`series?id=eq.${series.id}&select=classes`).catch(() => []))?.[0]?.classes || [];
  // a feed class name -> ours ("JWRC" -> "FIA Junior WRC"; the Rally1 group -> "WRC" / "WRC1")
  const ours = (t: string) => classes.find(c => norm(c) === norm(t)) || (t === "JWRC" ? classes.find(c => /junior/i.test(c)) : undefined) || (t === "Rally1" ? classes.find(c => /^wrc1?$/i.test(c.trim())) : undefined) || "";
  const clsOf = (e: any) => { const set = new Set<string>(); if (e.group?.name === "Rally1") set.add(ours("Rally1")); for (const t of String(e.eligibility || "").replace(/\([^)]*\)/g, " ").split(/[\s/]+/)) if (t) set.add(ours(t)); set.delete(""); return [...set]; };
  for (const y of years) {
    const sea = seasons.find(x => x.year === y && norm(x.name) === norm(src.season || "World Rally Championship"));
    if (!sea) continue;
    const det = await getJson(`${WRCF}/season-detail.json?seasonId=${sea.seasonId}`).catch(() => null);
    for (const ev of events.filter(e => (e.year || +e.start_date.slice(0, 4)) === y)) {
      const round = (det?.seasonRounds || []).find((r: any) => r.event?.startDate && Math.abs(Date.parse(r.event.startDate) - Date.parse(ev.start_date)) <= 3 * 864e5);
      if (!round) continue;
      const id = round.eventId, base = `${WRCF}/events/${id}`;
      const info = await getJson(`${base}.json`).catch(() => null); const rally = info?.rallies?.find((r: any) => r.isMain) || info?.rallies?.[0];
      if (!rally) continue;
      const [stages, entries, itin, rets] = await Promise.all([getJson(`${base}/stages.json`), getJson(`${base}/rallies/${rally.rallyId}/entries.json`), getJson(`${base}/itineraries/${rally.itineraryId}.json`).catch(() => null), getJson(`${base}/retirements.json`).catch(() => [])]);
      const byEntry = new Map<number, any>(entries.map((e: any) => [e.entryId, e]));
      const startAt: Record<string, string> = {};
      for (const leg of itin?.itineraryLegs || []) for (const sec of leg.itinerarySections || []) for (const c of sec.controls || []) if (c.type === "StageStart" && c.firstCarDueDateTimeLocal) startAt[c.code] = c.firstCarDueDateTimeLocal.slice(0, 16);
      const ourSes: any[] = ev._sessions || await db(`sessions?event_id=eq.${ev.id}&type=in.(stage,power_stage)&select=id,type,label,local_start&order=local_start`).catch(() => []) || [];
      const gone = new Set<number>((rets || []).filter((r: any) => r.status === "Permanent").map((r: any) => r.entryId));
      // ordered list -> rows: overall position, position in each class
      const rowsOf = (list: any[], after?: any[]) => {
        const seen: Record<string, number> = {}, seenA: Record<string, number> = {}, afterPics = new Map<number, Record<string, number>>(), afterPos = new Map<number, number>();
        for (const x of [...(after || [])].sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9))) { const e = byEntry.get(x.entryId); if (!e || x.position == null) continue; afterPos.set(x.entryId, x.position); const p: Record<string, number> = {}; for (const c of clsOf(e)) p[c] = seenA[c] = (seenA[c] || 0) + 1; afterPics.set(x.entryId, p); }
        return [...list].sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9)).map(x => {
          const e = byEntry.get(x.entryId); if (!e) return null;
          const ok = x.position != null && (!x.status || x.status === "Completed");
          const pics: Record<string, number> = {}; if (ok) for (const c of clsOf(e)) pics[c] = seen[c] = (seen[c] || 0) + 1;
          const cl = clsOf(e);
          return { pos: ok ? x.position : null, pic: ok && cl.length ? pics[cl[0]] : ok ? x.position : null, pics, num: carNo(e.identifier), cls: cl[0] || "", status: ok ? "classified" : gone.has(x.entryId) ? "dnf" : "nc",
            drivers: norm(`${e.driver?.fullName || ""} ${e.codriver?.fullName || ""}`), after: afterPos.get(x.entryId) ?? null, after_pics: afterPics.get(x.entryId) || {} };
        }).filter(Boolean);
      };
      let lastWhen = "";
      for (const st of stages.filter((x: any) => /^SS\d+$/.test(x.code) && x.status !== "ToRun" && x.status !== "Cancelled")) {
        const n = st.code.slice(2), mine = ourSes.find(o => new RegExp(`^SS\\s*${n}\\b`, "i").test(o.label));
        const when = (mine?.local_start || startAt[st.code] || "").replace(" ", "T").slice(0, 16);
        if (!when) continue;
        lastWhen = when > lastWhen ? when : lastWhen;
        const type = st.stageType === "PowerStage" ? "power_stage" : "stage";
        out.push({ event_id: ev.id, folder: `wrc-${id}-${st.code}`, label: mine?.label || `${st.code} ${st.name}`, type, date: when.slice(0, 10), when, load: async () => {
          const [times, after] = await Promise.all([getJson(`${base}/stages/${st.stageId}/stagetimes.json?rallyId=${rally.rallyId}`), getJson(`${base}/stages/${st.stageId}/results.json?rallyId=${rally.rallyId}`)]);
          return { url: `${base}/stages/${st.stageId}/stagetimes.json`, official: st.status === "Completed" || st.status === "Interrupted", source: "wrc.com results feed", rows: rowsOf(times, after) };
        } });
      }
      // the final classification, once the rally is over
      if (lastWhen && info.finishDate && info.finishDate < today()) out.push({ event_id: ev.id, folder: `wrc-${id}-final`, label: "Final classification", type: "race", date: info.finishDate, when: lastWhen, final: true, load: async () => {
        const res = await getJson(`${base}/rallies/${rally.rallyId}/results.json`);
        return { url: `${base}/rallies/${rally.rallyId}/results.json`, official: true, source: "wrc.com results feed", rows: rowsOf(res) };
      } });
    }
  }
  return out;
}


// ---------- ITS (its-results.com): the timing company of the Ultimate Cup Series and others (exact and free) ----------
// Its results app reads a public data feed: championship -> seasons -> races (one folder per category) -> sessions ->
// the official classification as an Excel file, which we read exactly. src: { cs: "ucs", folder: "European Endurance Prototype Cup" }
const ITS = "https://api.its-results.com/v1";
async function itsSessions(series: any, src: any, events: any[], years: number[]) {
  const out: any[] = [];
  const cs = await getJson(`${ITS}/Cs/getChampionship/${encodeURIComponent(src.cs)}`).catch(() => null); if (!cs?.id) return out;
  const seasons: any[] = await getJson(`${ITS}/Cs/getSeasons/${cs.id}`).catch(() => []);
  const classes: string[] = series.classes || (await db(`series?id=eq.${series.id}&select=classes`).catch(() => []))?.[0]?.classes || [];
  // "BC" -> "Bronze Cup" (a class's initials), "-" -> no class
  const clsName = (c: string) => { const k = norm(c).replace(/\s/g, ""); if (!k) return ""; return classes.find(x => norm(x).replace(/\s/g, "") === k) || classes.find(x => norm(x).split(" ").map(w => w[0]).join("") === k) || c; };
  const overall = classes.find(x => /^(overall|general|scratch)$/i.test(x.trim()));
  for (const y of years) {
    const sea = seasons.find(x => String(x.name) === String(y)) || seasons.find(x => String(x.name).includes(String(y))); if (!sea) continue;
    const races: any[] = await getJson(`${ITS}/Cs/getEvents/${sea.id}`).catch(() => []);
    for (const ev of events.filter(e => (e.year || +e.start_date.slice(0, 4)) === y)) {
      const race = races.find(r => r.beginDate && Math.abs(Date.parse(r.beginDate) - Date.parse(ev.start_date)) <= 3 * 864e5);
      const folder = race?.folders?.find((f: any) => norm(f.name) === norm(src.folder)) || race?.folders?.find((f: any) => norm(f.name).includes(norm(src.folder)));
      if (!folder) continue;
      const ss: any[] = await getJson(`${ITS}/Results/getSessions/${folder.id}`).catch(() => []);
      for (const se of ss) {
        const d = String(se.day || "").match(/(\d{1,2})\/(\d{1,2})/), h = String(se.hour || "").match(/(\d{1,2})h(\d{2})/);
        if (!d) continue;
        const when = `${y}-${d[2].padStart(2, "0")}-${d[1].padStart(2, "0")}T${h ? `${h[1].padStart(2, "0")}:${h[2]}` : "12:00"}`;
        const nm = norm(se.name);
        const type = /warm/.test(nm) ? "warmup" : /qualif/.test(nm) ? "qualifying" : /practice|essais|libre|test/.test(nm) ? "practice" : /race|course|endurance|\b\d+ ?h\b|hours|heures/.test(nm) ? "race" : "";
        if (!type) continue;
        out.push({ event_id: ev.id, folder: `its-${se.id}`, label: se.name, type, date: when.slice(0, 10), when, load: async () => {
          const docs: any[] = await getJson(`${ITS}/Results/getResults/${se.id}`);
          const fin = docs.find(x => x.online !== false && x.xlsUploaded && /^(final ranking|final classification|classement final)/i.test(x.name)), prov = docs.find(x => x.online !== false && x.xlsUploaded && /^(provisional ranking|provisional classification|classement provisoire)/i.test(x.name));
          const doc = fin || prov; if (!doc) return null;
          const url = `${ITS}/download-xls?result=${doc.id}&name=results`;
          const r = await fetch(url); if (!r.ok) return null;
          const XLSX: any = await import("https://esm.sh/xlsx@0.18.5");
          const wb = XLSX.read(new Uint8Array(await r.arrayBuffer()), { type: "array" });
          const rows: any[][] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" });
          return { url, official: !!fin, source: "ITS results (Excel)", rows: itsRows(rows, clsName, overall) };
        } });
      }
    }
  }
  return out;
}
function itsRows(rows: any[][], clsName: (c: string) => string, overall?: string) {
  const hi = rows.findIndex(r => r.some(c => /^pos\.?$/i.test(String(c).trim())) && r.some(c => /^(no|n°|#)\.?$/i.test(String(c).trim())));
  if (hi < 0) return [];
  const H = rows[hi].map(c => String(c).trim().toLowerCase()), col = (re: RegExp) => H.findIndex(h => re.test(h));
  const iPos = col(/^pos/), iNo = col(/^(no|n°|#)/), iDrv = col(/^drivers?$|^pilotes?$/), iCat = col(/^cat/);
  const seen: Record<string, number> = {}, out: any[] = [];
  for (const r of rows.slice(hi + 1)) {
    const num = carNo(r[iNo]); if (!num) continue;
    const p = parseInt(String(r[iPos]), 10), ok = !isNaN(p);
    const cat = iCat >= 0 && !/^-?$/.test(String(r[iCat]).trim()) ? clsName(String(r[iCat]).trim()) : "";
    const pics: Record<string, number> = {};
    if (ok) { if (overall) pics[overall] = p; if (cat) pics[cat] = seen[cat] = (seen[cat] || 0) + 1; }
    const txt = r.map(c => String(c)).join(" ");
    // one driver named in full ("DELÉTRAZ Jean-Denis (B)", qualifying): the first name must match too (relatives share cars)
    const one = String(r[iDrv] ?? "").trim().match(/^(.*?[A-ZÀ-ÖØ-Þ]{2,}[^a-zà-ÿ]*?)\s+([A-ZÀ-ÖØ-Þ][a-zà-ÿ][^(]*?)\s*(\([A-Z]\))?$/);
    out.push({ pos: ok ? p : null, pic: ok ? (cat ? pics[cat] : p) : null, pics, by_cat: true, num, cls: cat, drivers: norm(String(r[iDrv] ?? "")), ...(one ? { first: norm(one[2]) } : {}),
      status: ok ? "classified" : /\bDSQ|disq/i.test(txt) ? "dsq" : /\bDNS\b/i.test(txt) ? "dns" : /\bDNF|ab\b|abandon/i.test(txt) ? "dnf" : "nc" });
  }
  return out;
}

// ---------- F2 / F3: the round page on the official site ----------
// Results: the FIA's results page for each session (fia.com/events/…); the round page's Results box as a fallback.
async function f2Sessions(site: string, events: any[], years: number[], fia?: string, fiaRounds: Record<string, string> = {}, fiaCal?: string) {
  const out: any[] = [];
  for (const y of years) {
    // The FIA names some rounds differently from the F2 site and from us ("Yas Island" vs "Yas Marina").
    // So we never go by names: the FIA's own calendar page gives each round's last day, and the race is matched by its dates.
    const fiaByDate: { slug: string; end: string }[] = [];
    if (fia && fiaCal) try {
      const cr = await fetch(`https://www.fia.com/events/${fia}/season-${y}/${fiaCal}`, { headers: { "user-agent": "Mozilla/5.0" } });
      if (cr.ok) for (const m of (await cr.text()).replace(/\s+/g, " ").matchAll(new RegExp(`class="to-date cell"> <div class="day">(\\d{1,2})</div> <div class="month">([A-Za-z]{3})[\\s\\S]{0,300}?/season-${y}/([a-z0-9-]+)"`, "g")))
        if (MON[m[2].toLowerCase()]) fiaByDate.push({ slug: m[3], end: `${y}-${MON[m[2].toLowerCase()]}-${m[1].padStart(2, "0")}` });
    } catch (_) { /* the names below */ }
    const r = await fetch(`${site}/en/racing/${y}`, { headers: { "user-agent": "Mozilla/5.0" } }); if (!r.ok) continue;
    const html = await r.text(), rounds: any[] = [];
    for (const m of html.matchAll(new RegExp(`href="(/en/racing/${y}/[a-z0-9-]+)"[^>]*>[^<]*</a>\\s*<span[^>]*>([^<]+)</span>`, "gi"))) {
      const d = m[2].match(/(\d{1,2})\s*([A-Z]{3})\s*$/i) || m[2].match(/-\s*(\d{1,2})\s*([A-Z]{3})/i);
      if (d && MON[d[2].toLowerCase()]) rounds.push({ path: m[1], end: `${y}-${MON[d[2].toLowerCase()]}-${d[1].padStart(2, "0")}` });
    }
    for (const ev of events.filter(e => +e.start_date.slice(0, 4) === y)) {
      const rd = rounds.find(x => x.end >= ev.start_date && x.end <= addDays(ev.end_date || ev.start_date, 1)); if (!rd) continue;
      const url = site + rd.path;
      const fr = fiaByDate.find(x => x.end >= ev.start_date && x.end <= addDays(ev.end_date || ev.start_date, 1));
      const ours: any[] = await db(`sessions?event_id=eq.${ev.id}&type=in.(practice,qualifying,race,warmup,stage,power_stage)&select=id,type,label,local_start&order=local_start`);
      for (const o of ours) out.push({ event_id: ev.id, folder: `f2-${rd.path.split("/").pop()}-${norm(o.label).replace(/\s/g, "-")}`, label: o.label, type: o.type, date: o.local_start.slice(0, 10), when: o.local_start.slice(0, 16), load: async () => {
        // practice: the site's own results data (every session, any time); the FIA has no practice page
        if (o.type === "practice" || o.type === "warmup") { const d = await f2Data(url, o); if (d) return d; }
        // first the site's own results data when it is the final version: it comes straight from the timing service
        // and carries the stewards' later decisions (Abu Dhabi 2026: a disqualification the FIA page didn't show yet)
        const site = await f2Data(url, o);
        if (site?.official) return site;
        // then the FIA's own results page for this session (every session, any time, with car numbers)
        let fiaNote = "", fiaTried = "";
        if (fia && o.type !== "practice" && o.type !== "warmup") {   // the FIA publishes no practice page: practice comes from the round page
          const kind = o.type === "qualifying" ? "qualifying-classification" : /sprint/i.test(o.label) ? "sprint-race-classification" : "feature-race-classification";
          // the FIA sometimes names a round differently (F2 site "yas-marina" = FIA "yas-island"): results_source.fia_rounds maps them
          const slug = rd.path.split("/").pop()!, fu = `https://www.fia.com/events/${fia}/season-${y}/${fr?.slug || fiaRounds[slug] || slug}/${kind}`;
          try {
            const fp = await fetch(fu, { headers: { "user-agent": "Mozilla/5.0" } });
            if (fp.ok) {
              const { head, rows } = htmlTable(await fp.text());
              const iPos = head.findIndex(h => /^POS/.test(h)), iNo = head.findIndex(h => /^NR|^NO/.test(h)), iDrv = head.findIndex(h => /DRIVER/.test(h)), iTime = head.findIndex(h => /^TIME$/.test(h));
              if (iDrv >= 0 && rows.length) return { url: fu, official: true, source: "FIA classification", rows: rows.map(c => {
                // the FIA writes 999 as the position of cars not classified (the reason, DNF etc., sits in the gap column)
                const p0 = parseInt(c[iPos], 10), pos = isNaN(p0) || p0 >= 900 ? NaN : p0, t = c.join(" ");
                const status = /\bDQ\b|\bDSQ\b/i.test(t) ? "dsq" : /\bDNS\b/i.test(t) ? "dns" : /\bDNF\b/i.test(t) ? "dnf" : isNaN(pos) ? "nc" : "classified";
                return { pos: isNaN(pos) ? null : pos, pic: isNaN(pos) ? null : pos, num: iNo >= 0 ? carNo(c[iNo]) : "", cls: "", status, drivers: norm(c[iDrv]) };
              }) };
            }
          } catch (_) { /* the F2 page below */ }
          fiaNote = "FIA page not published yet"; fiaTried = fu;
        }
        // then the site's own results data, then the Results box of the round page
        if (site) return { ...site, note: fiaNote, tried: fiaTried };
        const p = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } }); if (!p.ok) return null;
        const page = await p.text(), i = page.indexOf(">Results</h2>"); if (i < 0) return null;
        const part = page.slice(i), shown = strip(part.match(/class="[^"]*_label"[^>]*>([^<]+)</)?.[1] || "");
        if (norm(shown) !== norm(o.label)) return null;   // the box shows another session right now
        // the box shows only the top 5, but the page carries the full classification of that session as data
        // (what "Show all" expands): read every driver from it
        const full = f2Embedded(page);
        if (full.length > 5) return { url, official: false, source: "Round page (full data)", note: fiaNote, tried: fiaTried, rows: full };
        const { head, rows } = htmlTable(part);
        const iPos = head.findIndex(h => /^POS/.test(h)), iDrv = head.findIndex(h => /DRIVER/.test(h)), iTime = head.findIndex(h => /TIME/.test(h));
        if (iDrv < 0) return null;
        return { url, official: false, source: "Round page (top 5 only)", note: fiaNote, tried: fiaTried, rows: rows.map(c => {
          const pos = parseInt(c[iPos], 10), t = (c[iTime] || "") + " " + (c[iPos] || "");
          const status = /\bDQ|DSQ/i.test(t) ? "dsq" : /\bDNS/i.test(t) ? "dns" : /\bDNF/i.test(t) ? "dnf" : isNaN(pos) ? "nc" : "classified";
          return { pos: isNaN(pos) ? null : pos, pic: isNaN(pos) ? null : pos, num: "", cls: "", status, drivers: norm(c[iDrv]) };
        }) };
      } });
    }
  }
  return out;
}

// The F2 / F3 round page lists every session of the weekend with the address of its results data
// ("f2/practice?meeting=1302&session=0"), and the address + public key of the results service the page itself uses.
// We read both from the page each time (nothing stored), then ask the service for that session.
async function f2Data(pageUrl: string, o: any) {
  try {
    const p = await fetch(pageUrl, { headers: { "user-agent": "Mozilla/5.0" } }); if (!p.ok) return null;
    const txt = (await p.text()).replace(/\\+"/g, '"').replace(/\\+u0026/g, "&");
    // the results service's address sits right before its key (the page has other "baseUrl"s, e.g. the cookie service)
    const svc = txt.match(/"baseUrl":"(https:\/\/[^"]+)","key":\{"public":"([^"]+)"/), base = svc?.[1], key = svc?.[2], path = txt.match(/"results":"(\/v\d+\/core-fom-results)"/)?.[1] || "/v2/core-fom-results";
    if (!base || !key) return null;
    const want = o.type === "practice" || o.type === "warmup" ? "practice" : o.type === "qualifying" ? "qualifying" : "race";
    const t0 = Date.parse(o.local_start.slice(0, 16) + ":00Z");
    let best: any = null;
    for (const m of txt.matchAll(/"startTime":"([0-9T:-]+)"[^{}]*?"value":"([a-z0-9]+\/([a-z]+)\?meeting=\d+&session=\d+)"/g)) {
      if (m[3] !== want) continue;
      const d = Math.abs(Date.parse(m[1].slice(0, 16) + ":00Z") - t0);
      if (d <= 3 * 36e5 && (!best || d < best.d)) best = { d, v: m[2] };
    }
    if (!best) return null;
    const u = `${base}${path}/${best.v}`;
    const r = await fetch(u, { headers: { apikey: key, locale: "en", "user-agent": "Mozilla/5.0" } }); if (!r.ok) return null;
    const res: any[] = (await r.json())?.sessionResults?.results || [];
    if (!res.length) return null;
    const rows = res.map(x => {
      const pos = parseInt(x.positionNumber ?? x.positionValue, 10), code = String(x.completionStatusCode || "").toUpperCase();
      const status = /DSQ|DQ/.test(code) ? "dsq" : /DNS/.test(code) ? "dns" : /DNF|RET/.test(code) ? "dnf" : isNaN(pos) ? "nc" : "classified";
      return { pos: isNaN(pos) ? null : pos, pic: isNaN(pos) ? null : pos, num: carNo(x.racingNumber), cls: "", status, drivers: norm(`${x.driverFirstName || ""} ${x.driverLastName || ""}`) };
    });
    return { url: pageUrl, official: !res.some(x => /provisional/i.test(x.version || "")), source: "Site results data", rows };
  } catch (_) { return null; }
}

// The F2 / F3 round page embeds the shown session's full classification as JSON (escaped inside a script):
// one object per driver with positionNumber, racingNumber, driverFirstName, driverLastName, completionStatusCode.
function f2Embedded(page: string) {
  const txt = page.replace(/\\\\"/g, '"').replace(/\\"/g, '"').replace(/\\\\u/g, "\\u");
  const str = (chunk: string, k: string) => { const m = chunk.match(new RegExp(`"${k}":"((?:[^"\\\\]|\\\\.)*)"`)); if (!m) return ""; try { return JSON.parse(`"${m[1]}"`); } catch (_) { return m[1]; } };
  const seen = new Set<string>(), out: any[] = [];
  for (const chunk of txt.split('{"sessionNumber"').slice(1)) {
    const c = chunk.slice(0, 2500), last = str(c, "driverLastName"); if (!last) continue;
    const first = str(c, "driverFirstName"), num = carNo(str(c, "racingNumber")), key = num + "|" + norm(last);
    if (seen.has(key)) continue; seen.add(key);
    const pos = parseInt(str(c, "positionNumber") || str(c, "positionValue"), 10), code = str(c, "completionStatusCode").toUpperCase();
    const status = /DSQ|DQ/.test(code) ? "dsq" : /DNS/.test(code) ? "dns" : /DNF|RET/.test(code) ? "dnf" : isNaN(pos) ? "nc" : "classified";
    out.push({ pos: isNaN(pos) ? null : pos, pic: isNaN(pos) ? null : pos, num, cls: "", status, drivers: norm(`${first} ${last}`) });
  }
  return out.sort((a, b) => (a.pos ?? 999) - (b.pos ?? 999));
}

// ---------- TSL Timing (tsl-timing.com): BTCC and support, British GT, British Superbikes, clubs… ----------
// The group's page (/Results/<club>/<year>) lists every round with its dates; a round's page has one section per
// championship (its name as a heading) and one PDF per session ("Qualifying", "Race 1 Result"…). Free: the PDF is
// read as text; only a PDF whose layout can't be read goes to the AI (about 1 cent).
const TSL = "https://www.tsl-timing.com";
// a TSL group page: the "Races" list (the page also has "Testing" in its menu, and test days after the races)
const tslRaces = (html: string) => { const parts = html.split(/<b>\s*Races\s*<\/b>/i); return parts[parts.length - 1].split(/<b>\s*Testing\s*<\/b>/i)[0]; };

function tslDates(txt: string, y: number) {
  const m = txt.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3})[a-z]*\s*(?:(\d{4}))?\s*-\s*(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/);
  if (m && MON[m[2].toLowerCase()] && MON[m[5].toLowerCase()]) return { start: `${m[3] || m[6]}-${MON[m[2].toLowerCase()]}-${m[1].padStart(2, "0")}`, end: `${m[6]}-${MON[m[5].toLowerCase()]}-${m[4].padStart(2, "0")}` };
  const one = txt.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/);
  if (one && MON[one[2].toLowerCase()]) { const d = `${one[3]}-${MON[one[2].toLowerCase()]}-${one[1].padStart(2, "0")}`; return { start: d, end: d }; }
  return null;
}
const words = (t: string) => new Set(norm(t).split(" ").filter(w => w.length >= 2 && !["the", "of", "by", "fia", "certified", "championship", "series", "cup"].includes(w)));
function tslSection(page: string, want: string[]) {
  // the championship's section: the heading sharing the most words with our names (sponsors in the title change every year)
  let best: any = null;
  for (const part of page.split(/class=["']championshipDiv["']/).slice(1)) {
    const h = strip(part.match(/<h3>([\s\S]*?)<\/h3>/)?.[1] || ""); if (!h) continue;
    const hw = words(h);
    const sc = Math.max(...want.map(w => { const ww = [...words(w)]; return ww.length ? ww.filter(x => hw.has(x)).length / ww.length : 0; }));
    if (sc > (best?.sc || 0)) best = { sc, head: h, links: [...part.matchAll(/<a[^>]*class=["']sessionName["'][^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(m => ({ url: new URL(m[1].replace(/&amp;/g, "&"), TSL).href, label: strip(m[2]) })) };
  }
  return best && best.sc >= 0.75 ? best : null;
}
function tslPick(o: any, links: any[]) {
  const ok = links.filter(l => !/grid|points|standing|lap ?chart|analysis|entry|timetable|bulletin/i.test(l.label));
  const base = (t: string) => norm(t.replace(/\b(result|results|classification|final)\b/gi, ""));
  const hit = ok.find(l => base(l.label) === norm(o.label)) || ok.filter(l => sessMatch(o, l.label)).sort((a, b) => a.label.length - b.label.length)[0];
  if (hit) return hit;
  // "FP 1" when the timing site has a single, unnumbered "Free Practice": the only one of that kind
  const same = ok.filter(l => !/\d/.test(l.label) && sessMatch({ ...o, label: o.label.replace(/\d+/g, "").trim() }, l.label));
  return same.length === 1 ? same[0] : null;
}
async function tslSessions(series: any, src: any, events: any[], years: number[]) {
  const [sec] = await db(`agent_secrets?key=eq.cron&select=value`);
  const want = [src.championship, series.name, series.short_name].filter(Boolean);
  const out: any[] = [];
  for (const y of years) {
    const r = await fetch(`${TSL}/Results/${src.club}/${y}`, { headers: { "user-agent": "Mozilla/5.0" } }); if (!r.ok) continue;
    // only the "Races" part of the list (test days follow it, sometimes on a race weekend's dates)
    const rounds = [...tslRaces(await r.text()).matchAll(/<a href="\/event\/(\d+)"[\s\S]*?<i>([^<]+)<\/i>/g)].map(m => ({ id: m[1], ...(tslDates(m[2], y) || {}) })).filter((x: any) => x.end);
    for (const ev of events.filter(e => +(e.start_date || "").slice(0, 4) === y || +(e.end_date || "").slice(0, 4) === y)) {
      const rd: any = rounds.find((x: any) => x.end >= ev.start_date && x.start <= addDays(ev.end_date || ev.start_date, 1)); if (!rd) continue;
      const url = `${TSL}/event/${rd.id}`;
      let sect: any = undefined;
      const section = async () => { if (sect === undefined) { const p = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } }); sect = p.ok ? tslSection(await p.text(), want) : null; } return sect; };
      let ours: any[] = ev._sessions || await db(`sessions?event_id=eq.${ev.id}&type=in.(practice,qualifying,race,warmup,stage,power_stage)&select=id,type,label,local_start&order=local_start`);
      // a past round added without its timetable: TSL's own list of sessions
      if (!ours.length && rd.end < today()) { const sc = await section(); if (sc) ours = sc.links.filter((l: any) => !/grid|points|standing|lap ?chart|analysis|entry|timetable|bulletin|book/i.test(l.label)).map((l: any, i: number) => ({ id: `t${i}`, type: /warm/i.test(l.label) ? "warmup" : /practice|essais/i.test(l.label) ? "practice" : /qualif/i.test(l.label) && !/race/i.test(l.label) ? "qualifying" : "race", label: l.label.replace(/\s*(result|results|classification)$/i, "").trim(), local_start: `${rd.end}T12:00:00` })); }
      for (const o of ours) out.push({ event_id: ev.id, folder: `tsl-${rd.id}-${norm(o.label).replace(/\s/g, "-")}`, label: o.label, type: o.type, date: o.local_start.slice(0, 10), when: o.local_start.slice(0, 16), load: async () => {
        const sc = await section(); if (!sc) return null;
        const l = tslPick(o, sc.links); if (!l) return null;
        const rows = await pdfRows(l.url);
        if (rows.length >= 3 && !looksWrong(rows)) return { url: l.url, official: !/provisional/i.test(l.label), source: `TSL ${sc.head}: ${l.label}`, rows };
        // a layout the free reader can't follow: the AI reads that one PDF
        const res = await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { "x-cron-secret": sec.value, "Content-Type": "application/json" }, body: JSON.stringify({ action: "read_pdfs", series_id: series.id, urls: [l.url], what: `${sc.head}, ${ev.name}, ${l.label}` }) });
        const j = await res.json().catch(() => null);
        if (!j?.found || !j.rows?.length) return null;
        return { url: l.url, official: !!j.final, ai: true, source: `TSL ${sc.head}: ${l.label} (PDF read by AI)`, rows: j.rows.map((x: any) => { const st = ["classified", "dnf", "dns", "dsq", "nc"].includes(x.status) ? x.status : "classified"; return { pos: x.pos ?? null, pic: st === "classified" ? x.pos ?? null : null, num: carNo(x.num), cls: "", status: st, drivers: norm(x.drivers) }; }) };
      } });
    }
  }
  return out;
}

// ---------- generic free readers: any results page with tables or PDF classifications ----------
// Tried before the AI reader. From the championship's results page: follow the link that matches this race
// (its name, round or dates), then the one that matches this session, and read a classification table or PDF there.
// Only used when the page clearly belongs to this race and session; anything doubtful goes to the AI reader.
type Getter = (u: string) => Promise<string | null>;
const plainGet: Getter = async u => { try { const r = await fetch(u, { headers: { "user-agent": "Mozilla/5.0" } }); if (!r.ok || /pdf/i.test(r.headers.get("content-type") || "")) return null; return await r.text(); } catch (_) { return null; } };
// a real browser on Browserless (free plan; token in the Supabase secret BROWSERLESS_TOKEN): for sites that only show results inside a browser
const browserGet: Getter = async u => {
  const t = Deno.env.get("BROWSERLESS_TOKEN"); if (!t) return null;
  try { const r = await fetch(`https://production-sfo.browserless.io/content?token=${t}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: u, gotoOptions: { waitUntil: "networkidle2", timeout: 30000 } }) }); return r.ok ? await r.text() : null; } catch (_) { return null; }
};
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const GENERIC = new Set(["grand", "prix", "race", "round", "championship", "series", "cup", "trophy", "the", "and", "weekend", "event", "festival", "international", "circuit", "racing", "hours", "heures", "ore", "stunden", "miles", "laps", "rally", "of", "de", "di", "der", "des", "del", "la", "le", "von", "classic", "world", "national", "open"]);
function pageLinks(html: string, base: string) {
  const out: { url: string; text: string }[] = [];
  for (const m of html.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)) { try { const url = new URL(m[1].replace(/&amp;/g, "&"), base).href; if (/^https?:/.test(url)) out.push({ url, text: strip(m[2]) }); } catch (_) { /* bad link */ } }
  return out;
}
function evScore(ev: any, s: string) {
  const t = " " + norm(decodeURIComponent(s.replace(/%(?![0-9a-f]{2})/gi, ""))) + " ";
  let n = 0;
  for (const w of norm(ev.name).split(" ")) if (w.length >= 3 && !/^\d+$/.test(w) && !GENERIC.has(w) && t.includes(" " + w + " ")) n += 2;
  if (ev.round && new RegExp(` (round|rd|r) ?0?${ev.round} `).test(t)) n += 2;
  for (let d = Date.parse(ev.start_date); d <= Date.parse(ev.end_date || ev.start_date); d += 864e5) {
    const x = new Date(d), dd = x.getUTCDate(), mm = x.getUTCMonth();
    if (t.includes(` ${x.toISOString().slice(0, 10).replace(/-/g, " ")} `) || t.includes(` ${dd} ${MONTHS[mm]} `) || t.includes(` ${dd} ${MONTHS[mm].slice(0, 3)} `) || t.includes(` ${String(dd).padStart(2, "0")} ${String(mm + 1).padStart(2, "0")} ${x.getUTCFullYear()} `)) { n += 2; break; }
  }
  return n;
}
function sessMatch(o: any, s: string) {
  const t = " " + norm(s) + " ", l = norm(o.label), num = (l.match(/\d+/) || [])[0];
  const words = o.type === "qualifying" ? ["qualif", "quali"] : o.type === "practice" ? ["practice", "free practice", "essais", "training", " fp"] : o.type === "warmup" ? ["warm"] : ["race", "course", "gara", "rennen", "final", "feature", "sprint"];
  if (!t.includes(" " + l + " ") && !words.some(w => t.includes(w))) return false;
  if (o.type === "race" && /sprint/.test(l) !== /sprint/.test(t)) return false;
  if (o.type !== "qualifying" && /qualif/.test(t)) return false;
  return !num || new RegExp(`\\D${num}\\D`).test(t);
}
// the biggest table with a position column and a driver (or car number) column
function tableRows(html: string) {
  let best: any[] = [];
  for (const t of html.match(/<table[\s\S]*?<\/table>/gi) || []) {
    const { head, rows } = htmlTable(t);
    const iPos = head.findIndex(h => /^(POS|P|PL|PLACE|RANK|CLT|CLASS\. ?POS|POSITION)\b/.test(h)), iNo = head.findIndex(h => /^(NO|NR|N°|NUM|NUMBER|CAR|#)\b/.test(h));
    const iDrv = head.findIndex(h => /DRIVER|NAME|PILOT|FAHRER|RIDER|CREW/.test(h)), iCls = head.findIndex(h => /^(CLASS|CAT|CATEGORY|CLS)$/.test(h)), iTime = head.findIndex(h => /TIME|GAP|STATUS/.test(h));
    if (iPos < 0 || (iDrv < 0 && iNo < 0)) continue;
    const out = rows.filter(c => c.length > Math.max(iPos, iDrv, iNo)).map(c => {
      const pos = parseInt(c[iPos], 10), st = (iTime >= 0 ? c[iTime] : "") + " " + (c[iPos] || "");
      const status = /\bDSQ|\bDQ\b|EXCL/i.test(st) ? "dsq" : /\bDNS/i.test(st) ? "dns" : /\bDNF|RET/i.test(st) ? "dnf" : isNaN(pos) ? "nc" : "classified";
      return { pos: isNaN(pos) ? null : pos, pic: null as number | null, num: iNo >= 0 ? carNo(c[iNo]) : "", cls: iCls >= 0 ? c[iCls] : "", status, drivers: iDrv >= 0 ? norm(c[iDrv]) : "" };
    });
    if (out.length > best.length) best = out;
  }
  // position in class: counted from the order when the table has classes
  const seen = new Map<string, number>(); for (const r of best) if (r.status === "classified") { const k = norm(r.cls); r.pic = (seen.get(k) || 0) + 1; seen.set(k, r.pic); }
  return best;
}
// a PDF classification: the text, line by line ("1  7  Driver Name  Team …"); doubtful layouts are left to the AI
async function pdfRows(url: string) {
  try {
    const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } }); if (!r.ok) return [];
    const { extractText, getDocumentProxy } = await import("https://esm.sh/unpdf@0.12.1");
    const { text } = await extractText(await getDocumentProxy(new Uint8Array(await r.arrayBuffer())), { mergePages: true });
    const rows: any[] = []; let expect = 1;
    for (const line of String(text).split(/\n/)) {
      const m = line.match(/^\s*(\d{1,3})\s+(\d{1,4})\s+([A-Za-zÀ-ÿ][^\d]{3,}?)\s{1,}/);
      if (!m || +m[1] !== expect) continue;
      expect++; rows.push({ pos: +m[1], pic: +m[1], num: carNo(m[2]), cls: "", status: "classified", drivers: norm(m[3]) });
    }
    // many PDFs come out as one long line (TSL, …): follow the positions 1, 2, 3… instead
    return rows.length >= 3 ? rows : seqRows(String(text));
  } catch (_) { return []; }
}
// a classification whose text has no line breaks: each car starts with its position (1, 2, 3… in order) then its number;
// the driver names are the "Firstname SURNAME" groups in between. Cars not classified / retired / disqualified follow.
function seqRows(text: string) {
  const t = String(text).replace(/\s+/g, " ");
  const NAME = "[A-ZÀ-Ý][a-zà-ÿ'’\\-]+(?: [A-ZÀ-Ý][a-zà-ÿ'’\\-]+)* [A-ZÀ-Ý]{2,}[A-ZÀ-Ý'’\\-]*(?: [A-ZÀ-Ý]{2,}[A-ZÀ-Ý'’\\-]*)*";
  // "Firstname SURNAME" groups; when the sheet prints a nationality after drivers ("Tom INGRAM (GBR)"), only those
  const names = (seg: string) => { const x = seg.replace(/(\d)([A-Z][a-zà-ÿ])/g, "$1 $2"); const withNat = [...x.matchAll(new RegExp(`(${NAME})\\s*\\([A-Z]{3}\\)`, "g"))].map(m => m[1]); return (withNat.length ? withNat : x.match(new RegExp(NAME, "g")) || []).join(" "); };
  const starts: any[] = []; let from = 0;
  for (let p = 1; p < 200; p++) {
    const re = new RegExp(`(?:^|\\s)${p}\\s+(\\d{1,4})\\s`, "g"); re.lastIndex = from;
    const m = re.exec(t); if (!m || (starts.length && m.index - from > 600)) break;
    starts.push({ pos: p, num: m[1], at: m.index + m[0].length }); from = m.index + m[0].length;
  }
  const stIdx = t.slice(from).search(/\b(NOT CLASSIFIED|DNF|DNS|DSQ|DISQUALIFIED|EXCLUDED|NC)\b/);
  const endAll = stIdx >= 0 ? from + stIdx : t.length;
  const rows: any[] = starts.map((x, i) => { const seg = t.slice(x.at, i + 1 < starts.length ? starts[i + 1].at : endAll); return { pos: x.pos, pic: x.pos, num: carNo(x.num), cls: "", status: "classified", drivers: norm(names(seg)) }; });
  for (const m of t.slice(endAll).matchAll(/\b(NC|DNF|DNS|DSQ|DQ|EXC)\s+(\d{1,4})\s+([\s\S]*?)(?=\b(?:NC|DNF|DNS|DSQ|DQ|EXC)\s+\d{1,4}\s|$)/g))
    rows.push({ pos: null, pic: null, num: carNo(m[2]), cls: "", status: /DNF/.test(m[1]) ? "dnf" : /DNS/.test(m[1]) ? "dns" : /DSQ|DQ|EXC/.test(m[1]) ? "dsq" : "nc", drivers: norm(names(m[3].slice(0, 300))) });
  return rows;
}
async function genericRead(src: any, ev: any, o: any, get: Getter) {
  const home = await get(src.url); if (!home) return null;
  const isPdf = (u: string) => /\.pdf(\?|$)/i.test(u);
  // pages of this race: the results page itself when it is about this race, and its best-matching links
  const pages: { url: string; html: string | null }[] = [];
  if (evScore(ev, home.slice(0, 20000)) >= 2) pages.push({ url: src.url, html: home });
  const evLinks = pageLinks(home, src.url).map(l => ({ ...l, s: evScore(ev, l.url + " " + l.text) })).filter(l => l.s >= 2).sort((a, b) => b.s - a.s);
  for (const l of evLinks.filter((l, i, a) => a.findIndex(x => x.url === l.url) === i).slice(0, 3)) pages.push({ url: l.url, html: isPdf(l.url) ? null : await get(l.url) });
  for (const p of pages) {
    // a PDF link of this race that names the session
    if (!p.html) { if (sessMatch(o, p.url)) { const rows = await pdfRows(p.url); if (rows.length) return { url: p.url, official: false, source: "PDF on the results page", rows }; } continue; }
    // the session's own page / PDF
    for (const l of pageLinks(p.html, p.url).filter(l => sessMatch(o, l.text + " " + l.url)).slice(0, 3)) {
      const rows = isPdf(l.url) ? await pdfRows(l.url) : tableRows((await get(l.url)) || "");
      if (rows.length) return { url: l.url, official: false, source: isPdf(l.url) ? "PDF on the results page" : "Table on the results page", rows };
    }
    // or the race page shows the session's table itself
    if (sessMatch(o, strip(p.html).slice(0, 20000))) { const rows = tableRows(p.html); if (rows.length) return { url: p.url, official: false, source: "Table on the results page", rows }; }
  }
  return null;
}
// championships that only show results inside a browser: the same free reading, on pages a real browser opened
async function browserSessions(series: any, events: any[], src: any = series.results_source) {
  const out: any[] = [];
  for (const ev of events) {
    const ours: any[] = ev._sessions || await db(`sessions?event_id=eq.${ev.id}&type=in.(practice,qualifying,race,warmup,stage,power_stage)&select=id,type,label,local_start&order=local_start`);
    for (const o of ours) out.push({ event_id: ev.id, folder: `br-${o.id}`, label: o.label, type: o.type, date: o.local_start.slice(0, 10), when: o.local_start.slice(0, 16), load: async () => Deno.env.get("BROWSERLESS_TOKEN") ? await genericRead(src, ev, o, browserGet) : null });
  }
  return out;
}

// ---------- any other championship: its results page, read by AI (the agent function) ----------
async function webSessions(series: any, events: any[], src: any = series.results_source) {
  const [sec] = await db(`agent_secrets?key=eq.cron&select=value`);
  const cl: any[] = await db(`entries?series_id=eq.${series.id}&show_results=eq.true&select=category,subclass`).catch(() => []) || [];
  // the categories our athletes race in (karting: one results PDF per category), and their class inside a group (sand racing: CFS-1…)
  const classes = [...new Set(cl.flatMap(c => [c.category, c.subclass]).filter(Boolean))];
  const out: any[] = [];
  for (const ev of events) {
    let ours: any[] = ev._sessions || await db(`sessions?event_id=eq.${ev.id}&type=in.(practice,qualifying,race,warmup,stage,power_stage)&select=id,type,label,local_start&order=local_start`);
    if (!ours.length) ours = [{ id: ev.id, type: "race", label: "Final", local_start: `${ev.end_date || ev.start_date}T18:00:00` }];   // no schedule in the app: the final classification
    const have: any[] = await db(`results?event_id=eq.${ev.id}&official=eq.true&select=session_key`);
    for (const o of ours) {
      const key = `web-${o.id}`;
      if (have.some(h => h.session_key === key)) continue;   // final result already in: no more AI reading
      out.push({ event_id: ev.id, folder: key, label: o.label, type: o.type, date: o.local_start.slice(0, 10), when: o.local_start.slice(0, 16), load: async () => {
        // free first: a classification table or PDF found on the results page; the AI only when that finds nothing usable
        if (o.id !== ev.id) { const g = await genericRead(src, ev, o, src.needs_browser && Deno.env.get("BROWSERLESS_TOKEN") ? browserGet : plainGet); if (g && !looksWrong(g.rows)) return g; }
        const r = await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { "x-cron-secret": sec.value, "Content-Type": "application/json" }, body: JSON.stringify({ action: "read_results", series_id: series.id, url: src.url, example_url: src.example_url || null, event_name: ev.name, date: o.local_start.slice(0, 10), label: o.label, type: o.type, classes: classes }) });
        const j = await r.json().catch(() => null);
        if (!j?.found || !j.rows?.length) return null;
        // only official places: the result must come from the championship's own results site (same domain), never a news site
        const site = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, "").split(".").slice(-2).join("."); } catch (_) { return ""; } };
        const okSites = [src.url, src.example_url].filter(Boolean).map(site);
        if (j.url && !okSites.includes(site(j.url))) return null;
        const seen = new Map<string, number>();
        return { url: j.url, official: !!j.final, ai: true, source: "Read by AI", rows: j.rows.map((x: any) => {
          const st = ["classified", "dnf", "dns", "dsq", "nc"].includes(x.status) ? x.status : "classified", cls = x.cls || "";
          let pic: number | null = null; if (st === "classified" && x.pos) { const k = norm(cls); pic = (seen.get(k) || 0) + 1; seen.set(k, pic); }
          return { pos: x.pos ?? null, pic, num: carNo(x.num), cls, status: st, drivers: norm(x.drivers), rookie: x.rookie === true };
        }) };
      } });
    }
  }
  return out;
}

// ---------- WSK karting: the round's results page lists one PDF per session and category ----------
// We read the stages fans care about: the qualifying classification, the prefinal and the final (one short PDF each).
const catKey = (c: string) => norm(c).replace(/\s/g, "");
async function wskSessions(series: any, url: string, events: any[]) {
  const [sec] = await db(`agent_secrets?key=eq.cron&select=value`);
  const cl: any[] = await db(`entries?series_id=eq.${series.id}&show_results=eq.true&select=category`).catch(() => []) || [];
  const cats = [...new Set(cl.map(c => c.category).filter(Boolean))];
  const out: any[] = [];
  for (const ev of events) {
    if (!ev.round) continue;
    const y = ev.year || +ev.start_date.slice(0, 4);
    const page = url.replace(/([?&]yy=)\d+/, `$1${y}`).replace(/([?&]r=)\d+/, `$1${ev.round}`);
    const r = await fetch(page, { headers: { "user-agent": "Mozilla/5.0" } }); if (!r.ok) continue;
    const html = await r.text();
    const dir = html.match(/(?:diary|results)\/([A-Za-z0-9]+)\/(\d{4})\/Round(\d+)/);
    if (!dir) continue;
    const base = `https://www.wskarting.it/results/${dir[1]}/${dir[2]}/Round${dir[3]}/`;
    const links = [...html.matchAll(/openResult\('([a-z0-9]+)_([^'.]+)\.pdf[^']*'\);return false;">([^<]+)</gi)].map(m => ({ cat: m[1].toLowerCase(), file: `${m[1]}_${m[2]}.pdf`, label: m[3].trim() }));
    for (const c of cats) {
      const mine = links.filter(l => l.cat === catKey(c));
      const stages = [
        { type: "qualifying", label: "Qualifying", at: `${addDays(ev.end_date, -1)}T12:00`, files: mine.filter(l => /^qualifying practice$/i.test(l.label)) },
        { type: "race", label: "Heats", at: `${addDays(ev.end_date, -1)}T17:00`, files: mine.filter(l => /^ranking after heats/i.test(l.label)) },
        { type: "race", label: "Prefinal", at: `${ev.end_date}T10:00`, files: mine.filter(l => /^pre-?final\b/i.test(l.label)) },   // Prefinal A and B, not their warm-ups
        { type: "race", label: "Final", at: `${ev.end_date}T14:00`, files: mine.filter(l => /^final\b/i.test(l.label)) },
      ];
      for (const st of stages) if (st.files.length) out.push({ event_id: ev.id, folder: `wsk-${ev.round}-${catKey(c)}-${st.label.toLowerCase()}`, label: st.label, type: st.type, date: st.at.slice(0, 10), when: st.at, load: async () => {
        const urls = st.files.map(f => base + f.file);
        const res = await fetch(`${SB}/functions/v1/agent`, { method: "POST", headers: { "x-cron-secret": sec.value, "Content-Type": "application/json" }, body: JSON.stringify({ action: "read_pdfs", series_id: series.id, urls, what: `${series.name}, ${ev.name}, ${c}, ${st.files.map(f => f.label).join(" / ")}` }) });
        const j = await res.json().catch(() => null);
        if (!j?.found || !j.rows?.length) return { rows: [], why: j?.error || "nothing read" };
        return { url: urls[0], official: !!j.final, ai: true, source: "PDFs read by AI", rows: j.rows.map((x: any) => {
          const st2 = ["classified", "dnf", "dns", "dsq", "nc"].includes(x.status) ? x.status : "classified";
          return { pos: x.pos ?? null, pic: st2 === "classified" ? x.pos ?? null : null, num: carNo(x.num), cls: c, status: st2, drivers: norm(x.drivers) };
        }) };
      } });
    }
  }
  return out;
}

// ---------- FFM (French motorcycling federation): result PDFs on its season page, timing software Elite v3 ----------
// ffmoto.org/resultats/nationaux/details/<discipline>/<championship>/<year> has one block per round
// ("770 - berck-sur-mer (62) - … - du 17/10/2026 au 18/10/2026") with a link per PDF:
// …/<Category>/[En voir plus/]<NNN-Session>/<round>/<file>.pdf. We keep the classifications (race, heats, finals,
// timed practice, the category's overall), not the standings, lap charts or lap-by-lap files. Read exactly, for free.
const FFM_SKIP = /situation|challenge|tour par tour|lap chart|classement mx|g[ée]n[ée]ral gr/i;
const FFM_KEEP = /course|manche|finale|chrono|classement/i;
function ffmLabel(s: string) {
  const g = (s.match(/groupe ([a-z])$/i) || [])[1], n = (s.match(/(\d)\s*(?:groupe|$)/i) || [])[1];
  const base = /chrono/i.test(s) ? "Qualifying" : /demi/i.test(s) ? `Semi-final${n ? " " + n : ""}` : /finale or/i.test(s) ? "Gold final" : /finale argent/i.test(s) ? "Silver final" : /finale/i.test(s) ? "Final" : /manche/i.test(s) ? `Race${n ? " " + n : ""}` : /classement/i.test(s) ? "Overall" : "Race";
  return base + (g ? ` Group ${g.toUpperCase()}` : "");
}
// one PDF: rows + when it ran. Lines are "pos  number  SURNAME First name  [class]  club  brand  laps  gap  time  best lap"
function ffmRead(pages: string[], ev: any) {
  const lines = pages.join("\n").split("\n").map(l => l.trim());
  const head = lines.slice(0, 15).join("\n");
  const withCls = /^(Groupe|Cat[ée]gorie|Classe)$/m.test(head);   // the sheet has a class column (CFS-1, Jeunes…)
  const rows: any[] = []; let nc = false;
  for (const line of lines) {
    if (/^Non Class/i.test(line)) { nc = true; continue; }
    // "(C) 12 2 NAME…": a rider with a penalty
    const m = line.match(/^(?:\([A-Z]\)\s*)?(\d{1,3})\s+(\d{1,4})\s+(.+)$/); if (!m || +m[1] !== rows.length + 1) continue;
    const tok = m[3].split(/\s+/); let i = 0; const sur: string[] = [];
    while (i < tok.length && /^[A-ZÀ-ÝŒ'’\-]+…?$/.test(tok[i])) sur.push(tok[i++]);
    if (!sur.length) continue;
    const first = i < tok.length && /^[A-ZÀ-Ý][a-zà-ÿ'’\-.]*…?$/.test(tok[i]) ? tok[i++] : "";
    const rest = tok.slice(i).join(" ");
    const cls = withCls ? (rest.match(/(?:^|\s)(CFS-?[0-9A-Z]+|Jeunes|V[ée]t[ée]rans|FEM|F[ée]minines?|Juniors|Espoirs|S[ée]rie)(?=\s|$)/) || [])[1] || "" : "";
    const status = nc ? "nc" : /\s0 - - -$/.test(line) ? "dns" : /\s- 0 -\s/.test(line) ? "nc" : "classified";
    rows.push({ pos: status === "classified" ? +m[1] : null, pic: null as number | null, num: carNo(m[2]), cls, status, drivers: norm([...sur, first].join(" ").replace(/…/g, "")), first: norm(first.replace(/…/g, "")) });
  }
  const seen = new Map<string, number>();
  for (const r of rows) if (r.status === "classified") { const k = norm(r.cls); r.pic = (seen.get(k) || 0) + 1; seen.set(k, r.pic); }
  // when: the printed date (if it falls in the race weekend, else the last day) at the start time ("Départ : 13:29")
  const pr = head.match(/Imprim[ée]\s*:\s*(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}:\d{2})/), dep = (head.match(/D[ée]part\s*:\s*(\d{2}:\d{2})/) || [])[1];
  const d = pr ? `${pr[3]}-${pr[2]}-${pr[1]}` : "", end = ev.end_date || ev.start_date;
  const when = `${d && d >= ev.start_date && d <= end ? d : end}T${dep || (pr ? pr[4] : "18:00")}`;
  return { rows, when };
}
async function ffmPdf(url: string, ev: any) {
  const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } }); if (!r.ok) return { error: `download ${r.status}` };
  const { extractText, getDocumentProxy } = await import("https://esm.sh/unpdf@0.12.1");
  const { text } = await extractText(await getDocumentProxy(new Uint8Array(await r.arrayBuffer())), { mergePages: false });
  return ffmRead(text as string[], ev);
}
async function ffmSessions(series: any, url: string, events: any[]) {
  const cl: any[] = await db(`entries?series_id=eq.${series.id}&show_results=eq.true&select=category`).catch(() => []) || [];
  let cats = [...new Set(cl.map(c => catKey(c.category || "")).filter(Boolean))];
  if (!cats.length) { const [s] = await db(`series?id=eq.${series.id}&select=class_groups`).catch(() => [null]); cats = Object.keys(s?.class_groups || {}).map(catKey); }   // setup test: the groups we know
  const pages = new Map<number, string>();
  const page = async (y: number) => { if (!pages.has(y)) { const r = await fetch(url.replace(/\/\d{4}\/?$/, "") + `/${y}`, { headers: { "user-agent": "Mozilla/5.0" } }).catch(() => null); pages.set(y, r?.ok ? await r.text() : ""); } return pages.get(y)!; };
  const [sec] = await db(`agent_secrets?key=eq.cron&select=value`);
  const out: any[] = [];
  for (const ev of events) {
    const y = +ev.start_date.slice(0, 4), end = ev.end_date || ev.start_date;
    // the round whose dates overlap this race (a season over two years is listed under its first year)
    let block = "";
    for (const yy of [y, y - 1]) for (const b of (await page(yy)).split(/<div class="course">/).slice(1)) {
      const d = b.match(/du (\d{2})\/(\d{2})\/(\d{4}) au (\d{2})\/(\d{2})\/(\d{4})/); if (!d) continue;
      if (`${d[3]}-${d[2]}-${d[1]}` <= end && `${d[6]}-${d[5]}-${d[4]}` >= ev.start_date) { block = b; break; }
    }
    if (!block) continue;
    const files = new Map<string, any>(), lists = new Map<string, { cls: string; url: string }[]>();
    for (const m of block.matchAll(/href="(https?:\/\/[^"]*\/sites\/default\/files\/resultats\/[^"]+\.pdf)"/gi)) {
      const href = m[1].replace(/&amp;/g, "&"), p = decodeURIComponent(href).split("/");
      const sess = p[p.length - 3], round = p[p.length - 2], cat = p[p.length - 4] === "En voir plus" ? p[p.length - 5] : p[p.length - 4];
      if (cats.length && !cats.includes(catKey(cat))) continue;
      // the championship standings of one class ("Situation au championnat CFS 3"): who races in that class
      const lc = sess.match(/^\d+-situation (?:au )?championnat (.+)$/i);
      if (lc) { const l = lists.get(cat) || lists.set(cat, []).get(cat)!; if (!l.some(x => x.url === href)) l.push({ cls: lc[1].trim(), url: href }); continue; }
      if (FFM_SKIP.test(sess) || !FFM_KEEP.test(sess)) continue;
      const key = `ffm-${round.split(" ")[0]}-${catKey(cat)}-${catKey(sess)}`;   // the number alone repeats ("130-Finale Or", "130-Chronos Groupe A")
      if (!files.has(key)) files.set(key, { key, url: href, cat, label: ffmLabel(sess.replace(/^\d+-/, "")), type: /chrono/i.test(sess) ? "qualifying" : "race" });
    }
    // the PDFs are read by other calls of this function (action ffm_pdfs), a few per call: text extraction is heavy,
    // one call has a small processing budget, and a call may only start ~20 others. All of a round's files at once,
    // the first time one is needed; each sheet's start time ("Départ") is only known once it's read.
    let all: Promise<Map<string, any>> | null = null;
    const fetchAll = () => all = all || (async () => {
      const urls = [...[...files.values()].map(f => f.url), ...[...lists.values()].flat().map(l => l.url)], got = new Map<string, any>();
      const batches: string[][] = []; for (let k = 0; k < urls.length; k += 6) batches.push(urls.slice(k, k + 6));
      await Promise.all(batches.map(async b => {
        const r = await fetch(`${SB}/functions/v1/results`, { method: "POST", headers: { "x-cron-secret": sec.value, "Content-Type": "application/json" }, body: JSON.stringify({ action: "ffm_pdfs", urls: b, ev: { start_date: ev.start_date, end_date: end } }) }).catch(() => null);
        const j = r ? await r.json().catch(() => null) : null;
        for (const u of b) if (j?.[u]?.rows) got.set(u, j[u]); else console.log(`ffm: ${decodeURIComponent(u.split("/").pop() || "")} not read: ${r?.status} ${j?.[u]?.error || j?.error || ""}`);
      }));
      return got;
    })();
    for (const f of files.values()) {
      const s: any = { event_id: ev.id, folder: f.key, label: f.label, type: f.type, date: ev.start_date, when: `${ev.start_date}T00:00` };
      s.load = async () => {
        const got = await fetchAll(), j = got.get(f.url); if (!j) return null;
        s.when = j.when; s.date = j.when.slice(0, 10);
        // a sheet without a class column, in a category that has classes: each rider's class from the class standings
        // of the same round, then the position counted inside each class. A rider in none of them is in the main class.
        const ls = lists.get(f.cat) || [];
        if (ls.length && !j.rows.some((r: any) => r.cls)) {
          const m = new Map<string, string[]>(), seen = new Map<string, number>();
          for (const l of ls) for (const r of got.get(l.url)?.rows || []) if (r.num) (m.get(r.num) || m.set(r.num, []).get(r.num)!).push(l.cls);
          for (const r of j.rows) {
            const cs = m.get(r.num) || [];
            r.cls = cs[0] || "";
            if (r.status !== "classified") continue;
            r.pics = {};
            for (const c of cs.length ? cs : [""]) { const n = (seen.get(c) || 0) + 1; seen.set(c, n); r.pics[c] = n; }
            r.pic = r.pics[r.cls];
          }
        }
        return { url: f.url, official: true, source: `FFM result PDF (${f.cat})`, rows: j.rows };
      };
      out.push(s);
    }
  }
  return out;
}

// ---------- checks before saving ----------
function looksWrong(rows: any[], groups = false) {
  if (rows.length < 3) return `only ${rows.length} car${rows.length === 1 ? "" : "s"}`;
  const pos = rows.filter(r => r.status === "classified" && r.pos != null).map(r => `${norm(r.cls)}|${r.pos}`);
  if (!pos.length) return "no positions";
  if (!groups && new Set(pos).size < pos.length * 0.9) return "positions repeat";
  if (!rows.some(r => r.drivers || r.num)) return "no driver names or car numbers";
  return "";
}

// ---------- matching ----------
async function athletes(seriesId: string, years: number[], names?: string[]) {
  // dry runs only ("Name" or "Name|class")
  if (names?.length) return names.map((x, i) => { const [n, sub] = x.split("|"); return { id: "t" + i, year: years[0], car_number: "", category: "", subclass: sub || "", profile_id: "test-" + i, profiles: { display_name: n, last_name: n.split(/\s+/).slice(-1)[0] } }; });
  const rows: any[] = await db(`entries?series_id=eq.${seriesId}&year=in.(${years.join(",")})&show_results=eq.true&select=id,year,car_number,category,subclass,teammates,profile_id,profiles!inner(id,display_name,last_name,published,kind)`);
  return rows.filter(r => r.profiles?.published);
}
const lastName = (p: any) => norm(p.last_name || String(p.display_name || "").split(/\s+/).slice(-1)[0]);
const sameCls = (a: string, b: string) => { const x = norm(a).replace(/\s/g, ""), y = norm(b).replace(/\s/g, ""); return !x || !y || x === y || x.includes(y) || y.includes(x); };

async function sessionsFor(series: any, src: any, events: any[], years: number[]): Promise<any[] | null> {
  if (src.provider === "alkamel" && src.client && src.folder) {
    const files = await akFiles(src.client, years);
    return akSessions(files, src.folder).map(s => ({ ...s, load: async () => { const p = akPick(s); if (!p) return null; const r = await fetch(p.url); if (!r.ok) return null; return { rows: readClassification(await r.text()), official: p.official, url: p.url }; } }));
  }
  if (src.provider === "tsl" && src.club) return await tslSessions(series, src, events, years);
  if (src.provider === "f1web") return await f1Sessions(events, years);
  if (src.provider === "wrcfeed") return await wrcSessions(series, src, events, years);
  if (src.provider === "its" && src.cs && src.folder) return await itsSessions(series, src, events, years);
  if (src.provider === "f2web" && src.site) return await f2Sessions(src.site, events, years, src.fia, src.fia_rounds || {}, src.fia_calendar);
  if (src.provider === "web" && src.url) return await webSessions(series, events, src);
  if (src.provider === "wsk" && src.url) return await wskSessions(series, src.url, events);
  if (src.provider === "browser" && src.url) return await browserSessions(series, events, src);
  if (src.provider === "ffm" && src.url) return await ffmSessions(series, src.url, events);
  return null;
}
async function processSeries(series: any, events: any[], runId?: string, opt: { dry?: boolean; entryYear?: number; names?: string[]; sample?: boolean } = {}) {
  const src = series.results_source || {};
  const years = [...new Set(events.map(e => e.year || +e.start_date.slice(0, 4)))];
  const sessions = await sessionsFor(series, src, events, years);
  if (!sessions) return { skipped: "no results source" };
  // the backup place (usually the official website): tried for a session the main place doesn't give
  if (src.backup) {
    const bk = (await sessionsFor(series, src.backup, events, years).catch(() => null)) || [];
    const near = (a: any, b: any) => (a.event_id ? a.event_id === b.event_id : a.date === b.date) && a.type === b.type && Math.abs(Date.parse(a.when + ":00Z") - Date.parse(b.when + ":00Z")) <= 3 * 36e5;
    for (const s of sessions) s._alt = bk.filter(b => near(s, b)).sort((a, b) => Math.abs(Date.parse(a.when + ":00Z") - Date.parse(s.when + ":00Z")) - Math.abs(Date.parse(b.when + ":00Z") - Date.parse(s.when + ":00Z")))[0];
    for (const b of bk) if (!sessions.some(s => near(s, b))) sessions.push(b);
  }
  const ath = await athletes(series.id, opt.entryYear ? [opt.entryYear] : years, opt.names);
  const out = { sessions: 0, published: 0, unchanged: 0, missing: [] as string[], found: [] as any[], log: [] as any[] };
  if (!ath.length && !opt.sample) return { ...out, note: "no subscribed athlete in this championship" };
  for (const ev of events) {
    // session times are local to the circuit: turn them into real time before asking "has it started?"
    // (Abu Dhabi is UTC+4: comparing local 15:00 with UTC "now" held the qualifying back by 4 hours)
    const tz: any[] = await db(`session_times?event_id=eq.${ev.id}&start_utc=not.is.null&select=local_start,start_utc,end_utc&order=local_start`).catch(() => []) || [];
    const off = tz[0] ? Date.parse(tz[0].local_start.slice(0, 19) + "Z") - Date.parse(tz[0].start_utc) : 0;
    // only sessions that are over: a result read mid-session would be saved and never checked again
    const ended = (when: string) => { const t = Date.parse(when.slice(0, 16) + ":00Z") - off, m = tz.find(x => x.local_start.slice(0, 16) === when.slice(0, 16)); return (m?.end_utc ? Date.parse(m.end_utc) : t + 60 * 60000) <= Date.now(); };
    const evSess = sessions.filter(s => (s.event_id ? s.event_id === ev.id : s.date >= addDays(ev.start_date, -1) && s.date <= addDays(ev.end_date || ev.start_date, 1)) && ended(s.when));
    const ours: any[] = await db(`sessions?event_id=eq.${ev.id}&type=in.(practice,qualifying,race,warmup,stage,power_stage)&select=id,type,label,local_start`);
    const existing: any[] = await db(`results?event_id=eq.${ev.id}&select=id,profile_id,session_key,car_key,official,pos_class,pos_overall,pos_rookie,pos_after,driven_by,status`);
    // a setup test reads every session of the race at the same time (one after another would pass the 150 s limit)
    const pre = opt.sample ? await Promise.all(evSess.map(s => s.load().catch(() => null))) : null;
    for (const [i, s] of evSess.entries()) {
      let got: any = null;
      if (pre) got = pre[i]; else try { got = await s.load(); } catch (_) { got = null; }
      if ((!got || !got.rows?.length) && s._alt) { try { got = await s._alt.load(); if (got) got.source = `Backup: ${got.source || "official website"}`; } catch (_) { got = null; } }
      if (!got || !got.rows.length) { out.missing.push(`${ev.name}: ${s.label}`); out.log.push({ race: ev.name, session: s.label, rows: 0 }); if (opt.sample) { const sm = (out as any).sample = (out as any).sample || { race: ev.name, date: ev.start_date, sessions: [] }; sm.sessions.push({ session: s.label, none: true }); } continue; }
      // quick checks before anything is published: a real classification has several cars and positions that don't repeat
      const bad = looksWrong(got.rows, s.folder.startsWith("wsk-"));   // karting prefinals A and B share positions
      if (bad) { out.missing.push(`${ev.name}: ${s.label}`); out.log.push({ race: ev.name, session: s.label, rows: 0, url: got.url, source: got.source || "", note: `Not used: ${bad}` }); continue; }
      // what the admin page shows: where each session was read, and how many cars it had
      out.log.push({ race: ev.name, session: s.label, rows: got.rows.length, url: got.url, source: got.source || "", note: got.note || "", tried: got.tried || "" });
      const rows = rookieFix(got.rows), pick = { url: got.url, official: got.official };
      // setup test: the first classification read is the sample shown in the Review queue (one session is enough)
      // setup test: every session of the test race, with its top 3 and how it was read (free or AI)
      if (opt.sample) {
        const sm = (out as any).sample = (out as any).sample || { race: ev.name, date: ev.start_date, sessions: [] };
        sm.sessions.push({ session: s.label, url: got.url, source: got.source || "", free: !got.ai, cars: rows.length, rows: [...rows].sort((a, b) => (a.pos ?? 999) - (b.pos ?? 999)).slice(0, 3).map(r => ({ pos: r.pos, num: r.num, drivers: r.drivers, cls: r.cls || "" })) });
        out.sessions++; continue;
      }
      if (opt.dry) (out as any).read = [...((out as any).read || []), `${ev.name} · ${s.label}: ${rows.length} rows`];
      out.sessions++;
      const t = Date.parse(s.when + ":00Z");
      // ITS names its sessions like the timetable ("Qualifying 2"), and lists extra ones we don't show ("Paid Practice 2"): match by name
      // ("6H Endurance" vs our "Race": no name in common) -> the nearest session of that kind that no other ITS session is named after
      const names = (o: any, x: any) => { const a = " " + norm(o.label) + " ", b = norm(x.label); return !!b && a.includes(" " + b + " "); };
      const nearest = (l: any[]) => l.sort((a, b) => Math.abs(Date.parse(a.local_start + "Z") - t) - Math.abs(Date.parse(b.local_start + "Z") - t))[0];
      const mine = !s.folder.startsWith("its-") ? nearest(ours.filter(o => o.type === s.type))
        : ours.find(o => o.type === s.type && names(o, s)) || nearest(ours.filter(o => o.type === s.type && !evSess.some(x => names(o, x))));
      const sessionId = s.folder.startsWith("web-") && s.folder === `web-${ev.id}` ? null : mine && Math.abs(Date.parse(mine.local_start + "Z") - t) <= 3 * 36e5 ? mine.id : null;
      for (const a of ath.filter(x => opt.entryYear || opt.names ? true : x.year === (ev.year || +ev.start_date.slice(0, 4)))) {
        const ln = a.profiles?.kind === "team" ? "" : lastName(a.profiles), num = carNo(a.car_number);
        const byNum = num ? rows.find(r => r.num === num) : null;
        // when the file gives first names (FFM), they must match too: brothers and cousins race the same events
        const fn = norm(String(a.profiles?.display_name || "").split(/\s+/)[0]);
        const byName = ln ? rows.filter(r => (" " + r.drivers + " ").includes(" " + ln + " ") && (!r.first || !fn || fn.startsWith(r.first) || r.first.startsWith(fn))) : [];
        // the athlete's name decides (car number and class only help when the name is in several cars);
        // a file without driver names: the car number
        // teams: their car number decides (a team owns its numbers)
        // a shared car (endurance): the athlete's car, driven in that session by one of the teammates of their entry, is their result too
        const mate = byNum && byNum.drivers && !byName.length ? (a.teammates || []).find((t: string) => { const w = norm(t).split(" "), l = w[w.length - 1], f = w[0];
          return l && (" " + byNum.drivers + " ").includes(" " + l + " ") && (!byNum.first || !f || byNum.first.startsWith(f) || f.startsWith(byNum.first)); }) : undefined;
        const row = a.profiles?.kind === "team" ? byNum : byName.find(r => r.num === num) || (byName.length === 1 ? byName[0] : null) || byName.find(r => sameCls(a.category, r.cls)) || (byNum && !byNum.drivers ? byNum : null) || (mate ? byNum : null);
        if (!row) continue;
        // a rider counted in several classes (e.g. CFS 3 and CFS F): the class the athlete chose in the app
        const want = a.subclass || (row.after_pics || row.by_cat ? a.category : "");
        const own = row.pics && want ? Object.keys(row.pics).find(c => c && sameCls(want, c)) : undefined;
        const cls = own ?? row.cls, pic = own ? row.pics[own] : row.pic;
        const ck = a.profiles?.kind === "team" ? String(row.num ?? "") : "";
        const rec = { event_id: ev.id, profile_id: a.profile_id, car_key: ck, session_id: sessionId, session_key: s.folder, session_type: s.type, session_label: s.label, local_start: s.when, car_number: row.num, class_name: cls || null, pos_class: pic, pos_overall: row.pos, pos_rookie: row.rookie_pos ?? null, ...(row.after_pics ? { pos_after: own ? row.after_pics[own] ?? null : row.after ?? null } : {}), ...(mate && row === byNum ? { driven_by: mate } : {}), status: row.status, official: pick.official, source_url: pick.url };
        if (opt.dry) { out.found.push({ athlete: a.profiles.display_name, race: ev.name, session: s.label, car: row.num, cls, pos_class: pic, pos_overall: row.pos, pos_rookie: row.rookie_pos ?? null, pos_after: (rec as any).pos_after ?? null, driven_by: (rec as any).driven_by ?? null, status: row.status, official: pick.official, file: pick.url.split('/').slice(-2).join('/') }); continue; }
        const old = existing.find(x => x.profile_id === a.profile_id && x.session_key === s.folder && (x.car_key || "") === ck);
        if (old && old.official && !pick.official) { out.unchanged++; continue; }   // a provisional result never replaces the official one
        if (old && old.official === rec.official && old.pos_class === rec.pos_class && old.pos_overall === rec.pos_overall && old.pos_rookie === rec.pos_rookie && (old.pos_after ?? null) === ((rec as any).pos_after ?? null) && (old.driven_by ?? null) === ((rec as any).driven_by ?? null) && old.status === rec.status) { out.unchanged++; continue; }
        await db("results?on_conflict=event_id,profile_id,session_key,car_key", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ ...rec, checked_at: new Date().toISOString() }) });
        out.published++;
      }
    }
  }
  return out;
}

async function run(seriesId: string, filter: string, kind = "results") {
  const [series] = await db(`series?id=eq.${seriesId}&select=id,name,short_name,results_source`);
  if (!series) return { error: "championship not found" };
  const events: any[] = await db(`events?series_id=eq.${seriesId}&owner_profile_id=is.null&${filter}&select=id,name,year,round,start_date,end_date&order=start_date`);
  if (!events.length) return { series: series.name, note: "no races" };
  const [cr] = await ins("check_runs", { series_id: seriesId, kind, result: "running", pages: [] }).catch(() => [null]);
  try {
    const r: any = await processSeries(series, events, cr?.id);
    if (cr) await db(`check_runs?id=eq.${cr.id}`, { method: "PATCH", body: JSON.stringify({ result: r.published ? "proposal" : "no_change", summary: r.skipped || r.note || `Results: ${r.published} new or updated, ${r.unchanged} unchanged (${r.sessions} sessions read).`, finished_at: new Date().toISOString(), trace: r }) });
    return { series: series.name, ...r };
  } catch (e) {
    if (cr) await db(`check_runs?id=eq.${cr.id}`, { method: "PATCH", body: JSON.stringify({ result: "error", error: String((e as Error).message || e).slice(0, 300), finished_at: new Date().toISOString() }) }).catch(() => {});
    return { series: series.name, error: String((e as Error).message || e) };
  }
}

// When to look again for a session's result (counted from the session's end):
// from 5 min, every 15 min for the first hour; then once an hour until 24 h; then once a day until 3 days. Then never.
// Stops as soon as the session has a result (see due()).
function dueNow(endUtc: number, last: number | null, now = Date.now(), ai = false) {
  const age = now - endUtc, since = last ? now - last : Infinity;
  if (age < 5 * 60000 || age > 72 * 36e5) return false;
  // results read by AI cost a little each time: 30 min, 2 h, 6 h, then once a day
  if (ai) { const steps = [30 * 60000, 2 * 36e5, 6 * 36e5, 24 * 36e5, 48 * 36e5, 72 * 36e5]; const due = steps.filter(t => age >= t).pop(); return due !== undefined && (!last || last - endUtc < due); }
  if (age <= 65 * 60000) return since >= 14 * 60000;
  if (age <= 24 * 36e5) return since >= 59 * 60000;
  return since >= 23.5 * 36e5;
}

// ---------- rally timing (WRC feed): how long each stage really lasts, and each athlete's own start time ----------
// Cars start one after another, so a stage lasts from the first car's start until the last car's finish.
// Before the start order is out: first car + (crews - 1) × the usual gap + the drive itself.
// Once it's out (usually the evening before each day): the last car's start + the drive, and each athlete's own start.
// RALLY_CREWS: a typical WRC field, used only until the rally's entry list is out
const RALLY_GAP_MIN = 2.5, RALLY_KMH = 70, RALLY_CREWS = 50;
async function rallyTimes(opt: { days?: number; force?: boolean } = {}) {
  const list: any[] = await db(`series?results_source->>provider=eq.wrcfeed&select=id,results_source`).catch(() => []) || [];
  const done: any[] = [];
  const now = new Date(), daily = now.getUTCHours() === 3 && now.getUTCMinutes() < 15;
  for (const series of list) {
    const evs: any[] = await db(`events?series_id=eq.${series.id}&owner_profile_id=is.null&end_date=gte.${today()}&start_date=lte.${addDays(today(), opt.days || 30)}&select=id,name,year,start_date,end_date&order=start_date`);
    for (const ev of evs) {
      const soon = ev.start_date <= addDays(today(), 3);   // the start order exists only in the last days
      if (!soon && !daily && !opt.force) continue;
      const ours: any[] = await db(`session_times?event_id=eq.${ev.id}&type=in.(stage,power_stage)&select=id,label,start_utc,duration_min,km`);
      if (!ours.length) continue;
      const seasons: any[] = await getJson(`${WRCF}/seasons.json`).catch(() => []);
      const sea = seasons.find(x => x.year === (ev.year || +ev.start_date.slice(0, 4)) && norm(x.name) === norm(series.results_source.season || "World Rally Championship"));
      const det = sea ? await getJson(`${WRCF}/season-detail.json?seasonId=${sea.seasonId}`).catch(() => null) : null;
      const round = (det?.seasonRounds || []).find((r: any) => r.event?.startDate && Math.abs(Date.parse(r.event.startDate) - Date.parse(ev.start_date)) <= 3 * 864e5);
      if (!round) continue;
      const base = `${WRCF}/events/${round.eventId}`;
      const info = await getJson(`${base}.json`).catch(() => null), rally = info?.rallies?.find((r: any) => r.isMain) || info?.rallies?.[0];
      if (!rally) continue;
      const [stages, entries] = await Promise.all([getJson(`${base}/stages.json`), getJson(`${base}/rallies/${rally.rallyId}/entries.json`)]);
      const crews = entries.filter((e: any) => !/withdraw|not ?start/i.test(e.status || "")).length || RALLY_CREWS;
      // our athletes in this rally, matched by name (driver or co-driver) and car number, like their results
      const ath: any[] = soon ? await db(`entries?series_id=eq.${series.id}&year=eq.${ev.year || +ev.start_date.slice(0, 4)}&select=profile_id,car_number,profiles!inner(display_name,last_name,kind)`).catch(() => []) || [] : [];
      const crewOf = (a: any) => { const ln = lastName(a.profiles), num = carNo(a.car_number);
        const hits = entries.filter((e: any) => ln && (" " + norm(`${e.driver?.fullName || ""} ${e.codriver?.fullName || ""}`) + " ").includes(" " + ln + " "));
        return hits.find((e: any) => carNo(e.identifier) === num) || (hits.length === 1 ? hits[0] : null) || (num ? entries.find((e: any) => carNo(e.identifier) === num && a.profiles?.kind === "team") : null); };
      let changed = 0, starts = 0;
      for (const o of ours) {
        const n = (String(o.label).match(/^SS\s*(\d+)/i) || [])[1]; if (!n) continue;
        const st = stages.find((x: any) => x.code === `SS${n}`); if (st && (st.status === "Completed" || st.status === "Cancelled")) continue;
        const km = +o.km || +st?.distance || 15, drive = Math.round(km / RALLY_KMH * 60) + 2;
        let dues: { entryId: number; t: number }[] = [];
        const ctl = (st?.controls || []).find((c: any) => c.type === "StageStart");
        if (soon && ctl) dues = ((await getJson(`${base}/controls/${ctl.controlId}/controlTimes.json`).catch(() => [])) || []).filter((x: any) => x.dueDateTime).map((x: any) => ({ entryId: x.entryId, t: Date.parse(x.dueDateTime + "Z") }));
        const first = Date.parse(o.start_utc);
        const end = dues.length ? Math.max(...dues.map(d => d.t)) + drive * 60000 : first + ((crews - 1) * RALLY_GAP_MIN + drive) * 60000;
        const dur = Math.max(20, Math.round((end - first) / 60000));
        if (dur !== o.duration_min && dur < 600) { await db(`sessions?id=eq.${o.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ duration_min: dur }) }); changed++; }
        for (const a of dues.length ? ath : []) {
          const e = crewOf(a); const d = e && dues.find(x => x.entryId === e.entryId); if (!d) continue;
          await db("start_times?on_conflict=profile_id,session_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ profile_id: a.profile_id, session_id: o.id, event_id: ev.id, start_utc: new Date(d.t).toISOString(), drive_min: drive, updated_at: new Date().toISOString() }) });
          starts++;
        }
      }
      done.push({ race: ev.name, stages_retimed: changed, athlete_starts: starts });
    }
  }
  return done;
}

async function due() {
  // rally stages: real lengths and the athletes' own start times (WRC feed, free); never blocks the results
  const rally = await rallyTimes().catch(e => [{ error: String(e) }]);
  const list: any[] = await db(`series?results_source=not.is.null&select=id,name,short_name,results_source`);
  if (!list.length) return { checked: [], rally };
  // results switched back on for a championship: fill in this season's finished races once
  const refill: any[] = await db(`results_refill?select=entry_id,entries(series_id,year)`).catch(() => []) || [];
  const refilled: any[] = [];
  for (const r of refill) {
    if (r.entries && list.some(x => x.id === r.entries.series_id)) refilled.push(await run(r.entries.series_id, `year=eq.${r.entries.year}&start_date=lte.${today()}`));
    await db(`results_refill?entry_id=eq.${r.entry_id}`, { method: "DELETE", headers: { Prefer: "return=minimal" } }).catch(() => {});
  }
  const from = new Date(Date.now() - 72 * 36e5).toISOString(), to = new Date(Date.now() - 5 * 60000).toISOString();
  const evs: any[] = await db(`events?series_id=in.(${list.map(s => s.id).join(",")})&owner_profile_id=is.null&start_date=lte.${today()}&end_date=gte.${addDays(today(), -4)}&select=id,series_id,end_date`);
  if (!evs.length) return { checked: [], rally };
  const ses: any[] = await db(`session_times?event_id=in.(${evs.map(e => e.id).join(",")})&type=in.(practice,qualifying,race,warmup,stage,power_stage)&end_utc=gte.${from}&end_utc=lte.${to}&select=id,event_id,end_utc`);
  const seen: any[] = await db(`results_checks?event_id=in.(${evs.map(e => e.id).join(",")})&select=key,checked_at`);
  const last = new Map(seen.map(x => [x.key, Date.parse(x.checked_at)]));
  // a session with its official result is done: no more checks. A provisional one keeps being checked (free sources)
  // until the official classification replaces it; read by AI, any result ends the checks (each read costs)
  const isAi = (sid: string) => list.find(x => x.id === sid)?.results_source?.provider === "web";
  const got: any[] = await db(`results?event_id=in.(${evs.map(e => e.id).join(",")})&select=event_id,session_id,official`);
  const hasRes = new Set(got.filter(r => r.official || isAi(evs.find(e => e.id === r.event_id)?.series_id)).flatMap(r => [r.session_id, r.event_id]));
  const todo = new Map<string, Set<string>>();   // championship → races to read now
  for (const s of ses) { const ev0 = evs.find(e => e.id === s.event_id); if (hasRes.has(s.id) || !dueNow(Date.parse(s.end_utc), last.get(s.id) ?? null, Date.now(), isAi(ev0.series_id))) continue; const ev = ev0; (todo.get(ev.series_id) || todo.set(ev.series_id, new Set()).get(ev.series_id)!).add(ev.id); }
  // a race without a schedule in the app: once a day for 3 days after its last day
  for (const ev of evs) if (!ses.some(s => s.event_id === ev.id) && !hasRes.has(ev.id) && dueNow(Date.parse(ev.end_date + "T22:00:00Z"), last.get(ev.id) ?? null)) (todo.get(ev.series_id) || todo.set(ev.series_id, new Set()).get(ev.series_id)!).add(ev.id);
  // the last check: 24 h after a weekend's last session, read every session again, even those already official,
  // so penalties and disqualifications decided after the race replace the positions we have
  const fin: any[] = await db(`events?id=in.(${evs.map(e => e.id).join(",")})&results_final_at=is.null&select=id`).catch(() => []) || [];
  const allEnd: any[] = fin.length ? await db(`session_times?event_id=in.(${fin.map(e => e.id).join(",")})&end_utc=not.is.null&select=event_id,end_utc`).catch(() => []) || [] : [];
  const finalIds: string[] = [];
  for (const f of fin) {
    const ev = evs.find(e => e.id === f.id)!, ends = allEnd.filter(x => x.event_id === f.id).map(x => Date.parse(x.end_utc));
    const end = ends.length ? Math.max(...ends) : Date.parse(ev.end_date + "T22:00:00Z");
    if (Date.now() - end >= 24 * 36e5) { finalIds.push(f.id); (todo.get(ev.series_id) || todo.set(ev.series_id, new Set()).get(ev.series_id)!).add(f.id); }
  }
  const done: any[] = [];
  for (const [sid, ids] of todo) {
    done.push(await run(sid, `id=in.(${[...ids].join(",")})`));
    const now = new Date().toISOString();
    const keys = [...ses.filter(s => ids.has(s.event_id)).map(s => ({ key: s.id, event_id: s.event_id })), ...[...ids].filter(id => !ses.some(s => s.event_id === id)).map(id => ({ key: id, event_id: id }))];
    if (keys.length) await db("results_checks?on_conflict=key", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(keys.map(k => ({ ...k, checked_at: now }))) });
  }
  if (finalIds.length) await db(`events?id=in.(${finalIds.join(",")})`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ results_final_at: new Date().toISOString() }) }).catch(() => {});
  return { checked: done, refilled, final: finalIds.length, rally };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return json({});
  const b = await req.json().catch(() => ({}));
  const cron = req.headers.get("x-cron-secret");
  let ok = false;
  if (cron) { const [row] = await db(`agent_secrets?key=eq.cron&select=value`); ok = !!row && row.value === cron; }
  else if (req.headers.get("authorization")) {   // an admin signed in on the admin page
    const r = await fetch(`${SB}/rest/v1/rpc/am_i_admin`, { method: "POST", headers: { apikey: Deno.env.get("SUPABASE_ANON_KEY")!, Authorization: req.headers.get("authorization")!, "Content-Type": "application/json" }, body: "{}" });
    ok = r.ok && (await r.json()) === true;
  }
  if (!ok) return json({ error: "not allowed" }, 403);
  try {
    if (b.action === "due") return json(await due());
    if (b.action === "rally_times") return json(await rallyTimes({ days: Math.min(+b.days || 30, 120), force: !!b.force }));
    // is the server browser connected? (Browserless answers, and the page it opened)
    if (b.action === "browser_check") {
      const t = Deno.env.get("BROWSERLESS_TOKEN"); if (!t) return json({ connected: false, note: "BROWSERLESS_TOKEN is not set" });
      const r = await fetch(`https://production-sfo.browserless.io/content?token=${t}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: String(b.url || "https://www.wrc.com/"), gotoOptions: { waitUntil: "networkidle2", timeout: 30000 } }) }).catch(e => ({ ok: false, status: 0, text: async () => String(e) } as any));
      const body = await r.text();
      return json({ connected: r.ok, status: r.status, length: body.length, tables: (body.match(/<table/gi) || []).length, text: r.ok ? strip(body).slice(0, 600) : body.slice(0, 300) });
    }
    if (b.action === "ffm_pdfs" && cron) { const out: any = {}; for (const u of (b.urls || []).slice(0, 8)) out[u] = await ffmPdf(String(u), b.ev || {}).catch(e => ({ error: String(e) })); return json(out); }
    if (b.action === "series") { const y = +b.year || new Date().getUTCFullYear(); return json(await run(String(b.series_id), `year=eq.${y}&start_date=lte.${today()}`, "results")); }
    if (b.action === "sample") {   // setup test of a recipe (b.src) on the championship's last finished races: writes nothing
      const [series] = await db(`series?id=eq.${b.series_id}&select=id,name,short_name,results_source`);
      if (!series) return json({ error: "championship not found" }, 404);
      if (b.src) series.results_source = b.src;
      let events: any[] = (await db(`events?series_id=eq.${b.series_id}&owner_profile_id=is.null&end_date=lt.${today()}&select=id,name,year,round,start_date,end_date&order=start_date.desc&limit=2`)).reverse();
      // no finished race of ours (we only keep upcoming seasons): the past race the setup agent opened, by its name and date
      const ex = b.example, exDate = /^\d{4}-\d{2}-\d{2}$/.test(ex?.date || "") ? ex.date : "";
      if (!events.length && exDate && exDate < today()) {
        const ss = (Array.isArray(ex.sessions) ? ex.sessions : []).filter((x: any) => x?.label && /^\d{4}-\d{2}-\d{2}/.test(x.date || "")).slice(0, 10)
          .map((x: any, i: number) => ({ id: `x${i}`, type: ["practice", "qualifying", "race", "warmup", "stage", "power_stage"].includes(x.type) ? x.type : "race", label: String(x.label), local_start: `${String(x.date).slice(0, 10)}T${/^\d{2}:\d{2}/.test(x.time || "") ? x.time.slice(0, 5) : "12:00"}:00` }));
        const first = ss.map((x: any) => x.local_start.slice(0, 10)).sort()[0];
        events = [{ id: "00000000-0000-0000-0000-000000000000", name: String(ex.name || "Last race"), year: +exDate.slice(0, 4), round: ex.round ?? null, start_date: first && first < exDate ? first : addDays(exDate, -2), end_date: exDate, _sessions: ss.length ? ss : undefined }];
      }
      if (!events.length) return json({ series: series.name, note: "no finished race to test on" });
      let r: any = await processSeries(series, events.slice(-1), undefined, { dry: true, sample: true });
      if (!r.sample?.sessions?.some((x: any) => !x.none) && events.length > 1) r = await processSeries(series, events.slice(0, 1), undefined, { dry: true, sample: true });
      return json({ series: series.name, ...r });
    }
    if (b.action === "test") {   // dry run: shows what would be published, writes nothing
      const [series] = await db(`series?id=eq.${b.series_id}&select=id,name,short_name,results_source`);
      if (series && b.src) series.results_source = b.src;   // try a recipe before it's approved
      const events: any[] = await db(`events?series_id=eq.${b.series_id}&owner_profile_id=is.null&year=eq.${+b.year}&start_date=lte.${today()}&select=id,name,year,round,start_date,end_date&order=start_date`);
      return json({ series: series?.name, ...(await processSeries(series, events, undefined, { dry: true, entryYear: +b.entry_year || undefined, names: Array.isArray(b.names) ? b.names : undefined })) });
    }
    if (b.action === "check") {   // admin "Check now": this championship's races of the last 7 days
      const from = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
      return json(await run(String(b.series_id), `start_date=lte.${today()}&end_date=gte.${from}`));
    }
    if (b.action === "event") { const [ev] = await db(`events?id=eq.${b.event_id}&select=id,series_id`); if (!ev) return json({ error: "race not found" }, 404); return json(await run(ev.series_id, `id=eq.${ev.id}`)); }
    return json({ error: "unknown action" }, 400);
  } catch (e) { return json({ error: String((e as Error).message || e) }, 500); }
});
