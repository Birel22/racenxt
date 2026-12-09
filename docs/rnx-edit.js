// whatsthelink: edit mode on the Race Hub page itself. Fans see the exact same page; the owner (signed in) gets
// small edit controls on top of it. Every change is saved to the database and the page reloads with it.
(function () {
  const C = window.RNX_CONFIG;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const YEAR = new Date().getFullYear(), TODAY = new Date().toISOString().slice(0, 10);
  // a season across two calendar years is stored under its last year: 2027 → "2026-2027"
  const SEASON = (s, y) => s?.split_season ? `${y - 1}-${y}` : String(y);
  // cars and bikes: the words follow the championship's discipline (Car, Motorcycle, Kart)
  const VNOUN = s => ({ motorbikes: "motorcycle", dirtbike: "motorcycle", karting: "kart" })[s?.sport] || "car";
  const CAP = t => t.charAt(0).toUpperCase() + t.slice(1);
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
  const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/></svg>';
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
  // save, then update the page in place: fetch it again (one request), redraw the page and the editor's parts.
  // No reload, the scroll position stays. If anything goes wrong, a normal reload as before.
  // the to-do items the person dismissed / marked done: private (only the page's own people can read them)
  const saveHidden = list => api("profile_private?on_conflict=profile_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ profile_id: R.profile.id, todo_hidden: list, updated_at: new Date().toISOString() }) });
  async function save(fn, msg) {
    busy(true);
    try { await fn(); }
    catch (e) { busy(false); alert("Couldn't save: " + e.message); return false; }
    try { await refresh(); busy(false, msg || "Saved"); }
    catch (e) { console.warn("refresh failed, reloading", e); busy(false, msg || "Saved"); setTimeout(() => location.reload(), 500); }
    return true;
  }
  async function refresh() {
    await window.rnxRefetch(R);
    window.__fanRerender && window.__fanRerender();
    window.__rxDraw && window.__rxDraw();
    linksBell();
  }

  // ---------- styles (prefixed so they never touch the page's own) ----------
  const CSS = `
  body.rx-view .rx-only{display:none!important}
  .rx-sep{width:1px;height:18px;background:rgba(255,255,255,.16);margin:0 3px 0 4px}
  body.rx-edit:not(.rx-view) .lang-m{display:none}
  /* fan view: the same switch stays in the same place (tap Edit to come back); the language choice sits under it, as fans see it */
  .rx-pow{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;margin:8px 0 2px;font:600 10.5px Barlow,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:rgba(244,244,242,.68)}
  .rx-pow .rx-brand{font:800 italic 16px 'Barlow Condensed',sans-serif;letter-spacing:-.2px;text-transform:none;color:#f4f4f2}
  .rx-brand .x{background:linear-gradient(90deg,#FF5A1F 50%,#f4f4f2 50%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;padding-right:1px}
  .rx-status{display:inline-flex;align-items:center;gap:6px;height:22px;padding:0 9px;border-radius:999px;border:1px solid rgba(242,178,15,.4);background:rgba(13,14,17,.5);color:#f2b20f;font:600 11.5px Barlow,system-ui,sans-serif;letter-spacing:.04em;text-transform:none}
  .rx-status i{width:6px;height:6px;border-radius:50%;background:currentColor}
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
  .rx-share-b{width:44px;height:44px;padding:0;justify-content:center;border-radius:50% !important;border:0 !important;background:#2b2e35 !important;color:#f2f2ef}
  .rx-share-b svg{width:20px;height:20px}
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
  .rx-row-y{font:700 14px 'Barlow Condensed';color:#7d808a;display:inline-flex;align-items:center;gap:8px}
  .rx-warn{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#ffb020;color:#16181d;font:800 15px/1 Barlow,sans-serif;cursor:pointer;box-shadow:0 0 0 4px rgba(255,176,32,.16)}
  .rx-warn:focus-visible{outline:2px solid #fff;outline-offset:2px}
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
  .rx-links.has-req{border-color:rgba(255,90,31,.55)}
  .rx-lrow,.rx-lpick{display:flex;align-items:center;gap:12px;width:100%;padding:12px 16px;border:0;border-top:1px solid #23252b;background:none;color:inherit;font:inherit;text-align:left}
  .rx-lpick{border:1px solid #2a2c33;border-radius:12px;margin-top:8px;cursor:pointer} .rx-lpick:hover:not([disabled]){border-color:#ff5a1f} .rx-lpick[disabled]{opacity:.5;cursor:default}
  .rx-lav{flex:none;width:40px;height:40px;border-radius:50%;overflow:hidden;background:#22242b;display:grid;place-items:center;font:700 16px Barlow,sans-serif;color:#9a9ca3} .rx-lav img{width:100%;height:100%;object-fit:cover}
  .rx-lt{flex:1;min-width:0;display:grid;gap:2px} .rx-lt b{font-size:15.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .rx-lt small{color:#8e919b;font-size:12.5px}
  .rx-lt em,.rx-lpick em{font-style:normal;font-size:12.5px;color:#8e919b} .rx-lt em.ok{color:#5fd38d} .rx-lt em.no{color:#ff8a7a} .rx-lt em.ask{color:#ff9d6b}
  .rx-lt .rx-lcar{font:600 12.5px Barlow,sans-serif;color:#d5d6d9;letter-spacing:.01em}
  .rx-la{display:flex;gap:6px;flex:none} .rx-la .rx-b{height:34px;padding:0 12px}
  .rx-lrow.two{flex-wrap:wrap} .rx-lrow.two .rx-la{flex:1 0 100%;padding-left:52px} .rx-lrow.two .rx-la .rx-b{flex:1;height:40px;justify-content:center}
  .rx-lres{display:grid}
  .rx-lsec{margin:0 -4px 14px;border:1px solid #2a2c33;border-radius:14px;overflow:hidden} .rx-lsh + .rx-lrow{border-top:0}
  .rx-lsh{padding:10px 16px 8px;font:700 12px Barlow,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8e919b;border-bottom:1px solid #23252b}
  .rx-bell{position:relative;display:grid;place-items:center;width:62px;height:44px;margin:auto 0;border:0;border-radius:999px;background:none;color:rgba(255,255,255,.75);cursor:pointer;-webkit-tap-highlight-color:transparent}
  .rx-bell svg{width:23px;height:23px} .rx-bell:hover{background:rgba(255,255,255,.08)} .rx-bell:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
  .rx-bell .rx-tdot{position:absolute;top:8px;right:18px}
  .rx-bell .rx-tdot.todo{background:#f4f4f2}
  .rx-ntabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;margin:0 0 16px;border-radius:12px;background:#0f1013;border:1px solid #2a2c33}
  .rx-ntabs button{display:flex;align-items:center;justify-content:center;gap:8px;height:40px;border:0;border-radius:9px;background:none;color:#9a9ca3;font:600 15px Barlow,system-ui,sans-serif;cursor:pointer}
  .rx-ntabs button[aria-selected="true"]{background:#23252c;color:#f4f4f2;box-shadow:inset 0 0 0 1px #33363f}
  .rx-ntabs em{font-style:normal;min-width:20px;height:20px;padding:0 6px;border-radius:999px;display:inline-grid;place-items:center;font:700 12px Barlow,sans-serif}
  .rx-ntabs em.w{background:#f4f4f2;color:#111214} .rx-ntabs em.o{background:#FF5A1F;color:#fff}
  .rx-tprog{display:grid;gap:10px;margin:0 2px 14px} .rx-tprog > div{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
  .rx-tprog b{font:700 19px 'Barlow Condensed',sans-serif;letter-spacing:.02em;text-transform:uppercase;color:#f4f4f2} .rx-tprog span{font-size:13px;color:#9a9ca3}
  .rx-tprog i{display:block;height:6px;border-radius:99px;background:#24262d;overflow:hidden} .rx-tprog u{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#FF5A1F,#ff9a5a);transition:width .6s cubic-bezier(.2,.8,.2,1)}
  .rx-tlist{margin:0 -4px 14px;border:1px solid #2a2c33;border-radius:14px;overflow:hidden;background:#15161b}
  .rx-trow{display:flex;align-items:center;gap:12px;min-height:60px;padding:10px 12px 10px 14px;border-top:1px solid #23252b;transition:opacity .35s,transform .35s} .rx-trow:first-child,.rx-lsh + .rx-trow{border-top:0}
  .rx-trow .rx-lt{flex:1;min-width:0} .rx-trow .rx-lt b{font-size:15.5px;font-weight:600;color:#f4f4f2;white-space:normal} .rx-trow .rx-lt small{font-size:12.5px;color:#9a9ca3;margin-top:2px}
  .rx-ti{flex:none;width:24px;height:24px;border-radius:50%;border:1.6px solid #6b6e78;display:grid;place-items:center;color:transparent;transition:background .3s,border-color .3s,transform .3s}
  .rx-ti svg{width:14px;height:14px}
  .rx-trow .rx-la{display:flex;align-items:center;gap:4px;flex:none}
  .rx-tskip{background:none;border:0;padding:0 8px;color:#8e919b;font:500 13px Barlow,system-ui,sans-serif;cursor:pointer} .rx-tskip:hover{color:#f4f4f2}
  #rx-sheet .rx-tfix{height:34px;padding:0 16px;font-weight:700;background:#f4f4f2;border-color:#f4f4f2;color:#111214} #rx-sheet .rx-tfix:hover{background:#fff;border-color:#fff}
  .rx-tok{display:inline-flex;align-items:center;gap:5px;height:34px;padding:0 12px;border-radius:999px;border:1px solid rgba(47,191,113,.55);background:rgba(47,191,113,.08);color:#5fd38d;font:600 14px Barlow,system-ui,sans-serif;cursor:pointer}
  .rx-tok svg{width:14px;height:14px} .rx-tok:hover{background:rgba(47,191,113,.16)}
  .rx-trow.done .rx-ti{background:#2fbf71;border-color:#2fbf71;color:#fff}
  .rx-trow.done .rx-lt b{color:#7d808a;text-decoration:line-through;text-decoration-color:rgba(125,128,138,.7)} .rx-trow.done .rx-lt small{color:#5f626b}
  .rx-trow.just .rx-lt b{transition:color .45s .15s} .rx-trow.just.done .rx-ti{animation:rxTick .55s cubic-bezier(.3,1.6,.5,1)} .rx-trow.away{opacity:0;transform:translateY(-6px)}
  .rx-trow.just.done{background:rgba(47,191,113,.07);transition:background .4s}
  @keyframes rxTick{0%{transform:scale(.6)}100%{transform:scale(1)}}
  .rx-tdonelist{background:none} .rx-tdonelist .rx-trow{min-height:50px}
  .rx-tshow{display:block;margin:0 auto 14px}
  .rx-tempty{padding:22px 4px;text-align:center;color:#9a9ca3;font-size:15px}
  @media (prefers-reduced-motion:reduce){.rx-trow,.rx-ti,.rx-tprog u{transition:none}.rx-trow.just.done .rx-ti{animation:none}}
  .rx-flash{border-radius:12px;animation:rxFlash 2.2s ease-out}
  @keyframes rxFlash{0%,100%{box-shadow:0 0 0 0 rgba(255,90,31,0);outline:2px solid rgba(255,90,31,0);outline-offset:6px}15%,55%{box-shadow:0 0 0 6px rgba(255,90,31,.22);outline:2px solid #FF5A1F;outline-offset:4px}}
  @media (prefers-reduced-motion:reduce){.rx-flash{animation:none;outline:2px solid #FF5A1F;outline-offset:4px}}
  .rx-lbar{display:flex;align-items:center;gap:12px;width:100%;margin:14px 0 4px;padding:12px 14px;border-radius:14px;border:1px solid rgba(255,90,31,.5);background:rgba(255,90,31,.08);color:#f4f4f2;font:15px Barlow,system-ui,sans-serif;text-align:left;cursor:pointer}
  .rx-lbar i{flex:none;width:9px;height:9px;border-radius:50%;background:#ff5a1f;box-shadow:0 0 0 4px rgba(255,90,31,.2)} .rx-lbar span{flex:1;min-width:0} .rx-lbar u{flex:none;color:#ff9d6b;font-weight:600;text-decoration:none}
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
  .rx-ctiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}
  .rx-ctiles button{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 12px;border:1px solid #3b3e47;border-radius:12px;background:#15161b;color:#d5d6d9;font:700 15px Barlow,system-ui,sans-serif;text-align:left;cursor:pointer;transition:border-color .15s ease,background .15s ease,color .15s ease}
  .rx-ctiles button::before{content:"";flex:none;width:16px;height:16px;border-radius:50%;border:2px solid #50545e;box-sizing:border-box;transition:border-color .15s ease,border-width .15s ease}
  .rx-ctiles button:hover{border-color:#5a5d66;color:#fff}
  .rx-ctiles button[aria-checked="true"]{border-color:#FF5A1F;background:rgba(255,90,31,.1);color:#fff}
  .rx-ctiles button[aria-checked="true"]::before{border:5px solid #FF5A1F}
  .rx-rdw:not([hidden]){animation:rxCalIn .25s ease}
  .rx-clsw{display:grid;gap:16px}
  .rx-clsw .rx-ctiles{animation:rxCalIn .2s ease}
  .rx-csel{display:flex;align-items:center;gap:12px;width:100%;min-height:50px;padding:0 14px;border:1px solid #FF5A1F;border-radius:12px;background:rgba(255,90,31,.1);color:#fff;font:inherit;text-align:left;cursor:pointer}
  .rx-csel span{flex:1;min-width:0;display:flex;align-items:center;gap:10px;white-space:nowrap;overflow:hidden}
  .rx-csel b{font:700 16px Barlow,system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis}
  .rx-csel i{font-style:normal;color:#FF5A1F;font-weight:700}
  .rx-csel em{font-style:normal;font-size:13.5px;font-weight:600;color:#FF5A1F;flex:none}
  .rx-csel:hover em{text-decoration:underline}
  .rx-clsh{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 0 6px} .rx-sheet .rx-clsh label.rx-f{margin:0} .rx-clsh small{font-size:12px;color:#8e919b;text-align:right}
  .rx-full{display:flex;align-items:center;gap:12px;width:100%;padding:14px;border-radius:14px;border:1px solid #3b3e47;background:#15161b;color:#f4f4f2;cursor:pointer;text-align:left;font:inherit}
  .rx-full span{flex:1;display:grid} .rx-full b{font-size:16px} .rx-full small{color:#8e919b;font-size:13.5px}
  .rx-tog{width:46px;height:28px;border-radius:999px;background:#3b3e47;position:relative;flex:none;transition:background .15s}
  .rx-tog::after{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .15s}
  .rx-full.rx-mini{display:inline-flex;align-items:center;gap:10px;width:auto;height:48px;padding:0;border:0;background:none;color:#a9abb2;font:14px Barlow,system-ui,sans-serif;cursor:pointer}
  span.rx-f{display:block}
  .rx-mini .on{display:none} .rx-mini[aria-checked="true"] .on{display:inline} .rx-mini[aria-checked="true"] .off{display:none}
  .rx-full[aria-checked="true"] .rx-tog{background:#FF5A1F} .rx-full[aria-checked="true"] .rx-tog::after{transform:translateX(18px)}
  .rx-rds{display:grid;border:1px solid #2a2c33;border-radius:14px;overflow:hidden}
  .rx-rd{display:grid;grid-template-columns:24px 92px 1fr;gap:12px;align-items:center;padding:12px 14px;border:0;border-bottom:1px solid #23252b;background:#14151a;color:#f4f4f2;cursor:pointer;text-align:left;font:inherit}
  .rx-rd:last-child{border-bottom:0}
  .rx-rd i{width:22px;height:22px;border-radius:6px;border:2px solid #50545e;display:flex;align-items:center;justify-content:center}
  .rx-rd[aria-checked="true"] i{background:#FF5A1F;border-color:#FF5A1F}
  .rx-rd[aria-checked="true"] i::after{content:"✓";color:#fff;font-size:13px;font-weight:700;font-style:normal}
  .rx-rd[aria-checked="false"] .rx-rd-t,.rx-rd[aria-checked="false"] .rx-rd-d{opacity:.45}
  .rx-rd-d{font:700 15px 'Barlow Condensed'}
  .rx-rd.past{background:#111216} .rx-rd.past .rx-rd-d,.rx-rd.past .rx-rd-t b{color:#9a9ca3} .rx-rd-past{color:#8e919b;font-weight:600}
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
  .rx-sheet label.rx-f,.rx-sheet span.rx-f{display:block;font-size:14px;font-weight:600;color:#e9e9e6;margin:0 0 6px}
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
  .rx-srch-d svg{width:26px;height:12px;margin-top:-6px} .rx-sheet .rx-srch-d input{padding-left:50px}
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
  /* custom event in two steps: details, then the schedule on a full-height sheet */
  .rx-st{display:grid;gap:16px}
  .rx-sheet label.rx-f .rx-opt{margin-left:6px;font-size:12.5px;font-weight:500;color:#6c6f77}
  .rx-dl2{display:grid;gap:16px;grid-template-areas:"d" "c" "l"}
  .rx-dl2-d{grid-area:d;min-width:0}.rx-dl2-l{grid-area:l;min-width:0}.rx-dl2 > .rx-cal{grid-area:c;margin-top:-8px}
  .rx-dl2 .rx-field span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  @media (min-width:520px){.rx-dl2{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);grid-template-areas:"d l" "c c";column-gap:12px}}
  .rx-sheet.rx-tall{height:92vh;height:92dvh}
  @media (min-width:700px){.rx-sheet.rx-tall{max-width:680px;height:86vh;height:86dvh}}
  .rx-sum{background:#121419}
  .rx-sday-h small{font-size:12px;font-weight:600;color:#6c6f77}
  .rx-sadd{width:100%;min-height:46px;display:flex;align-items:center;justify-content:center;gap:6px;border:1px dashed #3b3e47;border-radius:14px;background:none;color:#c9cad0;font:600 14px Barlow,system-ui,sans-serif;cursor:pointer;transition:border-color .15s ease,color .15s ease}
  .rx-sadd:hover{border-color:#FF5A1F;color:#fff}
  .rx-sadd svg{color:#FF5A1F}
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
  .rx-clash{display:inline-flex;align-items:center;gap:6px;vertical-align:middle;margin:-4px 0 -2px 8px;padding:0 10px;height:26px;border-radius:999px;border:0;background:rgba(242,178,15,.14);color:#f5c242;font:600 12px Barlow,system-ui,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer;white-space:nowrap}
  .rx-clash i{width:6px;height:6px;border-radius:50%;background:#f5c242}
  .rx-cw{padding:14px 0 4px}.rx-cw + .rx-cw{border-top:1px solid #23252b}
  .rx-cw-h{font:700 13px 'Barlow Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f5c242;margin:0 0 10px}
  .rx-cw-o{display:grid;gap:8px}
  .rx-cw-b{display:grid;grid-template-columns:44px minmax(0,1fr) 22px;gap:12px;align-items:center;width:100%;min-height:60px;padding:10px 12px;border-radius:14px;border:1px solid #2a2c33;background:#14151a;color:#f4f4f2;font:inherit;text-align:left;cursor:pointer;transition:border-color .15s,background .15s}
  .rx-cw-b img{width:44px;height:28px;object-fit:contain}
  .rx-cw-ph{width:44px;height:28px;border-radius:8px;background:#1f2127;display:grid;place-items:center;color:#8b8e97;font:600 18px Barlow,system-ui,sans-serif}
  .rx-cw-b b{display:block;font:600 15px/1.2 Barlow,system-ui,sans-serif}
  .rx-cw-b small{display:block;margin-top:2px;font:500 12.5px Barlow,system-ui,sans-serif;color:#8e919b}
  .rx-cw-b i{width:22px;height:22px;border-radius:50%;border:2px solid #4a4d56}
  .rx-cw-b[aria-checked="true"]{border-color:#FF5A1F;background:rgba(255,90,31,.08)}
  .rx-cw-b[aria-checked="true"] i{border:6px solid #FF5A1F}
  .rx-cw-b:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
.rx-clashnote{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;margin-top:12px;padding:12px 14px;border-radius:14px;border:1px solid rgba(242,178,15,.35);background:rgba(242,178,15,.07);color:#f4f4f2;text-align:left;cursor:pointer;font:inherit}
.rx-cn-ic{width:40px;height:40px;border-radius:12px;background:rgba(242,178,15,.16);color:#f5c242;display:grid;place-items:center}.rx-cn-ic svg{width:21px;height:21px}
.rx-cn-t b{display:block;font:600 15px/1.25 Barlow,system-ui,sans-serif}.rx-cn-t small{display:block;margin-top:2px;font:500 13px Barlow,system-ui,sans-serif;color:#b9a46a}
.rx-cn-go{font:400 26px/1 Barlow,system-ui,sans-serif;color:#f5c242}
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
  .rx-selb{display:flex;align-items:center;gap:9px;width:100%;min-height:48px;padding:0 14px;border-radius:12px;border:1px solid #3b3e47;background:#0d0e11;color:#f4f4f2;font:500 16px Barlow,system-ui,sans-serif;text-align:left;cursor:pointer;overflow:hidden}
  .rx-selb span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rx-selb::after{content:"";margin-left:auto;flex:none;width:7px;height:7px;border-right:2px solid #8b8e97;border-bottom:2px solid #8b8e97;transform:translateY(-2px) rotate(45deg)}
  .rx-selb:focus-visible{outline:2px solid #FF5A1F;outline-offset:2px}
  .rx-flag{font-size:20px;line-height:1}.rx-natph{color:#7b7e87}
  .rx-agerow{display:flex;align-items:center;justify-content:space-between;gap:14px}
  #rx-sheet input[type="date"]{color-scheme:dark;-webkit-appearance:none;appearance:none;display:flex;align-items:center;text-align:left}
  .rx-sw button{width:38px;height:38px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0}
  .rx-sw button[aria-checked="true"]{border-color:#f4f4f2;transform:scale(1.08)}
  .rx-sw label{width:38px;height:38px;border-radius:50%;border:2px dashed #3b3e47;overflow:hidden;cursor:pointer;display:block}
  .rx-sw.rx-sw-sm{gap:8px} .rx-sw.rx-sw-sm button,.rx-sw.rx-sw-sm label{width:26px;height:26px}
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
      $("#rx-sheet").classList.remove("rx-tall");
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
    const TEAM = p.kind === "team";
    // the title exactly as the page writes it (teams: the team name, its last word in the accent)
    const tw = String(p.display_name || "").trim().toUpperCase().split(/\s+/), tl = tw.pop() || "";
    const nSoc = Object.values(so).filter(Boolean).length + (p.contact_email ? 1 : 0) + 1;   // + the share button
    const title = `${rnxNameHtml({ team: TEAM, name: p.display_name, first: p.first_name, last: p.last_name })}<span class="nm-soc">${"<i></i>".repeat(Math.min(nSoc, 9))}</span>`;
    const phHtml = () => `<div class="rx-phrow rx-lgrow"><div class="rx-lgbox">${rnxThumbBtn(prev ? rnxPhotoThumb(prev, pos, title, { logo: lgUrl(), lgs }) : `<div class="rxt"><span class="rxt-empty">${CAM}Your photo</span></div>`, "rx-phbox", prev ? "Change photo" : "Add photo")}</div>${prev ? `<button type="button" class="rx-link rx-lgx" id="rx-phx">Remove photo</button>` : ""}<div class="rx-phbtns"><button type="button" class="rx-b" id="rx-ph">${CAM.replace("<svg", '<svg width="16" height="16"')} ${prev ? "Change photo" : "Add photo"}</button>${prev ? `<button type="button" class="rx-b" id="rx-adj">${PEN.replace("<svg", '<svg width="15" height="15"')} Adjust</button>` : ""}</div></div>`;
    // about: nationality / country, date of birth (private: fans only see the age, if allowed) / founding year
    let nat = p.nationality || "", dob0 = "";
    if (!TEAM) { try { const rows = await api(`profile_private?profile_id=eq.${p.id}&select=birth_date`); dob0 = (rows && rows[0] && rows[0].birth_date) || ""; } catch (e) {} }
    const natHtml = () => { const c = nat && window.rnxCountry ? rnxCountry(nat) : null; return c ? `<span class="rx-flag" aria-hidden="true">${c.flag}</span><span>${esc(c.name)}</span>` : `<span class="rx-natph">Select</span>`; };
    const r = await sheet("Edit profile", `
      <div class="rx-grp2">Photo</div><div id="rx-phw">${phHtml()}</div>
      <div class="rx-grp2">Logo</div><div id="rx-lgw">${lgHtml()}</div><div class="rx-help" style="margin-top:-6px">A logo file, a photo or a screenshot: we find your logo and remove the background.</div>
      <div class="rx-grp2">Name</div>
      ${TEAM ? `<div><label class="rx-f" for="rx-team-name">Team name</label><input id="rx-team-name" value="${esc(p.display_name || "")}" autocomplete="organization"><div class="rx-help">As it's written officially, for example Cadillac Wayne Taylor Racing.</div></div>`
      : `<div class="rx-two"><div><label class="rx-f" for="rx-first">First name</label><input id="rx-first" value="${esc(p.first_name || "")}" autocomplete="given-name"></div>
      <div><label class="rx-f" for="rx-last">Last name</label><input id="rx-last" value="${esc(last)}" autocomplete="family-name"></div></div>`}
      <div class="rx-two"><div><span class="rx-f" id="rx-nat-l">${TEAM ? "Country" : "Nationality"}</span><button type="button" class="rx-selb" id="rx-nat" aria-labelledby="rx-nat-l rx-nat">${natHtml()}</button></div>
      ${TEAM ? `<div><label class="rx-f" for="rx-founded">Founded</label><input id="rx-founded" value="${esc(p.founded_year || "")}" inputmode="numeric" maxlength="4" placeholder="Year" autocomplete="off"></div>`
      : `<div><label class="rx-f" for="rx-dob">Date of birth</label><input id="rx-dob" type="date" value="${esc(dob0)}" min="1930-01-01" max="${new Date().toISOString().slice(0, 10)}" autocomplete="bday"></div>`}</div>
      ${TEAM ? "" : `<div class="rx-agerow"><div><span class="rx-f" id="rx-age-l" style="margin:0">Show my age</span><div class="rx-help" style="margin-top:2px">Fans see your age, never your date of birth.</div></div><button type="button" class="rx-full rx-mini" id="rx-age" role="switch" aria-labelledby="rx-age-l" aria-checked="${p.show_age !== false}"><i class="rx-tog"></i><span class="on">On</span><span class="off">Off</span></button></div>`}
      <div class="rx-grp2">Links</div>
      ${SOCIALS.map(s => `<div><label class="rx-f" for="rx-s-${s.k}">${s.l}</label><input id="rx-s-${s.k}" value="${esc(handleOf(s.k, so[s.k]))}" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="rx-help">${s.help}</div></div>`).join("")}
      <div><label class="rx-f" for="rx-store">Merch store</label><input id="rx-store" value="${esc(so.store || "")}" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="e.g. shop.yourname.com"><div class="rx-help">Your official shop: caps, t-shirts, model cars… Shown with your links.</div></div>
      <div><label class="rx-f" for="rx-web">Website</label><input id="rx-web" value="${esc(so.website || "")}" inputmode="url" autocapitalize="off"></div>
      <div><label class="rx-f" for="rx-mail">Contact email</label><input id="rx-mail" type="email" value="${esc(p.contact_email || "")}" inputmode="email"><div class="rx-help">Shown on your page for teams, media and partners.</div></div>`,
      { after() { if (window.rnxSocialWatch) SOCIALS.forEach(s => rnxSocialWatch($("#rx-s-" + s.k), s.k, token));
        $("#rx-nat").onclick = async () => { const v = await rnxCountryPick({ value: nat, title: TEAM ? "Team country" : "Nationality" }); if (v != null) { nat = v; $("#rx-nat").innerHTML = natHtml(); } $("#rx-nat").focus(); };
        if ($("#rx-age")) $("#rx-age").onclick = e => { const b = e.currentTarget; b.setAttribute("aria-checked", String(b.getAttribute("aria-checked") !== "true")); };
        const bind = () => {
          $("#rx-phbox").onclick = () => $("#rx-ph").click();
          $("#rx-ph").onclick = async () => { const f = await pickFile(); if (!f) return; file = f; phRemoved = false; prev = URL.createObjectURL(f); pos = (await rnxPhotoEditor(prev, null, title, { logo: lgUrl(), lgs })) || { x: 50, y: 35, z: 1 }; posChanged = true; $("#rx-phw").innerHTML = phHtml(); bind(); };
          if ($("#rx-adj")) $("#rx-adj").onclick = async () => { const n = await rnxPhotoEditor(prev, pos, title, { logo: lgUrl(), lgs }); if (n) { pos = n; posChanged = true; $("#rx-phw").innerHTML = phHtml(); bind(); } };
          if ($("#rx-phx")) $("#rx-phx").onclick = () => { file = null; prev = ""; pos = null; phRemoved = true; $("#rx-phw").innerHTML = phHtml(); bind(); };
          $("#rx-lgw").innerHTML = lgHtml(); bindLg();
        };
        const bindLg = () => {
          const ed = o => rnxLogoEditor({ photo: prev, pos, size: lgs, title, getToken: token, ...o });
          $("#rx-lgbox").onclick = () => $("#rx-lg").click();
          $("#rx-lg").onclick = async () => { const f = await pickFile(); if (!f) return; const r = await ed({ file: f, mode: LG.pending?.mode || LG.mode }); if (r) { LG.pending = r; LG.removed = false; if (r.size !== lgs) { lgs = r.size || 1; posChanged = true; } } $("#rx-phw").innerHTML = phHtml(); bind(); };
          if ($("#rx-lgc")) $("#rx-lgc").onclick = async () => { const r = await ed({ src: LG.pending?.src || LG.src || "", current: lgUrl(), mode: LG.pending?.mode || LG.mode }); if (r) { if (r.mode !== (LG.pending?.mode || LG.mode)) LG.pending = { src: LG.pending?.src || null, out: r.out, mode: r.mode }; if (r.size !== lgs) { lgs = r.size || 1; posChanged = true; } } $("#rx-phw").innerHTML = phHtml(); bind(); };
          if ($("#rx-lgx")) $("#rx-lgx").onclick = () => { LG.removed = true; LG.pending = null; $("#rx-phw").innerHTML = phHtml(); bind(); };
        };
        bind(); },
        collect() {
          if (TEAM ? !need("#rx-team-name", "Add your team name.") : (!need("#rx-first", "Add your first name.") || !need("#rx-last", "Add your last name."))) return null;
          const mail = $("#rx-mail").value.trim(); if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { alert("That contact email doesn't look right."); return null; }
          const socials = {}; SOCIALS.forEach(s => { const v = toUrl(s.k, $("#rx-s-" + s.k).value); if (v) socials[s.k] = v; });
          const webRaw = $("#rx-web").value.trim();
          if (webRaw && /@/.test(webRaw) && !/\//.test(webRaw.replace(/^https?:\/\//, ""))) { alert("That looks like an email address. Put it in Contact email, and your website address (like louisdeletraz.com) here."); $("#rx-web").focus(); return null; }
          const web = toUrl("website", webRaw); if (web) socials.website = web;
          const store = toUrl("website", $("#rx-store").value); if (store) socials.store = store;
          const tn = TEAM ? $("#rx-team-name").value.trim().replace(/\s+/g, " ") : "";
          const first = TEAM ? tn : $("#rx-first").value.trim(), lastn = TEAM ? null : $("#rx-last").value.trim();
          const fy = TEAM ? $("#rx-founded").value.replace(/\D/g, "") : "", dob = TEAM ? "" : $("#rx-dob").value;
          if (fy && !(+fy >= 1880 && +fy <= new Date().getFullYear())) { alert("The founding year doesn't look right."); $("#rx-founded").focus(); return null; }
          if (dob && !(dob > "1930-01-01" && dob < new Date().toISOString().slice(0, 10))) { alert("That date of birth doesn't look right."); $("#rx-dob").focus(); return null; }
          const about = { nationality: nat || null, ...(TEAM ? { founded_year: fy ? +fy : null } : { show_age: $("#rx-age").getAttribute("aria-checked") === "true" }), __dob: dob };
          return { ...about, first_name: first, last_name: lastn, display_name: TEAM ? tn : `${first} ${lastn}`, socials, contact_email: mail || null, ...(posChanged ? { photo_pos: { ...(pos || {}), lg: lgs } } : {}), ...(phRemoved && !file ? { photo_url: null, hero_url: null, photo_pos: lgs !== 1 ? { lg: lgs } : null } : {}) };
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
      const dob = r.__dob; delete r.__dob;
      await upd("profiles", p.id, { ...r, updated_at: new Date().toISOString() });
      // date of birth: private, only the page's own people can read it back
      if (!TEAM && dob !== dob0) await api("profile_private?on_conflict=profile_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ profile_id: p.id, birth_date: dob || null, updated_at: new Date().toISOString() }) });
    }, "Profile saved");
  }
  // ---------- subscription (Stripe Checkout and Customer Portal, through the billing function) ----------
  let BILL_ON = false;
  const JUST_PAID = new URLSearchParams(location.search).get("billing") === "done";   // read before the address is cleaned up
  const BILL_P = api("rpc/billing_on", { method: "POST", body: "{}" }).then(v => { BILL_ON = v === true; return BILL_ON; }).catch(() => false);
  async function loadLists() {
    if (!SERIES.length) [SERIES, VEH, X.DISC] = await Promise.all([api("series?select=id,slug,name,short_name,aliases,sport,logo_url,classes,class_groups,split_season&order=name"), api("vehicles?select=*&order=name"), api("disciplines?select=key,name,icon_svg&order=sort,name").catch(() => [])]);
  }
  async function addChampionship() {
    await loadLists();
    // fresh championships every time: classes or calendars approved while the editor was open
    SERIES = await api("series?select=id,slug,name,short_name,aliases,sport,logo_url,classes,class_groups,split_season&order=name").catch(() => SERIES);
    const SP = X.DISC.length ? Object.fromEntries(X.DISC.map(d => [d.key, d.name])) : { sportscars: "Sportscars", formula: "Formula", motorbikes: "Motorbikes" };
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
    // a team's next car in a championship it already runs keeps that championship's colour
    const same = R.entries.find(e => e.series_id === r.id);
    editEntry({ series_id: r.id, series: r, year: pick.year, hide: pick.hide, category: pick.category || null, subclass: pick.subclass || null, color: same?.color || COLORS.find(c => !R.entries.some(e => (e.color || "").toUpperCase() === c)) || COLORS[0] });
  }
  // which races you do: the whole season is ticked, untick the ones you skip. The season is asked only when two are published.
  async function pickRounds(s, en) {
    // a new entry: the season in progress whole (its past rounds too, so their results reach the page) and the seasons after
    let evs = await api(`events?series_id=eq.${s.id}&${en ? `year=eq.${en.year}` : `end_date=gte.${TODAY}`}&select=id,year,round,name,start_date,end_date,classes,venues(name,country)&order=start_date`);
    if (!en && evs.length) evs = await api(`events?series_id=eq.${s.id}&year=gte.${Math.min(...evs.map(e => e.year))}&select=id,year,round,name,start_date,end_date,classes,venues(name,country)&order=start_date`);
    // shared calendar (e.g. IMSA): the athlete's class decides which races are theirs
    const ck = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const CLS = (s.classes || []).length > 1 ? s.classes : [];
    let cls = CLS.find(c => ck(c) === ck(en?.category)) || null;
    // groups with their own classes (e.g. sand racing: Motos → CFS-1, CFS-2, …): the group decides the races, the class the position
    const GROUPS = s.class_groups || {}, hasGroups = Object.keys(GROUPS).length > 0;
    const subsOf = c => GROUPS[Object.keys(GROUPS).find(k => ck(k) === ck(c))] || [];
    let sub = subsOf(cls).find(x => ck(x) === ck(en?.subclass)) || null;
    const forCls = e => !CLS.length || !cls || !(e.classes || []).length || e.classes.some(c => ck(c) === ck(cls));
    // category / class: only the level being chosen shows its tiles; once picked it folds into one line ("Motos › CFS 1"), tap it to change
    const needSub = () => subsOf(cls).length > 1;
    let open = !CLS.length ? null : !cls ? "k" : needSub() && !sub ? "s" : null;
    const done = () => !CLS.length || (!!cls && (!needSub() || !!sub) && !open);
    const tiles = (id, lab, list, cur, key) => `<div><label class="rx-f" id="${id}l">${lab}</label><div class="rx-ctiles" role="radiogroup" aria-labelledby="${id}l" id="${id}">${list.map(c => `<button type="button" role="radio" data-${key}="${esc(c)}" aria-checked="${c === cur}">${esc(c)}</button>`).join("")}</div></div>`;
    const clsBox = () => {
      if (!CLS.length) return "";
      if (open === "k") return tiles("rx-ks", hasGroups ? "Your category" : "Your class", CLS, cls, "k");
      const line = `<div><label class="rx-f">${hasGroups ? (needSub() && sub && open !== "s" ? "Your category and class" : "Your category") : "Your class"}</label><button type="button" class="rx-csel" id="rx-csel" aria-label="Change"><span><b data-o="k">${esc(cls)}</b>${needSub() && sub && open !== "s" ? `<i aria-hidden="true">›</i><b data-o="s">${esc(sub)}</b>` : ""}</span><em>Change</em></button></div>`;
      return line + (open === "s" ? tiles("rx-ss", `Your class in ${esc(cls)}`, subsOf(cls), sub, "s") : "");
    };
    const clsSeg = () => `<div class="rx-clsw" id="rx-clsw">${clsBox()}</div>`;
    const bindCls = onDone => {
      const w = $("#rx-clsw"); if (!w) return;
      w.innerHTML = clsBox();
      $$("#rx-ks button").forEach(b => b.onclick = () => { if (b.dataset.k !== cls) sub = null; cls = b.dataset.k; open = needSub() && !sub ? "s" : null; bindCls(onDone); onDone && onDone(); });
      $$("#rx-ss button").forEach(b => b.onclick = () => { sub = b.dataset.s; open = null; bindCls(onDone); onDone && onDone(); });
      const c = $("#rx-csel"); if (c) c.onclick = e => { open = e.target.closest("[data-o]")?.dataset.o === "s" ? "s" : "k"; bindCls(onDone); onDone && onDone(); };
    };
    const needCls = () => { if (CLS.length && !cls) { alert(hasGroups ? "Choose your category." : "Choose your class."); return true; } if (needSub() && !sub) { alert(`Choose your class in ${cls}.`); return true; } open = null; return false; };
    // a team can run several cars in the same season, so its seasons are never "taken"
    const taken = new Set(R.profile.kind === "team" ? [] : R.entries.filter(e => e.series_id === s.id && e.id !== en?.id).map(e => e.year));
    const years = [...new Set(evs.map(e => e.year))].filter(y => !taken.has(y));
    // one more season after the last published one, for an athlete already signed for it
    if (!en && evs.length) { let y = Math.max(...evs.map(e => e.year)) + 1; while (taken.has(y)) y++; years.push(y); }
    let year = en ? en.year : years[0];
    let hidden = new Set();
    if (en) { const ov = await api(`event_overrides?profile_id=eq.${R.profile.id}&hidden=eq.true&select=event_id`); hidden = new Set(ov.map(o => o.event_id)); }
    if (evs.length && year == null && !en) { alert(`${s.short_name} is already in your season. Tap it in "Your season" to change it.`); return null; }
    if (!evs.length || year == null) {
      // nothing published: from September (or with a season across two years) the next season is the likely one; the athlete can pick the one after
      let y = en ? en.year : YEAR + (s.split_season || new Date().getMonth() >= 8 ? 1 : 0); while (!en && taken.has(y)) y++;
      if (en && !CLS.length) return { year: en.year, hide: [] };
      let y2 = y + 1; while (taken.has(y2)) y2++;
      const ok = await sheet(s.name, `${en ? "" : `<div><label class="rx-f" id="rx-yl">Which season?</label><div class="rx-seg" role="radiogroup" aria-labelledby="rx-yl" id="rx-ys">${[y, y2].map(v => `<button type="button" role="radio" data-y="${v}" aria-checked="${v === y}">${SEASON(s, v)}</button>`).join("")}</div></div>`}${clsSeg()}<div class="rx-help" style="font-size:15px;color:#d5d6d9">The calendar isn't published yet. Your races will appear on your page as soon as it is.</div>`, { ok: en ? "Save" : "Continue",
        after() { bindCls();
          $$("#rx-ys button").forEach(b => b.onclick = () => { y = +b.dataset.y; $$("#rx-ys button").forEach(x => x.setAttribute("aria-checked", x === b)); }); },
        collect() { return needCls() ? null : true; } });
      return ok ? { year: y, hide: [], category: cls, subclass: sub } : null;
    }
    const fmt = (a, b) => { const A = new Date(a + "T12:00:00Z"), B = new Date(b + "T12:00:00Z"), m = x => x.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }); return A.getUTCMonth() === B.getUTCMonth() ? `${A.getUTCDate()}–${B.getUTCDate()} ${m(A)}` : `${A.getUTCDate()} ${m(A)} – ${B.getUTCDate()} ${m(B)}`; };
    const list = () => evs.filter(e => e.year === year && forCls(e));
    // races of the season your class doesn't do: shown greyed, with the classes that do race there in red
    const unpub = () => !evs.some(e => e.year === year);
    const rows = () => unpub() ? `<div class="rx-help" style="font-size:15px;color:#d5d6d9;padding:6px 0">The ${esc(SEASON(s, year))} calendar isn't published yet. Your races will appear on your page as soon as it is.</div>` : evs.filter(e => e.year === year).map(e => forCls(e)
      ? `<button type="button" class="rx-rd${e.end_date < TODAY ? " past" : ""}" role="checkbox" data-ev="${e.id}" aria-checked="${!hidden.has(e.id)}"><i></i><span class="rx-rd-d">${fmt(e.start_date, e.end_date)}</span><span class="rx-rd-t"><b>${esc(e.name)}</b><small>${e.end_date < TODAY ? `<span class="rx-rd-past">Already raced</span> · ` : ""}${esc([e.venues?.name, e.venues?.country].filter(Boolean).join(", "))}</small></span></button>`
      : `<div class="rx-rd off" aria-disabled="true"><i></i><span class="rx-rd-d">${fmt(e.start_date, e.end_date)}</span><span class="rx-rd-t"><b>${esc(e.name)}</b><small class="rx-rd-x">Only ${esc(e.classes.join(" · "))}</small></span></div>`).join("");
    const count = () => { const l = list(); return l.filter(e => !hidden.has(e.id)).length + " of " + l.length; };
    const r = await sheet(`Your ${s.short_name} season`, `
      ${!en && years.length > 1 ? `<div><label class="rx-f" id="rx-yl">Which season?</label><div class="rx-seg" role="radiogroup" aria-labelledby="rx-yl" id="rx-ys">${years.map(y => `<button type="button" role="radio" data-y="${y}" aria-checked="${y === year}">${SEASON(s, y)}</button>`).join("")}</div></div>` : ""}
      ${clsSeg()}
      <div class="rx-rdw" id="rx-rdw"${done() ? "" : " hidden"}>
        <div class="rx-clsh"><label class="rx-f">Your races</label><small id="rx-cnt"${unpub() ? " hidden" : ""}>${count()}</small></div>
        <div class="rx-rds" id="rx-rds">${rows()}</div>
        <div class="rx-help" id="rx-rhelp"${unpub() ? " hidden" : ""}>Untick the races you skip.</div>
      </div>`,
      { ok: en ? "Save" : "Continue", after() {
        const sync = () => { $("#rx-cnt").textContent = count(); ["#rx-cnt", "#rx-rhelp"].forEach(q => $(q).hidden = unpub()); };
        const bind = () => $$("#rx-rds .rx-rd[data-ev]").forEach(b => b.onclick = () => { const id = b.dataset.ev; hidden.has(id) ? hidden.delete(id) : hidden.add(id); b.setAttribute("aria-checked", !hidden.has(id)); sync(); });
        const redraw = () => { $("#rx-rds").innerHTML = rows(); bind(); sync(); };
        // the races open below once the category (and class) are picked; nothing scrolls away
        bindCls(() => { const w = $("#rx-rdw"); w.hidden = !done(); if (!w.hidden) redraw(); });
        $$("#rx-ys button").forEach(b => b.onclick = () => { year = +b.dataset.y; $$("#rx-ys button").forEach(x => x.setAttribute("aria-checked", x === b)); redraw(); });
        bind(); sync();
      }, collect() { if (needCls()) return null; if (list().length && !list().some(e => !hidden.has(e.id))) { alert("Keep at least one race."); return null; } return true; } });
    if (!r) return null;
    const ids = list().map(e => e.id);
    return { year, hide: ids.filter(id => hidden.has(id)), show: ids.filter(id => !hidden.has(id)), category: cls, subclass: sub };
  }
  async function saveRounds(sel) {
    const rows = [...sel.hide.map(id => ({ profile_id: R.profile.id, event_id: id, hidden: true })), ...(sel.show || []).map(id => ({ profile_id: R.profile.id, event_id: id, hidden: false }))];
    if (rows.length) await api("event_overrides", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows) });
  }
  async function editEntry(en) {
    await loadLists();
    const isNew = !en.id, s = en.series || SERIES.find(x => x.id === en.series_id);
    let year = en.year, color = (en.color || COLORS[0]).toUpperCase(), vehicle = en.vehicles || VEH.find(v => v.id === en.vehicle_id) || null;
    let linkPicks = [];
    let photoFile = null, photoUrl = en.car_photo_url || "", rounds = en.hide ? { year, hide: en.hide, show: [] } : null;
    // rally: two people per car; the athlete is the driver or the co-driver, the name typed below is the other one
    const CREW = s?.sport === "rally" && R.profile.kind !== "team";
    let crew = en.crew_role || "driver";
    const matesLabel = () => CREW ? (crew === "co_driver" ? "Driver" : "Co-driver") : R.profile.kind === "team" ? "Drivers" : "Teammates";
    const vbox = () => vehicle ? `<div class="rx-vchip"><b>${esc(vehicle.name)}</b><button type="button" class="rx-b" id="rx-vchg">Change</button></div>` : `<div id="rx-vpk"></div>`;
    const VN = VNOUN(s), VIC = X.DISC.find(d => d.key === s?.sport)?.icon_svg || "";
    const phbox = () => `<div class="rxtile">${rnxThumbBtn(rnxCarThumb(photoUrl, VIC, VN), "rx-carbox", photoUrl ? "Change photo" : "Add photo")}<div class="rxtile-t"><b>${CAP(VN)} photo</b><button type="button" class="rxtile-b" id="rx-ph">${photoUrl ? "Change" : "Add photo"}</button><span class="rxtile-h">With your livery. Fans see it when they tap ${VN === "motorcycle" ? "Bike" : "Car"}.</span></div></div>`;
    const html = `
      <div style="display:flex;align-items:center;gap:14px"><div class="rx-lg" style="width:76px">${s?.logo_url ? `<img src="${esc(s.logo_url)}" alt="">` : `<span>${esc(s?.short_name || "")}</span>`}</div><div style="display:grid"><b style="font-size:17px">${esc(s?.name || "")}</b><small style="color:#8e919b">${SEASON(s, year)} season${(s?.classes || []).length > 1 && en.category ? " · " + esc(en.category) + (en.subclass ? " " + esc(en.subclass) : "") : ""}</small></div></div>
      ${isNew ? "" : `<button type="button" class="rx-full" id="rx-rounds"><span><b>${(s?.classes || []).length > 1 ? "Class and races" : "Races"}</b><small>${(s?.classes || []).length > 1 ? (en.category ? esc(en.category) + (en.subclass ? " " + esc(en.subclass) : "") + " · choose the rounds you do" : "Choose your class") : "Choose the rounds you do"}</small></span>${CHEV}</button>`}
      <div class="rx-two" style="grid-template-columns:120px 1fr"><div><label class="rx-f" for="rx-num">Race number</label><input id="rx-num" value="${esc(en.car_number || "")}" inputmode="numeric" autocomplete="off"></div><div><span class="rx-f" id="rx-res-l">${R.profile.kind === "team" ? "Show our results" : "Show my results"}</span><button type="button" class="rx-full rx-mini" id="rx-res" role="switch" aria-labelledby="rx-res-l" aria-checked="${en.show_results !== false}"><i class="rx-tog"></i><span class="on">On</span><span class="off">Off</span></button></div></div>
      ${R.profile.kind === "team" ? `<input type="hidden" id="rx-team" value="${esc(en.team || "")}">` : `<div><label class="rx-f" for="rx-team">Team</label><input id="rx-team" value="${esc(en.team || "")}" autocomplete="off"></div>`}
      ${CREW ? `<div><label class="rx-f" id="rx-crl">I'm the</label><div class="rx-seg" role="radiogroup" aria-labelledby="rx-crl" id="rx-crew">${[["driver", "Driver"], ["co_driver", "Co-driver"]].map(([k, l]) => `<button type="button" role="radio" data-r="${k}" aria-checked="${k === crew}">${l}</button>`).join("")}</div></div>` : ""}
      <div><label class="rx-f" for="rx-mates" id="rx-ml">${matesLabel()}</label><input id="rx-mates" value="${esc((en.teammates || []).join(", "))}" autocomplete="off"><div class="rx-help">${CREW ? "Their full name." : "Separate names with commas."}</div></div>
      <div><label class="rx-f">${CAP(VN)}</label><div id="rx-vbox">${vbox()}</div></div>
      <div id="rx-phbox">${phbox()}</div>
      ${R.profile.kind === "team" && !isNew ? `<button type="button" class="rx-full" id="rx-another"><span><b>Add another car</b><small>Another car in ${esc(s?.name || "this championship")} ${SEASON(s, year)}</small></span>${PLUS.replace("<svg", '<svg width="20" height="20" style="flex:none;color:var(--accent,#ff5a1f)"')}</button>` : ""}
      <div><label class="rx-f" id="rx-cl">Color <span class="rx-opt">How it shows on your page</span></label><div class="rx-sw rx-sw-sm" role="radiogroup" aria-labelledby="rx-cl" id="rx-cs">${COLORS.filter(c => c === color || !R.entries.some(x => x.id !== en.id && x.series_id !== en.series_id && (x.color || "").toUpperCase() === c)).map(c => `<button type="button" role="radio" aria-label="${c}" data-c="${c}" aria-checked="${c === color}" style="background:${c}"></button>`).join("")}<label title="Custom colour"><input type="color" id="rx-cc" value="${esc(color)}" aria-label="Custom colour"></label></div></div>`;
    const bindV = () => {
      if ($("#rx-vchg")) $("#rx-vchg").onclick = () => { vehicle = null; $("#rx-vbox").innerHTML = vbox(); bindV(); $("#rx-vq2")?.focus(); };
      if ($("#rx-vpk")) vehPicker($("#rx-vpk"), { noun: VN, icon: VIC, cls: () => rounds?.category || en.category || "", onPick: v => { vehicle = v; $("#rx-vbox").innerHTML = vbox(); bindV(); } });
      return;
      const q = $("#rx-vq"); if (!q) return; const l = $("#rx-vl");
      const show = () => { const t = q.value.trim().toLowerCase(); const hits = VEH.filter(v => !t || v.name.toLowerCase().includes(t)).slice(0, 12);
        l.innerHTML = hits.map(v => `<button type="button" data-v="${v.id}">${esc(v.name)}${v.engine ? `<br><small>${esc(v.engine)}</small>` : ""}</button>`).join("") || `<div class="rx-help" style="padding:8px 12px">No car found. Use "Add your car".</div>`;
        l.hidden = false; l.querySelectorAll("[data-v]").forEach(b => b.onmousedown = ev => { ev.preventDefault(); vehicle = VEH.find(v => v.id === b.dataset.v); $("#rx-vbox").innerHTML = vbox(); bindV(); }); };
      q.onfocus = show; q.oninput = show; q.onblur = () => setTimeout(() => l.hidden = true, 120);
    };
    const bindPh = () => { $("#rx-carbox").onclick = () => $("#rx-ph").click(); $("#rx-ph").onclick = async () => { const f = await pickFile(); if (!f) return; photoFile = f; photoUrl = URL.createObjectURL(f); $("#rx-phbox").innerHTML = phbox(); bindPh(); }; };
    const r = await sheet(isNew ? "Your entry" : "Edit entry", html, { ok: isNew ? "Add to my season" : "Save", del: !isNew && ROLE === "owner" ? "Remove" : null, delText: `Remove ${s?.name} ${SEASON(s, year)} from your page?`,
      after() {
        if ($("#rx-rounds")) $("#rx-rounds").onclick = async () => { sheetResolve = null; const sel = await pickRounds(s, en); if (sel) save(async () => { await saveRounds(sel); if ((sel.category && sel.category !== en.category) || (sel.subclass || null) !== (en.subclass || null)) await upd("entries", en.id, { category: sel.category || en.category, subclass: sel.subclass || null }); }, "Races saved"); else editEntry(en); };
        $$("#rx-cs button").forEach(b => b.onclick = () => { color = b.dataset.c; $$("#rx-cs button").forEach(x => x.setAttribute("aria-checked", x === b)); });
        $("#rx-cc").oninput = e => { color = e.target.value.toUpperCase(); $$("#rx-cs button").forEach(x => x.setAttribute("aria-checked", "false")); };
        bindV(); bindPh();
        $$("#rx-crew button").forEach(b => b.onclick = () => { crew = b.dataset.r; $$("#rx-crew button").forEach(x => x.setAttribute("aria-checked", x === b)); $("#rx-ml").textContent = matesLabel(); });
        // a name typed in Drivers (team) or Team (driver) can be a whatsthelink page: pick it to ask for a link
        const lf = R.profile.kind === "team" ? $("#rx-mates") : $("#rx-team");
        if (lf && lf.type !== "hidden") rnxPageSuggest(lf, { kind: R.profile.kind === "team" ? "athlete" : "team", multi: R.profile.kind === "team", exclude: [R.profile.id, ...LINKS.map(l => R.profile.kind === "team" ? l.driver_id : l.team_id)] });
        if ($("#rx-another")) $("#rx-another").onclick = () => { sheetResolve = null; editEntry({ series_id: en.series_id, series: s, year, category: en.category || null, color }); };
        // teams: results need the car number, so "Show our results" can't be switched on without one
        $("#rx-res").onclick = e => { const b = e.currentTarget; if (b.getAttribute("aria-checked") !== "true" && !$("#rx-num").value.trim()) { $("#rx-num").focus(); alert(`Add the race number first: without it we can't track results.`); return; } b.setAttribute("aria-checked", b.getAttribute("aria-checked") !== "true"); };
        if ($("#rx-vnew")) $("#rx-vnew").onclick = async () => { const draft = { show_results: $("#rx-res").getAttribute("aria-checked") === "true", car_number: $("#rx-num").value, team: $("#rx-team").value, teammates: $("#rx-mates").value.split(",").map(x => x.trim()).filter(Boolean), ...(CREW ? { crew_role: crew } : {}) };
          sheetResolve = null; const v = await newVehicle(); editEntry({ ...en, ...draft, year, color, hide: rounds?.hide, vehicles: v || vehicle, vehicle_id: (v || vehicle)?.id || null }); };
      },
      collect() {
        const n = $("#rx-num").value.trim().replace(/^#/, "");
        // teams: each car in a championship has its own number
        if (R.profile.kind === "team" && n && R.entries.some(x => x.id !== en.id && x.series_id === en.series_id && x.year === year && String(x.car_number || "") === n)) { $("#rx-num").focus(); alert(`#${n} is already one of your cars in ${s?.name || "this championship"}.`); return null; }
        // no number but results on (teams and drivers): back to the number, or save with results switched off
        if (!n && $("#rx-res").getAttribute("aria-checked") === "true") {
          rnxConfirm({ title: "No race number", text: `Without a race number we can't track results. Add the number, or save with results switched off.`, yes: "Save without results", no: "Add the number" }).then(ok => { if (!ok) return $("#rx-num").focus(); $("#rx-res").setAttribute("aria-checked", "false"); $("#rx-ok").click(); });
          return null;
        }
        $("#rx-num").value = n;
        const lf2 = R.profile.kind === "team" ? $("#rx-mates") : $("#rx-team");
        linkPicks = lf2?.rnxPicks ? lf2.rnxPicks() : [];
        return { year, show_results: $("#rx-res").getAttribute("aria-checked") === "true", color: /^#[0-9A-F]{6}$/i.test(color) ? color : COLORS[0], car_number: $("#rx-num").value.trim() || null, team: $("#rx-team").value.trim() || null, teammates: $("#rx-mates").value.split(",").map(x => x.trim()).filter(Boolean), vehicle_id: vehicle?.id || null, ...(CREW ? { crew_role: crew } : {}) }; } });
    if (!r) return;
    if (r.__delete) return save(() => api(`entries?id=eq.${en.id}`, { method: "DELETE" }), "Removed");
    save(async () => {
      if (photoFile) r.car_photo_url = await upload(await safePicture(photoFile, false, 1600), `cars/${R.profile.id}-${Date.now()}.jpg`);
      let eid = en.id;
      if (isNew) { const made = await ins("entries", { profile_id: R.profile.id, series_id: en.series_id, ...(en.category ? { category: en.category } : {}), ...(en.subclass ? { subclass: en.subclass } : {}), ...r }); eid = made?.[0]?.id || null; if (rounds) await saveRounds(rounds); }
      else await upd("entries", en.id, r);
      await sendLinks(linkPicks, eid);
    }, isNew ? "Added to your season" : linkPicks.length ? "Saved · connection request sent" : "Saved");
  }
  // ---------- team ↔ driver page links: one side asks (by picking the page in a Drivers / Team field), the other approves ----------
  // a bell in the bottom menu bar (orange dot when a request waits) opens the Notifications (To do / Connections)
  let LINKS = [];
  const linkRpc = (fn, body) => api("rpc/" + fn, { method: "POST", body: JSON.stringify(body) });
  async function sendLinks(picks, entryId) { for (const p of picks || []) { try { await linkRpc("link_request_car", { p_from: R.profile.id, p_to: p.id, p_entry: entryId || null }); } catch (e) {} } }
  // ---------- "Finish your page": what's still missing, each with a button to the exact place ----------
  let LIVE = true;
  function todos() {
    const p = R.profile, so = p.socials || {}, TEAMP = p.kind === "team", hid = new Set(p.todo_hidden || []);
    const L = [];
    // key, title, small line under it (championship · car), done?, where Fix goes, optional (can be "Not needed")
    const add = (key, t, sub, done, fix, opt, kind) => L.push({ key, t, sub: sub || "", done: !!done, fix, opt: !!opt, kind: kind || "", hidden: !done && !!opt && hid.has(key) });
    if (ROLE === "owner") add("live", "Make your page live", "", LIVE, () => X.billingGate({ force: true }));
    add("champ", "Add a championship", "", R.entries.length, () => addChampionship());
    add("photo", TEAMP ? "Add a team photo" : "Add your photo", "", p.photo_url || p.hero_url, () => openProfileAt("#rx-phw"));
    add("logo", TEAMP ? "Add your team logo" : "Add your logo", "", p.logo_url, () => openProfileAt("#rx-lgw"), true);
    add("links", "Add your social links", "", Object.values(so).some(Boolean), () => openProfileAt("#rx-s-instagram"), true);
    // these two can't be checked: Share counts once the phone's share sheet was used, "bio" once they tap Done
    add("share", "Share your page with fans and friends", "", hid.has("done:share"), null, false, "share");
    add("bio", "Add your page link to your bio", "", hid.has("done:bio"), null, false, "bio");
    for (const e of R.entries) {
      const where = [e.series?.name, e.car_number ? "#" + e.car_number : ""].filter(Boolean).join(" · ");
      add("num:" + e.id, "Add the race number", e.series?.name, e.car_number, () => { editEntry(e); flashAt("#rx-num"); });
      add("car:" + e.id, "Choose the car", where, e.vehicle_id, () => { editEntry(e); flashAt("#rx-vbox"); });
      if (TEAMP) add("drv:" + e.id, "Add the drivers", where, (e.teammates || []).length, () => { editEntry(e); flashAt("#rx-mates"); });
      add("carphoto:" + e.id, "Add a photo of the car", where, e.car_photo_url, () => { editEntry(e); flashAt("#rx-phbox"); }, true);
    }
    add("partners", "Add your partners' logos", "", (R.sponsors || []).length, () => { editPartner(); flashAt("#rx-plw"); }, true);
    return L;
  }
  // Edit profile, scrolled to the part to fill in
  function openProfileAt(sel) { editProfile(); flashAt(sel); }
  // the sheet that just opened: scroll to the thing to fill in and light it up for a moment
  function flashAt(sel) {
    let n = 0;
    const go = () => {
      const el = $(sel);
      if (!el) { if (n++ < 12) setTimeout(go, 120); return; }
      const sc = el.closest(".rx-sb, .rx-sheet-b, [data-scroll]") || $("#rx-sheet .rx-body") || null;
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      setTimeout(() => { el.classList.remove("rx-flash"); void el.offsetWidth; el.classList.add("rx-flash"); if (el.matches("input")) el.focus({ preventScroll: true }); }, 380);
      setTimeout(() => el.classList.remove("rx-flash"), 2600);
    };
    setTimeout(go, 380);
  }
  async function linksBell() {
    const me = R.profile.id;
    try { LINKS = await api(`page_links?or=(team_id.eq.${me},driver_id.eq.${me})&select=*,team:team_id(id,slug,display_name,photo_url),driver:driver_id(id,slug,display_name,photo_url),entry:entry_id(car_number,year,series(name))&order=created_at.desc`); } catch (e) { return; }
    const other = l => R.profile.kind === "team" ? l.driver : l.team;
    LINKS = LINKS.filter(other);
    LIVE = await X.pageLive().catch(() => true);
    const waiting = LINKS.filter(l => l.status === "pending" && l.requested_by !== me).length;
    const todo = todos().filter(t => !t.done && !t.hidden).length;
    const bar = $(".rx-tabs"); if (!bar) return;
    bar.querySelector("#rx-bell")?.remove();
    const b = document.createElement("button"); b.type = "button"; b.id = "rx-bell"; b.className = "rx-bell";
    // orange dot: a request is waiting (someone waits on you); white dot: things to finish on your page
    b.setAttribute("aria-label", waiting ? `Notifications: ${waiting} connection request${waiting > 1 ? "s" : ""} waiting` : todo ? `Notifications: ${todo} thing${todo > 1 ? "s" : ""} to finish on your page` : "Notifications");
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.5a6 6 0 0 1 12 0c0 4.6 1.6 6.3 2.3 7H3.7c.7-.7 2.3-2.4 2.3-7z"/><path d="M10 19.5a2 2 0 0 0 4 0"/></svg>${waiting ? `<i class="rx-tdot" aria-hidden="true"></i>` : todo ? `<i class="rx-tdot todo" aria-hidden="true"></i>` : ""}`;
    b.onclick = () => requestsSheet();
    bar.insertBefore(b, bar.querySelector("#rx-tab-acct") || bar.querySelector(".rx-tsep")); bar.dispatchEvent(new Event("rx-relayout"));
    // back from a Fix (the page reloads after saving): the list again, the item ticking off if it's done now
    let back = null; try { back = JSON.parse(sessionStorage.getItem(BACK_K()) || "null"); sessionStorage.removeItem(BACK_K()); } catch (e) {}
    if (back && Date.now() - back.at < 10 * 60e3) { const t = todos().find(x => x.key === back.k); if (t && t.done) setTimeout(() => requestsSheet({ tab: "todo", just: t.key }), 700); }
  }
  // the Notifications sheet: two tabs, "To do" (what's left on your page) and "Connections" (links with teams / drivers).
  // Opens on To do, unless a request is waiting. o.just: the item just done (after a Fix), shown ticking off.
  const BACK_K = () => "rnx_todo_back:" + R.profile.id;
  async function requestsSheet(o = {}) {
    const me = R.profile.id, TEAMP = R.profile.kind === "team", other = l => TEAMP ? l.driver : l.team;
    const av = x => x?.photo_url ? `<img src="${esc(x.photo_url)}" alt="">` : `<span>${esc((x?.display_name || "?").slice(0, 1))}</span>`;
    const inc = LINKS.filter(l => l.status === "pending" && l.requested_by !== me);
    const linked = LINKS.filter(l => l.status === "approved");
    const sent = LINKS.filter(l => l.requested_by === me && l.status !== "approved");
    const car = l => l.entry ? `<small class="rx-lcar">${esc([l.entry.series?.name, l.entry.car_number ? "#" + l.entry.car_number : ""].filter(Boolean).join(" · "))}</small>` : "";
    const row = (l, line, acts) => `<div class="rx-lrow${acts.includes("data-lok") ? " two" : ""}"><span class="rx-lav">${av(other(l))}</span><span class="rx-lt"><b>${esc(other(l).display_name)}</b>${car(l)}${line}</span><span class="rx-la">${acts}</span></div>`;
    const sec = (h, rows) => rows.length ? `<div class="rx-lsec"><div class="rx-lsh">${h}</div>${rows.join("")}</div>` : "";
    const T = todos(), shown = T.filter(t => !t.hidden), open = shown.filter(t => !t.done), done = shown.filter(t => t.done), hiddenN = T.filter(t => t.hidden).length;
    const CHECK2 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    // the item just done is drawn as still open, then ticks off in front of the person
    const todoRow = t => { const isDone = t.done && o.just !== t.key; const acts = t.kind === "bio" ? `<button type="button" class="rx-b rx-tfix" data-tcopy>Copy link</button><button type="button" class="rx-tok" data-tmark="bio">${CHECK2}Done</button>` : t.kind === "share" ? `<button type="button" class="rx-b rx-tfix" data-tshare>Share</button><button type="button" class="rx-tok" data-tmark="share">${CHECK2}Done</button>` : `${t.opt ? `<button type="button" class="rx-tskip" data-thide="${esc(t.key)}">Not needed</button>` : ""}<button type="button" class="rx-b rx-tfix" data-tfix="${esc(t.key)}">Fix</button>`;
      return `<div class="rx-trow${isDone ? " done" : ""}${o.just === t.key ? " just" : ""}" data-tk="${esc(t.key)}"><span class="rx-ti">${CHECK2}</span><span class="rx-lt"><b>${esc(t.t)}</b>${t.sub ? `<small>${esc(t.sub)}</small>` : ""}</span>${isDone ? "" : `<span class="rx-la">${acts}</span>`}</div>`; };
    // the item just done starts in the open list, then ticks off
    const justT = o.just && done.find(t => t.key === o.just);
    const openRows = [...(justT ? [justT] : []), ...open], doneRows = done.filter(t => t !== justT);
    const nOpen = open.length + (justT ? 1 : 0), nDone = done.length - (justT ? 1 : 0);
    const prog = (a, b) => `<div><b>${a ? `${a} thing${a > 1 ? "s" : ""} left` : "Your page is complete"}</b><span>${b} of ${shown.length} done</span></div><i><u style="width:${shown.length ? Math.round(b / shown.length * 100) : 100}%"></u></i>`;
    const todoPane = `<div class="rx-tprog">${prog(nOpen, nDone)}</div>
      ${openRows.length ? `<div class="rx-tlist">${openRows.map(todoRow).join("")}</div>` : ""}
      ${doneRows.length ? `<div class="rx-tlist rx-tdonelist"><div class="rx-lsh">Done</div>${doneRows.map(todoRow).join("")}</div>` : ""}
      ${hiddenN ? `<button type="button" class="rx-link rx-tshow" id="rx-tshow">Show ${hiddenN} hidden item${hiddenN > 1 ? "s" : ""}</button>` : ""}`;
    const reqPane = (inc.length || linked.length || sent.length ? sec("Waiting for you", inc.map(l => row(l, `<em class="ask">${TEAMP ? "Added your team to their page" : "Added you as a driver on their page"}</em>`, `<button type="button" class="rx-b" data-lno="${l.id}">Decline</button><button type="button" class="rx-b pri" data-lok="${l.id}">Approve</button>`)))
      + sec("Connected", linked.map(l => row(l, `<em class="ok">Connected</em>`, `<button type="button" class="rx-b" data-lrm="${l.id}">Remove</button>`)))
      + sec("Sent", sent.map(l => row(l, l.status === "declined" ? `<em class="no">Declined</em>` : `<em>Waiting for their approval</em>`, l.status === "declined" ? "" : `<button type="button" class="rx-b" data-lrm="${l.id}">Cancel</button>`))) : `<div class="rx-tempty">No connections yet.</div>`)
      + `<div class="rx-help">${TEAMP ? "When a driver adds your team to their page, it appears here for you to approve." : "When a team adds you as one of their drivers, it appears here for you to approve."}</div>`;
    const tab = o.tab || (inc.length ? "req" : "todo");
    const html = `<div class="rx-ntabs" role="tablist"><button type="button" role="tab" data-nt="todo" aria-selected="${tab === "todo"}">To do${nOpen ? `<em class="w">${nOpen}</em>` : ""}</button><button type="button" role="tab" data-nt="req" aria-selected="${tab === "req"}">Connections${inc.length ? `<em class="o">${inc.length}</em>` : ""}</button></div>
      <div class="rx-npane" data-np="todo"${tab === "todo" ? "" : " hidden"}>${todoPane}</div><div class="rx-npane" data-np="req"${tab === "req" ? "" : " hidden"}>${reqPane}</div>`;
    const reopen = (x = {}) => { closeSheet(null); linksBell(); setTimeout(() => requestsSheet(x), 280); };
    await sheet("Notifications", html, { footer: false, after() {
      $$("#rx-sheet [data-nt]").forEach(b => b.onclick = () => { $$("#rx-sheet [data-nt]").forEach(x => x.setAttribute("aria-selected", String(x === b))); $$("#rx-sheet [data-np]").forEach(p => p.hidden = p.dataset.np !== b.dataset.nt); });
      // Fix: remember the item, so the list comes back (and ticks it off) once it's saved
      $$("#rx-sheet [data-tfix]").forEach(b => b.onclick = () => { const t = T.find(x => x.key === b.dataset.tfix); try { sessionStorage.setItem(BACK_K(), JSON.stringify({ k: t.key, at: Date.now() })); } catch (e) {} closeSheet(null); setTimeout(() => t && t.fix(), 260); });
      $$("#rx-sheet [data-thide]").forEach(b => b.onclick = async () => { const k = b.dataset.thide, next = [...new Set([...(R.profile.todo_hidden || []), k])]; b.disabled = true; try { await saveHidden(next); R.profile.todo_hidden = next; } catch (e) { b.disabled = false; return; } reopen({ tab: "todo" }); });
      if ($("#rx-tshow")) $("#rx-tshow").onclick = async () => { try { await saveHidden([]); R.profile.todo_hidden = []; } catch (e) { return; } reopen({ tab: "todo" }); };
      // tick an item off in place: the circle turns green, the title greys out, the count and bar move, then it slides into Done
      let left = nOpen, did = nDone;
      const tick = key => {
        const j = $(`#rx-sheet .rx-trow[data-tk="${key}"]`); if (!j || j.classList.contains("done")) return;
        j.classList.add("just"); j.querySelector(".rx-la")?.remove(); void j.offsetWidth; j.classList.add("done");
        left--; did++; $("#rx-sheet .rx-tprog").innerHTML = prog(left, did);
        const badge = $('#rx-sheet [data-nt="todo"] em'); if (badge) { if (left) badge.textContent = left; else badge.remove(); }
        setTimeout(() => { j.classList.add("away"); setTimeout(() => {
          let dl = $("#rx-sheet .rx-tdonelist");
          if (!dl) { dl = document.createElement("div"); dl.className = "rx-tlist rx-tdonelist"; dl.innerHTML = `<div class="rx-lsh">Done</div>`; $("#rx-sheet .rx-tlist")?.after(dl); }
          j.classList.remove("away"); dl.querySelector(".rx-lsh").after(j);
          if (!$("#rx-sheet .rx-tlist:not(.rx-tdonelist) .rx-trow")) $("#rx-sheet .rx-tlist:not(.rx-tdonelist)")?.remove();
        }, 380); }, 1500);
        linksBell();
      };
      // back from a Fix: give the sheet time to settle, show the item still open, then tick it
      if (o.just) setTimeout(() => { $(`#rx-sheet .rx-trow[data-tk="${o.just}"]`)?.scrollIntoView({ block: "nearest" }); setTimeout(() => tick(o.just), 900); }, 500);
      // the two that can't be checked: marked done by the person
      const mark = async key => { const next = [...new Set([...(R.profile.todo_hidden || []), "done:" + key])]; try { await saveHidden(next); R.profile.todo_hidden = next; } catch (e) { return; } tick(key); };
      const link = R.pageUrl || (location.origin + location.pathname.replace(/\/edit\/?$/, "/"));
      $$("#rx-sheet [data-tshare]").forEach(b => b.onclick = async () => {
        if (navigator.share) { try { await navigator.share({ title: R.profile.display_name, url: link }); mark("share"); } catch (e) {} return; }
        try { await navigator.clipboard.writeText(link); } catch (e) { prompt("Your page link:", link); } b.textContent = "Link copied"; setTimeout(() => { b.textContent = "Share"; }, 1800);
      });
      $$("#rx-sheet [data-tcopy]").forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(link); } catch (e) { prompt("Your page link:", link); } b.textContent = "Copied"; setTimeout(() => { b.textContent = "Copy link"; }, 1800); });
      $$("#rx-sheet [data-tmark]").forEach(b => b.onclick = () => mark(b.dataset.tmark));
      $$("#rx-sheet [data-lok]").forEach(b => b.onclick = () => { closeSheet(null); save(() => linkRpc("link_answer", { p_link: b.dataset.lok, p_ok: true }), "Approved"); });
      $$("#rx-sheet [data-lno]").forEach(b => b.onclick = async () => { const l = LINKS.find(x => x.id === b.dataset.lno); if (await rnxConfirm({ title: "Decline this connection?", text: `${other(l).display_name} won't be connected to your page.`, yes: "Decline", no: "Keep it", danger: true })) { closeSheet(null); save(() => linkRpc("link_answer", { p_link: l.id, p_ok: false }), "Declined"); } });
      $$("#rx-sheet [data-lrm]").forEach(b => b.onclick = async () => { const l = LINKS.find(x => x.id === b.dataset.lrm); const ap = l.status === "approved"; if (await rnxConfirm({ title: ap ? "Remove this connection?" : "Cancel this request?", text: ap ? `${other(l).display_name}'s name won't open their page any more.` : `${other(l).display_name} won't see your request any more.`, yes: ap ? "Remove" : "Cancel request", no: "Keep it", danger: true })) { closeSheet(null); save(() => linkRpc("link_remove", { p_link: l.id }), "Removed"); } });
    } });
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
        host.innerHTML = `<div class="rx-comp" id="rx-vcomp"><b class="rx-comp-t">New ${o.noun || "vehicle"}</b>
          <label class="rx-cl">Name<input id="rx-vn" value="${esc(creating)}" autocomplete="off" data-form-type="other" maxlength="80"></label>
          <button type="button" class="rx-link" id="rx-vmore" style="justify-self:start">+ Add specs (optional)</button>
          <div id="rx-vspecs" hidden style="display:grid;gap:10px">${VFIELDS.map(([k, l]) => `<label class="rx-cl">${l}<input id="rx-vf-${k}" autocomplete="off" data-form-type="other"></label>`).join("")}</div>
          <div class="rx-help" style="margin:0">Our team checks it before it joins the catalogue for everyone.</div>
          <div class="rx-comp-f"><span style="flex:1"></span><button type="button" class="rx-b" id="rx-vcx">Cancel</button><button type="button" class="rx-b pri" id="rx-vok">Create ${o.noun || "vehicle"}</button></div></div>`;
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
      host.innerHTML = `<div class="rx-srch${o.icon ? " rx-srch-d" : ""}">${o.icon || X.CARI}<input id="rx-vq2" autocomplete="off" placeholder="Search your ${o.noun || "vehicle"}" aria-label="Search your ${o.noun || "vehicle"}" role="combobox" aria-expanded="false" aria-controls="rx-vres" data-form-type="other"></div><div class="rx-lres rx-vres" id="rx-vres" role="listbox" hidden></div>
        ${o.mine && o.mine.length ? `<div class="rx-mine"><small>Your ${o.noun ? o.noun + "s" : "vehicles"}</small><div>${o.mine.map((m, i) => `<button type="button" data-mc="${i}" title="${esc(m.v.name)}">${m.photo ? `<img src="${esc(m.photo)}" alt="">` : `<i>${X.CARI}</i>`}<span>${esc(m.v.name)}</span></button>`).join("")}</div></div>` : ""}`;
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
          + (!hits.length && !t ? `<div class="rx-lres-m">No ${o.noun ? o.noun + "s" : "vehicles"} yet. Type a name to create one.</div>` : "");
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

    // Edit / Fan view switch + account, on the photo (no fixed bar)
    const exit = document.createElement("button"); exit.className = "rx-exit"; exit.innerHTML = `${EYE}<span>Fan preview</span><i aria-hidden="true"></i><b>Back to editing</b>`;
    document.body.appendChild(exit);
    const preview = on => {
      try { sessionStorage.setItem("rnx_view:" + p.id, on ? "fan" : ""); } catch (e) {}   // a refresh keeps Fan view
      document.body.classList.toggle("rx-view", on);
      window.scrollTo({ top: 0 });
    };
    exit.onclick = () => preview(false);

    // ---------- the editor's parts on the page: drawn again after each save (no page reload) ----------
    // listeners and watchers added here are removed before drawing again
    let regs = [];
    const on = (t, type, fn, opt) => { t.addEventListener(type, fn, opt); regs.push(() => t.removeEventListener(type, fn, opt)); };
    const watch = (t, fn, opt) => { const o = new MutationObserver(fn); o.observe(t, opt); regs.push(() => o.disconnect()); };
    function draw() {
    regs.forEach(f => f()); regs = [];
    const photo = p.hero_url || p.photo_url;
    document.querySelectorAll("#rx-season, #rx-share, #rx-events, #rx-partners, .rx-photo-ph, .rx-edit-b, .rx-status, .rx-evpen, .rx-cust, .rx-clash, .rx-rep").forEach(x => x.remove());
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
    strip.innerHTML = `<div class="rx-season-h"><div><b>Your season</b><span>${(() => { const n = new Set(R.entries.map(e => e.series_id)).size, c = R.entries.length; return !c ? "Add the championships you race in" : `${n} championship${n > 1 ? "s" : ""}${c > n ? ` · ${c} cars` : ""}`; })()}</span></div><button class="rx-b pri" id="rx-add">${PLUS} Add</button></div>
      ${R.entries.length ? `<div class="rx-rows">${R.entries.map(e => { const d = [(e.series?.classes || []).length > 1 && e.category ? esc(e.category) : "", e.car_number ? "#" + esc(e.car_number) : "", esc(e.team || ""), esc(e.vehicles?.name || "")].filter(Boolean); return `<button class="rx-row" data-e="${e.id}" style="--c:${esc(e.color || "#8a8d96")}"><span class="rx-row-lg">${lg(e.series)}</span><span class="rx-row-t"><b>${esc(e.series?.name || "")}</b><small class="${d.length ? "" : "warn"}">${d.length ? d.join(" · ") : "Add your number, team and car"}</small></span><span class="rx-row-y">${R.profile.kind === "team" && !e.car_number ? `<span class="rx-warn" role="button" tabindex="0" data-nonum="${e.id}" aria-label="This car has no number" title="This car has no number">!</span>` : ""}${SEASON(e.series, e.year)}</span>${CHEV}</button>`; }).join("")}</div>` : ""}`;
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
      X.afterShare();
    };
    if ($("#rx-shr")) $("#rx-shr").onclick = () => { navigator.share({ title: `${p.display_name} · Race Hub`, url: pub }).catch(() => {}); X.afterShare(); };
    $("#rx-add").onclick = addChampionship;

    // your own events
    const evs = [...(R.customEvents || [])].sort((a, b) => a.start_date.localeCompare(b.start_date));
    const fmtR = (a, b) => { const A = new Date(a + "T12:00:00Z"), B = new Date(b + "T12:00:00Z"), m = x => x.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }); return a === b ? `${A.getUTCDate()} ${m(A)}` : A.getUTCMonth() === B.getUTCMonth() ? `${A.getUTCDate()}–${B.getUTCDate()} ${m(A)}` : `${A.getUTCDate()} ${m(A)} – ${B.getUTCDate()} ${m(B)}`; };
    const evCard = document.createElement("section"); evCard.className = "rx-season rx-only"; evCard.id = "rx-events";
    evCard.innerHTML = `<div class="rx-season-h"><div><b>Custom events</b><span>${evs.length ? `${evs.length} event${evs.length > 1 ? "s" : ""}` : "Tests, media days, autograph sessions…"}</span></div><button class="rx-b" id="rx-eadd">${PLUS} Add</button></div>
      ${evs.length ? `<div class="rx-rows">${evs.map(e => `<button class="rx-row rx-row-ev" data-ev="${e.id}" style="--c:#8a8d96"><span class="rx-row-d">${fmtR(e.start_date, e.end_date)}<small>${e.start_date.slice(0, 4)}</small></span><span class="rx-row-t"><b>${esc(e.name)}</b><small>${esc([e.venues?.name, e.venues?.country].filter(Boolean).join(", ") || "No location")}</small></span><span></span>${CHEV}</button>`).join("")}</div>` : ""}`;
    strip.insertAdjacentElement("afterend", evCard);
    $("#rx-eadd").onclick = () => X.editEvent();
    evCard.querySelectorAll("[data-ev]").forEach(b => b.onclick = () => X.editEvent(evs.find(x => x.id === b.dataset.ev)));

    const customIds0 = new Set((R.customEvents || []).map(e => e.id));
    // custom event cards on the page: a pencil to edit them right there
    const pens = () => document.querySelectorAll("#list article.ev").forEach(a => {
      if (a.querySelector(".rx-evpen")) return;
      const ce = evs.find(x => "race-" + (x.ext_key || x.id.slice(0, 8)) === a.id); if (!ce) return;
      const b = document.createElement("button"); b.className = "rx-evpen rx-only"; b.type = "button"; b.setAttribute("aria-label", `Edit ${ce.name}`); b.title = "Edit event";
      b.innerHTML = PEN; b.onclick = e => { e.stopPropagation(); X.editEvent(ce); };
      a.querySelector(".ev-name")?.appendChild(b);
    });
    pens(); const lst = $("#list"); if (lst) watch(lst, pens, { childList: true });

    // championship races: "Customize" on the card and on the next-race card (own times, hidden sessions, own links)
    const SLIDERS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
    const champEv = x => x && x.uuid && !customIds0.has(x.uuid) && !String(x.series || "").startsWith("x-");
    const custBtn = ev => { const b = document.createElement("button"); b.type = "button"; b.className = "rx-cust rx-only"; b.innerHTML = `${SLIDERS}<span>Customize</span>`; b.setAttribute("aria-label", `Customize ${typeof ev.name === "object" ? ev.name.en : ev.name}: your times and links`); b.onclick = e => { e.stopPropagation(); X.customizeRace(ev); }; return b; };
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
    { const body = document.getElementById("tt-body"); if (body) watch(body, ttRep, { childList: true }); }
    if (lst) watch(lst, custCards, { childList: true, subtree: true });
    ["cd", "cd2"].forEach(id => { const box = document.getElementById(id); if (box) watch(box, custCd, { childList: true }); });
    { const host = document.getElementById("cd")?.parentNode; if (host) watch(host, custCd, { childList: true }); }

    // ---------- clashes (drivers only): two of your races on the same weekend, different championships ----------
    // Teams often race two championships the same weekend, so they're never flagged.
    // One sheet lists every clashing weekend at once: pick the race you're doing (the other is hidden from fans) or keep both.
    const keepBoth = new Set((R.overrides || []).filter(o => o.keep_both).map(o => o.event_id));
    const customIds = new Set((R.customEvents || []).map(e => e.id));
    const races = R.profile.kind === "team" ? [] : (R.events || []).filter(e => e.uuid && !customIds.has(e.uuid));
    const clashOf = ev => races.filter(o => o !== ev && o.series !== ev.series && o.s <= ev.e && ev.s <= o.e && !(keepBoth.has(o.uuid) && keepBoth.has(ev.uuid)));
    const clashed = races.filter(ev => clashOf(ev).length);
    // weekends: races that overlap, grouped together (A–B and B–C = one weekend of three)
    const weekends = []; const seen = new Set();
    clashed.forEach(ev => { if (seen.has(ev)) return; const g = []; const q = [ev]; while (q.length) { const x = q.pop(); if (seen.has(x)) continue; seen.add(x); g.push(x); clashOf(x).forEach(y => q.push(y)); } weekends.push(g.sort((a, b) => a.s.localeCompare(b.s))); });
    weekends.sort((a, b) => a[0].s.localeCompare(b[0].s));
    const clashSheet = async focus => {
      const lbl = x => (R.label && R.label[x.series]) || "";
      const lg = x => (R.logo && R.logo[x.series]) || "";
      const nm = x => typeof x.name === "object" ? (x.name.en || "") : (x.name || "");
      const span = g => fmtR(g.reduce((m, x) => x.s < m ? x.s : m, g[0].s), g.reduce((m, x) => x.e > m ? x.e : m, g[0].e));
      const picks = {};
      const r = await sheet(weekends.length === 1 ? "Same weekend" : `${weekends.length} weekends clash`, `<div class="rx-help" style="margin:0 0 4px">Choose the race you're doing. The other one is hidden from your page.</div>
        ${weekends.map((g, i) => `<section class="rx-cw" id="rx-cw-${i}"><div class="rx-cw-h">${span(g)}</div><div class="rx-cw-o" role="radiogroup" aria-label="${span(g)}: which race are you doing?">
          ${g.map(x => `<button type="button" class="rx-cw-b" role="radio" aria-checked="false" data-w="${i}" data-c="${x.uuid}">${lg(x) ? `<img src="${esc(lg(x))}" alt="">` : `<span class="rx-cw-ph"></span>`}<span><b>${esc(nm(x))}</b><small>${esc(lbl(x))} · ${fmtR(x.s, x.e)}</small></span><i aria-hidden="true"></i></button>`).join("")}
          <button type="button" class="rx-cw-b rx-cw-both" role="radio" aria-checked="false" data-w="${i}" data-c="both"><span class="rx-cw-ph rx-cw-pl">+</span><span><b>Keep both</b><small>Both stay on your page</small></span><i aria-hidden="true"></i></button></div></section>`).join("")}`,
        { ok: "Save", label: "Your season",
          after() {
            $$("#rx-b .rx-cw-b").forEach(b => b.onclick = () => { picks[b.dataset.w] = b.dataset.c; $$(`#rx-b .rx-cw-b[data-w="${b.dataset.w}"]`).forEach(x => x.setAttribute("aria-checked", String(x === b))); });
            if (focus != null) setTimeout(() => document.getElementById("rx-cw-" + focus)?.scrollIntoView({ block: "center" }), 120);
          },
          collect() { if (!Object.keys(picks).length) { alert("Choose a race for at least one weekend, or Keep both."); return null; } return { picks }; } });
      if (!r) return;
      const rows = [];
      Object.entries(r.picks).forEach(([i, pick]) => weekends[+i].forEach(g => rows.push(pick === "both"
        ? { profile_id: R.profile.id, event_id: g.uuid, hidden: false, keep_both: true }
        : { profile_id: R.profile.id, event_id: g.uuid, hidden: g.uuid !== pick, keep_both: false })));
      save(() => api("event_overrides", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows) }), "Saved");
    };
    const wkOf = ev => weekends.findIndex(g => g.includes(ev));
    const clashBadges = () => clashed.forEach(ev => {
      const a = document.getElementById("race-" + ev.id); if (!a || a.querySelector(".rx-clash")) return;
      const b = document.createElement("button"); b.className = "rx-clash rx-only"; b.type = "button";
      b.innerHTML = `<i aria-hidden="true"></i>Same weekend`;
      b.setAttribute("aria-label", "Same weekend as another of your races: choose which one you're doing");
      b.onclick = e => { e.stopPropagation(); clashSheet(wkOf(ev)); };
      a.querySelector(".ev-name")?.appendChild(b);
    });
    if (weekends.length) {
      clashBadges(); if (lst) watch(lst, clashBadges, { childList: true, subtree: true });
      // in Your season: one clear line, one tap to sort them all
      const n = document.createElement("button"); n.type = "button"; n.className = "rx-clashnote";
      n.innerHTML = `<span class="rx-cn-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17M12 13.5v2.5M12 18.5h.01"/></svg></span>
        <span class="rx-cn-t"><b>${weekends.length === 1 ? "2 of your races are on the same weekend" : `${weekends.length} weekends have two of your races`}</b><small>Tap to choose which one you're doing</small></span><span class="rx-cn-go" aria-hidden="true">›</span>`;
      n.onclick = () => clashSheet(0);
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
    // a team car without a number: the alert explains, and opens the car to add it
    strip.querySelectorAll("[data-nonum]").forEach(w => {
      const open = async ev => { ev.stopPropagation(); ev.preventDefault(); const en = R.entries.find(x => x.id === w.dataset.nonum);
        if (await rnxConfirm({ title: "Race number missing", text: `Results won't be updated for this ${VNOUN(en.series)}. It's currently displayed as “#?”.`, yes: "Add the number", no: "Later" })) editEntry(en); };
      w.onclick = open; w.onkeydown = ev => { if (ev.key === "Enter" || ev.key === " ") open(ev); };
    });

    // car window: your car photo + entry
    on(document, "click", e => {
      const b = e.target.closest(".car-btn, .cd-car"); if (!b || document.body.classList.contains("rx-view")) return;
      setTimeout(() => { const en = entryOf(b.dataset.series), body = $("#tt-body"); if (!en || !body || R.entries.filter(x => x.series?.slug === b.dataset.series).length > 1) return; body.insertAdjacentHTML("afterbegin", `<div class="rx-only" style="display:flex;gap:8px;justify-content:center;margin:0 0 14px;flex-wrap:wrap"><button class="rx-b pri" id="rx-carph">${CAM.replace("<svg", '<svg width="16" height="16"')} ${en.car_photo_url ? "Change car photo" : "Add your car photo"}</button><button class="rx-b" id="rx-caredit">${PEN.replace("<svg", '<svg width="15" height="15"')} Edit entry</button></div>`);
        $("#rx-caredit").onclick = () => { $("#tt-close")?.click(); editEntry(en); };
        $("#rx-carph").onclick = async () => { const f = await pickFile(); if (!f) return; save(async () => { const u = await upload(await safePicture(f, false, 1600), `cars/${R.profile.id}-${Date.now()}.jpg`); await upd("entries", en.id, { car_photo_url: u }); }, "Car photo saved"); }; }, 0);
    }, true);

    }
    draw();
    window.__rxDraw = draw;
    // account menu
    const url = R.pageUrl;   // the fan address: the one to share
    function closeMenu() { $(".rx-menu")?.remove(); $("#rx-me")?.setAttribute("aria-expanded", "false"); }
    window.__rxCloseMenu = closeMenu;
    X.mountTabs({ preview });
    linksBell();
    try { if (sessionStorage.getItem("rnx_view:" + p.id) === "fan") preview(true); } catch (e) {}
    let tourDue = false; try { tourDue = localStorage.getItem("rnx_tour") === p.id; } catch (e) {}
    // right after sign-up: the tutorial, which ends on their page as fans see it, with "Make your page live".
    // Later visits: no championship yet → add one first; otherwise the subscribe screen at most once a day, else the small bar
    if (!tourDue) document.documentElement.classList.remove("rx-styling");
    if (tourDue) (async () => { await X.themeSheet({ layoutOnly: true }); document.documentElement.classList.remove("rx-styling"); const live = !R.entries.length || await X.pageLive(); setTimeout(() => X.tour(() => { if (!R.entries.length) { addChampionship(); X.pageLive().then(l => { if (!l) X.gateBar(true); }); } }, { preview, live }), 350); })();
    else setTimeout(async () => { if (!R.entries.length) { addChampionship(); X.pageLive().then(l => { if (!l) X.gateBar(true); }); } else X.billingGate(); }, 500);
  }

  // ---------- the editor's other parts (rnx-edit-theme.js, -billing, -events, -tabs, -tour) ----------
  // They use the editor's shared tools through X, and add their own functions to it.
  const X = Object.defineProperties({}, {
    R: { get: () => R, set: v => { R = v; } },
    $: { get: () => $ },
    sheet: { get: () => sheet },
    save: { get: () => save },
    upd: { get: () => upd },
    token: { get: () => token },
    C: { get: () => C },
    api: { get: () => api },
    esc: { get: () => esc },
    BILL_P: { get: () => BILL_P },
    JUST_PAID: { get: () => JUST_PAID },
    S: { get: () => S },
    busy: { get: () => busy },
    ins: { get: () => ins },
    loadLists: { get: () => loadLists },
    VEH: { get: () => VEH, set: v => { VEH = v; } },
    ROLE: { get: () => ROLE, set: v => { ROLE = v; } },
    pickFile: { get: () => pickFile },
    vehPicker: { get: () => vehPicker },
    CHEV: { get: () => CHEV },
    PLUS: { get: () => PLUS },
    $$: { get: () => $$ },
    HM: { get: () => HM },
    need: { get: () => need },
    upload: { get: () => upload },
    safePicture: { get: () => safePicture },
    EYE: { get: () => EYE },
    TODAY: { get: () => TODAY },
    MEMBERS: { get: () => MEMBERS, set: v => { MEMBERS = v; } },
    ME: { get: () => ME, set: v => { ME = v; } },
    PEN: { get: () => PEN },
    LINK: { get: () => LINK },
    GLOBE: { get: () => GLOBE },
    BILL_ON: { get: () => BILL_ON, set: v => { BILL_ON = v; } },
    STAR: { get: () => STAR },
    USER: { get: () => USER },
    OUT: { get: () => OUT },
    editUrl: { get: () => editUrl },
    editProfile: { get: () => editProfile },
    COPY: { get: () => COPY },
    SHARE: { get: () => SHARE },
    spLogo: { get: () => spLogo },
    CHECK: { get: () => CHECK }
  });
  ["theme", "billing", "events", "tabs", "tour"].forEach(k => Object.assign(X, window.RXF[k](X)));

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
    if (/[?&]embed=1/.test(location.search)) return;   // the page shown inside the style picker: no editing there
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
