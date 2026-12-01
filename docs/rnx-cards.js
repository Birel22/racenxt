// whatsthelink share cards: Instagram Story images (1080x1920) drawn in the browser.
// rnxCards.draw(canvas, kind, data, opts) with kind = "week" | "weekend" | "day".
// data: { name, series, event, venue, country, start, end, sessions:[{date,time,utc,label,type}], tz }
// opts: { photo:Image, frame:{fx,fy,z}, focal:{x,y}, tz2:{city,zone}, logos:[Image], ghost:bool }
(function () {
  const W = 1080, H = 1920;
  const TXT = "#f6f6f4", MUT = "#a0a3ac", OR = "#FF5A1F", BG = "#0b0c0f";
  const FONT = "Inter";
  const f = (w, s) => `${w} ${s}px ${FONT}, system-ui, sans-serif`;

  // ---------- helpers ----------
  const dt = s => new Date(s + "T12:00:00Z");
  const fmt = (d, o) => d.toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
  function dateRange(a, b) {
    const A = dt(a), B = dt(b || a), mon = d => fmt(d, { month: "long" });
    if (a === (b || a)) return `${A.getUTCDate()} ${mon(A)}`;
    if (A.getUTCMonth() === B.getUTCMonth()) return `${A.getUTCDate()}–${B.getUTCDate()} ${mon(A)}`;
    return `${A.getUTCDate()} ${fmt(A, { month: "short" })} – ${B.getUTCDate()} ${fmt(B, { month: "short" })}`;
  }
  const dayShort = d => fmt(dt(d), { weekday: "short", day: "numeric", month: "short" }).replace(",", "");   // Sat 16 Jan
  const dayHead = d => fmt(dt(d), { weekday: "short", day: "numeric" }).replace(",", "").toUpperCase();     // SAT 16
  const isRace = s => s.type === "race" || (!s.type && /\brace\b|course|feature|sprint/i.test(s.label || ""));
  // the second time zone: "06:45", or "Sun 01:45" when it falls on another day
  function t2(s, zone) {
    if (!zone || !s.utc) return "";
    const d = new Date(s.utc);
    const hm = d.toLocaleTimeString("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false });
    const ymd = d.toLocaleDateString("en-CA", { timeZone: zone });
    return ymd === s.date ? hm : `${d.toLocaleDateString("en-GB", { timeZone: zone, weekday: "short" })} ${hm}`;
  }

  function spaced(ctx, s, x, y, sp, align) {
    const ws = [...s].map(c => ctx.measureText(c).width);
    const tw = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
    let cx = align === "center" ? x - tw / 2 : align === "right" ? x - tw : x;
    const al = ctx.textAlign; ctx.textAlign = "left";
    [...s].forEach((c, i) => { ctx.fillText(c, cx, y); cx += ws[i] + sp; });
    ctx.textAlign = al; return tw;
  }
  function text(ctx, s, x, y, font, color, align = "left") { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y); }
  function fit(ctx, s, weight, size, maxW, min = 40) { let z = size; ctx.font = f(weight, z); while (z > min && ctx.measureText(s).width > maxW) { z -= 2; ctx.font = f(weight, z); } return z; }
  function ellipsis(ctx, s, maxW) { if (ctx.measureText(s).width <= maxW) return s; while (s.length > 1 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1); return s.trimEnd() + "…"; }
  // split a title into at most 2 lines at the given size; shrink until it fits
  function wrap2(ctx, s, weight, size, maxW) {
    for (let z = size; z >= 64; z -= 4) {
      ctx.font = f(weight, z);
      if (ctx.measureText(s).width <= maxW) return { z, lines: [s] };
      const w = s.split(" ");
      let best = null;
      for (let j = 1; j < w.length; j++) { const a = w.slice(0, j).join(" "), b = w.slice(j).join(" "), m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (!best || m < best.m) best = { a, b, m }; }
      if (best && best.m <= maxW) return { z, lines: [best.a, best.b] };
    }
    ctx.font = f(weight, 64); return { z: 64, lines: [ellipsis(ctx, s, maxW)] };
  }
  function rrect(ctx, x0, y0, x1, y1, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y0, x1 - x0, y1 - y0, r) : ctx.rect(x0, y0, x1 - x0, y1 - y0); }
  // vertical fade (smooth) from transparent to a colour
  function fade(ctx, y0, y1, color, a0, a1, h = H) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    for (let i = 0; i <= 10; i++) { const k = i / 10, s = k * k * (3 - 2 * k); g.addColorStop(k, `rgba(${color},${(a0 + (a1 - a0) * s).toFixed(3)})`); }
    ctx.fillStyle = g; ctx.fillRect(0, a0 > a1 ? 0 : y0, W, a0 > a1 ? y1 : h - y0);
  }

  // the photo, "cover" fitted into a box, with the athlete's focal point and their own framing (drag + zoom)
  function photo(ctx, img, box, focal, frame, gray) {
    const [bx, by, bw, bh] = box;
    ctx.fillStyle = "#16171b"; ctx.fillRect(bx, by, bw, bh);
    if (!img || !img.naturalWidth) return;
    const z = (frame && frame.z) || 1;
    const s = Math.max(bw / img.naturalWidth, bh / img.naturalHeight) * z;
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    // the point of the photo to keep in view: the athlete's own framing, else the profile photo's focal point
    const fx = frame && frame.fx != null ? frame.fx : focal ? focal.x : 0.5, fy = frame && frame.fy != null ? frame.fy : focal ? focal.y : 0.3;
    const x = bx - (iw - bw) * fx, y = by - (ih - bh) * fy;
    ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
    if (gray) {
      const c = document.createElement("canvas"); c.width = Math.round(bw / 2); c.height = Math.round(bh / 2);
      const g = c.getContext("2d"); g.drawImage(img, (x - bx) / 2, (y - by) / 2, iw / 2, ih / 2);
      try { const d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const v = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11; p[i] = p[i + 1] = p[i + 2] = v; } g.putImageData(d, 0, 0); } catch (e) {}
      ctx.imageSmoothingQuality = "high"; ctx.drawImage(c, bx, by, bw, bh);
    } else { ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, x, y, iw, ih); }
    ctx.restore();
  }

  // [the] icon
  function icon(ctx, cx, y, size) {
    ctx.font = f(500, size); const wb = ctx.measureText("[").width;
    ctx.font = f(700, size); const wt = ctx.measureText("the").width;
    const tw = wb * 2 + wt - 6; let x = cx - tw / 2;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = f(500, size); ctx.fillStyle = OR; ctx.fillText("[", x, y); x += wb - 2;
    ctx.font = f(700, size); ctx.fillStyle = TXT; ctx.fillText("the", x, y); x += wt - 2;
    ctx.font = f(500, size); ctx.fillStyle = OR; ctx.fillText("]", x, y);
  }

  // bottom block, shared by all cards: one line saying what's on the page, the place for Instagram's link sticker,
  // optional partner logos, then the [the] icon
  function footer(ctx, cta, o) {
    const y = 1545, logos = (o.logos || []).filter(l => l && l.naturalWidth).slice(0, 4);
    ctx.textBaseline = "middle";
    text(ctx, cta, W / 2, y - 175, f(600, 32), MUT, "center");
    if (o.ghost) {   // only in the app's preview: where the link sticker goes
      ctx.save(); ctx.setLineDash([14, 12]); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,.28)";
      rrect(ctx, W / 2 - 300, y - 137, W / 2 + 300, y - 53, 20); ctx.stroke(); ctx.restore();
      text(ctx, "Your link sticker goes here", W / 2, y - 95, f(600, 28), "rgba(255,255,255,.45)", "center");
    }
    if (logos.length) {
      const hgt = 52, maxW = 220, gap = 70;
      const sz = logos.map(l => { let h = hgt, w = l.naturalWidth * h / l.naturalHeight; if (w > maxW) { w = maxW; h = l.naturalHeight * w / l.naturalWidth; } const ar = l.naturalWidth / l.naturalHeight; if (ar < 1.4) { h *= .92; w = h * ar; } return [w, h]; });
      const tw = sz.reduce((a, s) => a + s[0], 0) + gap * (sz.length - 1);
      let x = W / 2 - tw / 2; const cy = y + 50;
      ctx.globalAlpha = .9; logos.forEach((l, i) => { ctx.drawImage(l, x, cy - sz[i][1] / 2, sz[i][0], sz[i][1]); x += sz[i][0] + gap; }); ctx.globalAlpha = 1;
    }
    icon(ctx, W / 2, y + 8 + (logos.length ? 140 : 0), 38);
  }

  function zoneHead(ctx, xRight, y, o) {
    ctx.font = f(700, 24);
    if (o.tz2) {
      const c = o.tz2.city.toUpperCase();
      text(ctx, c, xRight, y, f(700, 24), MUT, "right");
      text(ctx, "LOCAL TIME", xRight - ctx.measureText(c).width - 28, y, f(700, 24), OR, "right");
    } else text(ctx, "LOCAL TIME", xRight, y, f(700, 24), OR, "right");
  }

  // ---------- A: race week ----------
  function week(ctx, d, o) {
    const races = (d.sessions || []).filter(isRace).slice(0, 3);
    const n = Math.max(1, races.length);
    photo(ctx, o.photo, [0, 0, W, H], o.focal, o.frame);
    fade(ctx, 0, 520, "0,0,0", .59, 0);
    const yb = 780 - 85 * (n - 1);
    fade(ctx, yb - 340, yb + 120, "11,12,15", 0, 1);
    ctx.textBaseline = "middle";
    ctx.font = f(700, 32); ctx.fillStyle = TXT;
    const nm = (d.name || "").toUpperCase(); ctx.font = f(700, fit(ctx, nm, 700, 32, 560, 22)); spaced(ctx, nm, 80, 300, 6);
    ctx.fillStyle = OR; rrect(ctx, W - 330, 272, W - 80, 328, 28); ctx.fill();
    text(ctx, "RACE WEEK", W - 205, 301, f(700, 28), "#fff", "center");
    // championship, race name, place and dates (a one-line name sits lower, so the block stays together)
    ctx.font = f(900, 128);
    const t = wrap2(ctx, d.event || "", 900, 128, 920), two = t.lines.length === 2, lh = t.z * 0.98;
    const top = two ? yb : yb + 125;
    ctx.fillStyle = OR; const sr = (d.series || "").toUpperCase(); ctx.font = f(700, fit(ctx, sr, 700, 30, 860, 20)); spaced(ctx, sr, 80, top, 5);
    t.lines.forEach((l, i) => text(ctx, l, 76, top + 90 + i * lh, f(900, t.z), TXT));
    ctx.font = f(500, 36); text(ctx, ellipsis(ctx, [d.venue, dateRange(d.start, d.end)].filter(Boolean).join("  ·  "), 920), 80, yb + 315, f(500, 36), MUT);
    // the race(s), in local track time
    const by = yb + 380, rh = 105;
    ctx.fillStyle = "#1c1e24"; ctx.strokeStyle = "#343740"; ctx.lineWidth = 2;
    rrect(ctx, 80, by, W - 80, by + 135 + rh * (n - 1), 30); ctx.fill(); ctx.stroke();
    if (races.length) {
      zoneHead(ctx, W - 115, by + 40, o);
      races.forEach((s, i) => {
        const ry = by + 40 + i * rh, big = races.length === 1 ? 52 : 46;
        if (i) { ctx.fillStyle = "#343740"; ctx.fillRect(115, ry - 27, W - 230, 2); }
        ctx.font = f(700, 24); ctx.fillStyle = MUT; spaced(ctx, races.length === 1 ? "RACE" : (s.label || "RACE").toUpperCase().slice(0, 26), 115, ry, 4);
        text(ctx, `${dayShort(s.date)}  ·  ${s.time}`, 112, ry + 52, f(700, big), TXT);
        if (o.tz2) { const v = t2(s, o.tz2.zone); ctx.font = f(700, big); text(ctx, v, W - 115, ry + 52, f(700, v.length > 5 ? big - 8 : big), MUT, "right"); }
      });
    } else {
      ctx.font = f(700, 24); ctx.fillStyle = MUT; spaced(ctx, "RACE WEEKEND", 115, by + 40, 4);
      text(ctx, d.end && d.end !== d.start ? `${dayShort(d.start)} – ${dayShort(d.end)}` : dayShort(d.start), 112, by + 92, f(700, 52), TXT);
    }
    footer(ctx, "Times, schedule & where to watch", o);
  }

  // ---------- B: this weekend, the whole schedule ----------
  function weekend(ctx, d, o) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    photo(ctx, o.photo, [0, 0, W, 700], o.focal, o.frame);
    fade(ctx, 330, 700, "11,12,15", 0, 1, 701);
    fade(ctx, 0, 480, "0,0,0", .67, 0);
    ctx.textBaseline = "middle";
    ctx.font = f(700, 30); ctx.fillStyle = TXT; spaced(ctx, "THIS WEEKEND", 80, 290, 6);
    let y = 500;
    ctx.fillStyle = OR; ctx.font = f(700, fit(ctx, (d.series || "").toUpperCase(), 700, 28, 860, 20)); spaced(ctx, (d.series || "").toUpperCase(), 80, y, 5);
    const z = fit(ctx, d.event || "", 900, 92, 920, 56); text(ctx, d.event || "", 76, y + 80, f(900, z), TXT);
    ctx.font = f(500, 34); text(ctx, ellipsis(ctx, [d.venue, d.country].filter(Boolean).join("  ·  "), 920), 80, y + 160, f(500, 34), MUT);
    y += 225;
    // fit the schedule in the space above the footer: drop practice first, then tighten the rows
    let ss = (d.sessions || []).slice();
    const room = 1330 - y;
    const need = (list, rh) => { const days = new Set(list.map(s => s.date)).size; return days * 64 + list.length * rh; };
    let rh = 86;
    if (need(ss, rh) > room) ss = ss.filter(s => isRace(s) || /quali|hyperpole|pole/i.test(s.label || "") || s.type === "qualifying");
    if (need(ss, rh) > room) rh = 74;
    while (ss.length > 1 && need(ss, rh) > room) ss.splice(ss.findIndex(s => !isRace(s)) >= 0 ? ss.findIndex(s => !isRace(s)) : 0, 1);
    if (!ss.length) {
      text(ctx, d.end && d.end !== d.start ? `${dayShort(d.start)} – ${dayShort(d.end)}` : dayShort(d.start), 80, y + 30, f(700, 52), TXT);
      text(ctx, "Schedule coming soon", 80, y + 100, f(500, 34), MUT);
    }
    let first = true, cur = null;
    ss.forEach(s => {
      if (s.date !== cur) {
        if (cur) y += 12; cur = s.date;
        ctx.font = f(700, 26); ctx.fillStyle = MUT; spaced(ctx, dayHead(s.date), 80, y, 4);
        if (first) { zoneHead(ctx, W - 80, y, o); first = false; }
        y += 52;
      }
      const race = isRace(s), hh = rh / 2 - 6;
      ctx.fillStyle = race ? "#24160f" : "#181a1f"; ctx.strokeStyle = race ? OR : "#2c2f37"; ctx.lineWidth = 2;
      rrect(ctx, 80, y - hh, W - 80, y + hh, 20); ctx.fill(); ctx.stroke();
      text(ctx, s.time, 120, y, f(700, 40), race ? OR : TXT);
      const v = o.tz2 ? t2(s, o.tz2.zone) : "";
      ctx.font = f(600, 40); text(ctx, ellipsis(ctx, s.label || "", (o.tz2 ? 560 : 680) - (v.length > 5 ? 70 : 0)), 290, y, f(600, 40), TXT);
      if (v) text(ctx, v, W - 120, y, f(600, 36), MUT, "right");
      y += rh;
    });
    footer(ctx, "Where to watch & live timing", o);
  }

  // ---------- C: race day ----------
  function day(ctx, d, o) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    photo(ctx, o.photo, [0, 380, W, H - 380], o.focal, o.frame, true);
    ctx.fillStyle = "rgba(20,8,4,.35)"; ctx.fillRect(0, 380, W, H - 380);
    fade(ctx, 380, 620, "11,12,15", 1, 0);
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, 381);
    fade(ctx, 820, 1180, "11,12,15", 0, 1);
    ctx.textBaseline = "middle";
    ctx.fillStyle = OR; ctx.font = f(900, 150); spaced(ctx, "RACE DAY", W / 2, 330, 10, "center");
    const ev = (d.event || "").toUpperCase(); ctx.fillStyle = TXT; ctx.font = f(700, fit(ctx, ev, 700, 40, 760, 26)); spaced(ctx, ev, W / 2, 445, 8, "center");
    const races = (d.sessions || []).filter(isRace);
    const s = races.find(x => x.date === d.today) || races.find(x => x.date >= (d.today || "")) || races[0];
    const y = 1040;
    if (s) {
      text(ctx, races.length > 1 ? `${s.label}  ·  Lights out` : "Lights out", W / 2, y, f(600, 44), MUT, "center");
      text(ctx, s.time, W / 2, y + 120, f(900, 220), TXT, "center");
      const sub = o.tz2 ? `Local time  ·  ${t2(s, o.tz2.zone)} in ${o.tz2.city}` : `Local time  ·  ${d.series || ""}`;
      ctx.font = f(600, 38); text(ctx, ellipsis(ctx, sub, 920), W / 2, y + 240, f(o.tz2 ? 600 : 500, o.tz2 ? 38 : 36), MUT, "center");
    } else {
      text(ctx, dateRange(d.start, d.end), W / 2, y + 100, f(900, 110), TXT, "center");
      text(ctx, d.series || "", W / 2, y + 220, f(500, 36), MUT, "center");
    }
    footer(ctx, "Watch live", o);
  }

  const KINDS = { week, weekend, day };
  window.rnxCards = {
    W, H, kinds: ["week", "weekend", "day"],
    names: { week: "Race week", weekend: "This weekend", day: "Race day" },
    isRace,
    // the card that fits today: race day, then the weekend itself, otherwise race week
    suggest(d, today) {
      const races = (d.sessions || []).filter(isRace);
      if (races.some(s => s.date === today)) return "day";
      if (today >= d.start && today <= (d.end || d.start)) return "weekend";
      return "week";
    },
    // how far the photo can move inside a card's photo area (for dragging): [x, y] in card pixels
    overflow(kind, img, z) {
      const b = { week: [W, H], weekend: [W, 700], day: [W, H - 380] }[kind] || [W, H];
      if (!img || !img.naturalWidth) return [0, 0];
      const s = Math.max(b[0] / img.naturalWidth, b[1] / img.naturalHeight) * (z || 1);
      return [img.naturalWidth * s - b[0], img.naturalHeight * s - b[1]];
    },
    fontsReady() {
      if (!document.getElementById("rnx-inter")) {
        const l = document.createElement("link"); l.id = "rnx-inter"; l.rel = "stylesheet";
        l.href = "https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,500..900&display=swap"; document.head.appendChild(l);
      }
      return Promise.all([500, 600, 700, 900].map(w => document.fonts.load(`${w} 40px Inter`))).catch(() => {});
    },
    draw(canvas, kind, d, o = {}) {
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
      (KINDS[kind] || week)(ctx, d, o);
    }
  };
})();
