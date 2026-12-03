// whatsthelink editor: the page theme (colours, accent, match my logo).
// Part of the editor (rnx-edit.js loads it). The editor's shared tools come in through X (X.R, X.sheet, X.api…).
(window.RXF = window.RXF || {}).theme = function (X) {
  // ---------- page theme: one of our dark looks + the accent colour (or the logo's colour) ----------
  const PALETTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.5-1.1-.3-.3-.5-.7-.5-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5C21 6.3 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/></svg>';
  // the logo's main colour, made bright enough to read on a dark page
  async function logoColour(url) {
    const img = await new Promise((ok, no) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = no; i.src = url + (url.includes("?") ? "&" : "?") + "cc=1"; });
    const n = 72, c = document.createElement("canvas"); c.width = n; c.height = n;
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, n, n);
    const d = x.getImageData(0, 0, n, n).data, bins = {};
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 140) continue;
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
      if (dd < .12) continue;   // greys, black, white
      const sat = dd / (1 - Math.abs(2 * l - 1));
      if (sat < .3 || l < .12 || l > .92) continue;
      let h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h = (h * 60 + 360) % 360;
      const k = Math.round(h / 15) % 24, o = bins[k] || (bins[k] = { n: 0, h: 0, s: 0 });
      o.n++; o.h += h; o.s += sat;
    }
    const top = Object.values(bins).sort((a, b) => b.n - a.n)[0];
    if (!top || top.n < 12) return null;   // a black / white / grey logo: no colour to take
    const h = top.h / top.n, sat = Math.min(.92, Math.max(.6, top.s / top.n)), l = .64;
    const f = k => { const a = sat * Math.min(l, 1 - l), t = (k + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(t - 3, 9 - t, 1)))).toString(16).padStart(2, "0"); };
    return "#" + f(0) + f(8) + f(4);
  }
  function themeCss() {
    if (document.getElementById("rx-th-css")) return;
    const st = document.createElement("style"); st.id = "rx-th-css"; st.textContent = `
      .rx-th-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
      .rx-th{display:grid;gap:7px;padding:0;border:0;background:none;color:#c9cbd0;font:600 13px Barlow,system-ui,sans-serif;text-align:left;cursor:pointer}
      .rx-th-pv{position:relative;display:block;aspect-ratio:4/5;border-radius:12px;background:var(--b);border:1.5px solid #2c2f37;overflow:hidden;transition:border-color .15s,transform .15s}
      .rx-th-pv .t1{position:absolute;left:10%;right:10%;top:12%;height:34%;border-radius:6px;background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02))}
      .rx-th-pv .t2{position:absolute;left:10%;width:58%;top:52%;height:9px;border-radius:2px;background:linear-gradient(90deg,#f2f2ef 0 38%,transparent 38% 44%,var(--a) 44%)}
      .rx-th-pv .t3{position:absolute;left:10%;right:10%;bottom:10%;height:22%;border-radius:6px;background:var(--p);border:1px solid var(--l);border-left:3px solid var(--a)}
      .rx-th.on{color:#fff}.rx-th.on .rx-th-pv{border-color:#f2f2ef}
      .rx-th:hover .rx-th-pv{transform:translateY(-1px)}
      .rx-th:focus-visible .rx-th-pv{outline:2px solid #FF5A1F;outline-offset:2px}
      .rx-acc{display:flex;flex-wrap:wrap;gap:10px}
      .rx-sw{width:36px;height:36px;border-radius:50%;border:0;background:var(--c);cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);transition:transform .15s}
      .rx-sw.on{box-shadow:0 0 0 2px #0f1014,0 0 0 4px #f2f2ef}
      .rx-sw:hover{transform:scale(1.06)}.rx-sw:focus-visible{outline:2px solid #FF5A1F;outline-offset:3px}
      .rx-th-logo{display:flex;align-items:center;justify-content:center;gap:10px}
      .rx-th-logo i{width:16px;height:16px;border-radius:50%;background:var(--c,#555);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
      .rx-th-logo.on{border-color:#f2f2ef}`;
    document.head.appendChild(st);
  }
  async function themeSheet() {
    window.__rxTab?.("page");
    themeCss();
    const T = window.rnxThemes, A = window.rnxAccents, p = X.R.profile, start = p.theme || null;
    const cur = { id: start?.id && T[start.id] ? start.id : "carbon", accent: start?.accent || null, logo: !!start?.logo };
    const logoUrl = p.logo_src_url || p.logo_url;
    let logoC = cur.logo ? cur.accent : null;
    const acc = () => (cur.accent || T[cur.id].accent).toLowerCase();
    const body = () => `
      <div><div class="rx-f">Theme</div><div class="rx-th-grid">${Object.entries(T).map(([k, t]) => `<button type="button" class="rx-th${cur.id === k ? " on" : ""}" data-th="${k}" aria-pressed="${cur.id === k}" style="--b:${t.bg};--p:${t.panel};--l:${t.line};--a:${cur.id === k ? acc() : t.accent}"><span class="rx-th-pv"><i class="t1"></i><i class="t2"></i><i class="t3"></i></span>${t.name}</button>`).join("")}</div></div>
      <div><div class="rx-f">Accent colour</div><div class="rx-acc">${A.map(([n, c]) => `<button type="button" class="rx-sw${!cur.logo && acc() === c ? " on" : ""}" data-c="${c}" style="--c:${c}" aria-label="${n}" title="${n}" aria-pressed="${!cur.logo && acc() === c}"></button>`).join("")}</div></div>
      <button type="button" class="rx-b rx-full rx-th-logo${cur.logo ? " on" : ""}" id="rx-th-logo"${logoUrl ? "" : " disabled"} style="${logoC ? `--c:${logoC}` : ""}"><i></i>Match my logo</button>
      <div class="rx-help" id="rx-th-msg">${logoUrl ? "Your page changes behind this window as you pick. Championship colours stay the same." : "Add your logo in Edit profile to use its colour."}</div>`;
    const draw = () => { X.$("#rx-b").innerHTML = body(); rnxApplyTheme(cur, false); };
    const go = X.sheet("Page theme", body(), { label: "Your page", ok: "Save", after() {
      rnxApplyTheme(cur, false);
      X.$("#rx-b").onclick = async e => {
        const th = e.target.closest("[data-th]"), sw = e.target.closest("[data-c]"), lg = e.target.closest("#rx-th-logo");
        if (th) { cur.id = th.dataset.th; if (!cur.logo) cur.accent = null; draw(); }
        else if (sw) { cur.accent = sw.dataset.c === T[cur.id].accent ? null : sw.dataset.c; cur.logo = false; draw(); }
        else if (lg && logoUrl) {
          if (!logoC) { lg.disabled = true; X.$("#rx-th-msg").textContent = "Reading your logo's colour…"; try { logoC = await logoColour(logoUrl); } catch (er) { logoC = null; } lg.disabled = false; }
          if (!logoC) { X.$("#rx-th-msg").textContent = "Your logo has no colour to take (black, white or grey). Pick one above."; return; }
          cur.accent = logoC; cur.logo = true; draw();
        }
      };
    }, collect: () => ({ ...cur }) });
    const r = await go;
    if (!r) { rnxApplyTheme(start); return; }
    const theme = r.id === "carbon" && !r.accent ? null : { id: r.id, accent: r.accent || null, logo: !!r.logo };
    X.save(async () => { await X.upd("profiles", p.id, { theme }); X.R.profile.theme = theme; rnxApplyTheme(theme); }, "Theme saved");
  }

  return { PALETTE, logoColour, themeCss, themeSheet };
};
