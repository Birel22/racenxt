// whatsthelink share cards: Instagram Story images (1080x1920) drawn in the browser.
// rnxCards.draw(canvas, kind, data, opts) with kind = "week" | "weekend" | "day".
// data: { name, series, event, venue, country, start, end, today, sessions:[{date,time,utc,label,type}] }
// opts: { photo, logo (athlete), seriesLogo, logos:[partner images], frame:{fx,fy,z}, focal:{x,y}, tz2:{city,zone}, ghost }
// Layout: Instagram covers the top ~250 px (name bar) and the bottom ~250 px (reply bar), so everything that
// matters sits between them, stacked from the bottom up so the story reads in one glance:
// photo → race → when → partners → "tap the link".
(function () {
  const W = 1080, H = 1920, TOP = 250, BOTTOM = 1585;
  const TXT = "#ffffff", SOFT = "rgba(255,255,255,.72)", MUT = "rgba(255,255,255,.55)", OR = "#FF5A1F", BG = "#0b0c0f";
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
  const wd = d => fmt(dt(d), { weekday: "short" }).toUpperCase();                      // SAT
  const dm = d => `${dt(d).getUTCDate()} ${fmt(dt(d), { month: "short" }).toUpperCase()}`; // 16 JAN
  const isRace = s => s.type === "race" || (!s.type && /\brace\b|course|feature|sprint/i.test(s.label || ""));
  function t2(s, zone) {   // the second time zone: "06:45", or "SUN 01:45" when it falls on another day
    if (!zone || !s.utc) return "";
    const d = new Date(s.utc);
    const hm = d.toLocaleTimeString("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false });
    const ymd = d.toLocaleDateString("en-CA", { timeZone: zone });
    return ymd === s.date ? hm : `${d.toLocaleDateString("en-GB", { timeZone: zone, weekday: "short" }).toUpperCase()} ${hm}`;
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
  const width = (ctx, s, font, sp = 0) => { ctx.font = font; return [...s].reduce((a, c) => a + ctx.measureText(c).width, 0) * (sp ? 1 : 0) + (sp ? sp * Math.max(0, s.length - 1) : ctx.measureText(s).width); };
  function fitSize(ctx, s, mk, size, maxW, min) { let z = size; while (z > min && width(ctx, s, mk(z)) > maxW) z -= 2; return z; }
  function clip(ctx, s, font, maxW) { ctx.font = font; if (ctx.measureText(s).width <= maxW) return s; while (s.length > 1 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1); return s.trimEnd() + "…"; }
  function lines2(ctx, s, mk, size, maxW, min) {   // a name on 1 or 2 lines, as big as fits
    for (let z = size; z >= min; z -= 4) {
      if (width(ctx, s, mk(z)) <= maxW) return { z, lines: [s] };
      const w = s.split(" "); let best = null;
      for (let j = 1; j < w.length; j++) { const a = w.slice(0, j).join(" "), b = w.slice(j).join(" "), m = Math.max(width(ctx, a, mk(z)), width(ctx, b, mk(z))); if (!best || m < best.m) best = { a, b, m }; }
      if (best && best.m <= maxW) return { z, lines: [best.a, best.b] };
    }
    return { z: min, lines: [clip(ctx, s, mk(min), maxW)] };
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  // dark fade over the photo: from transparent at y0 to `a1` at y1, then solid below
  function fadeDown(ctx, y0, y1, rgb, a1) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    for (let i = 0; i <= 12; i++) { const k = i / 12, s = k * k * (3 - 2 * k); g.addColorStop(k, `rgba(${rgb},${(a1 * s).toFixed(3)})`); }
    ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); ctx.fillStyle = `rgba(${rgb},${a1})`; ctx.fillRect(0, y1, W, H - y1);
  }
  function fadeTop(ctx, y1, a0) {
    const g = ctx.createLinearGradient(0, 0, 0, y1);
    for (let i = 0; i <= 12; i++) { const k = i / 12, s = k * k * (3 - 2 * k); g.addColorStop(k, `rgba(0,0,0,${(a0 * (1 - s)).toFixed(3)})`); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, y1);
  }
  // where the photo sits on the card ("cover"), from the focal point and the athlete's own framing
  function geo(img, focal, frame) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * ((frame && frame.z) || 1);
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    const fx = frame && frame.fx != null ? frame.fx : focal ? focal.x : .5, fy = frame && frame.fy != null ? frame.fy : focal ? focal.y : .3;
    return { iw, ih, x: -(iw - W) * fx, y: -(ih - H) * fy };
  }
  function photo(ctx, img, focal, frame) {
    ctx.fillStyle = "#15161b"; ctx.fillRect(0, 0, W, H);
    if (!img || !img.naturalWidth) return;
    const g = geo(img, focal, frame);
    ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, g.x, g.y, g.iw, g.ih);
  }
  // AI layout: centre the photo on the athlete and say where their face lands on the card
  function aim(o) {
    const L = o.layout, img = o.photo;
    if (!L || !L.subject || !img || !img.naturalWidth) return null;
    const fr = o.frame || {};
    if (fr.fx == null) {   // not framed by hand: centre on the athlete (face first)
      const g0 = geo(img, null, { z: fr.z || 1, fx: .5, fy: .5 }), src = L.face || L.subject;
      const cx = (src[0] + src[2]) / 2, cy = (src[1] + src[3]) / 2;
      const fx = g0.iw > W ? Math.min(1, Math.max(0, (cx * g0.iw - W / 2) / (g0.iw - W))) : .5;
      const fy = g0.ih > H ? Math.min(1, Math.max(0, (cy * g0.ih - H * .32) / (g0.ih - H))) : .5;
      o.focal = { x: fx, y: fy };
    }
    const g = geo(img, o.focal, o.frame), f = L.face || [L.subject[0], L.subject[1], L.subject[2], L.subject[1] + (L.subject[3] - L.subject[1]) * .3];
    return { top: g.y + f[1] * g.ih, bottom: g.y + f[3] * g.ih, calm: L.calm };
  }
  // text at the bottom (default) or at the top, whichever keeps the athlete's face clear
  function place(o, hBlock) {
    const face = aim(o);
    const botTop = BOTTOM - hBlock, topBot = TOP + 130 + hBlock;
    if (!face) return "bottom";
    const overB = Math.max(0, face.bottom + 30 - botTop), overT = Math.max(0, topBot + 30 - face.top);
    if (!overB) return "bottom";
    if (!overT) return "top";
    return overT < overB ? "top" : "bottom";
  }
  function drawLogo(ctx, img, x, y, maxW, maxH, align = "left", alpha = 1) {   // y = vertical centre
    if (!img || !img.naturalWidth) return 0;
    let h = maxH, w = img.naturalWidth * h / img.naturalHeight;
    if (w > maxW) { w = maxW; h = img.naturalHeight * w / img.naturalWidth; }
    const lx = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
    ctx.globalAlpha = alpha; ctx.drawImage(img, lx, y - h / 2, w, h); ctx.globalAlpha = 1; return w;
  }
  function panel(ctx, x, y, w, h) {   // frosted panel (no canvas blur needed, works in every browser)
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
    rr(ctx, x, y, w, h, 34); ctx.fillStyle = "rgba(17,18,23,.82)"; ctx.fill(); ctx.restore();
    rr(ctx, x + .75, y + .75, w - 1.5, h - 1.5, 34); ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function hair(ctx, x0, x1, y) { ctx.fillStyle = "rgba(255,255,255,.10)"; ctx.fillRect(x0, y, x1 - x0, 2); }
  function the(ctx, xRight, yMid, size, alpha = .7) {   // the small [the] mark
    ctx.save(); ctx.globalAlpha = alpha; ctx.textBaseline = "middle"; ctx.textAlign = "left";
    ctx.font = bf(500, size); const wb = ctx.measureText("[").width;
    ctx.font = bf(600, size); const wt = ctx.measureText("the").width;
    let x = xRight - (wb * 2 + wt - 4);
    ctx.font = bf(500, size); ctx.fillStyle = OR; ctx.fillText("[", x, yMid); x += wb - 2;
    ctx.font = bf(600, size); ctx.fillStyle = TXT; ctx.fillText("the", x, yMid); x += wt - 2;
    ctx.font = bf(500, size); ctx.fillStyle = OR; ctx.fillText("]", x, yMid); ctx.restore();
  }

  // ---------- shared pieces ----------
  const SPONSOR_H = 132;
  function sponsors(ctx, logos, x, y, w, line = true) {   // partner logos spread across the panel, as large as they fit
    const ls = logos.filter(l => l && l.naturalWidth).slice(0, 5); if (!ls.length) return;
    if (line) hair(ctx, x + 34, x + w - 34, y);
    const cell = (w - 40) / ls.length, cy = y + SPONSOR_H / 2;
    ls.forEach((l, i) => {
      const ar = l.naturalWidth / l.naturalHeight, maxW = Math.min(cell - 44, 250), maxH = ar < 1.6 ? 68 : ar > 4 ? 46 : 58;
      drawLogo(ctx, l, x + 20 + cell * i + cell / 2, cy, maxW, maxH, "center", .95);
    });
  }
  function header(ctx, d, o, label, live) {
    fadeTop(ctx, TOP + 260, .55);
    if (!drawLogo(ctx, o.logo, 70, TOP + 52, 330, 74)) txt(ctx, (d.name || "").toUpperCase(), 70, TOP + 68, hf(800, 46, true), TXT);
    const tw = width(ctx, label, hf(700, 30), 3) + (live ? 30 : 0), pw = tw + 52, px = W - 70 - pw;
    rr(ctx, px, TOP + 22, pw, 60, 30); ctx.fillStyle = OR; ctx.fill();
    if (live) { ctx.beginPath(); ctx.arc(px + 33, TOP + 52, 8, 0, 7); ctx.fillStyle = "#fff"; ctx.fill(); }
    txt(ctx, label, px + 26 + (live ? 30 : 0), TOP + 63, hf(700, 30), "#fff", "left", 3);
  }
  function cta(ctx, s, o) {
    const y = BOTTOM + 58, w = width(ctx, s, hf(700, 30), 3);
    txt(ctx, s, W / 2 - 16, y, hf(700, 30), "rgba(255,255,255,.92)", "center", 3);
    const ax = W / 2 + w / 2 + 6, ay = y - 12;   // small arrow down to Instagram's link sticker
    ctx.strokeStyle = OR; ctx.lineWidth = 4.5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(ax - 9, ay - 6); ctx.lineTo(ax, ay + 4); ctx.lineTo(ax + 9, ay - 6); ctx.stroke();
    if (o.ghost) {   // only in the app's preview: where the link sticker goes
      ctx.save(); ctx.setLineDash([12, 10]); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,.35)";
      rr(ctx, W / 2 - 250, y + 30, 500, 76, 18); ctx.stroke(); ctx.restore();
      txt(ctx, "Your link sticker goes here", W / 2, y + 78, bf(600, 26), "rgba(255,255,255,.55)", "center");
    }
  }
  // championship logo (or name), race name, place + dates; drawn upwards from `bottom`. Returns its height.
  function titleBlock(ctx, d, o, bottom, size, dry) {
    const showName = !o.show || o.show.name !== false;
    const meta = [d.venue, dateRange(d.start, d.end)].filter(Boolean).join("   ·   ").toUpperCase();
    const mk = z => hf(800, z, true);
    const t = showName ? lines2(ctx, (d.event || "").toUpperCase(), mk, size, 950, 84) : { z: 0, lines: [] };
    const lh = t.z * .9, nameH = t.lines.length ? 54 + (t.lines.length - 1) * lh + t.z * .72 : 0;
    const h = 32 + nameH + 100 + (showName ? 0 : 20);
    if (dry) return h;
    txt(ctx, clip(ctx, meta, bf(600, 32), 940), 72, bottom, bf(600, 32), SOFT);
    let y = bottom - 54;
    for (let i = t.lines.length - 1; i >= 0; i--) { txt(ctx, t.lines[i], 66, y, mk(t.z), TXT); if (i) y -= lh; }
    const top = showName ? y - t.z * .72 : bottom - 52;
    if (!drawLogo(ctx, o.seriesLogo, 72, top - 56, 280, 62)) txt(ctx, (d.series || "").toUpperCase(), 72, top - 34, hf(700, 34), OR, "left", 3);
    return h;
  }
  // darken where the text goes: the bottom part (text at the bottom) or the top part (text at the top)
  function shade(ctx, mode, yEdge) {
    if (mode === "bottom") return fadeDown(ctx, yEdge - 520, yEdge + 80, "11,12,15", .88);
    const g = ctx.createLinearGradient(0, yEdge - 80, 0, yEdge + 520);
    for (let i = 0; i <= 12; i++) { const k = i / 12, s = k * k * (3 - 2 * k); g.addColorStop(k, `rgba(11,12,15,${(.88 * (1 - s)).toFixed(3)})`); }
    ctx.fillStyle = "rgba(11,12,15,.88)"; ctx.fillRect(0, 0, W, Math.max(0, yEdge - 80)); ctx.fillStyle = g; ctx.fillRect(0, yEdge - 80, W, 600);
  }

  // ---------- A: race week ----------
  function week(ctx, d, o) {
    const showT = !o.show || o.show.times !== false;
    const races = (d.sessions || []).filter(isRace).slice(0, 3), n = races.length;
    const logos = (o.logos || []).filter(l => l && l.naturalWidth);
    const tileH = !showT ? 0 : n ? (o.tz2 ? 240 : 200) : 170;
    const ph = (showT ? 30 + tileH + 30 : 0) + (logos.length ? SPONSOR_H : 0), px = 50, pw = W - 100;
    const th = titleBlock(ctx, d, o, 0, 168, true), gap = ph ? 46 : 0;
    const mode = place(o, th + gap + ph);
    photo(ctx, o.photo, o.focal, o.frame);
    const py = mode === "bottom" ? BOTTOM - ph : TOP + 130 + th + gap;
    const tBottom = py - gap;
    shade(ctx, mode, mode === "bottom" ? tBottom - th : py + ph);
    header(ctx, d, o, "RACE WEEK");
    titleBlock(ctx, d, o, tBottom, 168);
    if (ph) panel(ctx, px, py, pw, ph);
    const ix = px + 30, iw = pw - 60, g = 18, tw = n ? (iw - g * (n - 1)) / n : iw, ty = py + 30;
    if (showT && !n) {
      txt(ctx, "RACE WEEKEND", ix + 8, ty + 50, hf(700, 30), OR, "left", 3);
      txt(ctx, d.end && d.end !== d.start ? `${wd(d.start)} ${dm(d.start)} – ${wd(d.end)} ${dm(d.end)}` : `${wd(d.start)} ${dm(d.start)}`, ix + 6, ty + 132, hf(800, 72, true), TXT);
    }
    if (showT) races.forEach((s, i) => {   // one tile per race, side by side
      const x = ix + i * (tw + g), big = n === 1 ? 126 : n === 2 ? 112 : 90;
      rr(ctx, x, ty, tw, tileH, 24); ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fill();
      rr(ctx, x, ty + 26, 7, tileH - 52, 4); ctx.fillStyle = OR; ctx.fill();
      const lab = n === 1 ? "RACE" : (s.label || "RACE").toUpperCase();
      txt(ctx, clip(ctx, lab, hf(700, 30), tw - 200), x + 34, ty + 52, hf(700, 30), OR, "left", 2.5);
      txt(ctx, `${wd(s.date)} ${dm(s.date)}`, x + tw - 28, ty + 52, hf(700, 30), SOFT, "right", 1.5);
      txt(ctx, s.time, x + 28, ty + 172, hf(800, big, true), TXT);
      if (o.tz2) txt(ctx, clip(ctx, `${t2(s, o.tz2.zone)}  ${o.tz2.city.toUpperCase()}`, hf(700, 28), tw - 60), x + 34, ty + tileH - 26, hf(700, 28), SOFT, "left", 2);
    });
    if (showT && n) txt(ctx, "LOCAL TIME", px + pw - 34, mode === "bottom" ? py - 18 : py + ph + 40, hf(700, 24), MUT, "right", 2.5);
    sponsors(ctx, logos, px, py + (showT ? 30 + tileH + 30 : 0), pw, showT);
    the(ctx, W - 72, BOTTOM + 47, 26, .6);
    cta(ctx, "LIVE STREAM & FULL SCHEDULE", o);
  }

  // ---------- B: this weekend, every session ----------
  function weekend(ctx, d, o) {
    const showT = !o.show || o.show.times !== false;
    const logos = (o.logos || []).filter(l => l && l.naturalWidth);
    let ss = showT ? (d.sessions || []).slice() : [];
    const days = list => [...new Set(list.map(s => s.date))];
    const H_HEAD = 70, H_DAY = 20;
    const need = (list, rh) => (showT ? H_HEAD + list.length * rh + days(list).length * H_DAY + 16 : 0) + (logos.length ? SPONSOR_H : 0);
    const maxPanel = BOTTOM - 860;   // keep room for the photo and the race name
    let rh = 76;
    if (need(ss, rh) > maxPanel) rh = 64;
    if (need(ss, rh) > maxPanel) ss = ss.filter(s => isRace(s) || s.type === "qualifying" || /quali|hyperpole|pole/i.test(s.label || ""));
    while (ss.length > 1 && need(ss, rh) > maxPanel) { const k = ss.findIndex(s => !isRace(s)); ss.splice(k >= 0 ? k : 0, 1); }
    const ph = !showT ? (logos.length ? SPONSOR_H : 0) : ss.length ? need(ss, rh) : 210 + (logos.length ? SPONSOR_H : 0), px = 50, pw = W - 100;
    const th = titleBlock(ctx, d, o, 0, 136, true), gap = ph ? 46 : 0;
    const mode = place(o, th + gap + ph);
    photo(ctx, o.photo, o.focal, o.frame);
    const py = mode === "bottom" ? BOTTOM - ph : TOP + 130 + th + gap, tBottom = py - gap;
    shade(ctx, mode, mode === "bottom" ? tBottom - th : py + ph);
    header(ctx, d, o, "THIS WEEKEND");
    titleBlock(ctx, d, o, tBottom, 136);
    if (ph) panel(ctx, px, py, pw, ph);
    const colDay = px + 36, colTime = px + 190, colName = px + 350, colZ = px + pw - 36;
    if (showT) {
      txt(ctx, "SCHEDULE", colDay, py + 50, hf(700, 28), OR, "left", 3);
      txt(ctx, "LOCAL", colTime, py + 50, hf(700, 24), MUT, "left", 2.5);
      if (o.tz2) txt(ctx, o.tz2.city.toUpperCase(), colZ, py + 50, hf(700, 24), MUT, "right", 2.5);
      if (!ss.length) {
        txt(ctx, d.end && d.end !== d.start ? `${wd(d.start)} ${dm(d.start)} – ${wd(d.end)} ${dm(d.end)}` : `${wd(d.start)} ${dm(d.start)}`, px + 36, py + 136, hf(800, 64, true), TXT);
        txt(ctx, "Times coming soon", px + 36, py + 184, bf(600, 30), SOFT);
      }
    }
    let y = py + H_HEAD, cur = null;
    ss.forEach(s => {
      if (s.date !== cur) {
        if (cur) hair(ctx, px + 36, px + pw - 36, y + H_DAY / 2 - 1);
        y += H_DAY; cur = s.date;
        txt(ctx, wd(s.date), colDay, y + rh * .6, hf(800, 40, true), TXT);
        txt(ctx, dm(s.date), colDay, y + rh * .6 + 30, hf(700, 24), MUT, "left", 1.5);
      }
      const race = isRace(s), cy = y + rh * .6;
      if (race) { rr(ctx, colTime - 20, y + 5, colZ + 16 - (colTime - 20), rh - 10, 16); ctx.fillStyle = "rgba(255,90,31,.16)"; ctx.fill(); }
      txt(ctx, s.time, colTime, cy + 2, hf(800, rh > 70 ? 50 : 44, true), race ? OR : TXT);
      const v = o.tz2 ? t2(s, o.tz2.zone) : "";
      txt(ctx, clip(ctx, s.label || "", bf(600, 32), (v ? colZ - 140 : colZ) - colName - 10), colName, cy, bf(600, 32), race ? TXT : SOFT);
      if (v) txt(ctx, v, colZ, cy, hf(700, 32), SOFT, "right", 1);
      y += rh;
    });
    sponsors(ctx, logos, px, py + ph - SPONSOR_H, pw, showT);
    the(ctx, W - 72, BOTTOM + 47, 26, .6);
    cta(ctx, "WHERE TO WATCH & LIVE TIMING", o);
  }

  // ---------- C: race day ----------
  function day(ctx, d, o) {
    const showT = !o.show || o.show.times !== false, showN = !o.show || o.show.name !== false;
    const logos = (o.logos || []).filter(l => l && l.naturalWidth);
    const races = (d.sessions || []).filter(isRace);
    const s = races.find(x => x.date === d.today) || races.find(x => x.date >= (d.today || "")) || races[0];
    const big = showT && s;
    // the text block, measured from its bottom line upwards
    const lineH = 56, tzH = o.tz2 && big ? 58 : 0, timeH = big ? 340 * .72 + 34 : 0, nameBig = !big && showN;
    const blockH = tzH + (showN && big ? lineH : 0) + (big ? 40 + timeH + 34 : 0) + (nameBig ? 300 : 0) + 120;
    const ph = logos.length ? SPONSOR_H : 0, px = 50, pw = W - 100, gap = ph ? 44 : 16;
    const mode = place(o, blockH + gap + ph);
    photo(ctx, o.photo, o.focal, o.frame);
    const py = mode === "bottom" ? BOTTOM - ph : TOP + 130 + blockH + gap;
    let y = py - gap;
    shade(ctx, mode, mode === "bottom" ? y - blockH : py + ph);
    header(ctx, d, o, "RACE DAY", true);
    const line = [races.length > 1 && s ? (s.label || "").toUpperCase() : "", (d.event || "").toUpperCase()].filter(Boolean).join("  ·  ");
    if (tzH) { txt(ctx, `${t2(s, o.tz2.zone)} IN ${o.tz2.city.toUpperCase()}`, 72, y, hf(700, 34), SOFT, "left", 2.5); y -= tzH; }
    if (big) {
      if (showN) { txt(ctx, clip(ctx, line, hf(800, 50, true), 940), 70, y, hf(800, 50, true), TXT); y -= lineH; }
      txt(ctx, s.time, 50, y, hf(800, 340, true), TXT);
      y -= timeH;
      txt(ctx, "LIGHTS OUT  ·  LOCAL TIME", 72, y, hf(700, 34), OR, "left", 4);
    } else if (nameBig) {
      const t = lines2(ctx, (d.event || "").toUpperCase(), z => hf(800, z, true), 150, 950, 90);
      for (let i = t.lines.length - 1; i >= 0; i--) { txt(ctx, t.lines[i], 60, y, hf(800, t.z, true), TXT); y -= t.z * .9; }
      y += t.z * .9 - t.z * .75 - 20;
    }
    if (!drawLogo(ctx, o.seriesLogo, 72, y - 74, 280, 62)) txt(ctx, (d.series || "").toUpperCase(), 72, y - 52, hf(700, 34), SOFT, "left", 3);
    if (logos.length) { panel(ctx, px, py, pw, ph); sponsors(ctx, logos, px, py, pw, false); }
    the(ctx, W - 72, BOTTOM + 47, 26, .6);
    cta(ctx, "WATCH LIVE", o);
  }

  const KINDS = { week, weekend, day };
  window.rnxCards = {
    W, H, kinds: ["week", "weekend", "day"],
    names: { week: "Race week", weekend: "This weekend", day: "Race day" },
    isRace,
    suggest(d, today) {
      const races = (d.sessions || []).filter(isRace);
      if (races.some(s => s.date === today)) return "day";
      if (today >= d.start && today <= (d.end || d.start)) return "weekend";
      return "week";
    },
    focus(o) { const c = { ...o }; aim(c); return c.focal; },   // the photo's focal point after AI centring
    overflow(kind, img, z) {   // how far the photo can move (for dragging): [x, y] in card pixels
      if (!img || !img.naturalWidth) return [0, 0];
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * (z || 1);
      return [img.naturalWidth * s - W, img.naturalHeight * s - H];
    },
    // the page already loads Barlow and Barlow Condensed; make sure the weights we draw with are ready
    fontsReady() {
      return Promise.all(["800 40px", "italic 800 40px", "700 40px", "600 40px"].map(f => document.fonts.load(`${f} "Barlow Condensed"`))
        .concat(["500 40px Barlow", "600 40px Barlow"].map(f => document.fonts.load(f)))).catch(() => {});
    },
    draw(canvas, kind, d, o = {}) {
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
      (KINDS[kind] || week)(ctx, d, o);
    }
  };
})();
