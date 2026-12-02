// whatsthelink: edit mode on the Race Hub page itself. Fans see the exact same page; the owner (signed in) gets
// small edit controls on top of it. Every change is saved to the database and the page reloads with it.
(function () {
  const C = window.RNX_CONFIG;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const YEAR = new Date().getFullYear(), TODAY = new Date().toISOString().slice(0, 10);
  const COLORS = ["#FF5A1F", "#E8352F", "#F2B20F", "#5FCF6E", "#1FB5A8", "#2F80ED", "#7B61FF", "#D946EF", "#F4F4F2", "#8A8D96"];
  const HM = t => (window.RNX_U ? RNX_U.hm(t) : t);
  const VFIELDS = [["engine", "Engine"], ["hybrid", "Hybrid system"], ["power", "Power"], ["gearbox", "Gearbox"], ["weight", "Weight"], ["dimensions", "Dimensions"]];
  const DRIVE = { awd: "AWD", rwd: "RWD", fwd: "FWD" };
  const PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>';
  const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  const CHEV = '<svg class="rx-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
  const FLAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4h11l-1.5 4L16 12H5"/></svg>';
  const COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5V18a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18v-5.5"/></svg>';
  const LINK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
  const USER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
  const OUT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H3"/></svg>';
  const CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  const STAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>';
  const GLOBE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.8 3.5 5.8 3.5 9s-1 6.2-3.5 9c-2.5-2.8-3.5-5.8-3.5-9s1-6.2 3.5-9z"/></svg>';
  const CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';

  // ---------- session ----------
  // One session for the whole site (admin, sign-up, the athlete's page), renewed by one page at a time.
  // Two copies of the same session would make the server think a key was stolen and sign the person out.
  const SKEY = "rnx_sess";
  const S = {
    get(){ try {
      let s = JSON.parse(localStorage.getItem(SKEY) || "null");
      if (!s){ // older copies: keep the most recent one only
        s = ["rnx_user_sess", "rnx_admin_sess"].map(k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ return null; } }).filter(Boolean).sort((a, b) => b.expires_at - a.expires_at)[0] || null;
        if (s) localStorage.setItem(SKEY, JSON.stringify(s));
      }
      localStorage.removeItem("rnx_user_sess"); localStorage.removeItem("rnx_admin_sess");
      return s;
    } catch(e){ return null; } },
    set(v){ try { v ? localStorage.setItem(SKEY, JSON.stringify(v)) : localStorage.removeItem(SKEY); } catch(e){} }
  };
  let refreshing = null;
  async function token(){
    const s = S.get(); if (!s) return null;
    if (s.expires_at - 60 > Date.now()/1000) return s.access_token;
    if (!refreshing) refreshing = (async () => {
      const run = async () => {
        const cur = S.get(); if (!cur) return null;
        if (cur.expires_at - 60 > Date.now()/1000) return cur.access_token; // another tab already renewed it
        let r; try { r = await fetch(`${C.url}/auth/v1/token?grant_type=refresh_token`, { method:"POST", headers:{ apikey:C.key, "Content-Type":"application/json" }, body: JSON.stringify({ refresh_token: cur.refresh_token }) }); } catch(e){ return null; } // offline: stay signed in
        if (!r.ok){ const again = S.get(); if (again && again.refresh_token !== cur.refresh_token) return again.access_token; if (r.status === 400 || r.status === 401 || r.status === 403) S.set(null); return null; }
        const j = await r.json(); const n = { access_token:j.access_token, refresh_token:j.refresh_token, expires_at: Date.now()/1000 + j.expires_in }; S.set(n); return n.access_token;
      };
      try { return navigator.locks ? await navigator.locks.request("rnx-refresh", run) : await run(); } finally { setTimeout(() => { refreshing = null; }, 0); }
    })();
    return refreshing;
  }
  async function api(path, opt = {}) {
    const t = await token();
    // never write anonymously: the database would ignore it and the page would wrongly say "saved"
    if (!t && opt.method && opt.method !== "GET") throw new Error("You've been signed out. Sign in again, then redo this change.");
    const r = await fetch(`${C.url}/rest/v1/${path}`, { ...opt, headers: { apikey: C.key, Authorization: `Bearer ${t || C.key}`, "Content-Type": "application/json", Prefer: "return=representation", ...(opt.headers || {}) } });
    if (!r.ok) { let m = r.status + ""; try { const j = await r.json(); m = j.message || j.hint || m; } catch (e) {} throw new Error(m); }
    const txt = await r.text(); return txt ? JSON.parse(txt) : null;
  }
  const ins = (t, row) => api(t, { method: "POST", body: JSON.stringify(row) });
  const upd = async (t, id, row) => { const r = await api(`${t}?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(row) }); if (Array.isArray(r) && !r.length) throw new Error("Nothing was changed. Reload the page and try again."); return r; };
  async function upload(blob, path) {
    const t = await token();
    const r = await fetch(`${C.url}/storage/v1/object/media/${path}`, { method: "POST", headers: { apikey: C.key, Authorization: `Bearer ${t}`, "Content-Type": blob.type || "image/jpeg" }, body: blob });
    if (!r.ok) { let m = ""; try { m = (await r.json()).message || ""; } catch (e) {} throw new Error(`upload failed (${r.status}${m ? ": " + m : ""})`); }
    return `${C.url}/storage/v1/object/public/media/${path}`;
  }
  // resize a picture (square for the profile photo, keep the shape for car photos)
  async function picture(file, square, max) {
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); });
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (square) { const s = Math.min(sw, sh); sx = (sw - s) / 2; sy = (sh - s) / 2; sw = sh = s; }
    const k = Math.min(1, max / Math.max(sw, sh)), cv = document.createElement("canvas");
    cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
    cv.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    return await new Promise(r => cv.toBlob(r, "image/jpeg", .88));
  }
  // the file input stays in the page while the picker is open (iPhone Safari drops it otherwise)
  const pickFile = () => new Promise(res => {
    const i = document.createElement("input"); i.type = "file"; i.accept = "image/*";
    i.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(i);
    let done = false; const fin = f => { if (done) return; done = true; res(f); setTimeout(() => i.remove(), 1000); };
    i.addEventListener("change", () => fin(i.files[0] || null));
    i.addEventListener("cancel", () => fin(null));
    i.click();
  });
  // resize when the browser can read the picture; otherwise send it as it is
  const safePicture = async (f, sq, max) => { try { return await picture(f, sq, max); } catch (e) { return f; } };
  async function save(fn, msg) {
    busy(true);
    try { await fn(); busy(false, msg || "Saved"); setTimeout(() => location.reload(), 500); return true; }
    catch (e) { busy(false); alert("Couldn't save: " + e.message); return false; }
  }

  // ---------- styles (prefixed so they never touch the page's own) ----------
  const CSS = `
  body.rx-view .rx-only{display:none!important}
  .rx-top{position:absolute;top:18px;right:18px;z-index:4;display:flex;align-items:center;gap:2px;padding:3px;border-radius:999px;background:rgba(10,11,14,.55);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);box-shadow:0 6px 20px rgba(0,0,0,.28)}
  .rx-mode{display:flex;gap:2px}
  .rx-mode button{height:30px;padding:0 12px;border:0;border-radius:999px;background:none;color:rgba(244,244,242,.72);display:inline-flex;align-items:center;gap:6px;font:600 13px Barlow,system-ui,sans-serif;letter-spacing:.01em;cursor:pointer;white-space:nowrap;transition:background .15s,color .15s}
  .rx-mode button svg{width:14px;height:14px;flex:none}
  .rx-mode button:hover{color:#fff}
  .rx-mode button[aria-checked="true"]{background:rgba(255,255,255,.94);color:#0d0e11}
  .rx-mode button[data-m="edit"][aria-checked="true"] svg{color:#FF5A1F}
  .rx-sep{width:1px;height:18px;background:rgba(255,255,255,.16);margin:0 3px 0 4px}
  .rx-mode button:focus-visible,.rx-av-b:focus-visible,.rx-edit-b:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
  body.rx-edit:not(.rx-view) .lang-m{display:none}
  /* fan view: the same switch stays in the same place (tap Edit to come back); the language choice sits under it, as fans see it */
  .rx-pow{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;margin:8px 0 2px;font:600 10.5px Barlow,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:rgba(244,244,242,.68)}
  .rx-pow .rx-brand{font:800 italic 16px 'Barlow Condensed',sans-serif;letter-spacing:-.2px;text-transform:none;color:#f4f4f2}
  .rx-brand .x{background:linear-gradient(90deg,#FF5A1F 50%,#f4f4f2 50%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;padding-right:1px}
  .rx-status{display:inline-flex;align-items:center;gap:6px;height:22px;padding:0 9px;border-radius:999px;border:1px solid rgba(242,178,15,.4);background:rgba(13,14,17,.5);color:#f2b20f;font:600 11.5px Barlow,system-ui,sans-serif;letter-spacing:.04em;text-transform:none}
  .rx-status i{width:6px;height:6px;border-radius:50%;background:currentColor}
  @media (max-width:620px){.rx-top{top:12px;right:12px}}
  @media (max-width:360px){.rx-mode button svg{display:none}.rx-mode button{padding:0 10px}}
  .rx-av-b{width:30px;height:30px;padding:0;border-radius:50%;border:1.5px solid transparent;background:none;cursor:pointer;overflow:hidden;flex:none;transition:border-color .15s}
  .rx-av-b[aria-expanded="true"],.rx-av-b:hover{border-color:#FF5A1F}
  .rx-av{display:flex;width:100%;height:100%;border-radius:50%;background:#22242b center/cover no-repeat;align-items:center;justify-content:center;font:700 14px Barlow,system-ui,sans-serif;color:#cfd0d4}
  .rx-av.lg{width:46px;height:46px;flex:none;font-size:16px}
  .rx-exit{display:none;position:fixed;left:50%;bottom:calc(62px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:900;align-items:center;gap:8px;height:42px;padding:0 16px;border-radius:999px;border:1px solid #3b3e47;background:rgba(17,18,22,.9);backdrop-filter:blur(10px);color:#a9abb2;font:500 14px Barlow,system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.5);white-space:nowrap}
  .rx-exit b{color:#FF5A1F;font-weight:700}
  .rx-exit svg{width:17px;height:17px}
  body.rx-view .rx-exit{display:flex;bottom:calc(14px + env(safe-area-inset-bottom));animation:rxExitIn .35s cubic-bezier(.2,.8,.2,1)}
  .rx-exit i{width:1px;height:16px;background:#3b3e47}
  @keyframes rxExitIn{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}
  body.rx-tour-on .rx-exit{display:none!important}
  @media (prefers-reduced-motion:reduce){body.rx-view .rx-exit{animation:none}}
  .rx-edit-b{position:relative;z-index:6;margin-left:auto;display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px 0 10px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(10,11,14,.5);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#f4f4f2;font:600 13px Barlow,system-ui,sans-serif;letter-spacing:.01em;text-transform:none;cursor:pointer;white-space:nowrap;flex:none;transition:background .15s,border-color .15s}
  .rx-edit-b svg{width:14px;height:14px;color:#FF5A1F}
  .rx-edit-b:hover{background:rgba(10,11,14,.75);border-color:rgba(255,255,255,.3)}
  /* Edit profile: a small round orange pencil in the photo's bottom-right corner (also in the account menu) */
  .rx-edit-b.rx-corner{position:absolute;right:16px;bottom:16px;top:auto;margin:0;z-index:4;width:42px;height:42px;padding:0;justify-content:center;border-radius:50%;border:1px solid rgba(255,90,31,.55);background:rgba(255,90,31,.16);box-shadow:0 6px 18px rgba(0,0,0,.35)}
  .rx-edit-b.rx-corner svg{width:18px;height:18px;color:#FF7A45}
  .rx-edit-b.rx-corner:hover{background:rgba(255,90,31,.28);border-color:#FF5A1F}
  @media (max-width:620px){.rx-edit-b.rx-corner{right:12px;bottom:12px;width:40px;height:40px}}
  .rx-edit-b.rx-alone{margin:0 0 10px}
  .rx-menu .rx-mlb .rx-mlcur{margin-left:auto;color:#8e919b;font-size:14px}
  .rx-mlist{display:grid;gap:2px;margin:2px 0 4px 30px}
  .rx-mlist[hidden]{display:none}
  .rx-menu .rx-mlist button{padding:9px 10px;gap:10px}
  .rx-mlist .rx-fl{font-size:18px;line-height:1}
  .rx-mlist .rx-ck{margin-left:auto;width:16px;height:16px}
  .rx-mlist [aria-checked="true"]{background:#202228;font-weight:600}
  .rx-mlist [aria-checked="true"] .rx-ck::after{content:"";display:block;width:5px;height:10px;margin:1px 0 0 5px;border:solid #FF7A45;border-width:0 2px 2px 0;transform:rotate(45deg)}
  .rx-mlang{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 10px}
  .rx-mlang span{display:flex;align-items:center;gap:12px;color:#f4f4f2}
  .rx-mlang svg{width:18px;height:18px;color:#a9abb2;flex:none}
  .rx-mlang .rx-lseg{display:flex;padding:3px;border-radius:999px;background:#0d0e11;border:1px solid #2a2c33}
  .rx-menu .rx-mlang .rx-lseg button{width:auto;padding:5px 11px;border-radius:999px;font:700 12px Barlow;letter-spacing:.08em;color:#8e919b}
  .rx-menu .rx-mlang .rx-lseg button[aria-pressed="true"]{background:#f4f4f2;color:#0d0e11}
  .rx-share{margin:14px 0 0;display:flex;align-items:center;gap:12px;padding:12px 12px 12px 14px;border-radius:18px;background:#14151a;border:1px solid #2a2c33;font-family:Barlow,system-ui,sans-serif;color:#f4f4f2}
  .rx-share-i{width:38px;height:38px;flex:none;border-radius:12px;background:rgba(255,90,31,.12);color:#FF5A1F;display:grid;place-items:center} .rx-share-i svg{width:19px;height:19px}
  .rx-share-t{flex:1;min-width:0;display:grid} .rx-share-t b{font-size:15px;font-weight:600} .rx-share-t small{font-size:13.5px;color:#a9abb2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rx-share .rx-b{flex:none} .rx-share .rx-b svg{width:16px;height:16px}
  .rx-share .rx-b.done{background:#1f3a2a;border-color:#2f6b45;color:#7be29a}
  .rx-share-b{width:38px;padding:0;justify-content:center}
  @media (max-width:380px){.rx-share #rx-copy span{display:none}.rx-share #rx-copy{width:38px;padding:0;justify-content:center}}
  .rx-season{margin:18px 0 8px;border-radius:18px;background:#14151a;border:1px solid #2a2c33;overflow:hidden;font-family:Barlow,system-ui,sans-serif;color:#f4f4f2}
  .rx-season-h{display:flex;align-items:center;gap:12px;padding:16px}
  .rx-season-h > div{flex:1;display:grid}
  .rx-season-h b{font:700 19px 'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.03em}
  .rx-season-h span{font-size:13.5px;color:#8e919b}
  .rx-season-h .rx-b svg{width:16px;height:16px}
  .rx-rows{border-top:1px solid #23252b}
  .rx-row{display:grid;grid-template-columns:64px 1fr auto 18px;gap:12px;align-items:center;width:100%;padding:12px 16px;border:0;border-bottom:1px solid #23252b;background:none;color:inherit;cursor:pointer;text-align:left;position:relative;font:inherit}
  .rx-row:last-child{border-bottom:0}
  .rx-row::before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:3px;border-radius:0 3px 3px 0;background:var(--c)}
  .rx-row:hover{background:#181a20}
  .rx-row-lg{height:32px;width:64px;min-width:0;overflow:hidden;display:flex;align-items:center;justify-content:center}
  .rx-row-lg img{max-width:60px;max-height:32px;object-fit:contain}
  .rx-lgt{display:block;max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 13px 'Barlow Condensed';color:#a9abb2;border:1px solid #3b3e47;border-radius:7px;padding:4px 6px;box-sizing:border-box}
  .rx-row-t{display:grid;min-width:0}
  .rx-row-t b{font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rx-row-t small{font-size:13.5px;color:#a9abb2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rx-row-t small.warn{color:#f2b20f}
  .rx-row-y{font:700 14px 'Barlow Condensed';color:#7d808a}
  .rx-chev{width:18px;height:18px;color:#5d6069}
  .rx-menu{position:absolute;z-index:960;width:min(300px,calc(100vw - 28px));background:#17181d;border:1px solid #33363d;border-radius:16px;padding:6px;font:15px Barlow,system-ui,sans-serif;color:#f4f4f2;box-shadow:0 20px 50px rgba(0,0,0,.55)}
  .rx-menu-h{display:flex;align-items:center;gap:12px;padding:10px 10px 12px}
  .rx-menu-h > div{display:grid;min-width:0}
  .rx-menu-h b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rx-menu-h small{color:#7d808a;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rx-menu button{display:flex;align-items:center;gap:12px;width:100%;padding:11px 10px;border:0;background:none;color:inherit;border-radius:10px;cursor:pointer;text-align:left;font:inherit}
  .rx-menu button svg{width:18px;height:18px;color:#a9abb2;flex:none}
  .rx-menu button:hover,.rx-menu button:focus-visible{background:#202228;outline:none}
  .rx-menu .rx-out,.rx-menu .rx-out svg{color:#ef5a52}
  .rx-menu hr{border:0;border-top:1px solid #2a2c33;margin:6px 4px}
  .rx-menu-l{font:700 11px Barlow;letter-spacing:.12em;text-transform:uppercase;color:#7d808a;padding:8px 10px 4px}
  .rx-season + .rx-season{margin-top:10px}
  .rx-row-d{font:700 15px 'Barlow Condensed';color:#f4f4f2;display:grid;line-height:1.1}
  .rx-row-d small{font-size:12px;color:#7d808a}
  .rx-prow{display:flex;align-items:center;border-bottom:1px solid #23252b}
  .rx-prow:last-child{border-bottom:0}
  .rx-prow-main{flex:1;min-width:0;display:grid;grid-template-columns:96px 1fr;gap:12px;align-items:center;padding:12px 6px 12px 16px;border:0;background:none;color:inherit;cursor:pointer;text-align:left;font:inherit}
  .rx-prow-main:hover{background:#181a20}
  .rx-plogo{height:40px;border-radius:8px;background:#0b0c0f;display:flex;align-items:center;justify-content:center;padding:6px}
  .rx-plogo img{max-width:100%;max-height:28px;object-fit:contain}
  .rx-ord{display:grid;gap:2px;padding:0 12px 0 4px}
  .rx-ord button{width:30px;height:22px;border:1px solid #33363d;border-radius:6px;background:#17181d;color:#a9abb2;font-size:9px;cursor:pointer}
  .rx-ord button:disabled{opacity:.3;cursor:default}
  .rx-seg.rx-seg-wrap{flex-wrap:wrap} .rx-seg.rx-seg-wrap button{flex:1 1 30%}
  .rx-sheet [hidden]{display:none !important}
  .rx-seg.rx-cls{display:grid;grid-template-columns:repeat(auto-fit,minmax(62px,1fr));gap:3px;padding:3px}
  .rx-seg.rx-cls button{height:36px;font-size:14px;padding:0 6px;white-space:nowrap}
  .rx-clsh{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 0 6px} .rx-sheet .rx-clsh label.rx-f{margin:0} .rx-clsh small{font-size:12px;color:#8e919b;text-align:right}
  .rx-full{display:flex;align-items:center;gap:12px;width:100%;padding:14px;border-radius:14px;border:1px solid #3b3e47;background:#15161b;color:#f4f4f2;cursor:pointer;text-align:left;font:inherit}
  .rx-full span{flex:1;display:grid} .rx-full b{font-size:16px} .rx-full small{color:#8e919b;font-size:13.5px}
  .rx-tog{width:46px;height:28px;border-radius:999px;background:#3b3e47;position:relative;flex:none;transition:background .15s}
  .rx-tog::after{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .15s}
  .rx-full[aria-checked="true"] .rx-tog{background:#FF5A1F} .rx-full[aria-checked="true"] .rx-tog::after{transform:translateX(18px)}
  .rx-rds{display:grid;border:1px solid #2a2c33;border-radius:14px;overflow:hidden}
  .rx-rd{display:grid;grid-template-columns:24px 92px 1fr;gap:12px;align-items:center;padding:12px 14px;border:0;border-bottom:1px solid #23252b;background:#14151a;color:#f4f4f2;cursor:pointer;text-align:left;font:inherit}
  .rx-rd:last-child{border-bottom:0}
  .rx-rd i{width:22px;height:22px;border-radius:6px;border:2px solid #50545e;display:flex;align-items:center;justify-content:center}
  .rx-rd[aria-checked="true"] i{background:#FF5A1F;border-color:#FF5A1F}
  .rx-rd[aria-checked="true"] i::after{content:"✓";color:#fff;font-size:13px;font-weight:700;font-style:normal}
  .rx-rd[aria-checked="false"] .rx-rd-t,.rx-rd[aria-checked="false"] .rx-rd-d{opacity:.45}
  .rx-rd-d{font:700 15px 'Barlow Condensed'}
  .rx-rd.off{cursor:default;background:#111216} .rx-rd.off i{border-style:dashed;opacity:.5} .rx-rd.off .rx-rd-t b,.rx-rd.off .rx-rd-d{opacity:.45}
  .rx-rd-x{color:#ff6b5b !important;font-weight:600}
  .rx-rd-t{display:grid;min-width:0} .rx-rd-t b{font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .rx-rd-t small{color:#8e919b;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rx-phrow{display:flex;align-items:center;gap:14px}
  #rx-phw .rxt,#rx-lgw .rxt{aspect-ratio:5/6;width:120px} #rx-phw .rxt.rxt-st,#rx-lgw .rxt.rxt-st{aspect-ratio:auto}
  .rx-phbtns{display:grid;gap:8px;width:150px} .rx-phbtns .rx-b{width:100%;justify-content:center}
  .rx-lgrow{display:grid;grid-template-columns:auto 1fr;column-gap:14px;row-gap:6px;align-items:center}
  .rx-lgrow .rx-lgbox{grid-column:1;grid-row:1}
  .rx-lgrow .rx-phbtns{grid-column:2;grid-row:1;justify-self:start}
  .rx-lgrow .rx-lgx{grid-column:1;grid-row:2;justify-self:center}
  .rx-noph{display:flex;align-items:center;justify-content:center;color:#7d808a} .rx-noph svg{width:24px;height:24px}
  .rx-grp2{font:700 12px Barlow;letter-spacing:.12em;text-transform:uppercase;color:#7d808a;margin-bottom:-6px}
  .rx-ph{width:100%;aspect-ratio:16/10;border-radius:16px;border:1.5px dashed #3b3e47;background:#15161b center/cover no-repeat;cursor:pointer;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;padding:0;color:#f4f4f2}
  .rx-ph[style*="background-image"]{border-style:solid}
  .rx-ph-empty{display:grid;gap:6px;justify-items:center;color:#a9abb2;font:14px Barlow,system-ui,sans-serif} .rx-ph-empty svg{width:28px;height:28px;color:#FF5A1F} .rx-ph-empty b{color:#f4f4f2;font-size:16px} .rx-ph-empty small{font-size:13px}
  .rx-ph-chg{position:absolute;right:10px;bottom:10px;display:flex;gap:6px;align-items:center;background:rgba(11,12,15,.75);border-radius:999px;padding:7px 12px;font:600 13.5px Barlow,system-ui,sans-serif} .rx-ph-chg svg{width:15px;height:15px}
  .rx-b{height:38px;padding:0 14px;border-radius:999px;border:1px solid #3b3e47;background:#1b1c22;color:#f4f4f2;font:600 14px Barlow,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:6px;text-decoration:none}
  .rx-b:hover{border-color:#50545e}
  .rx-b.pri{background:#FF5A1F;border-color:#FF5A1F;color:#fff}
  .rx-b.bad{color:#e8352f}
  .rx-b:disabled{opacity:.45;cursor:not-allowed}
  .rx-photo-ph{width:100%;border-radius:inherit;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;border:2px dashed #3b3e47;color:#a9abb2;font:600 14px Barlow,system-ui,sans-serif;background:#15161b;cursor:pointer}
  .rx-photo-ph svg{width:26px;height:26px}
  /* sheets: the house style (see DESIGN.md) */
  .rx-scrim{position:fixed;inset:0;background:rgba(5,6,8,.62);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);z-index:950;opacity:0;pointer-events:none;transition:opacity .28s ease}
  html.kb-open .rx-sheet{bottom:var(--kb,0px);max-height:calc(var(--vvh,100dvh) - 8px);border-radius:16px 16px 0 0}
  /* keyboard up: the sheet gives all its room to what you're typing */
  html.kb-open .rx-grab,html.kb-open .rx-sh-h small{display:none}
  html.kb-open .rx-sh-h{padding:10px 16px;align-items:center}
  html.kb-open .rx-sh-h b{margin:0;font-size:17px}
  html.kb-open .rx-sh-h .rx-x{width:32px;height:32px}
  html.kb-open .rx-sh-f{display:none}
  html.kb-open .rx-sh-b{padding:12px 16px 16px;gap:12px}
  .rx-sheet{position:fixed;left:0;right:0;bottom:0;margin:0 auto;max-width:560px;max-height:92vh;max-height:92dvh;z-index:951;background:#16181d;color:#f2f2ef;border:1px solid #2c2f37;border-bottom:0;border-radius:22px 22px 0 0;display:flex;flex-direction:column;transform:translateY(105%);transition:transform .32s cubic-bezier(.2,.85,.25,1);font:16px/1.45 Barlow,system-ui,sans-serif;box-shadow:0 -18px 50px rgba(0,0,0,.5);visibility:hidden}
  body.rx-on .rx-scrim{opacity:1;pointer-events:auto}
  body.rx-on .rx-sheet{transform:none;visibility:visible}
  .rx-grab{display:block;width:40px;height:4px;border-radius:4px;background:#3a3d46;margin:10px auto 0;flex:none}
  @media (min-width:700px){
    .rx-sheet{top:50%;bottom:auto;border-bottom:1px solid #2c2f37;border-radius:22px;max-height:86vh;max-height:86dvh;transform:translateY(-46%) scale(.97);opacity:0;transition:transform .24s cubic-bezier(.2,.85,.25,1),opacity .2s ease,visibility 0s .24s;box-shadow:0 24px 70px rgba(0,0,0,.55)}
    body.rx-on .rx-sheet{transform:translateY(-50%);opacity:1;transition:transform .24s cubic-bezier(.2,.85,.25,1),opacity .2s ease}
    .rx-grab{display:none}
  }
  @media (prefers-reduced-motion:reduce){.rx-sheet,.rx-scrim{transition:opacity .15s ease !important}.rx-sheet{transform:none !important}@media (min-width:700px){.rx-sheet{transform:translateY(-50%) !important}}}
  .rx-sh-h,.rx-sh-f{flex:none}
  .rx-sh-h{display:flex;align-items:flex-start;gap:12px;padding:14px 20px 14px;border-bottom:1px solid #24262d}
  .rx-sh-h > div{flex:1;min-width:0}
  .rx-sh-h small{display:block;font:700 12px/1 'Barlow Condensed',sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#FF5A1F}
  .rx-sh-h b{display:block;margin-top:6px;font:700 24px/1.1 'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.01em}
  .rx-x{flex:none;width:36px;height:36px;border-radius:50%;border:1px solid #2f323a;background:#1f2228;color:#9a9ca3;cursor:pointer;display:grid;place-items:center;transition:background .15s,color .15s}
  .rx-x:hover{background:#2a2d34;color:#f2f2ef}
  .rx-x svg{width:16px;height:16px}
  body.rx-on{overflow:hidden}
  .rx-sh-b{grid-auto-rows:max-content;flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:18px 20px;display:grid;gap:16px;align-content:start}
  .rx-sh-f{display:flex;gap:10px;padding:14px 20px calc(14px + env(safe-area-inset-bottom));border-top:1px solid #24262d}
  .rx-sh-f .rx-b{flex:1;justify-content:center;height:48px;border-radius:14px;font-size:15px}
  .rx-sh-f .rx-b.bad{flex:none}
  .rx-sheet label.rx-f{display:block;font-size:14px;font-weight:600;color:#e9e9e6;margin:0 0 6px}
  .rx-sheet .rx-help{font-size:13px;color:#8e919b;margin-top:5px}
  .rx-sheet .rx-sug{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border:1px solid #2a2d35;border-radius:14px;background:#1d2026;cursor:pointer}
  .rx-sheet .rx-sug input{width:20px;height:20px;min-height:0;margin:2px 0 0;flex:none;accent-color:#FF5A1F} .rx-sheet .rx-sug span{display:grid;gap:3px} .rx-sheet .rx-sug b{font-size:15px;font-weight:600;color:#f2f2ef} .rx-sheet .rx-sug small{font-size:13px;color:#8e919b;line-height:1.4}
  .rx-sheet input:not([type=color]){width:100%;min-height:48px;padding:11px 14px;background:#0d0e11;border:1px solid #3b3e47;border-radius:12px;color:#f4f4f2;font:16px Barlow,system-ui,sans-serif;box-sizing:border-box}
  .rx-sheet input:focus,.rx-sheet button:focus-visible{outline:2px solid #FF5A1F;outline-offset:1px}
  .rx-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  /* custom events: one-box dates, place search, schedule by day */
  .rx-field{width:100%;min-height:52px;display:flex;align-items:center;gap:10px;padding:0 14px;background:#0d0e11;border:1px solid #3b3e47;border-radius:12px;color:#f4f4f2;font:600 16px Barlow,system-ui,sans-serif;text-align:left;cursor:pointer}
  .rx-field svg{color:#FF5A1F;flex:none}
  .rx-field.empty{color:#8a8d96;font-weight:500}
  .rx-field span{flex:1;min-width:0}
  .rx-field em{flex:none;font-style:normal;font-size:13px;font-weight:600;color:#c9cad0;background:#1d2026;border:1px solid #2c2f37;border-radius:999px;padding:3px 9px}
  .rx-field em:empty{display:none}
  .rx-field.open{border-color:#FF5A1F}
  .rx-cal{margin-top:8px;padding:12px;background:#121419;border:1px solid #262930;border-radius:16px;animation:rxCalIn .22s cubic-bezier(.2,.85,.25,1)}
  @keyframes rxCalIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
  .rx-cal-top{display:grid;gap:10px}
  .rx-cal-yr{display:flex;gap:4px;background:#0d0e11;border:1px solid #2c2f37;border-radius:11px;padding:3px}
  .rx-cal-yr button{flex:1;height:34px;border:0;border-radius:8px;background:none;color:#a9abb2;font:700 15px Barlow,system-ui,sans-serif;cursor:pointer}
  .rx-cal-yr button[aria-pressed="true"]{background:#2a2d35;color:#fff}
  .rx-cal-ms{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 0;scroll-behavior:smooth}
  .rx-cal-ms::-webkit-scrollbar{display:none}
  .rx-cal-ms button{flex:none;position:relative;min-width:50px;height:34px;padding:0 10px;border:1px solid #2c2f37;border-radius:999px;background:none;color:#c9cad0;font:600 14px Barlow,system-ui,sans-serif;cursor:pointer}
  .rx-cal-ms button[aria-pressed="true"]{background:#FF5A1F;border-color:#FF5A1F;color:#fff}
  .rx-cal-ms button.dot::after{content:"";position:absolute;top:4px;right:6px;width:5px;height:5px;border-radius:50%;background:#FF5A1F}
  .rx-cal-ms button.dot[aria-pressed="true"]::after{background:#fff}
  .rx-cal-h{display:flex;align-items:center;justify-content:space-between;margin:12px 0 6px}
  .rx-cal-h b{font:700 20px 'Barlow Condensed',Barlow,sans-serif;text-transform:uppercase;letter-spacing:.02em}
  .rx-cal-nav{width:40px;height:40px;border-radius:50%;border:1px solid #2c2f37;background:#1b1c22;color:#f4f4f2;display:grid;place-items:center;cursor:pointer}
  .rx-cal-nav svg{width:18px;height:18px}
  .rx-cal-g{display:grid;grid-template-columns:repeat(7,1fr);row-gap:4px}
  .rx-cal-g i{font:600 11px Barlow,system-ui,sans-serif;color:#6f727b;text-align:center;font-style:normal;padding:4px 0}
  .rx-cal-g button{height:42px;border:0;background:none;color:#e8e8e6;font:600 15px Barlow,system-ui,sans-serif;cursor:pointer;border-radius:12px;position:relative}
  .rx-cal-g button.t::after{content:"";position:absolute;left:50%;bottom:6px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:#FF5A1F}
  .rx-cal-g button.in{background:rgba(255,90,31,.16);border-radius:0}
  .rx-cal-g button.s,.rx-cal-g button.e{background:#FF5A1F;color:#fff}
  .rx-cal-g button.s{border-radius:12px 0 0 12px}.rx-cal-g button.e{border-radius:0 12px 12px 0}.rx-cal-g button.s.e{border-radius:12px}
  .rx-cal-g button.s.t::after,.rx-cal-g button.e.t::after{background:#fff}
  .rx-cal-hint{text-align:center;font-size:13px;color:#a9abb2;margin-top:8px}
  .rx-srch{position:relative}
  .rx-srch svg{position:absolute;left:14px;top:50%;margin-top:-9px;color:#8a8d96;pointer-events:none}
  .rx-sheet .rx-srch input{padding-left:42px}
  .rx-lres{margin-top:6px;background:#121419;border:1px solid #262930;border-radius:14px;overflow:hidden}
  .rx-lres button{width:100%;display:flex;align-items:center;gap:12px;padding:10px 12px;background:none;border:0;border-bottom:1px solid #1f2228;color:#f4f4f2;text-align:left;font:15px Barlow,system-ui,sans-serif;cursor:pointer}
  .rx-vfit{color:#FF8A5C;font-size:13px;font-weight:600;margin-left:-8px}
  .rx-lres button:hover,.rx-lres button:focus-visible{background:#1b1d23;outline:none}
  .rx-lres .rx-lres-own{color:#FF5A1F;font-weight:600;font-size:14px;padding:12px}
  .rx-lres-m{padding:12px;font-size:14px;color:#a9abb2;border-bottom:1px solid #1f2228}
  .rx-lres-c{padding:6px 12px;font-size:11px;color:#62656e}
  .rx-loc{display:flex;align-items:center;gap:12px;padding:10px 12px;background:#1d2026;border:1px solid #2a2d35;border-radius:14px}
  .rx-loc-i{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:rgba(255,90,31,.12);color:#FF5A1F}
  .rx-loc-t{flex:1;min-width:0;display:grid;gap:2px}
  .rx-loc-t b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rx-loc-t small{font-size:13px;color:#a9abb2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rx-sheet .rx-add-s{width:100%;height:48px;justify-content:center;border-radius:14px;border-style:dashed;margin-top:6px}
  .rx-sday{margin-top:12px;display:grid;gap:8px}
  .rx-sday-h{display:flex;align-items:center;justify-content:space-between}
  .rx-sday-h b{font:700 13px Barlow,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#c9cad0}
  .rx-sheet .rx-help.warn{color:#f2b20f}
  .rx-srow2{width:100%;display:flex;align-items:center;gap:12px;padding:12px 12px 12px 14px;background:#1d2026;border:1px solid #2a2d35;border-radius:14px;color:#f4f4f2;text-align:left;cursor:pointer;font:15px Barlow,system-ui,sans-serif}
  .rx-srow2 .tm{flex:none;min-width:58px;font-weight:700;font-variant-numeric:tabular-nums;display:grid;line-height:1.15}
  .rx-srow2 .tm small{font-size:12px;font-weight:500;color:#8e919b}
  .rx-srow2 .lb{flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rx-srow2 .rx-chev{width:18px;height:18px;color:#6f727b;flex:none}
  .rx-comp{margin-top:12px;display:grid;gap:12px;padding:14px;background:#121419;border:1px solid #FF5A1F;border-radius:16px;animation:rxCalIn .22s cubic-bezier(.2,.85,.25,1)}
  .rx-comp-t{font:700 12px Barlow,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#FF5A1F}
  .rx-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -2px;padding:0 2px}
  .rx-chips::-webkit-scrollbar{display:none}
  .rx-chips button{flex:none;min-width:62px;padding:7px 10px;border:1px solid #2c2f37;border-radius:12px;background:#0d0e11;color:#e8e8e6;font:700 14px Barlow,system-ui,sans-serif;display:grid;gap:1px;cursor:pointer}
  .rx-chips button small{font-size:11px;font-weight:600;color:#8e919b}
  .rx-chips button[aria-checked="true"]{background:#FF5A1F;border-color:#FF5A1F;color:#fff}
  .rx-chips button[aria-checked="true"] small{color:#ffe3d6}
  .rx-sheet .rx-cl{display:grid;gap:6px;min-width:0;font-size:13px;font-weight:600;color:#a9abb2}
  .rx-c2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
  .rx-sheet .rx-cl select{width:100%;min-width:0;min-height:48px;padding:0 12px;background:#0d0e11;border:1px solid #3b3e47;border-radius:12px;color:#f4f4f2;font:600 16px Barlow,system-ui,sans-serif;-webkit-appearance:none;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238a8d96' stroke-width='3' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center}
  .rx-comp-f{display:flex;align-items:center;gap:8px}
  .rx-comp-f .rx-b{height:42px;border-radius:12px;padding:0 16px}
  .rx-link.bad{color:#ff6b5e}
  .rx-vres{max-height:232px;overflow-y:auto}
  .rx-vres button[data-v]{padding:12px 14px;font-weight:600}
  .rx-mine{margin-top:12px}
  .rx-pcut{font:700 11px Barlow,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#7d808a;padding:10px 4px 2px;border-top:1px dashed #33363e;margin-top:4px}
  .rx-mine small{display:block;font:700 11px Barlow,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#7d808a;margin-bottom:6px}
  .rx-mine > div{display:flex;flex-wrap:wrap;gap:6px}
  .rx-mine button{display:inline-flex;align-items:center;gap:7px;max-width:100%;height:34px;padding:0 10px 0 3px;border:1px solid #2c2f37;border-radius:999px;background:#1b1c22;color:#e8e8e6;font:600 13px Barlow,system-ui,sans-serif;cursor:pointer}
  .rx-mine button img{width:38px;height:26px;border-radius:999px;object-fit:cover}
  .rx-mine button i{width:26px;height:26px;display:grid;place-items:center;color:#FF5A1F;font-style:normal}
  .rx-mine button i svg{width:15px;height:15px}
  .rx-mine button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rx-mycars{display:grid;gap:8px}
  .rx-mycars img,.rx-carc img{flex:none;width:56px;height:38px;border-radius:8px;object-fit:cover;background:#0d0e11}
  .rx-mycars .lic{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,90,31,.12);color:#FF5A1F}
  .rx-mycars .lb{display:grid;gap:1px}.rx-mycars .lb small{font-size:12.5px;font-weight:500;color:#8e919b}
  .rx-mycars .rx-plus{flex:none;color:#FF5A1F;display:grid}
  .rx-carc small .rx-link{font-size:13px}
  .rx-lrow .lic{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,90,31,.12);color:#FF5A1F}
  .rx-lrow .lb{display:grid;gap:1px}.rx-lrow .lb small{font-size:12.5px;font-weight:500;color:#8e919b;overflow:hidden;text-overflow:ellipsis}
  .rx-lrow + .rx-lrow{margin-top:8px}
  .rx-chips-t button{min-width:0;padding:9px 12px;display:block}
  .rx-cust{display:inline-flex;align-items:center;gap:6px;vertical-align:middle;margin:-4px 0 -2px 8px;padding:0 11px 0 9px;min-height:28px;border-radius:999px;border:1px solid rgba(255,90,31,.45);background:rgba(255,90,31,.1);color:#FF7A45;font:600 12.5px Barlow,system-ui,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer;transition:background .15s,border-color .15s}
  .rx-cust:hover{background:rgba(255,90,31,.18);border-color:#FF5A1F}
  .rx-cust svg{width:14px;height:14px;flex:none}
  .rx-cust:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
  /* Next event card: a small corner tab joined to the share corner (same shape) */
  .rx-cust-cd{position:absolute;top:-1px;right:36px;margin:0;z-index:2;width:38px;height:32px;min-height:0;padding:0 0 1px;justify-content:center;border-radius:0 0 0 12px;border:1px solid var(--line,#26282e);border-right:0;background:linear-gradient(225deg,rgba(255,90,31,.12),rgba(255,90,31,.04));color:#FF7A45}
  .rx-cust-cd span{display:none}
  .rx-cust-cd svg{width:14px;height:14px}
  .rx-cust-cd:hover{background:linear-gradient(225deg,rgba(255,90,31,.22),rgba(255,90,31,.08));border-color:#3a3d45}
  .countdown:has(.rx-cust-cd) .cd-share{border-bottom-left-radius:0}
  /* Customize sheet: compact rows, like the Schedule popup */
  .rx-cu-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:4px}
  .rx-cu-h .rx-f{margin:0}
  .rx-cu-add{display:inline-flex;align-items:center;gap:4px;border:0;background:none;padding:4px 2px;color:#FF7A45;font:600 13px Barlow,system-ui,sans-serif;cursor:pointer}
  .rx-cu-add:hover{color:#FF5A1F} .rx-cu-add svg{width:14px;height:14px}
  .rx-cu .rx-sday{margin-top:10px;gap:0}
  .rx-cu .rx-sday-h b{font:700 13px 'Barlow Condensed',Barlow,sans-serif;letter-spacing:.08em;color:#8e919b}
  .rx-cu .rx-srow2{display:grid;grid-template-columns:60px 1fr auto;gap:10px;align-items:center;min-height:38px;padding:6px 0;background:none;border:0;border-bottom:1px solid #26282e;border-radius:0;font-size:14.5px}
  .rx-cu .rx-srow2 .tm{min-width:0;font-weight:600;display:block}
  .rx-cu .rx-srow2 .lb{font-weight:500}
  .rx-cu .rx-srow2 .lb small{display:inline;margin:0 0 0 6px;font-size:11.5px;font-weight:600;color:#FF7A45}
  .rx-cu .rx-cu-off .lb small{color:#8e919b}
  .rx-cu .rx-srow2 .rx-chev{width:16px;height:16px}
  .rx-cu .rx-cu-eye{width:30px;height:30px;margin:-4px -4px -4px 0} .rx-cu .rx-cu-eye svg{width:16px;height:16px}
  .rx-cu .rx-lrow{grid-template-columns:24px 1fr auto}
  .rx-cu .rx-lrow + .rx-lrow{margin-top:0}
  .rx-cu .rx-lrow .lic{width:24px;height:24px} .rx-cu .rx-lrow .lic svg{width:13px;height:13px}
  .rx-cu .rx-lrow .lb{display:flex;align-items:baseline;gap:8px;min-width:0}
  .rx-cu .rx-lrow .lb small{margin:0;color:#8e919b;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rx-cu .rx-comp{margin-top:10px}
  .rx-cust-c{position:absolute;right:-1px;bottom:-1px;margin:0;z-index:2;width:38px;min-height:0;height:32px;padding:0;justify-content:center;border-radius:12px 0 10px 0}
  .rx-cust-c span{display:none}
  .rx-cust-c svg{width:15px;height:15px}
  body.rx-edit:not(.rx-view) .ev.ev2 .ev-actions{padding-right:34px}
  .rx-rep{display:block;margin:10px 0 0;padding:4px 0;border:0;background:none;color:#FF7A45;font:600 12px Barlow,system-ui,sans-serif;cursor:pointer;opacity:.85}
  .rx-rep:hover{opacity:1;text-decoration:underline;text-underline-offset:3px}
  .rx-rep.is-done{cursor:default;color:#8e919b;text-decoration:none}
  #tt-body .rx-rep{margin-top:14px}
  .rx-lt{font-weight:500;color:#8e919b;text-transform:none;letter-spacing:0}
  .rx-cu-off{cursor:default}
  .rx-cu-off .lb small,.rx-srow2 .lb small{display:block;font-size:12px;font-weight:500;color:#8e919b;margin-top:1px}
  .rx-cu-off.is-hid .tm,.rx-cu-off.is-hid .lb{opacity:.45}
  .rx-cu-off.is-hid .lb{text-decoration:line-through;text-decoration-color:rgba(255,255,255,.35)}
  .rx-cu-eye{flex:none;display:grid;place-items:center;width:36px;height:36px;margin:-6px -4px -6px 0;border:0;border-radius:10px;background:none;color:#a9abb2;cursor:pointer}
  .rx-cu-eye:hover{background:#262931;color:#fff} .rx-cu-eye svg{width:18px;height:18px}
  .rx-cu-eye[aria-pressed="true"]{color:#FF7A45}
  .rx-clash{display:inline-flex;align-items:center;vertical-align:middle;margin:-4px 0 -2px 8px;padding:3px 10px;min-height:26px;border-radius:999px;border:1px solid #f2b20f;background:rgba(242,178,15,.12);color:#f2b20f;font:600 12px Barlow,system-ui,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer}
.rx-clashnote{display:block;width:100%;margin-top:12px;padding:12px 14px;border-radius:12px;border:1px solid rgba(242,178,15,.45);background:rgba(242,178,15,.08);color:#f2b20f;font:600 14px Barlow,system-ui,sans-serif;text-align:left;cursor:pointer}
.rx-cal-f{display:flex;gap:8px;justify-content:flex-end;margin-top:12px} .rx-cal-f .rx-b{min-height:44px} .rx-cal-f .rx-b[disabled]{opacity:.45;cursor:default}
.rx-evpen{display:inline-grid;place-items:center;vertical-align:middle;width:30px;height:30px;margin:-6px 0 -4px 2px;padding:0;border:0;border-radius:50%;background:none;color:#FF5A1F;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .rx-evpen svg{width:16px;height:16px}
  .rx-evpen:hover,.rx-evpen:focus-visible{background:rgba(255,90,31,.14)}
  @keyframes rxShake{0%,100%{translate:0}25%{translate:-5px 0}75%{translate:5px 0}}
  .rx-shake{animation:rxShake .28s ease;border-color:#ff6b5e !important}
  .rx-seg{display:flex;background:#0d0e11;border:1px solid #3b3e47;border-radius:12px;padding:4px;gap:4px}
  .rx-seg button{flex:1;height:40px;border:0;border-radius:9px;background:none;color:#a9abb2;font:700 15px Barlow,system-ui,sans-serif;cursor:pointer}
  .rx-seg button[aria-checked="true"]{background:#FF5A1F;color:#fff}
  .rx-sw{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
  .rx-sw button{width:38px;height:38px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0}
  .rx-sw button[aria-checked="true"]{border-color:#f4f4f2;transform:scale(1.08)}
  .rx-sw label{width:38px;height:38px;border-radius:50%;border:2px dashed #3b3e47;overflow:hidden;cursor:pointer;display:block}
  .rx-sw input{opacity:0;width:100%;height:100%;border:0;padding:0;cursor:pointer}
  .rx-pick{display:grid;grid-template-columns:64px 1fr;gap:12px;align-items:center;width:100%;padding:12px;border-radius:14px;background:#15161b;border:1px solid #2a2c33;color:#f4f4f2;cursor:pointer;text-align:left;font:600 15px Barlow,system-ui,sans-serif}
  .rx-pick:hover{border-color:#3b3e47}
  .rx-pick small{display:block;color:#7d808a;font-weight:500}
  .rx-lg{height:36px;max-width:76px;min-width:0;overflow:hidden;display:flex;align-items:center;justify-content:center}
  .rx-lg img{max-width:64px;max-height:36px;object-fit:contain}
  .rx-lg span{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 13px 'Barlow Condensed';color:#a9abb2;border:1px solid #3b3e47;border-radius:8px;padding:5px 7px;box-sizing:border-box}
  .rx-grp{font:700 12px Barlow;letter-spacing:.12em;text-transform:uppercase;color:#7d808a;margin:6px 0 0}
  .rx-vp{position:relative}
  .rx-vl{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:5;background:#1b1c22;border:1px solid #3b3e47;border-radius:12px;padding:6px;max-height:240px;overflow:auto;box-shadow:0 12px 30px rgba(0,0,0,.45)}
  .rx-vl button{display:block;width:100%;text-align:left;padding:10px 12px;border:0;border-radius:8px;background:none;color:#f4f4f2;cursor:pointer;font:15px Barlow,system-ui,sans-serif}
  .rx-vl button:hover{background:#15161b}
  .rx-vl small{color:#7d808a}
  .rx-vchip{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#0d0e11;border:1px solid #3b3e47;border-radius:12px}
  .rx-vchip b{flex:1}
  .rx-carph{display:flex;align-items:center;gap:12px}
  .rx-carph img{width:120px;height:68px;object-fit:cover;border-radius:10px;border:1px solid #3b3e47}
  .rx-carph .rx-none{width:120px;height:68px;border-radius:10px;border:1.5px dashed #3b3e47;display:flex;align-items:center;justify-content:center;color:#7d808a;font-size:13px}
  @keyframes rxNudge{0%,100%{translate:0}20%{translate:-7px 0}40%{translate:6px 0}60%{translate:-4px 0}80%{translate:2px 0}}
  .rx-sheet.rx-nudge{animation:rxNudge .36s ease}
  @keyframes rxHint{0%,100%{box-shadow:none}40%{box-shadow:0 0 0 3px rgba(255,90,31,.45)}}
  .rx-sh-f.rx-hint .rx-b.pri,.rx-sh-f.rx-hint #rx-cancel{animation:rxHint .9s ease}
  @media (prefers-reduced-motion:reduce){.rx-sheet.rx-nudge,.rx-sh-f.rx-hint .rx-b{animation:none}}

  .rx-tour{position:fixed;inset:0;z-index:1200}
  .rx-tour-hole{position:fixed;border-radius:18px;box-shadow:0 0 0 9999px rgba(5,6,8,.78);outline:2px solid #FF5A1F;outline-offset:3px;pointer-events:none;transition:top .25s ease,left .25s ease,width .25s ease,height .25s ease}
  .rx-tour.fan{pointer-events:none}.rx-tour.fan .rx-tour-card{pointer-events:auto;top:auto!important;bottom:calc(16px + env(safe-area-inset-bottom))}
  .rx-tour-card{position:fixed;left:50%;width:min(360px,calc(100vw - 32px));transform:translateX(-50%);box-sizing:border-box;padding:18px;border-radius:20px;background:#16181d;border:1px solid #2c2f37;box-shadow:0 24px 50px rgba(0,0,0,.6);font-family:Barlow,system-ui,sans-serif;color:#f4f4f2;animation:rxTourIn .2s ease}
  @keyframes rxTourIn{from{opacity:0;transform:translate(-50%,6px)}to{opacity:1;transform:translate(-50%,0)}}
  .rx-tour-top{display:flex;align-items:center;justify-content:space-between}
  .rx-tour-n{font:700 12px Barlow;letter-spacing:.16em;text-transform:uppercase;color:#FF5A1F}
  .rx-tour-dots{display:flex;gap:5px}.rx-tour-dots i{width:18px;height:4px;border-radius:2px;background:#2f323a}.rx-tour-dots i.on{background:#FF5A1F}.rx-tour-dots i.done{background:#5a5d66}
  .rx-tour-card h2{margin:8px 0 4px;font:700 24px/1.05 'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.02em}
  .rx-tour-card p{margin:0;font-size:15px;line-height:1.45;color:#a9abb2}
  .rx-tour-btns{display:flex;gap:10px;margin-top:16px}
  .rx-tour-btns button{flex:1;height:46px;border-radius:14px;font:600 15px Barlow,system-ui,sans-serif;cursor:pointer}
  .rx-tour-skip{border:1px solid #2a2d35;background:none;color:#a9abb2}
  .rx-tour-next{border:0;background:#FF5A1F;color:#fff}
  .rx-tour-btns button:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
  @media (prefers-reduced-motion:reduce){.rx-tour-hole{transition:none}.rx-tour-card{animation:none}}
  .rx-link{color:#FF5A1F;background:none;border:0;padding:0;font:600 13px Barlow,system-ui,sans-serif;cursor:pointer}
  .rx-toast{pointer-events:none;white-space:nowrap;position:fixed;left:50%;top:calc(16px + env(safe-area-inset-top));transform:translateX(-50%);z-index:999;background:#f4f4f2;color:#0b0c0f;padding:10px 16px;border-radius:12px;font:600 14px Barlow,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4)}
  body.rx-edit:not(.rx-view) #scroll-cue,body.rx-edit:not(.rx-view) #page-cue{display:none!important}`;

  let toastEl;
  function busy(on, msg) {
    if (on) { toastEl = toastEl || document.body.appendChild(Object.assign(document.createElement("div"), { className: "rx-toast", role: "status" })); toastEl.textContent = "Saving…"; toastEl.hidden = false; }
    else if (toastEl) { if (msg) { toastEl.textContent = msg; setTimeout(() => toastEl.hidden = true, 1600); } else toastEl.hidden = true; }
  }

  // ---------- sheet ----------
  let sheetResolve = null;
  let sheetOpener = null, sheetSnap = null, sheetDirty = null;
  // what the form looks like right now: typed values, choices, pictures
  const formPrint = () => { const b = $("#rx-b"); if (!b) return ""; return JSON.stringify([
    [...b.querySelectorAll("input,textarea,select")].map(i => [i.id, i.type === "checkbox" || i.type === "radio" ? i.checked : i.value]),
    [...b.querySelectorAll("[aria-checked]")].map(x => x.getAttribute("aria-checked")),
    [...b.querySelectorAll("img")].map(i => i.getAttribute("src") + "|" + (i.getAttribute("style") || ""))]); };
  const isDirty = () => !!sheetResolve && ((sheetDirty && sheetDirty()) || (sheetSnap != null && formPrint() !== sheetSnap));
  // tap outside, Esc or swipe down: only closes when nothing was changed. Otherwise Cancel or Save.
  function softClose() {
    if (!isDirty()) return closeSheet(null);
    const sh = $("#rx-sheet"); sh.classList.remove("rx-nudge"); void sh.offsetWidth; sh.classList.add("rx-nudge");
    const f = $("#rx-f"); f.classList.remove("rx-hint"); void f.offsetWidth; f.classList.add("rx-hint");
    busy(true); toastEl.textContent = "Save or cancel your changes"; setTimeout(() => toastEl.hidden = true, 1800);
  }
  function closeSheet(v) { document.body.classList.remove("rx-on"); if (sheetResolve) { const r = sheetResolve; sheetResolve = null; r(v); } if (sheetOpener && document.body.contains(sheetOpener)) setTimeout(() => sheetOpener.focus({ preventScroll: true }), 50); }
  function sheet(title, html, opts = {}) {
    return new Promise(resolve => {
      sheetResolve = resolve;
      if (!document.body.classList.contains("rx-on")) sheetOpener = document.activeElement;
      $("#rx-t").textContent = title;
      $("#rx-l").textContent = opts.label || "Your page";
      $("#rx-b").innerHTML = html;
      const f = $("#rx-f");
      f.hidden = opts.footer === false;
      f.innerHTML = opts.footer === false ? "" : `${opts.del ? `<button class="rx-b bad" id="rx-del">${esc(opts.del)}</button>` : ""}<button class="rx-b" id="rx-cancel">Cancel</button><button class="rx-b pri" id="rx-ok">${esc(opts.ok || "Save")}</button>`;
      if ($("#rx-cancel")) $("#rx-cancel").onclick = () => closeSheet(null);
      if ($("#rx-ok")) $("#rx-ok").onclick = () => { const v = opts.collect ? opts.collect() : true; if (v) closeSheet(v); };
      if ($("#rx-del")) $("#rx-del").onclick = () => { if (confirm(opts.delText || "Delete?")) closeSheet({ __delete: true }); };
      document.body.classList.add("rx-on");
      $("#rx-b").scrollTop = 0;
      setTimeout(() => $("#rx-x").focus({ preventScroll: true }), 60);
      sheetSnap = null; sheetDirty = opts.dirty || null;
      if (opts.after) opts.after();
      if (opts.footer !== false) sheetSnap = formPrint();
    });
  }
  const need = (sel, msg) => { const el = $(sel); if (el && !el.value.trim()) { el.focus(); alert(msg); return false; } return true; };

  // ---------- edit features ----------
  let R, ME, ROLE, MEMBERS = [], SERIES = [], VEH = [];
  const entryOf = slug => R.entries.find(e => e.series?.slug === slug);

  const SOCIALS = [
    { k: "instagram", l: "Instagram", base: "https://instagram.com/", help: "Your username, without the @" },
    { k: "x", l: "X (Twitter)", base: "https://x.com/", help: "Your username, without the @" },
    { k: "tiktok", l: "TikTok", base: "https://tiktok.com/@", help: "Your username, without the @" },
    { k: "youtube", l: "YouTube", base: "https://youtube.com/@", help: "Your channel name (the @name) or the channel link" },
    { k: "facebook", l: "Facebook", base: "https://facebook.com/", help: "The link to your page or profile: copy it from Facebook (facebook.com/…)" }
  ];
  // "name", "@name", "youtube.com/@name" or a full link -> a full link
  const toUrl = (k, v) => { v = (v || "").trim(); if (!v) return ""; if (/^https?:\/\//i.test(v)) return v; if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\//i.test(v) || /^(www\.)?[a-z0-9-]+\.(com|be|me|tv|net|org)$/i.test(v)) return "https://" + v; const s = SOCIALS.find(x => x.k === k); return s ? s.base + v.replace(/^@/, "") : "https://" + v.replace(/^\/+/, ""); };
  const handleOf = (k, url) => { if (!url) return ""; const s = SOCIALS.find(x => x.k === k); return s && url.startsWith(s.base) ? url.slice(s.base.length) : url; };
  // one place for everything about you: photo, name, links, contact
  async function editProfile() {
    const p = R.profile, so = p.socials || {};
    const last = p.last_name || (p.display_name || "").replace(new RegExp("^" + (p.first_name || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*"), "");
    let file = null, prev = p.hero_url || p.photo_url || "", pos = p.photo_pos || null, posChanged = false, phRemoved = false, lgs = +(p.photo_pos && p.photo_pos.lg) || 1;
    // logo: what's saved, plus what the athlete prepared in the editor (saved with the profile)
    const LG = { url: p.logo_url || "", src: p.logo_src_url || "", mode: p.logo_style || "original", pending: null, removed: false };
    const lgUrl = () => LG.removed ? "" : LG.pending ? (LG.pending.url || (LG.pending.url = URL.createObjectURL(LG.pending.out))) : LG.url;
    const PAL_UNUSED = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.5-1.1-.3-.3-.5-.7-.5-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5C21 6.3 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/></svg>';
    const IMG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>';
    const lgHtml = () => `<div class="rx-phrow rx-lgrow"><div class="rx-lgbox">${rnxThumbBtn(rnxLogoThumb(lgUrl(), "Your logo", prev, { ...(pos || { x: 50, y: 35, z: 1 }), lg: lgs }, title), "rx-lgbox", lgUrl() ? "Change logo" : "Add logo")}</div>${lgUrl() ? `<button type="button" class="rx-link rx-lgx" id="rx-lgx">Remove logo</button>` : ""}<div class="rx-phbtns"><button type="button" class="rx-b" id="rx-lg">${IMG} ${lgUrl() ? "Change logo" : "Add logo"}</button>${lgUrl() ? `<button type="button" class="rx-b" id="rx-lgc">${PEN.replace("<svg", '<svg width="15" height="15"')} Adjust</button>` : ""}</div></div>`;
    const title = `${esc((p.first_name || "").toUpperCase())} <em>RACE HUB</em>`;
    const phHtml = () => `<div class="rx-phrow rx-lgrow"><div class="rx-lgbox">${rnxThumbBtn(prev ? rnxPhotoThumb(prev, pos) : `<div class="rxt"><span class="rxt-empty">${CAM}Your photo</span></div>`, "rx-phbox", prev ? "Change photo" : "Add photo")}</div>${prev ? `<button type="button" class="rx-link rx-lgx" id="rx-phx">Remove photo</button>` : ""}<div class="rx-phbtns"><button type="button" class="rx-b" id="rx-ph">${CAM.replace("<svg", '<svg width="16" height="16"')} ${prev ? "Change photo" : "Add photo"}</button>${prev ? `<button type="button" class="rx-b" id="rx-adj">${PEN.replace("<svg", '<svg width="15" height="15"')} Adjust</button>` : ""}</div></div>`;
    const r = await sheet("Edit profile", `
      <div class="rx-grp2">Photo</div><div id="rx-phw">${phHtml()}</div>
      <div class="rx-grp2">Logo</div><div id="rx-lgw">${lgHtml()}</div><div class="rx-help" style="margin-top:-6px">A logo file, a photo or a screenshot: we find your logo and remove the background.</div>
      <div class="rx-grp2">Name</div>
      <div class="rx-two"><div><label class="rx-f" for="rx-first">First name</label><input id="rx-first" value="${esc(p.first_name || "")}" autocomplete="given-name"></div>
      <div><label class="rx-f" for="rx-last">Last name</label><input id="rx-last" value="${esc(last)}" autocomplete="family-name"></div></div>
      <div class="rx-grp2">Links</div>
      ${SOCIALS.map(s => `<div><label class="rx-f" for="rx-s-${s.k}">${s.l}</label><input id="rx-s-${s.k}" value="${esc(handleOf(s.k, so[s.k]))}" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="rx-help">${s.help}</div></div>`).join("")}
      <div><label class="rx-f" for="rx-store">Merch store</label><input id="rx-store" value="${esc(so.store || "")}" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="e.g. shop.yourname.com"><div class="rx-help">Your official shop: caps, t-shirts, model cars… Shown with your links.</div></div>
      <div><label class="rx-f" for="rx-web">Website</label><input id="rx-web" value="${esc(so.website || "")}" inputmode="url" autocapitalize="off"></div>
      <div><label class="rx-f" for="rx-mail">Contact email</label><input id="rx-mail" type="email" value="${esc(p.contact_email || "")}" inputmode="email"><div class="rx-help">Shown on your page for teams, media and partners.</div></div>`,
      { after() { if (window.rnxSocialWatch) SOCIALS.forEach(s => rnxSocialWatch($("#rx-s-" + s.k), s.k, token)); const bind = () => {
          $("#rx-phbox").onclick = () => $("#rx-ph").click();
          $("#rx-ph").onclick = async () => { const f = await pickFile(); if (!f) return; file = f; phRemoved = false; prev = URL.createObjectURL(f); pos = (await rnxPhotoEditor(prev, null, title)) || { x: 50, y: 35, z: 1 }; posChanged = true; $("#rx-phw").innerHTML = phHtml(); bind(); };
          if ($("#rx-adj")) $("#rx-adj").onclick = async () => { const n = await rnxPhotoEditor(prev, pos, title); if (n) { pos = n; posChanged = true; $("#rx-phw").innerHTML = phHtml(); bind(); } };
          if ($("#rx-phx")) $("#rx-phx").onclick = () => { file = null; prev = ""; pos = null; phRemoved = true; $("#rx-phw").innerHTML = phHtml(); bind(); };
          $("#rx-lgw").innerHTML = lgHtml(); bindLg();
        };
        const bindLg = () => {
          const ed = o => rnxLogoEditor({ photo: prev, pos, size: lgs, title, getToken: token, ...o });
          $("#rx-lgbox").onclick = () => $("#rx-lg").click();
          $("#rx-lg").onclick = async () => { const f = await pickFile(); if (!f) return; const r = await ed({ file: f, mode: LG.pending?.mode || LG.mode }); if (r) { LG.pending = r; LG.removed = false; if (r.size !== lgs) { lgs = r.size || 1; posChanged = true; } } $("#rx-lgw").innerHTML = lgHtml(); bindLg(); };
          if ($("#rx-lgc")) $("#rx-lgc").onclick = async () => { const r = await ed({ src: LG.pending?.src || LG.src || "", current: lgUrl(), mode: LG.pending?.mode || LG.mode }); if (r) { if (r.mode !== (LG.pending?.mode || LG.mode)) LG.pending = { src: LG.pending?.src || null, out: r.out, mode: r.mode }; if (r.size !== lgs) { lgs = r.size || 1; posChanged = true; } } $("#rx-lgw").innerHTML = lgHtml(); bindLg(); };
          if ($("#rx-lgx")) $("#rx-lgx").onclick = () => { LG.removed = true; LG.pending = null; $("#rx-lgw").innerHTML = lgHtml(); bindLg(); };
        };
        bind(); },
        collect() {
          if (!need("#rx-first", "Add your first name.") || !need("#rx-last", "Add your last name.")) return null;
          const mail = $("#rx-mail").value.trim(); if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { alert("That contact email doesn't look right."); return null; }
          const socials = {}; SOCIALS.forEach(s => { const v = toUrl(s.k, $("#rx-s-" + s.k).value); if (v) socials[s.k] = v; });
          const webRaw = $("#rx-web").value.trim();
          if (webRaw && /@/.test(webRaw) && !/\//.test(webRaw.replace(/^https?:\/\//, ""))) { alert("That looks like an email address. Put it in Contact email, and your website address (like louisdeletraz.com) here."); $("#rx-web").focus(); return null; }
          const web = toUrl("website", webRaw); if (web) socials.website = web;
          const store = toUrl("website", $("#rx-store").value); if (store) socials.store = store;
          const first = $("#rx-first").value.trim(), lastn = $("#rx-last").value.trim();
          return { first_name: first, last_name: lastn, display_name: `${first} ${lastn}`, socials, contact_email: mail || null, ...(posChanged ? { photo_pos: { ...(pos || {}), lg: lgs } } : {}), ...(phRemoved && !file ? { photo_url: null, hero_url: null, photo_pos: lgs !== 1 ? { lg: lgs } : null } : {}) };
        } });
    if (!r) return;
    save(async () => {
      if (file) { r.photo_url = await upload(await safePicture(file, false, 1800), `profiles/${p.id}-${Date.now()}.jpg`); r.hero_url = null; }
      // logo: the cut-out original is kept, so the colour can change later without uploading again
      if (LG.removed) Object.assign(r, { logo_url: null, logo_src_url: null, logo_style: "original" });
      else if (LG.pending) {
        const stamp = Date.now(), L = LG.pending;
        if (L.src) r.logo_src_url = await upload(L.src, `profiles/${p.id}-logo-${stamp}-src.png`);
        else if (!p.logo_src_url && p.logo_url) r.logo_src_url = p.logo_url;
        r.logo_url = await upload(L.out, `profiles/${p.id}-logo-${stamp}-${L.mode}.png`);
        r.logo_style = L.mode;
      }
      await upd("profiles", p.id, { ...r, updated_at: new Date().toISOString() });
    }, "Profile saved");
  }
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
    const T = window.rnxThemes, A = window.rnxAccents, p = R.profile, start = p.theme || null;
    const cur = { id: start?.id && T[start.id] ? start.id : "carbon", accent: start?.accent || null, logo: !!start?.logo };
    const logoUrl = p.logo_src_url || p.logo_url;
    let logoC = cur.logo ? cur.accent : null;
    const acc = () => (cur.accent || T[cur.id].accent).toLowerCase();
    const body = () => `
      <div><div class="rx-f">Theme</div><div class="rx-th-grid">${Object.entries(T).map(([k, t]) => `<button type="button" class="rx-th${cur.id === k ? " on" : ""}" data-th="${k}" aria-pressed="${cur.id === k}" style="--b:${t.bg};--p:${t.panel};--l:${t.line};--a:${cur.id === k ? acc() : t.accent}"><span class="rx-th-pv"><i class="t1"></i><i class="t2"></i><i class="t3"></i></span>${t.name}</button>`).join("")}</div></div>
      <div><div class="rx-f">Accent colour</div><div class="rx-acc">${A.map(([n, c]) => `<button type="button" class="rx-sw${!cur.logo && acc() === c ? " on" : ""}" data-c="${c}" style="--c:${c}" aria-label="${n}" title="${n}" aria-pressed="${!cur.logo && acc() === c}"></button>`).join("")}</div></div>
      <button type="button" class="rx-b rx-full rx-th-logo${cur.logo ? " on" : ""}" id="rx-th-logo"${logoUrl ? "" : " disabled"} style="${logoC ? `--c:${logoC}` : ""}"><i></i>Match my logo</button>
      <div class="rx-help" id="rx-th-msg">${logoUrl ? "Your page changes behind this window as you pick. Championship colours stay the same." : "Add your logo in Edit profile to use its colour."}</div>`;
    const draw = () => { $("#rx-b").innerHTML = body(); rnxApplyTheme(cur, false); };
    const go = sheet("Page theme", body(), { label: "Your page", ok: "Save", after() {
      rnxApplyTheme(cur, false);
      $("#rx-b").onclick = async e => {
        const th = e.target.closest("[data-th]"), sw = e.target.closest("[data-c]"), lg = e.target.closest("#rx-th-logo");
        if (th) { cur.id = th.dataset.th; if (!cur.logo) cur.accent = null; draw(); }
        else if (sw) { cur.accent = sw.dataset.c === T[cur.id].accent ? null : sw.dataset.c; cur.logo = false; draw(); }
        else if (lg && logoUrl) {
          if (!logoC) { lg.disabled = true; $("#rx-th-msg").textContent = "Reading your logo's colour…"; try { logoC = await logoColour(logoUrl); } catch (er) { logoC = null; } lg.disabled = false; }
          if (!logoC) { $("#rx-th-msg").textContent = "Your logo has no colour to take (black, white or grey). Pick one above."; return; }
          cur.accent = logoC; cur.logo = true; draw();
        }
      };
    }, collect: () => ({ ...cur }) });
    const r = await go;
    if (!r) { rnxApplyTheme(start); return; }
    const theme = r.id === "carbon" && !r.accent ? null : { id: r.id, accent: r.accent || null, logo: !!r.logo };
    save(async () => { await upd("profiles", p.id, { theme }); R.profile.theme = theme; rnxApplyTheme(theme); }, "Theme saved");
  }

  // ---------- subscription (Stripe Checkout and Customer Portal, through the billing function) ----------
  let BILL_ON = false;
  const JUST_PAID = new URLSearchParams(location.search).get("billing") === "done";   // read before the address is cleaned up
  const BILL_P = api("rpc/billing_on", { method: "POST", body: "{}" }).then(v => { BILL_ON = v === true; return BILL_ON; }).catch(() => false);
  async function billingCall(body) {
    const t = await token();
    const r = await fetch(`${C.url}/functions/v1/billing`, { method: "POST", headers: { apikey: C.key, Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify({ profile_id: R.profile.id, return_url: location.origin + location.pathname, ...body }) });
    const j = await r.json().catch(() => ({}));
    if (j.url) { location.href = j.url; return true; }
    alert("Couldn't open the payment page: " + (j.error || r.status)); return false;
  }
  async function billingRow() { try { return (await api(`billing?profile_id=eq.${R.profile.id}&select=status,trial_end,current_period_end,cancel_at,commitment_end`))[0] || null; } catch (e) { return null; } }
  const LIVE_SUB = ["active", "trialing", "past_due"];
  const dl = d => d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  async function billingSheet() {
    const b = await billingRow();
    if (b && LIVE_SUB.includes(b.status)) {
      const line = b.status === "trialing" ? "Free until your requested championship is live on your page. Nothing is charged before." : b.status === "past_due" ? "Your last payment didn't go through. Update your card to keep your page." : b.cancel_at ? `Cancelled: your page stays until ${dl(b.cancel_at)}.` : `Renews on ${dl(b.current_period_end)}.`;
      const go = await sheet("Your subscription", `<div class="rx-help" style="font-size:15px;color:#d5d6d9"><b>Race Hub Standard</b> · 9.90 USD a month</div><div class="rx-help">${esc(line)}</div>
        <div class="rx-help">Change your card, see your invoices or cancel on the secure Stripe page. ${b.commitment_end ? `Your plan runs 12 months, until ${esc(dl(b.commitment_end))}.` : ""}</div>`, { ok: "Manage subscription" });
      if (go) billingCall({ action: "portal" });
      return;
    }
    const go = await sheet("Subscribe", `<div class="rx-help" style="font-size:15px;color:#d5d6d9"><b>Race Hub Standard</b> · 9.90 USD a month, 12 months</div>
      <div class="rx-help">Your page, with calendars, timetables and where to watch updated automatically all season. You pay on Stripe's secure page; your invoices are emailed to you.</div>`, { ok: "Subscribe" });
    if (go) billingCall({ action: "checkout" });
  }
  // is the page live for fans? (subscribed, exempt, or billing switched off)
  let LIVE_P = null;
  function pageLive() {
    return LIVE_P || (LIVE_P = (async () => {
      if (!(await BILL_P)) return true;
      if (JUST_PAID) return true;   // just paid: Stripe's notice may still be on its way
      const b = await billingRow();
      if (b && LIVE_SUB.includes(b.status)) return true;
      if (R.profile.billing_exempt && await api("rpc/page_active", { method: "POST", body: JSON.stringify({ p: R.profile.id }) }).catch(() => false) === true) return true;
      return false;
    })());
  }
  const GATE_K = () => "rnx_gate_" + R.profile.id;
  const gateSeen = () => { try { localStorage.setItem(GATE_K(), String(Date.now())); } catch (e) {} };
  const gateToday = () => { try { return Date.now() - (+localStorage.getItem(GATE_K()) || 0) < 864e5; } catch (e) { return false; } };
  // a small picture of their own page, as fans see it: photo, title, next race
  function pagePreview() {
    const p = R.profile, photo = p.hero_url || p.photo_url, fp = p.photo_pos || {};
    const D = window.RNX || {}, today = new Date().toISOString().slice(0, 10);
    const next = (D.events || []).filter(e => (e.e || e.s) >= today).sort((a, b) => a.s.localeCompare(b.s))[0];
    const when = next ? new Date(next.s + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
    const lgUrl = next && D.logo ? D.logo[next.series] : "";
    const ser = next && (D.series || []).find(x => x.slug === next.series);
    return `<div class="rx-pv" aria-hidden="true">
      <div class="rx-pv-ph"${photo ? ` style="background-image:url('${esc(photo)}');background-position:${isFinite(fp.x) ? fp.x : 50}% ${isFinite(fp.y) ? fp.y : 35}%"` : ""}></div>
      <div class="rx-pv-t"><b>${esc((p.first_name || p.display_name || "").toUpperCase())} <em>RACE HUB</em></b><small>${esc(R.pageUrl.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</small></div>
      ${next ? `<div class="rx-pv-n">${lgUrl ? `<img src="${esc(lgUrl)}" alt="">` : ""}<span><small>Next race${ser ? " · " + esc(ser.name) : ""}</small><b>${esc(next.name)}</b></span><i>${esc(when)}</i></div>` : ""}
    </div>`;
  }
  // the subscribe screen. It opens from "Make your page live", when they share their link before it's live,
  // and on its own at most once a day; otherwise the small bar is enough.
  async function billingGate(o = {}) {
    if (await pageLive()) { gateBar(false); return true; }
    if (!o.force && (gateToday() || document.querySelector(".rxe.on"))) { gateBar(true); return false; }
    if (document.getElementById("rx-gate")) return false;
    gateSeen(); gateBar(false);
    const pend = (await api(`championship_requests?profile_id=eq.${R.profile.id}&status=in.(pending,adding)&select=name&order=created_at.asc&limit=1`).catch(() => []))[0];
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
        <div style="padding:14px 16px;border-radius:14px;background:#17191e;border:1px solid #2a2d34"><div style="font:700 26px 'Barlow Condensed',sans-serif;color:#f2f2ef">9.90 USD <span style="font:500 15px Barlow,sans-serif;color:#9a9ca3">a month · 12 months</span></div><div style="color:#9a9ca3;font-size:13.5px;margin-top:4px">${pend ? `Nothing is charged until ${esc(pend.name)} is live on your page.` : "Pay on Stripe's secure page. Invoices are emailed to you."}</div></div>
      </div>
      <div class="rxe-f"><button type="button" id="rx-gate-later">Not now</button><button type="button" class="pri" id="rx-gate-go">Make it live</button></div>
      <button type="button" class="rx-gate-out" id="rx-gate-out">Log out</button></div>`;
    document.body.appendChild(ov); requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("on")));
    ov.querySelector("#rx-gate-out").onclick = () => { S.set(null); localStorage.removeItem("rnx_profile"); location.replace(R.pageUrl); };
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
    if (!on) return;
    if (!document.getElementById("rx-gatebar-css")) { const st = document.createElement("style"); st.id = "rx-gatebar-css"; st.textContent = `
      #rx-gatebar{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translate(-50%,20px);opacity:0;z-index:950;display:flex;align-items:center;gap:14px;padding:8px 8px 8px 16px;border-radius:999px;background:rgba(20,21,26,.82);-webkit-backdrop-filter:blur(14px) saturate(1.4);backdrop-filter:blur(14px) saturate(1.4);border:1px solid rgba(255,255,255,.09);box-shadow:0 12px 40px rgba(0,0,0,.45);font:500 14px Barlow,system-ui,sans-serif;color:#d9dadd;white-space:nowrap;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .35s}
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
  try { const q = new URLSearchParams(location.search).get("billing"); if (q) { history.replaceState(null, "", location.pathname + location.hash); setTimeout(() => { busy(true); busy(false, q === "done" ? "Thanks! Your subscription is set up." : "No payment made."); }, 900); } } catch (e) {}
  let DISC = [];
  async function loadLists() {
    if (!SERIES.length) [SERIES, VEH, DISC] = await Promise.all([api("series?select=id,slug,name,short_name,aliases,sport,logo_url,classes&order=name"), api("vehicles?select=*&order=name"), api("disciplines?select=key,name&order=sort,name").catch(() => [])]);
  }
  async function addChampionship() {
    await loadLists();
    const SP = DISC.length ? Object.fromEntries(DISC.map(d => [d.key, d.name])) : { sportscars: "Sportscars", formula: "Formula", motorbikes: "Motorbikes" };
    const lg = s => s.logo_url ? `<img src="${esc(s.logo_url)}" alt="">` : `<span>${esc(s.short_name.slice(0, 5))}</span>`;
    const groups = Object.keys(SP).map(k => [k, SERIES.filter(s => s.sport === k)]).filter(g => g[1].length);
    const r = await sheet("Add a championship", `<div><label class="rx-f" for="rx-q">Search</label><input id="rx-q" type="search" autocomplete="off"></div>
      <div id="rx-list" style="display:grid;gap:8px">${groups.map(([k, l]) => `<div class="rx-grp" data-g>${SP[k]}</div>${l.map(s => `<button class="rx-pick" data-s="${s.id}" data-k="${k}"><div class="rx-lg">${lg(s)}</div><div>${esc(s.name)}<small>${esc(s.short_name !== s.name ? s.short_name : "")}</small></div></button>`).join("")}`).join("")}</div>
      <div class="rx-help" id="rx-none" hidden style="text-align:center;font-size:15px;color:#d5d6d9">We don't have it yet.</div>
      <div class="rx-help" style="text-align:center">Can't find yours? <button type="button" class="rx-link" id="rx-req">Request it</button> and we'll add it within 24 hours.</div>`, { footer: false, after() {
        $("#rx-q").oninput = e => { const q = e.target.value.trim().toLowerCase(); $$("#rx-list .rx-pick").forEach(b => { const s = SERIES.find(x => x.id === b.dataset.s); b.hidden = q && !rnxSeriesMatch(s, q); }); $("#rx-none").hidden = !q || $$("#rx-list .rx-pick").some(b => !b.hidden); $$("#rx-list [data-g]").forEach(g => { let n = g.nextElementSibling, any = false; while (n && !n.matches("[data-g]")) { if (!n.hidden) any = true; n = n.nextElementSibling; } g.hidden = !any; }); };
        $$("#rx-list .rx-pick").forEach(b => b.onclick = () => closeSheet(SERIES.find(x => x.id === b.dataset.s)));
        $("#rx-req").onclick = () => closeSheet({ __request: $("#rx-q").value.trim() });
      } });
    if (!r) return;
    if (r.__request !== undefined) {
      const q = await rnxRequestChamp(r.__request); if (!q) return;
      let saved; try { [saved] = await ins("championship_requests", { profile_id: R.profile.id, name: q.name, website_url: q.website_url, notes: q.notes }); }
      catch (e) { return alert("Couldn't send the request: " + e.message); }
      return alert(`Thanks! We'll add ${q.name} within 24 hours. It will appear on your page by itself, with its calendar.`);
    }
    const pick = await pickRounds(r, null);
    if (!pick) return;
    editEntry({ series_id: r.id, series: r, year: pick.year, hide: pick.hide, category: pick.category || null, color: COLORS.find(c => !R.entries.some(e => (e.color || "").toUpperCase() === c)) || COLORS[0] });
  }
  // which races you do: the whole season is ticked, untick the ones you skip. The season is asked only when two are published.
  async function pickRounds(s, en) {
    const evs = await api(`events?series_id=eq.${s.id}&${en ? `year=eq.${en.year}` : `end_date=gte.${TODAY}`}&select=id,year,round,name,start_date,end_date,classes,venues(name,country)&order=start_date`);
    // shared calendar (e.g. IMSA): the athlete's class decides which races are theirs
    const ck = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const CLS = (s.classes || []).length > 1 ? s.classes : [];
    let cls = CLS.find(c => ck(c) === ck(en?.category)) || null;
    const forCls = e => !CLS.length || !cls || !(e.classes || []).length || e.classes.some(c => ck(c) === ck(cls));
    const clsSeg = () => CLS.length ? `<div><div class="rx-clsh"><label class="rx-f" id="rx-kl">Your class</label><small>Your page shows only its races</small></div><div class="rx-seg rx-cls" role="radiogroup" aria-labelledby="rx-kl" id="rx-ks">${CLS.map(c => `<button type="button" role="radio" data-k="${esc(c)}" aria-checked="${c === cls}">${esc(c)}</button>`).join("")}</div></div>` : "";
    const needCls = () => { if (CLS.length && !cls) { alert("Choose your class."); return true; } return false; };
    const taken = new Set(R.entries.filter(e => e.series_id === s.id && e.id !== en?.id).map(e => e.year));
    const years = [...new Set(evs.map(e => e.year))].filter(y => !taken.has(y));
    let year = en ? en.year : years[0];
    let hidden = new Set();
    if (en) { const ov = await api(`event_overrides?profile_id=eq.${R.profile.id}&hidden=eq.true&select=event_id`); hidden = new Set(ov.map(o => o.event_id)); }
    if (evs.length && year == null && !en) { alert(`${s.short_name} is already in your season. Tap it in "Your season" to change it.`); return null; }
    if (!evs.length || year == null) {
      let y = en ? en.year : YEAR; while (!en && taken.has(y)) y++;
      if (en && !CLS.length) return { year: en.year, hide: [] };
      const ok = await sheet(`${s.short_name} ${y}`, `${clsSeg()}<div class="rx-help" style="font-size:15px;color:#d5d6d9">The ${esc(s.name)} calendar isn't published yet. Your races will appear on your page as soon as it is.</div>`, { ok: en ? "Save" : "Continue",
        after() { $$("#rx-ks button").forEach(b => b.onclick = () => { cls = b.dataset.k; $$("#rx-ks button").forEach(x => x.setAttribute("aria-checked", x === b)); }); },
        collect() { return needCls() ? null : true; } });
      return ok ? { year: y, hide: [], category: cls } : null;
    }
    const fmt = (a, b) => { const A = new Date(a + "T12:00:00Z"), B = new Date(b + "T12:00:00Z"), m = x => x.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }); return A.getUTCMonth() === B.getUTCMonth() ? `${A.getUTCDate()}–${B.getUTCDate()} ${m(A)}` : `${A.getUTCDate()} ${m(A)} – ${B.getUTCDate()} ${m(B)}`; };
    const list = () => evs.filter(e => e.year === year && forCls(e));
    // races of the season your class doesn't do: shown greyed, with the classes that do race there in red
    const rows = () => CLS.length && !cls ? `<div class="rx-help" style="text-align:center;padding:14px 0">Choose your class to see its races.</div>` : evs.filter(e => e.year === year).map(e => forCls(e)
      ? `<button type="button" class="rx-rd" role="checkbox" data-ev="${e.id}" aria-checked="${!hidden.has(e.id)}"><i></i><span class="rx-rd-d">${fmt(e.start_date, e.end_date)}</span><span class="rx-rd-t"><b>${esc(e.name)}</b><small>${esc([e.venues?.name, e.venues?.country].filter(Boolean).join(", "))}</small></span></button>`
      : `<div class="rx-rd off" aria-disabled="true"><i></i><span class="rx-rd-d">${fmt(e.start_date, e.end_date)}</span><span class="rx-rd-t"><b>${esc(e.name)}</b><small class="rx-rd-x">Only ${esc(e.classes.join(" · "))}</small></span></div>`).join("");
    const count = () => { const l = list(); return l.filter(e => !hidden.has(e.id)).length + " of " + l.length; };
    const r = await sheet(`Your ${s.short_name} season`, `
      ${clsSeg()}
      ${!en && years.length > 1 ? `<div><label class="rx-f" id="rx-yl">Which season?</label><div class="rx-seg" role="radiogroup" aria-labelledby="rx-yl" id="rx-ys">${years.map(y => `<button type="button" role="radio" data-y="${y}" aria-checked="${y === year}">${y}</button>`).join("")}</div></div>` : ""}
      <button type="button" class="rx-full" id="rx-full" role="switch"${CLS.length && !cls ? " hidden" : ""}><span><b>Full season</b><small id="rx-cnt">${count()} races</small></span><i class="rx-tog"></i></button>
      <div class="rx-help" id="rx-rhelp" style="margin-top:-6px"${CLS.length && !cls ? " hidden" : ""}>Not doing every round? Untick the races you skip.</div>
      <div class="rx-rds" id="rx-rds"${CLS.length && !cls ? " hidden" : ""}>${rows()}</div>`,
      { ok: en ? "Save" : "Continue", after() {
        const sync = () => { const l = list(), all = l.every(e => !hidden.has(e.id)); $("#rx-full").setAttribute("aria-checked", all); $("#rx-cnt").textContent = count() + " races"; };
        const bind = () => $$("#rx-rds .rx-rd[data-ev]").forEach(b => b.onclick = () => { const id = b.dataset.ev; hidden.has(id) ? hidden.delete(id) : hidden.add(id); b.setAttribute("aria-checked", !hidden.has(id)); sync(); });
        $("#rx-full").onclick = () => { const l = list(), all = l.every(e => !hidden.has(e.id)); l.forEach(e => all ? hidden.add(e.id) : hidden.delete(e.id)); $("#rx-rds").innerHTML = rows(); bind(); sync(); };
        $$("#rx-ks button").forEach(b => b.onclick = () => { cls = b.dataset.k; $$("#rx-ks button").forEach(x => x.setAttribute("aria-checked", x === b)); ["#rx-full", "#rx-rhelp", "#rx-rds"].forEach(q => { if ($(q)) $(q).hidden = false; }); $("#rx-rds").innerHTML = rows(); bind(); sync(); });
        $$("#rx-ys button").forEach(b => b.onclick = () => { year = +b.dataset.y; $$("#rx-ys button").forEach(x => x.setAttribute("aria-checked", x === b)); $("#rx-rds").innerHTML = rows(); bind(); sync(); });
        bind(); sync();
      }, collect() { if (needCls()) return null; if (list().length && !list().some(e => !hidden.has(e.id))) { alert("Keep at least one race."); return null; } return true; } });
    if (!r) return null;
    const ids = list().map(e => e.id);
    return { year, hide: ids.filter(id => hidden.has(id)), show: ids.filter(id => !hidden.has(id)), category: cls };
  }
  async function saveRounds(sel) {
    const rows = [...sel.hide.map(id => ({ profile_id: R.profile.id, event_id: id, hidden: true })), ...(sel.show || []).map(id => ({ profile_id: R.profile.id, event_id: id, hidden: false }))];
    if (rows.length) await api("event_overrides", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows) });
  }
  async function editEntry(en) {
    await loadLists();
    const isNew = !en.id, s = en.series || SERIES.find(x => x.id === en.series_id);
    let year = en.year, color = (en.color || COLORS[0]).toUpperCase(), vehicle = en.vehicles || VEH.find(v => v.id === en.vehicle_id) || null;
    let photoFile = null, photoUrl = en.car_photo_url || "", rounds = en.hide ? { year, hide: en.hide, show: [] } : null;
    const vbox = () => vehicle ? `<div class="rx-vchip"><b>${esc(vehicle.name)}</b><button type="button" class="rx-b" id="rx-vchg">Change</button></div>` : `<div id="rx-vpk"></div>`;
    const phbox = () => `<div class="rx-phrow rx-lgrow"><div class="rx-lgbox">${rnxThumbBtn(rnxCarThumb(photoUrl), "rx-carbox", photoUrl ? "Change photo" : "Add photo")}</div><div class="rx-phbtns"><button type="button" class="rx-b" id="rx-ph">${CAM.replace("<svg", '<svg width="16" height="16"')} ${photoUrl ? "Change photo" : "Add photo"}</button></div></div><div class="rx-help">A photo of your vehicle, with your livery. Shown when fans tap it.</div>`;
    const html = `
      <div style="display:flex;align-items:center;gap:14px"><div class="rx-lg" style="width:76px">${s?.logo_url ? `<img src="${esc(s.logo_url)}" alt="">` : `<span>${esc(s?.short_name || "")}</span>`}</div><div style="display:grid"><b style="font-size:17px">${esc(s?.name || "")}</b><small style="color:#8e919b">${year} season${(s?.classes || []).length > 1 && en.category ? " · " + esc(en.category) : ""}</small></div></div>
      ${isNew ? "" : `<button type="button" class="rx-full" id="rx-rounds"><span><b>${(s?.classes || []).length > 1 ? "Class and races" : "Races"}</b><small>${(s?.classes || []).length > 1 ? (en.category ? esc(en.category) + " · choose the rounds you do" : "Choose your class") : "Choose the rounds you do"}</small></span>${CHEV}</button>`}
      <div class="rx-two" style="grid-template-columns:120px 1fr"><div><label class="rx-f" for="rx-num">Car number</label><input id="rx-num" value="${esc(en.car_number || "")}" inputmode="numeric" autocomplete="off"></div><div><label class="rx-f" for="rx-team">Team</label><input id="rx-team" value="${esc(en.team || "")}" autocomplete="off"></div></div>
      <div><label class="rx-f" for="rx-mates">Teammates</label><input id="rx-mates" value="${esc((en.teammates || []).join(", "))}" autocomplete="off"><div class="rx-help">Separate names with commas.</div></div>
      <div><label class="rx-f">Vehicle</label><div id="rx-vbox">${vbox()}</div></div>
      <div><label class="rx-f">Vehicle photo</label><div id="rx-phbox">${phbox()}</div></div>
      <button type="button" class="rx-full" id="rx-res" role="switch" aria-checked="${en.show_results !== false}"><span><b>Show my results</b><small>Your results appear on your profile during and after each weekend</small></span><i class="rx-tog"></i></button>
      <div><label class="rx-f" id="rx-cl">Colour</label><div class="rx-sw" role="radiogroup" aria-labelledby="rx-cl" id="rx-cs">${COLORS.filter(c => c === color || !R.entries.some(x => x.id !== en.id && (x.color || "").toUpperCase() === c)).map(c => `<button type="button" role="radio" aria-label="${c}" data-c="${c}" aria-checked="${c === color}" style="background:${c}"></button>`).join("")}<label title="Custom colour"><input type="color" id="rx-cc" value="${esc(color)}" aria-label="Custom colour"></label></div></div>`;
    const bindV = () => {
      if ($("#rx-vchg")) $("#rx-vchg").onclick = () => { vehicle = null; $("#rx-vbox").innerHTML = vbox(); bindV(); $("#rx-vq2")?.focus(); };
      if ($("#rx-vpk")) vehPicker($("#rx-vpk"), { cls: () => rounds?.category || en.category || "", onPick: v => { vehicle = v; $("#rx-vbox").innerHTML = vbox(); bindV(); } });
      return;
      const q = $("#rx-vq"); if (!q) return; const l = $("#rx-vl");
      const show = () => { const t = q.value.trim().toLowerCase(); const hits = VEH.filter(v => !t || v.name.toLowerCase().includes(t)).slice(0, 12);
        l.innerHTML = hits.map(v => `<button type="button" data-v="${v.id}">${esc(v.name)}${v.engine ? `<br><small>${esc(v.engine)}</small>` : ""}</button>`).join("") || `<div class="rx-help" style="padding:8px 12px">No car found. Use "Add your car".</div>`;
        l.hidden = false; l.querySelectorAll("[data-v]").forEach(b => b.onmousedown = ev => { ev.preventDefault(); vehicle = VEH.find(v => v.id === b.dataset.v); $("#rx-vbox").innerHTML = vbox(); bindV(); }); };
      q.onfocus = show; q.oninput = show; q.onblur = () => setTimeout(() => l.hidden = true, 120);
    };
    const bindPh = () => { $("#rx-carbox").onclick = () => $("#rx-ph").click(); $("#rx-ph").onclick = async () => { const f = await pickFile(); if (!f) return; photoFile = f; photoUrl = URL.createObjectURL(f); $("#rx-phbox").innerHTML = phbox(); bindPh(); }; };
    const r = await sheet(isNew ? "Your entry" : "Edit entry", html, { ok: isNew ? "Add to my season" : "Save", del: !isNew && ROLE === "owner" ? "Remove" : null, delText: `Remove ${s?.name} ${year} from your page?`,
      after() {
        if ($("#rx-rounds")) $("#rx-rounds").onclick = async () => { sheetResolve = null; const sel = await pickRounds(s, en); if (sel) save(async () => { await saveRounds(sel); if (sel.category && sel.category !== en.category) await upd("entries", en.id, { category: sel.category }); }, "Races saved"); else editEntry(en); };
        $$("#rx-cs button").forEach(b => b.onclick = () => { color = b.dataset.c; $$("#rx-cs button").forEach(x => x.setAttribute("aria-checked", x === b)); });
        $("#rx-cc").oninput = e => { color = e.target.value.toUpperCase(); $$("#rx-cs button").forEach(x => x.setAttribute("aria-checked", "false")); };
        bindV(); bindPh();
        $("#rx-res").onclick = e => { const b = e.currentTarget; b.setAttribute("aria-checked", b.getAttribute("aria-checked") !== "true"); };
        if ($("#rx-vnew")) $("#rx-vnew").onclick = async () => { const draft = { show_results: $("#rx-res").getAttribute("aria-checked") === "true", car_number: $("#rx-num").value, team: $("#rx-team").value, teammates: $("#rx-mates").value.split(",").map(x => x.trim()).filter(Boolean) };
          sheetResolve = null; const v = await newVehicle(); editEntry({ ...en, ...draft, year, color, hide: rounds?.hide, vehicles: v || vehicle, vehicle_id: (v || vehicle)?.id || null }); };
      },
      collect() { return { year, show_results: $("#rx-res").getAttribute("aria-checked") === "true", color: /^#[0-9A-F]{6}$/i.test(color) ? color : COLORS[0], car_number: $("#rx-num").value.trim() || null, team: $("#rx-team").value.trim() || null, teammates: $("#rx-mates").value.split(",").map(x => x.trim()).filter(Boolean), vehicle_id: vehicle?.id || null }; } });
    if (!r) return;
    if (r.__delete) return save(() => api(`entries?id=eq.${en.id}`, { method: "DELETE" }), "Removed");
    save(async () => {
      if (photoFile) r.car_photo_url = await upload(await safePicture(photoFile, false, 1600), `cars/${R.profile.id}-${Date.now()}.jpg`);
      if (isNew) { await ins("entries", { profile_id: R.profile.id, series_id: en.series_id, ...(en.category ? { category: en.category } : {}), ...r }); if (rounds) await saveRounds(rounds); }
      else await upd("entries", en.id, r);
    }, isNew ? "Added to your season" : "Saved");
  }
  // ---------- vehicle picker: one search box, names only (A→Z), create it if it isn't there; your vehicles below ----------
  // vehPicker(host, { mine:[{v, photo, from}], onPick(v, photo) })
  const clsKey = t => (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "").replace(/^lmgt3/, "gt3");
  // "LMP2" fits "LMP2 Pro-Am", "GT3" fits "LMGT3", "GTD" fits "GTD Pro"
  function clsFits(list, cls) { const k = clsKey(cls); return !!k && (list || []).some(c => { const ck = clsKey(c); return ck && (ck === k || k.startsWith(ck)); }); }
  function vehPicker(host, o) {
    const sorted = () => [...VEH].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
    let creating = null;
    const draw = () => {
      if (creating != null) {
        host.innerHTML = `<div class="rx-comp" id="rx-vcomp"><b class="rx-comp-t">New vehicle</b>
          <label class="rx-cl">Name<input id="rx-vn" value="${esc(creating)}" autocomplete="off" data-form-type="other" maxlength="80"></label>
          <button type="button" class="rx-link" id="rx-vmore" style="justify-self:start">+ Add specs (optional)</button>
          <div id="rx-vspecs" hidden style="display:grid;gap:10px">${VFIELDS.map(([k, l]) => `<label class="rx-cl">${l}<input id="rx-vf-${k}" autocomplete="off" data-form-type="other"></label>`).join("")}</div>
          <div class="rx-help" style="margin:0">Our team checks it before it joins the catalogue for everyone.</div>
          <div class="rx-comp-f"><span style="flex:1"></span><button type="button" class="rx-b" id="rx-vcx">Cancel</button><button type="button" class="rx-b pri" id="rx-vok">Create vehicle</button></div></div>`;
        $("#rx-vmore").onclick = () => { $("#rx-vspecs").hidden = false; $("#rx-vmore").remove(); $("#rx-vf-engine").focus(); };
        $("#rx-vcx").onclick = () => { creating = null; draw(); };
        $("#rx-vok").onclick = async () => {
          const name = $("#rx-vn").value.trim(); if (!name) { $("#rx-vn").focus(); return; }
          const row = { name }; VFIELDS.forEach(([k]) => { const x = $("#rx-vf-" + k); if (x && x.value.trim()) row[k] = x.value.trim(); });
          $("#rx-vok").disabled = true;
          try { const [v] = await ins("vehicles", { ...row, status: "pending", created_by_profile: R.profile.id }); VEH.push(v); creating = null; o.onPick(v, ""); }
          catch (e) { $("#rx-vok").disabled = false; alert("Couldn't create the vehicle: " + e.message); }
        };
        $("#rx-vn").focus(); return;
      }
      host.innerHTML = `<div class="rx-srch">${CARI}<input id="rx-vq2" autocomplete="off" placeholder="Search a vehicle" aria-label="Search a vehicle" role="combobox" aria-expanded="false" aria-controls="rx-vres" data-form-type="other"></div><div class="rx-lres rx-vres" id="rx-vres" role="listbox" hidden></div>
        ${o.mine && o.mine.length ? `<div class="rx-mine"><small>Your vehicles</small><div>${o.mine.map((m, i) => `<button type="button" data-mc="${i}" title="${esc(m.v.name)}">${m.photo ? `<img src="${esc(m.photo)}" alt="">` : `<i>${CARI}</i>`}<span>${esc(m.v.name)}</span></button>`).join("")}</div></div>` : ""}`;
      host.querySelectorAll("[data-mc]").forEach(b => b.onclick = () => { const m = o.mine[+b.dataset.mc]; o.onPick(m.v, m.photo); });
      const q = $("#rx-vq2"), box = $("#rx-vres");
      const show = () => {
        const t = q.value.trim(), tl = t.toLowerCase();
        const cl = typeof o.cls === "function" ? o.cls() : o.cls || "";
        const fit = v => !!cl && clsFits(v.classes, cl);
        const hits = sorted().filter(v => !tl || v.name.toLowerCase().includes(tl)).sort((a, b) => fit(b) - fit(a));
        const exact = hits.some(v => v.name.toLowerCase() === tl);
        box.innerHTML = hits.map(v => `<button type="button" role="option" data-v="${v.id}">${esc(v.name)}${fit(v) ? `<small class="rx-vfit"> · ${esc(cl)}</small>` : ""}</button>`).join("")
          + (t && !exact ? `<button type="button" class="rx-lres-own" data-new="1">+ Create “${esc(t)}”</button>` : "")
          + (!hits.length && !t ? `<div class="rx-lres-m">No vehicles yet. Type a name to create one.</div>` : "");
        box.hidden = false; q.setAttribute("aria-expanded", "true");
        box.querySelectorAll("[data-v]").forEach(b => b.onmousedown = e => { e.preventDefault(); o.onPick(VEH.find(v => v.id === b.dataset.v), ""); });
        const nb = box.querySelector("[data-new]"); if (nb) nb.onmousedown = e => { e.preventDefault(); creating = t; draw(); window.rnxReveal?.($("#rx-vcomp")); };
      };
      q.onfocus = show; q.oninput = show; q.onblur = () => setTimeout(() => { if (box.isConnected) { box.hidden = true; q.setAttribute("aria-expanded", "false"); } }, 150);
    };
    draw();
  }

  async function newVehicle() {
    let drive = "";
    const fld = ([k, l]) => `<div><label class="rx-f" for="rx-v-${k}">${l}</label><input id="rx-v-${k}" autocomplete="off"></div>`;
    const r = await sheet("Add your car", `<div class="rx-help" style="margin:0">It's on your page right away.</div>
      <div><label class="rx-f" for="rx-v-name">Car name <span style="color:var(--acc,#FF5A1F)">*</span></label><input id="rx-v-name" autocomplete="off" maxlength="80"></div>
      <button type="button" class="rx-link" id="rx-v-more" style="justify-self:start;color:var(--acc,#FF5A1F);font-weight:600;min-height:44px">+ Add car specs</button>
      <div id="rx-v-specs" hidden style="display:grid;gap:12px">
      ${VFIELDS.slice(0, 3).map(fld).join("")}
      <div><label class="rx-f" id="rx-dl">Drivetrain</label><div class="rx-seg" role="radiogroup" aria-labelledby="rx-dl" id="rx-ds">${Object.entries(DRIVE).map(([k, l]) => `<button type="button" role="radio" data-d="${k}" aria-checked="false">${l}</button>`).join("")}</div></div>
      <div class="rx-two">${VFIELDS.slice(3, 5).map(fld).join("")}</div><div class="rx-two">${VFIELDS.slice(5).map(fld).join("")}</div></div>
      <label class="rx-sug"><input type="checkbox" id="rx-v-sug"><span><b>Suggest this car for our library</b><small>We'll review it and add it for everyone.</small></span></label>`,
      { ok: "Add car", after() { $("#rx-v-more").onclick = () => { $("#rx-v-specs").hidden = false; $("#rx-v-more").remove(); $("#rx-v-" + VFIELDS[0][0])?.focus(); }; $$("#rx-ds button").forEach(b => b.onclick = () => { drive = drive === b.dataset.d ? "" : b.dataset.d; $$("#rx-ds button").forEach(x => x.setAttribute("aria-checked", x.dataset.d === drive)); }); },
        collect() { if (!need("#rx-v-name", "Give the car a name.")) return null; const row = { name: $("#rx-v-name").value.trim(), drivetrain: drive || null }; VFIELDS.forEach(([k]) => row[k] = $("#rx-v-" + k).value.trim() || null); row.suggested = !!$("#rx-v-sug")?.checked; return row; } });
    if (!r) return null;
    // already in the library under the same name (e.g. "Oreca-07" = "ORECA 07"): use it
    const ck = t => (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "").replace(/lmgt3/g, "gt3");
    const lib = VEH.find(v => v.status === "approved" && ck(v.name) === ck(r.name));
    if (lib && confirm(`${lib.name} is already in the whatsthelink library, with its specs. Use it?`)) return lib;
    try { const [v] = await ins("vehicles", { ...r, status: "pending", created_by_profile: R.profile.id }); VEH.push(v); return v; }
    catch (e) { alert("Couldn't add the car: " + e.message); return null; }
  }

  // ---------- partners ----------
  // what fans see for a partner (new logos have logo_url; older ones a white or original version)
  const spLogo = x => x.logo_url || (x.display === "white" ? (x.logo_white_url || x.logo_original_url) : (x.logo_original_url || x.logo_white_url)) || "";
  // partner: same logo box + editor as the athlete's own logo
  async function editPartner(sp) {
    const isNew = !sp;
    const PL = { url: sp ? spLogo(sp) : "", src: sp?.logo_original_url || "", mode: sp?.display || "white", pending: null };
    const plUrl = () => PL.pending ? (PL.pending.url || (PL.pending.url = URL.createObjectURL(PL.pending.out))) : PL.url;
    const IMG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>';
    const plHtml = () => `<div class="rx-phrow rx-lgrow"><div class="rx-lgbox">${rnxThumbBtn(rnxLogoThumb(plUrl(), "Partner logo"), "rx-plbox", plUrl() ? "Change logo" : "Add logo")}</div><div class="rx-phbtns"><button type="button" class="rx-b" id="rx-plg">${IMG} ${plUrl() ? "Change logo" : "Add logo"}</button>${plUrl() ? `<button type="button" class="rx-b" id="rx-plc">${PEN.replace("<svg", '<svg width="15" height="15"')} Adjust</button>` : ""}</div></div>`;
    // the partners bar as fans see it, with this logo in its place
    const others = [...R.sponsors].sort((a, b) => (a.sort || 0) - (b.sort || 0));
    const bar = () => { const l = others.map(x => x.id === sp?.id ? "me" : spLogo(x)).filter(Boolean); if (!l.includes("me")) l.push("me"); return l.slice(0, 6); };
    const ed = o => rnxLogoEditor({ label: "Partner logo", heading: o.file ? "Add the logo" : "Adjust the logo", partners: bar(), getToken: token, ...o });
    const r = await sheet(isNew ? "Add a partner" : "Edit partner", `
      <div class="rx-grp2">Logo</div><div id="rx-plw">${plHtml()}</div><div class="rx-help" style="margin-top:-6px">A logo file, a photo or a screenshot: we find the logo and remove the background. Works best on a plain background.</div>
      <div><label class="rx-f" for="rx-pn">Partner name</label><input id="rx-pn" value="${esc(sp?.name || "")}" autocomplete="off"></div>
      <div><label class="rx-f" for="rx-pl">Link</label><input id="rx-pl" value="${esc(sp?.link_url || "")}" inputmode="url" autocapitalize="off" autocomplete="off"><div class="rx-help">Optional. Where fans go when they tap the logo.</div></div>`,
      { ok: isNew ? "Add partner" : "Save", del: !isNew && ROLE === "owner" ? "Remove" : null, delText: `Remove ${sp?.name || "this partner"} from your page?`,
        after() { const bind = () => {
          $("#rx-plbox").onclick = () => $("#rx-plg").click();
          $("#rx-plg").onclick = async () => { const f = await pickFile(); if (!f) return; const x = await ed({ file: f, mode: PL.pending?.mode || PL.mode }); if (x) PL.pending = x; $("#rx-plw").innerHTML = plHtml(); bind(); };
          if ($("#rx-plc")) $("#rx-plc").onclick = async () => { const x = await ed({ src: PL.pending?.src || PL.src || "", current: plUrl(), mode: PL.pending?.mode || PL.mode }); if (x) PL.pending = { src: PL.pending?.src || null, out: x.out, mode: x.mode }; $("#rx-plw").innerHTML = plHtml(); bind(); };
        }; bind(); },
        collect() { if (!plUrl()) { alert("Add the partner's logo."); return null; } if (!need("#rx-pn", "Add the partner's name.")) return null; return { name: $("#rx-pn").value.trim(), link_url: toUrl("website", $("#rx-pl").value) || null }; } });
    if (!r) return;
    if (r.__delete) return save(() => api(`sponsors?id=eq.${sp.id}`, { method: "DELETE" }), "Partner removed");
    save(async () => {
      if (PL.pending) {
        const stamp = Date.now(), L = PL.pending;
        if (L.src) r.logo_original_url = await upload(L.src, `sponsors/${R.profile.id}-${stamp}-src.png`);
        r.logo_url = await upload(L.out, `sponsors/${R.profile.id}-${stamp}-${L.mode}.png`);
        r.logo_white_url = L.mode === "white" ? r.logo_url : null;
        r.display = L.mode;
      }
      if (isNew) await ins("sponsors", { ...r, profile_id: R.profile.id, sort: (R.sponsors.reduce((m, x) => Math.max(m, x.sort || 0), 0) + 1) });
      else await upd("sponsors", sp.id, r);
    }, isNew ? "Partner added" : "Saved");
  }
  async function movePartner(id, dir) {
    const list = [...R.sponsors].sort((a, b) => (a.sort || 0) - (b.sort || 0)), i = list.findIndex(x => x.id === id), j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    save(() => Promise.all(list.map((x, k) => upd("sponsors", x.id, { sort: k + 1 }))), "Order saved");
  }

  // ---------- your own events (tests, appearances…) ----------
  let tzLib = null;
  const loadTz = () => tzLib || (tzLib = new Promise(res => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tz-lookup@6.1.25/tz.js"; s.onload = () => res(window.tzlookup || null); s.onerror = () => res(null); document.head.appendChild(s); }));
  async function placeId(name, country) {
    name = (name || "").trim(); if (!name) return null;
    const [hit] = await api(`venues?name=ilike.${encodeURIComponent(name.replace(/[%*,()]/g, ""))}&select=id&limit=1`);
    if (hit) return hit.id;
    try { const same = await rpc("venue_match", { p_name: name }); if (same) return same; } catch (e) {}
    let lat = null, lng = null, tz = null, cc = null, city = null;
    try {
      const g = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&q=${encodeURIComponent([name, country].filter(Boolean).join(", "))}`, { headers: { "Accept-Language": "en" } }).then(r => r.json());
      if (g[0]) { lat = +g[0].lat; lng = +g[0].lon; const a = g[0].address || {}; city = a.town || a.city || a.village || a.county || null; cc = (a.country_code || "").toUpperCase() || null; if (!country && a.country) country = a.country; }
      const lib = await loadTz(); if (lib && lat != null) tz = lib(lat, lng);
    } catch (e) {}
    if (!tz) tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const [v] = await ins("venues", { name, city, country: country || "", country_code: cc, lat, lng, timezone: tz });
    return v.id;
  }
  const daysOf = (a, b) => { const out = []; if (!a || !b || b < a) return out; for (let t = new Date(a + "T12:00:00Z"); t <= new Date(b + "T12:00:00Z") && out.length < 31; t.setUTCDate(t.getUTCDate() + 1)) out.push(t.toISOString().slice(0, 10)); return out; };
  const dayLbl = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const flag = cc => cc && /^[A-Za-z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 127397 + c.charCodeAt(0))) : "";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTHS_L = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const rangeText = (a, b) => {
    if (!a) return "";
    b = b || a;
    const A = new Date(a + "T12:00:00Z"), B = new Date(b + "T12:00:00Z"), d = x => `${WD[x.getUTCDay()]} ${x.getUTCDate()}`, mo = x => MONTHS[x.getUTCMonth()];
    if (a === b) return `${d(A)} ${mo(A)} ${A.getUTCFullYear()}`;
    if (A.getUTCFullYear() !== B.getUTCFullYear()) return `${d(A)} ${mo(A)} ${A.getUTCFullYear()} – ${d(B)} ${mo(B)} ${B.getUTCFullYear()}`;
    return A.getUTCMonth() === B.getUTCMonth() ? `${d(A)} – ${d(B)} ${mo(B)} ${B.getUTCFullYear()}` : `${d(A)} ${mo(A)} – ${d(B)} ${mo(B)} ${B.getUTCFullYear()}`;
  };
  // one-box date range: tap the first day, then the last day
  function rangeCal(box, st) {
    const today = new Date().toISOString().slice(0, 10), Y = +today.slice(0, 4);
    let view = st.start ? [+st.start.slice(0, 4), +st.start.slice(5, 7) - 1] : [Y, +today.slice(5, 7) - 1];
    const draw = () => {
      const [y, m] = view, first = new Date(Date.UTC(y, m, 1)), lead = (first.getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      const years = [...new Set([Y, Y + 1, y])].sort();
      const inR = d => st.start && d >= st.start && d <= (st.end || st.start);
      const has = mm => st.start && (iso(y, mm, 31) >= st.start) && (iso(y, mm, 1) <= (st.end || st.start));
      let cells = ""; for (let i = 0; i < lead; i++) cells += `<span></span>`;
      for (let d = 1; d <= n; d++) {
        const k = iso(y, m, d), s = k === st.start, e = k === (st.end || st.start);
        cells += `<button type="button" data-d="${k}" class="${inR(k) ? "in" : ""}${s ? " s" : ""}${e ? " e" : ""}${k === today ? " t" : ""}" aria-pressed="${inR(k)}" aria-label="${dayLbl(k)} ${y}">${d}</button>`;
      }
      box.innerHTML = `<div class="rx-cal-top"><div class="rx-cal-yr" role="group" aria-label="Year">${years.map(v => `<button type="button" data-y="${v}" aria-pressed="${v === y}">${v}</button>`).join("")}</div>
        <div class="rx-cal-ms">${MONTHS.map((t, i) => `<button type="button" data-m="${i}" aria-pressed="${i === m}" class="${has(i) ? "dot" : ""}">${t}</button>`).join("")}</div></div>
        <div class="rx-cal-h"><button type="button" class="rx-cal-nav" data-nav="-1" aria-label="Previous month"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><b>${MONTHS_L[m]} ${y}</b><button type="button" class="rx-cal-nav" data-nav="1" aria-label="Next month"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>
        <div class="rx-cal-g">${["M", "T", "W", "T", "F", "S", "S"].map(w => `<i>${w}</i>`).join("")}${cells}</div>
        <div class="rx-cal-hint">${!st.start ? "Tap the first day" : st.picking ? "Tap the last day (or confirm a single day)" : "Tap a day to choose again"}</div>
        <div class="rx-cal-f"><button type="button" class="rx-b" data-cancel="1">Cancel</button><button type="button" class="rx-b pri" data-done="1"${st.start ? "" : " disabled"}>Confirm dates</button></div>`;
      const ms = box.querySelector('.rx-cal-ms [aria-pressed="true"]'); if (ms) ms.parentNode.scrollLeft = ms.offsetLeft - ms.parentNode.clientWidth / 2 + ms.clientWidth / 2;
    };
    box.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.y) view = [+b.dataset.y, view[1]];
      else if (b.dataset.m) view = [view[0], +b.dataset.m];
      else if (b.dataset.nav) { let [y, m] = view; m += +b.dataset.nav; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } view = [y, m]; }
      else if (b.dataset.d) {
        const d = b.dataset.d;
        if (!st.start || !st.picking) { st.start = d; st.end = d; st.picking = true; }
        else if (d < st.start) { st.start = d; st.end = d; }
        else { st.end = d; st.picking = false; }
        st.onChange();
      }
      draw();
    };
    draw();
    return { draw, show: d => { if (d) view = [+d.slice(0, 4), +d.slice(5, 7) - 1]; draw(); } };
  }
  // place search (OpenStreetMap): type and pick, the city and country fill in by themselves
  // Google Places first (through our server, the key stays secret); OpenStreetMap if Google isn't set up or fails
  let gSess = null, gOff = false;
  const gCall = async body => { const r = await fetch(`${C.url}/functions/v1/places`, { method: "POST", headers: { apikey: C.key, Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" }, body: JSON.stringify({ ...body, s: gSess }) }); const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || "places"); return j; };
  async function placeSearch(q) {
    if (!gOff) {
      try {
        gSess = gSess || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
        const j = await gCall({ action: "auto", q });
        return j.list.map(x => ({ gid: x.id, name: x.name, sub: x.sub, city: "", country: "", cc: "" }));
      } catch (e) { if (String(e.message) === "no_key") gOff = true; }
    }
    return osmSearch(q);
  }
  // after a Google pick: city, country, flag and position
  async function placeDetails(x) {
    if (!x.gid) return x;
    try { const d = await gCall({ action: "details", id: x.gid }); gSess = null; return { name: x.name, city: d.city, country: d.country, cc: d.cc, lat: d.lat, lng: d.lng, sub: x.sub }; }
    catch (e) { gSess = null; const [o] = await osmSearch([x.name, x.sub].filter(Boolean).join(", ")).catch(() => []); return o ? { ...o, name: x.name } : { name: x.name, city: "", country: (x.sub.split(",").pop() || "").trim(), cc: "" }; }
  }
  async function osmSearch(q) {
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=7&lang=en`).then(r => r.json());
    const seen = new Set();
    return (r.features || []).map(f => {
      const p = f.properties || {}, [lng, lat] = f.geometry?.coordinates || [];
      const street = [p.street, p.housenumber].filter(Boolean).join(" ");
      const name = p.name || street || p.city || "";
      const city = p.city || p.town || p.village || p.county || (["city", "town", "village"].includes(p.osm_value) ? p.name : "") || "";
      const sub = [street && street !== name ? street : "", city && city !== name ? city : "", p.country].filter(Boolean).join(", ");
      return { name, city, country: p.country || "", cc: (p.countrycode || "").toUpperCase(), lat, lng, sub };
    }).filter(x => x.name && !seen.has(x.name + x.sub) && seen.add(x.name + x.sub));
  }
  async function venueFor(loc) {
    if (!loc || !loc.name) return null;
    if (loc.id) return loc.id;
    if (loc.lat == null) return placeId(loc.name, loc.country || "");
    const [hit] = await api(`venues?name=eq.${encodeURIComponent(loc.name)}&country=eq.${encodeURIComponent(loc.country || "")}&select=id&limit=1`);
    if (hit) return hit.id;
    try { const same = await rpc("venue_match", { p_name: loc.name }); if (same) return same; } catch (e) {}
    let tz = null; try { const lib = await loadTz(); if (lib) tz = lib(loc.lat, loc.lng); } catch (e) {}
    const [v] = await ins("venues", { name: loc.name, city: loc.city || null, country: loc.country || "", country_code: loc.cc || null, lat: loc.lat, lng: loc.lng, timezone: tz || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" });
    return v.id;
  }
  const LI = {
    tv: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M10 10l4 2-4 2z" fill="currentColor"/></svg>',
    timing: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4M12 2v3"/></svg>',
    ticket: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/></svg>',
    flag: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
    link: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'
  };
  const CARI = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 15l1.6-4.2A2 2 0 0 1 6.5 9.5h8.3a2 2 0 0 1 1.5.7L19 13l1.6.5A1.5 1.5 0 0 1 21.7 15v1.5H3z"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="17" cy="16.5" r="1.8"/></svg>';
  const KEY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/></svg>';
  const PIN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  const CALI = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  // custom events: anything that isn't in an official championship calendar (tests, media, autograph sessions...)
  async function editEvent(ev) {
    const isNew = !ev;
    await loadLists();
    // car: optional. Quick picks = the athlete's own championship cars (with their livery photo)
    let car = ev?.vehicle_id ? { v: ev.vehicles || VEH.find(x => x.id === ev.vehicle_id), photo: ev.car_photo_url || "" } : null, carFile = null;
    const mine = []; for (const e of R.entries) if (e.vehicles && !mine.some(m => m.v.id === e.vehicles.id && m.photo === (e.car_photo_url || ""))) mine.push({ v: e.vehicles, photo: e.car_photo_url || "", from: `${e.series?.short_name || ""} ${e.year}`.trim() });
    const ses = ev ? await api(`sessions?event_id=eq.${ev.id}&select=*&order=local_start`) : [];
    const v = ev?.venues || null;
    const D = { start: ev?.start_date || "", end: ev?.end_date || "", picking: false, onChange: () => {} };
    let loc = v && v.name ? { id: ev.venue_id, name: v.name, city: v.city || "", country: v.country || "", cc: v.country_code || "" } : null;
    const hm = (t, add) => { const [h, m] = t.split(":").map(Number), x = (h * 60 + m + add) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
    let LK = (ev?.links || []).filter(l => l && l.url).map(l => ({ label: l.label || "", url: l.url })), lcomp = null;
    let S = ses.map(x => ({ day: x.local_start.slice(0, 10), start: x.local_start.slice(11, 16), end: x.duration_min && x.duration_min !== 60 ? hm(x.local_start.slice(11, 16), x.duration_min) : "", label: x.label }));
    const X = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const r = await sheet(isNew ? "Add a custom event" : "Edit custom event", `
      <div><label class="rx-f" for="rx-en">Name</label><input id="rx-en" value="${esc(ev?.name || "")}" autocomplete="off" autocorrect="off" data-form-type="other" data-1p-ignore enterkeyhint="done" maxlength="80" placeholder="e.g. Autograph session"><div class="rx-help">As fans will see it: a test, a media day, an autograph session…</div></div>
      <div><label class="rx-f" id="rx-dl">Dates</label><input type="hidden" id="rx-es" value="${esc(D.start)}"><input type="hidden" id="rx-ee" value="${esc(D.end)}">
        <button type="button" class="rx-field" id="rx-dbtn" aria-labelledby="rx-dl rx-dtx" aria-expanded="false">${CALI}<span id="rx-dtx"></span><em id="rx-dn"></em></button>
        <div class="rx-cal" id="rx-cal" hidden></div></div>
      <div><label class="rx-f" for="rx-eq">Location</label><input type="hidden" id="rx-eloc" value="">
        <div id="rx-lw"></div><div class="rx-help">Search a circuit, a venue, a city or an address. Optional.</div></div>
      <div><label class="rx-f">Vehicle</label><input type="hidden" id="rx-ecar" value=""><div id="rx-carw"></div></div>
      <div><label class="rx-f" for="rx-eno">Note on the card</label><input id="rx-eno" value="${esc(ev?.note || "")}" autocomplete="off" maxlength="90" placeholder="e.g. Free entry · Fan zone stand 4"><div class="rx-help">Optional. Shown under the event on your page.</div></div>
      <div><label class="rx-f">Links</label><input type="hidden" id="rx-ljson" value=""><div id="rx-lkw"></div></div>
      <div><label class="rx-f">Schedule</label><input type="hidden" id="rx-sjson" value=""><div id="rx-sw"></div></div>`,
      { ok: isNew ? "Add event" : "Save", del: !isNew && ROLE === "owner" ? "Delete" : null, delText: `Delete ${ev?.name || "this event"}?`,
        after() {
          // dates
          const cal = rangeCal($("#rx-cal"), D);
          const dText = () => { $("#rx-dtx").textContent = D.start ? rangeText(D.start, D.end) : "Choose the dates"; const n = daysOf(D.start, D.end || D.start).length; $("#rx-dn").textContent = n ? `${n} day${n > 1 ? "s" : ""}` : ""; $("#rx-dbtn").classList.toggle("empty", !D.start); $("#rx-es").value = D.start; $("#rx-ee").value = D.end || D.start; };
          let before = null;
          const openCal = on => { $("#rx-cal").hidden = !on; $("#rx-f").hidden = on; $("#rx-dbtn").setAttribute("aria-expanded", on); $("#rx-dbtn").classList.toggle("open", on); if (on) { before = { start: D.start, end: D.end }; cal.show(D.start); window.rnxReveal?.($("#rx-cal")); } };
          D.onChange = () => { dText(); if (comp !== null && comp < 0) comp = null; drawSched(); };
          $("#rx-cal").addEventListener("click", e => {
            if (e.target.closest("[data-done]")) { D.picking = false; if (D.start && !D.end) D.end = D.start; dText(); drawSched(); openCal(false); $("#rx-dbtn").focus(); }
            else if (e.target.closest("[data-cancel]")) { if (before) { D.start = before.start; D.end = before.end; } D.picking = false; dText(); drawSched(); openCal(false); $("#rx-dbtn").focus(); }
          });
          $("#rx-dbtn").onclick = () => openCal($("#rx-cal").hidden);
          dText();
          // location
          let tmr = null, seq = 0;
          const drawLoc = () => {
            $("#rx-eloc").value = loc ? JSON.stringify([loc.name, loc.city, loc.country]) : "";
            $("#rx-lw").innerHTML = loc
              ? `<div class="rx-loc"><span class="rx-loc-i">${PIN}</span><span class="rx-loc-t"><b>${esc(loc.name)}</b><small>${esc([loc.city !== loc.name ? loc.city : "", loc.country].filter(Boolean).join(", "))} ${flag(loc.cc)}</small></span><button type="button" class="rx-link" id="rx-lch">Change</button></div>`
              : `<div class="rx-srch">${PIN}<input id="rx-eq" autocomplete="off" placeholder="Search a place" role="combobox" aria-expanded="false" aria-controls="rx-lres" aria-autocomplete="list"></div><div class="rx-lres" id="rx-lres" role="listbox" hidden></div>`;
            if (loc) { $("#rx-lch").onclick = () => { loc = null; drawLoc(); $("#rx-eq").focus(); }; return; }
            const q = $("#rx-eq"), box = $("#rx-lres");
            const show = (list, text) => {
              box.hidden = false; q.setAttribute("aria-expanded", "true");
              box.innerHTML = (list.length ? list.map((x, i) => `<button type="button" role="option" data-i="${i}"><span class="rx-loc-i">${PIN}</span><span class="rx-loc-t"><b>${esc(x.name)}</b><small>${esc(x.sub)} ${flag(x.cc)}</small></span></button>`).join("") : `<div class="rx-lres-m">${text}</div>`)
                + `<button type="button" class="rx-lres-own" data-own="1">Use “${esc(q.value.trim())}” as it is</button><div class="rx-lres-c">${list.some(x => x.gid) ? "Powered by Google" : "Places © OpenStreetMap"}</div>`;
              box.querySelectorAll("[data-i]").forEach(b => b.onclick = async () => { const x = list[+b.dataset.i]; if (x.gid) { b.disabled = true; b.querySelector("small").textContent = "Getting the address…"; } loc = await placeDetails(x); drawLoc(); });
              box.querySelector("[data-own]").onclick = () => { loc = { name: q.value.trim(), city: "", country: "", cc: "" }; drawLoc(); };
            };
            q.oninput = () => {
              clearTimeout(tmr); const t = q.value.trim();
              if (t.length < 2) { box.hidden = true; q.setAttribute("aria-expanded", "false"); return; }
              tmr = setTimeout(async () => { const my = ++seq; show([], "Searching…"); try { const l = await placeSearch(t); if (my === seq) show(l, "No place found. Try another spelling, or use it as it is."); } catch (e) { if (my === seq) show([], "Search isn't available right now."); } }, 260);
            };
            q.onkeydown = e => { if (e.key === "ArrowDown") { e.preventDefault(); box.querySelector("button")?.focus(); } };
            box.onkeydown = e => { const bs = [...box.querySelectorAll("button")], i = bs.indexOf(document.activeElement); if (e.key === "ArrowDown") { e.preventDefault(); bs[Math.min(bs.length - 1, i + 1)]?.focus(); } if (e.key === "ArrowUp") { e.preventDefault(); (i > 0 ? bs[i - 1] : q).focus(); } };
          };
          drawLoc();
          // car
          const drawCar = () => {
            $("#rx-ecar").value = car ? car.v.id + "|" + (carFile ? "new" : car.photo) : "";
            if (car) {
              const img = carFile ? URL.createObjectURL(carFile) : car.photo;
              $("#rx-carw").innerHTML = `<div class="rx-loc rx-carc">${img ? `<img src="${esc(img)}" alt="">` : `<span class="rx-loc-i">${CARI}</span>`}<span class="rx-loc-t"><b>${esc(car.v.name)}</b><small><button type="button" class="rx-link" id="rx-ecph">${img ? "Change photo" : "Add photo"}</button></small></span><button type="button" class="rx-link" id="rx-ecx">Remove</button></div><div class="rx-help">Fans see it next to Schedule on the card.</div>`;
              $("#rx-ecx").onclick = () => { car = null; carFile = null; drawCar(); };
              $("#rx-ecph").onclick = async () => { const f = await pickFile(); if (f) { carFile = f; drawCar(); } };
              return;
            }
            vehPicker($("#rx-carw"), { mine, onPick: (v, photo) => { car = { v, photo }; carFile = null; drawCar(); } });
          };
          drawCar();
          // links: Where to watch, Live timing, Tickets... or anything
          const linkIcon = l => { const t = (l || "").toLowerCase(); return /watch|stream|tv|live stream|broadcast/.test(t) ? LI.tv : /timing|live tim|tracker/.test(t) ? LI.timing : /ticket/.test(t) ? LI.ticket : /result|standing/.test(t) ? LI.flag : LI.link; };
          const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };
          function drawLinks() {
            $("#rx-ljson").value = JSON.stringify(LK);
            let h = LK.map((l, i) => i === lcomp ? "" : `<button type="button" class="rx-srow2 rx-lrow" data-l="${i}"><span class="lic">${linkIcon(l.label)}</span><span class="lb">${esc(l.label)}<small>${esc(host(l.url))}</small></span>${CHEV}</button>`).join("");
            if (lcomp !== null) {
              const l = lcomp >= 0 ? LK[lcomp] : { label: "", url: "" };
              h += `<div class="rx-comp" id="rx-lcomp"><b class="rx-comp-t">${lcomp >= 0 ? "Change link" : "New link"}</b>
                <label class="rx-cl">Button text<input id="rx-lname" value="${esc(l.label)}" maxlength="30" placeholder="e.g. Watch live, Live timing, Tickets" autocomplete="off" autocorrect="off" enterkeyhint="next" data-form-type="other" data-1p-ignore></label>
                <label class="rx-cl">Link<input id="rx-lurl" type="url" value="${esc(l.url)}" inputmode="url" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="https://" enterkeyhint="done" data-form-type="other" data-1p-ignore></label>
                <div class="rx-comp-f">${lcomp >= 0 ? `<button type="button" class="rx-link bad" id="rx-lrm">Remove</button>` : ""}<span style="flex:1"></span><button type="button" class="rx-b" id="rx-lcx">Cancel</button><button type="button" class="rx-b pri" id="rx-lok">${lcomp >= 0 ? "Save link" : "Add link"}</button></div></div>`;
            } else if (LK.length < 8) h += `<button type="button" class="rx-b rx-add-s" id="rx-lon">${PLUS.replace("<svg", '<svg width="16" height="16"')} ${LK.length ? "Add another link" : "Add a link"}</button>`;
            h += `<div class="rx-help">${LK.length ? "Shown as buttons on the event card. Tap one to change it." : "Optional. Any link you want, shown as a button on the event card."}</div>`;
            $("#rx-lkw").innerHTML = h;
            if ($("#rx-lon")) $("#rx-lon").onclick = () => { lcomp = -1; drawLinks(); $("#rx-lname").focus(); window.rnxReveal?.($("#rx-lcomp")); };
            $$("#rx-lkw [data-l]").forEach(b => b.onclick = () => { lcomp = +b.dataset.l; drawLinks(); window.rnxReveal?.($("#rx-lcomp")); });
            if (lcomp === null) return;
            $("#rx-lname").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#rx-lurl").focus(); } };
            $("#rx-lurl").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#rx-lok").click(); } };
            $("#rx-lcx").onclick = () => { lcomp = null; drawLinks(); };
            if ($("#rx-lrm")) $("#rx-lrm").onclick = () => { LK.splice(lcomp, 1); lcomp = null; drawLinks(); };
            $("#rx-lok").onclick = () => {
              const bad = el => { el.classList.remove("rx-shake"); void el.offsetWidth; el.classList.add("rx-shake"); el.focus(); };
              const name = $("#rx-lname").value.trim(), raw = $("#rx-lurl").value.trim();
              if (!name) return bad($("#rx-lname"));
              const url = /^https?:\/\//i.test(raw) ? raw : raw ? "https://" + raw.replace(/^\/+/, "") : "";
              if (!/^https?:\/\/[^\s/]+\.[^\s]{2,}/i.test(url)) return bad($("#rx-lurl"));
              const item = { label: name, url };
              if (lcomp >= 0) LK[lcomp] = item; else LK.push(item);
              lcomp = null; drawLinks();
            };
          }
          drawLinks();
          // schedule: a clean list, and one small form to add or change a time
          let comp = null; // null = closed, -1 = new time, n = editing S[n]
          const TIMES = []; for (let m = 0; m < 1440; m += 15) TIMES.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
          const opts = (sel, first) => { const l = sel && !TIMES.includes(sel) ? [...TIMES, sel].sort() : TIMES; return (first ? `<option value="">${first}</option>` : "") + l.map(t => `<option value="${t}"${t === sel ? " selected" : ""}>${HM(t)}</option>`).join(""); };
          const sortS = () => S.sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start));
          function drawSched() {
            const days = daysOf(D.start, D.end || D.start);
            $("#rx-sjson").value = JSON.stringify(S);
            const off = S.filter(x => !days.includes(x.day));
            const list = days.filter(d => S.some(x => x.day === d)).map(d => `<div class="rx-sday"><div class="rx-sday-h"><b>${dayLbl(d)}</b></div>${S.map((x, i) => x.day === d && i !== comp ? `<button type="button" class="rx-srow2" data-e="${i}"><span class="tm">${esc(HM(x.start))}${x.end ? `<small>– ${esc(HM(x.end))}</small>` : ""}</span><span class="lb">${esc(x.label)}</span>${CHEV}</button>` : "").join("")}</div>`).join("");
            let html = list + (off.length ? `<div class="rx-help warn">${off.length} time${off.length > 1 ? "s are" : " is"} outside the new dates and won't be saved.</div>` : "");
            if (comp !== null) {
              const x = comp >= 0 ? S[comp] : { day: (S.length && days.includes(S[S.length - 1].day) ? S[S.length - 1].day : days[0]), start: S.length ? S[S.length - 1].end || hm(S[S.length - 1].start, 60) : "09:00", end: "", label: "" };
              html += `<div class="rx-comp" id="rx-comp"><b class="rx-comp-t">${comp >= 0 ? "Change time" : "New time"}</b>
                ${days.length > 1 ? `<div class="rx-chips" role="radiogroup" aria-label="Day">${days.map(d => `<button type="button" role="radio" data-day="${d}" aria-checked="${d === x.day}">${dayLbl(d).replace(/ \w+$/, "")}<small>${MONTHS[+d.slice(5, 7) - 1]}</small></button>`).join("")}</div>` : ""}
                <label class="rx-cl">What<input id="rx-cw" value="${esc(x.label)}" placeholder="e.g. Autograph session" maxlength="60" autocomplete="off" enterkeyhint="done" data-form-type="other" data-1p-ignore></label>
                <div class="rx-c2"><label class="rx-cl">Starts<select id="rx-cs">${opts(x.start, "Choose")}</select></label><label class="rx-cl">Ends<select id="rx-ce">${opts(x.end, "No end time")}</select></label></div>
                <div class="rx-comp-f">${comp >= 0 ? `<button type="button" class="rx-link bad" id="rx-crm">Remove</button>` : ""}<span style="flex:1"></span><button type="button" class="rx-b" id="rx-ccx">Cancel</button><button type="button" class="rx-b pri" id="rx-cok">${comp >= 0 ? "Save time" : "Add time"}</button></div></div>`;
            } else if (days.length) {
              html += `<button type="button" class="rx-b rx-add-s" id="rx-son">${PLUS.replace("<svg", '<svg width="16" height="16"')} ${S.length ? "Add another time" : "Add a time"}</button>`;
            }
            html += `<div class="rx-help">${days.length ? (S.length ? "Local time at the place. Tap a time to change it." : "Optional. Times fans can add to their calendar.") : "Choose the dates first."}</div>`;
            $("#rx-sw").innerHTML = html;
            if ($("#rx-son")) $("#rx-son").onclick = () => { comp = -1; drawSched(); $("#rx-cw").focus(); $("#rx-comp").scrollIntoView({ block: "nearest", behavior: "smooth" }); };
            $$("#rx-sw [data-e]").forEach(b => b.onclick = () => { comp = +b.dataset.e; drawSched(); $("#rx-comp").scrollIntoView({ block: "nearest", behavior: "smooth" }); });
            if (comp === null) return;
            let day = comp >= 0 ? S[comp].day : $('#rx-comp [aria-checked="true"]')?.dataset.day || days[0];
            $$("#rx-comp [data-day]").forEach(b => b.onclick = () => { day = b.dataset.day; $$("#rx-comp [data-day]").forEach(o => o.setAttribute("aria-checked", o === b)); });
            $("#rx-cs").onchange = () => { const s = $("#rx-cs").value, e = $("#rx-ce").value; if (e && s && e <= s) $("#rx-ce").value = ""; };
            $("#rx-cw").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#rx-cw").blur(); } };
            $("#rx-ccx").onclick = () => { comp = null; drawSched(); };
            if ($("#rx-crm")) $("#rx-crm").onclick = () => { S.splice(comp, 1); comp = null; drawSched(); };
            $("#rx-cok").onclick = () => {
              const w = $("#rx-cw").value.trim(), s = $("#rx-cs").value, e = $("#rx-ce").value;
              const bad = el => { el.classList.remove("rx-shake"); void el.offsetWidth; el.classList.add("rx-shake"); el.focus(); };
              if (!w) return bad($("#rx-cw"));
              if (!s) return bad($("#rx-cs"));
              const item = { day, start: s, end: e, label: w };
              if (comp >= 0) S[comp] = item; else S.push(item);
              sortS(); comp = null; drawSched();
            };
          }
          drawSched();
        },
        collect() {
          if (!need("#rx-en", "Give the event a name.")) return null;
          if (!D.start) { alert("Choose the dates."); $("#rx-dbtn").focus(); return null; }
          const days = daysOf(D.start, D.end || D.start);
          if ($("#rx-lcomp")) { alert("Save or cancel the open link first."); window.rnxReveal?.($("#rx-lcomp")); return null; }
          if ($("#rx-comp")) { alert("Add or cancel the time you're editing in the schedule first."); $("#rx-comp").scrollIntoView({ block: "nearest" }); return null; }
          const times = S.filter(x => days.includes(x.day));
          if (times.length && !loc) { alert("Add the location, so the times are in the right local time."); $("#rx-eq")?.focus(); return null; }
          return { name: $("#rx-en").value.trim(), start_date: D.start, end_date: D.end || D.start, year: +D.start.slice(0, 4), note: $("#rx-eno").value.trim() || null, links: LK, vehicle_id: car?.v?.id || null, car_photo_url: car ? car.photo || null : null, loc, times };
        } });
    if (!r) return;
    if (r.__delete) return save(() => api(`events?id=eq.${ev.id}`, { method: "DELETE" }), "Event deleted");
    save(async () => {
      const { loc: L, times, ...row2 } = r;
      row2.venue_id = await venueFor(L);
      if (row2.vehicle_id && carFile) row2.car_photo_url = await upload(await safePicture(carFile, false, 1600), `cars/${R.profile.id}-${Date.now()}.jpg`);
      let id = ev?.id;
      if (isNew) { const [n] = await ins("events", { ...row2, kind: "other", owner_profile_id: R.profile.id }); id = n.id; }
      else await upd("events", ev.id, { ...row2, updated_at: new Date().toISOString() });
      await api(`sessions?event_id=eq.${id}`, { method: "DELETE" });
      const mins = x => { if (!x.end) return 60; const [a, b] = [x.start, x.end].map(t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; }); return ((b - a) + 1440) % 1440 || 60; };
      if (times.length) await ins("sessions", times.map(x => ({ event_id: id, type: "other", label: x.label.trim(), local_start: `${x.day}T${x.start}:00`, duration_min: mins(x) })));
    }, isNew ? "Event added" : "Saved");
  }

  // ---------- a championship race, made yours: own schedule items, hidden official sessions, own links ----------
  // Personal to this page: other athletes in the same race never see any of it. Official times can't be changed
  // (they keep following the championship); a wrong one is reported to us.
  async function customizeRace(ev) {
    const eid = ev.uuid, nm = typeof ev.name === "object" ? (ev.name.en || "") : (ev.name || "");
    const days = daysOf(ev.s, ev.e || ev.s);
    const ov = (R.overrides || []).find(o => o.event_id === eid) || {};
    const en = (R.entries || []).find(x => x.series?.slug === ev.series);
    const ck = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const mc = en?.category && (en.series?.classes || []).some(c => ck(c) === ck(en.category)) ? ck(en.category) : "";
    const [off0, mine0] = await Promise.all([
      api(`session_times?event_id=eq.${eid}&select=id,label,local_start,duration_min,classes&order=local_start`).catch(() => []),
      api(`profile_sessions?profile_id=eq.${R.profile.id}&event_id=eq.${eid}&select=*&order=local_start`).catch(() => [])
    ]);
    const OFF = off0.filter(x => !mc || !(x.classes || []).length || x.classes.some(c => ck(c) === mc));
    const HID = new Set(ov.hidden_sessions || []);
    const hm = (t, add) => { const [h, m] = t.split(":").map(Number), x = (h * 60 + m + add) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
    const mins = (a, b) => { const [h1, m1] = a.split(":").map(Number), [h2, m2] = b.split(":").map(Number); return ((h2 * 60 + m2) - (h1 * 60 + m1) + 1440) % 1440 || 60; };
    let S = mine0.map(x => ({ day: x.local_start.slice(0, 10), start: x.local_start.slice(11, 16), end: hm(x.local_start.slice(11, 16), x.duration_min || 60), label: x.label }));
    let LK = (ov.links || []).filter(l => l && l.url).map(l => ({ label: l.label || "", url: l.url }));
    let comp = null, lcomp = null, rep = false;
    const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
    const TIMES = []; for (let m = 0; m < 1440; m += 15) TIMES.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
    const opts = (sel, first) => { const l = sel && !TIMES.includes(sel) ? [...TIMES, sel].sort() : TIMES; return (first ? `<option value="">${first}</option>` : "") + l.map(t => `<option value="${t}"${t === sel ? " selected" : ""}>${HM(t)}</option>`).join(""); };
    const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };
    const bad = el => { el.classList.remove("rx-shake"); void el.offsetWidth; el.classList.add("rx-shake"); el.focus(); };
    const r = await sheet(nm, `
      <div class="rx-cu" id="rx-cuS"></div>
      <div class="rx-cu" id="rx-cuL"></div>`,
      { ok: "Save", label: "Customize race",
        after() {
          function drawS() {
            const rows = [...OFF.map(x => ({ o: x, day: x.local_start.slice(0, 10), start: x.local_start.slice(11, 16), end: hm(x.local_start.slice(11, 16), x.duration_min || 60), label: x.label })),
              ...S.map((x, i) => ({ i, ...x }))].sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start));
            const ds = [...new Set([...days, ...rows.map(x => x.day)])].sort();
            let h = ds.filter(d => rows.some(x => x.day === d)).map(d => `<div class="rx-sday"><div class="rx-sday-h"><b>${dayLbl(d)}</b></div>${rows.filter(x => x.day === d && !(x.i !== undefined && x.i === comp)).map(x => x.o
              ? `<div class="rx-srow2 rx-cu-off${HID.has(x.o.id) ? " is-hid" : ""}"><span class="tm">${esc(HM(x.start))}</span><span class="lb">${esc(x.label)}${HID.has(x.o.id) ? "<small>Hidden</small>" : ""}</span><button type="button" class="rx-cu-eye" data-h="${x.o.id}" aria-pressed="${HID.has(x.o.id)}" aria-label="${HID.has(x.o.id) ? "Show" : "Hide"} ${esc(x.label)}" title="${HID.has(x.o.id) ? "Show" : "Hide"}">${HID.has(x.o.id) ? EYE_OFF : EYE}</button></div>`
              : `<button type="button" class="rx-srow2" data-e="${x.i}"><span class="tm">${esc(HM(x.start))}</span><span class="lb">${esc(x.label)}<small>Yours</small></span>${CHEV}</button>`).join("")}</div>`).join("");
            h = `<div class="rx-cu-h"><label class="rx-f">Schedule</label>${comp === null ? `<button type="button" class="rx-cu-add" id="rx-son">${PLUS} Add your own</button>` : ""}</div>` + h;
            if (!rows.length) h += `<div class="rx-help">No official times yet.</div>`;
            if (comp !== null) {
              const x = comp >= 0 ? S[comp] : { day: days[0], start: "10:00", end: "11:00", label: "" };
              h += `<div class="rx-comp" id="rx-comp"><b class="rx-comp-t">${comp >= 0 ? "Edit" : "Add your own"}</b>
                ${days.length > 1 ? `<div class="rx-chips" role="radiogroup" aria-label="Day">${days.map(d => `<button type="button" role="radio" data-day="${d}" aria-checked="${d === x.day}">${dayLbl(d).replace(/ \w+$/, "")}<small>${MONTHS[+d.slice(5, 7) - 1]}</small></button>`).join("")}</div>` : ""}
                <label class="rx-cl">What<input id="rx-cw" value="${esc(x.label)}" placeholder="e.g. Autograph session" maxlength="60" autocomplete="off" enterkeyhint="done" data-form-type="other" data-1p-ignore></label>
                <div class="rx-c2"><label class="rx-cl">Starts <small class="rx-lt">local</small><select id="rx-cs">${opts(x.start, "Choose")}</select></label><label class="rx-cl">Ends<select id="rx-ce">${opts(x.end, "Choose")}</select></label></div>
                <div class="rx-comp-f">${comp >= 0 ? `<button type="button" class="rx-link bad" id="rx-crm">Remove</button>` : ""}<span style="flex:1"></span><button type="button" class="rx-b" id="rx-ccx">Cancel</button><button type="button" class="rx-b pri" id="rx-cok">${comp >= 0 ? "Save time" : "Add time"}</button></div></div>`;
            }
            h += rep ? `<div class="rx-comp" id="rx-rep"><b class="rx-comp-t">Report a wrong time</b><label class="rx-cl">What's wrong?<textarea id="rx-rept" maxlength="500" rows="2" placeholder="e.g. Qualifying is at 15:10, not 14:10"></textarea></label>
                <div class="rx-comp-f"><span style="flex:1"></span><button type="button" class="rx-b" id="rx-repx">Cancel</button><button type="button" class="rx-b pri" id="rx-repok">Send</button></div></div>`
              : OFF.length ? `<button type="button" class="rx-rep" id="rx-repon">Report a wrong time</button>` : "";
            $("#rx-cuS").innerHTML = h;
            $$("#rx-cuS [data-h]").forEach(b => b.onclick = () => { const id = b.dataset.h; HID.has(id) ? HID.delete(id) : HID.add(id); drawS(); });
            $$("#rx-cuS [data-e]").forEach(b => b.onclick = () => { comp = +b.dataset.e; drawS(); window.rnxReveal?.($("#rx-comp")); });
            if ($("#rx-son")) $("#rx-son").onclick = () => { comp = -1; drawS(); $("#rx-cw").focus(); window.rnxReveal?.($("#rx-comp")); };
            if ($("#rx-repon")) $("#rx-repon").onclick = () => { rep = true; drawS(); $("#rx-rept").focus(); window.rnxReveal?.($("#rx-rep")); };
            if (rep) {
              $("#rx-repx").onclick = () => { rep = false; drawS(); };
              $("#rx-repok").onclick = async () => {
                const t = $("#rx-rept").value.trim(); if (t.length < 2) return bad($("#rx-rept"));
                $("#rx-repok").disabled = true; $("#rx-repok").textContent = "Sending…";
                try { await ins("time_reports", { profile_id: R.profile.id, event_id: eid, message: t }); rep = false; drawS(); $("#rx-repon")?.replaceWith(Object.assign(document.createElement("div"), { className: "rx-rep is-done", textContent: "Sent. Thanks!" })); }
                catch (e) { $("#rx-repok").disabled = false; $("#rx-repok").textContent = "Send"; alert("Couldn't send: " + e.message); }
              };
            }
            if (comp === null) return;
            let day = comp >= 0 ? S[comp].day : days[0];
            $$("#rx-comp [data-day]").forEach(b => b.onclick = () => { day = b.dataset.day; $$("#rx-comp [data-day]").forEach(o => o.setAttribute("aria-checked", o === b)); });
            $("#rx-cs").onchange = () => { const s = $("#rx-cs").value; if (s && (!$("#rx-ce").value || $("#rx-ce").value <= s)) $("#rx-ce").value = hm(s, 60); };
            $("#rx-cw").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#rx-cw").blur(); } };
            $("#rx-ccx").onclick = () => { comp = null; drawS(); };
            if ($("#rx-crm")) $("#rx-crm").onclick = () => { S.splice(comp, 1); comp = null; drawS(); };
            $("#rx-cok").onclick = () => {
              const w = $("#rx-cw").value.trim(), s = $("#rx-cs").value, e = $("#rx-ce").value;
              if (!w) return bad($("#rx-cw")); if (!s) return bad($("#rx-cs")); if (!e) return bad($("#rx-ce"));
              const item = { day, start: s, end: e, label: w };
              if (comp >= 0) S[comp] = item; else S.push(item);
              comp = null; drawS();
            };
          }
          function drawL() {
            let h = `<div class="rx-cu-h"><label class="rx-f">Links</label>${lcomp === null && LK.length < 8 ? `<button type="button" class="rx-cu-add" id="rx-lon">${PLUS} Add link</button>` : ""}</div>` + LK.map((l, i) => i === lcomp ? "" : `<button type="button" class="rx-srow2 rx-lrow" data-l="${i}"><span class="lic">${LI.link}</span><span class="lb">${esc(l.label)}<small>${esc(host(l.url))}</small></span>${CHEV}</button>`).join("");
            if (lcomp !== null) {
              const l = lcomp >= 0 ? LK[lcomp] : { label: "", url: "" };
              h += `<div class="rx-comp" id="rx-lcomp"><b class="rx-comp-t">${lcomp >= 0 ? "Change link" : "New link"}</b>
                <label class="rx-cl">Button text<input id="rx-lname" value="${esc(l.label)}" maxlength="30" placeholder="e.g. Team live stream, Onboard, Tickets" autocomplete="off" autocorrect="off" enterkeyhint="next" data-form-type="other" data-1p-ignore></label>
                <label class="rx-cl">Link<input id="rx-lurl" type="url" value="${esc(l.url)}" inputmode="url" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="https://" enterkeyhint="done" data-form-type="other" data-1p-ignore></label>
                <div class="rx-comp-f">${lcomp >= 0 ? `<button type="button" class="rx-link bad" id="rx-lrm">Remove</button>` : ""}<span style="flex:1"></span><button type="button" class="rx-b" id="rx-lcx">Cancel</button><button type="button" class="rx-b pri" id="rx-lok">${lcomp >= 0 ? "Save link" : "Add link"}</button></div></div>`;
            }
            $("#rx-cuL").innerHTML = h;
            if ($("#rx-lon")) $("#rx-lon").onclick = () => { lcomp = -1; drawL(); $("#rx-lname").focus(); window.rnxReveal?.($("#rx-lcomp")); };
            $$("#rx-cuL [data-l]").forEach(b => b.onclick = () => { lcomp = +b.dataset.l; drawL(); window.rnxReveal?.($("#rx-lcomp")); });
            if (lcomp === null) return;
            $("#rx-lname").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#rx-lurl").focus(); } };
            $("#rx-lurl").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#rx-lok").click(); } };
            $("#rx-lcx").onclick = () => { lcomp = null; drawL(); };
            if ($("#rx-lrm")) $("#rx-lrm").onclick = () => { LK.splice(lcomp, 1); lcomp = null; drawL(); };
            $("#rx-lok").onclick = () => {
              const name = $("#rx-lname").value.trim(), raw = $("#rx-lurl").value.trim();
              if (!name) return bad($("#rx-lname"));
              const url = /^https?:\/\//i.test(raw) ? raw : raw ? "https://" + raw.replace(/^\/+/, "") : "";
              if (!/^https?:\/\/[^\s/]+\.[^\s]{2,}/i.test(url)) return bad($("#rx-lurl"));
              if (lcomp >= 0) LK[lcomp] = { label: name, url }; else LK.push({ label: name, url });
              lcomp = null; drawL();
            };
          }
          drawS(); drawL();
        },
        collect() {
          if ($("#rx-comp")) { alert("Save or cancel the open time first."); window.rnxReveal?.($("#rx-comp")); return null; }
          if ($("#rx-lcomp")) { alert("Save or cancel the open link first."); window.rnxReveal?.($("#rx-lcomp")); return null; }
          return { ok: true };
        } });
    if (!r) return;
    save(async () => {
      await api("event_overrides?on_conflict=profile_id,event_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ profile_id: R.profile.id, event_id: eid, links: LK, hidden_sessions: [...HID] }) });
      await api(`profile_sessions?profile_id=eq.${R.profile.id}&event_id=eq.${eid}`, { method: "DELETE" });
      if (S.length) await ins("profile_sessions", S.map(x => ({ profile_id: R.profile.id, event_id: eid, label: x.label, local_start: `${x.day}T${x.start}:00`, duration_min: mins(x.start, x.end) })));
    }, "Saved");
  }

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
  #rx-gatebar{bottom:calc(90px + env(safe-area-inset-bottom)) !important}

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
  .wt-slide canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}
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
  .wt-car{--cw:max(180px,min(60vw,290px,calc((100vh - 400px) * .5625)))}
  @supports (height:100dvh){.wt-car{--cw:max(180px,min(60vw,290px,calc((100dvh - 400px) * .5625)))}}
  @media (min-width:900px){.wt-car,.wt-car[class]{--cw:max(200px,min(290px,calc((100vh - 400px) * .5625)))}}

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
    const p = R.profile, photo = p.photo_url || p.hero_url;
    const st = document.createElement("style"); st.textContent = TAB_CSS; document.head.appendChild(st);
    const bar = document.createElement("nav"); bar.className = "rx-tabs"; bar.setAttribute("aria-label", "Editor"); bar.setAttribute("role", "tablist");
    const initials = ((p.first_name || p.display_name || "?")[0] || "?").toUpperCase();
    bar.innerHTML = `<span class="rx-ind" aria-hidden="true"></span>
      <button class="rx-tab" role="tab" id="rx-tab-page" data-t="page" aria-selected="true" aria-label="My page"><span class="rx-ticon">${TAB_ICONS.page(true)}</span><span class="rx-ttip">My page</span></button>
      <button class="rx-tab" role="tab" id="rx-tab-share" data-t="share" aria-selected="false" aria-label="Share"><span class="rx-ticon">${TAB_ICONS.share(false)}</span><span class="rx-ttip">Share</span></button>
      <button class="rx-tab" role="tab" id="rx-tab-acct" data-t="acct" aria-selected="false" aria-label="Account"><span class="rx-tav" style="${photo ? `background-image:url('${esc(photo)}')` : ""}">${photo ? "" : esc(initials)}</span><span class="rx-ttip">Account</span></button>
      <span class="rx-tsep" aria-hidden="true"></span><button type="button" class="rx-prevb" id="rx-prev" aria-label="Preview your page as fans see it">${EYE}<span>Preview</span></button>`;
    document.body.appendChild(bar);
    bar.querySelector("#rx-prev").onclick = () => { if (cur !== "page") select("page"); ctx.preview(true); };
    // an orange dot on Share during race week (7 days before a race until its last day)
    const soon = (R.events || []).some(e => e.e >= TODAY && (new Date(e.s + "T12:00:00Z") - new Date(TODAY + "T12:00:00Z")) / 864e5 <= 7);
    if (soon) $("#rx-tab-share").insertAdjacentHTML("beforeend", `<i class="rx-tdot" aria-hidden="true"></i>`);

    const panes = {};
    let cur = "page";
    const ind = bar.querySelector(".rx-ind");
    function select(t, opt = {}) {
      if (t === cur && !opt.force) { if (t !== "page") panes[t]?.scrollTo({ top: 0, behavior: "smooth" }); else window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      cur = t;
      const i = ["page", "share", "acct"].indexOf(t);
      ind.style.transform = `translateX(${i * 64}px)`;
      bar.querySelectorAll(".rx-tab").forEach(b => {
        const on = b.dataset.t === t; b.setAttribute("aria-selected", String(on));
        if (TAB_ICONS[b.dataset.t]) b.querySelector(".rx-ticon").innerHTML = TAB_ICONS[b.dataset.t](on);
      });
      if (t !== "page" && !panes[t]) panes[t] = t === "share" ? shareStudio(ctx) : accountPane(ctx);
      Object.entries(panes).forEach(([k, el]) => el.classList.toggle("on", k === t));
      document.documentElement.classList.toggle("wt-pane-on", t !== "page");
      if (t === "share") panes.share.__open?.();
      try { history.replaceState(null, "", t === "page" ? location.pathname + location.search : "#" + t); } catch (e) {}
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
    const p = R.profile, photo = p.photo_url || p.hero_url;
    const initials = ((p.first_name || "?")[0] + ((p.last_name || (p.display_name || "").split(" ").slice(1).join(" "))[0] || "")).toUpperCase();
    const others = MEMBERS.filter(x => x.profiles && x.profiles.id !== p.id);
    const ls = [...document.querySelectorAll(".lang [data-lang]")];
    const LN = { en: ["🇬🇧", "English"], fr: ["🇫🇷", "Français"] };
    const curL = (ls.find(l => l.getAttribute("aria-pressed") === "true") || ls[0])?.dataset.lang;
    const url = R.pageUrl, short = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const el = pane("rx-pane-acct", `
      <h1 class="wt-ph-t">Account</h1><p class="wt-ph-s">Your profile, subscription and settings.</p>
      <div class="wt-grp"><div class="wt-me"><span class="rx-av" style="${photo ? `background-image:url('${esc(photo)}')` : ""}">${photo ? "" : esc(initials)}</span><div style="min-width:0"><b>${esc(p.display_name)}</b><small>${esc(ME.email || "")}</small></div></div></div>
      <div class="wt-grp-l">Your page</div>
      <div class="wt-grp">
        <button class="wt-li" data-a="profile">${PEN}<span>Edit profile</span><small>Photo, name, logo, socials</small>${CHEV}</button>
        <button class="wt-li" data-a="theme">${PALETTE}<span>Page theme</span><small>Colours of your page</small>${CHEV}</button>
        <button class="wt-li" data-a="copy">${LINK}<span>Copy page link</span><small>${esc(short)}</small></button>
        <button class="wt-li" data-a="open">${GLOBE}<span>Open my fan page</span>${CHEV}</button>
      </div>
      <div class="wt-grp-l">Settings</div>
      <div class="wt-grp">
        ${BILL_ON ? `<button class="wt-li" data-a="billing">${STAR}<span>Subscription</span>${CHEV}</button>` : ""}
        ${ls.length ? `<div class="wt-lrow">${GLOBE}<span>Language</span><div class="wt-seg" role="group" aria-label="Language">${ls.map(l => { const [fl, n] = LN[l.dataset.lang] || ["", l.dataset.lang.toUpperCase()]; return `<button type="button" data-lang="${l.dataset.lang}" aria-pressed="${l.dataset.lang === curL}" aria-label="${esc(n)}"><span aria-hidden="true">${fl}</span>${esc(l.dataset.lang.toUpperCase())}</button>`; }).join("")}</div></div>` : ""}
        <button class="wt-li" data-a="pw">${KEY}<span>Security</span><small>Password</small>${CHEV}</button>
      </div>
      <div class="wt-grp-l">Pages</div>
      <div class="wt-grp">
        ${others.map(x => `<button class="wt-li" data-slug="${esc(x.profiles.slug)}" data-id="${x.profiles.id}">${USER}<span>${esc(x.profiles.display_name)}</span>${CHEV}</button>`).join("")}
        <button class="wt-li" data-a="new">${PLUS}<span>Create another page</span>${CHEV}</button>
      </div>
      <div class="wt-grp" style="margin-top:22px"><button class="wt-li wt-danger" data-a="out">${OUT}<span>Log out</span></button></div>`);
    el.onclick = async e => {
      const lb = e.target.closest("[data-lang]");
      if (lb) { document.querySelector(`.lang [data-lang="${lb.dataset.lang}"]`)?.click(); el.querySelectorAll(".wt-seg [data-lang]").forEach(x => x.setAttribute("aria-pressed", String(x === lb))); return; }
      const b = e.target.closest(".wt-li"); if (!b) return;
      if (b.dataset.slug) { localStorage.setItem("rnx_profile", b.dataset.id); location.href = editUrl(b.dataset.slug); return; }
      const a = b.dataset.a;
      if (a === "profile") editProfile();
      if (a === "theme") themeSheet();
      if (a === "billing") billingSheet();
      if (a === "copy") { const s = b.querySelector("small"), t0 = s.textContent; try { await navigator.clipboard.writeText(url); s.textContent = "Copied"; s.style.color = "#7fe0a0"; setTimeout(() => { s.textContent = t0; s.style.color = ""; }, 1800); } catch (er) { prompt("Your page link:", url); } afterShare(); }
      if (a === "open") window.open(url, "_blank", "noopener");
      if (a === "new") location.href = (window.RNX_BASE || "/") + "app.html?new=1";
      if (a === "pw") { if (!window.rnxSecurity) await new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = (window.RNX_BASE || "/") + "rnx-auth.js"; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); window.rnxSecurity({ getToken: token, onSession: s2 => S.set(s2), email: ME.email }); }
      if (a === "out") { S.set(null); localStorage.removeItem("rnx_profile"); location.replace(url); }
    };
    return el;
  }

  // ---------- Share: ready-to-post Instagram Stories ----------
  function shareStudio(ctx) {
    const p = R.profile, KEYS = "rnx_share_" + p.id;
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEYS) || "{}"); } catch (e) {}
    const keep = () => { try { localStorage.setItem(KEYS, JSON.stringify(saved)); } catch (e) {} };
    saved.photos = saved.photos || {}; saved.frames = saved.frames || {};
    saved.show = Object.assign({ logo: true, sponsors: true, sched: "all" }, saved.show || {});
    const nmOf = x => typeof x === "object" && x ? (x.en || "") : (x || "");
    const seriesName = sl => ((R.series || []).find(s => s.slug === sl) || {}).name || (R.label || {})[sl] || "";
    const upcoming = (R.events || []).filter(e => e.e >= TODAY).sort((a, b) => a.s.localeCompare(b.s)).slice(0, 12);
    const fmtR = (a, b) => { const A = new Date(a + "T12:00:00Z"), B = new Date(b + "T12:00:00Z"), m = x => x.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }); return a === b ? `${A.getUTCDate()} ${m(A)}` : A.getUTCMonth() === B.getUTCMonth() ? `${A.getUTCDate()}–${B.getUTCDate()} ${m(A)}` : `${A.getUTCDate()} ${m(A)} – ${B.getUTCDate()} ${m(B)}`; };
    const sps = [...(R.sponsors || [])].sort((a, b) => (a.sort || 0) - (b.sort || 0));
    if (!saved.sp) saved.sp = sps.slice(0, 4).map(x => x.id);
    const canFiles = (() => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"], { type: "image/jpeg" })], "x.jpg", { type: "image/jpeg" })] })); } catch (e) { return false; } })();
    const NAMES = { week: "Race week", weekend: "This weekend", day: "Race day" };
    const HEAD = `<div class="wt-eyebrow">Share</div><h1 class="wt-ph-t">Social media</h1>`;

    if (!upcoming.length) return pane("rx-pane-share", `${HEAD}<div class="wt-grp wt-sh-empty"><b>No upcoming races yet</b>Add the championships you race in on My page, and your share cards appear here.</div>`);

    const ZOOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
    const SLID = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
    const PHOTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 15.5l-4.5-4.5-8 8"/></svg>';
    const DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>';
    const el = pane("rx-pane-share", `${HEAD}
      <label class="wt-sh-pick"><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Race</span><select id="wt-sh-ev">${upcoming.map(e => `<option value="${e.uuid || e.id}">${esc(nmOf(e.name))} · ${fmtR(e.s, e.e)}</option>`).join("")}</select></label>
      <div class="wt-sh-kinds" role="tablist" aria-label="Card"><span class="wt-kind-ind" aria-hidden="true"></span>${["week", "weekend", "day"].map(k => `<button role="tab" data-k="${k}" aria-selected="false">${NAMES[k]}</button>`).join("")}</div>
      <div class="wt-sh-photo"><button type="button" class="wt-pill" id="wt-sh-ph">${PHOTO}<span>Change photo</span></button><button type="button" class="wt-pill wt-pill-q" id="wt-sh-reset" hidden>Use profile photo</button></div>
      <div class="wt-car" id="wt-car">${["week", "weekend", "day"].map(k => `<div class="wt-slide" data-k="${k}"><canvas aria-label="${NAMES[k]} card preview"></canvas><button type="button" class="wt-adj-b" data-adj="${k}">${SLID}<span>Adjust</span></button></div>`).join("")}</div>
      <div class="wt-sh-acts"><button type="button" class="wt-sh-copy" id="wt-sh-copy">${COPY}<span>Copy my link</span></button>${canFiles ? `<button type="button" class="wt-sh-save" id="wt-sh-save" aria-label="Save to camera roll" title="Save to camera roll">${DL}<span>Save</span></button>` : ""}<button type="button" class="wt-sh-go" id="wt-sh-go">${canFiles ? SHARE : DL}<span>${canFiles ? "Share" : "Download image"}</span></button></div>
      <p class="wt-sh-tip">${canFiles ? "Share → Instagram → Story, then add a <b>Link sticker</b> and paste your link." : "Post the image as a Story, then add a <b>Link sticker</b> with your link."}</p>`);

    // the Adjust page: small preview + every option on one screen
    const adj = document.createElement("div"); adj.className = "wt-adj"; adj.setAttribute("role", "dialog"); adj.setAttribute("aria-modal", "true"); adj.setAttribute("aria-labelledby", "wt-adj-t");
    adj.innerHTML = `<div class="wt-adj-in">
      <div class="wt-adj-top"><div><small id="wt-adj-k">Race week</small><b id="wt-adj-t">Adjust</b></div><button type="button" class="wt-adj-done" id="wt-adj-done">Done</button></div>
      <div class="wt-adj-prev"><canvas id="wt-adj-c" aria-label="Card preview: drag to move the photo"></canvas></div>
      <div class="wt-adj-opts">
        <div class="wt-adj-row wt-adj-zoom">${ZOOM}<input type="range" id="wt-sh-z" min="1" max="2.5" step="0.01" value="1" aria-label="Zoom"><small>Drag the picture to move it</small></div>
        <div class="wt-adj-row"><span>My logo</span><button type="button" class="wt-sw" role="switch" data-sw="logo" aria-label="My logo"><i></i></button></div>
        ${sps.length ? `<div class="wt-adj-row"><span>Partner logos</span><button type="button" class="wt-sw" role="switch" data-sw="sponsors" aria-label="Partner logos"><i></i></button></div>
        <div class="wt-adj-chips" id="wt-sh-sp">${sps.map(x => `<button type="button" class="wt-chip" data-sp="${x.id}" aria-pressed="false" title="${esc(x.name)}"><img src="${esc(spLogo(x))}" alt="${esc(x.name)}"></button>`).join("")}</div>` : ""}
        <div class="wt-adj-row" id="wt-adj-sched"><span>Schedule</span><div class="wt-seg2" role="radiogroup" aria-label="Schedule">${[["all", "All"], ["qr", "Quali + races"], ["r", "Races"]].map(([v, l]) => `<button type="button" role="radio" data-sched="${v}">${l}</button>`).join("")}</div></div>
        <div class="wt-adj-row"><span>Second time zone</span><button type="button" class="wt-tz-b" id="wt-sh-tz" aria-haspopup="dialog"><span>Off</span></button></div>
      </div>
      <div class="wt-tzp" id="wt-tzp" hidden role="dialog" aria-label="Choose a second time zone">
        <div class="wt-tzp-top"><label class="wt-tzp-s"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="wt-tzp-q" type="search" placeholder="Search a city or country" autocomplete="off" enterkeyhint="search" aria-label="Search a city or country"></label><button type="button" class="wt-tzp-x" id="wt-tzp-x">Cancel</button></div>
        <div class="wt-tzp-l" id="wt-tzp-l" role="listbox" aria-label="Time zones"></div>
      </div></div>`;
    document.body.appendChild(adj);

    // state
    const S2 = { ev: upcoming[0], kind: null, imgs: {}, blobs: {}, photo: null, adj: false };
    const canv = Object.fromEntries([...el.querySelectorAll(".wt-slide")].map(s => [s.dataset.k, s.querySelector("canvas")]));
    const adjC = adj.querySelector("#wt-adj-c");
    const loadImg = src => S2.imgs[src] || (S2.imgs[src] = new Promise(res => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
    const evKey = () => S2.ev.uuid || S2.ev.id;
    const photoUrl = () => saved.photos[evKey()] || p.photo_url || p.hero_url || "";
    const frame = () => saved.frames[photoUrl()] || (saved.frames[photoUrl()] = { z: 1 });
    const focal = () => saved.photos[evKey()] ? { x: .5, y: .35 } : { x: ((p.photo_pos || {}).x ?? 50) / 100, y: ((p.photo_pos || {}).y ?? 35) / 100 };
    const data = () => {
      const e = S2.ev, t = (R.timetables || {})[e.id];
      return { name: p.display_name, series: seriesName(e.series), event: nmOf(e.name), venue: (e.where || "").split(" · ")[0], country: nmOf(e.country), start: e.s, end: e.e, today: TODAY, tz: t ? t.tz : "",
        sessions: t ? t.sessions.map(s => ({ date: s.date, time: HM(s.time), utc: s.utc, label: nmOf(s.label), type: s.type })) : [] };
    };
    let logos = [], athLogo = null, serLogo = null;
    const opts = ghost => ({ photo: S2.photo, logo: athLogo, seriesLogo: serLogo, focal: focal(), frame: frame(), tz2: saved.tz2 ? { zone: saved.tz2, city: saved.tz2city || (TZS.find(z => z[1] === saved.tz2) || [""])[0] || saved.tz2.split("/").pop().replace(/_/g, " ") } : null, logos, ghost, layout: S2.layout, show: saved.show });

    // draw: the card being looked at first (and its image, ready for sharing), the others right after
    let raf = 0;
    const blobOf = k => { S2.blobs[k] = null; const c = document.createElement("canvas"); rnxCards.draw(c, k, data(), opts(false)); c.toBlob(b => { S2.blobs[k] = b; }, "image/jpeg", .92); };
    function render(quick) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const d = data();
        if (S2.adj) rnxCards.draw(adjC, S2.kind, d, opts(true));
        if (quick) return;
        rnxCards.draw(canv[S2.kind], S2.kind, d, opts(true)); blobOf(S2.kind);
        setTimeout(() => ["week", "weekend", "day"].filter(k => k !== S2.kind).forEach(k => { rnxCards.draw(canv[k], k, d, opts(true)); blobOf(k); }), 60);
      });
    }
    async function refreshPhoto() {
      const u = photoUrl(); S2.photo = u ? await loadImg(u) : null;
      $("#wt-sh-reset").hidden = !saved.photos[evKey()];
      $("#wt-sh-z").value = frame().z || 1;
    }
    // AI: where the athlete is in the photo (once per photo; kept on the server and here)
    async function analyse() {
      const u = photoUrl(); S2.layout = null;
      if (!u || !u.startsWith(C.url)) return;
      saved.layouts = saved.layouts || {};
      if (saved.layouts[u]) { S2.layout = saved.layouts[u]; return; }
      el.querySelectorAll(".wt-slide").forEach(sl => sl.classList.add("ai"));
      try {
        const r = await fetch(`${C.url}/functions/v1/photo-layout`, { method: "POST", headers: { apikey: C.key, Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" }, body: JSON.stringify({ url: u, profile_id: p.id }) });
        const j = await r.json();
        if (j && j.subject) { saved.layouts[u] = { subject: j.subject, face: j.face, calm: j.calm }; keep(); if (photoUrl() === u) S2.layout = saved.layouts[u]; }
      } catch (e) { console.warn("photo layout", e); }
      el.querySelectorAll(".wt-slide").forEach(sl => sl.classList.remove("ai"));
    }
    async function refreshBrand() {
      athLogo = p.logo_url ? await loadImg(p.logo_url) : null;
      const sl = (R.logo || {})[S2.ev.series]; serLogo = sl ? await loadImg(sl) : null;
    }
    async function refreshLogos() {
      const ids = (saved.sp || []).filter(id => sps.some(x => x.id === id));
      logos = (await Promise.all(ids.map(id => loadImg(spLogo(sps.find(x => x.id === id)))))).filter(Boolean);
      adj.querySelectorAll("[data-sp]").forEach(b => { const on = ids.includes(b.dataset.sp); b.setAttribute("aria-pressed", String(on)); b.disabled = !on && ids.length >= 4; });
    }
    function syncControls() {
      adj.querySelectorAll("[data-sw]").forEach(b => b.setAttribute("aria-checked", String(saved.show[b.dataset.sw] !== false)));
      adj.querySelectorAll("[data-sched]").forEach(b => b.setAttribute("aria-checked", String(saved.show.sched === b.dataset.sched)));
      const chips = adj.querySelector("#wt-sh-sp"); if (chips) chips.hidden = saved.show.sponsors === false;
      $("#wt-sh-tz").querySelector("span").textContent = saved.tz2 ? `${saved.tz2city || saved.tz2.split("/").pop().replace(/_/g, " ")} · ${window.rnxCards ? rnxCards.zab(saved.tz2) : tzOffset(saved.tz2)}` : "Off";
    }

    // card picker + carousel stay in step
    const car = $("#wt-car"), kinds = [...el.querySelectorAll(".wt-sh-kinds [data-k]")], kind_ind = el.querySelector(".wt-kind-ind");
    function setKind(k, scroll) {
      S2.kind = k;
      kinds.forEach(b => { const on = b.dataset.k === k; b.setAttribute("aria-selected", String(on)); if (on) { kind_ind.style.width = b.offsetWidth + "px"; kind_ind.style.transform = `translateX(${b.offsetLeft - 3}px)`; } });
      el.querySelectorAll(".wt-slide").forEach(s => s.classList.toggle("on", s.dataset.k === k));
      if (scroll) { const s = el.querySelector(`.wt-slide[data-k="${k}"]`); car.scrollTo({ left: s.offsetLeft - (car.clientWidth - s.offsetWidth) / 2, behavior: scroll === "instant" ? "auto" : "smooth" }); }
      if (!S2.blobs[k]) blobOf(k);
    }
    kinds.forEach(b => b.onclick = () => setKind(b.dataset.k, true));
    let st0 = 0;
    car.addEventListener("scroll", () => { clearTimeout(st0); st0 = setTimeout(() => {
      const mid = car.scrollLeft + car.clientWidth / 2; let best = null;
      el.querySelectorAll(".wt-slide").forEach(s => { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (!best || d < best.d) best = { d, k: s.dataset.k }; });
      if (best && best.k !== S2.kind) setKind(best.k);
    }, 90); }, { passive: true });
    function suggest() {
      const k = rnxCards.suggest(data(), TODAY);
      kinds.forEach(b => { b.querySelector("i")?.remove(); if (b.dataset.k === k) b.insertAdjacentHTML("beforeend", `<i aria-label="suggested today"></i>`); });
      return k;
    }

    // open / close Adjust
    let opener = null;
    function openAdj(k) {
      if (k !== S2.kind) setKind(k, true);
      opener = document.activeElement; S2.adj = true; syncControls();
      adj.querySelector("#wt-adj-k").textContent = NAMES[S2.kind];
      adj.querySelector("#wt-adj-sched").hidden = S2.kind !== "weekend";   // the full schedule is only on This weekend
      adj.classList.add("on"); document.body.classList.add("rx-notabs");
      render(true); setTimeout(() => $("#wt-adj-done").focus({ preventScroll: true }), 50);
    }
    function closeAdj() { S2.adj = false; adj.classList.remove("on"); document.body.classList.remove("rx-notabs"); keep(); render(); opener?.focus?.({ preventScroll: true }); }
    el.querySelectorAll("[data-adj]").forEach(b => b.onclick = e => { e.stopPropagation(); openAdj(b.dataset.adj); });
    el.querySelectorAll(".wt-slide").forEach(s => s.addEventListener("click", () => { if (s.dataset.k !== S2.kind) setKind(s.dataset.k, true); else openAdj(s.dataset.k); }));
    $("#wt-adj-done").onclick = closeAdj;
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
          if (base) { fr.z = Math.min(2.5, Math.max(1, base.z * dist / base.d)); $("#wt-sh-z").value = fr.z; } else base = { d: dist, z: fr.z || 1 };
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
    $("#wt-sh-z").oninput = e => { frame().z = +e.target.value; render(true); };
    $("#wt-sh-z").onchange = () => keep();
    adj.querySelectorAll("[data-sw]").forEach(b => b.onclick = async () => {
      const k = b.dataset.sw; saved.show[k] = saved.show[k] === false;
      if (k === "sponsors" && saved.show.sponsors && !(saved.sp || []).length) { saved.sp = sps.slice(0, 4).map(x => x.id); await refreshLogos(); }
      syncControls(); keep(); render(true);
    });
    adj.querySelectorAll("[data-sched]").forEach(b => b.onclick = () => { saved.show.sched = b.dataset.sched; syncControls(); keep(); render(true); });
    adj.querySelectorAll("[data-sp]").forEach(b => b.onclick = async () => {
      const ids = new Set(saved.sp || []); ids.has(b.dataset.sp) ? ids.delete(b.dataset.sp) : ids.add(b.dataset.sp);
      saved.sp = sps.map(x => x.id).filter(id => ids.has(id)); keep(); await refreshLogos(); render(true);
    });
    // time zone picker: search + list (cities, countries, offsets)
    { const tzp = adj.querySelector("#wt-tzp"), q = adj.querySelector("#wt-tzp-q"), list = adj.querySelector("#wt-tzp-l");
      const mine = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ""; } })();
      const row = (o, label) => `<button type="button" role="option" class="wt-tzp-o" data-z="${esc(o.zone)}" data-c="${esc(o.city)}" aria-selected="${saved.tz2 === o.zone && (saved.tz2city || "") === o.city}"><span><b>${esc(label || o.city)}</b><small>${esc(o.country || "")}</small></span><em>${esc(o.abbr || (window.rnxCards ? rnxCards.zab(o.zone) : "") || o.off || tzOffset(o.zone))}</em></button>`;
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
      const close = () => { tzp.hidden = true; $("#wt-sh-tz").focus({ preventScroll: true }); };
      $("#wt-sh-tz").onclick = open;
      adj.querySelector("#wt-tzp-x").onclick = close;
      q.oninput = draw;
      q.addEventListener("keydown", e => { if (e.key === "Enter") { const f = list.querySelector(".wt-tzp-o"); if (f) f.click(); } if (e.key === "Escape") { e.stopPropagation(); close(); } });
      list.onclick = e => { const b = e.target.closest(".wt-tzp-o"); if (!b) return; saved.tz2 = b.dataset.z || ""; saved.tz2city = b.dataset.z ? b.dataset.c : ""; keep(); syncControls(); render(true); close(); };
    }

    $("#wt-sh-ev").onchange = async e => { S2.ev = upcoming.find(x => (x.uuid || x.id) === e.target.value) || upcoming[0]; await Promise.all([refreshPhoto(), refreshBrand()]); setKind(suggest(), "instant"); render(); await analyse(); render(); };
    $("#wt-sh-ph").onclick = async () => {
      const f = await pickFile(); if (!f) return;
      const btn = $("#wt-sh-ph"), lab = btn.querySelector("span"); btn.disabled = true; lab.textContent = "Uploading…";
      try {
        const u = await upload(await safePicture(f, false, 1800), `share/${p.id}-${Date.now()}.jpg`);
        saved.photos[evKey()] = u; saved.frames[u] = { z: 1 }; keep(); await refreshPhoto(); render(); await analyse(); render();
      } catch (e) { alert("Couldn't upload the photo: " + e.message); }
      btn.disabled = false; lab.textContent = "Change photo";
    };
    $("#wt-sh-reset").onclick = async () => { delete saved.photos[evKey()]; keep(); await refreshPhoto(); render(); await analyse(); render(); };

    $("#wt-sh-copy").onclick = async () => {
      const b = $("#wt-sh-copy");
      try { await navigator.clipboard.writeText(R.pageUrl); } catch (e) { prompt("Your page link:", R.pageUrl); return; }
      b.classList.add("done"); b.innerHTML = `${CHECK}<span>Link copied</span>`; clearTimeout(b._t);
      b._t = setTimeout(() => { b.classList.remove("done"); b.innerHTML = `${COPY}<span>Copy my link</span>`; }, 2400);
      afterShare();
    };
    // Save to camera roll: iPhone saves pictures through its share menu ("Save Image"); other phones and computers download it
    const fileOf = () => { const blob = S2.blobs[S2.kind]; if (!blob) return null; return new File([blob], `${p.slug}-${S2.kind === "week" ? "race-week" : S2.kind === "weekend" ? "this-weekend" : "race-day"}.jpg`, { type: "image/jpeg" }); };
    const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if ($("#wt-sh-save")) $("#wt-sh-save").onclick = () => {
      const file = fileOf(); if (!file) { busy(true); setTimeout(() => busy(false), 600); return; }
      if (isIOS && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      const b = $("#wt-sh-save"); b.classList.add("done"); b.innerHTML = `${CHECK}<span>Saved</span>`; clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("done"); b.innerHTML = `${DL}<span>Save</span>`; }, 2000);
    };
    // the image is made in advance, so the phone's share menu opens straight from the tap
    $("#wt-sh-go").onclick = () => {
      const blob = S2.blobs[S2.kind];
      const name = `${p.slug}-${S2.kind === "week" ? "race-week" : S2.kind === "weekend" ? "this-weekend" : "race-day"}.jpg`;
      if (!blob) { busy(true); setTimeout(() => busy(false), 600); return; }
      const file = new File([blob], name, { type: "image/jpeg" });
      if (canFiles && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    };

    // load the card drawing code once, the first time Share opens
    let ready = null;
    el.__open = () => {
      if (!ready) ready = (async () => {
        if (!window.rnxCards) await new Promise((ok, no) => { const sc = document.createElement("script"); const me = document.querySelector('script[src*="rnx-edit.js"]'); sc.src = me ? me.src.replace("rnx-edit.js", "rnx-cards.js") : (window.RNX_BASE || "/") + "rnx-cards.js"; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
        await rnxCards.fontsReady();
        await Promise.all([refreshPhoto(), refreshLogos(), refreshBrand()]);
        setKind(suggest(), "instant"); render();
        await analyse(); render();
      })().catch(e => { console.warn(e); ready = null; });
      else if (S2.kind) setTimeout(() => setKind(S2.kind, "instant"), 30);
    };
    return el;
  }

  // ---------- put the controls on the page ----------
  function mount() {
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    document.body.insertAdjacentHTML("beforeend", `<div class="rx-scrim" id="rx-scrim"></div><div class="rx-sheet" id="rx-sheet" role="dialog" aria-modal="true" aria-labelledby="rx-t"><span class="rx-grab" aria-hidden="true"></span><div class="rx-sh-h"><div><small id="rx-l">Your page</small><b id="rx-t"></b></div><button class="rx-x" id="rx-x" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="rx-sh-b" id="rx-b"></div><div class="rx-sh-f" id="rx-f"></div></div>`);
    $("#rx-x").onclick = () => closeSheet(null); $("#rx-scrim").onclick = () => softClose();
    // phones: pull the sheet down by its header to close it
    { const sh = $("#rx-sheet"); let y0 = null, dy = 0;
      sh.addEventListener("touchstart", e => { if (!e.target.closest(".rx-sh-h,.rx-grab") || e.target.closest("button")) return; y0 = e.touches[0].clientY; dy = 0; sh.style.transition = "none"; }, { passive: true });
      sh.addEventListener("touchmove", e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
      sh.addEventListener("touchend", () => { if (y0 == null) return; sh.style.transition = ""; sh.style.transform = ""; if (dy > 90) softClose(); y0 = null; }); }
    // keep Tab inside an open sheet
    document.addEventListener("keydown", e => { if (e.key !== "Tab" || !document.body.classList.contains("rx-on")) return; const f = [...$("#rx-sheet").querySelectorAll("a[href],button:not([disabled]),input,select,textarea,[tabindex='0']")].filter(x => x.offsetParent); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } });
    document.addEventListener("keydown", e => { if (e.key === "Escape") { if (document.body.classList.contains("rx-on")) softClose(); else closeMenu(); } });
    document.body.classList.add("rx-edit");
    document.getElementById("rnx-preview")?.remove();
    const p = R.profile, photo = p.hero_url || p.photo_url;
    const initials = ((p.first_name || "?")[0] + ((p.last_name || (p.display_name || "").split(" ").slice(1).join(" "))[0] || "")).toUpperCase();
    const avatar = (cls = "rx-av") => `<span class="${cls}" style="${photo ? `background-image:url('${esc(photo)}')` : ""}">${photo ? "" : esc(initials)}</span>`;

    // Edit / Fan view switch + account, on the photo (no fixed bar)
    const MODE = `<div class="rx-mode" role="radiogroup" aria-label="Page mode"><button type="button" role="radio" data-m="edit" aria-checked="true">${PEN}Edit</button><button type="button" role="radio" data-m="fan" aria-checked="false">${EYE}Fan view</button></div>`;
    const exit = document.createElement("button"); exit.className = "rx-exit"; exit.innerHTML = `${EYE}<span>Fan preview</span><i aria-hidden="true"></i><b>Back to editing</b>`;
    document.body.appendChild(exit);
    const preview = on => {
      try { sessionStorage.setItem("rnx_view:" + p.id, on ? "fan" : ""); } catch (e) {}   // a refresh keeps Fan view
      document.body.classList.toggle("rx-view", on);
      document.querySelectorAll(".rx-mode [data-m]").forEach(b => b.setAttribute("aria-checked", String((b.dataset.m === "fan") === on)));
      window.scrollTo({ top: 0 });
    };
    exit.onclick = () => preview(false);
    window.__rxPreview = preview;

    // one edit button on the hero
    const hero = $(".hero");
    if (hero) {
      if (getComputedStyle(hero).position === "static") hero.style.position = "relative";
      if (!photo) { const ph = document.createElement("button"); ph.type = "button"; ph.className = "rx-photo-ph rx-only"; ph.innerHTML = `${CAM}<span>Add your photo</span>`; ph.onclick = editProfile; ph.style.cssText = "position:absolute;inset:0;border-radius:inherit;padding-bottom:18%"; hero.prepend(ph); }
      const eb = document.createElement("button"); eb.type = "button"; eb.className = "rx-edit-b rx-only"; eb.innerHTML = PEN; eb.setAttribute("aria-label", "Edit profile"); eb.title = "Edit profile"; eb.onclick = editProfile;
      // on the "Powered by whatsthelink" line, at its right end; editors also see when the page is still hidden
      const ht = hero.querySelector(".hero-text"), pw = hero.querySelector(".hero-pow");
      if (!p.published) { const hs = `<span class="rx-status rx-only" title="Only you can see this page for now"><i></i>Hidden</span>`; if (pw) pw.insertAdjacentHTML("beforeend", hs); else hero.querySelector("h1")?.insertAdjacentHTML("afterend", `<div class="rx-pow rx-only">${hs}</div>`); }
      eb.classList.add("rx-corner"); hero.appendChild(eb);
    }

    // your season
    const lg = s => s?.logo_url ? `<img src="${esc(s.logo_url)}" alt="">` : `<span class="rx-lgt">${esc(s?.short_name || "")}</span>`;
    const strip = document.createElement("section"); strip.className = "rx-season rx-only"; strip.id = "rx-season";
    strip.innerHTML = `<div class="rx-season-h"><div><b>Your season</b><span>${R.entries.length ? `${R.entries.length} championship${R.entries.length > 1 ? "s" : ""}` : "Add the championships you race in"}</span></div><button class="rx-b pri" id="rx-add">${PLUS} Add</button></div>
      ${R.entries.length ? `<div class="rx-rows">${R.entries.map(e => { const d = [(e.series?.classes || []).length > 1 && e.category ? esc(e.category) : "", e.car_number ? "#" + esc(e.car_number) : "", esc(e.team || ""), esc(e.vehicles?.name || "")].filter(Boolean); return `<button class="rx-row" data-e="${e.id}" style="--c:${esc(e.color || "#8a8d96")}"><span class="rx-row-lg">${lg(e.series)}</span><span class="rx-row-t"><b>${esc(e.series?.name || "")}</b><small class="${d.length ? "" : "warn"}">${d.length ? d.join(" · ") : "Add your number, team and car"}</small></span><span class="rx-row-y">${e.year}</span>${CHEV}</button>`; }).join("")}</div>` : ""}`;
    const anchor = $("#cd") || $("#ffdd") || $("#list");
    anchor.parentNode.insertBefore(strip, anchor);

    // share your page: the link, one tap to copy (and the phone's share sheet where there is one)
    const pub = R.pageUrl || (location.origin + location.pathname);
    const shareCard = document.createElement("section"); shareCard.className = "rx-share rx-only"; shareCard.id = "rx-share";
    shareCard.innerHTML = `<span class="rx-share-i" aria-hidden="true">${LINK}</span><span class="rx-share-t"><b>Your page link</b><small>${esc(pub.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</small></span>
      <button type="button" class="rx-b pri" id="rx-copy">${COPY}<span>Copy link</span></button>${navigator.share ? `<button type="button" class="rx-b rx-share-b" id="rx-shr" aria-label="Share your page">${SHARE}</button>` : ""}`;
    strip.insertAdjacentElement("beforebegin", shareCard);
    $("#rx-copy").onclick = async () => {
      const b = $("#rx-copy");
      try { await navigator.clipboard.writeText(pub); } catch (e) { const t = document.createElement("textarea"); t.value = pub; t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e2) { prompt("Your page link:", pub); } t.remove(); }
      b.classList.add("done"); b.innerHTML = `${CHECK}<span>Copied</span>`; clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("done"); b.innerHTML = `${COPY}<span>Copy link</span>`; }, 2200);
      afterShare();
    };
    if ($("#rx-shr")) $("#rx-shr").onclick = () => { navigator.share({ title: `${p.display_name} · Race Hub`, url: pub }).catch(() => {}); afterShare(); };
    $("#rx-add").onclick = addChampionship;

    // your own events
    const evs = [...(R.customEvents || [])].sort((a, b) => a.start_date.localeCompare(b.start_date));
    const fmtR = (a, b) => { const A = new Date(a + "T12:00:00Z"), B = new Date(b + "T12:00:00Z"), m = x => x.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }); return a === b ? `${A.getUTCDate()} ${m(A)}` : A.getUTCMonth() === B.getUTCMonth() ? `${A.getUTCDate()}–${B.getUTCDate()} ${m(A)}` : `${A.getUTCDate()} ${m(A)} – ${B.getUTCDate()} ${m(B)}`; };
    const evCard = document.createElement("section"); evCard.className = "rx-season rx-only"; evCard.id = "rx-events";
    evCard.innerHTML = `<div class="rx-season-h"><div><b>Custom events</b><span>${evs.length ? `${evs.length} event${evs.length > 1 ? "s" : ""}` : "Tests, media days, autograph sessions…"}</span></div><button class="rx-b" id="rx-eadd">${PLUS} Add</button></div>
      ${evs.length ? `<div class="rx-rows">${evs.map(e => `<button class="rx-row rx-row-ev" data-ev="${e.id}" style="--c:#8a8d96"><span class="rx-row-d">${fmtR(e.start_date, e.end_date)}<small>${e.start_date.slice(0, 4)}</small></span><span class="rx-row-t"><b>${esc(e.name)}</b><small>${esc([e.venues?.name, e.venues?.country].filter(Boolean).join(", ") || "No location")}</small></span><span></span>${CHEV}</button>`).join("")}</div>` : ""}`;
    strip.insertAdjacentElement("afterend", evCard);
    $("#rx-eadd").onclick = () => editEvent();
    evCard.querySelectorAll("[data-ev]").forEach(b => b.onclick = () => editEvent(evs.find(x => x.id === b.dataset.ev)));

    const customIds0 = new Set((R.customEvents || []).map(e => e.id));
    // custom event cards on the page: a pencil to edit them right there
    const pens = () => document.querySelectorAll("#list article.ev").forEach(a => {
      if (a.querySelector(".rx-evpen")) return;
      const ce = evs.find(x => "race-" + (x.ext_key || x.id.slice(0, 8)) === a.id); if (!ce) return;
      const b = document.createElement("button"); b.className = "rx-evpen rx-only"; b.type = "button"; b.setAttribute("aria-label", `Edit ${ce.name}`); b.title = "Edit event";
      b.innerHTML = PEN; b.onclick = e => { e.stopPropagation(); editEvent(ce); };
      a.querySelector(".ev-name")?.appendChild(b);
    });
    pens(); const lst = $("#list"); if (lst) new MutationObserver(pens).observe(lst, { childList: true });

    // championship races: "Customize" on the card and on the next-race card (own times, hidden sessions, own links)
    const SLIDERS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
    const champEv = x => x && x.uuid && !customIds0.has(x.uuid) && !String(x.series || "").startsWith("x-");
    const custBtn = ev => { const b = document.createElement("button"); b.type = "button"; b.className = "rx-cust rx-only"; b.innerHTML = `${SLIDERS}<span>Customize</span>`; b.setAttribute("aria-label", `Customize ${typeof ev.name === "object" ? ev.name.en : ev.name}: your times and links`); b.onclick = e => { e.stopPropagation(); customizeRace(ev); }; return b; };
    const custCards = () => document.querySelectorAll("#list article.ev").forEach(a => {
      if (a.querySelector(".rx-cust")) return;
      const ev = (R.events || []).find(x => "race-" + x.id === a.id); if (!champEv(ev)) return;
      const b = custBtn(ev); b.classList.add("rx-cust-c"); b.title = "Customize"; a.appendChild(b);
    });
    const custCd = () => ["cd", "cd2"].forEach(id => {
      const box = document.getElementById(id); if (!box || box.querySelector(".rx-cust")) return;
      const i = box.querySelector("[data-i]")?.dataset.i;
      const ev = i != null ? (R.events || [])[+i] : (R.events || []).find(x => x.e >= TODAY);
      if (!champEv(ev)) return;
      const b = custBtn(ev); b.classList.add("rx-cust-cd"); box.appendChild(b);
    });
    custCards(); custCd();
    // Schedule popup: a small "Report a wrong time" at the bottom (only when official times exist)
    async function reportTime(ev) {
      const nm = typeof ev.name === "object" ? (ev.name.en || "") : (ev.name || "");
      const r = await sheet("Report a wrong time", `<label class="rx-f" for="rx-rept2">What's wrong?</label><textarea id="rx-rept2" maxlength="500" rows="3" placeholder="e.g. Qualifying is at 15:10, not 14:10"></textarea>`,
        { ok: "Send", label: nm, after() { setTimeout(() => $("#rx-rept2")?.focus(), 80); },
          collect() { const t = $("#rx-rept2").value.trim(); if (t.length < 2) { $("#rx-rept2").focus(); return null; } return { t }; } });
      if (!r) return;
      busy(true);
      try { await ins("time_reports", { profile_id: R.profile.id, event_id: ev.uuid, message: r.t }); busy(false, "Sent. Thanks!"); }
      catch (e) { busy(false); alert("Couldn't send: " + e.message); }
    }
    const ttRep = () => {
      const body = document.getElementById("tt-body"); if (!body || body.querySelector(".rx-rep")) return;
      let i = null; try { i = ttOpenIdx; } catch (e) {}
      if (typeof i !== "number") return;
      const ev = (R.events || [])[i]; if (!champEv(ev) || !body.querySelector(".tt-day")) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "rx-rep rx-only"; b.textContent = "Report a wrong time";
      b.onclick = () => reportTime(ev); body.appendChild(b);
    };
    { const body = document.getElementById("tt-body"); if (body) new MutationObserver(ttRep).observe(body, { childList: true }); }
    if (lst) new MutationObserver(custCards).observe(lst, { childList: true, subtree: true });
    ["cd", "cd2"].forEach(id => { const box = document.getElementById(id); if (box) new MutationObserver(custCd).observe(box, { childList: true }); });
    { const host = document.getElementById("cd")?.parentNode; if (host) new MutationObserver(custCd).observe(host, { childList: true }); }

    // ---------- clashes: two of your races on the same weekend (different championships) ----------
    // You pick the one you're doing (the other is hidden from fans) or keep both (then it's no longer flagged).
    const keepBoth = new Set((R.overrides || []).filter(o => o.keep_both).map(o => o.event_id));
    const customIds = new Set((R.customEvents || []).map(e => e.id));
    const races = (R.events || []).filter(e => e.uuid && !customIds.has(e.uuid));
    const clashOf = ev => races.filter(o => o !== ev && o.series !== ev.series && o.s <= ev.e && ev.s <= o.e && !(keepBoth.has(o.uuid) && keepBoth.has(ev.uuid)));
    const clashed = races.filter(ev => clashOf(ev).length);
    const clashSheet = async ev => {
      const group = [ev, ...clashOf(ev)].sort((a, b) => a.s.localeCompare(b.s));
      let pick = null;
      const lbl = x => (R.label && R.label[x.series]) || "";
      const nm = x => typeof x.name === "object" ? (x.name.en || "") : (x.name || "");
      const r = await sheet("Same weekend", `<div class="rx-help" style="margin:0">These races are on the same weekend. Which one are you doing? The other one is hidden from your page.</div>
        <div class="rx-rds" role="radiogroup" aria-label="Which race are you doing?">${group.map(g => `<button type="button" class="rx-rd" role="radio" aria-checked="false" data-c="${g.uuid}"><i></i><span class="rx-rd-d">${fmtR(g.s, g.e)}</span><span class="rx-rd-t"><b>${esc(nm(g))}</b><small>${esc(lbl(g))}</small></span></button>`).join("")}
          <button type="button" class="rx-rd" role="radio" aria-checked="false" data-c="both"><i></i><span class="rx-rd-d"></span><span class="rx-rd-t"><b>Keep both</b><small>Both stay on your page</small></span></button></div>`,
        { ok: "Save", label: "Your season",
          after() { $$("#rx-b [data-c]").forEach(b => b.onclick = () => { pick = b.dataset.c; $$("#rx-b [data-c]").forEach(x => x.setAttribute("aria-checked", x === b)); }); },
          collect() { if (!pick) { alert("Choose the race you're doing, or Keep both."); return null; } return { pick }; } });
      if (!r) return;
      const rows = group.map(g => r.pick === "both" ? { profile_id: R.profile.id, event_id: g.uuid, hidden: false, keep_both: true }
        : { profile_id: R.profile.id, event_id: g.uuid, hidden: g.uuid !== r.pick, keep_both: false });
      save(() => api("event_overrides", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows) }), r.pick === "both" ? "Both kept" : "Saved");
    };
    const clashBadges = () => clashed.forEach(ev => {
      const a = document.getElementById("race-" + ev.id); if (!a || a.querySelector(".rx-clash")) return;
      const b = document.createElement("button"); b.className = "rx-clash rx-only"; b.type = "button"; b.textContent = "Clash";
      b.setAttribute("aria-label", "Same weekend as another race: choose which one you're doing"); b.title = "Same weekend as another race";
      b.onclick = e => { e.stopPropagation(); clashSheet(ev); };
      a.querySelector(".ev-name")?.appendChild(b);
    });
    if (clashed.length) {
      clashBadges(); if (lst) new MutationObserver(clashBadges).observe(lst, { childList: true, subtree: true });
      // in Your season: how many weekends need a choice, one tap to the first
      const pairs = new Set(); clashed.forEach(ev => clashOf(ev).forEach(o => pairs.add([ev.uuid, o.uuid].sort().join("|"))));
      const n = document.createElement("button"); n.type = "button"; n.className = "rx-clashnote";
      n.textContent = pairs.size === 1 ? "1 weekend has two of your races: choose which one you're doing" : `${pairs.size} weekends have two of your races: choose which one you're doing`;
      n.onclick = () => clashSheet(clashed[0]);
      strip.appendChild(n);
    }

    // partners
    const sps = [...(R.sponsors || [])].sort((a, b) => (a.sort || 0) - (b.sort || 0));
    const spCard = document.createElement("section"); spCard.className = "rx-season rx-only"; spCard.id = "rx-partners";
    spCard.innerHTML = `<div class="rx-season-h"><div><b>Partners</b><span>${sps.length ? (sps.length > 6 ? "The first 6 show at the top, all at the bottom" : `${sps.length} logo${sps.length > 1 ? "s" : ""} on your page`) : "Add your partners' logos"}</span></div><button class="rx-b" id="rx-padd">${PLUS} Add</button></div>
      ${sps.length ? `<div class="rx-rows">${sps.map((x, i) => `${i === 6 ? `<div class="rx-pcut">Below: bottom of the page only</div>` : ""}<div class="rx-prow"><button class="rx-prow-main" data-sp="${x.id}"><span class="rx-plogo"><img src="${esc(spLogo(x))}" alt=""></span><span class="rx-row-t"><b>${esc(x.name)}</b><small>${x.link_url ? esc(x.link_url.replace(/^https?:\/\/(www\.)?/, "")) : "No link"}</small></span></button><span class="rx-ord"><button aria-label="Move up" data-up="${x.id}"${i ? "" : " disabled"}>▲</button><button aria-label="Move down" data-dn="${x.id}"${i < sps.length - 1 ? "" : " disabled"}>▼</button></span></div>`).join("")}</div>` : ""}`;
    evCard.insertAdjacentElement("afterend", spCard);
    $("#rx-padd").onclick = () => editPartner();
    spCard.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => editPartner(sps.find(x => x.id === b.dataset.sp)));
    spCard.querySelectorAll("[data-up]").forEach(b => b.onclick = () => movePartner(b.dataset.up, -1));
    spCard.querySelectorAll("[data-dn]").forEach(b => b.onclick = () => movePartner(b.dataset.dn, 1));
    strip.querySelectorAll("[data-e]").forEach(b => b.onclick = () => editEntry(R.entries.find(x => x.id === b.dataset.e)));

    // car window: your car photo + entry
    document.addEventListener("click", e => {
      const b = e.target.closest(".car-btn, .cd-car"); if (!b || document.body.classList.contains("rx-view")) return;
      setTimeout(() => { const en = entryOf(b.dataset.series), body = $("#tt-body"); if (!en || !body) return; body.insertAdjacentHTML("afterbegin", `<div class="rx-only" style="display:flex;gap:8px;justify-content:center;margin:0 0 14px;flex-wrap:wrap"><button class="rx-b pri" id="rx-carph">${CAM.replace("<svg", '<svg width="16" height="16"')} ${en.car_photo_url ? "Change car photo" : "Add your car photo"}</button><button class="rx-b" id="rx-caredit">${PEN.replace("<svg", '<svg width="15" height="15"')} Edit entry</button></div>`);
        $("#rx-caredit").onclick = () => { $("#tt-close")?.click(); editEntry(en); };
        $("#rx-carph").onclick = async () => { const f = await pickFile(); if (!f) return; save(async () => { const u = await upload(await safePicture(f, false, 1600), `cars/${R.profile.id}-${Date.now()}.jpg`); await upd("entries", en.id, { car_photo_url: u }); }, "Car photo saved"); }; }, 0);
    }, true);

    // account menu
    const url = R.pageUrl;   // the fan address: the one to share
    function closeMenu() { $(".rx-menu")?.remove(); $("#rx-me")?.setAttribute("aria-expanded", "false"); }
    window.__rxCloseMenu = closeMenu;
    mountTabs({ preview });
    try { if (sessionStorage.getItem("rnx_view:" + p.id) === "fan") preview(true); } catch (e) {}
    let tourDue = false; try { tourDue = localStorage.getItem("rnx_tour") === p.id; } catch (e) {}
    // right after sign-up: the tutorial, which ends on their page as fans see it, with "Make your page live".
    // Later visits: no championship yet → add one first; otherwise the subscribe screen at most once a day, else the small bar
    if (tourDue) setTimeout(async () => { const live = !R.entries.length || await pageLive(); tour(() => { if (!R.entries.length) { addChampionship(); pageLive().then(l => { if (!l) gateBar(true); }); } }, { preview, live }); }, 700);
    else setTimeout(async () => { if (!R.entries.length) { addChampionship(); pageLive().then(l => { if (!l) gateBar(true); }); } else billingGate(); }, 500);
  }

  // ---------- first visit after creating the page: a short guided tour ----------
  function tour(done, fin = {}) {
    try { localStorage.removeItem("rnx_tour"); } catch (e) {}
    const steps = [
      { el: ".rx-edit-b", t: "Your profile", d: "Your photo, name, logo and social links. Tap Edit profile any time to change them." },
      { el: "#rx-share", t: "Share your page", d: "Your page link. Copy it in one tap for your bio, or to share." },
      { el: "#rx-season", t: "Your season", d: "The championships you race in, with your car and race number. Races, schedules, broadcast and live timing are automated." },
      { el: "#rx-partners", t: "Your partners", d: "Add your partners' logos." },
      { el: "#rx-tab-share", t: "Share", d: "Ready-made Instagram Stories for every race weekend. One tap, then post." },
    ].filter(x => document.querySelector(x.el));
    // the last step: their page exactly as fans will see it (Fan view switches back with "Edit" at the top)
    if (fin.preview && R.entries.length) steps.push({ fan: true, t: "This is your page", d: fin.live ? "Exactly what fans see. Tap Preview at the bottom any time to see it again." : "Exactly what fans will see. Make it live to share it with your fans, partners, family and friends." });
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
        card.querySelector(".rx-tour-skip")?.addEventListener("click", () => { gateSeen(); end(); gateBar(true); });
        card.querySelector(".rx-tour-next").onclick = () => { end(); if (!fin.live) billingGate({ force: true }); };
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
      card.querySelector(".rx-tour-skip")?.addEventListener("click", () => { if (hasFan) { i = steps.length - 1; show(); } else end(); });
      card.querySelector(".rx-tour-next").onclick = () => { if (last) end(); else { i++; show(); } };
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

  window.rnxToken = token;
  const editUrl = slug => (window.RNX_BASE || "/") + encodeURIComponent(slug) + "/edit";
  // the fan address, seen by the owner: the page stays exactly what fans see, plus one small way into the editor
  function editShortcut() {
    const st = document.createElement("style"); st.textContent = `
      #rx-gotoedit{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:900;display:flex;align-items:center;gap:8px;height:44px;padding:0 18px 0 15px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(20,21,26,.85);-webkit-backdrop-filter:blur(14px) saturate(1.4);backdrop-filter:blur(14px) saturate(1.4);color:#f2f2ef;font:600 14px Barlow,system-ui,sans-serif;text-decoration:none;box-shadow:0 12px 36px rgba(0,0,0,.45);transition:background .2s,transform .2s}
      #rx-gotoedit:hover{background:rgba(32,34,40,.92)} #rx-gotoedit:active{transform:scale(.97)}
      #rx-gotoedit svg{width:16px;height:16px;color:#FF5A1F}
      #rx-gotoedit:focus-visible{outline:2px solid #FF5A1F;outline-offset:3px}`;
    document.head.appendChild(st);
    const a = document.createElement("a"); a.id = "rx-gotoedit"; a.href = editUrl(R.profile.slug); a.innerHTML = `${PEN}Edit my page`;
    const go = () => document.body.appendChild(a);
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : go();
  }
  window.rnxEditInit = async function (raw, editMode) {
    R = raw;
    if (!S.get() || !(await token())) return;
    try {
      ME = await fetch(`${C.url}/auth/v1/user`, { headers: { apikey: C.key, Authorization: `Bearer ${await token()}` } }).then(r => r.ok ? r.json() : null);
      if (!ME) { if (editMode) location.replace((window.RNX_BASE || "/") + "app.html"); return; }
      MEMBERS = await api(`profile_members?user_id=eq.${ME.id}&select=role,profiles(id,slug,display_name)&order=created_at`);
      const m = MEMBERS.find(x => x.profiles?.id === R.profile.id);
      if (!m) { if (editMode) location.replace(R.pageUrl); return; }   // not this page's owner or editor: the fan page
      if (!editMode) return editShortcut();
      try { localStorage.setItem("rnx_profile", R.profile.id); } catch (e) {}
      ROLE = m.role;
      const go = () => mount();
      document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : setTimeout(go, 0);
    } catch (e) { console.warn("edit mode unavailable", e); }
  };
})();
