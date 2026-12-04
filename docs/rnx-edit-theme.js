// whatsthelink editor: the style picker (page styles and accent colour).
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
  // ---------- the style picker: one screen, their real page in a phone frame, the styles underneath ----------
  function styleCss() {
    if (document.getElementById("rx-sty-css")) return;
    const st = document.createElement("style"); st.id = "rx-sty-css"; st.textContent = `
      .sty.lay .sty-acc{display:none}
      .sty{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#0a0b0e;color:#f2f2ef;font-family:Barlow,system-ui,sans-serif;opacity:0;transition:opacity .22s ease}
      .sty.on{opacity:1}
      .sty-h{flex:none;padding:calc(18px + env(safe-area-inset-top)) 18px 4px;max-width:560px;width:100%;margin:0 auto;box-sizing:border-box}
      .sty-k{font:600 12px Barlow,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#FF5A1F;margin:0 0 6px}
      .sty-h h1{margin:0;font:800 30px/1 'Barlow Condensed',sans-serif;letter-spacing:.01em;text-transform:uppercase;color:#f4f4f2}
      .sty-foot{display:flex;gap:10px;padding-top:2px}
      .sty-b{height:52px;padding:0 22px;border-radius:12px;border:1px solid #3b3e47;background:none;color:#f4f4f2;font:600 16px Barlow,system-ui,sans-serif;cursor:pointer;flex:none}
      .sty-b:hover{border-color:#50545e}
      .sty-b.pri{flex:1;background:#FF5A1F;border-color:#FF5A1F;color:#fff}.sty-b.pri:hover{background:#ff6f3a}
      .sty-b:disabled{opacity:.6;cursor:default}
      .sty-b:focus-visible,.sty-t:focus-visible,.sty-d:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
      .sty-stage{flex:1;min-height:0;display:grid;place-items:center;padding:6px 0 10px}
      .sty-ph{position:relative;overflow:hidden;isolation:isolate;background:#0b0c0f;box-shadow:0 0 0 calc(var(--k,1) * 11px) #1a1c21,0 0 0 calc(var(--k,1) * 11px + 1.5px) #3a3d45,0 30px 70px rgba(0,0,0,.65);margin:calc(var(--k,1) * 12px)}
      .sty-ph iframe{position:absolute;left:0;width:390px;border:0;transform-origin:0 0;background:transparent}
      .sty-sb{position:absolute;inset:0 0 auto;height:calc(var(--k,1) * 50px);z-index:2;display:flex;align-items:center;justify-content:space-between;padding:0 calc(var(--k,1) * 30px) 0 calc(var(--k,1) * 38px);color:#fff;transition:background .25s}
      .sty-sb b{font:600 calc(var(--k,1) * 16px) -apple-system,system-ui,sans-serif;letter-spacing:-.01em}
      .sty-isl{position:absolute;left:50%;top:calc(var(--k,1) * 11px);width:calc(var(--k,1) * 118px);height:calc(var(--k,1) * 34px);transform:translateX(-50%);border-radius:99px;background:#000}
      .sty-ic{display:flex;align-items:center;gap:calc(var(--k,1) * 6px)} .sty-ic svg{height:calc(var(--k,1) * 12px);width:auto;fill:currentColor}
      .sty-ic svg:last-child{height:calc(var(--k,1) * 13px)}
      .sty-home{position:absolute;left:50%;bottom:calc(var(--k,1) * 8px);width:calc(var(--k,1) * 134px);height:calc(var(--k,1) * 5px);transform:translateX(-50%);border-radius:99px;background:rgba(255,255,255,.75);z-index:2;pointer-events:none}
      .sty-ph.lt .sty-sb{color:#0d0e11} .sty-ph.lt .sty-home{background:rgba(0,0,0,.6)}
      .sty-ph i.ld{position:absolute;inset:0;display:grid;place-items:center;color:#6c6f77;font:500 13px Barlow,system-ui,sans-serif;font-style:normal}
      .sty-ctl{flex:none;padding:4px 14px calc(14px + env(safe-area-inset-bottom));display:grid;gap:12px;max-width:560px;width:100%;margin:0 auto}
      .sty-tiles{display:flex;justify-content:center;gap:8px}
      .sty-t{flex:1;max-width:66px;display:grid;justify-items:center;gap:6px;padding:0;border:0;background:none;color:#8a8d96;font:600 11px/1.1 Barlow,system-ui,sans-serif;text-align:center;cursor:pointer}
      .sty-t span{position:relative;width:100%;aspect-ratio:1;border-radius:14px;background:var(--b);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);overflow:hidden;transition:transform .15s}
      .sty-t span::before{content:"";position:absolute;left:14%;right:14%;bottom:14%;height:40%;border-radius:6px;background:var(--p);box-shadow:inset 0 0 0 1px var(--l),inset 3px 0 0 var(--a)}
      .sty-t span::after{content:"";position:absolute;left:18%;top:20%;width:46%;height:9%;border-radius:2px;background:var(--a)}
      .sty-t[aria-checked="true"]{color:#f2f2ef}.sty-t[aria-checked="true"] span{box-shadow:0 0 0 2px #0a0b0e,0 0 0 4px #f2f2ef}
      .sty-t:hover span{transform:translateY(-1px)}
      .sty-gap{flex:none;width:1px;margin:6px 2px 22px;background:#26282e}
      .sty-acc{display:flex;justify-content:center;align-items:center;gap:9px;flex-wrap:wrap}
      .sty-d{width:30px;height:30px;border-radius:50%;border:0;padding:0;background:var(--c);cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);transition:transform .15s}
      .sty-d[aria-checked="true"]{box-shadow:0 0 0 2px #0a0b0e,0 0 0 4px #f2f2ef}
      .sty-d:hover{transform:scale(1.08)}
      .sty-d.lg{width:auto;height:30px;padding:0 12px 0 5px;display:inline-flex;align-items:center;gap:7px;border-radius:999px;background:#17191e;box-shadow:inset 0 0 0 1px #2c2f37;color:#c9cbd0;font:600 12.5px Barlow,system-ui,sans-serif}
      .sty-d.lg i{width:20px;height:20px;border-radius:50%;background:var(--c,conic-gradient(#ff9a1f,#e8352f,#9b7bff,#7cc4ff,#3fcf9f,#ff9a1f))}
      .sty-d.lg[aria-checked="true"]{box-shadow:0 0 0 2px #0a0b0e,0 0 0 4px #f2f2ef;color:#fff}
      .sty-d.lg:disabled{opacity:.4;cursor:default}
      .sty-d.rb{position:relative;display:inline-block;overflow:hidden;background:conic-gradient(#ff3b30,#ff9500,#ffcc00,#34c759,#00c7be,#007aff,#5856d6,#af52de,#ff2d55,#ff3b30)}
      .sty-d.rb input{position:absolute;inset:-8px;width:calc(100% + 16px);height:calc(100% + 16px);opacity:0;cursor:pointer;border:0;padding:0}
      .sty-d.rb[aria-checked="true"]{box-shadow:0 0 0 2px #0a0b0e,0 0 0 4px #f2f2ef}
      .sty-msg{min-height:16px;margin-top:-4px;text-align:center;color:#8a8d96;font-size:12.5px}
      @media (prefers-reduced-motion:reduce){.sty,.sty-t span,.sty-d{transition:none}}`;
    document.head.appendChild(st);
  }
  // opens the picker; resolves true when a style was saved
  // o.layoutOnly: just the layouts (the sign-up step); Account → Style also has the accent colours
  function themeSheet(o = {}) {
    return new Promise(done => {
      window.__rxTab?.("page");
      styleCss();
      const T = window.rnxThemes, A = window.rnxAccents, p = X.R.profile, start = p.theme || null;
      const cur = { id: start?.id && T[start.id] ? start.id : "carbon", accent: start?.accent || null, logo: false };   // a colour once taken from the logo stays as their own colour
      let frameWin = null;
      const acc = () => (cur.accent || T[cur.id].accent).toLowerCase();
      const src = X.R.pageUrl + "?embed=1&t=" + Date.now() + "&style=" + encodeURIComponent(JSON.stringify(cur));   // t: always the latest page, never a cached copy
      const ids = Object.keys(T);
      const tiles = ids.map((k, n) => { const t = T[k], gap = n && T[ids[n - 1]].group !== t.group ? `<i class="sty-gap" aria-hidden="true"></i>` : "";
        return `${gap}<button type="button" class="sty-t" role="radio" data-th="${k}" title="${t.group} · ${t.name}" style="--b:${t.bg};--p:${t.panel};--a:${t.accent};--l:${t.cline}"><span></span>${t.name}</button>`; }).join("");
      const ov = document.createElement("div"); ov.className = "sty"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Your style");
      if (o.layoutOnly) ov.classList.add("lay");
      ov.innerHTML = `<div class="sty-h"><div class="sty-k">${o.layoutOnly ? "Last step" : "Your page"}</div><h1>${o.layoutOnly ? "Choose your style" : "Your style"}</h1></div>
        <div class="sty-stage"><div class="sty-ph"><div class="sty-sb" aria-hidden="true"><b>9:41</b><i class="sty-isl"></i><span class="sty-ic"><svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".45"/><rect x="2.5" y="2.5" width="17" height="8" rx="2"/><rect x="25" y="4.5" width="1.6" height="4" rx=".8" opacity=".45"/></svg></span></div><i class="sty-home" aria-hidden="true"></i><i class="ld">Loading your page…</i><iframe title="Preview of your page" src="${X.esc(src)}" tabindex="-1"></iframe></div></div>
        <div class="sty-ctl">
          <div class="sty-tiles" role="radiogroup" aria-label="Style">${tiles}</div>
          <div class="sty-acc" role="radiogroup" aria-label="Accent colour">${A.map(([n, c]) => `<button type="button" class="sty-d" role="radio" data-c="${c}" style="--c:${c}" aria-label="${n}" title="${n}"></button>`).join("")}<label class="sty-d rb" id="sty-any" title="Any colour" aria-label="Any colour"><input type="color" id="sty-pick" value="${acc()}"></label></div>
          <div class="sty-msg" id="sty-msg" aria-live="polite"></div>
          <div class="sty-foot"><button type="button" class="sty-b" id="sty-x">${o.layoutOnly ? "Later" : "Cancel"}</button><button type="button" class="sty-b pri" id="sty-ok">${o.layoutOnly ? "Continue" : "Save"}</button></div>
        </div>`;
      document.body.appendChild(ov); document.documentElement.style.overflow = "hidden";
      requestAnimationFrame(() => ov.classList.add("on"));
      const ph = ov.querySelector(".sty-ph"), fr = ov.querySelector("iframe"), stage = ov.querySelector(".sty-stage");
      // the phone frame: a 390 × 844 page, scaled to the space left
      // a real phone: status bar on top (the page starts under it, like on an iPhone), screen corners that follow the frame
      const SB = 50;
      const fit = () => { const k = Math.min((stage.clientHeight - 24) / 844, (stage.clientWidth - 48) / 390, 1); ph.style.width = Math.round(390 * k) + "px"; ph.style.height = Math.round(844 * k) + "px";
        ph.style.setProperty("--k", k); ph.style.borderRadius = Math.round(54 * k) + "px"; fr.style.height = (844 - SB) + "px"; fr.style.top = Math.round(SB * k) + "px"; fr.style.transform = `scale(${k})`; };
      // status bar takes the page's own background, with dark or light text to match
      const bar = () => { const sb = ov.querySelector(".sty-sb"); let c = "";
        try { const d = frameWin && frameWin.document; if (d) { const cs = frameWin.getComputedStyle(d.body), ch = frameWin.getComputedStyle(d.documentElement); c = cs.backgroundColor !== "rgba(0, 0, 0, 0)" ? cs.backgroundColor : ch.backgroundColor; } } catch (e) {}
        if (!c || c === "rgba(0, 0, 0, 0)") c = /^#/.test(T[cur.id].bg) ? T[cur.id].bg : "#0b0c0f";
        sb.style.background = c; ph.style.background = c;
        const m = c.match(/\d+(\.\d+)?/g), rgb = m ? m.slice(0, 3).map(Number) : c.length >= 7 ? [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)) : [0, 0, 0];
        const light = (rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114) > 150; ph.classList.toggle("lt", light); };
      fit(); window.addEventListener("resize", fit);
      fr.addEventListener("load", () => { frameWin = fr.contentWindow; ov.querySelector(".ld")?.remove(); paint(); });
      const paint = () => {
        ov.querySelectorAll(".sty-t").forEach(b => b.setAttribute("aria-checked", String(b.dataset.th === cur.id)));
        ov.querySelectorAll(".sty-d[data-c]").forEach(b => b.setAttribute("aria-checked", String(acc() === b.dataset.c)));
        const own = !!cur.accent && !A.some(([, c]) => c === acc());
        ov.querySelector("#sty-any").setAttribute("aria-checked", String(own)); if (own) ov.querySelector("#sty-any").style.background = acc(); else ov.querySelector("#sty-any").style.background = "";
        try { frameWin?.rnxApplyTheme?.(cur, false, frameWin.document); } catch (e) {}
        bar(); setTimeout(bar, 350);
      };
      paint();
      const msg = t => { ov.querySelector("#sty-msg").textContent = t || ""; };
      const pick = ov.querySelector("#sty-pick");
      pick.addEventListener("input", () => { cur.accent = pick.value.toLowerCase(); cur.logo = false; msg(""); paint(); });
      ov.onclick = async e => {
        const th = e.target.closest("[data-th]"), d = e.target.closest(".sty-d[data-c]");
        if (th) { cur.id = th.dataset.th; cur.accent = null; msg(""); paint(); }
        else if (d) { cur.accent = d.dataset.c === T[cur.id].accent ? null : d.dataset.c; msg(""); paint(); }
      };
      // arrow keys move through the styles
      ov.querySelector(".sty-tiles").addEventListener("keydown", e => { if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return; const n = (ids.indexOf(cur.id) + (e.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length; cur.id = ids[n]; cur.accent = null; paint(); ov.querySelector(`[data-th="${cur.id}"]`).focus(); });
      const close = ok => { setTimeout(() => document.documentElement.classList.remove("rx-styling"), 240); window.removeEventListener("resize", fit); document.removeEventListener("keydown", onKey, true); document.documentElement.style.overflow = ""; ov.classList.remove("on"); setTimeout(() => ov.remove(), 220); done(ok); };
      const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); close(false); } };
      document.addEventListener("keydown", onKey, true);
      ov.querySelector("#sty-x").onclick = () => close(false);
      // saved straight away, no reload: the page behind takes the new style
      ov.querySelector("#sty-ok").onclick = async e => {
        const theme = cur.id === "carbon" && !cur.accent ? null : { id: cur.id, accent: cur.accent || null, logo: false };
        e.target.disabled = true; e.target.textContent = "Saving…";
        try { await X.upd("profiles", p.id, { theme }); p.theme = theme; rnxApplyTheme(theme); close(true); X.busy(true); X.busy(false, "Style saved"); }
        catch (er) { e.target.disabled = false; e.target.textContent = "Save"; msg("Couldn't save: " + er.message); }
      };
      ov.querySelector(`[data-th="${cur.id}"]`).focus({ preventScroll: true });
    });
  }

  return { PALETTE, logoColour, themeSheet };
};
