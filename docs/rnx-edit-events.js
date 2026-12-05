// whatsthelink editor: the athlete's own events and their own touches on championship races (schedule items, hidden sessions, links).
// Part of the editor (rnx-edit.js loads it). The editor's shared tools come in through X (X.R, X.sheet, X.api…).
(window.RXF = window.RXF || {}).events = function (X) {
  // ---------- your own events (tests, appearances…) ----------
  let tzLib = null;
  const loadTz = () => tzLib || (tzLib = new Promise(res => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tz-lookup@6.1.25/tz.js"; s.onload = () => res(window.tzlookup || null); s.onerror = () => res(null); document.head.appendChild(s); }));
  async function placeId(name, country) {
    name = (name || "").trim(); if (!name) return null;
    const [hit] = await X.api(`venues?name=ilike.${encodeURIComponent(name.replace(/[%*,()]/g, ""))}&select=id&limit=1`);
    if (hit) return hit.id;
    try { const same = await rpc("venue_match", { p_name: name }); if (same) return same; } catch (e) {}
    let lat = null, lng = null, tz = null, cc = null, city = null;
    try {
      const g = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&q=${encodeURIComponent([name, country].filter(Boolean).join(", "))}`, { headers: { "Accept-Language": "en" } }).then(r => r.json());
      if (g[0]) { lat = +g[0].lat; lng = +g[0].lon; const a = g[0].address || {}; city = a.town || a.city || a.village || a.county || null; cc = (a.country_code || "").toUpperCase() || null; if (!country && a.country) country = a.country; }
      const lib = await loadTz(); if (lib && lat != null) tz = lib(lat, lng);
    } catch (e) {}
    if (!tz) tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const [v] = await X.ins("venues", { name, city, country: country || "", country_code: cc, lat, lng, timezone: tz });
    return v.id;
  }
  const daysOf = (a, b) => { const out = []; if (!a || !b || b < a) return out; for (let t = new Date(a + "T12:00:00Z"); t <= new Date(b + "T12:00:00Z") && out.length < 31; t.setUTCDate(t.getUTCDate() + 1)) out.push(t.toISOString().slice(0, 10)); return out; };
  const dayLbl = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const flag = cc => cc && /^[A-Za-z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 127397 + c.charCodeAt(0))) : "";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTHS_L = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const rangeText = (a, b) => {
    if (!a) return "";
    b = b || a;
    const A = new Date(a + "T12:00:00Z"), B = new Date(b + "T12:00:00Z"), d = x => `${WD[x.getUTCDay()]} ${x.getUTCDate()}`, mo = x => MONTHS[x.getUTCMonth()];
    if (a === b) return `${d(A)} ${mo(A)} ${A.getUTCFullYear()}`;
    if (A.getUTCFullYear() !== B.getUTCFullYear()) return `${d(A)} ${mo(A)} ${A.getUTCFullYear()} – ${d(B)} ${mo(B)} ${B.getUTCFullYear()}`;
    return A.getUTCMonth() === B.getUTCMonth() ? `${d(A)} – ${d(B)} ${mo(B)} ${B.getUTCFullYear()}` : `${d(A)} ${mo(A)} – ${d(B)} ${mo(B)} ${B.getUTCFullYear()}`;
  };
  // one-box date range: tap the first day, then the last day
  function rangeCal(box, st) {
    const today = new Date().toISOString().slice(0, 10), Y = +today.slice(0, 4);
    let view = st.start ? [+st.start.slice(0, 4), +st.start.slice(5, 7) - 1] : [Y, +today.slice(5, 7) - 1];
    const draw = () => {
      const [y, m] = view, first = new Date(Date.UTC(y, m, 1)), lead = (first.getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      const years = [...new Set([Y, Y + 1, y])].sort();
      const inR = d => st.start && d >= st.start && d <= (st.end || st.start);
      const has = mm => st.start && (iso(y, mm, 31) >= st.start) && (iso(y, mm, 1) <= (st.end || st.start));
      let cells = ""; for (let i = 0; i < lead; i++) cells += `<span></span>`;
      for (let d = 1; d <= n; d++) {
        const k = iso(y, m, d), s = k === st.start, e = k === (st.end || st.start);
        cells += `<button type="button" data-d="${k}" class="${inR(k) ? "in" : ""}${s ? " s" : ""}${e ? " e" : ""}${k === today ? " t" : ""}" aria-pressed="${inR(k)}" aria-label="${dayLbl(k)} ${y}">${d}</button>`;
      }
      box.innerHTML = `<div class="rx-cal-top"><div class="rx-cal-yr" role="group" aria-label="Year">${years.map(v => `<button type="button" data-y="${v}" aria-pressed="${v === y}">${v}</button>`).join("")}</div>
        <div class="rx-cal-ms">${MONTHS.map((t, i) => `<button type="button" data-m="${i}" aria-pressed="${i === m}" class="${has(i) ? "dot" : ""}">${t}</button>`).join("")}</div></div>
        <div class="rx-cal-h"><button type="button" class="rx-cal-nav" data-nav="-1" aria-label="Previous month"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><b>${MONTHS_L[m]} ${y}</b><button type="button" class="rx-cal-nav" data-nav="1" aria-label="Next month"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>
        <div class="rx-cal-g">${["M", "T", "W", "T", "F", "S", "S"].map(w => `<i>${w}</i>`).join("")}${cells}</div>
        <div class="rx-cal-hint">${!st.start ? "Tap the first day" : st.picking ? "Tap the last day (or confirm a single day)" : "Tap a day to choose again"}</div>
        <div class="rx-cal-f"><button type="button" class="rx-b" data-cancel="1">Cancel</button><button type="button" class="rx-b pri" data-done="1"${st.start ? "" : " disabled"}>Confirm dates</button></div>`;
      const ms = box.querySelector('.rx-cal-ms [aria-pressed="true"]'); if (ms) ms.parentNode.scrollLeft = ms.offsetLeft - ms.parentNode.clientWidth / 2 + ms.clientWidth / 2;
    };
    box.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.y) view = [+b.dataset.y, view[1]];
      else if (b.dataset.m) view = [view[0], +b.dataset.m];
      else if (b.dataset.nav) { let [y, m] = view; m += +b.dataset.nav; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } view = [y, m]; }
      else if (b.dataset.d) {
        const d = b.dataset.d;
        if (!st.start || !st.picking) { st.start = d; st.end = d; st.picking = true; }
        else if (d < st.start) { st.start = d; st.end = d; }
        else { st.end = d; st.picking = false; }
        st.onChange();
      }
      draw();
    };
    draw();
    return { draw, show: d => { if (d) view = [+d.slice(0, 4), +d.slice(5, 7) - 1]; draw(); } };
  }
  // place search (OpenStreetMap): type and pick, the city and country fill in by themselves
  // Google Places first (through our server, the key stays secret); OpenStreetMap if Google isn't set up or fails
  let gSess = null, gOff = false;
  const gCall = async body => { const r = await fetch(`${X.C.url}/functions/v1/places`, { method: "POST", headers: { apikey: X.C.key, Authorization: `Bearer ${await X.token()}`, "Content-Type": "application/json" }, body: JSON.stringify({ ...body, s: gSess }) }); const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || "places"); return j; };
  async function placeSearch(q) {
    if (!gOff) {
      try {
        gSess = gSess || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
        const j = await gCall({ action: "auto", q });
        return j.list.map(x => ({ gid: x.id, name: x.name, sub: x.sub, city: "", country: "", cc: "" }));
      } catch (e) { if (String(e.message) === "no_key") gOff = true; }
    }
    return osmSearch(q);
  }
  // after a Google pick: city, country, flag and position
  async function placeDetails(x) {
    if (!x.gid) return x;
    try { const d = await gCall({ action: "details", id: x.gid }); gSess = null; return { name: x.name, city: d.city, country: d.country, cc: d.cc, lat: d.lat, lng: d.lng, sub: x.sub }; }
    catch (e) { gSess = null; const [o] = await osmSearch([x.name, x.sub].filter(Boolean).join(", ")).catch(() => []); return o ? { ...o, name: x.name } : { name: x.name, city: "", country: (x.sub.split(",").pop() || "").trim(), cc: "" }; }
  }
  async function osmSearch(q) {
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=7&lang=en`).then(r => r.json());
    const seen = new Set();
    return (r.features || []).map(f => {
      const p = f.properties || {}, [lng, lat] = f.geometry?.coordinates || [];
      const street = [p.street, p.housenumber].filter(Boolean).join(" ");
      const name = p.name || street || p.city || "";
      const city = p.city || p.town || p.village || p.county || (["city", "town", "village"].includes(p.osm_value) ? p.name : "") || "";
      const sub = [street && street !== name ? street : "", city && city !== name ? city : "", p.country].filter(Boolean).join(", ");
      return { name, city, country: p.country || "", cc: (p.countrycode || "").toUpperCase(), lat, lng, sub };
    }).filter(x => x.name && !seen.has(x.name + x.sub) && seen.add(x.name + x.sub));
  }
  async function venueFor(loc) {
    if (!loc || !loc.name) return null;
    if (loc.id) return loc.id;
    if (loc.lat == null) return placeId(loc.name, loc.country || "");
    const [hit] = await X.api(`venues?name=eq.${encodeURIComponent(loc.name)}&country=eq.${encodeURIComponent(loc.country || "")}&select=id&limit=1`);
    if (hit) return hit.id;
    try { const same = await rpc("venue_match", { p_name: loc.name }); if (same) return same; } catch (e) {}
    let tz = null; try { const lib = await loadTz(); if (lib) tz = lib(loc.lat, loc.lng); } catch (e) {}
    const [v] = await X.ins("venues", { name: loc.name, city: loc.city || null, country: loc.country || "", country_code: loc.cc || null, lat: loc.lat, lng: loc.lng, timezone: tz || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" });
    return v.id;
  }
  const LI = {
    tv: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M10 10l4 2-4 2z" fill="currentColor"/></svg>',
    timing: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4M12 2v3"/></svg>',
    ticket: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/></svg>',
    flag: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
    link: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'
  };
  const CARI = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 15l1.6-4.2A2 2 0 0 1 6.5 9.5h8.3a2 2 0 0 1 1.5.7L19 13l1.6.5A1.5 1.5 0 0 1 21.7 15v1.5H3z"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="17" cy="16.5" r="1.8"/></svg>';
  const KEY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/></svg>';
  const PIN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  const CALI = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  // custom events: anything that isn't in an official championship calendar (tests, media, autograph sessions...)
  async function editEvent(ev) {
    const isNew = !ev;
    await X.loadLists();
    // car: optional. Quick picks = the athlete's own championship cars (with their livery photo)
    let car = ev?.vehicle_id ? { v: ev.vehicles || X.VEH.find(x => x.id === ev.vehicle_id), photo: ev.car_photo_url || "" } : null, carFile = null;
    const mine = []; for (const e of X.R.entries) if (e.vehicles && !mine.some(m => m.v.id === e.vehicles.id && m.photo === (e.car_photo_url || ""))) mine.push({ v: e.vehicles, photo: e.car_photo_url || "", from: `${e.series?.short_name || ""} ${e.year}`.trim() });
    const ses = ev ? await X.api(`sessions?event_id=eq.${ev.id}&select=*&order=local_start`) : [];
    const v = ev?.venues || null;
    const D = { start: ev?.start_date || "", end: ev?.end_date || "", picking: false, onChange: () => {} };
    let loc = v && v.name ? { id: ev.venue_id, name: v.name, city: v.city || "", country: v.country || "", cc: v.country_code || "" } : null;
    const hm = (t, add) => { const [h, m] = t.split(":").map(Number), x = (h * 60 + m + add) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
    let LK = (ev?.links || []).filter(l => l && l.url).map(l => ({ label: l.label || "", url: l.url })), lcomp = null;
    let step = 1, goStep = () => {};
    const step1Ok = () => {
      if (!X.need("#rx-en", "Give the event a name.")) return false;
      if (!D.start) { alert("Choose the dates."); X.$("#rx-dbtn").focus(); return false; }
      if (X.$("#rx-lcomp")) { alert("Save or cancel the open link first."); window.rnxReveal?.(X.$("#rx-lcomp")); return false; }
      return true;
    };
    let S = ses.map(x => ({ day: x.local_start.slice(0, 10), start: x.local_start.slice(11, 16), end: x.duration_min && x.duration_min !== 60 ? hm(x.local_start.slice(11, 16), x.duration_min) : "", label: x.label }));
    // two steps: 1 the event (name, dates, place, car, note, links), 2 its schedule on a full-height page
    const OPT = `<span class="rx-opt">Optional</span>`;
    const r = await X.sheet(isNew ? "Add a custom event" : "Edit custom event", `
      <div class="rx-st" id="rx-st1">
        <div><label class="rx-f" for="rx-en">Event name</label><input id="rx-en" value="${X.esc(ev?.name || "")}" autocomplete="off" autocorrect="off" data-form-type="other" data-1p-ignore enterkeyhint="done" maxlength="80" placeholder="e.g. Autograph session"><div class="rx-help">As fans will see it.</div></div>
        <div class="rx-dl2">
          <div class="rx-dl2-d"><label class="rx-f" id="rx-dl">Dates</label><input type="hidden" id="rx-es" value="${X.esc(D.start)}"><input type="hidden" id="rx-ee" value="${X.esc(D.end)}">
            <button type="button" class="rx-field" id="rx-dbtn" aria-labelledby="rx-dl rx-dtx" aria-expanded="false">${CALI}<span id="rx-dtx"></span><em id="rx-dn"></em></button></div>
          <div class="rx-cal" id="rx-cal" hidden></div>
          <div class="rx-dl2-l"><label class="rx-f" for="rx-eq">Location ${OPT}</label><input type="hidden" id="rx-eloc" value=""><div id="rx-lw"></div></div>
        </div>
        <div><label class="rx-f">Vehicle ${OPT}</label><input type="hidden" id="rx-ecar" value=""><div id="rx-carw"></div></div>
        <div><label class="rx-f" for="rx-eno">Note on card ${OPT}</label><input id="rx-eno" value="${X.esc(ev?.note || "")}" autocomplete="off" maxlength="90" placeholder="e.g. Free entry · Fan zone stand 4"></div>
        <div><label class="rx-f">Links ${OPT}</label><input type="hidden" id="rx-ljson" value=""><div id="rx-lkw"></div></div>
      </div>
      <div class="rx-st" id="rx-st2" hidden>
        <div id="rx-sum"></div>
        <div><input type="hidden" id="rx-sjson" value=""><div id="rx-sw"></div></div>
      </div>`,
      { ok: isNew ? "Next" : "Save", del: !isNew && X.ROLE === "owner" ? "Delete" : null, delText: `Delete ${ev?.name || "this event"}?`,
        after() {
          // dates
          const cal = rangeCal(X.$("#rx-cal"), D);
          const dText = () => { X.$("#rx-dtx").textContent = D.start ? rangeText(D.start, D.end) : "Choose the dates"; const n = daysOf(D.start, D.end || D.start).length; X.$("#rx-dn").textContent = n ? `${n} day${n > 1 ? "s" : ""}` : ""; X.$("#rx-dbtn").classList.toggle("empty", !D.start); X.$("#rx-es").value = D.start; X.$("#rx-ee").value = D.end || D.start; };
          let before = null;
          const openCal = on => { X.$("#rx-cal").hidden = !on; X.$("#rx-f").hidden = on; X.$("#rx-dbtn").setAttribute("aria-expanded", on); X.$("#rx-dbtn").classList.toggle("open", on); if (on) { before = { start: D.start, end: D.end }; cal.show(D.start); window.rnxReveal?.(X.$("#rx-cal")); } };
          D.onChange = () => { dText(); if (comp !== null && comp < 0) comp = null; drawSched(); };
          X.$("#rx-cal").addEventListener("click", e => {
            if (e.target.closest("[data-done]")) { D.picking = false; if (D.start && !D.end) D.end = D.start; dText(); drawSched(); openCal(false); X.$("#rx-dbtn").focus(); }
            else if (e.target.closest("[data-cancel]")) { if (before) { D.start = before.start; D.end = before.end; } D.picking = false; dText(); drawSched(); openCal(false); X.$("#rx-dbtn").focus(); }
          });
          X.$("#rx-dbtn").onclick = () => openCal(X.$("#rx-cal").hidden);
          dText();
          // location
          let tmr = null, seq = 0;
          const drawLoc = () => {
            X.$("#rx-eloc").value = loc ? JSON.stringify([loc.name, loc.city, loc.country]) : "";
            X.$("#rx-lw").innerHTML = loc
              ? `<div class="rx-loc"><span class="rx-loc-i">${PIN}</span><span class="rx-loc-t"><b>${X.esc(loc.name)}</b><small>${X.esc([loc.city !== loc.name ? loc.city : "", loc.country].filter(Boolean).join(", "))} ${flag(loc.cc)}</small></span><button type="button" class="rx-link" id="rx-lch">Change</button></div>`
              : `<div class="rx-srch">${PIN}<input id="rx-eq" autocomplete="off" placeholder="Search a place" role="combobox" aria-expanded="false" aria-controls="rx-lres" aria-autocomplete="list"></div><div class="rx-lres" id="rx-lres" role="listbox" hidden></div>`;
            if (loc) { X.$("#rx-lch").onclick = () => { loc = null; drawLoc(); X.$("#rx-eq").focus(); }; return; }
            const q = X.$("#rx-eq"), box = X.$("#rx-lres");
            const show = (list, text) => {
              box.hidden = false; q.setAttribute("aria-expanded", "true");
              box.innerHTML = (list.length ? list.map((x, i) => `<button type="button" role="option" data-i="${i}"><span class="rx-loc-i">${PIN}</span><span class="rx-loc-t"><b>${X.esc(x.name)}</b><small>${X.esc(x.sub)} ${flag(x.cc)}</small></span></button>`).join("") : `<div class="rx-lres-m">${text}</div>`)
                + `<button type="button" class="rx-lres-own" data-own="1">Use “${X.esc(q.value.trim())}” as it is</button><div class="rx-lres-c">${list.some(x => x.gid) ? "Powered by Google" : "Places © OpenStreetMap"}</div>`;
              box.querySelectorAll("[data-i]").forEach(b => b.onclick = async () => { const x = list[+b.dataset.i]; if (x.gid) { b.disabled = true; b.querySelector("small").textContent = "Getting the address…"; } loc = await placeDetails(x); drawLoc(); });
              box.querySelector("[data-own]").onclick = () => { loc = { name: q.value.trim(), city: "", country: "", cc: "" }; drawLoc(); };
            };
            q.oninput = () => {
              clearTimeout(tmr); const t = q.value.trim();
              if (t.length < 2) { box.hidden = true; q.setAttribute("aria-expanded", "false"); return; }
              tmr = setTimeout(async () => { const my = ++seq; show([], "Searching…"); try { const l = await placeSearch(t); if (my === seq) show(l, "No place found. Try another spelling, or use it as it is."); } catch (e) { if (my === seq) show([], "Search isn't available right now."); } }, 260);
            };
            q.onkeydown = e => { if (e.key === "ArrowDown") { e.preventDefault(); box.querySelector("button")?.focus(); } };
            box.onkeydown = e => { const bs = [...box.querySelectorAll("button")], i = bs.indexOf(document.activeElement); if (e.key === "ArrowDown") { e.preventDefault(); bs[Math.min(bs.length - 1, i + 1)]?.focus(); } if (e.key === "ArrowUp") { e.preventDefault(); (i > 0 ? bs[i - 1] : q).focus(); } };
          };
          drawLoc();
          // car
          const drawCar = () => {
            X.$("#rx-ecar").value = car ? car.v.id + "|" + (carFile ? "new" : car.photo) : "";
            if (car) {
              const img = carFile ? URL.createObjectURL(carFile) : car.photo;
              X.$("#rx-carw").innerHTML = `<div class="rx-loc rx-carc">${img ? `<img src="${X.esc(img)}" alt="">` : `<span class="rx-loc-i">${CARI}</span>`}<span class="rx-loc-t"><b>${X.esc(car.v.name)}</b><small><button type="button" class="rx-link" id="rx-ecph">${img ? "Change photo" : "Add photo"}</button></small></span><button type="button" class="rx-link" id="rx-ecx">Remove</button></div>`;
              X.$("#rx-ecx").onclick = () => { car = null; carFile = null; drawCar(); };
              X.$("#rx-ecph").onclick = async () => { const f = await X.pickFile(); if (f) { carFile = f; drawCar(); } };
              return;
            }
            X.vehPicker(X.$("#rx-carw"), { mine, onPick: (v, photo) => { car = { v, photo }; carFile = null; drawCar(); } });
          };
          drawCar();
          // links: Where to watch, Live timing, Tickets... or anything
          const linkIcon = l => { const t = (l || "").toLowerCase(); return /watch|stream|tv|live stream|broadcast/.test(t) ? LI.tv : /timing|live tim|tracker/.test(t) ? LI.timing : /ticket/.test(t) ? LI.ticket : /result|standing/.test(t) ? LI.flag : LI.link; };
          const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };
          function drawLinks() {
            X.$("#rx-ljson").value = JSON.stringify(LK);
            let h = LK.map((l, i) => i === lcomp ? "" : `<button type="button" class="rx-srow2 rx-lrow" data-l="${i}"><span class="lic">${linkIcon(l.label)}</span><span class="lb">${X.esc(l.label)}<small>${X.esc(host(l.url))}</small></span>${X.CHEV}</button>`).join("");
            if (lcomp !== null) {
              const l = lcomp >= 0 ? LK[lcomp] : { label: "", url: "" };
              h += `<div class="rx-comp" id="rx-lcomp"><b class="rx-comp-t">${lcomp >= 0 ? "Change link" : "New link"}</b>
                <label class="rx-cl">Button text<input id="rx-lname" value="${X.esc(l.label)}" maxlength="30" placeholder="e.g. Watch live, Live timing, Tickets" autocomplete="off" autocorrect="off" enterkeyhint="next" data-form-type="other" data-1p-ignore></label>
                <label class="rx-cl">Link<input id="rx-lurl" type="url" value="${X.esc(l.url)}" inputmode="url" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="https://" enterkeyhint="done" data-form-type="other" data-1p-ignore></label>
                <div class="rx-comp-f">${lcomp >= 0 ? `<button type="button" class="rx-link bad" id="rx-lrm">Remove</button>` : ""}<span style="flex:1"></span><button type="button" class="rx-b" id="rx-lcx">Cancel</button><button type="button" class="rx-b pri" id="rx-lok">${lcomp >= 0 ? "Save link" : "Add link"}</button></div></div>`;
            } else if (LK.length < 8) h += `<button type="button" class="rx-b rx-add-s" id="rx-lon">${X.PLUS.replace("<svg", '<svg width="16" height="16"')} ${LK.length ? "Add another link" : "Add a link"}</button>`;
            if (!LK.length && lcomp === null) h += `<div class="rx-help">Shown as buttons on the event card.</div>`;
            X.$("#rx-lkw").innerHTML = h;
            if (X.$("#rx-lon")) X.$("#rx-lon").onclick = () => { lcomp = -1; drawLinks(); X.$("#rx-lname").focus(); window.rnxReveal?.(X.$("#rx-lcomp")); };
            X.$$("#rx-lkw [data-l]").forEach(b => b.onclick = () => { lcomp = +b.dataset.l; drawLinks(); window.rnxReveal?.(X.$("#rx-lcomp")); });
            if (lcomp === null) return;
            X.$("#rx-lname").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); X.$("#rx-lurl").focus(); } };
            X.$("#rx-lurl").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); X.$("#rx-lok").click(); } };
            X.$("#rx-lcx").onclick = () => { lcomp = null; drawLinks(); };
            if (X.$("#rx-lrm")) X.$("#rx-lrm").onclick = () => { LK.splice(lcomp, 1); lcomp = null; drawLinks(); };
            X.$("#rx-lok").onclick = () => {
              const bad = el => { el.classList.remove("rx-shake"); void el.offsetWidth; el.classList.add("rx-shake"); el.focus(); };
              const name = X.$("#rx-lname").value.trim(), raw = X.$("#rx-lurl").value.trim();
              if (!name) return bad(X.$("#rx-lname"));
              const url = /^https?:\/\//i.test(raw) ? raw : raw ? "https://" + raw.replace(/^\/+/, "") : "";
              if (!/^https?:\/\/[^\s/]+\.[^\s]{2,}/i.test(url)) return bad(X.$("#rx-lurl"));
              const item = { label: name, url };
              if (lcomp >= 0) LK[lcomp] = item; else LK.push(item);
              lcomp = null; drawLinks();
            };
          }
          drawLinks();
          // schedule: every day of the event, its times, and its own "Add a time"; one small form opens in place
          let comp = null, compDay = null; // comp: null = closed, -1 = new time on compDay, n = editing S[n]
          const TIMES = []; for (let m = 0; m < 1440; m += 15) TIMES.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
          const opts = (sel, first) => { const l = sel && !TIMES.includes(sel) ? [...TIMES, sel].sort() : TIMES; return (first ? `<option value="">${first}</option>` : "") + l.map(t => `<option value="${t}"${t === sel ? " selected" : ""}>${X.HM(t)}</option>`).join(""); };
          const sortS = () => S.sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start));
          const form = x => `<div class="rx-comp" id="rx-comp"><b class="rx-comp-t">${comp >= 0 ? "Change time" : "New time"}</b>
                <label class="rx-cl">What<input id="rx-cw" value="${X.esc(x.label)}" placeholder="e.g. Autograph session" maxlength="60" autocomplete="off" enterkeyhint="done" data-form-type="other" data-1p-ignore></label>
                <div class="rx-c2"><label class="rx-cl">Starts<select id="rx-cs">${opts(x.start, "Choose")}</select></label><label class="rx-cl">Ends<select id="rx-ce">${opts(x.end, "No end time")}</select></label></div>
                <div class="rx-comp-f">${comp >= 0 ? `<button type="button" class="rx-link bad" id="rx-crm">Remove</button>` : ""}<span style="flex:1"></span><button type="button" class="rx-b" id="rx-ccx">Cancel</button><button type="button" class="rx-b pri" id="rx-cok">${comp >= 0 ? "Save time" : "Add time"}</button></div></div>`;
          function drawSched() {
            const days = daysOf(D.start, D.end || D.start);
            X.$("#rx-sjson").value = JSON.stringify(S);
            const off = S.filter(x => !days.includes(x.day));
            let html = `<div class="rx-help">${loc ? `Local time in ${X.esc(loc.city || loc.name)}. Fans can add these times to their calendar.` : `Add the location first, so the times are in local time. <button type="button" class="rx-link" id="rx-sloc">Add location</button>`}</div>`;
            html += days.map(d => {
              const n = S.filter(x => x.day === d).length;
              const last = [...S].reverse().find(x => x.day === d);
              return `<section class="rx-sday"><div class="rx-sday-h"><b>${dayLbl(d)}</b>${n ? `<small>${n} time${n > 1 ? "s" : ""}</small>` : ""}</div>
                ${S.map((x, i) => x.day !== d ? "" : i === comp ? form(x) : `<button type="button" class="rx-srow2" data-e="${i}"><span class="tm">${X.esc(X.HM(x.start))}${x.end ? `<small>– ${X.esc(X.HM(x.end))}</small>` : ""}</span><span class="lb">${X.esc(x.label)}</span>${X.CHEV}</button>`).join("")}
                ${comp === -1 && compDay === d ? form({ day: d, start: last ? last.end || hm(last.start, 60) : "09:00", end: "", label: "" }) : `<button type="button" class="rx-sadd" data-add="${d}">${X.PLUS.replace("<svg", '<svg width="15" height="15"')} Add a time</button>`}</section>`;
            }).join("");
            if (off.length) html += `<div class="rx-help warn">${off.length} time${off.length > 1 ? "s are" : " is"} outside the new dates and won't be saved.</div>`;
            X.$("#rx-sw").innerHTML = html;
            if (X.$("#rx-sloc")) X.$("#rx-sloc").onclick = () => { setStep(1); X.$("#rx-eq")?.focus(); };
            X.$$("#rx-sw [data-add]").forEach(b => b.onclick = () => { comp = -1; compDay = b.dataset.add; drawSched(); X.$("#rx-cw").focus(); window.rnxReveal?.(X.$("#rx-comp")); });
            X.$$("#rx-sw [data-e]").forEach(b => b.onclick = () => { comp = +b.dataset.e; drawSched(); window.rnxReveal?.(X.$("#rx-comp")); });
            if (comp === null) return;
            const day = comp >= 0 ? S[comp].day : compDay;
            X.$("#rx-cs").onchange = () => { const s = X.$("#rx-cs").value, e = X.$("#rx-ce").value; if (e && s && e <= s) X.$("#rx-ce").value = ""; };
            X.$("#rx-cw").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); X.$("#rx-cw").blur(); } };
            X.$("#rx-ccx").onclick = () => { comp = null; drawSched(); };
            if (X.$("#rx-crm")) X.$("#rx-crm").onclick = () => { S.splice(comp, 1); comp = null; drawSched(); };
            X.$("#rx-cok").onclick = () => {
              const w = X.$("#rx-cw").value.trim(), s = X.$("#rx-cs").value, e = X.$("#rx-ce").value;
              const bad = el => { el.classList.remove("rx-shake"); void el.offsetWidth; el.classList.add("rx-shake"); el.focus(); };
              if (!w) return bad(X.$("#rx-cw"));
              if (!s) return bad(X.$("#rx-cs"));
              const item = { day, start: s, end: e, label: w };
              if (comp >= 0) S[comp] = item; else S.push(item);
              sortS(); comp = null; drawSched();
            };
          }
          // the two steps: footer buttons change with the step (new: Cancel / Next, then Back / Create event; editing: Schedule / Save, then Back / Save)
          const okB = X.$("#rx-ok"), cxB = X.$("#rx-cancel"), delB = X.$("#rx-del");
          function drawSum() {
            const where = loc ? loc.city && loc.city !== loc.name ? `${loc.name}, ${loc.city}` : loc.name : "";
            X.$("#rx-sum").innerHTML = `<div class="rx-loc rx-sum"><span class="rx-loc-i">${CALI}</span><span class="rx-loc-t"><b>${X.esc(X.$("#rx-en").value.trim())}</b><small>${X.esc([rangeText(D.start, D.end || D.start), where].filter(Boolean).join(" · "))}</small></span><button type="button" class="rx-link" id="rx-sedit">Edit</button></div>`;
            X.$("#rx-sedit").onclick = () => setStep(1);
          }
          function setStep(n) {
            step = n;
            if (n === 1 && comp !== null) { comp = null; drawSched(); }
            X.$("#rx-st1").hidden = n !== 1; X.$("#rx-st2").hidden = n !== 2;
            X.$("#rx-sheet").classList.toggle("rx-tall", n === 2);
            X.$("#rx-l").textContent = `Step ${n} of 2`;
            X.$("#rx-t").textContent = n === 2 ? "Schedule" : isNew ? "Add a custom event" : "Edit custom event";
            okB.textContent = n === 1 && isNew ? "Next" : isNew ? "Create event" : "Save";
            cxB.textContent = n === 2 ? "Back" : isNew ? "Cancel" : "Schedule";
            if (delB) delB.hidden = n === 2;
            if (n === 2) { drawSum(); drawSched(); }
            X.$("#rx-b").scrollTop = 0;
          }
          X.$("#rx-f").addEventListener("click", e => {
            const b = e.target.closest("button");
            if (b === okB && step === 1 && isNew) { e.stopPropagation(); if (step1Ok()) setStep(2); }
            else if (b === cxB && (step === 2 || !isNew)) { e.stopPropagation(); if (step === 2) setStep(1); else if (step1Ok()) setStep(2); }
          }, true);
          goStep = setStep; setStep(1);
          drawSched();
        },
        collect() {
          if (!step1Ok()) return null;
          const days = daysOf(D.start, D.end || D.start);
          if (X.$("#rx-comp")) { alert("Add or cancel the time you're editing first."); window.rnxReveal?.(X.$("#rx-comp")); return null; }
          const times = S.filter(x => days.includes(x.day));
          if (times.length && !loc) { alert("Add the location, so the times are in the right local time."); goStep(1); X.$("#rx-eq")?.focus(); return null; }
          return { name: X.$("#rx-en").value.trim(), start_date: D.start, end_date: D.end || D.start, year: +D.start.slice(0, 4), note: X.$("#rx-eno").value.trim() || null, links: LK, vehicle_id: car?.v?.id || null, car_photo_url: car ? car.photo || null : null, loc, times };
        } });
    if (!r) return;
    if (r.__delete) return X.save(() => X.api(`events?id=eq.${ev.id}`, { method: "DELETE" }), "Event deleted");
    X.save(async () => {
      const { loc: L, times, ...row2 } = r;
      row2.venue_id = await venueFor(L);
      if (row2.vehicle_id && carFile) row2.car_photo_url = await X.upload(await X.safePicture(carFile, false, 1600), `cars/${X.R.profile.id}-${Date.now()}.jpg`);
      let id = ev?.id;
      if (isNew) { const [n] = await X.ins("events", { ...row2, kind: "other", owner_profile_id: X.R.profile.id }); id = n.id; }
      else await X.upd("events", ev.id, { ...row2, updated_at: new Date().toISOString() });
      await X.api(`sessions?event_id=eq.${id}`, { method: "DELETE" });
      const mins = x => { if (!x.end) return 60; const [a, b] = [x.start, x.end].map(t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; }); return ((b - a) + 1440) % 1440 || 60; };
      if (times.length) await X.ins("sessions", times.map(x => ({ event_id: id, type: "other", label: x.label.trim(), local_start: `${x.day}T${x.start}:00`, duration_min: mins(x) })));
    }, isNew ? "Event added" : "Saved");
  }

  // ---------- a championship race, made yours: own schedule items, hidden official sessions, own links ----------
  // Personal to this page: other athletes in the same race never see any of it. Official times can't be changed
  // (they keep following the championship); a wrong one is reported to us.
  async function customizeRace(ev) {
    const eid = ev.uuid, nm = typeof ev.name === "object" ? (ev.name.en || "") : (ev.name || "");
    const days = daysOf(ev.s, ev.e || ev.s);
    const ov = (X.R.overrides || []).find(o => o.event_id === eid) || {};
    const en = (X.R.entries || []).find(x => x.series?.slug === ev.series);
    const ck = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const mc = en?.category && (en.series?.classes || []).some(c => ck(c) === ck(en.category)) ? ck(en.category) : "";
    const [off0, mine0] = await Promise.all([
      X.api(`session_times?event_id=eq.${eid}&select=id,label,local_start,duration_min,classes&order=local_start`).catch(() => []),
      X.api(`profile_sessions?profile_id=eq.${X.R.profile.id}&event_id=eq.${eid}&select=*&order=local_start`).catch(() => [])
    ]);
    const OFF = off0.filter(x => !mc || !(x.classes || []).length || x.classes.some(c => ck(c) === mc));
    const HID = new Set(ov.hidden_sessions || []);
    const hm = (t, add) => { const [h, m] = t.split(":").map(Number), x = (h * 60 + m + add) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
    const mins = (a, b) => { const [h1, m1] = a.split(":").map(Number), [h2, m2] = b.split(":").map(Number); return ((h2 * 60 + m2) - (h1 * 60 + m1) + 1440) % 1440 || 60; };
    let S = mine0.map(x => ({ day: x.local_start.slice(0, 10), start: x.local_start.slice(11, 16), end: hm(x.local_start.slice(11, 16), x.duration_min || 60), label: x.label }));
    let LK = (ov.links || []).filter(l => l && l.url).map(l => ({ label: l.label || "", url: l.url }));
    let comp = null, lcomp = null, rep = false;
    const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
    const TIMES = []; for (let m = 0; m < 1440; m += 15) TIMES.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
    const opts = (sel, first) => { const l = sel && !TIMES.includes(sel) ? [...TIMES, sel].sort() : TIMES; return (first ? `<option value="">${first}</option>` : "") + l.map(t => `<option value="${t}"${t === sel ? " selected" : ""}>${X.HM(t)}</option>`).join(""); };
    const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };
    const bad = el => { el.classList.remove("rx-shake"); void el.offsetWidth; el.classList.add("rx-shake"); el.focus(); };
    const r = await X.sheet(nm, `
      <div class="rx-cu" id="rx-cuS"></div>
      <div class="rx-cu" id="rx-cuL"></div>`,
      { ok: "Save", label: "Customize race",
        after() {
          function drawS() {
            const rows = [...OFF.map(x => ({ o: x, day: x.local_start.slice(0, 10), start: x.local_start.slice(11, 16), end: hm(x.local_start.slice(11, 16), x.duration_min || 60), label: x.label })),
              ...S.map((x, i) => ({ i, ...x }))].sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start));
            const ds = [...new Set([...days, ...rows.map(x => x.day)])].sort();
            let h = ds.filter(d => rows.some(x => x.day === d)).map(d => `<div class="rx-sday"><div class="rx-sday-h"><b>${dayLbl(d)}</b></div>${rows.filter(x => x.day === d && !(x.i !== undefined && x.i === comp)).map(x => x.o
              ? `<div class="rx-srow2 rx-cu-off${HID.has(x.o.id) ? " is-hid" : ""}"><span class="tm">${X.esc(X.HM(x.start))}</span><span class="lb">${X.esc(x.label)}${HID.has(x.o.id) ? "<small>Hidden</small>" : ""}</span><button type="button" class="rx-cu-eye" data-h="${x.o.id}" aria-pressed="${HID.has(x.o.id)}" aria-label="${HID.has(x.o.id) ? "Show" : "Hide"} ${X.esc(x.label)}" title="${HID.has(x.o.id) ? "Show" : "Hide"}">${HID.has(x.o.id) ? EYE_OFF : X.EYE}</button></div>`
              : `<button type="button" class="rx-srow2" data-e="${x.i}"><span class="tm">${X.esc(X.HM(x.start))}</span><span class="lb">${X.esc(x.label)}<small>Yours</small></span>${X.CHEV}</button>`).join("")}</div>`).join("");
            h = `<div class="rx-cu-h"><label class="rx-f">Schedule</label>${comp === null ? `<button type="button" class="rx-cu-add" id="rx-son">${X.PLUS} Add your own</button>` : ""}</div>` + h;
            if (!rows.length) h += `<div class="rx-help">No official times yet.</div>`;
            if (comp !== null) {
              const x = comp >= 0 ? S[comp] : { day: days[0], start: "10:00", end: "11:00", label: "" };
              h += `<div class="rx-comp" id="rx-comp"><b class="rx-comp-t">${comp >= 0 ? "Edit" : "Add your own"}</b>
                ${days.length > 1 ? `<div class="rx-chips" role="radiogroup" aria-label="Day">${days.map(d => `<button type="button" role="radio" data-day="${d}" aria-checked="${d === x.day}">${dayLbl(d).replace(/ \w+$/, "")}<small>${MONTHS[+d.slice(5, 7) - 1]}</small></button>`).join("")}</div>` : ""}
                <label class="rx-cl">What<input id="rx-cw" value="${X.esc(x.label)}" placeholder="e.g. Autograph session" maxlength="60" autocomplete="off" enterkeyhint="done" data-form-type="other" data-1p-ignore></label>
                <div class="rx-c2"><label class="rx-cl">Starts <small class="rx-lt">local</small><select id="rx-cs">${opts(x.start, "Choose")}</select></label><label class="rx-cl">Ends<select id="rx-ce">${opts(x.end, "Choose")}</select></label></div>
                <div class="rx-comp-f">${comp >= 0 ? `<button type="button" class="rx-link bad" id="rx-crm">Remove</button>` : ""}<span style="flex:1"></span><button type="button" class="rx-b" id="rx-ccx">Cancel</button><button type="button" class="rx-b pri" id="rx-cok">${comp >= 0 ? "Save time" : "Add time"}</button></div></div>`;
            }
            h += rep ? `<div class="rx-comp" id="rx-rep"><b class="rx-comp-t">Report a wrong time</b><label class="rx-cl">What's wrong?<textarea id="rx-rept" maxlength="500" rows="2" placeholder="e.g. Qualifying is at 15:10, not 14:10"></textarea></label>
                <div class="rx-comp-f"><span style="flex:1"></span><button type="button" class="rx-b" id="rx-repx">Cancel</button><button type="button" class="rx-b pri" id="rx-repok">Send</button></div></div>`
              : OFF.length ? `<button type="button" class="rx-rep" id="rx-repon">Report a wrong time</button>` : "";
            X.$("#rx-cuS").innerHTML = h;
            X.$$("#rx-cuS [data-h]").forEach(b => b.onclick = () => { const id = b.dataset.h; HID.has(id) ? HID.delete(id) : HID.add(id); drawS(); });
            X.$$("#rx-cuS [data-e]").forEach(b => b.onclick = () => { comp = +b.dataset.e; drawS(); window.rnxReveal?.(X.$("#rx-comp")); });
            if (X.$("#rx-son")) X.$("#rx-son").onclick = () => { comp = -1; drawS(); X.$("#rx-cw").focus(); window.rnxReveal?.(X.$("#rx-comp")); };
            if (X.$("#rx-repon")) X.$("#rx-repon").onclick = () => { rep = true; drawS(); X.$("#rx-rept").focus(); window.rnxReveal?.(X.$("#rx-rep")); };
            if (rep) {
              X.$("#rx-repx").onclick = () => { rep = false; drawS(); };
              X.$("#rx-repok").onclick = async () => {
                const t = X.$("#rx-rept").value.trim(); if (t.length < 2) return bad(X.$("#rx-rept"));
                X.$("#rx-repok").disabled = true; X.$("#rx-repok").textContent = "Sending…";
                try { await X.ins("time_reports", { profile_id: X.R.profile.id, event_id: eid, message: t }); rep = false; drawS(); X.$("#rx-repon")?.replaceWith(Object.assign(document.createElement("div"), { className: "rx-rep is-done", textContent: "Sent. Thanks!" })); }
                catch (e) { X.$("#rx-repok").disabled = false; X.$("#rx-repok").textContent = "Send"; alert("Couldn't send: " + e.message); }
              };
            }
            if (comp === null) return;
            let day = comp >= 0 ? S[comp].day : days[0];
            X.$$("#rx-comp [data-day]").forEach(b => b.onclick = () => { day = b.dataset.day; X.$$("#rx-comp [data-day]").forEach(o => o.setAttribute("aria-checked", o === b)); });
            X.$("#rx-cs").onchange = () => { const s = X.$("#rx-cs").value; if (s && (!X.$("#rx-ce").value || X.$("#rx-ce").value <= s)) X.$("#rx-ce").value = hm(s, 60); };
            X.$("#rx-cw").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); X.$("#rx-cw").blur(); } };
            X.$("#rx-ccx").onclick = () => { comp = null; drawS(); };
            if (X.$("#rx-crm")) X.$("#rx-crm").onclick = () => { S.splice(comp, 1); comp = null; drawS(); };
            X.$("#rx-cok").onclick = () => {
              const w = X.$("#rx-cw").value.trim(), s = X.$("#rx-cs").value, e = X.$("#rx-ce").value;
              if (!w) return bad(X.$("#rx-cw")); if (!s) return bad(X.$("#rx-cs")); if (!e) return bad(X.$("#rx-ce"));
              const item = { day, start: s, end: e, label: w };
              if (comp >= 0) S[comp] = item; else S.push(item);
              comp = null; drawS();
            };
          }
          function drawL() {
            let h = `<div class="rx-cu-h"><label class="rx-f">Links</label>${lcomp === null && LK.length < 8 ? `<button type="button" class="rx-cu-add" id="rx-lon">${X.PLUS} Add link</button>` : ""}</div>` + LK.map((l, i) => i === lcomp ? "" : `<button type="button" class="rx-srow2 rx-lrow" data-l="${i}"><span class="lic">${LI.link}</span><span class="lb">${X.esc(l.label)}<small>${X.esc(host(l.url))}</small></span>${X.CHEV}</button>`).join("");
            if (lcomp !== null) {
              const l = lcomp >= 0 ? LK[lcomp] : { label: "", url: "" };
              h += `<div class="rx-comp" id="rx-lcomp"><b class="rx-comp-t">${lcomp >= 0 ? "Change link" : "New link"}</b>
                <label class="rx-cl">Button text<input id="rx-lname" value="${X.esc(l.label)}" maxlength="30" placeholder="e.g. Team live stream, Onboard, Tickets" autocomplete="off" autocorrect="off" enterkeyhint="next" data-form-type="other" data-1p-ignore></label>
                <label class="rx-cl">Link<input id="rx-lurl" type="url" value="${X.esc(l.url)}" inputmode="url" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="https://" enterkeyhint="done" data-form-type="other" data-1p-ignore></label>
                <div class="rx-comp-f">${lcomp >= 0 ? `<button type="button" class="rx-link bad" id="rx-lrm">Remove</button>` : ""}<span style="flex:1"></span><button type="button" class="rx-b" id="rx-lcx">Cancel</button><button type="button" class="rx-b pri" id="rx-lok">${lcomp >= 0 ? "Save link" : "Add link"}</button></div></div>`;
            }
            X.$("#rx-cuL").innerHTML = h;
            if (X.$("#rx-lon")) X.$("#rx-lon").onclick = () => { lcomp = -1; drawL(); X.$("#rx-lname").focus(); window.rnxReveal?.(X.$("#rx-lcomp")); };
            X.$$("#rx-cuL [data-l]").forEach(b => b.onclick = () => { lcomp = +b.dataset.l; drawL(); window.rnxReveal?.(X.$("#rx-lcomp")); });
            if (lcomp === null) return;
            X.$("#rx-lname").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); X.$("#rx-lurl").focus(); } };
            X.$("#rx-lurl").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); X.$("#rx-lok").click(); } };
            X.$("#rx-lcx").onclick = () => { lcomp = null; drawL(); };
            if (X.$("#rx-lrm")) X.$("#rx-lrm").onclick = () => { LK.splice(lcomp, 1); lcomp = null; drawL(); };
            X.$("#rx-lok").onclick = () => {
              const name = X.$("#rx-lname").value.trim(), raw = X.$("#rx-lurl").value.trim();
              if (!name) return bad(X.$("#rx-lname"));
              const url = /^https?:\/\//i.test(raw) ? raw : raw ? "https://" + raw.replace(/^\/+/, "") : "";
              if (!/^https?:\/\/[^\s/]+\.[^\s]{2,}/i.test(url)) return bad(X.$("#rx-lurl"));
              if (lcomp >= 0) LK[lcomp] = { label: name, url }; else LK.push({ label: name, url });
              lcomp = null; drawL();
            };
          }
          drawS(); drawL();
        },
        collect() {
          if (X.$("#rx-comp")) { alert("Save or cancel the open time first."); window.rnxReveal?.(X.$("#rx-comp")); return null; }
          if (X.$("#rx-lcomp")) { alert("Save or cancel the open link first."); window.rnxReveal?.(X.$("#rx-lcomp")); return null; }
          return { ok: true };
        } });
    if (!r) return;
    X.save(async () => {
      await X.api("event_overrides?on_conflict=profile_id,event_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ profile_id: X.R.profile.id, event_id: eid, links: LK, hidden_sessions: [...HID] }) });
      await X.api(`profile_sessions?profile_id=eq.${X.R.profile.id}&event_id=eq.${eid}`, { method: "DELETE" });
      if (S.length) await X.ins("profile_sessions", S.map(x => ({ profile_id: X.R.profile.id, event_id: eid, label: x.label, local_start: `${x.day}T${x.start}:00`, duration_min: mins(x.start, x.end) })));
    }, "Saved");
  }

  return { tzLib, loadTz, placeId, daysOf, dayLbl, flag, MONTHS, MONTHS_L, iso, WD, rangeText, rangeCal, gSess, gOff, gCall, placeSearch, placeDetails, osmSearch, venueFor, LI, CARI, KEY, PIN, CALI, editEvent, customizeRace };
};
