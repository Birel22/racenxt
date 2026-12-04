// whatsthelink editor: the guided tour after sign-up.
// Part of the editor (rnx-edit.js loads it). The editor's shared tools come in through X (X.R, X.sheet, X.api…).
(window.RXF = window.RXF || {}).tour = function (X) {
  // ---------- first visit after creating the page: a short guided tour ----------
  async function tour(done, fin = {}) {
    try { localStorage.removeItem("rnx_tour"); localStorage.removeItem("rnx_tour_slug"); } catch (e) {}
    // first the style (layout only), then the tour on a page that already looks like theirs
    if (fin.style && !fin.styled) { fin.styled = true; await fin.style(); }
    const steps = [
      { el: ".rx-edit-b", t: "Your profile", d: "Your photo, name, logo and social links. Tap Edit profile any time to change them." },
      { el: "#rx-share", t: "Share your page", d: "Your page link. Copy it in one tap for your bio, or to share." },
      { el: "#rx-season", t: "Your season", d: "The championships you race in, with your car and race number. Races, schedules, broadcast and live timing are automated." },
      { el: "#rx-partners", t: "Your partners", d: "Add your partners' logos." },
      { el: "#rx-tab-share", t: "Share", d: "Ready-made social media content for your race weekend. One tap, then post." },
    ].filter(x => document.querySelector(x.el));
    // the last step: their page exactly as fans will see it (Fan view switches back with "Edit" at the top)
    if (fin.preview && X.R.entries.length) steps.push({ fan: true, t: "This is your page", d: fin.live ? "Exactly what fans see. Tap Preview at the bottom any time to see it again." : "Exactly what fans will see. Make it live to share it with your fans, partners, family and friends." });
    if (!steps.length) return done && done();
    const ov = document.createElement("div"); ov.className = "rx-tour"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-labelledby", "rx-tour-t");
    ov.innerHTML = `<div class="rx-tour-hole"></div><div class="rx-tour-card"></div>`;
    document.body.appendChild(ov);
    const hole = ov.firstChild, card = ov.lastChild, prevFocus = document.activeElement;
    let i = 0;
    const place = () => {
      if (steps[i].fan) return;
      const el = document.querySelector(steps[i].el); if (!el) return;
      const r = el.getBoundingClientRect(), pad = 6, vh = window.innerHeight;
      Object.assign(hole.style, { top: r.top - pad + "px", left: r.left - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px", borderRadius: (parseFloat(getComputedStyle(el).borderRadius) || 12) + pad + "px" });
      const ch = card.offsetHeight, below = vh - r.bottom - pad - 16;
      card.style.top = (below >= ch + 8 ? r.bottom + pad + 14 : Math.max(12, r.top - pad - 14 - ch)) + "px";
    };
    const show = () => {
      const st = steps[i], last = i === steps.length - 1;
      const dots = `<div class="rx-tour-top"><span class="rx-tour-n">${i + 1} of ${steps.length}</span><span class="rx-tour-dots" aria-hidden="true">${steps.map((_, k) => `<i class="${k < i ? "done" : k === i ? "on" : ""}"></i>`).join("")}</span></div>`;
      if (st.fan) {
        // their real page, scrollable, with the card at the bottom
        fin.preview(true); ov.classList.add("fan"); hole.style.display = "none"; document.body.classList.add("rx-tour-on");
        card.innerHTML = `${dots}<h2 id="rx-tour-t">${st.t}</h2><p>${st.d}</p>
          <div class="rx-tour-btns">${fin.live ? `<button type="button" class="rx-tour-next">Start editing</button>` : `<button type="button" class="rx-tour-skip">Not now</button><button type="button" class="rx-tour-next">Make my page live</button>`}</div>`;
        card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
        card.querySelector(".rx-tour-skip")?.addEventListener("click", () => { X.gateSeen(); end(); X.gateBar(true); });
        card.querySelector(".rx-tour-next").onclick = () => { end(); if (!fin.live) X.billingGate({ force: true }); };
        card.querySelector(".rx-tour-next").focus({ preventScroll: true, focusVisible: false });
        return;
      }
      const el = document.querySelector(st.el);
      const hasFan = steps[steps.length - 1].fan;
      card.innerHTML = `${dots}
        <h2 id="rx-tour-t">${st.t}</h2><p>${st.d}</p>
        <div class="rx-tour-btns">${last ? "" : `<button type="button" class="rx-tour-skip">Skip tour</button>`}<button type="button" class="rx-tour-next">${last ? "Start editing" : steps[i + 1].fan ? "See my page" : "Next"}</button></div>`;
      card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
      // skipping still ends on their page, so they see what fans will see
      card.querySelector(".rx-tour-skip")?.addEventListener("click", async () => { if (hasFan) { if (fin.style && !fin.styled) { fin.styled = true; ov.style.visibility = "hidden"; await fin.style(); ov.style.visibility = ""; } i = steps.length - 1; show(); } else end(); });
      card.querySelector(".rx-tour-next").onclick = async () => {
        if (last) return end();
        // before their page: pick a style (the tour waits behind the picker)
        if (steps[i + 1].fan && fin.style && !fin.styled) { fin.styled = true; ov.style.visibility = "hidden"; await fin.style(); ov.style.visibility = ""; }
        i++; show();
      };
      const r = el.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 260) el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      place(); setTimeout(place, 350); setTimeout(place, 700);
      card.querySelector(".rx-tour-next").focus({ preventScroll: true, focusVisible: false });
    };
    const onKey = e => {
      if (e.key === "Escape") { e.stopPropagation(); end(); }
      if (e.key === "Tab") { const f = [...card.querySelectorAll("button")]; const k = f.indexOf(document.activeElement); if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    };
    function end() {
      window.removeEventListener("resize", place); window.removeEventListener("scroll", place); document.removeEventListener("keydown", onKey, true);
      ov.remove(); document.body.classList.remove("rx-tour-on"); if (ov.classList.contains("fan")) fin.preview(false); window.scrollTo({ top: 0, behavior: "smooth" }); prevFocus?.focus?.({ preventScroll: true }); done && done();
    }
    window.addEventListener("resize", place); window.addEventListener("scroll", place, { passive: true }); document.addEventListener("keydown", onKey, true);
    show();
  }

  return { tour };
};
