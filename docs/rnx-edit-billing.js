// whatsthelink editor: the subscription: payment page, "Make your page live" screen, reminder bar.
// Part of the editor (rnx-edit.js loads it). The editor's shared tools come in through X (X.R, X.sheet, X.api…).
(window.RXF = window.RXF || {}).billing = function (X) {
  async function billingCall(body) {
    const t = await X.token();
    const r = await fetch(`${X.C.url}/functions/v1/billing`, { method: "POST", headers: { apikey: X.C.key, Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify({ profile_id: X.R.profile.id, return_url: location.origin + location.pathname, ...body }) });
    const j = await r.json().catch(() => ({}));
    if (j.url) { location.href = j.url; return true; }
    alert("Couldn't open the payment page: " + (j.error || r.status)); return false;
  }
  async function billingRow() { try { return (await X.api(`billing?profile_id=eq.${X.R.profile.id}&select=status,trial_end,current_period_end,cancel_at,commitment_end`))[0] || null; } catch (e) { return null; } }
  // the plan: teams have their own (Race Hub Team, 19.90 USD a month), athletes Race Hub Standard (9.90)
  const PLAN = () => X.R.profile.kind === "team" ? { name: "Race Hub Team", price: "19.90" } : { name: "Race Hub Standard", price: "9.90" };
  const LIVE_SUB = ["active", "trialing", "past_due"];
  const dl = d => d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  async function billingSheet() {
    const b = await billingRow();
    if (b && LIVE_SUB.includes(b.status)) {
      const line = b.status === "trialing" ? "Free until your requested championship is live on your page. Nothing is charged before." : b.status === "past_due" ? "Your last payment didn't go through. Update your card to keep your page." : b.cancel_at ? `Cancelled: your page stays until ${dl(b.cancel_at)}.` : `Renews on ${dl(b.current_period_end)}.`;
      const go = await X.sheet("Your subscription", `<div class="rx-help" style="font-size:15px;color:#d5d6d9"><b>${PLAN().name}</b> · ${PLAN().price} USD a month</div><div class="rx-help">${X.esc(line)}</div>
        <div class="rx-help">Change your card, see your invoices or cancel on the secure Stripe page. ${b.commitment_end ? `Your plan runs 12 months, until ${X.esc(dl(b.commitment_end))}.` : ""}</div>`, { ok: "Manage subscription" });
      if (go) billingCall({ action: "portal" });
      return;
    }
    const go = await X.sheet("Subscribe", `<div class="rx-help" style="font-size:15px;color:#d5d6d9"><b>${PLAN().name}</b> · ${PLAN().price} USD a month, 12 months</div>
      <div class="rx-help">Your page, with calendars, timetables and where to watch updated automatically all season. You pay on Stripe's secure page; your invoices are emailed to you.</div>`, { ok: "Subscribe" });
    if (go) billingCall({ action: "checkout" });
  }
  // is the page live for fans? (subscribed, exempt, or billing switched off)
  let LIVE_P = null;
  function pageLive() {
    return LIVE_P || (LIVE_P = (async () => {
      if (!(await X.BILL_P)) return true;
      if (X.JUST_PAID) return true;   // just paid: Stripe's notice may still be on its way
      const b = await billingRow();
      if (b && LIVE_SUB.includes(b.status)) return true;
      if (X.R.profile.billing_exempt && await X.api("rpc/page_active", { method: "POST", body: JSON.stringify({ p: X.R.profile.id }) }).catch(() => false) === true) return true;
      return false;
    })());
  }
  const GATE_K = () => "rnx_gate_" + X.R.profile.id;
  const gateSeen = () => { try { localStorage.setItem(GATE_K(), String(Date.now())); } catch (e) {} };
  const gateToday = () => { try { return Date.now() - (+localStorage.getItem(GATE_K()) || 0) < 864e5; } catch (e) { return false; } };
  // a small picture of their own page, as fans see it: photo, title, next race
  function pagePreview() {
    const p = X.R.profile, photo = p.hero_url || p.photo_url, fp = p.photo_pos || {};
    const D = window.RNX || {}, today = new Date().toISOString().slice(0, 10);
    const next = (D.events || []).filter(e => (e.e || e.s) >= today).sort((a, b) => a.s.localeCompare(b.s))[0];
    const when = next ? new Date(next.s + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
    const lgUrl = next && D.logo ? D.logo[next.series] : "";
    const ser = next && (D.series || []).find(x => x.slug === next.series);
    return `<div class="rx-pv" aria-hidden="true">
      <div class="rx-pv-ph"${photo ? ` style="background-image:url('${X.esc(photo)}');background-position:${isFinite(fp.x) ? fp.x : 50}% ${isFinite(fp.y) ? fp.y : 35}%"` : ""}></div>
      <div class="rx-pv-t"><b>${p.kind === "team" ? (w => w.length > 1 ? `${X.esc(w.slice(0, -1).join(" "))} <em>${X.esc(w[w.length - 1])}</em>` : X.esc(w[0] || ""))(String(p.display_name || "").toUpperCase().split(/\s+/)) : `${X.esc((p.first_name || p.display_name || "").toUpperCase())} <em>RACE HUB</em>`}</b><small>${X.esc(X.R.pageUrl.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</small></div>
      ${next ? `<div class="rx-pv-n">${lgUrl ? `<img src="${X.esc(lgUrl)}" alt="">` : ""}<span><small>Next race${ser ? " · " + X.esc(ser.name) : ""}</small><b>${X.esc(next.name)}</b></span><i>${X.esc(when)}</i></div>` : ""}
    </div>`;
  }
  // the subscribe screen. It opens from "Make your page live", when they share their link before it's live,
  // and on its own at most once a day; otherwise the small bar is enough.
  async function billingGate(o = {}) {
    if (X.ROLE !== "owner") return true;   // editors: the owner takes care of the subscription
    if (await pageLive()) { gateBar(false); return true; }
    if (!o.force && (gateToday() || document.querySelector(".rxe.on"))) { gateBar(true); return false; }
    if (document.getElementById("rx-gate")) return false;
    gateSeen(); gateBar(false);
    const pend = (await X.api(`championship_requests?profile_id=eq.${X.R.profile.id}&status=in.(pending,adding)&select=name&order=created_at.asc&limit=1`).catch(() => []))[0];
    window.rnxThumbBtn && window.rnxThumbBtn("", "rx-gate-css", "");   // shared sheet styles
    pvCss();
    const TICK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#FF5A1F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    const ov = document.createElement("div"); ov.className = "rxe"; ov.id = "rx-gate"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Make your page live");
    ov.innerHTML = `<div class="rxe-back"></div><div class="rxe-box">
      <div class="rxe-h"><div><small>${o.reason === "share" ? "Before you share it" : "Your page is ready"}</small><b>Make your page live</b></div></div>
      <div class="rxe-b">
        ${pagePreview()}
        ${o.reason === "share" ? `<div class="rx-help" style="font-size:15px;color:#d5d6d9">Until it's live, fans who open your link see "This page isn't active yet".</div>` : ""}
        <div style="display:grid;gap:10px;font-size:15.5px;color:#d5d6d9">${["Calendars and interactive timetables, updated automatically all season", "Broadcast and live timing for every race", "Your car, team and races: one link to share with partners, fans, family and friends"].map(t => `<div style="display:flex;gap:10px;align-items:flex-start">${TICK}<span>${t}</span></div>`).join("")}</div>
        <div style="padding:14px 16px;border-radius:14px;background:#17191e;border:1px solid #2a2d34"><div style="font:700 26px 'Barlow Condensed',sans-serif;color:#f2f2ef">${PLAN().price} USD <span style="font:500 15px Barlow,sans-serif;color:#9a9ca3">a month · 12 months</span></div><div style="color:#9a9ca3;font-size:13.5px;margin-top:4px">${pend ? `Nothing is charged until ${X.esc(pend.name)} is live on your page.` : "Pay on Stripe's secure page. Invoices are emailed to you."}</div></div>
      </div>
      <div class="rxe-f"><button type="button" id="rx-gate-later">Not now</button><button type="button" class="pri" id="rx-gate-go">Make it live</button></div>
      <button type="button" class="rx-gate-out" id="rx-gate-out">Log out</button></div>`;
    document.body.appendChild(ov); requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("on")));
    ov.querySelector("#rx-gate-out").onclick = () => { X.S.set(null); localStorage.removeItem("rnx_profile"); location.replace(X.R.pageUrl); };
    const close = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 300); document.removeEventListener("keydown", onKey, true); gateBar(true); };
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    document.addEventListener("keydown", onKey, true);
    // not now: they keep editing, with the small bar; the screen comes back when they share, or tomorrow
    ov.querySelector("#rx-gate-later").onclick = close;
    ov.querySelector("#rx-gate-go").onclick = async e => { e.target.disabled = true; e.target.textContent = "Opening…"; if (!(await billingCall({ action: "checkout" }))) { e.target.disabled = false; e.target.textContent = "Make it live"; } };
    ov.querySelector("#rx-gate-go").focus();
    return false;
  }
  // after copying or sharing their link: if fans can't see the page yet, say so
  const afterShare = () => pageLive().then(l => { if (!l) billingGate({ force: true, reason: "share" }); });
  function pvCss() {
    if (document.getElementById("rx-pv-css")) return;
    const st = document.createElement("style"); st.id = "rx-pv-css"; st.textContent = `
      .rx-pv{position:relative;border-radius:16px;overflow:hidden;background:#111317;border:1px solid #2a2d34;aspect-ratio:16/10;display:flex;flex-direction:column;justify-content:flex-end}
      .rx-pv-ph{position:absolute;inset:0;background:#1a1c21 center/cover no-repeat}
      .rx-pv-ph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,9,11,0) 35%,rgba(8,9,11,.92) 100%)}
      .rx-pv-t{position:relative;padding:0 14px 10px}
      .rx-pv-t b{display:block;font:800 26px/1 'Barlow Condensed',sans-serif;letter-spacing:.01em;color:#f4f4f2}
      .rx-pv-t b em{font-style:normal;color:#FF5A1F}
      .rx-pv-t small{display:block;margin-top:4px;font:500 12px Barlow,sans-serif;color:#9a9ca3}
      .rx-pv-n{position:relative;display:flex;align-items:center;gap:10px;margin:0 10px 10px;padding:8px 10px;border-radius:12px;background:rgba(20,21,26,.82);border:1px solid rgba(255,255,255,.08);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
      .rx-pv-n img{width:30px;height:30px;object-fit:contain;flex:none}
      .rx-pv-n span{flex:1;min-width:0;display:grid}
      .rx-pv-n small{font:600 10.5px Barlow,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#9a9ca3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .rx-pv-n b{font:700 15px Barlow,sans-serif;color:#f2f2ef;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .rx-pv-n i{font:700 14px 'Barlow Condensed',sans-serif;font-style:normal;color:#f2f2ef;white-space:nowrap}`;
    document.head.appendChild(st);
  }
  // the reminder bar while they explore before subscribing
  function gateBar(on) {
    document.getElementById("rx-gatebar")?.remove();
    if (!on || X.ROLE !== "owner") return;
    if (!document.getElementById("rx-gatebar-css")) { const st = document.createElement("style"); st.id = "rx-gatebar-css"; st.textContent = `
      #rx-gatebar{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translate(-50%,-16px);opacity:0;z-index:950;display:flex;align-items:center;gap:14px;max-width:calc(100vw - 20px);padding:7px 7px 7px 16px;border-radius:999px;background:rgba(14,15,19,.62);-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);border:1px solid rgba(255,90,31,.5);box-shadow:0 10px 34px rgba(0,0,0,.45),0 0 0 4px rgba(255,90,31,.08),inset 0 1px 0 rgba(255,255,255,.06);font:600 14px Barlow,system-ui,sans-serif;letter-spacing:.01em;color:#f4f4f2;white-space:nowrap;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .35s}
      body.rx-view #rx-gatebar,body.rx-on #rx-gatebar{opacity:0;pointer-events:none}
      #rx-gatebar.on{transform:translate(-50%,0);opacity:1}
      #rx-gatebar i{width:8px;height:8px;border-radius:50%;background:#FF5A1F;box-shadow:0 0 0 4px rgba(255,90,31,.18);flex:none}
      #rx-gatebar button{height:36px;padding:0 16px;border:0;border-radius:999px;background:#FF5A1F;color:#fff;font:700 14px Barlow,system-ui,sans-serif;cursor:pointer}
      @media (prefers-reduced-motion:reduce){#rx-gatebar{transition:opacity .15s}}
      .rx-gate-out{display:block;margin:0 auto calc(10px + env(safe-area-inset-bottom));padding:6px 12px;border:0;background:none;color:#7d808a;font:500 13px Barlow,system-ui,sans-serif;cursor:pointer}`; document.head.appendChild(st); }
    const bar = document.createElement("div"); bar.id = "rx-gatebar"; bar.setAttribute("role", "status");
    bar.innerHTML = `<i></i><span>Your page isn’t live yet</span><button type="button">Make it live</button>`;
    bar.querySelector("button").onclick = () => billingGate({ force: true });
    document.body.appendChild(bar); requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add("on")));
  }
  // back from Stripe
  try { const q = new URLSearchParams(location.search).get("billing"); if (q) { history.replaceState(null, "", location.pathname + location.hash); setTimeout(() => { X.busy(true); X.busy(false, q === "done" ? "Thanks! Your subscription is set up." : "No payment made."); }, 900); } } catch (e) {}
  let DISC = [];
  return { billingCall, billingRow, LIVE_SUB, dl, billingSheet, LIVE_P, pageLive, GATE_K, gateSeen, gateToday, pagePreview, billingGate, afterShare, pvCss, gateBar, DISC };
};
