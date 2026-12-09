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
  const W = 'fill="#fff"';
  const ICON = {
    instagram: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="3.9" fill="none" stroke="#fff" stroke-width="2"/><circle cx="17.2" cy="6.8" r="1.2" ${W}/></svg>`,
    tiktok: `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${W} d="M16.6 3c.4 2.2 1.7 3.6 3.9 3.8v3.1c-1.4.1-2.7-.3-3.9-1v6.4c0 3.6-2.6 5.7-5.6 5.7A5.5 5.5 0 0 1 5.5 15.5c0-3.4 3-5.9 6.3-5.4v3.2c-1.5-.4-3.1.6-3.1 2.2 0 1.3 1 2.3 2.3 2.3 1.4 0 2.4-.9 2.4-2.7V3z"/></svg>`,
    youtube: `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${W} d="M10 15V9l5.2 3z"/></svg>`,
    x: `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${W} d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg>`,
    facebook: `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${W} d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.3H7.4V14h2.8v8z"/></svg>`,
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
  .rxk-ic svg{width:18px;height:18px}
  .rxk-ic img{width:20px;height:20px;border-radius:4px}
  .rxk-ic.site{background:#f2f2ef}
  .rxk-ic.instagram{background:radial-gradient(circle at 30% 107%,#fdf497 0,#fd5949 45%,#d6249f 60%,#285aeb 90%)}
  .rxk-ic.tiktok,.rxk-ic.x{background:#000;box-shadow:inset 0 0 0 1px #33363e}
  .rxk-ic.youtube{background:#ff0033}
  .rxk-ic.facebook{background:#1877f2}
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
