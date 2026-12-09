// whatsthelink editor: the bottom menu bar and its tabs: Account and Share (Instagram Stories).
// Part of the editor (rnx-edit.js loads it). The editor's shared tools come in through X (X.R, X.sheet, X.api…).
(window.RXF = window.RXF || {}).tabs = function (X) {
  // ---------- bottom menu bar (My page · Share · Account), editor only ----------
  // thin line icons; the selected one gets a slightly heavier line (home fills, like Instagram)
  const TAB_ICONS = {
    page: on => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M4.25 10.2 12 4l7.75 6.2V19a1.25 1.25 0 0 1-1.25 1.25H14.5v-5.5h-5v5.5H5.5A1.25 1.25 0 0 1 4.25 19z"/></svg>`,
    share: on => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M20.6 3.4 3.9 10.1a.5.5 0 0 0 0 .93l6.6 2.47 2.47 6.6a.5.5 0 0 0 .93 0z"/>${on ? "" : '<path d="M20.6 3.4 10.5 13.5"/>'}</svg>`
  };
  const TAB_CSS = `
  .rx-tabs{position:fixed;left:50%;bottom:calc(4px + env(safe-area-inset-bottom));z-index:940;display:flex;gap:2px;padding:6px;border-radius:999px;
    background:rgba(30,31,37,.66);-webkit-backdrop-filter:blur(26px) saturate(1.7);backdrop-filter:blur(26px) saturate(1.7);
    border:1px solid rgba(255,255,255,.09);box-shadow:0 14px 44px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.07);
    transform:translate(-50%,0);transition:transform .42s cubic-bezier(.2,.9,.25,1),opacity .3s ease;font:600 11px Barlow,system-ui,sans-serif}
  body.rx-view .rx-tabs,body.rx-on .rx-tabs,body.rx-notabs .rx-tabs{transform:translate(-50%,140%);opacity:0;pointer-events:none}
  .rx-tabs .rx-ind{position:absolute;top:6px;left:6px;width:72px;height:52px;border-radius:999px;background:rgba(255,255,255,.13);transition:transform .5s cubic-bezier(.34,1.32,.5,1);pointer-events:none}
  .rx-tsep{align-self:center;width:1px;height:26px;margin:0 4px;background:rgba(255,255,255,.14)}
  .rx-prevb{display:flex;align-items:center;gap:7px;height:44px;padding:0 16px 0 13px;border:0;border-radius:999px;background:rgba(255,255,255,.92);color:#0d0e11;font:700 14px Barlow,system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .15s,background .2s}
  .rx-prevb svg{width:17px;height:17px;flex:none}
  .rx-prevb:hover{background:#fff}.rx-prevb:active{transform:scale(.96)}
  .rx-prevb:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
  @media (max-width:360px){.rx-prevb span{display:none}.rx-prevb{padding:0 13px}}
  .rx-tab{position:relative;width:72px;height:52px;border:0;border-radius:999px;background:none;color:rgba(255,255,255,.6);display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .25s}
  .rx-tab svg{width:27px;height:27px;transition:transform .25s cubic-bezier(.3,1.4,.5,1)}
  .rx-tab:active svg,.rx-tab:active .rx-tav{transform:scale(.86)}
  .rx-tab[aria-selected="true"]{color:#fff}
  .rx-tab:hover{color:rgba(255,255,255,.88)}
  .rx-tab:focus-visible{outline:2px solid #FF5A1F;outline-offset:-2px}
  .rx-tav{width:28px;height:28px;border-radius:50%;background:#2a2c33 center/cover no-repeat;display:grid;place-items:center;font:700 11px Barlow,system-ui,sans-serif;color:#cfd0d4;box-shadow:0 0 0 1.5px rgba(255,255,255,.35);transition:box-shadow .25s,transform .25s cubic-bezier(.3,1.4,.5,1)}
  .rx-tab[aria-selected="true"] .rx-tav{box-shadow:0 0 0 2px #0f1014,0 0 0 4px #fff}
  .rx-tdot{position:absolute;top:11px;right:20px;width:8px;height:8px;border-radius:50%;background:#FF5A1F;box-shadow:0 0 0 2px rgba(30,31,37,.9)}
  .rx-ttip{position:absolute;bottom:calc(100% + 10px);left:50%;transform:translate(-50%,4px);padding:5px 10px;border-radius:8px;background:#f4f4f2;color:#0b0c0f;font:600 12.5px Barlow,system-ui,sans-serif;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .15s,transform .15s}
  @media (hover:hover){.rx-tab:hover .rx-ttip{opacity:1;transform:translate(-50%,0);transition-delay:.35s}}
  body.rx-edit:not(.rx-view){padding-bottom:calc(96px + env(safe-area-inset-bottom))}

  /* full-screen panes for Share and Account */
  html.wt-pane-on,html.wt-pane-on body{overflow:hidden}
  .wt-pane{position:fixed;inset:0;z-index:930;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:#0b0c0f;color:#f2f2ef;font:16px/1.45 Barlow,system-ui,sans-serif;
    padding:calc(22px + env(safe-area-inset-top)) 18px calc(118px + env(safe-area-inset-bottom));opacity:0;visibility:hidden;transform:translateY(14px);transition:opacity .26s ease,transform .34s cubic-bezier(.2,.85,.25,1),visibility 0s .34s}
  .wt-pane.on{opacity:1;visibility:visible;transform:none;transition:opacity .26s ease,transform .34s cubic-bezier(.2,.85,.25,1)}
  .wt-pane-in{max-width:560px;margin:0 auto}
  .wt-ph-t{font:800 34px/1 'Barlow Condensed',Barlow,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.01em;margin:4px 0 6px}
  .wt-ph-s{color:#9a9da6;font-size:15px;margin:0 0 20px}
  .wt-grp{background:#15161b;border:1px solid #25272e;border-radius:18px;overflow:hidden;margin:0 0 14px}
  .wt-grp-l{font:600 12px Barlow,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#7d808a;margin:22px 4px 8px}
  .wt-li{display:flex;align-items:center;gap:14px;width:100%;min-height:56px;padding:0 16px;border:0;background:none;color:#f2f2ef;font:500 16px Barlow,system-ui,sans-serif;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .15s}
  .wt-li+.wt-li,.wt-li+.wt-lrow,.wt-lrow+.wt-li{border-top:1px solid #222429}
  .wt-li:hover{background:#1b1c22} .wt-li:active{background:#202128}
  .wt-li:focus-visible{outline:2px solid #FF5A1F;outline-offset:-2px}
  .wt-li>svg:first-child{width:20px;height:20px;color:#a3a6ae;flex:none}
  .wt-li span{flex:1;min-width:0}
  .wt-li small{color:#8b8e97;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:45%}
  .wt-li .rx-chev{width:16px;height:16px;color:#5d6069;flex:none}
  .wt-li.wt-danger,.wt-li.wt-danger>svg:first-child{color:#ff6b5e}
  .wt-me{display:flex;align-items:center;gap:16px;padding:18px 16px}
  .wt-me .rx-av{width:64px;height:64px;font-size:22px}
  .wt-me b{display:block;font:700 20px Barlow,system-ui,sans-serif}
  .wt-me small{display:block;color:#8b8e97;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wt-lrow{display:flex;align-items:center;gap:14px;min-height:56px;padding:8px 16px}
  .wt-lrow>svg{width:20px;height:20px;color:#a3a6ae;flex:none}
  .wt-lrow>span{flex:1;font-weight:500}
  .wt-seg{display:inline-flex;padding:3px;border-radius:999px;background:#0e0f13;border:1px solid #2a2c33}
  .wt-seg button{border:0;background:none;color:#a3a6ae;font:600 14px Barlow,system-ui,sans-serif;padding:7px 12px;border-radius:999px;cursor:pointer;display:flex;align-items:center;gap:6px;transition:background .2s,color .2s}
  .wt-seg button[aria-pressed="true"]{background:#f4f4f2;color:#0b0c0f}

  /* Share */
  .wt-sh-pick{position:relative;display:block;margin:0 0 16px}
  .wt-sh-pick select{appearance:none;-webkit-appearance:none;width:100%;height:52px;padding:0 44px 0 16px;border-radius:14px;border:1px solid #2a2c33;background:#15161b;color:#f2f2ef;font:600 16px Barlow,system-ui,sans-serif;cursor:pointer}
  .wt-sh-pick::after{content:"";position:absolute;right:18px;top:50%;width:8px;height:8px;border-right:2px solid #8b8e97;border-bottom:2px solid #8b8e97;transform:translateY(-70%) rotate(45deg);pointer-events:none}
  .wt-sh-kinds{display:flex;padding:4px;border-radius:999px;background:#15161b;border:1px solid #25272e;margin:0 0 16px;position:relative}
  .wt-sh-kinds button{flex:1;position:relative;z-index:1;height:40px;border:0;background:none;border-radius:999px;color:#9a9da6;font:600 14.5px Barlow,system-ui,sans-serif;cursor:pointer;transition:color .25s;white-space:nowrap}
  .wt-sh-kinds button[aria-selected="true"]{color:#0b0c0f}
  .wt-sh-kinds .wt-kind-ind{position:absolute;top:4px;bottom:4px;left:4px;border-radius:999px;background:#f4f4f2;transition:transform .42s cubic-bezier(.34,1.25,.5,1),width .3s;z-index:0}
  .wt-sh-kinds i{display:inline-block;width:6px;height:6px;border-radius:50%;background:#FF5A1F;margin-left:6px;vertical-align:2px}
  .wt-car{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:4px calc(50% - var(--cw)/2) 6px;margin:0 -18px;--cw:max(190px,min(62vw,300px,calc((100vh - 455px) * .5625)))}
  @supports (height:100dvh){.wt-car{--cw:max(190px,min(62vw,300px,calc((100dvh - 455px) * .5625)))}}
  .wt-car::-webkit-scrollbar{display:none}
  .wt-slide{flex:none;width:var(--cw);aspect-ratio:9/16;scroll-snap-align:center;border-radius:20px;overflow:hidden;position:relative;background:#15161b;box-shadow:0 18px 50px rgba(0,0,0,.5);transform:scale(.92);opacity:.55;transition:transform .35s cubic-bezier(.2,.85,.25,1),opacity .35s}
  .wt-slide.on{transform:none;opacity:1}
  .wt-slide.clear,.wt-adj.clear .wt-adj-prev canvas{background:#2a2c33 repeating-conic-gradient(#1d1f24 0 25%,#2a2c33 0 50%) 0 0/22px 22px}
  .wt-slide.clear canvas{object-fit:contain;height:100%;cursor:default}
  html.wt-ink-dark .wt-slide.clear,html.wt-ink-dark .wt-adj.clear .wt-adj-prev canvas{background:#e9e9e6 repeating-conic-gradient(#d4d4d0 0 25%,#ececea 0 50%) 0 0/22px 22px}
  .wt-adj.clear .wt-adj-prev canvas{aspect-ratio:auto;height:auto;max-height:100%;top:50%;transform:translate(-50%,-50%)}
  .wt-slide canvas{display:block;width:100%;height:100%;touch-action:pan-x pan-y;cursor:pointer}
  .wt-slide canvas:active{cursor:grabbing}
  .wt-slide .wt-drag{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);padding:8px 14px;border-radius:999px;background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;font:600 13px Barlow,system-ui,sans-serif;pointer-events:none;opacity:0;transition:opacity .3s;white-space:nowrap}
  .wt-slide.on .wt-drag.show{opacity:1}
  .wt-slide::after{content:"Placing text around you…";position:absolute;left:50%;bottom:16px;transform:translate(-50%,8px);padding:7px 13px;border-radius:999px;background:rgba(0,0,0,.6);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;font:600 12.5px Barlow,system-ui,sans-serif;white-space:nowrap;opacity:0;transition:opacity .3s,transform .3s;pointer-events:none}
  .wt-slide.on.ai::after{opacity:1;transform:translate(-50%,0)}
  .wt-sh-acts{display:flex;gap:10px;margin:16px 0 10px}
  #rx-pane-share .wt-ph-s{margin-bottom:14px}
  #rx-pane-share .wt-sh-pick,#rx-pane-share .wt-sh-kinds{margin-bottom:12px}
  .wt-sh-acts button{height:54px;border-radius:16px;font:700 16px Barlow,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:9px;cursor:pointer;border:1px solid #2f3139;background:#17181d;color:#f2f2ef;transition:transform .15s,background .2s}
  .wt-sh-acts button:active{transform:scale(.97)}
  .wt-sh-acts button svg{width:19px;height:19px}
  .wt-sh-acts .wt-sh-copy{flex:1}
  .wt-sh-acts .wt-sh-go{flex:1.35;background:#FF5A1F;border-color:#FF5A1F;color:#fff;box-shadow:0 10px 28px rgba(255,90,31,.28)}
  .wt-sh-acts .wt-sh-copy.done{border-color:#3b8a54;color:#7fe0a0}
  .wt-sh-acts .wt-sh-save.done{border-color:#3b8a54;color:#7fe0a0}
  .wt-sh-acts .wt-sh-save{padding:0 14px}
  .wt-sh-tip{font-size:13.5px;color:#7d808a;text-align:center;margin:0 0 6px}
  .wt-sh-tip b{color:#b5b8bf;font-weight:600}
  .wt-sh-photo{display:flex;align-items:center;gap:12px;padding:12px 16px}
  .wt-sh-thumb{width:46px;height:46px;border-radius:12px;background:#22242a center/cover no-repeat;flex:none}
  .wt-sh-photo>div{flex:1;min-width:0}
  .wt-sh-photo b{display:block;font-weight:600}
  .wt-sh-photo small{color:#8b8e97;font-size:13.5px}
  .wt-sbtn{height:38px;padding:0 14px;border-radius:999px;border:1px solid #2f3139;background:#1d1e24;color:#f2f2ef;font:600 14px Barlow,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
  .wt-sbtn:hover{background:#25262d}
  .wt-zoom{display:flex;align-items:center;gap:12px;padding:4px 16px 14px}
  .wt-zoom svg{width:16px;height:16px;color:#7d808a;flex:none}
  .wt-zoom input{flex:1;accent-color:#FF5A1F}
  .wt-chips{display:flex;flex-wrap:wrap;gap:8px;padding:4px 16px 16px}
  .wt-chip{height:44px;padding:0 14px;border-radius:12px;border:1px solid #2a2c33;background:#0f1014;display:flex;align-items:center;gap:8px;cursor:pointer;color:#c9cbd0;font:600 13.5px Barlow,system-ui,sans-serif;transition:border-color .2s,background .2s,opacity .2s}
  .wt-chip img{height:20px;max-width:70px;object-fit:contain;opacity:.75}
  .wt-chip[aria-pressed="true"]{border-color:#FF5A1F;background:rgba(255,90,31,.1);color:#fff}
  .wt-chip[aria-pressed="true"] img{opacity:1}
  .wt-chip:disabled{opacity:.4;cursor:default}
  .wt-sel{position:relative;flex:none}
  .wt-sel select{appearance:none;-webkit-appearance:none;height:38px;padding:0 34px 0 14px;border-radius:999px;border:1px solid #2f3139;background:#1d1e24;color:#f2f2ef;font:600 14px Barlow,system-ui,sans-serif;cursor:pointer;max-width:170px}
  .wt-sel::after{content:"";position:absolute;right:14px;top:50%;width:6px;height:6px;border-right:2px solid #8b8e97;border-bottom:2px solid #8b8e97;transform:translateY(-70%) rotate(45deg);pointer-events:none}
  .wt-sh-empty{text-align:center;padding:40px 10px;color:#9a9da6}
  .wt-sh-empty b{display:block;color:#f2f2ef;font-size:18px;margin-bottom:6px}
  @media (min-width:900px){
    .wt-pane-in.wide{max-width:980px;display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:40px;align-items:start}
    .wt-pane-in.wide .wt-sh-l{position:sticky;top:0}
    .wt-car,.wt-car[class]{--cw:max(200px,min(300px,calc((100vh - 430px) * .5625)));margin:0}
  }

  /* v2: thinner, see-through menu bar (Instagram-like) */
  .rx-tabs{padding:4px;gap:2px;background:rgba(30,31,36,.38);-webkit-backdrop-filter:blur(22px) saturate(1.9);backdrop-filter:blur(22px) saturate(1.9);border:1px solid rgba(255,255,255,.13);box-shadow:0 8px 28px rgba(0,0,0,.32),inset 0 1px 0 rgba(255,255,255,.08)}
  .rx-tabs .rx-ind{top:4px;left:4px;width:62px;height:44px;background:rgba(255,255,255,.17)}
  .rx-tab{width:62px;height:44px}
  .rx-tab svg{width:23px;height:23px}
  .rx-tav{width:25px;height:25px;box-shadow:0 0 0 1.2px rgba(255,255,255,.4)}
  .rx-tab[aria-selected="true"] .rx-tav{box-shadow:0 0 0 1.5px rgba(15,16,20,.9),0 0 0 3px #fff}
  .rx-tdot{top:7px;right:11px;width:7px;height:7px;box-shadow:none}
  body.rx-edit:not(.rx-view){padding-bottom:calc(72px + env(safe-area-inset-bottom))}
  .wt-pane{padding-bottom:calc(96px + env(safe-area-inset-bottom))}

  /* v2: Share */
  .wt-eyebrow{font:600 12px Barlow,system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#FF5A1F;margin:6px 0 2px}
  #rx-pane-share .wt-ph-t{font-size:30px;margin:0 0 16px}
  .wt-sh-pick select{height:44px;border-radius:12px;font:500 15px Barlow,system-ui,sans-serif;background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.1)}
  #rx-pane-share .wt-sh-pick,#rx-pane-share .wt-sh-kinds{margin-bottom:10px}
  .wt-sh-kinds{padding:3px;background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.08)}
  .wt-sh-kinds button{height:34px;font:500 14px Barlow,system-ui,sans-serif}
  .wt-sh-kinds .wt-kind-ind{top:3px;bottom:3px;left:3px}
  .wt-sh-photo{display:flex;justify-content:center;gap:8px;padding:2px 0 10px}
  .wt-pill{height:34px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#e9e9ec;font:500 14px Barlow,system-ui,sans-serif;display:inline-flex;align-items:center;gap:7px;cursor:pointer;transition:background .2s}
  .wt-pill:hover{background:rgba(255,255,255,.1)} .wt-pill svg{width:16px;height:16px}
  .wt-pill-q{border-color:transparent;background:none;color:#9a9da6}
  .wt-pill[hidden],.wt-adj-row[hidden]{display:none}
  .wt-pill:disabled{opacity:.6}
  .wt-slide{border-radius:18px}
  .wt-adj-b{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);height:32px;padding:0 13px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(20,21,26,.45);-webkit-backdrop-filter:blur(14px) saturate(1.6);backdrop-filter:blur(14px) saturate(1.6);color:#fff;font:500 13px Barlow,system-ui,sans-serif;display:flex;align-items:center;gap:6px;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .25s}
  .wt-adj-b svg{width:15px;height:15px}
  .wt-slide.on .wt-adj-b{opacity:1;pointer-events:auto}
  .wt-slide::after{bottom:54px}
  .wt-sh-acts{display:flex;justify-content:center;gap:8px;margin:14px 0 8px}
  .wt-sh-acts button,.wt-sh-acts .wt-sh-copy,.wt-sh-acts .wt-sh-go{flex:none;height:38px;padding:0 16px;border-radius:999px;font:500 14px Barlow,system-ui,sans-serif;gap:7px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);box-shadow:none}
  .wt-sh-acts button svg{width:15px;height:15px}
  .wt-sh-acts .wt-sh-go{background:#FF5A1F;border-color:#FF5A1F;color:#fff}
  .wt-sh-acts .wt-sh-copy.done{border-color:#3b8a54;color:#7fe0a0}
  .wt-sh-acts .wt-sh-save.done{border-color:#3b8a54;color:#7fe0a0}
  .wt-sh-acts .wt-sh-save{padding:0 14px}
  .wt-sh-tip{font-size:13px;color:#73767f}
  .wt-car{position:relative;--cw:max(170px,min(70vw,320px,calc((100vh - 360px) * .5625)))}
  @supports (height:100dvh){.wt-car{--cw:max(170px,min(70vw,320px,calc((100dvh - 360px) * .5625)))}}
  @media (min-width:900px){.wt-car,.wt-car[class]{--cw:max(200px,min(320px,calc((100vh - 360px) * .5625)))}}
  .wt-sw2{flex:none;width:var(--cw);scroll-snap-align:center;display:flex;flex-direction:column;gap:7px}
  .wt-sw2 .wt-slide{scroll-snap-align:none}
  .wt-slab{text-align:center;font:600 11.5px Barlow,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#6b6e78;transition:color .25s}
  .wt-sw2.on .wt-slab{color:#f4f4f2}
  .wt-dots{display:flex;justify-content:center;gap:6px;margin:8px 0 0}
  .wt-dots i{width:6px;height:6px;border-radius:99px;background:rgba(255,255,255,.22);transition:width .25s,background .25s}
  .wt-dots i.on{width:18px;background:#FF5A1F}
  .wt-sh-top{display:flex;gap:8px;align-items:center;margin:0 0 12px} .wt-sh-top .wt-sh-pick{flex:1;min-width:0;margin:0 !important}
  .wt-ico{flex:none;width:44px;height:44px;display:grid;place-items:center;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#f2f2ef;cursor:pointer;transition:background .15s,transform .15s}
  .wt-ico svg{width:20px;height:20px} .wt-ico:hover{background:rgba(255,255,255,.09)} .wt-ico:active{transform:scale(.95)}
  .wt-ico:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px} .wt-ico.done{border-color:#3b8a54;color:#7fe0a0} .wt-ico.busy{opacity:.5}
  .wt-ig{background:linear-gradient(135deg,#feda75,#fa7e1e 30%,#d62976 60%,#962fbf 85%,#4f5bd5);border:0;color:#fff}
  .wt-sh-phw{position:relative}
  .wt-sh-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:5;min-width:210px;padding:6px;border-radius:14px;background:#1b1d23;border:1px solid #33363f;box-shadow:0 18px 40px rgba(0,0,0,.5)}
  .wt-sh-menu[hidden]{display:none}
  .wt-sh-menu button{display:flex;align-items:center;gap:10px;width:100%;height:44px;padding:0 10px;border:0;border-radius:10px;background:none;color:#f2f2ef;font:500 15px Barlow,system-ui,sans-serif;cursor:pointer;text-align:left}
  .wt-sh-menu button:hover{background:#262931} .wt-sh-menu svg{width:18px;height:18px;color:#a9abb2}
  .wt-mi-av{width:22px;height:22px;border-radius:50%;background:#2a2d35 center/cover}
  #rx-pane-share .wt-sh-acts{margin:12px 0 6px;align-items:center}
  #rx-pane-share .wt-sh-acts .wt-sh-copy{height:44px;padding:0 18px;border-radius:14px}
  #rx-pane-share .wt-sh-tip{font-size:12.5px;line-height:1.4;margin:0 auto;max-width:330px}
  #rx-pane-share .wt-ph-t{font-size:24px;line-height:32px;height:32px;margin:0;white-space:nowrap}
  .wt-sh-head{display:flex;align-items:flex-end;gap:12px;margin:0 0 12px}
  .wt-sh-head .wt-sh-pick{flex:1;min-width:0;margin:0 !important;height:32px}
  .wt-sh-head .wt-sh-pick select{display:block;height:32px;font-size:13.5px;line-height:30px;padding:0 30px 0 12px;border-radius:10px;text-overflow:ellipsis}
  .wt-sh-head .wt-sh-pick::after{right:12px;width:7px;height:7px}
  #rx-pane-share .wt-sh-phw{display:flex;justify-content:center;margin:0 0 10px;transition:opacity .2s}
  #rx-pane-share .wt-sh-phw.off{opacity:.3;pointer-events:none}
  #rx-pane-share .wt-sh-phw .wt-pill{display:inline-flex;align-items:center;gap:7px}
  #rx-pane-share .wt-sh-phw .wt-pill svg{width:16px;height:16px}
  #rx-pane-share .wt-sh-menu{left:50%;right:auto;transform:translateX(-50%)}
  #rx-pane-share .wt-car{padding-bottom:10px}
  #rx-pane-share .wt-slide{outline:2px solid transparent;outline-offset:4px;transition:transform .35s cubic-bezier(.2,.85,.25,1),opacity .35s,outline-color .3s}
  #rx-pane-share .wt-slide.on{outline-color:rgba(255,255,255,.92)}
  .wt-abs{display:flex;justify-content:center;gap:22px;margin:10px 0 6px}
  .wt-ab{display:flex;flex-direction:column;align-items:center;gap:5px;width:64px;padding:0;border:0;background:none;color:#f2f2ef;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .wt-ab-c{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:#2b2e35;transition:background .15s,transform .15s}
  .wt-ab-c svg{width:21px;height:21px}
  .wt-ab:hover .wt-ab-c{background:#353840} .wt-ab:active .wt-ab-c{transform:scale(.93)}
  .wt-ab:focus-visible{outline:none} .wt-ab:focus-visible .wt-ab-c{outline:2px solid #FF5A1F;outline-offset:3px}
  .wt-ab-l{font:500 12px/1.15 Barlow,system-ui,sans-serif;color:#d9dade;white-space:nowrap}
  .wt-ab.done .wt-ab-c{background:#1f3a29;color:#7fe0a0}
  .wt-ab-ig .wt-ab-c{background:radial-gradient(circle at 30% 107%,#fdf497 0%,#fdf497 5%,#fd5949 45%,#d6249f 60%,#285AEB 90%);color:#fff}
  .wt-ab-ig .wt-ab-c svg{width:27px;height:27px}

  /* Adjust page: preview + all options, one screen, no scrolling */
  .wt-adj *,.wt-pane *{box-sizing:border-box}
  .wt-adj{position:fixed;inset:0;z-index:960;background:rgba(8,9,12,.72);-webkit-backdrop-filter:blur(24px) saturate(1.3);backdrop-filter:blur(24px) saturate(1.3);opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s .25s;color:#f2f2ef;font:15px/1.4 Barlow,system-ui,sans-serif}
  .wt-adj.on{opacity:1;visibility:visible;transition:opacity .25s}
  .wt-adj-in{box-sizing:border-box;height:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top)) 16px calc(14px + env(safe-area-inset-bottom));transform:translateY(16px);transition:transform .35s cubic-bezier(.2,.85,.25,1)}
  .wt-adj.on .wt-adj-in{transform:none}
  .wt-adj-top{display:flex;align-items:center;justify-content:space-between;height:48px;flex:none}
  .wt-adj-top small{display:block;font:600 11px Barlow,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#FF5A1F}
  .wt-adj-top b{font:600 19px Barlow,system-ui,sans-serif}
  .wt-adj-done{height:34px;padding:0 16px;border-radius:999px;border:0;background:#f4f4f2;color:#0b0c0f;font:600 14px Barlow,system-ui,sans-serif;cursor:pointer}
  .wt-adj-prev{flex:1;min-height:0;position:relative;margin:6px 0 12px}
  .wt-adj-prev canvas{position:absolute;top:0;left:50%;transform:translateX(-50%);height:100%;width:auto;aspect-ratio:9/16;max-width:100%;border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.5);touch-action:none;cursor:grab}
  .wt-adj-prev canvas:active{cursor:grabbing}
  .wt-adj-opts{flex:none;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-radius:18px;padding:2px 14px}
  .wt-adj-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px}
  .wt-adj-row+.wt-adj-row,.wt-adj-chips+.wt-adj-row{border-top:1px solid rgba(255,255,255,.07)}
  .wt-adj-row>span{font-weight:500}
  .wt-adj-zoom{gap:10px}
  .wt-adj-zoom svg{width:16px;height:16px;color:#8b8e97;flex:none}
  .wt-adj-zoom input{flex:1;accent-color:#FF5A1F;min-width:60px}
  .wt-adj-zoom small{color:#7d808a;font-size:12.5px;white-space:nowrap}
  .wt-sw{position:relative;width:46px;height:28px;border-radius:999px;border:0;background:rgba(255,255,255,.18);cursor:pointer;flex:none;transition:background .2s}
  .wt-sw i{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.3);transition:transform .25s cubic-bezier(.3,1.3,.5,1)}
  .wt-sw[aria-checked="true"]{background:#FF5A1F} .wt-sw[aria-checked="true"] i{transform:translateX(18px)}
  .wt-sw:focus-visible,.wt-seg2 button:focus-visible,.wt-chip:focus-visible,.wt-adj-done:focus-visible,.wt-pill:focus-visible,.wt-adj-b:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
  .wt-adj-chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:0 0 12px}
  .wt-adj-chips::-webkit-scrollbar{display:none}
  .wt-adj-chips[hidden]{display:none}
  .wt-adj-chips .wt-chip{height:40px;padding:0 12px;border-radius:10px;flex:none;background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.1)}
  .wt-adj-chips .wt-chip img{height:20px;max-width:76px;opacity:.55}
  .wt-adj-chips .wt-chip[aria-pressed="true"]{border-color:#FF5A1F;background:rgba(255,90,31,.12)} .wt-adj-chips .wt-chip[aria-pressed="true"] img{opacity:1}
  .wt-seg2{display:inline-flex;padding:2px;border-radius:999px;background:rgba(255,255,255,.06)}
  .wt-seg2 button{border:0;background:none;color:#a3a6ae;font:500 13px Barlow,system-ui,sans-serif;height:30px;padding:0 11px;border-radius:999px;cursor:pointer;white-space:nowrap;transition:background .2s,color .2s}
  .wt-seg2 button[aria-checked="true"]{background:#f4f4f2;color:#0b0c0f}
  .wt-adj .wt-sel select{height:32px;font:500 13.5px Barlow,system-ui,sans-serif;background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.1)}
  @media (max-height:700px){.wt-adj-row{min-height:42px}.wt-adj-zoom small{display:none}}
  .wt-tz-b{height:32px;max-width:200px;padding:0 30px 0 13px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.06);color:#f2f2ef;font:500 13.5px Barlow,system-ui,sans-serif;cursor:pointer;position:relative;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .wt-tz-b::after{content:"";position:absolute;right:13px;top:50%;width:6px;height:6px;border-right:1.5px solid #9a9da6;border-bottom:1.5px solid #9a9da6;transform:translateY(-70%) rotate(45deg)}
  .wt-tz-b span{display:block;overflow:hidden;text-overflow:ellipsis}
  .wt-tzp{position:absolute;inset:0;z-index:2;background:rgba(10,11,14,.96);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top)) 16px 0;max-width:520px;margin:0 auto}
  .wt-tzp[hidden]{display:none}
  .wt-cus-t{flex:1;font:700 20px 'Barlow Condensed',sans-serif;letter-spacing:.02em;text-transform:uppercase;color:#f4f4f2}
  .wt-cus-d{padding:16px 4px 6px;font:700 12px Barlow,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8e919b}
  .wt-cus-i{display:flex;align-items:center;gap:14px;width:100%;min-height:52px;padding:8px 10px;border:0;border-radius:12px;background:none;color:#f4f4f2;font:inherit;text-align:left;cursor:pointer}
  .wt-cus-i:hover{background:rgba(255,255,255,.05)}
  .wt-cus-i i{flex:none;width:24px;height:24px;border-radius:7px;border:1.6px solid #6b6e78;display:grid;place-items:center;color:transparent;transition:background .15s,border-color .15s}
  .wt-cus-i i svg{width:15px;height:15px}
  .wt-cus-i[aria-checked="true"] i{background:#FF5A1F;border-color:#FF5A1F;color:#fff}
  .wt-cus-i b{flex:none;width:58px;font:800 20px 'Barlow Condensed',sans-serif;font-style:italic}
  .wt-cus-i span{flex:1;min-width:0;font:500 15.5px Barlow,system-ui,sans-serif;color:#cfd0d4}
  .wt-cus-i[aria-checked="false"] b,.wt-cus-i[aria-checked="false"] span{color:#6b6e78}
  .wt-cus-none{padding:24px 6px;color:#9a9ca3}
  .wt-cus-row span{color:#cfd0d4}
  .wt-tzp-top{display:flex;align-items:center;gap:10px;flex:none;padding-bottom:10px}
  .wt-tzp-s{flex:1;display:flex;align-items:center;gap:8px;height:42px;padding:0 13px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1)}
  .wt-tzp-s svg{width:17px;height:17px;color:#8b8e97;flex:none}
  .wt-tzp-s input{flex:1;min-width:0;border:0;outline:0;background:none;color:#f2f2ef;font:500 16px Barlow,system-ui,sans-serif}
  .wt-tzp-s:focus-within{border-color:rgba(255,90,31,.6)}
  .wt-tzp-x{border:0;background:none;color:#cfd0d4;font:500 15px Barlow,system-ui,sans-serif;cursor:pointer;padding:0 2px}
  .wt-tzp-l{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding-bottom:calc(20px + env(safe-area-inset-bottom))}
  .wt-tzp-h{font:600 11px Barlow,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#7d808a;margin:16px 4px 6px}
  .wt-tzp-o{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:6px 6px;border:0;border-bottom:1px solid rgba(255,255,255,.06);background:none;color:#f2f2ef;text-align:left;cursor:pointer;font:15px Barlow,system-ui,sans-serif}
  .wt-tzp-o:hover{background:rgba(255,255,255,.04)}
  .wt-tzp-o span{flex:1;min-width:0}
  .wt-tzp-o b{display:block;font-weight:500}
  .wt-tzp-o small{display:block;color:#8b8e97;font-size:13px}
  .wt-tzp-o em{font-style:normal;color:#a3a6ae;font:500 13px Barlow,system-ui,sans-serif}
  .wt-tzp-o[aria-selected="true"] b{color:#FF5A1F}
  .wt-tzp-o:focus-visible{outline:2px solid #FF5A1F;outline-offset:-2px}
  .wt-tzp-none{color:#8b8e97;padding:24px 6px;text-align:center}
  @media (prefers-reduced-motion:reduce){.rx-tabs,.rx-tabs .rx-ind,.wt-pane,.wt-slide,.wt-sh-kinds .wt-kind-ind,.wt-adj,.wt-adj-in,.wt-sw i{transition:none !important}}
  `;

  // second time zone: well-known cities (incl. racing towns) + every time zone the browser knows
  const TZ_CITIES = [
    ["London", "Europe/London", "United Kingdom"], ["Silverstone", "Europe/London", "United Kingdom"], ["Dublin", "Europe/Dublin", "Ireland"],
    ["Paris", "Europe/Paris", "France"], ["Le Mans", "Europe/Paris", "France"], ["Magny-Cours", "Europe/Paris", "France"], ["Monaco", "Europe/Monaco", "Monaco"],
    ["Geneva", "Europe/Zurich", "Switzerland"], ["Zurich", "Europe/Zurich", "Switzerland"], ["Brussels", "Europe/Brussels", "Belgium"], ["Spa-Francorchamps", "Europe/Brussels", "Belgium"],
    ["Amsterdam", "Europe/Amsterdam", "Netherlands"], ["Zandvoort", "Europe/Amsterdam", "Netherlands"], ["Berlin", "Europe/Berlin", "Germany"], ["Munich", "Europe/Berlin", "Germany"], ["Nürburgring", "Europe/Berlin", "Germany"], ["Hockenheim", "Europe/Berlin", "Germany"],
    ["Madrid", "Europe/Madrid", "Spain"], ["Barcelona", "Europe/Madrid", "Spain"], ["Jerez", "Europe/Madrid", "Spain"], ["Valencia", "Europe/Madrid", "Spain"], ["Lisbon", "Europe/Lisbon", "Portugal"], ["Portimão", "Europe/Lisbon", "Portugal"],
    ["Rome", "Europe/Rome", "Italy"], ["Milan", "Europe/Rome", "Italy"], ["Monza", "Europe/Rome", "Italy"], ["Imola", "Europe/Rome", "Italy"], ["Mugello", "Europe/Rome", "Italy"], ["Vienna", "Europe/Vienna", "Austria"], ["Spielberg", "Europe/Vienna", "Austria"],
    ["Budapest", "Europe/Budapest", "Hungary"], ["Prague", "Europe/Prague", "Czech Republic"], ["Warsaw", "Europe/Warsaw", "Poland"], ["Stockholm", "Europe/Stockholm", "Sweden"], ["Oslo", "Europe/Oslo", "Norway"], ["Copenhagen", "Europe/Copenhagen", "Denmark"], ["Helsinki", "Europe/Helsinki", "Finland"],
    ["Athens", "Europe/Athens", "Greece"], ["Istanbul", "Europe/Istanbul", "Turkey"], ["Moscow", "Europe/Moscow", "Russia"], ["Kyiv", "Europe/Kyiv", "Ukraine"],
    ["Dubai", "Asia/Dubai", "United Arab Emirates"], ["Abu Dhabi", "Asia/Dubai", "United Arab Emirates"], ["Yas Marina", "Asia/Dubai", "United Arab Emirates"], ["Doha", "Asia/Qatar", "Qatar"], ["Lusail", "Asia/Qatar", "Qatar"], ["Bahrain", "Asia/Bahrain", "Bahrain"], ["Sakhir", "Asia/Bahrain", "Bahrain"],
    ["Riyadh", "Asia/Riyadh", "Saudi Arabia"], ["Jeddah", "Asia/Riyadh", "Saudi Arabia"], ["Tel Aviv", "Asia/Jerusalem", "Israel"], ["Cairo", "Africa/Cairo", "Egypt"], ["Johannesburg", "Africa/Johannesburg", "South Africa"], ["Cape Town", "Africa/Johannesburg", "South Africa"], ["Kyalami", "Africa/Johannesburg", "South Africa"], ["Lagos", "Africa/Lagos", "Nigeria"], ["Nairobi", "Africa/Nairobi", "Kenya"], ["Casablanca", "Africa/Casablanca", "Morocco"],
    ["Mumbai", "Asia/Kolkata", "India"], ["Delhi", "Asia/Kolkata", "India"], ["Bangalore", "Asia/Kolkata", "India"], ["Karachi", "Asia/Karachi", "Pakistan"],
    ["Singapore", "Asia/Singapore", "Singapore"], ["Kuala Lumpur", "Asia/Kuala_Lumpur", "Malaysia"], ["Sepang", "Asia/Kuala_Lumpur", "Malaysia"], ["Bangkok", "Asia/Bangkok", "Thailand"], ["Buriram", "Asia/Bangkok", "Thailand"], ["Jakarta", "Asia/Jakarta", "Indonesia"], ["Mandalika", "Asia/Makassar", "Indonesia"], ["Manila", "Asia/Manila", "Philippines"], ["Ho Chi Minh City", "Asia/Ho_Chi_Minh", "Vietnam"],
    ["Hong Kong", "Asia/Hong_Kong", "Hong Kong"], ["Macau", "Asia/Macau", "Macau"], ["Shanghai", "Asia/Shanghai", "China"], ["Beijing", "Asia/Shanghai", "China"], ["Taipei", "Asia/Taipei", "Taiwan"], ["Seoul", "Asia/Seoul", "South Korea"],
    ["Tokyo", "Asia/Tokyo", "Japan"], ["Fuji", "Asia/Tokyo", "Japan"], ["Suzuka", "Asia/Tokyo", "Japan"], ["Motegi", "Asia/Tokyo", "Japan"],
    ["Sydney", "Australia/Sydney", "Australia"], ["Bathurst", "Australia/Sydney", "Australia"], ["Melbourne", "Australia/Melbourne", "Australia"], ["Phillip Island", "Australia/Melbourne", "Australia"], ["Brisbane", "Australia/Brisbane", "Australia"], ["Adelaide", "Australia/Adelaide", "Australia"], ["Perth", "Australia/Perth", "Australia"],
    ["Auckland", "Pacific/Auckland", "New Zealand"], ["Honolulu", "Pacific/Honolulu", "United States"],
    ["New York", "America/New_York", "United States"], ["Miami", "America/New_York", "United States"], ["Daytona Beach", "America/New_York", "United States"], ["Sebring", "America/New_York", "United States"], ["Watkins Glen", "America/New_York", "United States"], ["Charlotte", "America/New_York", "United States"], ["Atlanta", "America/New_York", "United States"], ["Boston", "America/New_York", "United States"], ["Washington, D.C.", "America/New_York", "United States"], ["Detroit", "America/Detroit", "United States"], ["Indianapolis", "America/Indiana/Indianapolis", "United States"],
    ["Chicago", "America/Chicago", "United States"], ["Austin", "America/Chicago", "United States"], ["Road America", "America/Chicago", "United States"], ["Dallas", "America/Chicago", "United States"], ["Houston", "America/Chicago", "United States"], ["Denver", "America/Denver", "United States"], ["Phoenix", "America/Phoenix", "United States"],
    ["Los Angeles", "America/Los_Angeles", "United States"], ["Long Beach", "America/Los_Angeles", "United States"], ["Laguna Seca", "America/Los_Angeles", "United States"], ["Las Vegas", "America/Los_Angeles", "United States"], ["San Francisco", "America/Los_Angeles", "United States"], ["Seattle", "America/Los_Angeles", "United States"],
    ["Toronto", "America/Toronto", "Canada"], ["Montreal", "America/Toronto", "Canada"], ["Mosport", "America/Toronto", "Canada"], ["Vancouver", "America/Vancouver", "Canada"], ["Calgary", "America/Edmonton", "Canada"],
    ["Mexico City", "America/Mexico_City", "Mexico"], ["Bogotá", "America/Bogota", "Colombia"], ["Lima", "America/Lima", "Peru"], ["Santiago", "America/Santiago", "Chile"], ["Buenos Aires", "America/Argentina/Buenos_Aires", "Argentina"], ["Termas de Río Hondo", "America/Argentina/Tucuman", "Argentina"],
    ["São Paulo", "America/Sao_Paulo", "Brazil"], ["Interlagos", "America/Sao_Paulo", "Brazil"], ["Rio de Janeiro", "America/Sao_Paulo", "Brazil"]
  ];
  const TZS = TZ_CITIES.map(c => [c[0], c[1]]);
  function tzOffset(zone) { try { return (new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(new Date()).find(x => x.type === "timeZoneName") || {}).value || ""; } catch (e) { return ""; } }
  function tzAll() {   // every option, once: our cities first, then the browser's own list of zones
    if (tzAll.list) return tzAll.list;
    const seen = new Set(TZ_CITIES.map(c => c[0].toLowerCase())), out = TZ_CITIES.map(([city, zone, country]) => ({ city, zone, country }));
    let zones = []; try { zones = Intl.supportedValuesOf("timeZone"); } catch (e) {}
    zones.forEach(z => { const parts = z.split("/"); if (parts.length < 2) return; const city = parts[parts.length - 1].replace(/_/g, " "); if (seen.has(city.toLowerCase())) return; seen.add(city.toLowerCase()); out.push({ city, zone: z, country: parts[0] === "America" && parts.length > 2 ? parts[1].replace(/_/g, " ") : parts[0] }); });
    const nm = z => window.rnxCards ? rnxCards.zab(z) : "";
    out.forEach(o => { o.off = tzOffset(o.zone); o.abbr = nm(o.zone); o.key = `${o.city} ${o.country} ${o.zone} ${o.off} ${o.abbr}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); });
    return (tzAll.list = out);
  }

  function mountTabs(ctx) {
    const HERE = location.pathname + location.search;
    const p = X.R.profile, photo = p.photo_url || p.hero_url;
    const st = document.createElement("style"); st.textContent = TAB_CSS; document.head.appendChild(st);
    const bar = document.createElement("nav"); bar.className = "rx-tabs"; bar.setAttribute("aria-label", "Editor"); bar.setAttribute("role", "tablist");
    const initials = ((p.first_name || p.display_name || "?")[0] || "?").toUpperCase();
    bar.innerHTML = `<span class="rx-ind" aria-hidden="true"></span>
      <button class="rx-tab" role="tab" id="rx-tab-page" data-t="page" aria-selected="true" aria-label="My page"><span class="rx-ticon">${TAB_ICONS.page(true)}</span><span class="rx-ttip">My page</span></button>
      <button class="rx-tab" role="tab" id="rx-tab-share" data-t="share" aria-selected="false" aria-label="Share"><span class="rx-ticon">${TAB_ICONS.share(false)}</span><span class="rx-ttip">Share</span></button>
      <button class="rx-tab" role="tab" id="rx-tab-acct" data-t="acct" aria-selected="false" aria-label="Account"><span class="rx-tav" style="${photo ? `background-image:url('${X.esc(photo)}')` : ""}">${photo ? "" : X.esc(initials)}</span><span class="rx-ttip">Account</span></button>
      <span class="rx-tsep" aria-hidden="true"></span><button type="button" class="rx-prevb" id="rx-prev" aria-label="Preview your page as fans see it">${X.EYE}<span>Preview</span></button>`;
    document.body.appendChild(bar);
    bar.querySelector("#rx-prev").onclick = () => { if (cur !== "page") select("page"); ctx.preview(true); };
    // an orange dot on Share during race week (7 days before a race until its last day)
    const soon = (X.R.events || []).some(e => e.e >= X.TODAY && (new Date(e.s + "T12:00:00Z") - new Date(X.TODAY + "T12:00:00Z")) / 864e5 <= 7);
    if (soon) X.$("#rx-tab-share").insertAdjacentHTML("beforeend", `<i class="rx-tdot" aria-hidden="true"></i>`);

    const panes = {};
    let cur = "page";
    const ind = bar.querySelector(".rx-ind");
    // the highlight follows the selected tab wherever it sits (the bell sits between Share and the profile)
    const placeInd = () => { const el = bar.querySelector(`.rx-tab[data-t="${cur}"]`); if (el) ind.style.transform = `translateX(${el.offsetLeft - (parseFloat(getComputedStyle(ind).left) || 0)}px)`; };
    bar.addEventListener("rx-relayout", placeInd);
    function select(t, opt = {}) {
      if (t === cur && !opt.force) { if (t !== "page") panes[t]?.scrollTo({ top: 0, behavior: "smooth" }); else window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      cur = t;
      placeInd();
      bar.querySelectorAll(".rx-tab").forEach(b => {
        const on = b.dataset.t === t; b.setAttribute("aria-selected", String(on));
        if (TAB_ICONS[b.dataset.t]) b.querySelector(".rx-ticon").innerHTML = TAB_ICONS[b.dataset.t](on);
      });
      if (t !== "page" && !panes[t]) panes[t] = t === "share" ? shareStudio(ctx) : accountPane(ctx);
      Object.entries(panes).forEach(([k, el]) => el.classList.toggle("on", k === t));
      document.documentElement.classList.toggle("wt-pane-on", t !== "page");
      if (t === "share") panes.share.__open?.();
      // the full address: the page has <base href="/">, so a bare "#acct" would point to the home page (and a save would reload it)
      try { history.replaceState(null, "", HERE + (t === "page" ? "" : "#" + t)); } catch (e) {}
    }
    bar.querySelectorAll(".rx-tab").forEach(b => b.onclick = () => select(b.dataset.t));
    bar.addEventListener("keydown", e => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const ts = [...bar.querySelectorAll(".rx-tab")], k = ts.indexOf(document.activeElement); if (k < 0) return;
      const n = ts[(k + (e.key === "ArrowRight" ? 1 : ts.length - 1)) % ts.length]; n.focus(); n.click();
    });
    window.__rxTab = select;
    if (location.hash === "#share") setTimeout(() => select("share"), 300);
    if (location.hash === "#acct") setTimeout(() => select("acct"), 300);
    return { select };
  }

  function pane(id, html, wide) {
    const el = document.createElement("section"); el.className = "wt-pane"; el.id = id; el.setAttribute("role", "tabpanel");
    el.innerHTML = `<div class="wt-pane-in${wide ? " wide" : ""}">${html}</div>`;
    document.body.appendChild(el); return el;
  }

  // ---------- Account ----------
  function accountPane(ctx) {
    const p = X.R.profile, photo = p.photo_url || p.hero_url;
    const initials = ((p.first_name || "?")[0] + ((p.last_name || (p.display_name || "").split(" ").slice(1).join(" "))[0] || "")).toUpperCase();
    const others = X.MEMBERS.filter(x => x.profiles && x.profiles.id !== p.id);
    const ls = [...document.querySelectorAll(".lang [data-lang]")];
    const LN = { en: ["🇬🇧", "English"], fr: ["🇫🇷", "Français"] };
    const curL = (ls.find(l => l.getAttribute("aria-pressed") === "true") || ls[0])?.dataset.lang;
    const url = X.R.pageUrl, short = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const el = pane("rx-pane-acct", `
      <h1 class="wt-ph-t">Account</h1><p class="wt-ph-s">Your profile, subscription and settings.</p>
      <div class="wt-grp"><div class="wt-me"><span class="rx-av" style="${photo ? `background-image:url('${X.esc(photo)}')` : ""}">${photo ? "" : X.esc(initials)}</span><div style="min-width:0"><b>${X.esc(p.display_name)}</b><small>${X.esc(X.ME.email || "")}</small></div></div></div>
      <div class="wt-grp-l">Your page</div>
      <div class="wt-grp">
        <button class="wt-li" data-a="profile">${X.PEN}<span>Edit profile</span><small>Photo, name, logo, socials</small>${X.CHEV}</button>
        <button class="wt-li" data-a="theme">${X.PALETTE}<span>Style</span><small>Dark, light or colourful</small>${X.CHEV}</button>
        <button class="wt-li" data-a="people">${X.USER}<span>People</span><small>Who can edit this page</small>${X.CHEV}</button>
        <button class="wt-li" data-a="copy">${X.LINK}<span>Copy page link</span><small>${X.esc(short)}</small></button>
        <button class="wt-li" data-a="open">${X.GLOBE}<span>Open my fan page</span>${X.CHEV}</button>
      </div>
      <div class="wt-grp-l">Settings</div>
      <div class="wt-grp">
        ${X.BILL_ON && X.ROLE === "owner" ? `<button class="wt-li" data-a="billing">${X.STAR}<span>Subscription</span>${X.CHEV}</button>` : ""}
        ${ls.length ? `<div class="wt-lrow">${X.GLOBE}<span>Language</span><div class="wt-seg" role="group" aria-label="Language">${ls.map(l => { const [fl, n] = LN[l.dataset.lang] || ["", l.dataset.lang.toUpperCase()]; return `<button type="button" data-lang="${l.dataset.lang}" aria-pressed="${l.dataset.lang === curL}" aria-label="${X.esc(n)}"><span aria-hidden="true">${fl}</span>${X.esc(l.dataset.lang.toUpperCase())}</button>`; }).join("")}</div></div>` : ""}
        <button class="wt-li" data-a="pw">${X.KEY}<span>Security</span><small>Password</small>${X.CHEV}</button>
      </div>
      <div class="wt-grp-l">Pages</div>
      <div class="wt-grp">
        ${others.map(x => `<button class="wt-li" data-slug="${X.esc(x.profiles.slug)}" data-id="${x.profiles.id}">${X.USER}<span>${X.esc(x.profiles.display_name)}</span>${x.role === "editor" ? "<small>Editor</small>" : ""}${X.CHEV}</button>`).join("")}
        <button class="wt-li" data-a="new">${X.PLUS}<span>Create another page</span>${X.CHEV}</button>
      </div>
      <div class="wt-grp" style="margin-top:22px"><button class="wt-li wt-danger" data-a="out">${X.OUT}<span>Log out</span></button></div>`);
    el.onclick = async e => {
      const lb = e.target.closest("[data-lang]");
      if (lb) { document.querySelector(`.lang [data-lang="${lb.dataset.lang}"]`)?.click(); el.querySelectorAll(".wt-seg [data-lang]").forEach(x => x.setAttribute("aria-pressed", String(x === lb))); return; }
      const b = e.target.closest(".wt-li"); if (!b) return;
      if (b.dataset.slug) { localStorage.setItem("rnx_profile", b.dataset.id); location.href = X.editUrl(b.dataset.slug); return; }
      const a = b.dataset.a;
      if (a === "profile") X.editProfile();
      if (a === "theme") X.themeSheet();
      if (a === "people") peopleSheet();
      if (a === "billing") X.billingSheet();
      if (a === "copy") { const s = b.querySelector("small"), t0 = s.textContent; try { await navigator.clipboard.writeText(url); s.textContent = "Copied"; s.style.color = "#7fe0a0"; setTimeout(() => { s.textContent = t0; s.style.color = ""; }, 1800); } catch (er) { prompt("Your page link:", url); } X.afterShare(); }
      if (a === "open") window.open(url, "_blank", "noopener");
      if (a === "new") location.href = (window.RNX_BASE || "/") + "app.html?new=1";
      if (a === "pw") { if (!window.rnxSecurity) await new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = (window.RNX_BASE || "/") + "rnx-auth.js"; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); window.rnxSecurity({ getToken: X.token, onSession: s2 => X.S.set(s2), email: X.ME.email }); }
      if (a === "out") { X.S.set(null); localStorage.removeItem("rnx_profile"); location.replace(url); }
    };
    return el;
  }

  // ---------- People: who can edit this page ----------
  // The owner invites editors by email and can remove them; an editor sees the list and can leave.
  // An editor is a normal account with access to this page too (it can edit several pages, and has its own pages if it creates any).
  async function peopleSheet() {
    const p = X.R.profile, OWNER = X.ROLE === "owner", rpc = (fn, b) => X.api("rpc/" + fn, { method: "POST", body: JSON.stringify(b) });
    if (!document.getElementById("wt-ppl-css")) document.head.appendChild(Object.assign(document.createElement("style"), { id: "wt-ppl-css", textContent: `
      .wt-ppl{display:grid;border:1px solid #23252b;border-radius:14px;overflow:hidden;margin:0 0 18px}
      .wt-ppl-r{display:grid;grid-template-columns:36px 1fr auto;gap:12px;align-items:center;padding:12px 14px;border-bottom:1px solid #23252b}
      .wt-ppl-r:last-child{border-bottom:0}
      .wt-ppl-av{width:36px;height:36px;border-radius:50%;background:#23252b;color:#c9cbd1;display:grid;place-items:center;font:600 14px Barlow,system-ui,sans-serif}
      .wt-ppl-r.pend .wt-ppl-av{background:none;border:1px dashed #4a4d56;color:#7d808a}
      .wt-ppl-t{display:grid;min-width:0}
      .wt-ppl-t b{font-size:15px;font-weight:600;color:#f2f2ef;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .wt-ppl-t small{font-size:13px;color:#8e919b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .wt-ppl-x{height:32px;padding:0 12px;border:1px solid #3b3e47;border-radius:999px;background:none;color:#c9cbd1;font:600 13px Barlow,system-ui,sans-serif;cursor:pointer}
      .wt-ppl-x:hover{border-color:#ff5a1f;color:#fff}
      .wt-ppl-ci{grid-column:2 / 4;display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13.5px;color:#a9abb2;margin-top:-2px}
      .wt-ppl-role{font:700 12px 'Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#7d808a}
      .wt-ppl-inv{display:flex;gap:8px} .wt-ppl-inv input{flex:1}
      .wt-ppl-inv .rx-b{flex:none;min-height:48px}
      .wt-ppl-m{min-height:18px;margin:8px 0 0;font-size:13.5px;color:#8e919b} .wt-ppl-m.bad{color:#ff8a65} .wt-ppl-m.ok{color:#7be29a}` }));
    let people = [], invites = [];
    const load = async () => {
      [people, invites] = await Promise.all([rpc("page_people", { p: p.id }).catch(() => []), X.api(`page_invites?profile_id=eq.${p.id}&select=id,email,created_at&order=created_at`).catch(() => [])]);
    };
    await load();
    const MAY = () => OWNER || !!(people.find(m => m.is_me) || {}).can_invite;   // owner, or an editor the owner lets invite
    const ini = s => (String(s || "?").trim()[0] || "?").toUpperCase();
    const html = () => `
      <div class="wt-ppl">
        ${people.map(m => `<div class="wt-ppl-r"><span class="wt-ppl-av">${X.esc(ini(m.name || m.email))}</span>
          <span class="wt-ppl-t"><b>${X.esc(m.name || m.email)}${m.is_me ? " (you)" : ""}</b>${m.name ? `<small>${X.esc(m.email)}</small>` : ""}</span>
          ${m.role === "owner" ? `<span class="wt-ppl-role">Owner</span>` : OWNER ? `<button type="button" class="wt-ppl-x" data-rm="${m.user_id}" data-n="${X.esc(m.name || m.email)}">Remove</button>` : `<span class="wt-ppl-role">Editor</span>`}
          ${OWNER && m.role !== "owner" ? `<span></span><span class="wt-ppl-ci"><span id="ci-${m.user_id}">Can invite people</span><button type="button" class="wt-sw" role="switch" aria-checked="${!!m.can_invite}" aria-labelledby="ci-${m.user_id}" data-ci="${m.user_id}"><i></i></button></span>` : ""}</div>`).join("")}
        ${invites.map(v => `<div class="wt-ppl-r pend"><span class="wt-ppl-av">@</span>
          <span class="wt-ppl-t"><b>${X.esc(v.email)}</b><small>Invite sent</small></span>
          ${MAY() ? `<button type="button" class="wt-ppl-x" data-cx="${v.id}">Cancel</button>` : `<span class="wt-ppl-role">Pending</span>`}</div>`).join("")}
      </div>
      ${MAY() ? `<label class="rx-f" for="wt-ppl-e">Invite an editor</label>
        <div class="wt-ppl-inv"><input id="wt-ppl-e" type="email" inputmode="email" autocomplete="off" placeholder="name@email.com"><button type="button" class="rx-b pri" id="wt-ppl-go">Send invite</button></div>
        <p class="wt-ppl-m" id="wt-ppl-m">${OWNER ? "Editors can change everything on this page. Only you manage the subscription, and you choose who can invite people." : "Editors can change everything on this page. The owner manages the subscription."}</p>` : ""}
      ${OWNER ? "" : `${MAY() ? "" : `<p class="rx-help" style="margin:0 0 14px">The page owner manages the subscription and who can edit.</p>`}
        <button type="button" class="rx-b bad" id="wt-ppl-leave" style="margin-top:14px">Leave this page</button>`}`;
    const draw = () => {
      const b = X.$("#rx-b"); if (!b) return;
      b.innerHTML = html();
      const msg = (t, c) => { const m = X.$("#wt-ppl-m"); if (m) { m.textContent = t; m.className = "wt-ppl-m" + (c ? " " + c : ""); } };
      const go = X.$("#wt-ppl-go"), inp = X.$("#wt-ppl-e");
      if (go) {
        const send = async () => {
          const e = inp.value.trim();
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { inp.focus(); return msg("Enter a full email address.", "bad"); }
          go.disabled = true; go.textContent = "Sending…";
          try { await rpc("invite_editor", { p: p.id, p_email: e }); await load(); draw(); msg(`Invite sent to ${e}.`, "ok"); }
          catch (er) { go.disabled = false; go.textContent = "Send invite"; msg(er.message, "bad"); }
        };
        go.onclick = send;
        inp.onkeydown = ev => { if (ev.key === "Enter") { ev.preventDefault(); send(); } };
      }
      b.querySelectorAll("[data-rm]").forEach(x => x.onclick = async () => {
        if (!confirm(`Remove ${x.dataset.n}? They won't be able to edit this page anymore.`)) return;
        try { await rpc("remove_editor", { p: p.id, u: x.dataset.rm }); await load(); draw(); } catch (er) { msg(er.message, "bad"); }
      });
      b.querySelectorAll("[data-ci]").forEach(x => x.onclick = async () => {
        const on = x.getAttribute("aria-checked") !== "true"; x.setAttribute("aria-checked", String(on));
        try { await rpc("set_can_invite", { p: p.id, u: x.dataset.ci, on_: on }); const m = people.find(y => y.user_id === x.dataset.ci); if (m) m.can_invite = on; }
        catch (er) { x.setAttribute("aria-checked", String(!on)); msg(er.message, "bad"); }
      });
      b.querySelectorAll("[data-cx]").forEach(x => x.onclick = async () => {
        try { await rpc("cancel_invite", { i: x.dataset.cx }); await load(); draw(); } catch (er) { msg(er.message, "bad"); }
      });
      const lv = X.$("#wt-ppl-leave");
      if (lv) lv.onclick = async () => {
        if (!confirm(`Leave ${p.display_name}? You won't be able to edit it anymore.`)) return;
        try { await rpc("remove_editor", { p: p.id, u: X.ME.id }); } catch (er) { return alert(er.message); }
        try { localStorage.removeItem("rnx_profile"); } catch (e) {}
        location.replace((window.RNX_BASE || "/") + "app.html");
      };
    };
    X.sheet("People", html(), { footer: false, label: p.display_name, after: draw });
  }

  // ---------- Share: ready-to-post Instagram Stories ----------
  function shareStudio(ctx) {
    const p = X.R.profile, KEYS = "rnx_share_" + p.id;
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEYS) || "{}"); } catch (e) {}
    const keep = () => { try { localStorage.setItem(KEYS, JSON.stringify(saved)); } catch (e) {} };
    saved.photos = saved.photos || {}; saved.frames = saved.frames || {};
    saved.show = Object.assign({ logo: true, sponsors: true, sched: "all" }, saved.show || {});
    // sessions shown: chosen per card; Race week starts with the race(s) only, the others with everything
    saved.schedK2 = Object.assign({ week: "r", weekend: "all", clear: "all", day: "r" }, saved.schedK2 || {});
    saved.daySess = saved.daySess || {};   // Race day shows one session: picked per race
    const schedOf = k => saved.schedK2[k] || "all";
    const nmOf = x => typeof x === "object" && x ? (x.en || "") : (x || "");
    const seriesName = sl => ((X.R.series || []).find(s => s.slug === sl) || {}).name || (X.R.label || {})[sl] || "";
    const upcoming = (X.R.events || []).filter(e => e.e >= X.TODAY).sort((a, b) => a.s.localeCompare(b.s)).slice(0, 12);
    const fmtR = (a, b) => { const A = new Date(a + "T12:00:00Z"), B = new Date(b + "T12:00:00Z"), m = x => x.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }); return a === b ? `${A.getUTCDate()} ${m(A)}` : A.getUTCMonth() === B.getUTCMonth() ? `${A.getUTCDate()}–${B.getUTCDate()} ${m(A)}` : `${A.getUTCDate()} ${m(A)} – ${B.getUTCDate()} ${m(B)}`; };
    const sps = [...(X.R.sponsors || [])].sort((a, b) => (a.sort || 0) - (b.sort || 0));
    if (!saved.sp) saved.sp = sps.slice(0, 4).map(x => x.id);
    const canFiles = (() => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"], { type: "image/jpeg" })], "x.jpg", { type: "image/jpeg" })] })); } catch (e) { return false; } })();
    const NAMES = { week: "Race week", weekend: "Schedule", day: "Race day", clear: "PNG" };
    const KINDS4 = ["week", "weekend", "clear", "day"];
    // "Schedule only": no background (a PNG to lay on your own photo), white or black text
    const drawK = (c, k, d, o) => k === "clear" ? rnxCards.drawClear(c, d, { ...o, ink: saved.ink || "light" }) : rnxCards.draw(c, k, d, o);
    const fname = k => `${p.slug}-${k === "week" ? "race-week" : k === "weekend" ? "schedule" : k === "day" ? "race-day" : "schedule-png"}.${k === "clear" ? "png" : "jpg"}`;
    const HEAD = `<div class="wt-eyebrow">Share</div><h1 class="wt-ph-t">Social media</h1>`;

    if (!upcoming.length) return pane("rx-pane-share", `${HEAD}<div class="wt-grp wt-sh-empty"><b>No upcoming races yet</b>Add the championships you race in on My page, and your share cards appear here.</div>`);

    const ZOOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
    const SLID = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
    const PHOTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 15.5l-4.5-4.5-8 8"/></svg>';
    const DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>';
    // one icon set (rounded, 2px lines), Strava-style: round button, small label below
    const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const I_LINK = ic('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>');
    const I_DL = ic('<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M6 20h12"/>');
    const I_SHARE = ic('<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>');
    const I_OK = ic('<path d="m5 12.5 4.5 4.5L19 7.5"/>');
    const I_IG = ic('<rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r=".9" fill="currentColor" stroke="none"/>');
    const AB = (id, icon, label, cls = "") => `<button type="button" class="wt-ab${cls}" id="${id}"><span class="wt-ab-c">${icon}</span><span class="wt-ab-l">${label}</span></button>`;
    const el = pane("rx-pane-share", `
      <div class="wt-sh-head"><div><div class="wt-eyebrow">Share</div><h1 class="wt-ph-t">Social media</h1></div>
        <label class="wt-sh-pick"><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Race</span><select id="wt-sh-ev">${upcoming.map(e => `<option value="${e.uuid || e.id}">${X.esc(nmOf(e.name))} · ${fmtR(e.s, e.e)}</option>`).join("")}</select></label></div>
      <div class="wt-sh-phw"><button type="button" class="wt-pill" id="wt-sh-phm" aria-haspopup="menu" aria-expanded="false">${PHOTO}<span>Change photo</span></button>
        <div class="wt-sh-menu" id="wt-sh-menu" role="menu" hidden><button type="button" role="menuitem" id="wt-sh-ph">${PHOTO}<span>Choose a photo</span></button><button type="button" role="menuitem" id="wt-sh-reset" hidden><span class="wt-mi-av"></span><span>Use profile photo</span></button></div></div>
      <div class="wt-car" id="wt-car">${KINDS4.map(k => `<div class="wt-sw2" data-k="${k}"><div class="wt-slab">${NAMES[k]}</div><div class="wt-slide${k === "clear" ? " clear" : ""}" data-k="${k}"><canvas aria-label="${NAMES[k]} card preview"></canvas><button type="button" class="wt-adj-b" data-adj="${k}">${SLID}<span>Adjust</span></button></div></div>`).join("")}</div>
      <div class="wt-dots" aria-hidden="true">${KINDS4.map(k => `<i data-k="${k}"></i>`).join("")}</div>
      <div class="wt-abs">${AB("wt-sh-copy", I_LINK, "Copy link")}${AB("wt-sh-save", I_DL, canFiles ? "Save" : "Download")}${canFiles ? AB("wt-sh-go", I_SHARE, "Share to…") : ""}</div>
      <p class="wt-sh-tip" id="wt-sh-tip"></p>`);
    const abSet = (id, icon, label, ms) => { const b = X.$("#" + id); if (!b) return; const c = b.querySelector(".wt-ab-c"), l = b.querySelector(".wt-ab-l"), i0 = c.innerHTML, l0 = l.textContent;
      b.classList.add("done"); c.innerHTML = icon; l.textContent = label; clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("done"); c.innerHTML = i0; l.textContent = l0; }, ms); };

    // the Adjust page: small preview + every option on one screen
    const adj = document.createElement("div"); adj.className = "wt-adj"; adj.setAttribute("role", "dialog"); adj.setAttribute("aria-modal", "true"); adj.setAttribute("aria-labelledby", "wt-adj-t");
    adj.innerHTML = `<div class="wt-adj-in">
      <div class="wt-adj-top"><div><small id="wt-adj-k">Race week</small><b id="wt-adj-t">Adjust</b></div><button type="button" class="wt-adj-done" id="wt-adj-done">Done</button></div>
      <div class="wt-adj-prev"><canvas id="wt-adj-c" aria-label="Card preview: drag to move the photo"></canvas></div>
      <div class="wt-adj-opts">
        <div class="wt-adj-row wt-adj-zoom">${ZOOM}<input type="range" id="wt-sh-z" min="1" max="2.5" step="0.01" value="1" aria-label="Zoom"><small>Drag the picture to move it</small></div>
        <div class="wt-adj-row"><span>My logo</span><button type="button" class="wt-sw" role="switch" data-sw="logo" aria-label="My logo"><i></i></button></div>
        ${sps.length ? `<div class="wt-adj-row"><span>Partner logos</span><button type="button" class="wt-sw" role="switch" data-sw="sponsors" aria-label="Partner logos"><i></i></button></div>
        <div class="wt-adj-chips" id="wt-sh-sp">${sps.map(x => `<button type="button" class="wt-chip" data-sp="${x.id}" aria-pressed="false" title="${X.esc(x.name)}"><img src="${X.esc(X.spLogo(x))}" alt="${X.esc(x.name)}"></button>`).join("")}</div>` : ""}
        <div class="wt-adj-row" id="wt-adj-ink" hidden><span>Text</span><div class="wt-seg2" role="radiogroup" aria-label="Text colour">${[["light", "White"], ["dark", "Black"]].map(([v, l]) => `<button type="button" role="radio" data-ink="${v}" aria-checked="false">${l}</button>`).join("")}</div></div>
        <div class="wt-adj-row" id="wt-adj-sched"><span>Schedule</span><div class="wt-seg2" role="radiogroup" aria-label="Schedule">${[["all", "All"], ["qr", "Q + Races"], ["r", "Races"], ["custom", "Custom"]].map(([v, l]) => `<button type="button" role="radio" data-sched="${v}">${l}</button>`).join("")}</div></div>
        <div class="wt-adj-row" id="wt-adj-sess" hidden><span>Session</span><label class="wt-sel"><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Session</span><select id="wt-sess"></select></label></div>
        <div class="wt-adj-row wt-cus-row" id="wt-cus-row" hidden><span id="wt-cus-sum">All sessions</span><button type="button" class="wt-tz-b" id="wt-cus-b"><span>Choose</span></button></div>
        <div class="wt-adj-row"><span>Second time zone</span><button type="button" class="wt-tz-b" id="wt-sh-tz" aria-haspopup="dialog"><span>Off</span></button></div>
      </div>
      <div class="wt-tzp" id="wt-cus" hidden role="dialog" aria-label="Choose the sessions">
        <div class="wt-tzp-top"><b class="wt-cus-t">Choose the sessions</b><button type="button" class="wt-adj-done" id="wt-cus-done">Done</button></div>
        <div class="wt-tzp-l" id="wt-cus-l"></div>
      </div>
      <div class="wt-tzp" id="wt-tzp" hidden role="dialog" aria-label="Choose a second time zone">
        <div class="wt-tzp-top"><label class="wt-tzp-s"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="wt-tzp-q" type="search" placeholder="Search a city or country" autocomplete="off" enterkeyhint="search" aria-label="Search a city or country"></label><button type="button" class="wt-tzp-x" id="wt-tzp-x">Cancel</button></div>
        <div class="wt-tzp-l" id="wt-tzp-l" role="listbox" aria-label="Time zones"></div>
      </div></div>`;
    document.body.appendChild(adj);

    // state
    const S2 = { ev: upcoming[0], kind: null, imgs: {}, blobs: {}, photo: null, adj: false };
    document.documentElement.classList.toggle("wt-ink-dark", saved.ink === "dark");
    const canv = Object.fromEntries([...el.querySelectorAll(".wt-slide")].map(s => [s.dataset.k, s.querySelector("canvas")]));
    const adjC = adj.querySelector("#wt-adj-c");
    const loadImg = src => S2.imgs[src] || (S2.imgs[src] = new Promise(res => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
    const evKey = () => S2.ev.uuid || S2.ev.id;
    // "Custom" schedule: the sessions picked by hand, kept per race (all of them until the person picks)
    saved.custom = saved.custom || {};
    const customOf = () => saved.custom[evKey()] || data().sessions.map(rnxCards.skey);
    const photoUrl = () => saved.photos[evKey()] || p.photo_url || p.hero_url || "";
    const frame = () => saved.frames[photoUrl()] || (saved.frames[photoUrl()] = { z: 1 });
    const focal = () => saved.photos[evKey()] ? { x: .5, y: .35 } : { x: ((p.photo_pos || {}).x ?? 50) / 100, y: ((p.photo_pos || {}).y ?? 35) / 100 };
    const data = () => {
      const e = S2.ev, t = (X.R.timetables || {})[e.id];
      return { name: p.display_name, series: seriesName(e.series), event: nmOf(e.name), venue: (e.where || "").split(" · ")[0], country: nmOf(e.country), start: e.s, end: e.e, today: X.TODAY, tz: t ? t.tz : "",
        // sessions already over are left out: nobody posts a session that's finished
        sessions: t ? t.sessions.filter(s => !s.utc || Date.parse(s.utc) + (s.min || 60) * 60000 > Date.now()).map(s => ({ date: s.date, time: X.HM(s.time), utc: s.utc, label: nmOf(s.label), type: s.type })) : [] };
    };
    let logos = [], athLogo = null, serLogo = null;
    const opts = (ghost, k = S2.kind) => ({ photo: S2.photo, logo: athLogo, seriesLogo: serLogo, focal: focal(), frame: frame(), tz2: saved.tz2 ? { zone: saved.tz2, city: saved.tz2city || (TZS.find(z => z[1] === saved.tz2) || [""])[0] || saved.tz2.split("/").pop().replace(/_/g, " ") } : null, logos, ghost, layout: S2.layout, show: Object.assign({}, saved.show, { sched: schedOf(k) }), custom: customOf(), session: k === "day" ? saved.daySess[evKey()] || null : null });

    // draw: the card being looked at first (and its image, ready for sharing), the others right after
    let raf = 0;
    const blobOf = k => { S2.blobs[k] = null; const c = document.createElement("canvas"); drawK(c, k, data(), opts(false, k)); c.toBlob(b => { S2.blobs[k] = b; }, k === "clear" ? "image/png" : "image/jpeg", .92); };
    // every card drawn again right now (not waiting for the next frame): used once the AI has placed the text
    function redrawAll() { cancelAnimationFrame(raf); const d = data(); KINDS4.forEach(k => { drawK(canv[k], k, d, opts(true, k)); blobOf(k); }); if (S2.adj) drawK(adjC, S2.kind, d, opts(true)); }
    // the page left open: a session that ends drops off the cards by itself
    { let liveN = null; const tid = setInterval(() => { if (!document.getElementById("wt-sh-ev")) return clearInterval(tid); const n = data().sessions.length; if (liveN !== null && n !== liveN) redrawAll(); liveN = n; }, 60000); }
    function render(quick) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const d = data();
        if (S2.adj) drawK(adjC, S2.kind, d, opts(true));
        if (quick) return;
        drawK(canv[S2.kind], S2.kind, d, opts(true)); blobOf(S2.kind);
        setTimeout(() => KINDS4.filter(k => k !== S2.kind).forEach(k => { drawK(canv[k], k, d, opts(true, k)); blobOf(k); }), 60);
      });
    }
    async function refreshPhoto() {
      const u = photoUrl(); S2.photo = u ? await loadImg(u) : null;
      X.$("#wt-sh-reset").hidden = !saved.photos[evKey()];
      const av = el.querySelector(".wt-mi-av"); if (av) av.style.backgroundImage = (p.photo_url || p.hero_url) ? `url("${p.photo_url || p.hero_url}")` : "";
      X.$("#wt-sh-z").value = frame().z || 1;
    }
    // AI: where the athlete is in the photo (once per photo; kept on the server and here)
    async function analyse() {
      const u = photoUrl(); S2.layout = null;
      if (!u || !u.startsWith(X.C.url)) return;
      saved.layouts = saved.layouts || {};
      if (saved.layouts[u]) { S2.layout = saved.layouts[u]; return; }
      el.querySelectorAll(".wt-slide").forEach(sl => sl.classList.add("ai"));
      try {
        const r = await fetch(`${X.C.url}/functions/v1/photo-layout`, { method: "POST", headers: { apikey: X.C.key, Authorization: `Bearer ${await X.token()}`, "Content-Type": "application/json" }, body: JSON.stringify({ url: u, profile_id: p.id }) });
        const j = await r.json();
        if (j && j.subject) { saved.layouts[u] = { subject: j.subject, face: j.face, calm: j.calm }; keep(); if (photoUrl() === u) S2.layout = saved.layouts[u]; }
      } catch (e) { console.warn("photo layout", e); }
      el.querySelectorAll(".wt-slide").forEach(sl => sl.classList.remove("ai"));
    }
    async function refreshBrand() {
      athLogo = p.logo_url ? await loadImg(p.logo_url) : null;
      const sl = (X.R.logo || {})[S2.ev.series]; serLogo = sl ? await loadImg(sl) : null;
    }
    async function refreshLogos() {
      const ids = (saved.sp || []).filter(id => sps.some(x => x.id === id));
      logos = (await Promise.all(ids.map(id => loadImg(X.spLogo(sps.find(x => x.id === id)))))).filter(Boolean);
      adj.querySelectorAll("[data-sp]").forEach(b => { const on = ids.includes(b.dataset.sp); b.setAttribute("aria-pressed", String(on)); b.disabled = !on && ids.length >= 4; });
    }
    function syncControls() {
      adj.querySelectorAll("[data-sw]").forEach(b => b.setAttribute("aria-checked", String(saved.show[b.dataset.sw] !== false)));
      adj.querySelectorAll("[data-sched]").forEach(b => b.setAttribute("aria-checked", String(schedOf(S2.kind) === b.dataset.sched)));
      // "Race" when the weekend has a single race
      const nr = data().sessions.filter(rnxCards.isRace).length, rb = adj.querySelector('[data-sched="r"]'), qb = adj.querySelector('[data-sched="qr"]');
      if (rb) rb.textContent = nr === 1 ? "Race" : "Races"; if (qb) qb.textContent = nr === 1 ? "Q + Race" : "Q + Races";
      adj.querySelector("#wt-cus-row").hidden = true;   // Custom opens the picker straight away (tap Custom again to change it)
      const ss = data().sessions, sk = rnxCards.skey, sel = adj.querySelector("#wt-sess");
      const def = (ss.find(rnxCards.isRace) || ss[0]);
      const cur = saved.daySess[evKey()] && ss.some(x => sk(x) === saved.daySess[evKey()]) ? saved.daySess[evKey()] : def ? sk(def) : "";
      const wdy = x => new Date(x.date + "T12:00").toLocaleDateString("en-GB", { weekday: "short" });
      sel.innerHTML = ss.length ? ss.map(x => `<option value="${X.esc(sk(x))}"${sk(x) === cur ? " selected" : ""}>${X.esc(x.label || "Session")} · ${wdy(x)} ${x.time}</option>`).join("") : `<option>Times coming soon</option>`;
      sel.disabled = !ss.length;
      adj.querySelectorAll("[data-ink]").forEach(b => b.setAttribute("aria-checked", String((saved.ink || "light") === b.dataset.ink)));
      document.documentElement.classList.toggle("wt-ink-dark", saved.ink === "dark");   // black text: a light checkerboard behind it
      const chips = adj.querySelector("#wt-sh-sp"); if (chips) chips.hidden = saved.show.sponsors === false;
      X.$("#wt-sh-tz").querySelector("span").textContent = saved.tz2 ? `${saved.tz2city || saved.tz2.split("/").pop().replace(/_/g, " ")} · ${window.rnxCards ? rnxCards.zab(saved.tz2) : tzOffset(saved.tz2)}` : "Off";
    }

    // card picker + carousel stay in step
    const car = X.$("#wt-car"), kinds = [], kind_ind = null;
    function setKind(k, scroll) {
      S2.kind = k;
      kinds.forEach(b => { const on = b.dataset.k === k; b.setAttribute("aria-selected", String(on)); if (on) { kind_ind.style.width = b.offsetWidth + "px"; kind_ind.style.transform = `translateX(${b.offsetLeft - 3}px)`; } });
      el.querySelectorAll(".wt-slide, .wt-sw2, .wt-dots i").forEach(s => s.classList.toggle("on", s.dataset.k === k));
      if (scroll) { S2.goTo = k; clearTimeout(S2.goT); S2.goT = setTimeout(() => { S2.goTo = null; }, 900);   // tapped a card: ignore the cards passed on the way
        const s = el.querySelector(`.wt-slide[data-k="${k}"]`); car.scrollTo({ left: s.offsetLeft - (car.clientWidth - s.offsetWidth) / 2, behavior: scroll === "instant" ? "auto" : "smooth" }); }
      if (!S2.blobs[k]) blobOf(k);
      const ph = el.querySelector(".wt-sh-phw"); if (ph) ph.classList.toggle("off", k === "clear");   // no photo on the PNG: fades, never jumps
      const tip = X.$("#wt-sh-tip"); if (tip) tip.innerHTML = (k === "clear" ? "No background: place it on your own photo. " : "") + "Use <b>Adjust</b> to choose sessions, logo and time zone. Don't forget your page link when posting.";
    }
    kinds.forEach(b => b.onclick = () => setKind(b.dataset.k, true));
    let st0 = 0;
    // the card nearest the middle becomes selected as you swipe, not after the scroll stops
    car.addEventListener("scroll", () => { if (st0) return; st0 = requestAnimationFrame(() => { st0 = 0;
      const mid = car.scrollLeft + car.clientWidth / 2; let best = null;
      el.querySelectorAll(".wt-sw2").forEach(s => { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (!best || d < best.d) best = { d, k: s.dataset.k }; });
      // switch only once a card is clearly in the middle, so it doesn't flicker between two cards
      const cw = car.querySelector(".wt-sw2")?.offsetWidth || 200;
      if (S2.goTo) { if (best && best.k === S2.goTo && best.d < 4) S2.goTo = null; return; }
      if (best && best.k !== S2.kind && best.d < cw * .3) setKind(best.k);
    }); }, { passive: true });
    function suggest() {
      const k = rnxCards.suggest(data(), X.TODAY);
      kinds.forEach(b => { b.querySelector("i")?.remove(); if (b.dataset.k === k) b.insertAdjacentHTML("beforeend", `<i aria-label="suggested today"></i>`); });
      return k;
    }

    // open / close Adjust
    let opener = null;
    function openAdj(k) {
      if (k !== S2.kind) setKind(k, true);
      opener = document.activeElement; S2.adj = true; syncControls();
      adj.querySelector("#wt-adj-k").textContent = NAMES[S2.kind];
      const CL = S2.kind === "clear";
      adj.querySelector("#wt-adj-sched").hidden = S2.kind === "day";   // Race day is one session: a "Session" menu instead
      adj.querySelector("#wt-adj-sess").hidden = S2.kind !== "day";
      adj.querySelector("#wt-adj-ink").hidden = !CL;
      adj.classList.toggle("clear", CL);   // no photo, logo or partners on Schedule only
      adj.querySelectorAll(".wt-adj-zoom, [data-sw], #wt-sh-sp").forEach(x => { const row = x.closest(".wt-adj-row") || x; row.style.display = CL || (x.id === "wt-sh-sp" && saved.show.sponsors === false) ? "none" : ""; });
      adj.classList.add("on"); document.body.classList.add("rx-notabs");
      render(true); setTimeout(() => X.$("#wt-adj-done").focus({ preventScroll: true }), 50);
    }
    function closeAdj() { S2.adj = false; adj.classList.remove("on"); document.body.classList.remove("rx-notabs"); keep(); render(); opener?.focus?.({ preventScroll: true }); }
    el.querySelectorAll("[data-adj]").forEach(b => b.onclick = e => { e.stopPropagation(); openAdj(b.dataset.adj); });
    el.querySelectorAll(".wt-slide").forEach(s => s.addEventListener("click", () => { if (s.dataset.k !== S2.kind) setKind(s.dataset.k, true); else openAdj(s.dataset.k); }));
    X.$("#wt-adj-done").onclick = closeAdj;
    adj.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.stopPropagation(); closeAdj(); }
      if (e.key === "Tab") { const f = [...adj.querySelectorAll("button:not([disabled]):not([hidden]),input,select")].filter(x => x.offsetParent); const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    });

    // drag (and pinch) the photo in the Adjust preview
    { const ptrs = new Map(); let base = null;
      adjC.addEventListener("pointerdown", e => { if (!S2.photo) return; adjC.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); base = null; });
      adjC.addEventListener("pointermove", e => {
        if (!ptrs.has(e.pointerId)) return;
        const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const fr = frame(), sc = rnxCards.W / adjC.clientWidth;
        if (ptrs.size === 2) {
          const [a, b] = [...ptrs.values()], dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (base) { fr.z = Math.min(2.5, Math.max(1, base.z * dist / base.d)); X.$("#wt-sh-z").value = fr.z; } else base = { d: dist, z: fr.z || 1 };
        } else {
          const [ox, oy] = rnxCards.overflow(S2.kind, S2.photo, fr.z || 1), f0 = rnxCards.focus(opts(false)) || focal();
          if (fr.fx == null) { fr.fx = f0.x; fr.fy = f0.y; }
          if (ox > 0) fr.fx = Math.min(1, Math.max(0, fr.fx - (e.clientX - prev.x) * sc / ox));
          if (oy > 0) fr.fy = Math.min(1, Math.max(0, fr.fy - (e.clientY - prev.y) * sc / oy));
        }
        render(true);
      });
      const up = e => { if (!ptrs.delete(e.pointerId)) return; if (ptrs.size < 2) base = null; if (!ptrs.size) keep(); };
      adjC.addEventListener("pointerup", up); adjC.addEventListener("pointercancel", up);
    }
    X.$("#wt-sh-z").oninput = e => { frame().z = +e.target.value; render(true); };
    X.$("#wt-sh-z").onchange = () => keep();
    adj.querySelectorAll("[data-sw]").forEach(b => b.onclick = async () => {
      const k = b.dataset.sw; saved.show[k] = saved.show[k] === false;
      if (k === "sponsors" && saved.show.sponsors && !(saved.sp || []).length) { saved.sp = sps.slice(0, 4).map(x => x.id); await refreshLogos(); }
      syncControls(); keep(); render(true);
    });
    adj.querySelectorAll("[data-sched]").forEach(b => b.onclick = () => { saved.schedK2[S2.kind] = b.dataset.sched; syncControls(); keep(); render(true); if (b.dataset.sched === "custom") openCus(); });
    // the Custom picker: every session of this race, grouped by day, tap to include / leave out
    function openCus() {
      const ss = data().sessions, on = new Set(customOf()), byDay = {};
      ss.forEach(x => (byDay[x.date] = byDay[x.date] || []).push(x));
      const day = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });
      adj.querySelector("#wt-cus-l").innerHTML = ss.length ? Object.keys(byDay).map(d => `<div class="wt-cus-d">${day(d)}</div>${byDay[d].map(x => `<button type="button" class="wt-cus-i" role="checkbox" data-ck="${X.esc(rnxCards.skey(x))}" aria-checked="${on.has(rnxCards.skey(x))}"><i aria-hidden="true">${X.CHECK}</i><b>${X.esc(x.time)}</b><span>${X.esc(x.label || "")}</span></button>`).join("")}`).join("") : `<p class="wt-cus-none">The times for this race aren't out yet.</p>`;
      adj.querySelectorAll("#wt-cus-l [data-ck]").forEach(b => b.onclick = () => {
        const k = b.dataset.ck, cur = new Set(customOf());
        if (cur.has(k)) { if (cur.size > 1) cur.delete(k); } else cur.add(k);   // at least one session stays
        saved.custom[evKey()] = ss.map(rnxCards.skey).filter(x => cur.has(x));
        b.setAttribute("aria-checked", String(cur.has(k))); keep(); syncControls(); render(true);
      });
      adj.querySelector("#wt-cus").hidden = false;
      setTimeout(() => adj.querySelector("#wt-cus-done").focus({ preventScroll: true }), 50);
    }
    adj.querySelector("#wt-cus-b").onclick = openCus;
    adj.querySelector("#wt-sess").onchange = e => { saved.daySess[evKey()] = e.target.value; keep(); render(true); };
    adj.querySelector("#wt-cus-done").onclick = () => { adj.querySelector("#wt-cus").hidden = true; adj.querySelector("#wt-cus-b").focus({ preventScroll: true }); };
    adj.querySelectorAll("[data-ink]").forEach(b => b.onclick = () => { saved.ink = b.dataset.ink; syncControls(); keep(); render(true); });
    adj.querySelectorAll("[data-sp]").forEach(b => b.onclick = async () => {
      const ids = new Set(saved.sp || []); ids.has(b.dataset.sp) ? ids.delete(b.dataset.sp) : ids.add(b.dataset.sp);
      saved.sp = sps.map(x => x.id).filter(id => ids.has(id)); keep(); await refreshLogos(); render(true);
    });
    // time zone picker: search + list (cities, countries, offsets)
    { const tzp = adj.querySelector("#wt-tzp"), q = adj.querySelector("#wt-tzp-q"), list = adj.querySelector("#wt-tzp-l");
      const mine = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ""; } })();
      const row = (o, label) => `<button type="button" role="option" class="wt-tzp-o" data-z="${X.esc(o.zone)}" data-c="${X.esc(o.city)}" aria-selected="${saved.tz2 === o.zone && (saved.tz2city || "") === o.city}"><span><b>${X.esc(label || o.city)}</b><small>${X.esc(o.country || "")}</small></span><em>${X.esc(o.abbr || (window.rnxCards ? rnxCards.zab(o.zone) : "") || o.off || tzOffset(o.zone))}</em></button>`;
      const draw = () => {
        const v = q.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(), all = tzAll();
        let html = "";
        if (!v) {
          html += `<button type="button" role="option" class="wt-tzp-o" data-z="" aria-selected="${!saved.tz2}"><span><b>Off</b><small>Local race time only</small></span></button>`;
          if (mine) html += row({ zone: mine, city: mine.split("/").pop().replace(/_/g, " "), country: "Your time zone" });
          html += `<div class="wt-tzp-h">Popular</div>` + all.slice(0, TZ_CITIES.length).filter(o => ["London", "Paris", "Geneva", "Dubai", "New York", "Miami", "Los Angeles", "Chicago", "Mexico City", "São Paulo", "Tokyo", "Singapore", "Sydney", "Shanghai", "Mumbai", "Johannesburg"].includes(o.city)).map(o => row(o)).join("");
        } else {
          const words = v.split(/\s+/), hits = all.filter(o => words.every(w => o.key.includes(w)));
          hits.sort((a, b) => (b.city.toLowerCase().startsWith(v) - a.city.toLowerCase().startsWith(v)));
          html += hits.length ? hits.slice(0, 80).map(o => row(o)).join("") : `<div class="wt-tzp-none">No city found. Try a nearby big city or the country.</div>`;
        }
        list.innerHTML = html; list.scrollTop = 0;
      };
      const open = () => { q.value = ""; draw(); tzp.hidden = false; setTimeout(() => q.focus(), 60); };
      const close = () => { tzp.hidden = true; X.$("#wt-sh-tz").focus({ preventScroll: true }); };
      X.$("#wt-sh-tz").onclick = open;
      adj.querySelector("#wt-tzp-x").onclick = close;
      q.oninput = draw;
      q.addEventListener("keydown", e => { if (e.key === "Enter") { const f = list.querySelector(".wt-tzp-o"); if (f) f.click(); } if (e.key === "Escape") { e.stopPropagation(); close(); } });
      list.onclick = e => { const b = e.target.closest(".wt-tzp-o"); if (!b) return; saved.tz2 = b.dataset.z || ""; saved.tz2city = b.dataset.z ? b.dataset.c : ""; keep(); syncControls(); render(true); close(); };
    }

    X.$("#wt-sh-ev").onchange = async e => { S2.ev = upcoming.find(x => (x.uuid || x.id) === e.target.value) || upcoming[0]; S2.layout = null; await Promise.all([refreshPhoto(), refreshBrand()]); setKind(S2.kind || "weekend", "instant"); render(); await analyse(); redrawAll(); };
    const menu = X.$("#wt-sh-menu"), mb = X.$("#wt-sh-phm");
    const menuOpen = on => { menu.hidden = !on; mb.setAttribute("aria-expanded", String(on)); };
    mb.onclick = e => { e.stopPropagation(); if (X.$("#wt-sh-reset").hidden) X.$("#wt-sh-ph").click(); else menuOpen(menu.hidden); };   // no custom photo yet: straight to choosing one
    document.addEventListener("click", e => { if (!menu.hidden && !e.target.closest(".wt-sh-phw")) menuOpen(false); });
    menu.addEventListener("click", () => menuOpen(false));
    X.$("#wt-sh-ph").onclick = async () => {
      const f = await X.pickFile(); if (!f) return;
      const btn = X.$("#wt-sh-ph"), lab = btn.querySelector("span"); btn.disabled = true; lab.textContent = "Uploading…"; mb.classList.add("busy"); mb.querySelector("span").textContent = "Uploading…";
      try {
        const u = await X.upload(await X.safePicture(f, false, 1800), `share/${p.id}-${Date.now()}.jpg`);
        saved.photos[evKey()] = u; saved.frames[u] = { z: 1 }; keep(); S2.layout = null; await refreshPhoto(); render(); await analyse(); redrawAll();
      } catch (e) { alert("Couldn't upload the photo: " + e.message); }
      btn.disabled = false; lab.textContent = "Choose a photo"; mb.classList.remove("busy"); mb.querySelector("span").textContent = "Change photo";
    };
    X.$("#wt-sh-reset").onclick = async () => { delete saved.photos[evKey()]; keep(); S2.layout = null; await refreshPhoto(); render(); await analyse(); redrawAll(); };

    X.$("#wt-sh-copy").onclick = async () => {
      try { await navigator.clipboard.writeText(X.R.pageUrl); } catch (e) { prompt("Your page link:", X.R.pageUrl); return; }
      abSet("wt-sh-copy", I_OK, "Copied", 2400);
      X.afterShare();
    };
    // Save to camera roll: iPhone saves pictures through its share menu ("Save Image"); other phones and computers download it
    const fileOf = () => { const blob = S2.blobs[S2.kind]; if (!blob) return null; return new File([blob], fname(S2.kind), { type: S2.kind === "clear" ? "image/png" : "image/jpeg" }); };
    const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (X.$("#wt-sh-save")) X.$("#wt-sh-save").onclick = () => {
      const file = fileOf(); if (!file) { X.busy(true); setTimeout(() => X.busy(false), 600); return; }
      if (isIOS && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      abSet("wt-sh-save", I_OK, canFiles ? "Saved" : "Downloaded", 2000);
    };
    // the image is made in advance, so the phone's share menu opens straight from the tap
    // Instagram: a web page can't put a picture straight into Instagram, so: copy the page link (for the link sticker),
    // then open the phone's share menu with the picture, where Instagram is one tap
    if (X.$("#wt-sh-ig")) X.$("#wt-sh-ig").onclick = async () => {
      const file = fileOf(); if (!file) { X.busy(true); setTimeout(() => X.busy(false), 600); return; }
      try { await navigator.clipboard.writeText(X.R.pageUrl); } catch (e) {}
      X.busy(false, "Link copied: paste it in your link sticker");
      try { await navigator.share({ files: [file] }); X.afterShare(); } catch (e) {}
    };
    if (X.$("#wt-sh-go")) X.$("#wt-sh-go").onclick = () => {
      const blob = S2.blobs[S2.kind];
      const name = fname(S2.kind);
      if (!blob) { X.busy(true); setTimeout(() => X.busy(false), 600); return; }
      const file = new File([blob], name, { type: S2.kind === "clear" ? "image/png" : "image/jpeg" });
      if (canFiles && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    };

    // load the card drawing code once, the first time Share opens
    let ready = null;
    el.__open = () => {
      if (!ready) ready = (async () => {
        if (!window.rnxCards) await new Promise((ok, no) => { const sc = document.createElement("script"); const me = document.querySelector('script[src*="rnx-edit.js"]'); sc.src = document.querySelector('meta[name="rnx-cards"]')?.dataset.src || (me ? me.src.replace(/rnx-edit\.js(\?v=[^&]*)?/, "rnx-cards.js") : null) || (window.RNX_BASE || "/") + "rnx-cards.js"; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
        await rnxCards.fontsReady();
        await Promise.all([refreshPhoto(), refreshLogos(), refreshBrand()]);
        setKind("weekend", "instant"); render();   // lands on Schedule: a design on each side to swipe to
        await analyse(); redrawAll();
      })().catch(e => { console.warn(e); ready = null; });
      else if (S2.kind) setTimeout(() => setKind(S2.kind, "instant"), 30);
    };
    return el;
  }

  return { TAB_ICONS, TAB_CSS, TZ_CITIES, TZS, tzOffset, tzAll, mountTabs, pane, accountPane, shareStudio };
};
