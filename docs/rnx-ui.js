// whatsthelink shared UI pieces: photo framing (drag + zoom with live previews) and logo cropping (AI finds the logo, you adjust).
// Units & time format, from the time zone set on the visitor's phone:
//  · 12-hour clock: US, English-speaking Canada, Australia, New Zealand, India, Pakistan, Bangladesh, Philippines, Egypt, Saudi Arabia
//  · imperial units: US (plus Liberia, Myanmar); the UK: mph for speeds, metric for the rest
//  · everyone else: 24-hour clock and metric. The car spec sheet has a Metric / Imperial switch, remembered on that device.
(function () {
  let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  const lang = String((navigator.languages && navigator.languages[0]) || navigator.language || "").toLowerCase();
  const US = /^(America\/(New_York|Detroit|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Nome|Yakutat|Adak|Boise|Menominee|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)|Pacific\/(Honolulu|Guam|Saipan)|America\/Puerto_Rico|US\/.+)$/.test(tz);
  const CA = /^America\/(Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Glace_Bay|Goose_Bay|Whitehorse|Yellowknife|Iqaluit|Rankin_Inlet|Resolute|Cambridge_Bay|Inuvik|Dawson|Dawson_Creek|Fort_Nelson|Creston|Swift_Current|Atikokan|Blanc-Sablon|Nipigon|Thunder_Bay|Rainy_River|Pangnirtung)$/.test(tz);
  const H12 = US || (CA && !lang.startsWith("fr")) || /^(Australia\/.+|Pacific\/(Auckland|Chatham)|Asia\/(Kolkata|Calcutta|Karachi|Dhaka|Manila|Riyadh)|Africa\/Cairo)$/.test(tz);
  const IMP = US || /^(Africa\/Monrovia|Asia\/(Yangon|Rangoon))$/.test(tz);
  const UK = /^Europe\/(London|Belfast)$/.test(tz);
  const get = () => { try { return localStorage.getItem("rnx_units"); } catch (e) { return null; } };
  const nf = n => Math.round(n).toLocaleString("en-US");
  const U = {
    us: H12,      // kept for the US-English time style ("3:10 PM")
    h12: H12,
    imperial() { const v = get(); return v ? v === "imperial" : IMP; },
    mph() { const v = get(); return v ? v === "imperial" : (IMP || UK); },
    setUnits(v) { try { localStorage.setItem("rnx_units", v); } catch (e) {} },
    // "15:10" -> "3:10 PM" where the 12-hour clock is used, unchanged elsewhere
    hm(t) { if (!H12 || !/^\d{1,2}:\d{2}/.test(t || "")) return t; let [h, m] = t.split(":").map(Number); const ap = h < 12 ? "AM" : "PM"; h = h % 12 || 12; return `${h}:${String(m).padStart(2, "0")} ${ap}`; },
    tOpts(extra) { return Object.assign(H12 ? { hour: "numeric", minute: "2-digit", hourCycle: "h12" } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, extra || {}); },
    weight(v) { return v.weight_kg ? (U.imperial() ? `${nf(v.weight_kg * 2.20462)} lb` : `${nf(v.weight_kg)} kg`) : v.weight; },
    top(v) { return v.top_speed_kmh ? (U.mph() ? `${nf(v.top_speed_kmh * 0.621371)} mph` : `${v.top_speed_kmh} km/h`) : v.top_speed; },
    dims(v) {
      if (!U.imperial()) return v.dimensions;
      const i = mm => nf(mm / 25.4);
      if (v.length_mm && v.width_mm && v.height_mm) return `${i(v.length_mm)} × ${i(v.width_mm)} × ${i(v.height_mm)} in${v.wheelbase_mm ? `, wheelbase ${i(v.wheelbase_mm)} in` : ""}`;
      if (v.wheelbase_mm && /bike/.test(v.kind || "")) return `Wheelbase ${i(v.wheelbase_mm)} in`;
      return v.dimensions;
    },
    convertible(v) { return !!(v && (v.weight_kg || v.top_speed_kmh || v.length_mm || v.wheelbase_mm)); }
  };
  window.RNX_U = U;
})();
(function () {
  const C = window.RNX_CONFIG;
  const CSS = `
  .rxf{display:grid;gap:12px;font:14px Barlow,system-ui,sans-serif;color:#a9abb2}
  .rxf-views{display:flex;justify-self:center;gap:4px;margin:0 auto;padding:4px;border-radius:999px;background:#0d0e11;border:1px solid #3b3e47}
  .rxf-views button{height:32px;padding:0 14px;border:0;border-radius:999px;background:none;color:#a9abb2;font:600 13.5px Barlow,system-ui,sans-serif;cursor:pointer}
  .rxf-views button[aria-checked="true"]{background:#f4f4f2;color:#0b0c0f}
  .rxf-main.desk{max-width:100%}
  .rxf-main{position:relative;width:100%;max-width:340px;margin:0 auto;border-radius:16px;overflow:hidden;background:#000;touch-action:none;cursor:grab;border:1px solid #3b3e47}
  .rxf-main:active{cursor:grabbing}
  .rxf img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;user-select:none;-webkit-user-drag:none;pointer-events:none}
  .rxf-shade{position:absolute;left:0;right:0;bottom:0;height:38%;background:linear-gradient(to top,rgba(0,0,0,.75),transparent);pointer-events:none}
  .rxf-name{position:absolute;left:14px;bottom:12px;font:700 22px 'Barlow Condensed',sans-serif;color:#fff;text-transform:uppercase;pointer-events:none}
  .rxf-name em{font-style:normal;color:#FF5A1F}
  .rxf-hint{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:rgba(0,0,0,.6);color:#fff;border-radius:999px;padding:6px 12px;font-size:13px;pointer-events:none;white-space:nowrap}
  .rxf-row{display:flex;align-items:center;gap:12px}
  .rxf-row input[type=range]{flex:1;accent-color:#FF5A1F;min-height:0;padding:0;border:0;background:none}
  /* editors (photo, logo): the house style, see DESIGN.md */
  .rxe{position:fixed;inset:0;z-index:1200;display:flex;align-items:flex-end;justify-content:center}
  .rxe-back{position:absolute;inset:0;background:rgba(5,6,8,.7);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);opacity:0;transition:opacity .28s ease}
  .rxe-box{position:relative;width:100%;max-width:540px;max-height:96dvh;transition-property:transform,opacity;background:#16181d;border:1px solid #2c2f37;border-bottom:0;border-radius:22px 22px 0 0;display:flex;flex-direction:column;color:#f2f2ef;font:16px Barlow,system-ui,sans-serif;box-shadow:0 -18px 50px rgba(0,0,0,.5);transform:translateY(100%);transition:transform .32s cubic-bezier(.2,.85,.25,1)}
  .rxe.on .rxe-back{opacity:1}.rxe.on .rxe-box{transform:none}
  @media (min-width:700px){.rxe{align-items:center}.rxe-box{border-bottom:1px solid #2c2f37;border-radius:22px;max-height:92dvh;transform:translateY(12px) scale(.97);opacity:0;transition:transform .24s cubic-bezier(.2,.85,.25,1),opacity .2s ease;box-shadow:0 24px 70px rgba(0,0,0,.55)}.rxe.on .rxe-box{opacity:1}}
  @media (prefers-reduced-motion:reduce){.rxe-box,.rxe-back{transition:opacity .15s ease !important}.rxe-box{transform:none !important}}
  .rxe-h{flex:none;display:flex;align-items:flex-start;gap:12px;padding:16px 20px 14px;border-bottom:1px solid #24262d}
  .rxe-h > div{flex:1;min-width:0}
  .rxe-h small{display:block;font:700 12px/1 'Barlow Condensed',sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#FF5A1F}
  .rxe-h b{display:block;margin-top:6px;font:700 24px/1.1 'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.01em}
  .rxe-x{flex:none;width:36px;height:36px;border-radius:50%;border:1px solid #2f323a;background:#1f2228;color:#9a9ca3;cursor:pointer;display:grid;place-items:center}
  .rxe-x svg{width:16px;height:16px}
  .rxe-b{flex:1 1 auto;min-height:0;overflow-y:auto;padding:16px 20px;display:grid;gap:16px;align-content:start}
  .rxe-f{flex:none;display:flex;gap:10px;padding:14px 20px calc(14px + env(safe-area-inset-bottom));border-top:1px solid #24262d}
  .rxe-f button{flex:1;height:48px;border-radius:14px;border:1px solid #2f323a;background:#1d2026;color:#f2f2ef;font:600 15px Barlow,system-ui,sans-serif;cursor:pointer}
  .rxe-f button.pri{background:#FF5A1F;border-color:#FF5A1F;color:#fff}
  .rxe-f button:disabled{opacity:.5;cursor:default}
  .rxe-lbl{font:700 12px/1 'Barlow Condensed',sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#9a9ca3;margin-bottom:8px}
  .rxt{width:132px;aspect-ratio:16/10;border-radius:12px;overflow:hidden;position:relative;background:#15161b;border:1px solid #3b3e47;flex:none}
  .rxt img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .rxtile{display:grid;grid-template-columns:120px minmax(0,1fr);gap:14px;align-items:center;padding:10px;border-radius:16px;background:#121318;border:1px solid #23252c}
  .rxtile .rxt-btn,.rxtile .rxt{width:120px}
  .rxtile-t{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0}
  .rxtile-t > b{font:600 14px Barlow,system-ui,sans-serif;color:#e9e9e6;margin-bottom:2px}
  .rxtile-h{font:500 12px/1.35 Barlow,system-ui,sans-serif;color:#8e919b}
  .rxtile-b{height:30px;padding:0 12px;border-radius:999px;border:1px solid #33363e;background:#1b1c22;color:#e9e9e6;font:600 13px Barlow,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
  .rxtile-b:hover{border-color:#4a4d56} .rxtile-b:focus-visible,.rxtile-x:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
  .rxtile-x{background:none;border:0;padding:0;color:#FF5A1F;font:600 12.5px Barlow,system-ui,sans-serif;cursor:pointer}
  .rxt.rxt-st{aspect-ratio:auto;border:1px solid #3b3e47} .rxt.rxt-st .rxl-stage img.lg{right:auto;bottom:auto;height:auto;object-fit:contain} .rxt.rxt-st .rxl-stage img.ph{inset:0}
  .rxt.rxt-lg{background:#0d0e11;background-image:linear-gradient(45deg,#17191e 25%,transparent 25%,transparent 75%,#17191e 75%),linear-gradient(45deg,#17191e 25%,transparent 25%,transparent 75%,#17191e 75%);background-size:14px 14px;background-position:0 0,7px 7px}
  .rxt .rxt-logo{position:absolute;inset:14% 12%;width:76%;height:72%;object-fit:contain}
  .rxt.rxt-pv .rxt-pvlg{position:absolute;inset:auto;top:6%;left:4.4%;width:25.1%;height:auto;object-fit:contain;object-position:left top;filter:drop-shadow(0 1px 4px rgba(0,0,0,.45))}
  .rxl-warn{display:flex;align-items:flex-start;gap:10px;padding:10px 10px 10px 12px;border-radius:12px;border:1px solid rgba(242,178,15,.28);background:rgba(242,178,15,.06);font-size:13px;line-height:1.4;color:#a9abb2}
  .rxl-warn[hidden]{display:none}
  .rxl-warn > svg{width:18px;height:18px;flex:none;margin-top:1px;color:#f2b20f}
  .rxl-warn > span{flex:1;min-width:0;display:grid;gap:1px} .rxl-warn b{color:#f2f2ef;font-weight:600;font-size:13.5px}
  .rxl-wb{flex:none;align-self:center;height:32px;padding:0 12px;border-radius:999px;border:1px solid #3a3d46;background:#1d2026;color:#f2f2ef;font:600 13px Barlow,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
  .rxl-wb:hover{border-color:#50545e}
  .rxt-btn{display:block;padding:0;border:0;background:none;border-radius:12px;cursor:pointer;flex:none;font:inherit;color:inherit}
  .rxt-btn:hover .rxt{border-color:#5a5d66} .rxt-btn:hover .rxt-empty{border-color:#5a5d66;color:#c9cbd0}
  .rxt-btn:focus-visible{outline:2px solid #FF5A1F;outline-offset:3px}
  .rxt-empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1.5px dashed #3b3e47;border-radius:inherit;color:#8e919b;font:600 13px Barlow,system-ui,sans-serif;background:#15161b}
  .rxt-empty svg{width:22px;height:22px}
  .rxt-empty.rxt-disc svg{width:auto;height:20px;max-width:58px}
  .rxl-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:14px;background:#0d0e11;border:1px solid #2a2d35}
  .rxl-seg button{min-height:44px;border:0;border-radius:10px;background:transparent;color:#9a9ca3;font:600 15px Barlow,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:background .15s,color .15s}
  .rxl-seg button i{width:16px;height:16px;border-radius:50%;border:1px solid #4a4d56;flex:none}
  .rxl-seg button[aria-checked="true"]{background:#23262d;color:#f2f2ef}
  .rxl-seg button:focus-visible,.rxf-views button:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
  /* logo editor: "Logo" (frame it) and "Preview" side by side, same size; colours below; size below */
  .rxe-b.rxl-b{display:flex;flex-direction:column;gap:14px}
  .rxl-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
  .rxl-cell{display:grid;gap:6px;min-width:0;align-content:start}
  .rxl-cap{display:flex;align-items:center;justify-content:space-between;gap:6px;height:22px;font:700 11px/1 'Barlow Condensed',sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#9a9ca3}
  .rxl-box{position:relative;aspect-ratio:5/6;border-radius:14px;overflow:hidden;background:#0b0c0f;border:1px solid #2c2f37;display:grid;place-items:center}
  .rxl-box.ck{background-color:#0d0e11;background-image:linear-gradient(45deg,#17191e 25%,transparent 25%,transparent 75%,#17191e 75%),linear-gradient(45deg,#17191e 25%,transparent 25%,transparent 75%,#17191e 75%);background-size:14px 14px;background-position:0 0,7px 7px}
  .rxl-box > img.cur{max-width:80%;max-height:60%;object-fit:contain}
  #rxl-crop{position:absolute;inset:0;display:grid;place-items:center}
  #rxl-crop .rxc{display:block}
  #rxl-crop .rxc-stage{display:block;width:auto;border-radius:6px}
  #rxl-crop .rxc-stage img{width:auto;max-width:none}
  #rxl-crop .rxc-msg{display:none}
  .rxl-msg{min-height:24px;font-size:12px;line-height:1.3;color:#a9abb2;text-align:center;display:grid;place-items:center}
  .rxl-mini{justify-self:center;display:flex;gap:2px;padding:2px;border-radius:999px;background:#0d0e11;border:1px solid #2a2d35}
  .rxl-mini button{height:22px;padding:0 10px;border:0;border-radius:999px;background:none;color:#8e919b;font:700 10px/1 Barlow,sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
  .rxl-mini button[aria-checked="true"]{background:#f2f2ef;color:#0b0c0f}
  .rxl-mini button:focus-visible{outline:2px solid #FF5A1F;outline-offset:1px}
  /* the preview is the page at scale: same proportions, same logo size, same title size */
  /* the photo block exactly like the fan page: same shape, everything sized from its width (cqw), same theme colours */
  .rxl-stage{position:relative;width:100%;aspect-ratio:5/6;overflow:hidden;background:var(--panel,#1d2026);container-type:inline-size}
  .rxl-stage.desk{aspect-ratio:860/440;border-radius:6px}
  .rxl-stage > img.ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .rxl-stage::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(var(--bg-rgb,13,14,17),.7) 0%,rgba(var(--bg-rgb,13,14,17),0) 30%),linear-gradient(0deg,rgba(var(--bg-rgb,13,14,17),.95) 0%,rgba(var(--bg-rgb,13,14,17),.55) 45%,rgba(var(--bg-rgb,13,14,17),0) 75%)}
  .rxl-stage.desk::after{background:linear-gradient(90deg,rgba(var(--bg-rgb,13,14,17),.92) 0%,rgba(var(--bg-rgb,13,14,17),.55) 45%,rgba(var(--bg-rgb,13,14,17),0) 75%),linear-gradient(0deg,rgba(var(--bg-rgb,13,14,17),.85) 0%,rgba(var(--bg-rgb,13,14,17),0) 45%)}
  .rxl-stage .lg{position:absolute;z-index:1;top:3.8cqw;left:4.4cqw;width:calc(25.1cqw * var(--lgs,1));max-width:38%;height:auto;filter:drop-shadow(0 2px 8px rgba(0,0,0,.4))}
  .rxl-stage.desk .lg{top:2.9cqw;left:3.4cqw;width:calc(18.3cqw * var(--lgs,1));max-width:45%}
  html[data-mode="light"] .rxl-stage .lg[src*="-white."]{filter:brightness(0)}
  .rxl-stage .nm{position:absolute;z-index:1;left:4.4cqw;right:4.4cqw;bottom:3.8cqw;color:var(--text,#f2f2ef);text-transform:uppercase;pointer-events:none}
  .rxl-stage .nm{text-align:left}
  .rxl-stage .nm-t{display:block}
  .rxl-stage .nm-k{display:block;font:600 3.9cqw/1 'Barlow Condensed',sans-serif;letter-spacing:.3em;color:var(--accent-ink,var(--accent,#ff9a1f));margin:0 0 1.7cqw}
  .rxl-stage .nm-f{display:block;font:500 7cqw/1 'Barlow Condensed',sans-serif;letter-spacing:.04em;white-space:nowrap;margin:0 0 .5cqw}
  .rxl-stage .nm-l{display:block;font:800 13.5cqw/.92 'Barlow Condensed',sans-serif;letter-spacing:.005em}
  .rxl-stage .nm-t.team .nm-l{font-size:12cqw;text-wrap:balance}
  .rxl-stage .nm-soc{display:flex;gap:1.64cqw;margin-top:2.2cqw}
  .rxl-stage .nm-soc i{flex:none;width:7.65cqw;height:7.65cqw;border-radius:50%;box-sizing:border-box;background:rgba(var(--tint,255,255,255),.1);border:1px solid rgba(var(--tint,255,255,255),.18)}
  .rxl-stage.desk .nm{left:3.4cqw;right:3.4cqw;bottom:3.4cqw}
  .rxl-stage.desk .nm-k{font-size:2.3cqw;margin-bottom:1cqw}
  .rxl-stage.desk .nm-f{font-size:4.3cqw}
  .rxl-stage.desk .nm-l{font-size:8.4cqw}
  .rxl-stage.desk .nm-t.team .nm-l{font-size:7.6cqw}
  .rxl-stage.desk .nm-soc{gap:.98cqw;margin-top:1.95cqw}
  .rxl-stage.desk .nm-soc i{width:4.15cqw;height:4.15cqw}
  .rxl-stage.pt{aspect-ratio:auto;height:100%;background:#0b0c0f;display:flex;align-items:center;justify-content:center;padding:0 6%}
  .rxl-stage.pt.desk{height:100%}
  .rxl-seg button{min-height:42px}
  .rxl-size{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;font:600 13px Barlow,system-ui,sans-serif;color:#9a9ca3}
  .rxl-size input{width:100%;min-width:0;margin:0;accent-color:#FF5A1F;height:30px}
  .rxl-size output{min-width:42px;text-align:right;color:#f2f2ef;font-variant-numeric:tabular-nums}
  .rxl-stage.pt::after{display:none}
  .rxl-stage .pt-bar{width:100%;display:flex;flex-wrap:nowrap;align-items:center;justify-content:center;gap:16px;padding:14px 12px;border:1px solid #23262d;border-radius:12px;background:#121419}
  .rxl-stage .pt-bar span{display:none;font:600 9px 'Barlow Condensed',sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#7d808a}
  .rxl-stage.desk .pt-bar span{display:block}
  .rxl-stage .pt-bar img{position:static;display:block;flex:0 1 auto;min-width:0;height:20px;width:auto;max-width:84px;max-height:none;object-fit:contain;opacity:.85;filter:none}
  .rxl-stage .pt-bar img.lg{opacity:1;outline:1.5px dashed rgba(255,90,31,.7);outline-offset:5px;border-radius:2px}
  .rxl-stage.desk .pt-bar{gap:22px;padding:12px 14px}
  .rxl-stage.desk .pt-bar img{height:18px;max-width:72px}
  .rxl-stage .busy{position:absolute;z-index:2;inset:0;display:grid;place-items:center;background:rgba(13,14,17,.55);color:#f2f2ef;font:600 14px Barlow,system-ui,sans-serif;text-align:center;padding:16px}
  .rxl-steps{display:flex;gap:8px;align-items:center;font:600 13.5px Barlow,system-ui,sans-serif;color:#8e919b}
  .rxl-steps b{color:#f2f2ef}
  .rxl-link{background:none;border:0;padding:0;color:#FF5A1F;font:600 14px Barlow,system-ui,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
  .rxc{display:grid;gap:10px;font:14px Barlow,system-ui,sans-serif;color:#a9abb2}
  .rxc-stage{position:relative;width:100%;border-radius:12px;overflow:hidden;background:#0b0c0f;touch-action:none;user-select:none}
  .rxc-stage img{display:block;width:100%;height:auto;pointer-events:none;-webkit-user-drag:none}
  .rxc-box{position:absolute;border:2px solid #FF5A1F;box-shadow:0 0 0 9999px rgba(0,0,0,.6);cursor:move;border-radius:4px}
  .rxc-h{position:absolute;width:22px;height:22px;background:#FF5A1F;border:3px solid #fff;border-radius:50%}
  .rxc-h.tl{left:-12px;top:-12px;cursor:nwse-resize}.rxc-h.tr{right:-12px;top:-12px;cursor:nesw-resize}.rxc-h.bl{left:-12px;bottom:-12px;cursor:nesw-resize}.rxc-h.br{right:-12px;bottom:-12px;cursor:nwse-resize}
  .rxc-msg{display:flex;align-items:center;gap:8px}
  .rxc-dot{width:14px;height:14px;border:2px solid #3b3e47;border-top-color:#FF5A1F;border-radius:50%;animation:rxc .9s linear infinite;flex:none}
  @keyframes rxc{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:reduce){.rxc-dot{animation-duration:3s}}`;
  let styled = false;
  const style = () => { if (styled) return; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); styled = true; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const XSVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const edHead = (label, title) => `<div class="rxe-h"><div><small>${label}</small><b>${title}</b></div><button type="button" class="rxe-x" aria-label="Close">${XSVG}</button></div>`;

  // ---------- the photo block, drawn exactly like the fan page (used by every preview) ----------
  // o: { photo, pos, logo, lgs, title (html from the editor: title + social circles), desk }
  window.rnxStage = function (o) {
    const p = o.pos || { x: 50, y: 35, z: 1 };
    return `<div class="rxl-stage${o.desk ? " desk" : ""}" style="--lgs:${+o.lgs || +p.lg || 1}">${o.photo ? `<img class="ph" src="${esc(o.photo)}" alt="" style="object-position:${p.x}% ${p.y}%;transform:scale(${p.z || 1});transform-origin:${p.x}% ${p.y}%">` : ""}${o.logo ? `<img class="lg" src="${esc(o.logo)}" alt="">` : ""}<div class="nm">${o.title || ""}</div></div>`;
  };
  // long team names: as big as the page allows, at most two lines (the same rule as the fan page)
  // ---------- the page title (name layout "B"): small label, first name, surname in bold; teams: label + team name ----------
  // rnxNameHtml({ team, first, last, name, verified, badge, label }) → the inner html of the title
  window.rnxNameHtml = function (o) {
    const e = t => String(t || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const badge = o.verified && o.badge ? o.badge : "";
    // the badge stays glued to the last word
    const tail = t => { const w = String(t || "").trim().split(/\s+/), l = w.pop() || ""; return (w.length ? e(w.join(" ")) + " " : "") + `<span class="hero-nw">${e(l)}${badge}</span>`; };
    if (o.team) return `<span class="nm-t team"><span class="nm-k">${e(o.label || "Team")}</span><span class="nm-l">${tail(o.name)}</span></span>`;
    let first = String(o.first || "").trim(), last = String(o.last || "").trim();
    if (!last) { const w = String(o.name || first).trim().split(/\s+/); last = w.length > 1 ? w.pop() : w[0] || ""; first = w.length ? w.join(" ") : ""; if (first === last) first = ""; }
    return `<span class="nm-t"><span class="nm-k">${e(o.label || "Race Hub")}</span>${first ? `<span class="nm-f">${e(first)}</span>` : ""}<span class="nm-l">${tail(last)}</span></span>`;
  };
  // sizes in cqw (a share of the photo block's width), so every screen shows the same lines:
  // a surname on one line (shrinks, then 2 lines if it must), a team name on 2 lines at most, a first name on one line
  window.rnxFitName = function (root, box) {
    if (!root || !box || !box.clientWidth) return;
    const W = box.clientWidth;
    const fit = (el, lines, min) => {
      if (!el) return; el.style.fontSize = "";
      let cq = parseFloat(getComputedStyle(el).fontSize) / W * 100;
      const ok = () => { const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize); return el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().height <= lh * lines + 1; };
      let n = 0; while (!ok() && cq > min && n++ < 90) { cq -= .2; el.style.fontSize = cq.toFixed(2) + "cqw"; }
      return ok();
    };
    const t = root.querySelector(".nm-t"); if (!t) return;
    if (t.classList.contains("team")) fit(t.querySelector(".nm-l"), 2, 4);
    else { if (!fit(t.querySelector(".nm-l"), 1, 8)) fit(t.querySelector(".nm-l"), 2, 5); fit(t.querySelector(".nm-f"), 1, 3.5); }
  };
  window.rnxFitTitle = (el, box) => rnxFitName(el && el.closest(".nm") || el, box);
  const fitAll = root => (root || document).querySelectorAll(".rxl-stage .nm").forEach(t => rnxFitName(t, t.closest(".rxl-stage")));
  let fitQ = 0;
  if (window.MutationObserver) new MutationObserver(() => { if (fitQ) return; fitQ = requestAnimationFrame(() => { fitQ = 0; fitAll(); }); }).observe(document.documentElement, { childList: true, subtree: true });

  // ---------- photo framing: drag to place your face, zoom, see phone and computer ----------
  window.rnxPhotoFramer = function (box, src, pos, title, extra) {
    style();
    const st = { x: pos?.x ?? 50, y: pos?.y ?? 35, z: pos?.z ?? 1 };
    box.innerHTML = `<div class="rxf"><div class="rxf-views" role="radiogroup" aria-label="Preview on"><button type="button" role="radio" data-v="phone" aria-checked="true">Phone</button><button type="button" role="radio" data-v="desk" aria-checked="false">Computer</button></div>
      <div class="rxf-main" id="rxf-main">${rnxStage({ photo: src, pos: st, logo: extra && extra.logo, lgs: extra && extra.lgs, title })}<div class="rxf-hint">Drag to position</div></div>
      <div class="rxf-row"><span>Zoom</span><input type="range" min="1" max="2.5" step="0.01" value="${st.z}" aria-label="Zoom"></div></div>`;
    box.querySelectorAll(".rxf-views button").forEach(b => b.onclick = () => { box.querySelectorAll(".rxf-views button").forEach(x => x.setAttribute("aria-checked", x === b)); box.querySelector(".rxf-main").classList.toggle("desk", b.dataset.v === "desk"); box.querySelector(".rxl-stage").classList.toggle("desk", b.dataset.v === "desk"); fitAll(box); });
    const imgs = box.querySelectorAll("img.ph"), main = box.querySelector(".rxf-main"), range = box.querySelector("input[type=range]");
    const apply = () => imgs.forEach(im => { im.style.objectPosition = `${st.x}% ${st.y}%`; im.style.transform = `scale(${st.z})`; im.style.transformOrigin = `${st.x}% ${st.y}%`; });
    apply();
    let drag = null;
    main.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, sx: st.x, sy: st.y }; main.setPointerCapture(e.pointerId); box.querySelector(".rxf-hint").style.display = "none"; });
    main.addEventListener("pointermove", e => {
      if (!drag) return; const r = main.getBoundingClientRect();
      st.x = clamp(drag.sx - (e.clientX - drag.x) / r.width * 100 * 1.6 / st.z, 0, 100);
      st.y = clamp(drag.sy - (e.clientY - drag.y) / r.height * 100 * 1.6 / st.z, 0, 100);
      apply();
    });
    const end = () => { drag = null; };
    main.addEventListener("pointerup", end); main.addEventListener("pointercancel", end);
    range.oninput = () => { st.z = +range.value; apply(); };
    return { get: () => ({ x: Math.round(st.x), y: Math.round(st.y), z: Math.round(st.z * 100) / 100 }) };
  };

  // full-screen photo editor on top of everything; resolves with the framing, or null if cancelled
  window.rnxPhotoEditor = function (src, pos, title, extra) {
    style();
    return new Promise(res => {
      const ov = document.createElement("div"); ov.className = "rxe"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Position your photo");
      ov.innerHTML = `<div class="rxe-back"></div><div class="rxe-box">${edHead("Your photo", "Position your photo")}<div class="rxe-b"><div id="rxe-fr"></div></div><div class="rxe-f"><button type="button" id="rxe-no">Cancel</button><button type="button" class="pri" id="rxe-ok">Done</button></div></div>`;
      document.body.appendChild(ov); requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("on")));
      const fr = window.rnxPhotoFramer(ov.querySelector("#rxe-fr"), src, pos, title, extra);
      ov.querySelector(".rxe-x").onclick = () => close(null);
      const close = v => { ov.classList.remove("on"); document.removeEventListener("keydown", key, true); setTimeout(() => ov.remove(), 300); res(v); };
      const key = e => { if (e.key === "Escape") { e.stopPropagation(); close(null); } };
      document.addEventListener("keydown", key, true);
      ov.querySelector("#rxe-no").onclick = () => close(null);
      ov.querySelector("#rxe-ok").onclick = () => close(fr.get());
      ov.querySelector("#rxe-ok").focus();
    });
  };
  // small preview of the framed photo
  // empty: the championship's discipline icon (car, formula, kart, motorcycle) and its word
  window.rnxCarThumb = function (src, icon, word) {
    style();
    if (!src && icon) return `<div class="rxt"><span class="rxt-empty rxt-disc">${icon}Your ${esc(word || "car")}</span></div>`;
    return src ? `<div class="rxt"><img src="${esc(src)}" alt=""></div>`
      : `<div class="rxt"><span class="rxt-empty"><svg viewBox="-0.6 0.1 23.4 6.8" style="width:54px;height:18px" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path stroke-width="0.95" d="M0.3 5.1 L0.8 3.7 Q1.3 2.9 2.6 2.6 Q4.2 2.2 5.6 2.4 L6.7 2.5 L8.7 0.95 Q9.1 0.75 9.8 0.75 L11.4 0.75 Q12.6 0.8 13.6 1.5 L15.6 2.3 Q16.6 2.4 17.6 2.4 L21.9 2.8 L21.9 5.1 L20.5 5.1 A2.05 2.05 0 0 0 16.4 5.1 L7.3 5.1 A2.05 2.05 0 0 0 3.2 5.1 Z"/><circle stroke-width="0.95" cx="5.25" cy="5.15" r="1.4"/><circle stroke-width="0.95" cx="18.45" cy="5.15" r="1.4"/></svg>Your car</span></div>`;
  };
  // any of these boxes as a button: tapping it opens the picture picker (camera, photos, files)
  window.rnxThumbBtn = function (html, id, label) { style(); return `<button type="button" class="rxt-btn" id="${id}" aria-label="${esc(label)}">${html}</button>`; };
  window.rnxPhotoThumb = function (src, pos, title, extra) {
    style();
    return `<div class="rxt rxt-st">${rnxStage({ photo: src, pos, logo: extra && extra.logo, lgs: extra && extra.lgs, title })}</div>`;
  };

  // ---------- logo: AI finds it in a screenshot, you can adjust the box ----------
  async function small(file, max) {
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement("canvas");
    cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
    const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
    return { img, cv, data: cv.toDataURL("image/jpeg", .85).split(",")[1] };
  }
  // drawings (SVG) become a sharp picture first: browsers crop SVGs unreliably (sometimes blank)
  async function raster(file) {
    if (!/svg/.test((file && file.type) || "")) return file;
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); });
    const iw = img.naturalWidth || 600, ih = img.naturalHeight || 300, k = 1600 / Math.max(iw, ih);
    const cv = document.createElement("canvas"); cv.width = Math.round(iw * k); cv.height = Math.round(ih * k);
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    return await new Promise(r => cv.toBlob(r, "image/png"));
  }
  window.rnxRaster = raster;
  window.rnxLogoCropper = async function (box, file, getToken) {
    style();
    file = await raster(file);
    const { img, cv, data } = await small(file, 1024);
    const url = URL.createObjectURL(file);
    box.innerHTML = `<div class="rxc"><div class="rxc-stage"><img src="${url}" alt=""><div class="rxc-box" hidden><i class="rxc-h tl"></i><i class="rxc-h tr"></i><i class="rxc-h bl"></i><i class="rxc-h br"></i></div></div><div class="rxc-msg"><span class="rxc-dot"></span>Finding the logo…</div></div>`;
    const stage = box.querySelector(".rxc-stage"), frame = box.querySelector(".rxc-box"), msg = box.querySelector(".rxc-msg");
    const b = { l: .05, t: .05, r: .95, b: .95 };
    const draw = () => { frame.style.left = b.l * 100 + "%"; frame.style.top = b.t * 100 + "%"; frame.style.width = (b.r - b.l) * 100 + "%"; frame.style.height = (b.b - b.t) * 100 + "%"; };
    let changed = () => {};
    // the AI's box is approximate: push each side out until it no longer cuts through the logo
    const snap = () => {
      try {
        const W = cv.width, H = cv.height, px = cv.getContext("2d").getImageData(0, 0, W, H).data;
        const at = (x, y) => (y * W + x) * 4, edge = [];
        for (let x = 0; x < W; x += Math.max(1, W >> 6)) edge.push(at(x, 0), at(x, H - 1));
        for (let y = 0; y < H; y += Math.max(1, H >> 6)) edge.push(at(0, y), at(W - 1, y));
        const med = c => edge.map(i => px[i + c]).sort((a, z) => a - z)[edge.length >> 1];
        const bg = [med(0), med(1), med(2)];
        const ink = i => Math.abs(px[i] - bg[0]) + Math.abs(px[i + 1] - bg[1]) + Math.abs(px[i + 2] - bg[2]) > 60;
        let L = Math.floor(b.l * W), T = Math.floor(b.t * H), R = Math.min(W - 1, Math.ceil(b.r * W)), B = Math.min(H - 1, Math.ceil(b.b * H));
        const colHas = x => { for (let y = T; y <= B; y++) if (ink(at(x, y))) return true; return false; };
        const rowHas = y => { for (let x = L; x <= R; x++) if (ink(at(x, y))) return true; return false; };
        const maxGrow = Math.round(Math.max(W, H) * 0.25);
        for (let k = 0, moved = true; moved && k < 4; k++) {
          moved = false;
          for (let n = 0; n < maxGrow && L > 0 && colHas(L); n++) { L--; moved = true; }
          for (let n = 0; n < maxGrow && R < W - 1 && colHas(R); n++) { R++; moved = true; }
          for (let n = 0; n < maxGrow && T > 0 && rowHas(T); n++) { T--; moved = true; }
          for (let n = 0; n < maxGrow && B < H - 1 && rowHas(B); n++) { B++; moved = true; }
        }
        const m = 2;
        Object.assign(b, { l: clamp((L - m) / W, 0, 1), t: clamp((T - m) / H, 0, 1), r: clamp((R + 1 + m) / W, 0, 1), b: clamp((B + 1 + m) / H, 0, 1) });
      } catch (e) { /* keep the AI's box */ }
    };
    // ask the AI where the logo is
    try {
      const tok = await getToken();
      const r = await fetch(`${C.url}/functions/v1/logo-detect`, { method: "POST", headers: { apikey: C.key, Authorization: `Bearer ${tok}`, "Content-Type": "application/json" }, body: JSON.stringify({ image: data }) });
      const j = r.ok ? await r.json() : null;
      if (j && j.found && Array.isArray(j.box)) { const [l, t, rr, bb] = j.box.map(Number); if (rr > l && bb > t) { const pad = .015; Object.assign(b, { l: clamp(l - pad, 0, 1), t: clamp(t - pad, 0, 1), r: clamp(rr + pad, 0, 1), b: clamp(bb + pad, 0, 1) }); snap(); } msg.innerHTML = "Logo found. Adjust the box if needed."; }
      else { snap(); msg.innerHTML = "Move the box around the logo."; }
    } catch (e) { snap(); msg.innerHTML = "Move the box around the logo."; }
    frame.hidden = false; draw();
    // drag the box or its corners
    let d = null;
    frame.addEventListener("pointerdown", e => { e.preventDefault(); const h = e.target.classList.contains("rxc-h") ? [...e.target.classList].find(c => c.length === 2) : "move"; d = { h, x: e.clientX, y: e.clientY, s: { ...b } }; frame.setPointerCapture(e.pointerId); });
    frame.addEventListener("pointermove", e => {
      if (!d) return; const r = stage.getBoundingClientRect(), dx = (e.clientX - d.x) / r.width, dy = (e.clientY - d.y) / r.height, s = d.s, m = .03;
      if (d.h === "move") { const w = s.r - s.l, hh = s.b - s.t; b.l = clamp(s.l + dx, 0, 1 - w); b.t = clamp(s.t + dy, 0, 1 - hh); b.r = b.l + w; b.b = b.t + hh; }
      else { if (d.h.includes("l")) b.l = clamp(s.l + dx, 0, b.r - m); if (d.h.includes("r")) b.r = clamp(s.r + dx, b.l + m, 1); if (d.h.includes("t")) b.t = clamp(s.t + dy, 0, b.b - m); if (d.h.includes("b")) b.b = clamp(s.b + dy, b.t + m, 1); }
      draw();
    });
    const up = () => { if (d) { d = null; changed(); } };
    frame.addEventListener("pointerup", up); frame.addEventListener("pointercancel", up);
    return {
      onChange(fn) { changed = fn; },
      // the cropped part, full resolution
      async crop() {
        const W = img.naturalWidth, H = img.naturalHeight, sx = b.l * W, sy = b.t * H, sw = Math.max(1, (b.r - b.l) * W), sh = Math.max(1, (b.b - b.t) * H);
        // drawings (SVG) are redrawn sharp at a good size instead of their small native size
        const up = 1;
        const cv = document.createElement("canvas"); cv.width = Math.round(sw * up); cv.height = Math.round(sh * up);
        cv.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
        return await new Promise(r => cv.toBlob(r, "image/png"));
      }
    };
  };

  // ---------- a logo prepared without the editor: the AI frames it (never cutting it), then cut out and trimmed ----------
  window.rnxAutoLogo = async function (file, getToken, mode) {
    mode = mode || "original";
    const c = await window.rnxLogoCropper(document.createElement("div"), file, getToken);
    const src = await window.rnxProcessLogo(await c.crop(), "original");
    return { src, out: mode === "original" ? src : await window.rnxProcessLogo(src, mode), mode };
  };

  // ---------- vehicle types: the icon fans tap to see a car's specs ----------
  window.RNX_VK = {
    proto: { l: "Prototype", svg: '<svg class="car-ic" aria-hidden="true" viewBox="0 0 993 248" fill="currentColor" fill-rule="evenodd"><path d="M230 115 L207 126 L195 140 L188 160 L189 179 L197 197 L210 210 L232 219 L248 219 L268 212 L282 200 L292 180 L293 157 L287 141 L273 125 L250 115ZM235 125 L251 126 L264 132 L278 147 L283 163 L282 176 L273 193 L261 203 L247 208 L229 207 L217 201 L206 190 L199 174 L199 160 L205 145 L216 133ZM824 114 L809 119 L790 136 L781 159 L782 179 L792 200 L803 210 L824 219 L842 219 L861 212 L878 196 L885 180 L886 157 L878 137 L867 125 L848 115ZM826 125 L842 125 L856 131 L869 144 L875 158 L875 175 L868 190 L857 201 L841 208 L826 208 L808 200 L798 189 L792 175 L792 159 L798 144 L808 133ZM989 15 L987 13 L933 14 L912 65 L906 72 L842 60 L791 58 L753 64 L712 75 L701 75 L621 49 L571 36 L529 32 L479 32 L439 35 L397 46 L364 65 L334 89 L263 76 L234 76 L203 80 L151 97 L100 124 L64 147 L52 158 L42 174 L42 179 L49 188 L51 196 L17 208 L7 219 L4 232 L194 233 L234 244 L263 241 L289 227 L307 206 L315 187 L317 158 L312 138 L296 114 L270 97 L250 92 L224 93 L204 100 L192 108 L173 130 L165 149 L164 180 L169 197 L184 222 L22 222 L21 220 L35 212 L71 205 L161 203 L159 194 L155 191 L109 191 L64 195 L54 176 L68 165 L132 149 L142 140 L143 136 L85 147 L128 121 L187 95 L219 88 L249 86 L290 91 L345 107 L365 110 L444 110 L520 105 L549 100 L560 91 L565 79 L566 49 L572 48 L623 62 L681 83 L555 114 L425 131 L414 136 L401 147 L368 189 L361 202 L363 204 L741 205 L745 201 L745 147 L758 146 L756 161 L758 186 L765 204 L777 220 L775 222 L307 222 L297 233 L791 233 L822 244 L851 243 L874 233 L972 233 L976 225 L975 203 L968 207 L963 221 L899 220 L923 206 L971 192 L973 189 L973 104 L978 96 L989 90ZM733 147 L733 191 L731 193 L639 192 L657 160 L671 151 L693 147ZM230 102 L256 103 L280 114 L299 135 L307 158 L306 181 L295 205 L276 223 L249 233 L222 231 L202 221 L183 200 L175 179 L175 155 L185 131 L208 110ZM821 101 L846 101 L867 109 L877 116 L890 131 L899 153 L899 180 L889 204 L871 222 L845 233 L815 231 L792 219 L775 199 L768 179 L768 154 L780 127 L797 111ZM961 98 L961 182 L927 192 L906 202 L904 200 L911 177 L911 157 L901 127 L894 117 L876 101 L860 93 L841 89 L820 90 L796 98 L775 115 L762 134 L689 136 L665 141 L646 155 L628 187 L621 193 L382 192 L409 156 L422 145 L432 141 L518 131 L588 119 L777 71 L844 72ZM554 46 L553 80 L546 89 L538 92 L484 98 L404 101 L403 98 L409 92 L428 86 L429 79 L403 78 L392 82 L373 102 L362 102 L346 96 L364 78 L388 62 L412 51 L433 45 L466 41 L518 40 L545 42ZM942 24 L976 24 L979 27 L979 81 L976 84 L962 86 L920 76ZM488 27 L529 27 L532 23 L531 14 L552 19 L572 29 L915 27 L919 19 L570 18 L546 7 L502 4 L499 6 L501 11 L513 14 L517 18 L490 19Z"/></svg>' },
    gt: { l: "GT", svg: '<svg class="car-ic" aria-hidden="true" viewBox="0 0 741 188" fill="currentColor" fill-rule="evenodd"><path d="M381 161 L381 166 L384 168 L541 168 L545 165 L543 159 L383 159ZM130 141 L130 145 L162 176 L220 177 L223 174 L222 169 L212 168 L180 138 L175 137 L172 144 L196 166 L195 168 L165 167 L137 138ZM623 87 L606 93 L593 104 L584 120 L582 140 L588 159 L600 173 L614 181 L638 183 L654 177 L669 163 L677 145 L677 125 L670 108 L660 97 L645 89ZM625 96 L640 97 L654 104 L664 116 L669 130 L668 144 L662 157 L651 168 L637 174 L623 174 L607 167 L596 155 L591 138 L592 125 L598 112 L612 100ZM278 87 L257 96 L244 110 L238 127 L238 142 L243 158 L255 173 L269 181 L288 184 L311 176 L323 165 L330 153 L334 133 L328 112 L315 97 L301 89ZM275 97 L290 96 L307 102 L318 113 L324 126 L324 141 L319 155 L307 168 L293 174 L278 174 L264 168 L252 155 L247 142 L247 127 L251 116 L260 105ZM674 78 L655 65 L640 61 L624 60 L599 64 L563 78 L498 109 L378 138 L373 141 L373 146 L383 147 L500 118 L563 88 L606 72 L640 70 L656 75 L669 83ZM505 63 L502 60 L371 64 L367 69 L371 73 L502 69ZM386 23 L378 24 L354 42 L336 60 L336 66 L342 67 L361 48 L386 30ZM737 8 L733 4 L691 4 L683 9 L677 19 L541 19 L538 21 L538 30 L482 14 L438 6 L367 4 L314 11 L252 31 L178 69 L147 61 L119 60 L91 65 L62 78 L36 96 L16 115 L14 126 L24 147 L14 165 L7 168 L4 175 L6 177 L116 177 L118 175 L116 168 L24 168 L33 148 L33 142 L26 129 L126 128 L157 125 L188 116 L246 84 L273 75 L289 74 L308 78 L323 86 L338 104 L344 105 L346 99 L342 92 L323 75 L303 67 L279 65 L253 71 L190 105 L160 115 L128 119 L27 118 L63 88 L97 73 L124 69 L154 73 L129 80 L90 99 L91 106 L96 106 L134 88 L183 78 L212 60 L274 32 L325 18 L370 13 L413 13 L451 17 L496 27 L562 48 L628 49 L679 61 L682 64 L692 105 L700 118 L696 135 L686 154 L686 159 L691 161 L704 138 L708 115 L700 101 L690 61 L685 54 L644 42 L615 39 L566 39 L549 29 L670 28 L665 39 L668 46 L711 46 L719 40 L737 12ZM677 37 L693 13 L723 13 L725 15 L710 37Z"/></svg>' },
    rally: { l: "Rally", svg: '<svg class="car-ic" aria-hidden="true" viewBox="0 0 803 299" fill="currentColor" fill-rule="evenodd"><path d="M80 203 L77 211 L86 218 L100 247 L93 253 L93 260 L110 259 L116 254 L117 249 L101 217 L104 215 L137 215 L141 211 L138 203ZM696 172 L671 182 L656 197 L645 222 L645 247 L653 267 L670 285 L690 294 L712 295 L730 289 L750 272 L760 253 L763 239 L762 224 L753 200 L739 184 L717 173ZM697 186 L713 187 L731 196 L742 209 L749 230 L747 247 L739 263 L726 275 L710 281 L697 281 L678 273 L665 259 L658 238 L660 220 L667 206 L679 194ZM245 172 L221 181 L206 195 L194 220 L193 241 L203 269 L216 283 L235 293 L260 295 L280 288 L298 273 L310 250 L312 228 L304 203 L288 184 L269 174ZM246 186 L263 187 L279 195 L294 214 L298 229 L296 248 L290 260 L279 272 L259 281 L245 281 L226 273 L213 258 L207 241 L207 227 L216 205 L227 194ZM536 151 L533 147 L436 154 L430 158 L429 162 L433 167 L527 160 L532 159ZM629 148 L625 142 L564 144 L559 148 L558 152 L563 157 L611 156 L579 202 L566 214 L365 242 L358 246 L358 251 L361 254 L375 254 L570 227 L584 218 L592 208ZM799 7 L796 4 L684 6 L661 10 L655 17 L627 17 L604 21 L462 8 L423 10 L385 18 L374 30 L320 53 L241 102 L263 111 L264 117 L278 121 L304 122 L331 119 L323 127 L319 137 L239 144 L217 151 L199 162 L181 182 L168 210 L165 267 L24 267 L34 254 L53 254 L56 250 L52 245 L38 245 L35 236 L34 215 L54 214 L57 211 L55 204 L42 201 L52 186 L150 185 L164 177 L185 158 L182 150 L159 151 L125 157 L93 171 L59 170 L88 148 L124 134 L133 116 L169 110 L207 110 L220 112 L227 116 L162 128 L156 133 L160 140 L260 126 L256 120 L242 117 L235 103 L220 97 L168 96 L127 104 L120 109 L113 123 L73 141 L43 167 L39 175 L39 186 L21 207 L23 248 L5 268 L4 277 L7 281 L175 281 L180 275 L179 224 L189 195 L210 171 L226 162 L245 157 L262 157 L277 161 L295 171 L312 189 L323 212 L326 251 L333 262 L330 271 L334 276 L627 276 L631 271 L630 224 L640 196 L649 183 L663 170 L677 162 L694 157 L707 156 L722 159 L744 169 L759 183 L767 195 L777 229 L789 228 L797 224 L799 220 L799 194 L794 154 L788 146 L775 141 L774 117 L771 109 L741 80 L768 77 L780 69 L799 15ZM161 164 L145 175 L114 175 L139 166ZM746 152 L770 153 L781 158 L785 204 L773 179ZM353 113 L352 125 L341 126ZM364 124 L365 117 L376 107 L393 107 L401 110 L399 122ZM552 108 L554 50 L621 61 L645 69 L666 80 L643 98ZM539 50 L538 109 L536 111 L415 121 L413 106 L409 99 L402 96 L374 95 L414 70 L449 55 L487 48ZM263 105 L337 60 L383 41 L398 27 L418 24 L420 35 L478 28 L528 28 L620 37 L706 58 L705 67 L747 105 L728 109 L724 114 L726 124 L680 129 L652 136 L640 145 L641 152 L691 140 L739 135 L744 132 L744 129 L736 120 L737 118 L760 118 L763 141 L734 144 L731 147 L714 143 L693 143 L670 150 L648 164 L629 187 L620 207 L617 219 L615 262 L341 262 L338 260 L340 240 L336 157 L333 154 L325 156 L323 182 L306 163 L292 152 L320 148 L333 140 L498 128 L631 113 L656 105 L681 84 L683 76 L675 69 L652 58 L610 44 L548 35 L488 34 L460 38 L423 50 L325 109 L297 110ZM783 19 L769 60 L757 66 L723 66 L719 63 L729 42 L729 37 L725 33 L665 34 L643 28 L706 19Z"/></svg>' },
    formula: { l: "Single-seater", svg: '<svg class="car-ic" aria-hidden="true" viewBox="0 0 949 233" fill="currentColor" fill-rule="evenodd"><path d="M334 210 L335 215 L339 217 L733 217 L753 214 L749 204 L340 204ZM740 147 L705 152 L627 175 L588 180 L549 181 L545 187 L549 191 L601 191 L635 186 L707 164 L739 158ZM183 121 L106 139 L64 153 L72 156 L70 158 L30 167 L17 180 L4 210 L54 210 L55 216 L169 217 L171 216 L171 185 L176 181 L172 171 L168 168 L81 168 L74 173 L63 195 L59 198 L54 198 L53 194 L25 194 L24 192 L41 173 L69 164 L74 159 L78 161 L122 148 L138 151 L166 141 L177 134ZM72 202 L85 180 L159 181 L158 204 L73 204ZM812 118 L796 124 L783 136 L776 151 L775 167 L782 186 L790 195 L807 204 L825 205 L840 200 L854 188 L861 175 L863 157 L856 138 L847 128 L830 119ZM814 129 L823 129 L838 135 L848 146 L852 158 L851 170 L846 180 L835 190 L824 194 L813 194 L798 187 L790 178 L786 167 L786 157 L792 143 L803 133ZM243 118 L229 123 L213 138 L206 157 L207 170 L213 185 L224 197 L243 205 L257 205 L275 198 L286 187 L292 176 L294 155 L288 139 L276 126 L262 119ZM245 129 L255 129 L268 134 L276 141 L283 156 L283 168 L279 178 L267 190 L256 194 L244 194 L232 189 L222 179 L217 161 L222 145 L230 136ZM457 122 L527 121 L638 136 L684 136 L749 126 L755 115 L660 124 L629 122 L548 110 L498 108 L467 115ZM452 85 L453 91 L460 94 L476 93 L477 89 L476 82 L467 79 L457 80ZM945 28 L820 28 L811 34 L801 54 L790 56 L789 63 L802 95 L785 102 L768 116 L755 137 L751 151 L753 182 L761 199 L777 216 L788 223 L807 229 L830 229 L847 224 L863 214 L875 201 L884 183 L887 170 L886 148 L871 118 L846 99 L829 94 L814 94 L804 68 L924 67 L922 84 L901 101 L893 114 L889 132 L891 137 L895 138 L900 134 L904 119 L910 109 L933 89ZM814 105 L834 107 L856 119 L869 135 L876 158 L874 177 L860 201 L845 212 L825 218 L806 217 L783 206 L770 191 L762 168 L764 146 L773 128 L788 114ZM814 54 L822 41 L930 42 L927 55ZM788 92 L752 81 L693 51 L656 36 L632 31 L612 33 L611 30 L599 30 L598 19 L617 17 L621 13 L618 6 L612 4 L566 5 L563 8 L564 15 L569 18 L578 18 L580 29 L561 30 L557 34 L563 55 L560 66 L463 46 L424 44 L403 50 L387 60 L355 97 L303 102 L301 105 L304 109 L298 112 L270 96 L255 93 L234 95 L215 103 L196 120 L184 144 L182 170 L188 190 L200 208 L216 221 L239 229 L266 228 L290 217 L310 195 L319 172 L374 177 L398 186 L421 183 L439 168 L444 150 L441 127 L459 108 L446 107 L448 97 L371 96 L397 69 L424 58 L442 58 L516 80 L492 93 L479 94 L479 98 L516 98 L563 85 L588 86 L616 92 L624 90 L625 85 L620 81 L593 75 L575 82 L566 82 L574 63 L572 42 L615 42 L654 49 L768 100 L776 99ZM443 111 L432 120 L429 127 L432 145 L430 160 L423 169 L414 174 L358 162 L320 161 L313 135 L301 117 L302 114 L345 110 L441 109ZM245 105 L265 107 L284 116 L298 131 L307 154 L306 175 L297 194 L282 209 L257 218 L234 216 L216 207 L202 192 L193 165 L196 144 L206 126 L219 114ZM505 66 L541 72 L554 77 L527 81Z"/></svg>' },
    kart: { l: "Kart", svg: '<svg class="car-ic" viewBox="0.4 1.6 47.4 15.6" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="0.9"><path d="M1.6 14.6 L1.6 12.9 Q1.9 11.7 3.6 10.9 C7.2 9.2 10.4 6.2 13.2 3.4 Q14 2.8 14.6 3.6 L14.8 4.2 C12 7.2 8.6 10.6 5.6 12.4 Q4.3 13.2 4.3 14.6 Z"/><path d="M12.6 6.6 L14.6 10.8"/><path d="M17.8 12 L21.8 4.6 M18.8 10.4 L20.4 11.2 M20.2 7.8 L21.8 8.6"/><path stroke-width="1.4" d="M19.8 3.4 L24.4 6.2"/><path d="M15.4 15.4 L33 15.4 Q34.2 15.4 34.4 14.2 L34.6 11.8 L17 11.4 Q15.2 11.4 15.2 12.8 Z"/><path d="M17.4 13.4 L32.2 13.6"/><path d="M16.4 10.8 L30.4 10.4"/><path d="M30.4 10.6 L33.6 4.8 Q34.2 4 35 4.4 L35.6 4.8 L33.6 10.4"/><path d="M36.4 7.4 L44 4.6 L44.8 6.4 L37.2 9.2 Z M38.6 6.6 L39.2 8.3 M40.2 6 L40.8 7.7 M41.8 5.4 L42.4 7.1"/><path d="M44.4 11.2 L47 11.2 L47 14.8 L44.8 14.8"/><circle cx="10" cy="12.8" r="3.6"/><path d="M8.4 11.8 A1.9 1.9 0 0 1 11.8 11.9"/><circle cx="40" cy="12.4" r="4.2"/><path d="M38 11.4 A2.3 2.3 0 0 1 42.2 11.5"/></svg>' },
    bike: { l: "Motorbike", svg: '<svg class="car-ic" viewBox="1.6 3.6 37.6 18.4" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="0.9"><circle cx="7.6" cy="16.2" r="5.1"/><circle cx="7.6" cy="16.2" r="2.8"/><circle cx="7.6" cy="16.2" r="0.8"/><circle cx="32" cy="16.2" r="5.1"/><circle cx="32" cy="16.2" r="3.4"/><path d="M7.6 16.2 L10.8 9.2"/><path d="M9.2 9.4 L11.6 7.4 L15.6 4.8 L17.4 5.2 L22 5 L24.4 6.8 L34.6 4.4 L35.6 4.8 L28.6 8"/><path d="M9.2 9.4 L10.2 11.6 L12.4 14.6 L15.4 17 L21.2 17 L23.6 15.6 L24.8 9.6"/><path d="M12.2 9.4 L17.6 8.6 L21.4 12.8"/><path d="M10.4 10.4 L13 10 L12.4 11.2 Z"/><path d="M24.2 13.2 L32 16.2"/><path d="M25 14.6 L29.6 12.6 L30.8 12.8"/></svg>' },
    dirtbike: { l: "Dirt bike", svg: '<svg class="car-ic" aria-hidden="true" viewBox="0 0 753 466" fill="currentColor" fill-rule="evenodd"><path d="M433 213 L429 213 L419 221 L427 230 L430 242 L411 294 L398 298 L377 293 L375 310 L412 304 L417 301 L444 229ZM345 233 L351 236 L400 210 L400 207 L386 200 L359 194 L354 200ZM356 223 L363 202 L385 209ZM336 192 L304 193 L286 197 L271 204 L274 214 L306 253 L317 253 L328 242 L340 201ZM330 199 L331 204 L320 240 L312 247 L281 208 L300 202ZM460 158 L457 154 L420 163 L421 167 L432 176 L426 182 L406 169 L388 174 L382 180 L385 184 L421 196 L433 188 L459 162ZM397 179 L409 175 L416 182 L412 186ZM443 165 L437 171 L434 168ZM716 179 L698 159 L681 146 L644 128 L604 121 L582 122 L559 127 L518 48 L511 42 L513 17 L510 10 L501 4 L488 9 L479 25 L450 15 L439 16 L432 25 L432 33 L439 42 L475 56 L485 79 L481 91 L465 97 L459 94 L452 95 L335 137 L284 138 L192 122 L184 123 L179 129 L28 121 L23 126 L23 133 L27 138 L106 155 L114 165 L190 227 L200 231 L213 231 L245 220 L259 239 L251 288 L238 292 L232 278 L223 273 L223 266 L214 254 L206 252 L199 240 L187 237 L181 229 L175 226 L163 226 L158 220 L151 218 L139 221 L133 216 L119 216 L113 221 L101 218 L92 221 L87 227 L79 225 L72 228 L64 238 L59 237 L50 242 L44 254 L35 257 L29 265 L29 273 L22 276 L15 287 L16 299 L9 305 L6 319 L10 325 L4 334 L4 343 L10 352 L6 358 L7 368 L16 378 L17 395 L29 404 L28 410 L33 418 L44 423 L47 432 L58 440 L65 439 L71 449 L77 452 L88 451 L93 457 L103 460 L112 456 L120 462 L131 462 L139 456 L149 460 L160 456 L163 451 L174 452 L180 449 L187 439 L194 440 L205 431 L206 424 L214 422 L221 414 L223 404 L233 397 L237 388 L235 379 L241 375 L245 365 L242 352 L247 345 L248 330 L300 320 L298 325 L262 352 L263 361 L271 364 L316 346 L366 346 L371 344 L378 334 L432 322 L437 315 L457 256 L467 254 L470 266 L479 267 L485 260 L492 239 L507 210 L517 197 L534 183 L574 265 L554 285 L541 310 L537 327 L538 356 L542 370 L554 392 L580 416 L603 426 L621 429 L641 428 L659 423 L682 410 L697 395 L711 371 L716 352 L717 334 L713 311 L705 293 L694 278 L672 260 L654 252 L634 248 L602 251 L594 235 L601 227 L617 229 L623 224 L630 224 L636 229 L646 229 L650 226 L663 235 L676 235 L682 244 L687 247 L693 245 L705 262 L710 261 L714 265 L715 274 L721 283 L727 284 L730 290 L728 299 L737 311 L735 326 L736 332 L740 335 L740 342 L735 350 L737 367 L732 370 L728 379 L729 390 L726 394 L721 394 L715 403 L716 408 L713 413 L704 416 L699 421 L698 428 L693 432 L687 430 L678 437 L676 442 L667 441 L658 444 L654 450 L638 448 L630 453 L623 453 L620 449 L615 448 L603 451 L590 442 L579 443 L573 434 L566 430 L559 431 L555 427 L555 422 L547 414 L540 413 L534 396 L526 392 L525 377 L521 369 L516 366 L519 356 L518 346 L513 341 L519 323 L516 313 L523 305 L525 299 L523 291 L526 285 L534 281 L540 265 L546 264 L550 258 L546 255 L538 256 L530 265 L529 273 L523 276 L516 286 L517 299 L510 305 L507 313 L510 325 L505 333 L505 345 L510 351 L507 364 L511 374 L517 378 L516 391 L523 401 L529 403 L532 416 L538 422 L546 424 L549 434 L559 440 L565 439 L568 446 L578 452 L589 451 L596 458 L607 460 L614 457 L621 462 L632 462 L640 456 L648 460 L658 458 L665 451 L675 452 L681 449 L689 439 L695 440 L702 436 L707 425 L715 422 L722 415 L724 404 L734 398 L738 390 L737 378 L743 374 L747 362 L743 353 L749 340 L748 331 L743 325 L747 318 L744 305 L737 300 L738 286 L730 275 L724 273 L721 260 L715 254 L709 253 L703 242 L695 237 L689 238 L682 229 L676 226 L665 227 L661 221 L652 218 L640 221 L634 216 L620 216 L614 221 L603 218 L590 225 L562 168 L588 159 L618 157 L659 165 L708 187 L715 185ZM640 375 L657 414 L644 419 L630 420 L629 378ZM614 375 L625 378 L624 420 L609 419 L596 414ZM139 375 L156 414 L143 419 L129 420 L128 378ZM113 375 L124 378 L123 420 L109 419 L96 414ZM653 367 L683 397 L663 412 L644 374ZM601 367 L609 373 L593 411 L590 412 L571 397ZM152 367 L182 397 L162 412 L143 374ZM100 367 L109 374 L90 412 L70 397ZM662 355 L701 372 L687 394 L656 364ZM591 355 L597 364 L567 394 L552 372ZM162 355 L200 372 L186 394 L155 364ZM90 355 L96 364 L66 394 L52 372ZM665 342 L667 340 L708 340 L709 346 L704 366 L698 366 L665 352ZM545 341 L587 340 L590 351 L551 367 L546 355ZM208 341 L202 367 L163 351 L165 346 L197 340ZM44 341 L86 340 L89 351 L50 367 L45 354ZM311 338 L294 347 L275 352 L303 331ZM704 310 L708 324 L708 336 L665 335 L665 324 L699 309ZM550 309 L590 326 L588 335 L546 336 L545 327ZM49 309 L88 324 L87 335 L45 336 L44 328ZM686 282 L701 303 L662 321 L656 312ZM567 282 L594 308 L596 315 L592 321 L553 304ZM198 299 L189 303 L159 308 L185 282ZM66 282 L97 312 L91 321 L52 303ZM284 275 L289 279 L285 281ZM577 273 L586 294 L571 280ZM662 264 L683 279 L652 309 L644 302ZM161 264 L182 279 L151 309 L143 302ZM90 264 L109 302 L100 309 L70 279ZM630 256 L653 260 L657 263 L640 301 L629 298ZM608 258 L625 257 L624 295 L609 266ZM129 256 L149 259 L156 263 L139 301 L128 298ZM123 256 L124 298 L113 301 L96 263 L103 259ZM122 224 L130 224 L135 229 L144 229 L149 226 L159 234 L176 236 L178 242 L186 247 L193 246 L197 250 L196 254 L204 262 L209 261 L213 265 L213 273 L220 283 L227 286 L228 291 L225 295 L208 299 L193 278 L177 264 L161 255 L141 249 L110 249 L86 257 L73 265 L49 291 L42 305 L36 329 L36 347 L41 369 L54 393 L66 406 L87 420 L112 428 L140 428 L163 421 L190 402 L203 385 L213 362 L216 337 L237 332 L239 334 L239 342 L234 349 L236 366 L228 376 L227 391 L216 399 L212 412 L209 415 L205 414 L197 422 L197 427 L193 431 L186 430 L172 443 L157 444 L149 451 L144 448 L132 449 L129 453 L122 453 L119 449 L113 448 L102 451 L95 444 L79 443 L69 432 L57 430 L54 427 L54 421 L48 415 L42 415 L38 411 L38 404 L32 394 L25 392 L23 374 L15 365 L18 353 L17 346 L13 342 L18 323 L15 313 L24 301 L23 290 L35 279 L38 267 L42 263 L46 264 L55 255 L54 251 L59 246 L66 247 L72 243 L77 235 L86 236 L95 233 L99 227 L103 226 L107 229 L117 229ZM521 156 L530 175 L505 199 L494 216 L477 254 L477 229 L486 197 L500 175ZM457 104 L450 116 L434 128 L374 158 L337 171 L312 171 L258 160 L222 148 L191 132 L203 132 L282 146 L329 146 L352 141 L441 107ZM699 172 L650 154 L618 149 L582 152 L553 163 L555 173 L619 306 L642 311 L651 319 L656 328 L658 339 L655 351 L646 362 L635 368 L616 367 L599 352 L596 334 L605 312 L526 146 L522 145 L500 159 L500 163 L483 185 L468 219 L462 244 L454 242 L426 316 L374 326 L363 338 L325 338 L312 328 L309 321 L308 284 L310 276 L322 265 L347 263 L361 267 L363 260 L347 255 L324 256 L311 262 L300 278 L286 258 L280 256 L274 291 L299 286 L299 311 L158 339 L154 351 L144 363 L134 368 L123 369 L109 364 L100 355 L96 346 L97 327 L109 312 L117 308 L131 307 L141 311 L150 319 L257 296 L267 235 L249 211 L243 211 L213 223 L201 223 L194 220 L115 153 L118 150 L116 148 L60 138 L32 130 L185 138 L220 156 L277 173 L313 179 L347 177 L384 162 L445 131 L458 120 L467 104 L491 94 L494 80 L480 48 L443 35 L440 27 L444 23 L449 23 L487 36 L492 41 L508 76 L507 57 L509 52 L512 54 L550 127 L541 135 L540 140 L583 130 L615 130 L632 133 L665 146ZM496 9 L502 9 L507 14 L509 22 L507 40 L503 45 L496 32 L485 26 L488 17Z"/></svg>' }
  };
  // the car's own type, else guessed from its classes, else from the championship's discipline
  window.rnxVehKind = function (v, sport) {
    if (v && window.RNX_VK[v.kind]) return v.kind;
    const t = [v && v.category, ...((v && v.classes) || [])].filter(Boolean).join(" ").toLowerCase();
    if (/kart/.test(t)) return "kart";
    if (/lmp|hypercar|gtp|prototype|\bdpi\b/.test(t)) return "proto";
    if (/(^|[^a-z])(gt|gtd)/.test(t)) return "gt";
    return { formula: "formula", karting: "kart", motorbikes: "bike", gt: "gt", dirtbike: "dirtbike", rally: "rally" }[sport] || "proto";
  };
  // ---------- logos: cut out (background removed), trimmed, in original colours, white or black ----------
  window.rnxProcessLogo = async function (file, mode) {
    const img = await new Promise((res, rej) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = rej; im.src = typeof file === "string" ? file : URL.createObjectURL(file); });
    const iw = img.naturalWidth || img.width || 900, ih = img.naturalHeight || img.height || 300;
    const k = /svg/.test((file && file.type) || "") || (typeof file === "string" && /\.svg(\?|$)/i.test(file)) ? 1200 / Math.max(iw, ih) : Math.min(1, 1200 / Math.max(iw, ih));
    const w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0, w, h);
    const d = cx.getImageData(0, 0, w, h), px = d.data;
    const border = []; const pick = (x, y) => { const i = (y * w + x) * 4; border.push([px[i], px[i + 1], px[i + 2], px[i + 3]]); };
    for (let x = 0; x < w; x += Math.max(1, w >> 6)) { pick(x, 0); pick(x, h - 1); }
    for (let y = 0; y < h; y += Math.max(1, h >> 6)) { pick(0, y); pick(w - 1, y); }
    const transparentBg = border.filter(b => b[3] < 40).length > border.length * 0.5;
    const solid = border.filter(b => b[3] >= 40), med = j => solid.map(b => b[j]).sort((a, c) => a - c)[solid.length >> 1] || 0;
    const bg = [med(0), med(1), med(2)];
    // a plain background: almost all of the picture's edge is the same colour. Otherwise (photo, gradient, pattern) the cut-out can't be clean.
    const dist = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
    // or soft shading only: neighbouring edge points almost the same colour (a phone photo of a plain sheet, a JPEG screenshot)
    const smooth = solid.length > 4 ? solid.filter((b, i) => i && dist(b, solid[i - 1]) < 16).length >= (solid.length - 1) * 0.88 : false;
    const plain = transparentBg || solid.filter(b => dist(b, bg) < 48).length >= solid.length * 0.75 || smooth;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let i = 0; i < px.length; i += 4) {
      const a = transparentBg ? px[i + 3] : Math.max(0, Math.min(255, (Math.hypot(px[i] - bg[0], px[i + 1] - bg[1], px[i + 2] - bg[2]) - 20) * 4)) * (px[i + 3] / 255);
      if (mode === "white") px[i] = px[i + 1] = px[i + 2] = 255;
      else if (mode === "black") px[i] = px[i + 1] = px[i + 2] = 0;
      px[i + 3] = a;
      if (a > 24) { const n = i >> 2, x = n % w, y = (n / w) | 0; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
    cx.putImageData(d, 0, 0);
    if (maxX < minX) throw new Error("No logo found in this picture");
    const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.03);
    const ox = Math.max(0, minX - pad), oy = Math.max(0, minY - pad), ow = Math.min(w, maxX + pad + 1) - ox, oh = Math.min(h, maxY + pad + 1) - oy;
    const out = document.createElement("canvas"); out.width = ow; out.height = oh;
    out.getContext("2d").drawImage(cv, ox, oy, ow, oh, 0, 0, ow, oh);
    const blob = await new Promise(r => out.toBlob(r, "image/png"));
    if (blob && !plain) blob.busyBg = true;
    return blob;
  };

  // ---------- personal logo: small box like the photo, and a full editor (frame it, colour, phone / computer preview) ----------
  // small preview: the logo on top of the athlete's photo, or an empty "Your logo" box
  window.rnxLogoThumb = function (logo, label, photo, pos, title) {
    style(); label = label || "Your logo";
    // with the photo: the same little page as the editor's Preview (same proportions, logo size and title), so both always match
    if (logo && photo) return `<div class="rxt rxt-st">${rnxStage({ photo, pos, logo, title })}</div>`;
    return logo ? `<div class="rxt rxt-lg"><img class="rxt-logo" src="${esc(logo)}" alt="${esc(label)}"></div>`
      : `<div class="rxt"><span class="rxt-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8z"/></svg>${esc(label)}</span></div>`;
  };
  // opts: { file (new picture) | src (cut-out original already saved) | current (what fans see now), mode, photo, pos, title, getToken }
  // resolves with { src: Blob|null (new cut-out original), out: Blob, mode } or null if cancelled
  window.rnxLogoEditor = function (opts) {
    style();
    return new Promise(res => {
      const st = { mode: opts.mode || "original", src: null, out: null, cropper: null, seq: 0, busy: false, view: "phone" };
      const p = opts.pos || { x: 50, y: 35, z: 1 };
      const ov = document.createElement("div"); ov.className = "rxe"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-labelledby", "rxl-h");
      ov.innerHTML = `<div class="rxe-back"></div><div class="rxe-box">${edHead(opts.label || "Your logo", opts.heading || (opts.file ? "Add your logo" : "Adjust your logo")).replace("<b>", '<b id="rxl-h">')}
        <div class="rxe-b rxl-b${opts.file ? " fr" : ""}">
          <div class="rxl-pair">
            <div class="rxl-cell"><div class="rxl-cap">Logo</div><div class="rxl-box${opts.file ? "" : " ck"}" id="rxl-lbox">${opts.file ? `<div id="rxl-crop"></div>` : `<img class="cur" id="rxl-cur" alt="">`}</div><div class="rxl-msg" id="rxl-msg">${opts.file ? "" : "Your logo, background removed"}</div></div>
            <div class="rxl-cell"><div class="rxl-cap">Preview</div>
              <div class="rxl-box">${opts.partners ? `<div class="rxl-stage pt" id="rxl-stage"><div class="pt-bar"><span>${esc(opts.barLabel || "Partners")}</span>${opts.partners.map(u => u === "me" ? `<img class="lg" alt="" hidden>` : `<img src="${esc(u)}" alt="">`).join("")}</div></div>` : `<div class="rxl-stage" id="rxl-stage">${opts.photo ? `<img class="ph" src="${esc(opts.photo)}" alt="" style="object-position:${p.x}% ${p.y}%;transform:scale(${p.z || 1});transform-origin:${p.x}% ${p.y}%">` : ""}<img class="lg" alt="" hidden><div class="nm">${opts.title || ""}</div></div>`}</div><span class="rxl-mini" role="radiogroup" aria-label="Preview on"><button type="button" role="radio" data-v="phone" aria-checked="true">Phone</button><button type="button" role="radio" data-v="desk" aria-checked="false">Computer</button></span></div>
          </div>
          <div class="rxl-warn" id="rxl-warn" role="status" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5v.01"/></svg><span><b>Background isn't plain</b>Best: an SVG, a PNG without background, or a plain one.</span><button type="button" class="rxl-wb" id="rxl-other">Change</button></div>
          <div class="rxl-seg" role="radiogroup" aria-label="Logo colour">${[["original", "Original", "conic-gradient(#FF5A1F,#2f7bff,#5fcf6e,#FF5A1F)"], ["white", "White", "#fff"], ["black", "Black", "#000"]].map(([m, l, c]) => `<button type="button" role="radio" data-m="${m}" aria-checked="${st.mode === m}"><i style="background:${c}"></i>${l}</button>`).join("")}</div>
          ${opts.partners ? "" : `<label class="rxl-size"><span>Size</span><input type="range" id="rxl-sz" min="60" max="150" step="1" value="${Math.round((opts.size || 1) * 100)}" aria-label="Logo size"><output id="rxl-szv">${Math.round((opts.size || 1) * 100)}%</output></label>`}
        </div>
        <div class="rxe-f"><button type="button" id="rxl-no">Cancel</button><button type="button" class="pri" id="rxl-ok" disabled>Done</button></div></div>`;
      document.body.appendChild(ov); requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("on")));
      const stage = ov.querySelector("#rxl-stage"), lg = stage.querySelector(".lg"), ok = ov.querySelector("#rxl-ok");
      const busy = msg => { stage.querySelector(".busy")?.remove(); if (msg) stage.insertAdjacentHTML("beforeend", `<div class="busy">${msg}</div>`); };
      const render = async () => {
        const my = ++st.seq; st.busy = true; ok.disabled = true; busy("Cleaning up your logo…");
        try {
          if (opts.file) { const cut = st.cropper ? await st.cropper.crop() : opts.file; st.src = await rnxProcessLogo(cut, "original"); }
          const base = st.src || opts.src || opts.current;
          const out = await rnxProcessLogo(base, st.mode);
          if (my !== st.seq) return;
          st.out = out; lg.src = URL.createObjectURL(out); lg.hidden = false; const cur = ov.querySelector("#rxl-cur"); if (cur) cur.src = lg.src; busy(""); ok.disabled = false;
          // the picture's background isn't plain: say so, and how to get a clean logo (they can still keep this one)
          if (opts.file && st.whole === undefined) { st.whole = null; try { st.whole = !(await rnxProcessLogo(opts.file, "original")).busyBg; } catch (e) {} }
          const warn = ov.querySelector("#rxl-warn"); if (warn) warn.hidden = !(opts.file && st.src && st.src.busyBg && !st.whole);
        } catch (e) { if (my === st.seq) busy(e.message === "No logo found in this picture" ? "No logo found here: move the box around your logo" : "Couldn't read this picture. Try another one."); }
        finally { if (my === st.seq) st.busy = false; }
      };
      const close = v => { ov.classList.remove("on"); document.removeEventListener("keydown", key, true); setTimeout(() => ov.remove(), 300); res(v); };
      const key = e => {
        if (e.key === "Escape") { e.stopPropagation(); close(null); }
        if (e.key === "Tab") { const f = [...ov.querySelectorAll("button:not([disabled]),[tabindex='0']")]; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
      };
      document.addEventListener("keydown", key, true);
      ov.querySelector(".rxe-x").onclick = () => close(null);
      ov.querySelector("#rxl-no").onclick = () => close(null);
      ok.onclick = () => { if (!st.busy && st.out) close({ src: opts.file ? st.src : null, out: st.out, mode: st.mode, size: st.size }); };
      // logo size on the page: the preview follows the slider
      st.size = opts.size || 1; stage.style.setProperty("--lgs", st.size);
      const sz = ov.querySelector("#rxl-sz");
      if (sz) sz.oninput = () => { st.size = +sz.value / 100; stage.style.setProperty("--lgs", st.size); ov.querySelector("#rxl-szv").textContent = sz.value + "%"; };
      ov.querySelectorAll(".rxl-seg button").forEach(b => b.onclick = () => { st.mode = b.dataset.m; ov.querySelectorAll(".rxl-seg button").forEach(x => x.setAttribute("aria-checked", x === b)); render(); });
      ov.querySelectorAll(".rxl-mini button").forEach(b => b.onclick = () => { ov.querySelectorAll(".rxl-mini button").forEach(x => x.setAttribute("aria-checked", x === b)); stage.classList.toggle("desk", b.dataset.v === "desk"); });
      ov.querySelector(".rxe-x").focus({ preventScroll: true });
      const start = async () => {
        if (opts.file && window.rnxLogoCropper) {
          const host = ov.querySelector("#rxl-crop"), slot = ov.querySelector("#rxl-msg");
          const fit = () => { const im = host.querySelector(".rxc-stage img"), bx = ov.querySelector("#rxl-lbox"); if (!im || !im.naturalWidth || !bx) return; const r = bx.getBoundingClientRect(), k = Math.min((r.width - 16) / im.naturalWidth, (r.height - 16) / im.naturalHeight); im.style.width = Math.max(20, Math.round(im.naturalWidth * k)) + "px"; im.style.height = "auto"; };
          const watch = new MutationObserver(() => { const m = host.querySelector(".rxc-msg"); if (m) slot.innerHTML = m.innerHTML; const im = host.querySelector(".rxc-stage img"); if (im) { im.complete ? fit() : (im.onload = fit); } });
          watch.observe(host, { childList: true, subtree: true, characterData: true });
          window.addEventListener("resize", fit);
          st.cropper = await rnxLogoCropper(host, opts.file, opts.getToken); st.cropper.onChange(render);
          const m = host.querySelector(".rxc-msg"); if (m) slot.innerHTML = m.innerHTML; fit();
        }
        render();
      };
      // another picture without leaving the editor
      const other = ov.querySelector("#rxl-other");
      if (other) other.onclick = () => {
        const i = document.createElement("input"); i.type = "file"; i.accept = "image/*,.svg"; i.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0"; document.body.appendChild(i);
        i.onchange = () => { const f = i.files[0]; setTimeout(() => i.remove(), 1000); if (!f) return; opts.file = f; st.src = null; st.whole = undefined; ov.querySelector("#rxl-warn").hidden = true; start(); };
        i.click();
      };
      start();
    });
  };

  // the phone keyboard slides over the page (nothing moves up with it); only the box you're typing in
  // scrolls into the part of the screen the keyboard leaves free. Buttons at the bottom stay where they are.
  (function keyboard() {
    if (window.__rnxKb) return; window.__rnxKb = 1;
    const vv = window.visualViewport, root = document.documentElement;
    // room to scroll the last boxes above the keyboard (padding only: nothing on screen moves)
    const st = document.createElement("style");
    st.textContent = `html.kb-open body{padding-bottom:var(--kb,0px)}
      html.kb-open .rx-sh-b,html.kb-open .rxe-b,html.kb-open .rxa-box,html.kb-open #cs-b,html.kb-open [data-scroll]{padding-bottom:calc(var(--kb,0px) + 24px)}`;
    document.head.appendChild(st);
    const upd = () => {
      const k = vv ? Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) : 0;
      root.style.setProperty("--kb", (k > 60 ? k : 0) + "px");
      root.classList.toggle("kb-open", k > 60);
    };
    if (vv) { vv.addEventListener("resize", upd); vv.addEventListener("scroll", upd); }
    upd();
    const typing = el => el && el.matches && el.matches('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color]),textarea,select,[contenteditable="true"]');
    const free = () => vv ? { top: vv.offsetTop, bottom: vv.offsetTop + vv.height } : { top: 0, bottom: innerHeight };
    const show = el => {
      if (!el || !el.isConnected || document.activeElement !== el) return;
      const sm = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      const sc = el.closest(".rx-sh-b,.rxe-b,.rxa-box,#cs-b,[data-scroll]"), f = free();
      // the visible part: inside the window that scrolls, above the keyboard
      const v = sc ? sc.getBoundingClientRect() : { top: f.top, bottom: f.bottom };
      const top = Math.max(v.top, f.top) + 8, bottom = Math.min(v.bottom, f.bottom) - 8;
      const by = d => d && (sc ? sc.scrollBy({ top: d, behavior: sm }) : window.scrollBy({ top: d, behavior: sm }));
      // a small form (box + its own buttons): show the whole form when it fits
      const box = el.closest(".rx-comp,[data-reveal]");
      if (box && box.offsetHeight <= bottom - top) { const r = box.getBoundingClientRect(); return by(r.bottom > bottom ? r.bottom - bottom : r.top < top ? r.top - top : 0); }
      // otherwise only when the box is hidden, and only just enough to see it
      const r = el.getBoundingClientRect();
      by(r.bottom > bottom ? r.bottom - bottom + 12 : r.top < top ? r.top - top - 12 : 0);
    };
    document.addEventListener("focusin", e => {
      const el = e.target; if (!typing(el)) return;
      // inside a window: the page behind it never jumps
      if (el.closest(".rx-sheet,.rxe-box,.cls-box,.rxa-box,[data-sheet]")) { const y = window.scrollY; requestAnimationFrame(() => { if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y); }); }
      let done = false; const go = () => { if (!done) { done = true; show(el); } };
      if (vv) { const once = () => { vv.removeEventListener("resize", once); setTimeout(go, 80); }; vv.addEventListener("resize", once); setTimeout(() => { vv.removeEventListener("resize", once); go(); }, 600); }
      else setTimeout(go, 350);
    });
    // a tap on a box: focus it without the browser's own jump (iPhone pushes the whole page up, even when there's room);
    // our show() above moves things only if the keyboard would hide the box. Date/time boxes and lists keep the native tap.
    let t0 = null;
    document.addEventListener("touchstart", e => { const t = e.touches[0]; t0 = t ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
    document.addEventListener("touchend", e => {
      const lb = e.target.closest && e.target.closest("label"), el = typing(e.target) ? e.target : lb && typing(lb.control) ? lb.control : null;
      if (!el || el === document.activeElement || el.disabled || el.readOnly || el.tagName === "SELECT" || /^(date|time|datetime-local|month|week|range)$/.test(el.type)) return;
      const t = e.changedTouches[0]; if (!t0 || !t || Math.abs(t.clientX - t0.x) > 10 || Math.abs(t.clientY - t0.y) > 10) return;   // that was a scroll
      e.preventDefault();
      el.focus({ preventScroll: true });
      try { const n = el.value.length; el.setSelectionRange(n, n); } catch (er) {}   // cursor at the end (email boxes don't allow it: fine)
    }, { passive: false });
    // the keyboard's "Next" key goes to the next box of the same form or window
    document.addEventListener("keydown", e => {
      const el = e.target; if (e.key !== "Enter" || e.defaultPrevented || !typing(el) || el.getAttribute("enterkeyhint") !== "next") return;
      const scope = el.closest("form,.rx-sheet,.rxe-box,.cls-box,.rxa-box,.ob,[data-sheet]") || document.body;
      const all = [...scope.querySelectorAll("input,textarea,select")].filter(x => typing(x) && !x.disabled && x.offsetParent !== null);
      const nx = all[all.indexOf(el) + 1]; if (!nx) return;
      e.preventDefault(); nx.focus({ preventScroll: true });
    });
    // tapping outside a box closes the keyboard (so the buttons it covered are back)
    document.addEventListener("pointerdown", e => {
      const a = document.activeElement;
      if (!root.classList.contains("kb-open") || !typing(a) || typing(e.target) || e.target.closest("button,a,label,[role=option],[role=listbox],.rxs,select")) return;
      a.blur();
    }, { passive: true });
    // something opening right under a tap (a calendar, a list): bring it into view too
    window.rnxReveal = el => setTimeout(() => el && el.isConnected && el.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
  })();
})();

