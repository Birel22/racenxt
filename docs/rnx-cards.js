// whatsthelink share cards: Instagram Story images (1080x1920) drawn in the browser.
// rnxCards.draw(canvas, kind, data, opts) with kind = "week" | "weekend" | "day".
// data: { name, series, event, venue, country, start, end, today, sessions:[{date,time,utc,label,type}] }
// opts: { photo, logo (athlete), seriesLogo, logos:[partner images], frame:{fx,fy,z}, focal:{x,y}, tz2:{city,zone},
//         layout:{subject,face,calm} (AI), show:{logo:bool, sponsors:bool, sched:"all"|"qr"|"r"}, ghost }
// Rules: the athlete's logo sits high at the top, partner logos always sit at the bottom, everything else goes
// where the athlete's face isn't (AI). Panels are frosted glass made from the photo itself, so they blend in.
(function () {
  const W = 1080, H = 1920, HEAD = 186, BAND_BOTTOM = 1668, SB = 118;
  // bottom, from the bottom up: partner logos (if any) → the place for Instagram's link sticker → the card's content
  const hasBand = o => want(o).sponsors && (o.logos || []).some(l => l && l.naturalWidth);
  const linkY = o => hasBand(o) ? BAND_BOTTOM - SB - 150 : BAND_BOTTOM - 112;   // the line just above the sticker
  const contentBottom = o => linkY(o) - 52;
  const TXT = "#ffffff", SOFT = "rgba(255,255,255,.78)", MUT = "rgba(255,255,255,.58)", OR = "#FF5A1F", BG = "#0b0c0f";
  const FH = '"Barlow Condensed", "Roboto Condensed", "Arial Narrow", sans-serif';
  const FB = 'Barlow, Inter, system-ui, sans-serif';
  const hf = (w, s, it) => `${it ? "italic " : ""}${w} ${s}px ${FH}`;
  const bf = (w, s) => `${w} ${s}px ${FB}`;

  // ---------- dates and times ----------
  const dt = s => new Date(s + "T12:00:00Z");
  const fmt = (d, o) => d.toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
  function dateRange(a, b) {
    const A = dt(a), B = dt(b || a), mon = d => fmt(d, { month: "short" }).toUpperCase();
    if (a === (b || a)) return `${A.getUTCDate()} ${mon(A)}`;
    if (A.getUTCMonth() === B.getUTCMonth()) return `${A.getUTCDate()}–${B.getUTCDate()} ${mon(A)}`;
    return `${A.getUTCDate()} ${mon(A)} – ${B.getUTCDate()} ${mon(B)}`;
  }
  const wd = d => fmt(dt(d), { weekday: "short" }).toUpperCase();
  const dm = d => `${dt(d).getUTCDate()} ${fmt(dt(d), { month: "short" }).toUpperCase()}`;
  const isRace = s => s.type === "race" || s.type === "power_stage" || (!s.type && /\brace\b|course|feature|sprint/i.test(s.label || ""));
  const isQuali = s => s.type === "qualifying" || s.type === "stage" || /quali|hyperpole|pole/i.test(s.label || "");
  function t2(s, zone) {
    if (!zone || !s.utc) return "";
    const d = new Date(s.utc);
    const hm = d.toLocaleTimeString("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false });
    const ymd = d.toLocaleDateString("en-CA", { timeZone: zone });
    return ymd === s.date ? hm : `${d.toLocaleDateString("en-GB", { timeZone: zone, weekday: "short" }).toUpperCase()} ${hm}`;
  }

  // time zone name as people use it: ET, PT, CET/CEST, BST, JST, AEDT… (summer time handled); offset only as a last resort
  const ZN = [
    [/^America\/(New_York|Detroit|Toronto|Indiana\/|Kentucky\/|Nassau|Montreal)/, "ET"], [/^America\/(Chicago|Winnipeg|Indiana\/(Knox|Tell_City)|Menominee|North_Dakota)/, "CT"],
    [/^America\/(Denver|Edmonton|Boise)/, "MT"], [/^America\/Phoenix/, "MST"], [/^America\/(Los_Angeles|Vancouver|Tijuana)/, "PT"], [/^America\/(Anchorage|Juneau)/, "AKT"], [/^Pacific\/Honolulu/, "HST"],
    [/^America\/(Halifax|Puerto_Rico)/, "AT"], [/^America\/Mexico_City|^America\/Monterrey|^America\/Merida/, "CST"], [/^America\/Sao_Paulo/, "BRT"], [/^America\/Argentina\//, "ART"], [/^America\/Santiago/, ["CLT", "CLST"]],
    [/^America\/Bogota/, "COT"], [/^America\/Lima/, "PET"], [/^America\/Caracas/, "VET"],
    [/^Europe\/London/, ["GMT", "BST"]], [/^Europe\/Dublin/, ["GMT", "IST"]], [/^(Europe\/Lisbon|Atlantic\/(Madeira|Canary))/, ["WET", "WEST"]],
    [/^Europe\/(Paris|Madrid|Berlin|Rome|Zurich|Monaco|Brussels|Amsterdam|Vienna|Prague|Budapest|Warsaw|Stockholm|Oslo|Copenhagen|Luxembourg|Belgrade|Zagreb|Ljubljana|Bratislava|Malta|Andorra|San_Marino|Vatican|Gibraltar|Vaduz|Busingen|Tirane|Sarajevo|Skopje|Podgorica)|^Africa\/(Ceuta|Tunis|Algiers)/, ["CET", "CEST"]],
    [/^Europe\/(Athens|Helsinki|Kyiv|Kiev|Bucharest|Sofia|Riga|Tallinn|Vilnius|Chisinau)|^Asia\/(Nicosia|Beirut)|^Africa\/Cairo/, ["EET", "EEST"]],
    [/^Europe\/Istanbul/, "TRT"], [/^Europe\/Moscow/, "MSK"], [/^Asia\/(Dubai|Muscat)/, "GST"], [/^Asia\/(Qatar|Bahrain|Riyadh|Kuwait|Aden|Baghdad)/, "AST"], [/^Asia\/(Jerusalem|Tel_Aviv)/, ["IST", "IDT"]],
    [/^Asia\/(Kolkata|Calcutta)/, "IST"], [/^Asia\/Karachi/, "PKT"], [/^Asia\/Singapore/, "SGT"], [/^Asia\/Kuala_Lumpur/, "MYT"], [/^Asia\/(Bangkok|Ho_Chi_Minh|Saigon|Phnom_Penh|Vientiane)/, "ICT"],
    [/^Asia\/Jakarta/, "WIB"], [/^Asia\/Makassar/, "WITA"], [/^Asia\/Manila/, "PHT"], [/^Asia\/Hong_Kong/, "HKT"], [/^Asia\/(Shanghai|Macau|Taipei)/, "CST"], [/^Asia\/Seoul/, "KST"], [/^Asia\/Tokyo/, "JST"],
    [/^Australia\/(Sydney|Melbourne|Hobart|Canberra)/, ["AEST", "AEDT"]], [/^Australia\/Brisbane/, "AEST"], [/^Australia\/Adelaide/, ["ACST", "ACDT"]], [/^Australia\/Darwin/, "ACST"], [/^Australia\/Perth/, "AWST"],
    [/^Pacific\/Auckland/, ["NZST", "NZDT"]], [/^Africa\/Johannesburg/, "SAST"], [/^Africa\/(Lagos|Kinshasa|Luanda)/, "WAT"], [/^Africa\/(Nairobi|Addis_Ababa|Dar_es_Salaam|Kampala)/, "EAT"],
    [/^(UTC|Etc\/UTC|Etc\/GMT)$/, "UTC"]
  ];
  function offMin(zone, d) {   // minutes ahead of UTC at that moment
    try { const v = (new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(d).find(x => x.type === "timeZoneName") || {}).value || "GMT";
      const m = v.match(/GMT([+-])(\d{1,2})(?::(\d\d))?/); return m ? (m[1] === "-" ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0)) : 0; } catch (e) { return 0; }
  }
  function zab(zone, utc) {
    if (!zone) return "";
    const d = utc ? new Date(utc) : new Date();
    const hit = ZN.find(([re]) => re.test(zone));
    if (hit) {
      if (!Array.isArray(hit[1])) return hit[1];
      const y = d.getUTCFullYear(), jan = offMin(zone, new Date(Date.UTC(y, 0, 15))), jul = offMin(zone, new Date(Date.UTC(y, 6, 15)));
      return offMin(zone, d) > Math.min(jan, jul) ? hit[1][1] : hit[1][0];
    }
    let a = ""; try { a = (new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "short" }).formatToParts(d).find(x => x.type === "timeZoneName") || {}).value || ""; } catch (e) {}
    return (a || "GMT").replace(/^UTC/, "GMT").toUpperCase();
  }
  // ---------- drawing helpers ----------
  function txt(ctx, s, x, y, font, color, align = "left", sp = 0) {
    ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = "alphabetic";
    if (!sp) { ctx.textAlign = align; ctx.fillText(s, x, y); return ctx.measureText(s).width; }
    ctx.textAlign = "left";
    const ws = [...s].map(c => ctx.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
    let cx = align === "center" ? x - tw / 2 : align === "right" ? x - tw : x;
    [...s].forEach((c, i) => { ctx.fillText(c, cx, y); cx += ws[i] + sp; }); return tw;
  }
  function width(ctx, s, font, sp = 0) { ctx.font = font; return sp ? [...s].reduce((a, c) => a + ctx.measureText(c).width, 0) + sp * Math.max(0, s.length - 1) : ctx.measureText(s).width; }
  function clip(ctx, s, font, maxW) { ctx.font = font; if (ctx.measureText(s).width <= maxW) return s; while (s.length > 1 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1); return s.trimEnd() + "…"; }
  function lines2(ctx, s, mk, size, maxW, min) {
    for (let z = size; z >= min; z -= 4) {
      if (width(ctx, s, mk(z)) <= maxW) return { z, lines: [s] };
      const w = s.split(" "); let best = null;
      for (let j = 1; j < w.length; j++) { const a = w.slice(0, j).join(" "), b = w.slice(j).join(" "), m = Math.max(width(ctx, a, mk(z)), width(ctx, b, mk(z))); if (!best || m < best.m) best = { a, b, m }; }
      if (best && best.m <= maxW) return { z, lines: [best.a, best.b] };
    }
    return { z: min, lines: [clip(ctx, s, mk(min), maxW)] };
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  function grad(ctx, y0, y1, a0, a1) {   // smooth vertical shade between two opacities
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    for (let i = 0; i <= 12; i++) { const k = i / 12, s = k * k * (3 - 2 * k); g.addColorStop(k, `rgba(8,9,12,${(a0 + (a1 - a0) * s).toFixed(3)})`); }
    return g;
  }
  function geo(img, focal, frame) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * ((frame && frame.z) || 1);
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    const fx = frame && frame.fx != null ? frame.fx : focal ? focal.x : .5, fy = frame && frame.fy != null ? frame.fy : focal ? focal.y : .3;
    return { iw, ih, x: -(iw - W) * fx, y: -(ih - H) * fy };
  }
  function photo(ctx, img, focal, frame) {
    ctx.fillStyle = "#16171c"; ctx.fillRect(0, 0, W, H);
    if (!img || !img.naturalWidth) return;
    const g = geo(img, focal, frame);
    ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, g.x, g.y, g.iw, g.ih);
  }
  function drawLogo(ctx, img, x, y, maxW, maxH, align = "left", alpha = 1) {
    if (!img || !img.naturalWidth) return 0;
    let h = maxH, w = img.naturalWidth * h / img.naturalHeight;
    if (w > maxW) { w = maxW; h = img.naturalHeight * w / img.naturalWidth; }
    const lx = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
    ctx.globalAlpha = alpha; ctx.drawImage(img, lx, y - h / 2, w, h); ctx.globalAlpha = 1; return w;
  }
  // frosted glass: a blurred copy of what's behind (made by shrinking and enlarging the card), lightly tinted
  let blurSrc = null;
  function snapshot(ctx) {   // a soft blurred copy of the card so far: shrink in steps, then enlarge in steps
    const step = (src, w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext("2d"); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height); return c; };
    let c = step(ctx.canvas, W / 4, H / 4); c = step(c, W / 10, H / 10); c = step(c, W / 24, H / 24);
    c = step(c, W / 10, H / 10); c = step(c, W / 4, H / 4);
    blurSrc = c;
  }
  function glass(ctx, x, y, w, h, r = 30) {
    ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
    if (blurSrc) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.drawImage(blurSrc, 0, 0, W, H); }
    ctx.fillStyle = "rgba(12,13,17,.34)"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(255,255,255,.05)"; ctx.fillRect(x, y, w, h);
    ctx.restore();
    rr(ctx, x + .75, y + .75, w - 1.5, h - 1.5, r); ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function hair(ctx, x0, x1, y) { ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fillRect(x0, y, x1 - x0, 1.5); }
  function the(ctx, xRight, yMid, size, alpha = .7) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.textBaseline = "middle"; ctx.textAlign = "left";
    ctx.font = bf(500, size); const wb = ctx.measureText("[").width;
    ctx.font = bf(600, size); const wt = ctx.measureText("the").width;
    let x = xRight - (wb * 2 + wt - 4);
    ctx.font = bf(500, size); ctx.fillStyle = OR; ctx.fillText("[", x, yMid); x += wb - 2;
    ctx.font = bf(600, size); ctx.fillStyle = TXT; ctx.fillText("the", x, yMid); x += wt - 2;
    ctx.font = bf(500, size); ctx.fillStyle = OR; ctx.fillText("]", x, yMid); ctx.restore();
  }

  // ---------- AI layout ----------
  function aim(o) {
    const L = o.layout, img = o.photo;
    if (!L || !L.subject || !img || !img.naturalWidth) return null;
    const fr = o.frame || {};
    if (fr.fx == null) {   // not framed by hand: centre on the athlete (face first)
      const g0 = geo(img, null, { z: fr.z || 1, fx: .5, fy: .5 }), src = L.face || L.subject;
      const cx = (src[0] + src[2]) / 2, cy = (src[1] + src[3]) / 2;
      o.focal = { x: g0.iw > W ? Math.min(1, Math.max(0, (cx * g0.iw - W / 2) / (g0.iw - W))) : .5,
                  y: g0.ih > H ? Math.min(1, Math.max(0, (cy * g0.ih - H * .34) / (g0.ih - H))) : .5 };
    }
    const g = geo(img, o.focal, o.frame), f = L.face || [L.subject[0], L.subject[1], L.subject[2], L.subject[1] + (L.subject[3] - L.subject[1]) * .3];
    return { top: g.y + f[1] * g.ih, bottom: g.y + f[3] * g.ih };
  }
  // text block under the logo (top) or above the partners (bottom): whichever keeps the face clear
  function place(o, hBlock, bottomEdge) {
    const face = aim(o); if (!face) return "bottom";
    const overB = Math.max(0, face.bottom + 30 - (bottomEdge - hBlock)), overT = Math.max(0, HEAD + 90 + hBlock + 30 - face.top);
    if (!overB) return "bottom"; if (!overT) return "top";
    return overT < overB ? "top" : "bottom";
  }

  // ---------- shared pieces ----------
  // which sessions a card shows: all, quali + races, races, or the ones picked by hand (o.custom: keys, see skey)
  const skey = s => `${s.date}|${s.time}|${s.label || ""}`;
  function pick(d, o) {
    const all = d.sessions || [], m = want(o).sched;
    if (m === "custom" && Array.isArray(o.custom)) return all.filter(s => o.custom.includes(skey(s)));
    return all.filter(s => m === "r" ? isRace(s) : m === "qr" ? (isRace(s) || isQuali(s)) : true);
  }
  const want = o => ({ logo: !o.show || o.show.logo !== false, sponsors: !o.show || o.show.sponsors !== false, sched: (o.show && o.show.sched) || "all" });
  function partnerBand(ctx, o) {   // always at the bottom, just above "tap the link"
    const ls = (o.logos || []).filter(l => l && l.naturalWidth).slice(0, 5);
    if (!want(o).sponsors || !ls.length) return 0;
    const x = 50, w = W - 100, y = BAND_BOTTOM - SB;
    glass(ctx, x, y, w, SB, 26);
    const cell = (w - 40) / ls.length, cy = y + SB / 2;
    ls.forEach((l, i) => { const ar = l.naturalWidth / l.naturalHeight; drawLogo(ctx, l, x + 20 + cell * i + cell / 2, cy, Math.min(cell - 50, 230), ar < 1.6 ? 60 : ar > 4 ? 42 : 52, "center", .96); });
    return SB + 18;
  }
  function header(ctx, d, o, label, live) {
    const g = ctx.createLinearGradient(0, 0, 0, HEAD + 220); g.addColorStop(0, "rgba(0,0,0,.42)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HEAD + 220);
    if (want(o).logo && !drawLogo(ctx, o.logo, 72, HEAD, 300, 62)) txt(ctx, (d.name || "").toUpperCase(), 72, HEAD + 14, hf(700, 38), TXT, "left", 2);
  }
  function cta(ctx, s, o) {
    s = "ALL THE RACE INFO";   // one general line: the athlete's link sticker goes right under it
    const y = linkY(o), w = width(ctx, s, hf(600, 27), 4);
    txt(ctx, s, W / 2 - 14, y, hf(600, 27), "rgba(255,255,255,.9)", "center", 4);
    const ax = W / 2 + w / 2 + 4, ay = y - 10;
    ctx.strokeStyle = OR; ctx.lineWidth = 3.5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(ax - 8, ay - 5); ctx.lineTo(ax, ay + 3); ctx.lineTo(ax + 8, ay - 5); ctx.stroke();
    if (o.ghost) {   // only in the app's preview: where the link sticker goes
      ctx.save(); ctx.setLineDash([12, 10]); ctx.lineWidth = 2.5; ctx.strokeStyle = "rgba(255,255,255,.4)";
      rr(ctx, W / 2 - 230, y + 24, 460, 70, 18); ctx.stroke(); ctx.restore();
      txt(ctx, "Paste your link sticker here", W / 2, y + 68, bf(600, 24), "rgba(255,255,255,.6)", "center");
    }
  }
  // championship logo (or name), race name, place + dates, drawn downwards from `top`; returns its height
  function titleBlock(ctx, d, o, top, size, dry) {
    const mk = z => hf(800, z, true);
    const t = lines2(ctx, (d.event || "").toUpperCase(), mk, size, 940, Math.round(size * .62));
    const lh = t.z * .92, h = 62 + 26 + t.z * .74 + (t.lines.length - 1) * lh + 22 + 30;
    if (dry) return h;
    if (!drawLogo(ctx, o.seriesLogo, 72, top + 28, 240, 54)) txt(ctx, (d.series || "").toUpperCase(), 72, top + 40, hf(700, 28), OR, "left", 3);
    let y = top + 62 + 26 + t.z * .74;
    t.lines.forEach((l, i) => txt(ctx, l, 68, y + i * lh, mk(t.z), TXT));
    y += (t.lines.length - 1) * lh + 22 + 30;
    const meta = [d.venue, dateRange(d.start, d.end)].filter(Boolean).join("   ·   ").toUpperCase();
    txt(ctx, clip(ctx, meta, bf(600, 28), 930), 72, y, bf(600, 28), SOFT, "left", 1);
    return h;
  }
  // lighter shade behind the text only (top or bottom), so the photo stays bright
  function shade(ctx, mode, edge) {
    if (mode === "bottom") { ctx.fillStyle = grad(ctx, edge - 420, edge + 260, 0, .62); ctx.fillRect(0, edge - 420, W, H - edge + 420); }
    else { ctx.fillStyle = grad(ctx, 0, edge + 360, .58, 0); ctx.fillRect(0, 0, W, edge + 360); }
    // the partner band and the link line always sit on a soft shade at the bottom
    ctx.fillStyle = grad(ctx, BAND_BOTTOM - 640, H, 0, .5); ctx.fillRect(0, BAND_BOTTOM - 640, W, H - BAND_BOTTOM + 640);
  }
  // lay out: compute heights, choose top/bottom, draw photo + shade, snapshot for the glass, then the text
  function frame(ctx, d, o, label, live, blockH, gapToBand) {
    const cb = contentBottom(o);
    const mode = place(o, blockH, cb);
    photo(ctx, o.photo, o.focal, o.frame);
    const top = mode === "bottom" ? cb - blockH : HEAD + 90;
    shade(ctx, mode, mode === "bottom" ? top : top + blockH);
    snapshot(ctx);
    header(ctx, d, o, label, live);
    partnerBand(ctx, o);
    return top;
  }

  // ---------- A: race week ----------
  // more than 3 sessions on Race week: one column per day, times stacked inside
  function weekCols(ctx, d, o, ss) {
    const tz2 = o.tz2 ? o.tz2.zone : "";
    const byDay = l => { const m = new Map(); l.forEach(s => { if (!m.has(s.date)) m.set(s.date, []); m.get(s.date).push(s); }); return [...m.entries()].slice(-5); };
    const th = titleBlock(ctx, d, o, 0, 120, true);
    const room = contentBottom(o) - (HEAD + 90) - th - 36 - 220;   // leave some photo visible
    const HDR = 84; let eh = tz2 ? 124 : 96;
    const need = l => HDR + Math.max(1, ...byDay(l).map(x => x[1].length)) * eh + 10;
    let list = ss.slice();
    if (need(list) > room) eh = tz2 ? 108 : 82;
    if (need(list) > room && want(o).sched === "all") list = list.filter(s => isRace(s) || isQuali(s));
    while (list.length > 1 && need(list) > room) { const k = list.findIndex(s => !isRace(s)); list.splice(k >= 0 ? k : 0, 1); }
    const cols = byDay(list), n = cols.length, tileH = need(list), blockH = th + 36 + tileH;
    const top = frame(ctx, d, o, "RACE WEEK", false, blockH);
    titleBlock(ctx, d, o, top, 120);
    const py = top + th + 36, px = 50, pw = W - 100, gap = 14, tw = (pw - gap * (n - 1)) / n;
    const tf = hf(800, eh >= 96 ? 50 : 44, true), lf = bf(600, n >= 5 ? 20 : 22);
    cols.forEach(([date, items], i) => {
      const x = px + i * (tw + gap);
      glass(ctx, x, py, tw, tileH, 24);
      txt(ctx, wd(date), x + 26, py + 50, hf(800, 32, true), TXT);
      txt(ctx, dm(date), x + tw - 22, py + 48, hf(600, n >= 5 ? 19 : 22), MUT, "right", 1.5);
      hair(ctx, x + 22, x + tw - 22, py + HDR - 12);
      items.forEach((s, j) => {
        const y = py + HDR + j * eh, race = isRace(s);
        if (race) { rr(ctx, x + 14, y + 6, 4, eh - 18, 2); ctx.fillStyle = OR; ctx.fill(); }
        txt(ctx, s.time, x + 26, y + 46, tf, race ? OR : TXT);
        if (n <= 3) txt(ctx, zab(d.tz, s.utc), x + 34 + width(ctx, s.time, tf), y + 40, hf(600, 20), MUT, "left", 2);
        txt(ctx, clip(ctx, (s.label || "").toUpperCase(), lf, tw - 44), x + 27, y + 76, lf, race ? TXT : SOFT, "left", .5);
        if (tz2) txt(ctx, clip(ctx, `${t2(s, tz2)} ${zab(tz2, s.utc)}`, hf(600, 21), tw - 44), x + 27, y + 104, hf(600, 21), MUT, "left", 1.5);
      });
    });
    cta(ctx, "LIVE STREAM & FULL SCHEDULE", o);
  }
  function week(ctx, d, o) {
    const sel = pick(d, o);
    if (sel.length > 3) return weekCols(ctx, d, o, sel);
    const races = sel, n = races.length;
    const tileH = n ? (o.tz2 ? 196 : 166) : 140, th = titleBlock(ctx, d, o, 0, 120, true);
    const blockH = th + 36 + tileH;
    const top = frame(ctx, d, o, "RACE WEEK", false, blockH);
    titleBlock(ctx, d, o, top, 120);
    const py = top + th + 36, px = 50, pw = W - 100, gap = 16, tw = n ? (pw - gap * (n - 1)) / n : pw;
    if (!n) {
      glass(ctx, px, py, pw, tileH, 26);
      txt(ctx, "RACE WEEKEND", px + 34, py + 50, hf(700, 26), OR, "left", 3);
      txt(ctx, d.end && d.end !== d.start ? `${wd(d.start)} ${dm(d.start)} – ${wd(d.end)} ${dm(d.end)}` : `${wd(d.start)} ${dm(d.start)}`, px + 32, py + 112, hf(800, 54, true), TXT);
    }
    races.forEach((s, i) => {
      const x = px + i * (tw + gap), big = n === 1 ? 96 : n === 2 ? 88 : 72;
      glass(ctx, x, py, tw, tileH, 26);
      rr(ctx, x + 22, py + 26, 4, tileH - 52, 2); ctx.fillStyle = OR; ctx.fill();
      txt(ctx, clip(ctx, n === 1 && isRace(s) && want(o).sched !== "custom" ? "RACE" : (s.label || "RACE").toUpperCase(), hf(700, 26), tw - 190), x + 44, py + 48, hf(700, 26), OR, "left", 2.5);
      txt(ctx, `${wd(s.date)} ${dm(s.date)}`, x + tw - 26, py + 48, hf(600, 26), SOFT, "right", 1.5);
      txt(ctx, s.time, x + 40, py + 134, hf(800, big, true), TXT);
      txt(ctx, zab(d.tz, s.utc), x + 50 + width(ctx, s.time, hf(800, big, true)), py + 124, hf(600, 24), MUT, "left", 2);
      if (o.tz2) txt(ctx, clip(ctx, `${t2(s, o.tz2.zone)}  ${zab(o.tz2.zone, s.utc)}`, hf(600, 26), tw - 70), x + 44, py + tileH - 24, hf(600, 26), SOFT, "left", 2);
    });
    cta(ctx, "LIVE STREAM & FULL SCHEDULE", o);
  }

  // ---------- B: this weekend ----------
  function weekend(ctx, d, o) {
    const sched = want(o).sched;
    let ss = pick(d, o);
    const days = list => [...new Set(list.map(s => s.date))];
    const HH = 64, HD = 16;
    const need = (list, rh) => HH + list.length * rh + days(list).length * HD + 14;
    const th = titleBlock(ctx, d, o, 0, 100, true);
    const room = contentBottom(o) - (HEAD + 90) - th - 30 - 260;   // leave some photo visible
    let rh = 66;
    if (need(ss, rh) > room) rh = 58;
    if (need(ss, rh) > room && sched === "all") ss = ss.filter(s => isRace(s) || isQuali(s));
    while (ss.length > 1 && need(ss, rh) > room) { const k = ss.findIndex(s => !isRace(s)); ss.splice(k >= 0 ? k : 0, 1); }
    const ph = ss.length ? need(ss, rh) : 170, blockH = th + 30 + ph;
    const top = frame(ctx, d, o, "THIS WEEKEND", false, blockH);
    titleBlock(ctx, d, o, top, 100);
    const px = 50, pw = W - 100, py = top + th + 30;
    glass(ctx, px, py, pw, ph, 28);
    const cD = px + 34, cT = px + 176, cN = px + 322, cZ = px + pw - 34;
    txt(ctx, "SCHEDULE", cD, py + 44, hf(700, 24), OR, "left", 3);
    const s0 = ss[0] || {};
    txt(ctx, zab(d.tz, s0.utc), cT, py + 44, hf(600, 22), MUT, "left", 2);
    if (o.tz2) txt(ctx, zab(o.tz2.zone, s0.utc), cZ, py + 44, hf(600, 22), MUT, "right", 2);
    if (!ss.length) {
      txt(ctx, d.end && d.end !== d.start ? `${wd(d.start)} ${dm(d.start)} – ${wd(d.end)} ${dm(d.end)}` : `${wd(d.start)} ${dm(d.start)}`, cD, py + 112, hf(800, 50, true), TXT);
      txt(ctx, "Times coming soon", cD, py + 150, bf(600, 26), SOFT);
    }
    let y = py + HH, cur = null;
    ss.forEach(s => {
      if (s.date !== cur) {
        if (cur) hair(ctx, px + 34, px + pw - 34, y + HD / 2 - 1);
        y += HD; cur = s.date;
        txt(ctx, wd(s.date), cD, y + rh * .6, hf(800, 34, true), TXT);
        txt(ctx, dm(s.date), cD, y + rh * .6 + 26, hf(600, 20), MUT, "left", 1.5);
      }
      const race = isRace(s), cy = y + rh * .6;
      if (race) { rr(ctx, cT - 18, y + 5, cZ + 14 - (cT - 18), rh - 10, 14); ctx.fillStyle = "rgba(255,90,31,.20)"; ctx.fill(); }
      txt(ctx, s.time, cT, cy + 2, hf(800, 40, true), race ? OR : TXT);
      const v = o.tz2 ? t2(s, o.tz2.zone) : "";
      txt(ctx, clip(ctx, s.label || "", bf(600, 28), (v ? cZ - 130 : cZ) - cN - 10), cN, cy, bf(600, 28), race ? TXT : SOFT);
      if (v) txt(ctx, v, cZ, cy, hf(600, 28), SOFT, "right", 1);
      y += rh;
    });
    cta(ctx, "WHERE TO WATCH & LIVE TIMING", o);
  }

  // ---------- C: race day ----------
  function day(ctx, d, o) {
    const races = want(o).sched === "all" || want(o).sched === "qr" ? (d.sessions || []).filter(isRace) : pick(d, o);
    const chosen = o.session && (d.sessions || []).find(x => skey(x) === o.session);
    const s = chosen || races.find(x => x.date === d.today) || races.find(x => x.date >= (d.today || "")) || races[0];
    const TZ = 240;
    const blockH = 62 + 30 + 40 + (s ? TZ * .74 + 30 : 110) + 56 + (o.tz2 && s ? 46 : 0);
    const top = frame(ctx, d, o, "RACE DAY", true, blockH);
    let y = top;
    if (!drawLogo(ctx, o.seriesLogo, 72, y + 28, 240, 54)) txt(ctx, (d.series || "").toUpperCase(), 72, y + 40, hf(700, 28), SOFT, "left", 3);
    y += 62 + 30 + 10;
    const head = s && !isRace(s) ? (s.label || "SESSION").toUpperCase() : "LIGHTS OUT";   // a practice or qualifying picked by hand gets its own name
    txt(ctx, clip(ctx, s ? `${head}  ·  ${zab(d.tz, s.utc)}` : head, hf(700, 28), 900), 74, y, hf(700, 28), OR, "left", 4);
    y += 30;
    if (s) { y += TZ * .74; txt(ctx, s.time, 56, y, hf(800, TZ, true), TXT); y += 30; }
    else { y += 90; txt(ctx, dateRange(d.start, d.end), 64, y, hf(800, 110, true), TXT); y += 20; }
    y += 30;
    const line = [races.length > 1 && s && isRace(s) ? (s.label || "").toUpperCase() : "", (d.event || "").toUpperCase()].filter(Boolean).join("  ·  ");
    txt(ctx, clip(ctx, line, hf(800, 42, true), 940), 72, y, hf(800, 42, true), TXT, "left", 1);
    if (o.tz2 && s) txt(ctx, `${t2(s, o.tz2.zone)}  ${zab(o.tz2.zone, s.utc)}`, 74, y + 46, hf(600, 28), SOFT, "left", 2.5);
    cta(ctx, "WATCH LIVE", o);
  }

  // ---------- D: schedule only, no background (a PNG sticker to lay on your own photo, like Strava's stats) ----------
  // o.ink: "light" (white text with a soft shadow, for most photos) or "dark" (black text, for bright photos)
  function clear(canvas, d, o) {
    const dark = o.ink === "dark", INK = dark ? "#111214" : "#ffffff", SOFT2 = dark ? "rgba(17,18,20,.72)" : "rgba(255,255,255,.82)", ACC = dark ? "#e2480f" : OR;
    const ss = pick(d, o);
    const tmp = document.createElement("canvas").getContext("2d");
    const mk = z => hf(800, z, true);
    const t = lines2(tmp, (d.event || "").toUpperCase(), mk, 104, 960, 60);
    const P = 60, RH = 64, DH = 58, tz2 = o.tz2 ? o.tz2.zone : "";
    const days = [...new Set(ss.map(x => x.date))];
    const titleH = 44 + t.z * .82 + (t.lines.length - 1) * t.z * .92 + 50;
    const schedH = ss.length ? 30 + days.length * DH + ss.length * RH + (days.length - 1) * 14 : 70;
    const H2 = Math.round(P + titleH + schedH + 74 + P);
    canvas.width = W; canvas.height = H2;
    const ctx = canvas.getContext("2d"); ctx.clearRect(0, 0, W, H2);
    // a soft shadow keeps white text readable on any photo; none for black text
    if (!dark) { ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 2; }
    let y = P + 30;
    txt(ctx, (d.series || "").toUpperCase(), P + 4, y, hf(700, 30), ACC, "left", 5);
    y += 14 + t.z * .82;
    t.lines.forEach((l, i) => txt(ctx, l, P, y + i * t.z * .92, mk(t.z), INK));
    y += (t.lines.length - 1) * t.z * .92 + 50;
    const meta = [d.venue, dateRange(d.start, d.end)].filter(Boolean).join("   ·   ").toUpperCase();
    txt(ctx, clip(ctx, meta, bf(600, 30), 960), P + 4, y, bf(600, 30), SOFT2, "left", 1);
    y += 30;
    if (!ss.length) { y += 56; txt(ctx, "TIMES COMING SOON", P + 4, y, hf(700, 34), SOFT2, "left", 3); }
    let cur = null;
    const cT = P + 4, cN = P + 200, cZ = W - P;
    ss.forEach(x => {
      if (x.date !== cur) { y += (cur ? 14 : 0) + DH; cur = x.date; txt(ctx, `${wd(x.date)}  ${dm(x.date)}`, cT, y, hf(800, 34, true), ACC, "left", 2); }
      y += RH;
      const race = isRace(x);
      txt(ctx, x.time, cT, y, hf(800, 52, true), race ? ACC : INK);
      const v = tz2 ? t2(x, tz2) : "";
      txt(ctx, clip(ctx, (x.label || "").toUpperCase(), hf(race ? 800 : 600, 38), (v ? cZ - 150 : cZ) - cN), cN, y - 2, hf(race ? 800 : 600, 38), race ? INK : SOFT2, "left", 1);
      if (v) txt(ctx, v, cZ, y - 2, hf(600, 34), SOFT2, "right", 1);
    });
    // the time zones under the list, then the name
    y += 62;
    const zones = [d.tz && ss[0] ? `${zab(d.tz, ss[0].utc)} (TRACK)` : "", tz2 && ss[0] ? zab(tz2, ss[0].utc) : ""].filter(Boolean).join("   ·   ");
    txt(ctx, [(d.name || "").toUpperCase(), zones].filter(Boolean).join("   ·   "), P + 4, y, hf(700, 26), SOFT2, "left", 3);
  }

  const KINDS = { week, weekend, day };
  window.rnxCards = {
    W, H, kinds: ["week", "weekend", "day"],
    names: { week: "Race week", weekend: "This weekend", day: "Race day" },
    isRace, isQuali, skey,
    suggest(d, today) {
      const races = (d.sessions || []).filter(isRace);
      if (races.some(s => s.date === today)) return "day";
      if (today >= d.start && today <= (d.end || d.start)) return "weekend";
      return "week";
    },
    zab, focus(o) { const c = { ...o }; aim(c); return c.focal; },
    overflow(kind, img, z) {
      if (!img || !img.naturalWidth) return [0, 0];
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * (z || 1);
      return [img.naturalWidth * s - W, img.naturalHeight * s - H];
    },
    fontsReady() {
      return Promise.all(["800 40px", "italic 800 40px", "700 40px", "600 40px"].map(f => document.fonts.load(`${f} "Barlow Condensed"`))
        .concat(["500 40px Barlow", "600 40px Barlow"].map(f => document.fonts.load(f)))).catch(() => {});
    },
    // schedule only, transparent: the canvas takes the height of its content
    drawClear(canvas, d, o = {}) { clear(canvas, d, o); },
    draw(canvas, kind, d, o = {}) {
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
      blurSrc = null;
      (KINDS[kind] || week)(ctx, d, o);
    }
  };
})();
