/* whatsthelink sign-in: email first, then a 6-digit code by email. No passwords.
   An email with an account gets its code straight away; a new email first asks for first name, last name and phone (optional).
   rnxAuth(container, { note, email, signinOnly, signinTitle, onSession(session) }) draws it into container.
   Sessions are { access_token, refresh_token, expires_at }. */
(function () {
  const C = window.RNX_CONFIG;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const H = { apikey: C.key, "Content-Type": "application/json" };
  const sess = j => ({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() / 1000 + (j.expires_in || 3600) });
  const css = `
  .rxa{width:100%;max-width:400px;margin:0 auto;display:grid;gap:14px;text-align:left}
  .rxa h2{font:700 28px/1.05 'Barlow Condensed',Barlow,sans-serif;text-transform:uppercase;letter-spacing:.01em;margin:0}
  .rxa .sub{color:#a9abb2;font-size:15px;line-height:1.45;margin:-4px 0 4px}
  .rxa .sub b{color:#f4f4f2;font-weight:600;overflow-wrap:anywhere}
  .rxa-fd{position:relative;display:block}
  .rxa-fd input{width:100%;height:56px;padding:0 54px 0 16px;background:#0d0e11;border:1px solid #2a2d35;border-radius:14px;color:#f4f4f2;font:500 16px Barlow,system-ui,sans-serif;box-sizing:border-box;transition:border-color .15s,box-shadow .15s}
  .rxa-fd input::placeholder{color:#6c6f77}
  .rxa-fd input:focus{outline:none;border-color:#FF5A1F;box-shadow:0 0 0 3px rgba(255,90,31,.16)}
  .rxa-fd input[aria-invalid="true"]{border-color:#e8352f}
  .rxa-fd .ic{position:absolute;right:12px;top:50%;transform:translateY(-50%);width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:#1d2026;color:#9a9ca3;pointer-events:none}
  .rxa-fd .ic svg{width:16px;height:16px}
  .rxa-fd .opt{position:absolute;right:16px;top:50%;transform:translateY(-50%);font-size:13px;color:#6c6f77;pointer-events:none}
  .rxa .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .rxa .two .rxa-fd input{padding-right:16px}
  .rxa .b{height:52px;border-radius:14px;border:1px solid #33363e;background:#1b1c22;color:#f4f4f2;font:700 16px Barlow,system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;transition:filter .15s,opacity .15s}
  .rxa .b.pri{background:#FF5A1F;border-color:#FF5A1F;color:#fff}
  .rxa .b.pri:hover{filter:brightness(1.06)}
  .rxa .b:disabled{opacity:.7;cursor:default}
  .rxa .b .sp{width:16px;height:16px;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:50%;animation:rxaSp .8s linear infinite}
  @keyframes rxaSp{to{transform:rotate(360deg)}}
  .rxa .msg{font-size:14px;color:#a9abb2;line-height:1.4;margin:-4px 0 0}
  .rxa .msg:empty{display:none}
  .rxa .msg.bad{color:#ff8a7a}.rxa .msg.ok{color:#7ddf9a}
  .rxa .fine{font-size:13.5px;color:#7d808a;line-height:1.45;text-align:center;margin:2px 0 0}
  .rxa .who{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 6px 0 14px;border:1px solid #2a2d35;border-radius:14px;background:#16181d;font-size:15px}
  .rxa .who span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rxa .lnk{background:none;border:0;color:#FF5A1F;font:600 14.5px Barlow,sans-serif;cursor:pointer;padding:0 10px;min-height:44px}
  .rxa .lnk:disabled{color:#7d808a;cursor:default}
  .rxa .row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:-4px}
  .rxa-cd{position:relative;display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:2px 0}
  .rxa-cd i{height:62px;display:grid;place-items:center;border:1px solid #2a2d35;border-radius:12px;background:#0d0e11;font:700 32px 'Barlow Condensed',Barlow,sans-serif;font-style:normal;color:#f4f4f2;transition:border-color .15s,background .15s}
  .rxa-cd i.f{border-color:#3d4049}
  .rxa-cd i.on{border-color:#FF5A1F;box-shadow:0 0 0 3px rgba(255,90,31,.16)}
  .rxa-cd i.on:empty::after{content:"";width:2px;height:28px;background:#FF5A1F;animation:rxaBl 1s steps(1) infinite}
  @keyframes rxaBl{50%{opacity:0}}
  .rxa-cd input{position:absolute;inset:0;width:100%;height:100%;opacity:0;border:0;padding:0;font-size:16px;color:transparent;background:none;caret-color:transparent}
  .rxa-cd.bad i{border-color:#e8352f;animation:rxaNo .38s}
  .rxa-cd.good i{border-color:#5fcf6e;background:rgba(95,207,110,.08)}
  @keyframes rxaNo{20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(3px)}}
  .rxa-in{animation:rxaIn .32s cubic-bezier(.2,.85,.25,1)}
  @keyframes rxaIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  @media (prefers-reduced-motion:reduce){.rxa-in,.rxa-cd.bad i{animation:none}.rxa-cd i.on:empty::after{animation:none}}
  .rxa-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(5,6,8,.72);display:flex;align-items:flex-end;justify-content:center}
  .rxa-box{width:100%;max-width:440px;max-height:92dvh;overflow-y:auto;background:#16181d;border:1px solid #2a2d35;border-radius:22px 22px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));animation:rxaUp .32s cubic-bezier(.2,.85,.25,1)}
  @media (min-width:700px){.rxa-ov{align-items:center}.rxa-box{border-radius:22px}}
  @keyframes rxaUp{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
  @media (prefers-reduced-motion:reduce){.rxa-box{animation:none}}
  .rxa label{display:grid;gap:6px;font:600 13px Barlow,system-ui,sans-serif;color:#a9abb2}
  .rxa input.code{width:100%;min-height:56px;background:#0d0e11;border:1px solid #2a2d35;border-radius:14px;color:#f4f4f2;letter-spacing:.5em;text-align:center;font:700 28px 'Barlow Condensed',Barlow,sans-serif;padding:0 0 0 .5em;box-sizing:border-box}
  .rxa input.code:focus{outline:none;border-color:#FF5A1F}
  .rxa-x{width:36px;height:36px;border-radius:50%;border:1px solid #2f323a;background:#1f2228;color:#f4f4f2;cursor:pointer;display:grid;place-items:center}
  .rxa-sb{display:grid;gap:12px}
  .rxa-sb section{display:grid;gap:8px;padding:14px;border:1px solid #2a2d35;border-radius:14px;background:#1b1c22}
  .rxa-sb h3{margin:0;font:700 15px Barlow,system-ui,sans-serif;display:flex;align-items:center;gap:8px}
  .rxa-sb p{margin:0;color:#a9abb2;font-size:14px;line-height:1.4}
  .rxa-sb .b{height:44px;font-size:15px}
  .rxa-sb .b.bad{color:#ff8a7a;border-color:#5a2e2a;background:transparent}
  .rxa-sb .danger{border-color:#3a2523}
  .rxa .tag{font:700 11px Barlow,sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:2px 8px;border-radius:999px;background:#2a2d35;color:#a9abb2}
  .rxa .tag.on{background:rgba(64,190,110,.18);color:#7ddf9a}
  .rxa-dev{display:grid;gap:6px}
  .rxa-dev .d{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid #26282e}
  .rxa-dev .d:last-child{border-bottom:0}
  .rxa-dev .d span{display:grid;gap:2px;min-width:0}.rxa-dev small{color:#8e919b;font-size:12.5px}
  .rxa-qr{display:flex;gap:12px;align-items:center;font-size:14px;color:#c9cad0;line-height:1.45}
  .rxa-qr img{width:132px;height:132px;flex:none;background:#fff;border-radius:10px;padding:6px;box-sizing:border-box}
  .rxa-qr code{font-size:12px;color:#f4f4f2;word-break:break-all}
  .rxa-qr a{color:#FF5A1F}`;
  const style = () => { if (!document.getElementById("rxa-css")) { const s = document.createElement("style"); s.id = "rxa-css"; s.textContent = css; document.head.appendChild(s); } };
  const post = (path, body, token) => fetch(`${C.url}/auth/v1/${path}`, { method: "POST", headers: { ...H, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  const MAIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>';
  const busy = (b, on, label) => { b.disabled = on; b.innerHTML = on ? `<span class="sp" aria-hidden="true"></span>${label}` : label; };

  window.rnxAuth = function (el, o = {}) {
    style();
    let email = (o.email || localStorage.getItem("rnx_last_email") || "").toLowerCase();
    const show = (txt, cls) => { const m = el.querySelector(".msg"); if (m) { m.className = "msg" + (cls ? " " + cls : ""); m.textContent = txt || ""; } };
    const okMail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

    // 1) the email
    function start(note, cls) {
      el.innerHTML = `<form class="rxa rxa-in" novalidate>
        <div><h2>${esc(o.signinTitle || "Sign in or sign up")}</h2></div>
        <div class="sub">Enter your email. We'll send you a 6-digit code: no password needed.</div>
        <label class="rxa-fd"><input id="rxa-e" type="email" inputmode="email" autocomplete="username email" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="Email address" aria-label="Email address" value="${esc(email)}"><span class="ic">${MAIL}</span></label>
        <div class="msg${cls ? " " + cls : ""}" role="status">${note ? esc(note) : ""}</div>
        <button class="b pri" id="rxa-go">Continue</button>
      </form>`;
      const f = el.querySelector("form"), e = el.querySelector("#rxa-e");
      e.oninput = () => { e.removeAttribute("aria-invalid"); if (el.querySelector(".msg.bad")) show(""); };
      f.onsubmit = async ev => {
        ev.preventDefault();
        const v = e.value.trim().toLowerCase();
        if (!okMail(v)) { e.setAttribute("aria-invalid", "true"); show("Type your email address, like name@example.com.", "bad"); e.focus(); return; }
        email = v; try { localStorage.setItem("rnx_last_email", email); } catch (er) {}
        const b = el.querySelector("#rxa-go"); busy(b, true, "Continue");
        let has = null;
        try { const q = await fetch(`${C.url}/rest/v1/rpc/email_has_account`, { method: "POST", headers: { ...H, Authorization: `Bearer ${C.key}` }, body: JSON.stringify({ p_email: email }) }); if (q.ok) has = await q.json(); } catch (er) {}
        if (has === false) { busy(b, false, "Continue"); if (o.signinOnly) return show("No account with this email.", "bad"); return create(); }
        // has an account (or we couldn't tell): send the code; the server never creates an account here
        const r = await post("otp", { email, create_user: false });
        busy(b, false, "Continue");
        if (r.ok) return code();
        if (r.status === 429) return show("Too many codes in a short time. Wait a minute and try again.", "bad");
        if (has === null && !o.signinOnly) return create();   // the account check failed and no account was found: sign up
        show("Couldn't send the code. Check the address and try again.", "bad");
      };
      if (!email) e.focus({ preventScroll: true });
    }

    // 2) new email: who you are, then the code confirms the address
    function create(note) {
      el.innerHTML = `<form class="rxa rxa-in" novalidate>
        <div><h2>Create your account</h2></div>
        <div class="who"><span>${esc(email)}</span><button type="button" class="lnk" id="rxa-chg">Change</button></div>
        <div class="two">
          <label class="rxa-fd"><input id="rxa-fn" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" placeholder="First name" aria-label="First name"></label>
          <label class="rxa-fd"><input id="rxa-ln" autocomplete="family-name" autocapitalize="words" enterkeyhint="next" placeholder="Last name" aria-label="Last name"></label>
        </div>
        <label class="rxa-fd"><input id="rxa-ph" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="go" placeholder="Phone number" aria-label="Phone number, optional"><span class="opt">Optional</span></label>
        <div class="msg" role="status">${note ? esc(note) : ""}</div>
        <button class="b pri" id="rxa-go">Send my code</button>
        <p class="fine">We'll email you a 6-digit code to confirm it's you.</p>
      </form>`;
      const f = el.querySelector("form"), fn = el.querySelector("#rxa-fn"), ln = el.querySelector("#rxa-ln"), ph = el.querySelector("#rxa-ph");
      el.querySelector("#rxa-chg").onclick = () => start();
      [fn, ln, ph].forEach(i => i.oninput = () => { i.removeAttribute("aria-invalid"); show(""); });
      f.onsubmit = async ev => {
        ev.preventDefault();
        if (!fn.value.trim()) { fn.setAttribute("aria-invalid", "true"); show("Type your first name.", "bad"); fn.focus(); return; }
        if (!ln.value.trim()) { ln.setAttribute("aria-invalid", "true"); show("Type your last name.", "bad"); ln.focus(); return; }
        const phone = ph.value.trim();
        if (phone && !/^\+?[0-9 ()./-]{6,20}$/.test(phone)) { ph.setAttribute("aria-invalid", "true"); show("Check the phone number, or leave it empty.", "bad"); ph.focus(); return; }
        const b = el.querySelector("#rxa-go"); busy(b, true, "Send my code");
        const data = { first_name: fn.value.trim(), last_name: ln.value.trim(), ...(phone ? { phone } : {}) };
        const r = await post("otp", { email, create_user: true, data });
        busy(b, false, "Send my code");
        if (r.ok) return code();
        show(r.status === 429 ? "Too many codes in a short time. Wait a minute and try again." : "Couldn't send the code. Try again in a moment.", "bad");
      };
      fn.focus({ preventScroll: true });
    }

    // 3) the code: six boxes, checked as soon as the 6th digit is in
    function code(again) {
      el.innerHTML = `<form class="rxa rxa-in" novalidate>
        <div><h2>Check your email</h2></div>
        <div class="sub">We sent a 6-digit code to <b>${esc(email)}</b>.</div>
        <div class="rxa-cd" id="rxa-cd"><i></i><i></i><i></i><i></i><i></i><i></i>
          <input id="rxa-c" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" enterkeyhint="done" aria-label="6-digit code from the email"></div>
        <div class="msg${again ? " ok" : ""}" role="status">${again ? "New code sent." : ""}</div>
        <div class="row"><button type="button" class="lnk" id="rxa-back" style="padding-left:0">Use another email</button><button type="button" class="lnk" id="rxa-again"></button></div>
        <p class="fine">Not there? Check your spam folder.</p>
      </form>`;
      const box = el.querySelector("#rxa-cd"), c = el.querySelector("#rxa-c"), cells = [...box.querySelectorAll("i")], again2 = el.querySelector("#rxa-again");
      const paint = () => { const v = c.value, focus = document.activeElement === c; cells.forEach((x, i) => { x.textContent = v[i] || ""; x.classList.toggle("f", !!v[i]); x.classList.toggle("on", focus && i === Math.min(v.length, 5)); }); };
      // "Send a new code" after 30 seconds
      let left = 30, t = null;
      const tick = () => { again2.disabled = left > 0; again2.textContent = left > 0 ? `New code in 0:${String(left).padStart(2, "0")}` : "Send a new code"; if (left-- <= 0) clearInterval(t); };
      t = setInterval(tick, 1000); tick();
      let checking = false;
      const go = async () => {
        const v = c.value.replace(/\D/g, ""); if (v.length < 6 || checking) return;
        checking = true; show("Checking…");
        let r = await post("verify", { type: "email", email, token: v });
        if (!r.ok) r = await post("verify", { type: "signup", email, token: v });   // a brand-new account's first code
        checking = false;
        if (!r.ok) {
          box.classList.remove("bad"); void box.offsetWidth; box.classList.add("bad");
          show("That code doesn't work. Check it, or send a new one.", "bad");
          c.value = ""; paint(); c.focus(); return;
        }
        box.classList.remove("bad"); box.classList.add("good"); show("");
        clearInterval(t);
        const s = await second(sess(await r.json()));
        if (!s) return start("Sign-in cancelled.");
        o.onSession(s);
      };
      c.oninput = () => { c.value = c.value.replace(/\D/g, "").slice(0, 6); box.classList.remove("bad"); if (el.querySelector(".msg.bad")) show(""); paint(); if (c.value.length === 6) go(); };
      c.onfocus = c.onblur = paint;
      el.querySelector("form").onsubmit = ev => { ev.preventDefault(); go(); };
      el.querySelector("#rxa-back").onclick = () => { clearInterval(t); start(); };
      again2.onclick = async () => {
        again2.disabled = true;
        const r = await post("otp", { email, create_user: false });
        if (r.ok) { clearInterval(t); return code(true); }
        again2.disabled = false;
        show(r.status === 429 ? "Too many codes in a short time. Wait a minute and try again." : "Couldn't send a new code. Try again in a moment.", "bad");
      };
      paint(); c.focus({ preventScroll: true });
    }

    // accounts with two-step sign-in: the authenticator code comes next (null if cancelled)
    async function second(s) {
      const f = await window.rnxNeedsSecondStep(s.access_token);
      return f ? await window.rnxMfaVerify({ token: s.access_token, factor: f }) : s;
    }
    start(o.note);
  };

  // ---------- 2-step sign-in (authenticator app) ----------
  const jwtAal = t => { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal || "aal1"; } catch (e) { return "aal1"; } };
  const authGet = (path, token) => fetch(`${C.url}/auth/v1/${path}`, { headers: { apikey: C.key, Authorization: `Bearer ${token}` } }).then(r => r.ok ? r.json() : null);
  const totpOf = u => ((u && u.factors) || []).filter(f => f.factor_type === "totp");
  window.rnxNeedsSecondStep = async token => { if (jwtAal(token) === "aal2") return null; const u = await authGet("user", token); return totpOf(u).find(f => f.status === "verified") || null; };

  // ask for the 6-digit code from the authenticator app; resolves with the new (aal2) session, or null if cancelled
  window.rnxMfaVerify = function ({ token, factor, title, sub }) {
    style();
    return new Promise(resolve => {
      const ov = document.createElement("div"); ov.className = "rxa-ov";
      ov.innerHTML = `<div class="rxa-box" role="dialog" aria-modal="true" aria-labelledby="rxa-mt"><form class="rxa" id="rxa-mf" novalidate>
        <h2 id="rxa-mt">${esc(title || "Two-step sign-in")}</h2><div class="sub">${esc(sub || "Open your authenticator app and type the 6-digit code for whatsthelink.")}</div>
        <label>Code from your app<input id="rxa-mc" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••"></label>
        <button class="b pri" id="rxa-mok">Continue</button><button type="button" class="b" id="rxa-mx">Cancel</button>
        <div class="msg" id="rxa-mm"></div></form></div>`;
      document.body.appendChild(ov);
      const c = ov.querySelector("#rxa-mc"), m = ov.querySelector("#rxa-mm");
      const close = v => { ov.remove(); resolve(v); };
      ov.querySelector("#rxa-mx").onclick = () => close(null);
      const go = async () => {
        const code = c.value.replace(/\D/g, ""); if (code.length !== 6) { m.className = "msg bad"; m.textContent = "Type the 6 digits."; return; }
        const b = ov.querySelector("#rxa-mok"); b.disabled = true;
        const ch = await post(`factors/${factor.id}/challenge`, {}, token);
        const cj = ch.ok ? await ch.json() : null;
        const r = cj ? await post(`factors/${factor.id}/verify`, { challenge_id: cj.id, code }, token) : null;
        b.disabled = false;
        if (r && r.ok) return close(sess(await r.json()));
        m.className = "msg bad"; m.textContent = "That code doesn't work. Codes change every 30 seconds: use the one on screen now."; c.select();
      };
      c.oninput = () => { c.value = c.value.replace(/\D/g, "").slice(0, 6); if (c.value.length === 6) go(); };
      ov.querySelector("#rxa-mf").onsubmit = e => { e.preventDefault(); go(); };
      setTimeout(() => c.focus(), 50);
    });
  };

  // set up the authenticator app; resolves with the new (aal2) session, or null if cancelled
  window.rnxMfaEnroll = async function ({ token, required }) {
    style();
    const u = await authGet("user", token);
    for (const f of totpOf(u).filter(f => f.status !== "verified")) await fetch(`${C.url}/auth/v1/factors/${f.id}`, { method: "DELETE", headers: { apikey: C.key, Authorization: `Bearer ${token}` } });
    const r = await post("factors", { factor_type: "totp", friendly_name: "whatsthelink " + new Date().toISOString().slice(0, 10), issuer: "whatsthelink" }, token);
    if (!r.ok) { alert("Couldn't start the set-up. Try again in a minute."); return null; }
    const f = await r.json(), qr = f.totp?.qr_code || "", secret = f.totp?.secret || "", uri = f.totp?.uri || "";
    return new Promise(resolve => {
      const ov = document.createElement("div"); ov.className = "rxa-ov";
      ov.innerHTML = `<div class="rxa-box" role="dialog" aria-modal="true" aria-labelledby="rxa-et"><form class="rxa" id="rxa-ef" novalidate>
        <h2 id="rxa-et">${required ? "Secure your admin" : "Two-step sign-in"}</h2>
        <div class="sub">${required ? "Admin access needs a second step. " : ""}Use an authenticator app: the iPhone <b>Passwords</b> app, Google Authenticator or 1Password.</div>
        <div class="rxa-qr">${qr ? `<img src="${qr.startsWith("data:") ? qr : "data:image/svg+xml;utf8," + encodeURIComponent(qr)}" alt="QR code to scan with your authenticator app">` : ""}<div><b>1.</b> Scan this code with the app${uri ? ` (on this phone: <a href="${esc(uri)}">open in the app</a>)` : ""}.<br><small>Or type this key: <code>${esc(secret.replace(/(.{4})/g, "$1 ").trim())}</code></small></div></div>
        <label><span><b>2.</b> Type the 6-digit code the app shows</span><input id="rxa-ec" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••"></label>
        <button class="b pri" id="rxa-eok">Turn on</button><button type="button" class="b" id="rxa-ex">${required ? "Sign out" : "Cancel"}</button>
        <div class="msg" id="rxa-em"></div></form></div>`;
      document.body.appendChild(ov);
      const c = ov.querySelector("#rxa-ec"), m = ov.querySelector("#rxa-em");
      const close = v => { ov.remove(); resolve(v); };
      ov.querySelector("#rxa-ex").onclick = () => close(null);
      const go = async () => {
        const code = c.value.replace(/\D/g, ""); if (code.length !== 6) { m.className = "msg bad"; m.textContent = "Type the 6 digits from the app."; return; }
        const b = ov.querySelector("#rxa-eok"); b.disabled = true;
        const ch = await post(`factors/${f.id}/challenge`, {}, token), cj = ch.ok ? await ch.json() : null;
        const v = cj ? await post(`factors/${f.id}/verify`, { challenge_id: cj.id, code }, token) : null;
        b.disabled = false;
        if (v && v.ok) { m.className = "msg ok"; m.textContent = "Two-step sign-in is on."; const s = sess(await v.json()); return setTimeout(() => close(s), 700); }
        m.className = "msg bad"; m.textContent = "That code doesn't work. Use the code the app shows right now."; c.select();
      };
      c.oninput = () => { c.value = c.value.replace(/\D/g, "").slice(0, 6); if (c.value.length === 6) go(); };
      ov.querySelector("#rxa-ef").onsubmit = e => { e.preventDefault(); go(); };
    });
  };

  // ---------- Security: two-step, devices, delete account ----------
  const device = ua => {
    ua = ua || ""; const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Device";
    const br = /Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
    return br ? `${os} · ${br}` : os;
  };
  const ago = d => { const s = (Date.now() - new Date(d)) / 1000; return s < 120 ? "now" : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : Math.round(s / 86400) === 1 ? "yesterday" : `${Math.round(s / 86400)} days ago`; };
  window.rnxSecurity = function ({ getToken, onSession, email }) {
    style();
    const rpc = async (fn, body) => { const t = await getToken(); const r = await fetch(`${C.url}/rest/v1/rpc/${fn}`, { method: "POST", headers: { ...H, Authorization: `Bearer ${t}` }, body: JSON.stringify(body || {}) }); if (!r.ok) { const x = await r.json().catch(() => ({})); throw new Error(x.message || "failed"); } return r.status === 204 ? null : r.json(); };
    const ov = document.createElement("div"); ov.className = "rxa-ov";
    const close = () => ov.remove();
    ov.innerHTML = `<div class="rxa-box rxa-sec" role="dialog" aria-modal="true" aria-labelledby="rxa-st"><div class="rxa">
      <div class="row"><h2 id="rxa-st">Security</h2><button type="button" class="rxa-x" id="rxa-sx" aria-label="Close"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
      <div id="rxa-sb" class="rxa-sb"><div class="msg">Loading…</div></div></div></div>`;
    document.body.appendChild(ov);
    ov.querySelector("#rxa-sx").onclick = close;
    ov.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    const draw = async () => {
      const t = await getToken(), u = await authGet("user", t), f = totpOf(u).find(x => x.status === "verified");
      let ses = []; try { ses = await rpc("my_sessions"); } catch (e) {}
      ov.querySelector("#rxa-sb").innerHTML = `
        <section><h3>Two-step sign-in <span class="tag ${f ? "on" : ""}">${f ? "On" : "Off"}</span></h3><p>${f ? "After the code by email, we also ask for the code from your authenticator app." : "Adds a code from an authenticator app after the code by email. Recommended."}</p>
          <button type="button" class="b" id="rxa-s2">${f ? "Turn off" : "Turn on"}</button></section>
        <section><h3>Your devices</h3><div class="rxa-dev">${ses.map(s => `<div class="d"><span><b>${esc(device(s.user_agent))}</b><small>${s.current ? "This device" : "Last used " + ago(s.last_used)}${s.ip ? " · " + esc(s.ip) : ""}</small></span>${s.current ? "" : `<button type="button" class="lnk" data-end="${s.id}">Sign out</button>`}</div>`).join("") || `<div class="msg">No other device.</div>`}</div>
          ${ses.filter(s => !s.current).length ? `<button type="button" class="b" id="rxa-sall">Sign out everywhere else</button>` : ""}</section>
        <section class="danger"><h3>Delete my account</h3><p>Deletes your account and the pages you own, with their races, partners and events. This can't be undone.</p>
          <button type="button" class="b bad" id="rxa-sdel">Delete my account</button></section>
        <div class="msg" id="rxa-sm"></div>`;
      const msg = (txt, cls) => { const m = ov.querySelector("#rxa-sm"); m.className = "msg " + (cls || ""); m.textContent = txt; };
      ov.querySelector("#rxa-s2").onclick = async () => {
        if (f) {
          if (!confirm("Turn off two-step sign-in? Your account will be protected by the code by email only.")) return;
          let tok = await getToken();
          if (jwtAal(tok) !== "aal2") { const s = await window.rnxMfaVerify({ token: tok, factor: f, title: "Confirm it's you" }); if (!s) return; onSession(s); tok = s.access_token; }
          const r = await fetch(`${C.url}/auth/v1/factors/${f.id}`, { method: "DELETE", headers: { apikey: C.key, Authorization: `Bearer ${tok}` } });
          if (!r.ok) return msg("Couldn't turn it off. Sign in again and retry.", "bad");
          msg("Two-step sign-in is off.", "ok");
        } else {
          const s = await window.rnxMfaEnroll({ token: await getToken() }); if (s) { onSession(s); msg("Two-step sign-in is on.", "ok"); }
        }
        draw();
      };
      ov.querySelectorAll("[data-end]").forEach(b => b.onclick = async () => { try { await rpc("end_my_session", { sid: b.dataset.end }); draw(); } catch (e) { msg("Couldn't sign that device out.", "bad"); } });
      const all = ov.querySelector("#rxa-sall"); if (all) all.onclick = async () => { const r = await fetch(`${C.url}/auth/v1/logout?scope=others`, { method: "POST", headers: { ...H, Authorization: `Bearer ${await getToken()}` } }); msg(r.ok ? "Signed out everywhere else." : "Couldn't do it. Try again.", r.ok ? "ok" : "bad"); draw(); };
      ov.querySelector("#rxa-sdel").onclick = async () => {
        const w = prompt("This deletes your account and the pages you own, for good.\nType DELETE to confirm:");
        if ((w || "").trim().toUpperCase() !== "DELETE") return;
        try { await rpc("delete_my_account"); } catch (e) { return msg(/Admin/.test(e.message) ? "Admin accounts can't be deleted from the app." : "Couldn't delete the account. Try again.", "bad"); }
        try { localStorage.removeItem("rnx_sess"); localStorage.removeItem("rnx_profile"); } catch (e) {}
        alert("Your account has been deleted."); location.href = (window.RNX_BASE || "/") + "app.html";
      };
    };
    draw();
  };
})();
