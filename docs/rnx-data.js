// whatsthelink fan page: loads an athlete's data from the database and maps it to the page's structures.
(function () {
  const C = window.RNX_CONFIG;
  // only real web / email links ever become a link on a page: anything else (a "javascript:" address saved
  // straight into the database, for example) is dropped, so one page can't run code for its visitors
  const safeUrl = window.rnxSafeUrl = u => { u = String(u || "").trim(); return /^(https?:\/\/|mailto:)/i.test(u) ? u : ""; };
  // The page owner (signed in on the whatsthelink app in this browser) can preview an unpublished page
  const sess = (() => { for (const k of ["rnx_sess", "rnx_user_sess", "rnx_admin_sess"]) { try { const s = JSON.parse(localStorage.getItem(k) || "null"); if (s && s.access_token && s.expires_at > Date.now() / 1000 + 30) return s; } catch (e) {} } return null; })();
  const H = { apikey: C.key, Authorization: "Bearer " + (sess ? sess.access_token : C.key) };
  // two addresses: /<slug> is always the fan page; /<slug>/edit is always the athlete's editor
  const EDIT = (() => { const parts = location.pathname.split("/").filter(Boolean).filter(p => !/\.html?$/.test(p)); return parts.slice((window.RNX_BASE || "").split("/").filter(Boolean).length)[1] === "edit"; })();
  window.RNX_EDIT = EDIT;
  // Car specs: the fixed list from the admin library (old free-form lists still work)
  const DRIVE = { awd: "All-wheel drive (AWD)", rwd: "Rear-wheel drive (RWD)", fwd: "Front-wheel drive (FWD)" };
  const carSpecs = v => {
    const U = window.RNX_U;
    const list = [["Engine", v.engine], ["Hybrid system", v.hybrid], ["Power", v.power], ["Drivetrain", DRIVE[v.drivetrain] || ""], ["Gearbox", v.gearbox], ["Weight", U ? U.weight(v) : v.weight], ["Top speed", U ? U.top(v) : v.top_speed], ["Dimensions", U ? U.dims(v) : v.dimensions]].filter(x => x[1]);
    return list.length ? list : (v.specs || []).map(x => [x.label, x.value]);
  };
  window.RNX_CARSPECS = carSpecs;
  const get = p => fetch(C.url + "/rest/v1/" + p, { headers: H }).then(r => { if (!r.ok) throw new Error(r.status + " " + p); return r.json(); });

  // Page address: louisdeletraz.app/<slug> (served by 404.html on static hosting) or ?a=<slug>
  function slugFromUrl() {
    const q = new URLSearchParams(location.search).get("a");
    if (q) return q.toLowerCase();
    const parts = location.pathname.split("/").filter(Boolean).filter(p => !/\.html?$/.test(p));
    const base = (window.RNX_BASE || "").split("/").filter(Boolean);
    const rest = parts.slice(base.length);
    return rest.length ? decodeURIComponent(rest[0]).toLowerCase() : null;
  }

  const flagOf = cc => cc && /^[A-Za-z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 127397 + c.charCodeAt(0))) : "";

  function message(title, text) {
    document.body.innerHTML = `<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#0f1013;color:#f4f4f2;font-family:Barlow,system-ui,sans-serif;text-align:center"><div><div style="font:800 italic 34px 'Barlow Condensed',sans-serif;letter-spacing:-.5px"><span style="font-family:'Space Grotesk',system-ui,sans-serif;font-style:normal;font-weight:700;letter-spacing:-.035em">whats<span style="color:#FF5A1F;font-weight:500">[</span>the<span style="color:#FF5A1F;font-weight:500">]</span>link</span></div><h1 style="font:700 24px 'Barlow Condensed',sans-serif;margin:22px 0 8px;text-transform:uppercase;letter-spacing:.04em">${title}</h1><p style="margin:0;color:#a9abb2">${text}</p></div></div>`;
  }

  // French names for countries (from the ISO code) and for the usual session names; English stays as written
  let frRegion = null; try { frRegion = new Intl.DisplayNames(["fr"], { type: "region" }); } catch (e) {}
  const countryOf = v => { const en = v.country || ""; let fr = en; try { if (frRegion && /^[A-Z]{2}$/.test(v.country_code || "")) fr = frRegion.of(v.country_code) || en; } catch (e) {} return { en, fr }; };
  const SES_FR = [[/^free practice\b/i, "Essais libres"], [/^practice\b/i, "Essais"], [/^qualifying\b/i, "Qualifications"], [/^warm[- ]?up\b/i, "Warm-up"], [/^race\b/i, "Course"], [/^collective tests?\b/i, "Essais collectifs"], [/^official tests?\b/i, "Essais officiels"], [/^tests?\b/i, "Essais"]];
  const sesLabel = l => { const en = String(l || ""); let fr = en; for (const [re, t] of SES_FR) if (re.test(en)) { fr = en.replace(re, t); break; } return { en, fr }; };
  function build(raw) {
    const { prof, entries, overrides, sponsors, events, sessions, mine = [], results = [], starts = [] } = raw;
    // rally: the athlete's own start time on a stage (cars start one after another), once the start order is out
    const startOf = Object.fromEntries(starts.map(x => [x.session_id, x]));
    const resBy = {}; for (const r of results) (resBy[r.event_id] = resBy[r.event_id] || []).push(r);
    // the athlete switched results off for this championship (a team: for every car of it, or for one car)
    const hideRes = new Set(entries.filter(en => en.show_results === false && entries.filter(x => x.series_id === en.series_id).every(x => x.show_results === false)).map(en => en.series_id));
    const hideCar = new Set(entries.filter(en => en.show_results === false && en.car_number).map(en => en.series_id + "|" + en.car_number));
    const hidden = new Set(overrides.filter(o => o.hidden).map(o => o.event_id));
    // the athlete's own add-ons to a race: official sessions they hid, their own schedule items and links (this page only)
    const hidSess = new Set(overrides.flatMap(o => o.hidden_sessions || []));
    const ovLinks = Object.fromEntries(overrides.filter(o => (o.links || []).length).map(o => [o.event_id, o.links]));
    const own = new Set(mine.map(x => x.id));
    const notes = Object.fromEntries(overrides.filter(o => o.note).map(o => [o.event_id, o.note]));
    const series = [], logo = {}, label = {}, official = {}, watch = {}, tv = {}, timing = {}, carOf = {}, cars = {}, team = {}, color = {}, square = {};
    for (const en of entries) {
      const s = en.series; if (!s) continue;
      if (!series.find(x => x.slug === s.slug)) series.push(s);
      logo[s.slug] = s.logo_url || ""; label[s.slug] = s.short_name; official[s.slug] = s.website_url || "";
      /* where to watch: the championship's stream + list of broadcasters; a race can have its own page (ev.watch) */ watch[s.slug] = s.stream_url || ""; tv[s.slug] = s.broadcasters_url || ""; timing[s.slug] = s.timing_url || ""; color[s.slug] = en.color || "#8a8d96"; square[s.slug] = s.slug === "wec";
      // a team can run several cars in one championship: team[slug] is the first car, team[slug].list every car
      const tc = { num: en.car_number || "", team: en.team || "", mates: en.teammates || [], role: en.crew_role || "", car: en.vehicles ? en.id : "", cls: [en.category, en.subclass].filter(Boolean).join(" ") };
      if (team[s.slug]) team[s.slug].list.push(tc); else team[s.slug] = { ...tc, list: [tc] };
      if (en.vehicles) {
        // specs from the library, photo = the user's own livery
        if (!carOf[s.slug]) carOf[s.slug] = en.id;
        cars[en.id] = { name: en.vehicles.name, img: en.car_photo_url || "", specs: carSpecs(en.vehicles), veh: en.vehicles, bop: !!en.vehicles.bop, kind: window.rnxVehKind ? rnxVehKind(en.vehicles, s.sport) : "" };
      }
    }
    // the athlete's own events (no championship), grouped by kind
    const KINDS = { test: ["Testing", "Test", "#9AA3AF"], appearance: ["Appearances", "Appearance", "#C9A86A"], simulator: ["Simulator", "Sim", "#7FA7D9"], media: ["Media", "Media", "#B892D6"], other: ["Other events", "Event", "#8a8d96"] };
    for (const k of Object.keys(KINDS)) {
      if (!events.some(e => !e.series_id && (e.kind || "other") === k)) continue;
      const sl = "x-" + k, [nm, lb, cl] = KINDS[k];
      series.push({ slug: sl, name: nm, short_name: lb });
      logo[sl] = ""; label[sl] = lb; official[sl] = ""; watch[sl] = ""; tv[sl] = ""; color[sl] = cl; team[sl] = null;
    }
    const slugOfSeries = Object.fromEntries(entries.filter(e => e.series).map(e => [e.series_id, e.series.slug]));
    const byEvent = {};
    for (const s of sessions) if (!hidSess.has(s.id)) (byEvent[s.event_id] = byEvent[s.event_id] || []).push(s);
    for (const s of mine) (byEvent[s.event_id] = byEvent[s.event_id] || []).push({ ...s, type: "other", classes: [] });
    for (const k in byEvent) byEvent[k].sort((a, b) => String(a.start_utc).localeCompare(String(b.start_utc)));
    const EVENTS = [], TT = {};
    // shared calendars (e.g. IMSA): only the races where the athlete's class races
    const ck = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const myCls = {};
    for (const en of entries) if (en.category && (en.series?.classes || []).some(c => ck(c) === ck(en.category))) myCls[en.series_id + "|" + en.year] = ck(en.category);
    for (const e of events) {
      if (hidden.has(e.id)) continue;
      const mc = e.series_id && myCls[e.series_id + "|" + e.year];
      if (mc && (e.classes || []).length && !e.classes.some(c => ck(c) === mc)) continue;
      const sl = e.series_id ? slugOfSeries[e.series_id] : "x-" + (e.kind || "other");
      if (!sl) continue;
      const v = e.venues || {};
      const id = e.ext_key || e.id.slice(0, 8);
      // a custom event can have its own car
      let carKey = "";
      if (!e.series_id && e.vehicles) { carKey = "e-" + e.id.slice(0, 8); carOf[carKey] = carKey; label[carKey] = e.name; cars[carKey] = { name: e.vehicles.name, img: e.car_photo_url || "", specs: carSpecs(e.vehicles), veh: e.vehicles, bop: !!e.vehicles.bop, kind: window.rnxVehKind ? rnxVehKind(e.vehicles, "") : "" }; }
      EVENTS.push({
        s: e.start_date, e: e.end_date, series: sl, id, uuid: e.id, name: e.name, dur: e.duration_label || "",
        where: v.name ? (v.city ? `${v.name} · ${v.city}` : v.name) : "", country: countryOf(v), flag: flagOf(v.country_code),
        results: (hideRes.has(e.series_id) ? [] : (resBy[e.id] || []).filter(r => !r.car_key || !hideCar.has(e.series_id + "|" + r.car_key))).sort((a, b) => String(a.local_start).localeCompare(String(b.local_start))).map(r => ({ type: r.session_type, label: r.session_label || "", start: r.local_start, session: r.session_id, pic: r.pos_class, pos: r.pos_overall, rk: r.pos_rookie || null, car: r.car_key || "", cls: r.class_name || "", status: r.status, official: r.official, by: r.driven_by || "" })),
        note: notes[e.id] || e.note || undefined, watch: safeUrl(e.watch_url), timing: safeUrl(e.timing_url), carKey, links: [...(e.links || []), ...(ovLinks[e.id] || [])].filter(l => l && /^https?:\/\//.test(l.url || ""))
      });
      // sessions of the athlete's class + sessions for everyone (karting: each class has its own; WEC/ELMS: split qualifying)
      const ss = (byEvent[e.id] || []).filter(x => own.has(x.id) || !mc || !(x.classes || []).length || x.classes.some(c => ck(c) === mc));
      if (ss && ss.length) {
        TT[id] = {
          src: official[sl] || "", tz: ss[0].timezone, missing: [],
          title: sl.startsWith("x-") ? e.name : `${label[sl]} ${e.name}`, loc: [v.name, v.city, v.country].filter(Boolean).join(", "),
          sessions: ss.map(x => ({ id: x.id, date: x.local_start.slice(0, 10), time: x.local_start.slice(11, 16), label: sesLabel(x.label), type: x.type || "", min: startOf[x.id] ? startOf[x.id].drive_min : x.duration_min, km: x.km || null, utc: new Date(startOf[x.id] ? startOf[x.id].start_utc : x.start_utc).toISOString(), ...(startOf[x.id] ? { first: new Date(x.start_utc).toISOString() } : {}) }))
        };
      }
    }
    const first = prof.kind === "team" ? prof.display_name : (prof.first_name || prof.display_name.split(" ")[0]);
    const sy = Math.max(...entries.map(e => e.year), ...events.map(e => e.year), new Date().getFullYear());
    // only championships whose season crosses two years (e.g. 2026-2027): the page says so
    const top = entries.filter(e => e.year === sy), season = top.length && top.every(e => e.series?.split_season) ? `${sy - 1}-${sy}` : sy;
    // championship colours chosen by the athlete
    const css = Object.entries(color).map(([k, c]) => `.ev.${k},.tt-head.${k},.countdown.${k}{--c:${c}}`).join("\n");
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    return {
      profile: prof, first, season, series, events: EVENTS, timetables: TT, logo, label, official, watch, tv, timing, carOf, cars, team, color, square,
      sponsors, pageUrl: location.origin + (window.RNX_BASE || "/") + encodeURIComponent(prof.slug) + "/", /* the public address, with its link preview */ entries,
      customEvents: events.filter(e => !e.series_id), overrides
    };
  }

  // the whole page in one request
  const bundle = slug => fetch(C.url + "/rest/v1/rpc/page_bundle", { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ p_slug: slug }) })
    .then(r => r.ok ? r.json() : Promise.reject(new Error("page " + r.status)));
  const make = raw => {
    const R = build(raw);
    // approved team ↔ driver links: the other page of each link (fans follow them from names on this page)
    R.links = (raw.plinks || []).map(l => raw.prof.kind === "team" ? l.driver : l.team).filter(x => x && x.published && x.slug).map(x => ({ slug: x.slug, name: x.display_name }));
    return R;
  };
  // after a save in the editor: fetch the page again and update everything in place (no reload)
  window.rnxRefetch = async function (R0) {
    if (window.rnxToken) { const t = await window.rnxToken().catch(() => null); if (t) H.Authorization = "Bearer " + t; }
    const b = await bundle(slugFromUrl());
    if (!b || !b.prof) throw new Error("page not found");
    const R = make({ prof: b.prof, entries: b.entries, overrides: b.overrides, sponsors: b.sponsors, events: b.events, sessions: b.sessions, mine: b.mine, starts: b.starts || [], results: b.results, plinks: b.links });
    // the page's code keeps references to these lists and maps: refill them instead of replacing them
    const plain = v => v && typeof v === "object" && !Array.isArray(v);
    for (const k of Object.keys(R)) {
      const a = R0[k], n = R[k];
      if (Array.isArray(a) && Array.isArray(n)) a.splice(0, a.length, ...n);
      else if (plain(a) && plain(n)) { Object.keys(a).forEach(x => delete a[x]); Object.assign(a, n); }
      else R0[k] = n;
    }
    return R0;
  };

  window.rnxLoad = async function () {
    const slug = slugFromUrl();
    if (!slug) { message("Race Hub", "Open an athlete's page, for example louisdeletraz.app/louis"); return null; }
    let signed = !!sess;
    if (EDIT) {   // the editor: renew the sign-in first; not signed in → sign in, then straight back here
      const t = window.rnxToken ? await window.rnxToken().catch(() => null) : (sess && sess.access_token);
      if (!t) { try { sessionStorage.setItem("rnx_next", location.pathname); } catch (e) {} location.replace((window.RNX_BASE || "/") + "app.html"); return null; }
      H.Authorization = "Bearer " + t; signed = true;
    }
    try {
      // everything in one request (page_bundle); the older step-by-step requests stay as a fallback
      const b = await bundle(slug).catch(() => undefined);
      if (b === null) { message("Page not found", "This Race Hub doesn’t exist."); return null; }
      const [prof] = b ? [b.prof] : await get(`profiles?slug=eq.${encodeURIComponent(slug)}&select=*`);
      if (!prof) { message("Page not found", "This Race Hub doesn’t exist."); return null; }
      // no subscription yet: fans see a short notice; the athlete and their team still open the page (the editor asks them to subscribe)
      const active = b ? b.active : await fetch(C.url + "/rest/v1/rpc/page_active", { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ p: prof.id }) }).then(r => r.ok ? r.json() : true).catch(() => true);
      if (active === false) {
        const mine = signed ? await get(`profile_members?profile_id=eq.${prof.id}&select=role`).catch(() => []) : [];
        if (!mine.length) { message("This page isn’t active yet", `${String(prof.display_name || "This athlete").replace(/[&<>"']/g, "")}’s Race Hub will be online soon.`); return null; }
      }
      if (!prof.published) {
        // only members get here (RLS): show a small preview banner
        const b = document.createElement("div"); b.id = "rnx-preview";
        b.textContent = "Hidden by whatsthelink · only you and your team can see this page";
        b.style.cssText = "position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:9999;background:#FF5A1F;color:#fff;font:600 13px Barlow,system-ui,sans-serif;padding:7px 14px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.4);white-space:nowrap";
        document.addEventListener("DOMContentLoaded", () => document.body.appendChild(b)); if (document.body) document.body.appendChild(b);
      }
      const [entries, plinks, overrides, sponsors] = b ? [b.entries, b.links, b.overrides, b.sponsors] : await Promise.all([
        get(`entries?profile_id=eq.${prof.id}&select=*,series(*),vehicles(*)`),
        get(`page_links?status=eq.approved&or=(team_id.eq.${prof.id},driver_id.eq.${prof.id})&select=team:team_id(slug,display_name,published),driver:driver_id(slug,display_name,published)`).catch(() => []),
        get(`event_overrides?profile_id=eq.${prof.id}&select=*`),
        get(`sponsors?profile_id=eq.${prof.id}&select=*&order=sort`)
      ]);
      const ors = entries.map(e => `and(series_id.eq.${e.series_id},year.eq.${e.year})`);
      ors.push(`owner_profile_id.eq.${prof.id}`);
      const events = b ? b.events : await get(`events?or=(${ors.join(",")})&select=*,venues(*),vehicles(*)&order=start_date`);
      const ids = events.map(e => e.id);
      const [sessions, mine, results, starts] = b ? [b.sessions, b.mine, b.results, b.starts || []] : ids.length ? await Promise.all([
        get(`session_times?event_id=in.(${ids.join(",")})&select=*&order=local_start`),
        get(`profile_session_times?profile_id=eq.${prof.id}&select=*`).catch(() => []),
        get(`results?profile_id=eq.${prof.id}&select=*`).catch(() => []),
        get(`start_times?profile_id=eq.${prof.id}&select=*`).catch(() => [])
      ]) : [[], [], [], []];
      fetch(C.url + "/rest/v1/rpc/track_view", { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ p_slug: slug }) }).catch(() => {});
      const R = make({ prof, entries, overrides, sponsors, events, sessions, mine, results, starts, plinks });
      if (window.rnxEditInit) window.rnxEditInit(R, EDIT);   // editor address: edit controls; fan address: just an "Edit my page" shortcut for the owner
      return R;
    } catch (err) {
      console.error(err);
      message("Can’t load this page", "Please check your connection and try again.");
      return null;
    }
  };

  // Calendar files come from the "ics" function so iPhones open them directly
  const fn = C.url + "/functions/v1/ics";
  window.rnxIcsUrl = (slug, eventId, sessionIds) => `${fn}?p=${encodeURIComponent(slug)}&s=${sessionIds.join(",")}`;
  window.rnxSubUrl = (slug, kind) => fn.replace(/^https:/, "webcal:") + `?p=${encodeURIComponent(slug)}&k=${kind}`;

  const ICONS = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.3H7.4V14h2.8v8z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.6 2.6 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.6 3c.4 2.2 1.7 3.6 3.9 3.8v3.1c-1.4.1-2.7-.3-3.9-1v6.4c0 3.6-2.6 5.7-5.6 5.7A5.5 5.5 0 0 1 5.5 15.5c0-3.4 3-5.9 6.3-5.4v3.2c-1.5-.4-3.1.6-3.1 2.2 0 1.3 1 2.3 2.3 2.3 1.4 0 2.4-.9 2.4-2.7V3z"/></svg>',
    store: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7.5h15l-1.1 12.3a2 2 0 0 1-2 1.7H7.6a2 2 0 0 1-2-1.7z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/></g></svg>',
    website: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></g></svg>'
  };
  ICONS.email = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></g></svg>';
  const NAMES = { instagram: "Instagram", facebook: "Facebook", x: "X", youtube: "YouTube", tiktok: "TikTok", store: "Merch store", website: "Website", email: "Email" };
  window.RNX_SOC = { ICONS, NAMES };   // the fan page card of a connected driver / team uses the same icons
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- page styles: a few complete looks designed by us (dark, light, colourful) + the accent colour ----------
  // Every colour of the page comes from these: background, cards, lines, text, shades over the photo.
  // page: bg / text / muted / dim / line / line2 / tint · cards: panel / panel2 / hover / cbg (inside a card) / ctext / cmuted / cdim / cline / cline2 / ctint
  window.rnxThemes = {
    carbon:  { name: "Carbon",        group: "Classic",  mode: "dark",  cmode: "dark",  bg: "#0d0e11", text: "#f2f2ef", muted: "#9a9ca3", dim: "#6c6f77", line: "#2a2d35", line2: "#3d4049", tint: "#ffffff",
               panel: "#16181d", panel2: "#1c1f25", hover: "#23262d", cbg: "#0d0e11", ctext: "#f2f2ef", cmuted: "#9a9ca3", cdim: "#6c6f77", cline: "#2a2d35", cline2: "#3d4049", ctint: "#ffffff", accent: "#ff9a1f" },
    paddock: { name: "Paddock",       group: "Classic",  mode: "light", cmode: "light", bg: "#f3efe7", text: "#17171a", muted: "#66625a", dim: "#98928a", line: "#e2dbcd", line2: "#cbc2b0", tint: "#1a1a1e",
               panel: "#fbf9f4", panel2: "#f1ece2", hover: "#e9e3d6", cbg: "#f3efe7", ctext: "#17171a", cmuted: "#66625a", cdim: "#98928a", cline: "#e2dbcd", cline2: "#cbc2b0", ctint: "#1a1a1e", accent: "#c8431c" },
    ink:     { name: "Ink",           group: "Contrast", mode: "light", cmode: "dark",  bg: "#f2f1ed", text: "#121316", muted: "#5f5e5a", dim: "#8f8d87", line: "#dcdad3", line2: "#c4c1b8", tint: "#121316",
               panel: "#121316", panel2: "#1c1d21", hover: "#25262b", cbg: "#0b0b0d", ctext: "#f4f3ef", cmuted: "#9d9ca0", cdim: "#6f6e73", cline: "#2a2b30", cline2: "#3c3d43", ctint: "#ffffff", accent: "#ff5a1f" },
  };
  window.rnxAccents = [["White", "#f4f4f2"], ["Black", "#111214"], ["Orange", "#ff7a1a"], ["Yellow", "#ffd21f"], ["Blue", "#1f5eff"], ["Light blue", "#5cc8ff"]];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(",");
  // theme = { id, accent } saved on the profile; null = Carbon with orange (the original look)
  window.rnxThemeVars = function (theme) {
    const id = theme && Object.prototype.hasOwnProperty.call(rnxThemes, theme.id) ? theme.id : "carbon", t = rnxThemes[id];
    const accent = theme && /^#[0-9a-f]{6}$/i.test(theme.accent || "") ? theme.accent : t.accent;
    return {
      "--bg": t.bg, "--panel": t.panel, "--panel2": t.panel2, "--hover": t.hover, "--line": t.line, "--line2": t.line2,
      "--text": t.text, "--muted": t.muted, "--dim": t.dim,
      "--bg-rgb": rgb(t.bg), "--panel-rgb": rgb(t.panel), "--panel2-rgb": rgb(t.panel2), "--text-rgb": rgb(t.text), "--muted-rgb": rgb(t.muted), "--tint": rgb(t.tint),
      "--cbg": t.cbg, "--ctext": t.ctext, "--cmuted": t.cmuted, "--cdim": t.cdim, "--cline": t.cline, "--cline2": t.cline2,
      "--ctint": rgb(t.ctint), "--ctext-rgb": rgb(t.ctext), "--cmuted-rgb": rgb(t.cmuted), "--cbg-rgb": rgb(t.cbg),
      "--accent": accent,
      // on a light page the accent words get a touch darker so they stay readable
      "--accent-ink": t.mode === "light" ? `color-mix(in srgb,${accent} 78%,#000)` : accent,
      "mode": t.mode, "cmode": t.cmode
    };
  };
  window.rnxApplyTheme = function (theme, keep = true, doc = document) {
    const v = rnxThemeVars(theme), root = doc.documentElement;
    Object.entries(v).forEach(([k, x]) => { if (k[0] === "-") root.style.setProperty(k, x); });
    root.dataset.mode = v.mode; root.dataset.cmode = v.cmode;
    doc.querySelector('meta[name="theme-color"]')?.setAttribute("content", v["--bg"]);
    // remembered per page, so the next visit shows the right colours from the first moment
    if (keep) try { localStorage.setItem("rnx_theme:" + (location.pathname.split("/").filter(Boolean)[0] || ""), JSON.stringify(v)); } catch (e) {}
  };

  // Fills the parts of the page that come from the profile (photo, logo, socials, sponsors, filter, legend)
  window.rnxDecorate = function (R) {
    const p = R.profile;
    const pv = new URLSearchParams(location.search).get("style");
    if (pv) { try { rnxApplyTheme(JSON.parse(pv), false); } catch (e) { rnxApplyTheme(p.theme, false); } } else rnxApplyTheme(p.theme);
    const photo = document.getElementById("rnx-photo");
    if (photo) {
      if (p.hero_url || p.photo_url) {
        photo.src = p.hero_url || p.photo_url;
        // framing chosen by the athlete (focal point + zoom)
        const fp = p.photo_pos;
        if (fp && isFinite(fp.x) && isFinite(fp.y)) { photo.style.objectPosition = `${fp.x}% ${fp.y}%`; if (fp.z > 1) { photo.style.transform = `scale(${fp.z})`; photo.style.transformOrigin = `${fp.x}% ${fp.y}%`; } }
      } else photo.style.display = "none";
      if (p.hero_url || p.photo_url) photo.style.display = "";
    }
    const lg = document.getElementById("rnx-logo");
    if (lg && !p.logo_url) lg.hidden = true;
    if (lg && p.logo_url) { lg.src = p.logo_url; lg.alt = p.display_name; lg.hidden = false; lg.classList.toggle("w", p.logo_style === "white"); const ls = +(p.photo_pos && p.photo_pos.lg); if (ls >= .5 && ls <= 2) lg.style.setProperty("--lgs", ls); }
    const href = k => k === "email" ? (p.contact_email && !/[\s<>"]/.test(p.contact_email) ? "mailto:" + p.contact_email : "") : safeUrl(p.socials && p.socials[k]);
    const soc = Object.keys(ICONS).filter(k => href(k));
    document.querySelectorAll(".rnx-socials").forEach(n => {
      const inHero = !!n.closest(".hero");
      const share = inHero ? `<a href="#" role="button" class="soc-share" aria-label="Share this page" title="Share this page"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M6 11.5v7a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-7"/></g></svg></a>` : "";
      n.innerHTML = soc.map(k => `<a href="${esc(href(k))}"${k === "email" ? "" : ' target="_blank" rel="noopener"'} aria-label="${NAMES[k]}" title="${NAMES[k]}">${ICONS[k]}</a>`).join("") + share;
      if (!soc.length && !inHero) n.hidden = true;
    });
    // partners: the first 6 under the header, all of them at the bottom of the page.
    // Every logo gets the same visual weight: wide logos are lower, square ones taller (equal area), all centred in equal slots.
    const spSrc = s => s.logo_url || (s.display === "white" ? (s.logo_white_url || s.logo_original_url) : (s.logo_original_url || s.logo_white_url)) || "";
    const slot = s => {
      const img = `<img class="rnx-sp${s.display === "white" ? " w" : ""}${!s.logo_url && s.display === "white" && !s.logo_white_url ? " to-white" : ""}" src="${esc(spSrc(s))}" alt="${esc(s.name)}" loading="lazy">`;
      return safeUrl(s.link_url) ? `<a class="pt-slot" href="${esc(safeUrl(s.link_url))}" target="_blank" rel="noopener" data-sp="${s.id}">${img}</a>` : `<div class="pt-slot">${img}</div>`;
    };
    const ps = R.sponsors.filter(s => spSrc(s));
    document.querySelectorAll(".partners").forEach(n => {
      const list = n.classList.contains("partners-foot") ? ps : ps.slice(0, 6);
      n.style.display = "";
      if (!list.length) { n.style.display = "none"; return; }
      n.classList.add("pt"); n.style.setProperty("--n", list.length);
      n.innerHTML = `<div class="pt-grid">${list.map(slot).join("")}</div>`;
    });
    // trim any empty edges left in the picture (keeps every logo truly centred) and measure its shape
    document.querySelectorAll(".partners.pt img.rnx-sp").forEach(img => {
      const fit = r => img.style.setProperty("--sr", Math.sqrt(Math.max(.2, Math.min(12, r))).toFixed(3));
      // measured on a separate copy, so the logo on the page is never put at risk
      const probe = new Image(); probe.crossOrigin = "anonymous";
      probe.onload = () => {
        try {
          const w = probe.naturalWidth, h = probe.naturalHeight; if (!w || !h) return;
          const c = document.createElement("canvas"), k = Math.min(1, 600 / Math.max(w, h)); c.width = Math.round(w * k); c.height = Math.round(h * k);
          const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(probe, 0, 0, c.width, c.height);
          const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
          for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { const n = i >> 2, px = n % c.width, py = (n / c.width) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
          if (x1 < x0) return fit(w / h);
          const tw = x1 - x0 + 1, th = y1 - y0 + 1;
          if (tw < c.width - 2 || th < c.height - 2) { const t = document.createElement("canvas"); t.width = tw; t.height = th; t.getContext("2d").drawImage(c, x0, y0, tw, th, 0, 0, tw, th); img.src = t.toDataURL("image/png"); }
          fit(tw / th);
        } catch (e) { fit(w0()); }
      };
      const w0 = () => (img.naturalWidth && img.naturalHeight) ? img.naturalWidth / img.naturalHeight : 3;
      probe.onerror = () => { if (img.complete) fit(w0()); else img.addEventListener("load", () => fit(w0()), { once: true }); };
      probe.src = img.getAttribute("src");
    });
    if (!window.__rnxSpClick) { window.__rnxSpClick = 1; document.addEventListener("click", e => {
      const a = e.target.closest("a[data-sp]"); if (!a) return;
      fetch(window.RNX_CONFIG.url + "/rest/v1/rpc/track_sponsor_click", { method: "POST", keepalive: true, headers: { apikey: window.RNX_CONFIG.key, Authorization: "Bearer " + window.RNX_CONFIG.key, "Content-Type": "application/json" }, body: JSON.stringify({ p_sponsor: a.dataset.sp }) }).catch(() => {});
    }); }
    const menu = document.getElementById("ff-menu");
    if (menu) menu.querySelectorAll('li[data-f]:not([data-f="all"])').forEach(li => li.remove());
    if (menu) menu.insertAdjacentHTML("beforeend", R.series.map(s => `<li role="option" tabindex="-1" data-f="${s.slug}" aria-selected="false"><span class="ff-logo">${R.logo[s.slug] ? `<img src="${esc(R.logo[s.slug])}" alt="">` : `<i class="ff-dot" style="background:${R.color[s.slug]}"></i>`}</span><span class="ff-name" data-i18n="n_${s.slug}"></span></li>`).join(""));
    const leg = document.getElementById("rnx-legend");
    if (leg) leg.innerHTML = R.series.map(s => `<span><i style="background:${R.color[s.slug]}"></i>${esc(s.name)}</span>`).join("");
    document.getElementById("rnx-pt-css")?.remove();
    const extra = document.createElement("style"); extra.id = "rnx-pt-css";
    extra.textContent = `.partners.pt{display:block;padding:8px 12px}.partners.pt .pt-grid{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;row-gap:6px}.partners.pt .pt-slot{flex:0 0 calc(100% / min(var(--n),3));display:flex;align-items:center;justify-content:center;height:42px;min-width:0;padding:1px 8px;border-radius:8px;box-sizing:border-box}.partners.pt .pt-slot img.rnx-sp{display:block;width:auto;height:clamp(16px,calc(38px / var(--sr,2)),40px);max-height:40px;max-width:100%;object-fit:contain;opacity:.88;transition:opacity .15s}.partners.pt a.pt-slot:hover img.rnx-sp{opacity:1}.partners.pt a.pt-slot:focus-visible{outline:2px solid var(--lm,#FF5A1F);outline-offset:1px}@media (min-width:700px){.partners.pt{padding:14px 12px}.partners.pt .pt-slot{flex-basis:calc(100% / min(var(--n),6));height:60px;padding:4px 14px}.partners.pt .pt-slot img.rnx-sp{height:clamp(16px,calc(40px / var(--sr,2)),46px)}}.partners img.to-white{filter:brightness(0) invert(1)}.ff-dot{display:block;width:12px;height:12px;border-radius:50%;margin:auto}.ev-logo-txt{display:block;max-width:64px;margin-top:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 12px 'Barlow Condensed',sans-serif;letter-spacing:.08em;color:var(--c,#a9abb2)}.ev.ev2 .ev-logo{max-width:64px}.ff-logo{overflow:hidden}.ff-logo img{max-width:100%;max-height:100%}`;
    document.head.appendChild(extra);
  };
})();
