/* whatsthelink: "Your links" boxes, used at sign-up and in Edit profile.
   One box per link, the hint inside the box and the app's logo on the right.
   - Paste a full link: we keep only the username (and a link pasted in the wrong box moves to the right one).
   - Other links show the site's own logo once the address is typed.
   - A small tick when it looks right; a red outline and one short line only when it doesn't (checked when you leave the box).
   rnxLinks(container, { socials, email, idp, getToken }) -> { values(), collect() }
   values(): what's typed, as saved ({ socials, contact_email }). collect(): the same, or null after showing what's wrong. */
(function () {
  const C = window.RNX_CONFIG || {};
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // brand marks: Simple Icons (simpleicons.org, CC0)
  const ICON = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg>',
    email: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></g></svg>',
    website: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></g></svg>',
    store: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7.5h15l-1.1 12.3a2 2 0 0 1-2 1.7H7.6a2 2 0 0 1-2-1.7z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/></g></svg>'
  };
  // the social boxes: what's stored is always a full link
  const SOC = {
    instagram: { n: "Instagram", base: "https://instagram.com/", host: /(^|\.)instagram\.com$/i, ok: /^[A-Za-z0-9._]{1,30}$/, ph: "username" },
    tiktok: { n: "TikTok", base: "https://tiktok.com/@", host: /(^|\.)tiktok\.com$/i, ok: /^[A-Za-z0-9._]{2,24}$/, ph: "username", lookup: true },
    youtube: { n: "YouTube", base: "https://youtube.com/@", host: /(^|\.)(youtube\.com|youtu\.be)$/i, ok: /^[A-Za-z0-9._-]{3,30}$/, ph: "channel" },
    x: { n: "X", base: "https://x.com/", host: /(^|\.)(x|twitter)\.com$/i, ok: /^[A-Za-z0-9_]{1,15}$/, ph: "username", lookup: true },
    facebook: { n: "Facebook", base: "https://facebook.com/", host: /(^|\.)(facebook|fb)\.com$/i, ok: /^[A-Za-z0-9.-]{3,80}$/, ph: "page name or link", noAt: true }
  };
  const ORDER = ["instagram", "tiktok", "youtube", "x", "facebook"];
  const CSS = `
  .rxk{display:grid;gap:10px}
  .rxk-g{margin:10px 2px 2px;font:600 15px Barlow,system-ui,sans-serif;color:#f2f2ef}
  .rxk-g:first-child{margin-top:0}
  .rxk-box{position:relative;display:flex;align-items:center;height:58px;border:1px solid #2a2d35;border-radius:16px;background:#0d0e11;transition:border-color .15s,box-shadow .15s;cursor:text}
  .rxk-box:focus-within{border-color:#FF5A1F;box-shadow:0 0 0 3px rgba(255,90,31,.16)}
  .rxk-box.bad{border-color:#e8352f;box-shadow:none}
  .rxk-at{flex:none;padding-left:16px;font:500 16px Barlow,system-ui,sans-serif;color:#6c6f77}
  .rxk-box.full .rxk-at{display:none}
  .rxk-box input{flex:1;min-width:0;height:100%;padding:0 8px 0 6px;border:0;background:none;color:#f2f2ef;font:500 16px Barlow,system-ui,sans-serif;outline:none;box-shadow:none}
  .rxk-box.noat input,.rxk-box.full input{padding-left:16px}
  .rxk-box input::placeholder{color:#6c6f77}
  .rxk-ic{position:relative;flex:none;width:34px;height:34px;margin-right:12px;border-radius:50%;display:grid;place-items:center;color:#9a9ca3;background:#1d2026}
  .rxk-ic > svg{width:18px;height:18px}
  .rxk-ic img{width:20px;height:20px;border-radius:4px}
  .rxk-ic.site{background:#f2f2ef}
  .rxk-ic.instagram{background:radial-gradient(circle at 30% 107%,#fdf497 0,#fdf497 5%,#fd5949 45%,#d6249f 60%,#285aeb 90%)}
  .rxk-ic.instagram > svg{width:17px;height:17px;fill:#fff}
  .rxk-ic.tiktok{background:#000;box-shadow:inset 0 0 0 1px #2a2d35}
  .rxk-ic.tiktok > svg{width:16px;height:16px;fill:#fff;filter:drop-shadow(-1px -1px 0 #25f4ee) drop-shadow(1px 1px 0 #fe2c55)}
  .rxk-ic.youtube{background:#fff}
  .rxk-ic.youtube > svg{width:20px;height:20px;fill:#ff0000}
  .rxk-ic.x{background:#000;box-shadow:inset 0 0 0 1px #2a2d35}
  .rxk-ic.x > svg{width:15px;height:15px;fill:#fff}
  .rxk-ic.facebook{background:radial-gradient(circle,#fff 0 62%,transparent 64%)}
  .rxk-ic.facebook > svg{width:34px;height:34px;fill:#0866ff}
  .rxk-ok{position:absolute;right:-3px;bottom:-3px;width:15px;height:15px;border-radius:50%;background:#2fbf63;border:2px solid #0d0e11;display:grid;place-items:center;transform:scale(0);transition:transform .2s cubic-bezier(.2,.85,.25,1.4)}
  .rxk-ok svg{width:8px;height:8px}
  .rxk-box.ok .rxk-ok{transform:scale(1)}
  .rxk-err{margin:6px 4px 0;font-size:13.5px;line-height:1.35;color:#ff8a7a}
  .rxk-r.moved .rxk-box{animation:rxkHi .9s ease}
  @keyframes rxkHi{0%{border-color:#FF5A1F;box-shadow:0 0 0 4px rgba(255,90,31,.25)}100%{}}
  @media (prefers-reduced-motion:reduce){.rxk-ok{transition:none}.rxk-r.moved .rxk-box{animation:none}}`;
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const asUrl = v => { try { return new URL(/^https?:\/\//i.test(v) ? v : "https://" + v); } catch (e) { return null; } };
  const looksLink = v => /^https?:\/\//i.test(v) || /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(v);
  // a social box holds a link (not a username like louis.deletraz) when it has http, a path, or a social site's address
  const socLink = v => { if (/^https?:\/\//i.test(v) || /^[^\s/@]+\.[a-z]{2,}\//i.test(v)) return true; const u = asUrl(v); return !!(u && ORDER.some(k => SOC[k].host.test(u.hostname))); };
  // which social a pasted link belongs to
  const platformOf = v => { if (!socLink(v)) return ""; const u = asUrl(v); return u ? ORDER.find(k => SOC[k].host.test(u.hostname)) || "" : ""; };
  // what the box shows: { handle } or { full } (a link we can't shorten, like youtube.com/channel/…)
  function parse(k, v) {
    v = (v || "").trim(); if (!v) return { handle: "" };
    if (!socLink(v)) return { handle: v.replace(/^@/, "") };
    const u = asUrl(v); if (!u || !SOC[k].host.test(u.hostname)) return { full: v };
    const seg = u.pathname.split("/").filter(Boolean);
    if (k === "youtube" && !(seg[0] || "").startsWith("@")) return { full: v };
    if (k === "facebook" && (!seg[0] || /\.php$/i.test(seg[0]) || seg[0] === "people")) return { full: v };
    const h = (seg[0] || "").replace(/^@/, "");
    return h ? { handle: h } : { full: v };
  }
  const shown = (k, url) => { const p = parse(k, url); return p.full || p.handle; };
  const bare = v => String(v || "").replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  const site = v => { const t = (v || "").trim(); if (!t) return ""; return /^https?:\/\//i.test(t) ? t : "https://" + t.replace(/^\/+/, ""); };

  window.rnxLinks = function (el, o = {}) {
    if (!document.getElementById("rxk-css")) { const s = document.createElement("style"); s.id = "rxk-css"; s.textContent = CSS; document.head.appendChild(s); }
    const so = o.socials || {}, idp = o.idp || "rxk-";
    const box = (k, inner, cls) => `<div class="rxk-r" data-k="${k}"><label class="rxk-box ${cls || ""}">${inner}</label><div class="rxk-err" id="${idp}${k}-err" hidden></div></div>`;
    const socRow = k => { const s = SOC[k], v = shown(k, so[k]);
      return box(k, `${s.noAt ? "" : `<span class="rxk-at" aria-hidden="true">@</span>`}<input id="${idp}${k}" value="${esc(v)}" placeholder="${s.ph}" aria-label="${s.n}${s.noAt ? "" : " username"}" aria-describedby="${idp}${k}-err" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" data-form-type="other"><span class="rxk-ic ${k}">${ICON[k]}<i class="rxk-ok">${TICK}</i></span>`, (s.noAt ? "noat " : "") + (socLink(v) ? "full" : "")); };
    const plain = (k, val, attrs, ph, label) => box(k, `<input id="${idp}${k}" value="${esc(val || "")}" placeholder="${ph}" aria-label="${label}" aria-describedby="${idp}${k}-err" ${attrs} enterkeyhint="next"><span class="rxk-ic">${ICON[k]}<i class="rxk-ok">${TICK}</i></span>`, "noat");
    el.innerHTML = `<div class="rxk">
      <div class="rxk-g">Social profiles and contact</div>
      ${ORDER.map(socRow).join("")}
      ${plain("email", o.email, 'type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false"', "Contact email", "Contact email, shown on your page")}
      <div class="rxk-g">Other links</div>
      ${plain("website", bare(so.website), 'inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" data-form-type="other"', "Website", "Website")}
      ${plain("store", bare(so.store), 'inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" data-form-type="other"', "Merch store link", "Merch store link")}
    </div>`;
    el.querySelectorAll("input").forEach((i, n, all) => { if (n === all.length - 1) i.setAttribute("enterkeyhint", "done"); });
    const $ = k => el.querySelector(`#${idp}${k}`), rowOf = k => el.querySelector(`.rxk-r[data-k="${k}"]`), boxOf = k => rowOf(k).querySelector(".rxk-box");
    const found = {};   // X / TikTok: the account was looked up (true / false)
    const setErr = (k, msg) => { const e = el.querySelector(`#${idp}${k}-err`); e.textContent = msg || ""; e.hidden = !msg; boxOf(k).classList.toggle("bad", !!msg); $(k).setAttribute("aria-invalid", msg ? "true" : "false"); };
    // null = fine (or empty), otherwise the one line to show
    function problem(k) {
      const v = $(k).value.trim(); if (!v) return null;
      if (SOC[k]) {
        const p = parse(k, v);
        if (p.full) { const u = asUrl(p.full); return u && SOC[k].host.test(u.hostname) ? null : `That isn't a ${SOC[k].n} link.`; }
        if (!SOC[k].ok.test(p.handle)) return `That doesn't look like a ${SOC[k].n} ${k === "youtube" ? "channel" : "username"}.`;
        if (found[k + ":" + p.handle] === false) return `No ${SOC[k].n} account called @${p.handle}.`;
        return null;
      }
      if (k === "email") return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? null : "That email doesn't look right.";
      if (/@/.test(v) && !/\//.test(v.replace(/^https?:\/\//, ""))) return "That's an email address: put it in Contact email.";
      return looksLink(v) ? null : "That link doesn't look right.";
    }
    const tick = k => { const v = $(k).value.trim(); boxOf(k).classList.toggle("ok", !!v && !problem(k) && (!SOC[k]?.lookup || parse(k, v).full || found[k + ":" + parse(k, v).handle] !== false)); };
    // other links: the site's own logo
    const logo = k => { const ic = rowOf(k).querySelector(".rxk-ic"), v = $(k).value.trim(), u = looksLink(v) && !problem(k) ? asUrl(v) : null;
      const host = u && u.hostname.replace(/^www\./, "");
      if (ic.dataset.host === (host || "")) return; ic.dataset.host = host || "";
      if (!host) { ic.classList.remove("site"); ic.innerHTML = ICON[k] + `<i class="rxk-ok">${TICK}</i>`; return; }
      const img = new Image(); img.alt = ""; img.referrerPolicy = "no-referrer";
      img.onload = () => { if (ic.dataset.host !== host || img.naturalWidth < 16) return; ic.classList.add("site"); ic.innerHTML = ""; ic.append(img); ic.insertAdjacentHTML("beforeend", `<i class="rxk-ok">${TICK}</i>`); };
      img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
    };
    async function look(k) {
      const p = parse(k, $(k).value); if (!SOC[k].lookup || p.full || !SOC[k].ok.test(p.handle) || (k + ":" + p.handle) in found) return;
      try {
        const t = o.getToken ? await o.getToken() : null;
        const r = await fetch(`${C.url}/functions/v1/social?p=${k}&u=${encodeURIComponent(p.handle)}`, { headers: { apikey: C.key, Authorization: `Bearer ${t || C.key}` } });
        const j = r.ok ? await r.json() : {}; if (j.found === true || j.found === false) found[k + ":" + p.handle] = j.found;
      } catch (e) {}
      if (parse(k, $(k).value).handle === p.handle) { tick(k); if (found[k + ":" + p.handle] === false && document.activeElement !== $(k)) setErr(k, problem(k)); }
    }
    let lt = {};
    [...ORDER, "email", "website", "store"].forEach(k => {
      const i = $(k);
      i.addEventListener("input", () => {
        if (SOC[k]) {
          // a link from another platform pasted here: it goes to its own box (when that one is empty)
          const other = platformOf(i.value.trim());
          if (other && other !== k && !$(other).value.trim()) { $(other).value = shown(other, i.value.trim()); i.value = ""; boxOf(k).classList.remove("full", "ok"); fix(other); rowOf(other).classList.remove("moved"); void rowOf(other).offsetWidth; rowOf(other).classList.add("moved"); $(other).focus(); return; }
          fix(k);
        }
        setErr(k, ""); tick(k);
        if (k === "website" || k === "store") { clearTimeout(lt[k]); lt[k] = setTimeout(() => logo(k), 450); }
        if (SOC[k]?.lookup) { clearTimeout(lt[k]); lt[k] = setTimeout(() => look(k), 700); }
      });
      i.addEventListener("blur", () => { setErr(k, problem(k)); tick(k); });
      tick(k); if (k === "website" || k === "store") logo(k);
    });
    // a pasted profile link becomes the username
    function fix(k) {
      const i = $(k), p = parse(k, i.value);
      if (p.handle && socLink(i.value.trim())) i.value = p.handle;
      boxOf(k).classList.toggle("full", !!p.full);
    }
    const values = () => {
      const socials = {};
      ORDER.forEach(k => { const p = parse(k, $(k).value); const url = p.full ? site(p.full) : p.handle ? SOC[k].base + p.handle : ""; if (url) socials[k] = url; });
      const w = site($("website").value), s = site($("store").value);
      if (w) socials.website = w; if (s) socials.store = s;
      return { socials, contact_email: $("email").value.trim() || null };
    };
    return {
      values,
      collect() {
        let first = null;
        [...ORDER, "email", "website", "store"].forEach(k => { const m = problem(k); setErr(k, m); if (m && !first) first = k; });
        if (first) { $(first).focus(); return null; }
        return values();
      }
    };
  };
})();