/* Keep phone/password-manager autofill bars off ordinary text boxes (names, notes, search...).
   Sign-in fields (email, password, codes) and fields that ask for autofill on purpose are left alone. */
(function () {
  const KEEP = /^(email|username|current-password|new-password|one-time-code|tel)$/;
  const quiet = el => {
    if (el.dataset.rxAf) return;
    el.dataset.rxAf = "1";
    const t = (el.type || "").toLowerCase(), ac = (el.getAttribute("autocomplete") || "").toLowerCase();
    if (t === "email" || t === "password" || t === "tel" || KEEP.test(ac)) return;
    if (el.closest("form[data-allow-autofill]")) return;
    el.setAttribute("autocomplete", "off");
    // no word suggestions in short boxes (names, numbers, search): autocorrect + spellcheck off is what makes Safari drop them; notes keep them
    if (el.tagName !== "TEXTAREA") { el.setAttribute("autocorrect", "off"); el.setAttribute("spellcheck", "false"); }
    el.setAttribute("data-form-type", "other");
    el.setAttribute("data-1p-ignore", "");
    el.setAttribute("data-lpignore", "true");
    el.setAttribute("data-bwignore", "");
  };
  const SEL = 'input:not([type]),input[type=text],input[type=search],input[type=url],input[type=number],textarea';
  const scan = root => { if (root.matches?.(SEL)) quiet(root); root.querySelectorAll?.(SEL).forEach(quiet); };
  const start = () => { scan(document); new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && scan(n)))).observe(document.body, { childList: true, subtree: true }); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();

/* "We don't have your championship yet": the request sheet (sign-up and editor).
   rnxRequestChamp(name) → Promise<{name, website_url, notes} | null>. Saving is up to the caller
   (during sign-up the page doesn't exist yet, so the request is filed when it's created). */
(function () {
  const CSS = `
  .rqc-24{display:flex;align-items:center;gap:16px;padding:16px 18px;border-radius:16px;background:linear-gradient(135deg,rgba(255,90,31,.16),rgba(255,90,31,.04) 70%);border:1px solid rgba(255,90,31,.35)}
  .rqc-24 .n{display:flex;align-items:baseline;gap:3px;flex:none;color:#FF5A1F;font:800 56px/.85 'Barlow Condensed',sans-serif;letter-spacing:-.5px}
  .rqc-24 .n small{font:700 22px/1 'Barlow Condensed',sans-serif;letter-spacing:0}
  .rqc-24 .t{display:grid;gap:3px;padding-left:16px;border-left:1px solid rgba(255,90,31,.3)}
  .rqc-24 b{font:700 19px/1.15 'Barlow Condensed',sans-serif;color:#f2f2ef}
  .rqc-24 span{color:#c4c6cc;font-size:14px;line-height:1.35}
  .rqc-pitch{margin:2px 0 -4px;color:#b9bbc1;font-size:15px;line-height:1.45}
  .rqc-auto{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:4px 0 2px}
  .rqc-auto div{display:grid;justify-items:center;gap:6px;padding:10px 4px;border-radius:12px;background:#17191e;border:1px solid #262930;text-align:center}
  .rqc-auto svg{width:22px;height:22px;color:#FF5A1F}
  .rqc-auto span{font:600 11.5px/1.15 Barlow,system-ui,sans-serif;color:#d5d6d9}
  .rqc-free{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;background:rgba(95,207,110,.08);border:1px solid rgba(95,207,110,.3);color:#bfe8c7;font-size:14px}
  .rqc-free svg{width:18px;height:18px;flex:none;color:#7ddf9a}
  .rqc-f{display:grid;gap:6px} .rqc-f label{font:600 13px Barlow,system-ui,sans-serif;color:#c9cbd0}
  .rqc-f input,.rqc-f textarea{width:100%;box-sizing:border-box;min-height:46px;padding:11px 13px;border-radius:12px;border:1px solid #3b3e47;background:#0f1013;color:#f2f2ef;font:16px Barlow,system-ui,sans-serif}
  .rqc-f textarea{min-height:70px;resize:vertical}
  .rqc-f small{color:#8d9097;font-size:12.5px;line-height:1.35}
  .rqc-err{color:#ff8a7a;font-size:13px}
  @media (max-width:420px){.rqc-auto{gap:5px}.rqc-auto div{padding:9px 2px}.rqc-auto span{font-size:10.5px}}`;
  let styled = false;
  const style = () => { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const AUTO = [
    ["Calendar", I('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>')],
    ["Timetables", I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>')],
    ["Broadcast / Live stream", I('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6M12 17v4"/>')],
    ["Live timing", I('<path d="M4 18h3l2-6 3 9 3-13 2 10h3"/>')]
  ];
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  window.rnxRequestChamp = function (name) {
    style(); window.rnxThumbBtn && window.rnxThumbBtn("", "rqc-none", "");   // loads the shared sheet styles
    return new Promise(res => {
      const ov = document.createElement("div"); ov.className = "rxe"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Request a championship");
      ov.innerHTML = `<div class="rxe-back"></div><div class="rxe-box">
        <div class="rxe-h"><div><small>Request a championship</small><b>${esc(name || "Your championship")}</b></div><button type="button" class="rxe-x" aria-label="Close">${X}</button></div>
        <div class="rxe-b">
          <div class="rqc-24"><div class="n">24<small>h</small></div><div class="t"><b>Added within 24 hours</b><span>We don't have it yet, so we add it for you.</span></div></div>
          <p class="rqc-pitch">Once it's in, everything runs by itself, all season:</p>
          <div class="rqc-auto">${AUTO.map(([l, i]) => `<div>${i}<span>${l}</span></div>`).join("")}</div>
          <div class="rqc-free">${I('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}<span>You don't pay anything until it's live on your page.</span></div>
          <div class="rqc-f"><label for="rqc-n">Championship name</label><input id="rqc-n" value="${esc(name || "")}" autocomplete="off" autocapitalize="words"></div>
          <div class="rqc-f"><label for="rqc-t">Official website or anything we should know <span style="color:#8d9097;font-weight:500">(optional)</span></label><textarea id="rqc-t" maxlength="500"></textarea></div>
          <div class="rqc-err" id="rqc-e" hidden></div>
        </div>
        <div class="rxe-f"><button type="button" id="rqc-no">Cancel</button><button type="button" class="pri" id="rqc-ok">Request it</button></div></div>`;
      document.body.appendChild(ov); requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("on")));
      const $ = q => ov.querySelector(q);
      const close = v => { ov.classList.remove("on"); document.removeEventListener("keydown", key, true); setTimeout(() => ov.remove(), 300); res(v); };
      const key = e => { if (e.key === "Escape") { e.stopPropagation(); close(null); } };
      document.addEventListener("keydown", key, true);
      $(".rxe-x").onclick = () => close(null); $("#rqc-no").onclick = () => close(null);
      const err = m => { $("#rqc-e").textContent = m; $("#rqc-e").hidden = !m; };
      $("#rqc-ok").onclick = () => {
        const n = $("#rqc-n").value.trim(), t = $("#rqc-t").value.trim();
        if (n.length < 2) { $("#rqc-n").focus(); return err("Add the championship's name."); }
        // a website written in the text is picked up for the review (social media pages aren't official sites)
        let u = null; const m = t.match(/(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/[^\s]*)?/i);
        if (m) { try { const x = new URL(/^https?:\/\//i.test(m[0]) ? m[0] : "https://" + m[0]); if (!/(facebook|instagram|tiktok|x|twitter|youtube)\.com$/i.test(x.hostname.replace(/^www\./, ""))) u = x.href; } catch (e) {} }
        close({ name: n, website_url: u, notes: t || null });
      };
      setTimeout(() => (name ? $("#rqc-t") : $("#rqc-n")).focus(), 250);
    });
  };
  // championship search: full name, short name and the other names it goes by ("WEC", "GT World Challenge")
  window.rnxSeriesMatch = function (s, q) {
    q = String(q || "").trim().toLowerCase(); if (!q) return 0;
    const names = [s.name, s.short_name, ...(s.aliases || [])].filter(Boolean).map(x => String(x).toLowerCase());
    if (names.some(x => x === q)) return 3;
    if (names.some(x => x.startsWith(q))) return 2;
    if (names.some(x => x.includes(q))) return 1;
    return 0;
  };
})();

// ---------- a small yes / no question, on top of any sheet ----------
// rnxConfirm({ title, text, yes, no, danger }) → Promise<boolean>
window.rnxConfirm = function (o) {
  if (!document.getElementById("rxq-css")) {
    const st = document.createElement("style"); st.id = "rxq-css";
    st.textContent = `.rxq{position:fixed;inset:0;z-index:5000;display:grid;place-items:center;padding:20px;background:rgba(5,6,8,.66);backdrop-filter:blur(3px);animation:rxqF .18s ease}
.rxq-b{width:100%;max-width:380px;background:#17191e;border:1px solid #2c2f37;border-radius:20px;padding:22px 20px 18px;color:#f4f4f2;font-family:Barlow,system-ui,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.5);animation:rxqU .22s cubic-bezier(.2,.85,.25,1)}
.rxq-b h3{margin:0 0 8px;font:800 22px/1.1 'Barlow Condensed',Barlow,sans-serif;letter-spacing:.01em;text-transform:uppercase}
.rxq-b p{margin:0 0 18px;color:#a9acb4;font-size:15px;line-height:1.45}
.rxq-f{display:flex;gap:8px}.rxq-f button{flex:1;min-height:48px;border-radius:12px;font:600 15.5px Barlow,system-ui,sans-serif;cursor:pointer;border:1px solid #33363f;background:#1f2228;color:#f4f4f2}
.rxq-f .y{background:#ff5a1f;border-color:#ff5a1f;color:#fff}.rxq-f .y.d{background:#e5483b;border-color:#e5483b}
.rxq-f button:focus-visible{outline:2px solid #fff;outline-offset:2px}
@keyframes rxqF{from{opacity:0}}@keyframes rxqU{from{opacity:0;transform:translateY(10px) scale(.98)}}
@media (prefers-reduced-motion:reduce){.rxq,.rxq-b{animation:none}}`;
    document.head.appendChild(st);
  }
  return new Promise(res => {
    const back = document.activeElement, ov = document.createElement("div"); ov.className = "rxq";
    const e = s => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    ov.innerHTML = `<div class="rxq-b" role="alertdialog" aria-modal="true" aria-labelledby="rxq-h" aria-describedby="rxq-p"><h3 id="rxq-h">${e(o.title)}</h3>${o.text ? `<p id="rxq-p">${e(o.text)}</p>` : ""}<div class="rxq-f"><button type="button" class="n">${e(o.no || "Cancel")}</button><button type="button" class="y${o.danger ? " d" : ""}">${e(o.yes || "Yes")}</button></div></div>`;
    const done = v => { ov.remove(); document.removeEventListener("keydown", key, true); back?.focus?.({ preventScroll: true }); res(v); };
    const key = ev => { if (ev.key === "Escape") { ev.stopPropagation(); ev.preventDefault(); done(false); } if (ev.key === "Tab") { ev.preventDefault(); (document.activeElement === ov.querySelector(".y") ? ov.querySelector(".n") : ov.querySelector(".y")).focus(); } };
    ov.querySelector(".n").onclick = () => done(false); ov.querySelector(".y").onclick = () => done(true);
    ov.onclick = ev => { if (ev.target === ov) done(false); };
    document.addEventListener("keydown", key, true); document.body.appendChild(ov); ov.querySelector(".n").focus({ preventScroll: true });
  });
};

// ---------- names that can be whatsthelink pages: suggestions while typing ----------
// rnxPageSuggest(input, { kind: "team" | "athlete", multi: true for a comma list, exclude: [profile ids] })
// Picking a page writes its name; anything else stays plain text. input.rnxPicks() → [{ id, name }] still in the field.
window.rnxPageSuggest = function (input, o) {
  if (!input || input._rnxSug) return; input._rnxSug = true;
  if (!document.getElementById("rxs-css")) {
    const st = document.createElement("style"); st.id = "rxs-css";
    st.textContent = `.rxs-wrap{position:relative;display:block}
.rxs.up{top:auto;bottom:calc(100% + 6px)}
.rxs{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:30;background:#1b1d23;border:1px solid #33363f;border-radius:14px;padding:6px;box-shadow:0 18px 40px rgba(0,0,0,.45);font-family:Barlow,system-ui,sans-serif}
.rxs-h{padding:6px 8px 4px;font:700 11px Barlow,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8e919b}
.rxs-i{display:flex;align-items:center;gap:10px;width:100%;padding:8px;border:0;border-radius:10px;background:none;color:#f4f4f2;font:inherit;text-align:left;cursor:pointer}
.rxs-i[aria-selected="true"],.rxs-i:hover{background:#262931}
.rxs-av{flex:none;width:32px;height:32px;border-radius:50%;overflow:hidden;background:#2a2d35;display:grid;place-items:center;font:700 13px Barlow,sans-serif;color:#9a9ca3}.rxs-av img{width:100%;height:100%;object-fit:cover}
.rxs-t{min-width:0;display:grid}.rxs-t b{font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rxs-t small{font-size:12px;color:#8e919b}
.rxs-ok{flex:none;margin-left:auto;font-size:12px;color:#ff9d6b}`;
    document.head.appendChild(st);
  }
  const C = window.RNX_CONFIG || {}, picks = new Map((o.picks || []).map(p => [p.id, p.name]));
  // the list hangs right under the box itself (not under its help text)
  const host = document.createElement("span"); host.className = "rxs-wrap"; input.parentNode.insertBefore(host, input); host.appendChild(input);
  const box = document.createElement("div"); box.className = "rxs"; box.hidden = true; box.setAttribute("role", "listbox"); host.appendChild(box);
  // not enough room under the box (keyboard): the list opens above it
  const side = () => { const vv = window.visualViewport, r = input.getBoundingClientRect(), vTop = vv ? vv.offsetTop : 0, vBot = vTop + (vv ? vv.height : innerHeight); const h = box.offsetHeight || 240; box.classList.toggle("up", vBot - r.bottom < h + 12 && r.top - vTop > vBot - r.bottom); };
  input.setAttribute("autocomplete", "off"); input.setAttribute("aria-autocomplete", "list");
  const e = s => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const seg = () => { const v = input.value; if (!o.multi) return { pre: "", q: v.trim() }; const i = v.lastIndexOf(","); return { pre: i < 0 ? "" : v.slice(0, i + 1) + " ", q: v.slice(i + 1).trim() }; };
  let list = [], at = -1, tmr, seq = 0, skip = false;
  const close = () => { box.hidden = true; at = -1; };
  const draw = () => {
    if (!list.length) return close();
    box.innerHTML = `<div class="rxs-h">On whatsthelink</div>` + list.map((p, i) => `<button type="button" class="rxs-i" role="option" data-i="${i}" aria-selected="${i === at}"><span class="rxs-av">${p.photo_url ? `<img src="${e(p.photo_url)}" alt="">` : e((p.display_name || "?")[0])}</span><span class="rxs-t"><b>${e(p.display_name)}</b><small>${e(location.host + "/" + p.slug)}</small></span>${picks.has(p.id) ? `<span class="rxs-ok">Added</span>` : ""}</button>`).join("");
    box.hidden = false; side();
    box.querySelectorAll("[data-i]").forEach(b => b.onmousedown = ev => { ev.preventDefault(); pick(list[+b.dataset.i]); });
  };
  const pick = p => { const s = seg(); input.value = s.pre + p.display_name + (o.multi ? ", " : ""); picks.set(p.id, p.display_name); close(); skip = true; input.dispatchEvent(new Event("input", { bubbles: true })); input.focus(); };
  const find = async () => {
    const s = seg(), q = s.q.trim(), my = ++seq;
    if (q.length < 2) { list = []; return close(); }
    // the server search ignores accents and finds close spellings ("deletraz", "deltraz" → Delétraz)
    try {
      const r = await fetch(`${C.url}/rest/v1/rpc/search_pages`, { method: "POST", headers: { apikey: C.key, "Content-Type": "application/json" }, body: JSON.stringify({ p_q: q, p_team: o.kind === "team", p_exclude: (o.exclude || []).filter(Boolean) }) });
      if (my !== seq) return; list = r.ok ? await r.json() : [];
    } catch (err) { list = []; }
    at = -1; draw();
  };
  input.addEventListener("input", () => { if (skip) { skip = false; return; } clearTimeout(tmr); tmr = setTimeout(find, 220); });
  input.addEventListener("keydown", ev => {
    if (box.hidden) return;
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { ev.preventDefault(); at = (at + (ev.key === "ArrowDown" ? 1 : -1) + list.length) % list.length; draw(); }
    else if (ev.key === "Enter" && at >= 0) { ev.preventDefault(); ev.stopImmediatePropagation(); pick(list[at]); }
    else if (ev.key === "Escape") { ev.stopPropagation(); close(); }
  }, true);
  input.addEventListener("blur", () => setTimeout(close, 150));
  // the pages picked whose name is still in the field
  input.rnxPicks = () => { const k = t => String(t || "").toLowerCase().trim(); const names = (o.multi ? input.value.split(",") : [input.value]).map(k); return [...picks].filter(([, n]) => names.includes(k(n))).map(([id, name]) => ({ id, name })); };
};

// ---------- countries: flag + English name, and a searchable picker (a sheet) ----------
// rnxCountry(code) → { code, name, flag }; rnxCountryPick({ value, title }) → Promise<code | "" (cleared) | null (cancelled)>
(function () {
  const CODES = "AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR VG BN BG BF BI KH CM CA CV KY CF TD CL CN CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RE RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TC TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW".split(" ");
  let dn = null; try { dn = new Intl.DisplayNames(["en"], { type: "region" }); } catch (e) {}
  const flag = c => String.fromCodePoint(...[...c].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65));
  const ALL = CODES.map(c => ({ code: c, name: (dn && dn.of(c)) || c, flag: flag(c) })).sort((a, b) => a.name.localeCompare(b.name));
  const fold = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const ALIAS = { GB: "uk england scotland wales britain", US: "usa america", AE: "uae emirates dubai", NL: "holland", KR: "korea", CZ: "czechia", CH: "suisse schweiz" };
  window.rnxCountry = c => ALL.find(x => x.code === String(c || "").toUpperCase()) || null;
  window.rnxCountryPick = function (o = {}) {
    return new Promise(done => {
      if (!document.getElementById("rx-cp-css")) {
        const st = document.createElement("style"); st.id = "rx-cp-css"; st.textContent = `
          .rx-cp{position:fixed;inset:0;z-index:2147483100;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55);opacity:0;transition:opacity .2s}
          .rx-cp.on{opacity:1}
          .rx-cp-c{width:100%;max-width:480px;height:min(78vh,640px);display:flex;flex-direction:column;background:#15161b;border:1px solid #2a2c33;border-bottom:0;border-radius:22px 22px 0 0;color:#f2f2ef;font-family:Barlow,system-ui,sans-serif;transform:translateY(24px);transition:transform .28s cubic-bezier(.2,.85,.25,1);padding-bottom:env(safe-area-inset-bottom)}
          .rx-cp.on .rx-cp-c{transform:none}
          @media (min-width:620px){.rx-cp{align-items:center}.rx-cp-c{border-bottom:1px solid #2a2c33;border-radius:22px;height:min(70vh,600px)}}
          .rx-cp-h{display:flex;align-items:center;justify-content:space-between;padding:16px 18px 10px}
          .rx-cp-h b{font:700 17px 'Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase}
          .rx-cp-h button{height:36px;padding:0 14px;border-radius:999px;border:1px solid #33363e;background:none;color:#c9cbd0;font:600 14px Barlow,system-ui,sans-serif;cursor:pointer}
          .rx-cp-q{margin:0 14px 8px;position:relative}
          .rx-cp-q input{width:100%;box-sizing:border-box;height:46px;padding:0 14px 0 40px;border-radius:12px;border:1px solid #33363e;background:#0f1014;color:#f2f2ef;font:500 16px Barlow,system-ui,sans-serif;outline:none}
          .rx-cp-q input:focus{border-color:#FF5A1F}
          .rx-cp-q svg{position:absolute;left:13px;top:50%;width:18px;height:18px;transform:translateY(-50%);color:#7b7e87}
          .rx-cp-l{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 8px 10px}
          .rx-cp-o{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:0 10px;border:0;border-radius:10px;background:none;color:#f2f2ef;font:500 16px Barlow,system-ui,sans-serif;text-align:left;cursor:pointer}
          .rx-cp-o:hover,.rx-cp-o:focus-visible{background:#22242b;outline:none}
          .rx-cp-o .f{font-size:22px;line-height:1;width:28px;text-align:center}
          .rx-cp-o[aria-selected="true"]{color:#FF8A5B}.rx-cp-o[aria-selected="true"]::after{content:"✓";margin-left:auto;color:#FF5A1F}
          .rx-cp-e{padding:24px 12px;color:#8b8e97;text-align:center}`;
        document.head.appendChild(st);
      }
      const ov = document.createElement("div"); ov.className = "rx-cp"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", o.title || "Country");
      ov.innerHTML = `<div class="rx-cp-c"><div class="rx-cp-h"><b>${o.title || "Country"}</b><button type="button" data-x>Cancel</button></div>
        <label class="rx-cp-q"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Search</span><input type="search" placeholder="Search" autocomplete="off" enterkeyhint="done"></label>
        <div class="rx-cp-l" role="listbox"></div></div>`;
      document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("on"));
      const list = ov.querySelector(".rx-cp-l"), q = ov.querySelector("input");
      const draw = () => {
        const t = fold(q.value.trim());
        const rows = ALL.filter(c => !t || fold(c.name).includes(t) || c.code.toLowerCase() === t || (ALIAS[c.code] || "").includes(t));
        const cur = String(o.value || "").toUpperCase();
        list.innerHTML = rows.length ? rows.map(c => `<button type="button" class="rx-cp-o" role="option" data-c="${c.code}" aria-selected="${c.code === cur}"><span class="f" aria-hidden="true">${c.flag}</span>${c.name}</button>`).join("") : `<div class="rx-cp-e">No country found</div>`;
      };
      draw();
      const close = v => { ov.classList.remove("on"); document.removeEventListener("keydown", key, true); setTimeout(() => ov.remove(), 220); done(v); };
      const key = e => { if (e.key === "Escape") { e.stopPropagation(); close(null); } if (e.key === "Enter" && document.activeElement === q) { const f = list.querySelector("[data-c]"); if (f) close(f.dataset.c); } };
      document.addEventListener("keydown", key, true);
      q.addEventListener("input", draw);
      ov.addEventListener("click", e => { if (e.target === ov || e.target.closest("[data-x]")) return close(null); const b = e.target.closest("[data-c]"); if (b) close(b.dataset.c); });
      setTimeout(() => { if (window.matchMedia("(min-width:620px)").matches) q.focus(); const s = list.querySelector('[aria-selected="true"]'); if (s) s.scrollIntoView({ block: "center" }); }, 60);
    });
  };
})();
