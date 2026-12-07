(async function boot(){
const RNX = await rnxLoad();
if (!RNX) return;
// ===== Langue / Language =====
rnxDecorate(RNX);
const I18N = {
  en:{units:"Units", unitsM:"Metric", unitsI:"Imperial", wTitle:"Where to watch", wLinks:"Links", searchEv:"Search events", searchPh:"Search an event, a place…", noEv:"No event found", wStream:"Official stream", wTiming:"Live timing", wSubTimingRace:"This race’s live timing", wSubTimingAll:"Positions and lap times, live", wTv:"TV broadcast", wSubRace:"Channels for this race", wSubAll:"Channels in your country", wOpens:"Opens the official website", wClose:"Close", docTitle:"Louis Race Hub", eyebrow:"Louis Delétraz · Season 2027", title:"Louis <em>Race Hub</em>", photoAlt:"Louis Delétraz with his Cadillac Hypercar",
      socials:"Social media", website:"Website", partners:"Partners", filterBy:"Filter by championship", all:"All",
      disclaimer:"Dates are provisional and subject to change.", poweredBy:"Powered by", getOwn:"Get your own page", madeWith:"Made with", by:"by", pcAge:"{n} years old", pcFounded:"Founded {y}", pcSeason:"{y} season", pcDrivers:"Drivers", pcTeam:"Team", pcNext:"Next race", pcLast:"Last result", pcOpen:"Open their Race Hub", pcOpenTeam:"Open team page", pcLoad:"Loading…", pcNone:"This page isn't available right now.", shareLocal:"local time,", shareSoon:"Schedule: coming soon", shareMore:"Where to watch, times in your own time zone + add to your calendar:", close:"Close", next:"Next", raceLength:"Race length", maps:"View on Google Maps",
      schedule:"Schedule", watch:"Where to watch", nextRace:"Next event", sameWeekend:"Same weekend", now:"Right now", racing:"Racing 🏁", season:"Season 2027", over:"Over — thanks for the support!",
      days:"days", hours:"hours", min:"min", sec:"sec", results:"Results", resultWord:"Result", overall:"overall", raceShort:"R", rookie:"Rookie", st_dnf:"DNF", st_dns:"DNS", st_dsq:"DSQ", st_nc:"NC", provisional:"Provisional", notYet:"Not published yet.<br>Schedules usually come out a few weeks before the race.",
      official:"View on the official website ↗", locale:"en-GB", timeMode:"Time zone", trackTime:"Track time", myTime:"My time", addOne:"Add to my calendar", selectAll:"Select all", carShort:"Car", bikeShort:"Bike", specsShort:"Specs", drivers:"Drivers", driverW:"Driver", coDriverW:"Co-driver", firstCar:"1st car", raceWord:"Race", ofWord:"of", seePast:"See past races", hidePast:"Hide past races", seasonDone:"Season complete", share:"Share", shareText:"Follow Louis at {race}, {dates} 🏁", copied:"Link copied", copyLink:"Copy link", filter:"Filter", allChamps:"All races", n_imsa:"IMSA WeatherTech Championship", n_elms:"European Le Mans Series", n_alms:"Asian Le Mans Series", n_lm:"Le Mans 24 Hours", nextSession:"Next session", endsAround:"Ends around", then:"then", yourTimeShort:"your time", carSpecs:"Car specs", bopNote:"Power and weight subject to Balance of Performance.", more:"More", moreRaces:"More events", cancel:"Cancel", calHint:"Tap the calendar icon next to a session to add it — you can then select several at once. Saved in your own time zone, with an alert 15 minutes before.", selectNone:"Clear selection", pickNone:"Select sessions to add", addOneSel:"Add 1 session to my calendar", addN:"Add {n} sessions to my calendar", subscribe:"Subscribe to the calendar", subTitle:"Subscribe to Louis’s calendar", subIntro:"Pick what you want on your phone. Race weekends are always included, and new schedules are added automatically.", sub_all:"Everything", sub_all_d:"Free practice, qualifying and races", sub_qr:"Qualifying & races", sub_qr_d:"No free practice", sub_r:"Races only", sub_r_d:"Just the race starts", subNote:"All race weekends and schedules, updated automatically on your phone."},
  fr:{units:"Unités", unitsM:"Métrique", unitsI:"Impérial", wTitle:"Où regarder", wLinks:"Liens", searchEv:"Chercher un événement", searchPh:"Chercher un événement, un lieu…", noEv:"Aucun événement trouvé", wStream:"Stream officiel", wTiming:"Live timing", wSubTimingRace:"Le live timing de cette course", wSubTimingAll:"Classement et temps au tour, en direct", wTv:"Diffusion TV", wSubRace:"Chaînes pour cette course", wSubAll:"Chaînes dans ton pays", wOpens:"Ouvre le site officiel", wClose:"Fermer", docTitle:"Louis Race Hub", eyebrow:"Louis Delétraz · Saison 2027", title:"Louis <em>Race Hub</em>", photoAlt:"Louis Delétraz à côté de sa Cadillac Hypercar",
      socials:"Réseaux sociaux", website:"Site web", partners:"Partenaires", filterBy:"Filtrer par championnat", all:"Tout",
      disclaimer:"Dates indicatives, susceptibles de changer.", poweredBy:"Propulsé par", getOwn:"Crée ta propre page", madeWith:"Créé avec", by:"par", pcAge:"{n} ans", pcFounded:"Fondée en {y}", pcSeason:"Saison {y}", pcDrivers:"Pilotes", pcTeam:"Équipe", pcNext:"Prochaine course", pcLast:"Dernier résultat", pcOpen:"Voir sa Race Hub", pcOpenTeam:"Voir la page de l'équipe", pcLoad:"Chargement…", pcNone:"Cette page n'est pas disponible pour le moment.", shareLocal:"heure locale,", shareSoon:"Horaires : bientôt disponibles", shareMore:"Où regarder, les horaires à ton heure + ajout au calendrier :", close:"Fermer", next:"Prochaine", raceLength:"Durée de course", maps:"Voir sur Google Maps",
      schedule:"Horaires", watch:"Où regarder", nextRace:"Prochain événement", sameWeekend:"Même week-end", now:"En ce moment", racing:"En course 🏁", season:"Saison 2027", over:"Terminée — merci pour le soutien !",
      days:"jours", hours:"heures", min:"min", sec:"sec", results:"Résultats", resultWord:"Résultat", overall:"général", raceShort:"C", rookie:"Rookie", st_dnf:"Abandon", st_dns:"Non partant", st_dsq:"Disqualifié", st_nc:"Non classé", provisional:"Provisoire", notYet:"Pas encore publié.<br>Les horaires sortent en général quelques semaines avant la course.",
      official:"Voir sur le site officiel ↗", locale:"fr-FR", timeMode:"Fuseau horaire", trackTime:"Heure du circuit", myTime:"Mon heure", addOne:"Ajouter à mon calendrier", selectAll:"Tout sélectionner", carShort:"Voiture", bikeShort:"Moto", specsShort:"Fiche technique", drivers:"Pilotes", driverW:"Pilote", coDriverW:"Copilote", firstCar:"1re voiture", raceWord:"Course", ofWord:"sur", seePast:"Voir les courses passées", hidePast:"Masquer les courses passées", seasonDone:"Saison terminée", share:"Partager", shareText:"Suis Louis à {race}, {dates} 🏁", copied:"Lien copié", copyLink:"Copier le lien", filter:"Filtre", allChamps:"Toutes", n_imsa:"IMSA WeatherTech Championship", n_elms:"European Le Mans Series", n_alms:"Asian Le Mans Series", n_lm:"24 Heures du Mans", nextSession:"Prochaine session", endsAround:"Fin vers", then:"puis", yourTimeShort:"ton heure", carSpecs:"Fiche technique", bopNote:"Puissance et poids soumis à la Balance de Performance (BoP).", more:"Plus", moreRaces:"Plus d’événements", cancel:"Annuler", calHint:"Touche l’icône calendrier à côté d’une session pour l’ajouter — tu pourras alors en sélectionner plusieurs d’un coup. Enregistré à ton heure locale, avec une alerte 15 minutes avant.", selectNone:"Tout désélectionner", pickNone:"Sélectionne les sessions à ajouter", addOneSel:"Ajouter 1 session à mon calendrier", addN:"Ajouter {n} sessions à mon calendrier", subscribe:"S’abonner au calendrier", subTitle:"S’abonner au calendrier de Louis", subIntro:"Choisis ce que tu veux dans ton téléphone. Les week-ends de course sont toujours inclus, et les nouveaux horaires s’ajoutent automatiquement.", sub_all:"Tout", sub_all_d:"Essais libres, qualifs et courses", sub_qr:"Qualifs & courses", sub_qr_d:"Sans les essais libres", sub_r:"Courses seulement", sub_r_d:"Juste les départs des courses", subNote:"Tous les week-ends de course et les horaires, mis à jour automatiquement sur ton téléphone."},
};
const MONTHS = {en:["January","February","March","April","May","June","July","August","September","October","November","December"],
                fr:["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"]};
const MSHORT = {en:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
                fr:["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."]};
let LANG = "en";
try { const q = new URLSearchParams(location.search).get("lang"); const saved = q === "fr" || q === "en" ? q : localStorage.getItem("lang"); if (saved === "fr" || saved === "en") LANG = saved; else throw 0; }
catch(e){ const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]; if (String(langs[0]||"").toLowerCase().startsWith("fr")) LANG = "fr"; }
const T = k => I18N[LANG][k];
const esc0 = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const L = v => (v && typeof v === "object") ? v[LANG] : v;

// ===== Courses / Races (from the database) =====
const P = RNX.profile, FIRST = RNX.first, SEASON = RNX.season, IS_TEAM = P.kind === "team";
const VBADGE = `<svg class="vbadge" viewBox="0 0 24 24" role="img" aria-label="Verified"><title>Verified</title><path fill="#1D9BF0" d="M22.5 12.5c0-1.58-.88-2.95-2.18-3.65.16-.43.25-.9.25-1.4 0-2.2-1.7-3.98-3.8-3.98-.47 0-.92.08-1.33.25C14.82 2.42 13.47 1.5 12 1.5s-2.82.92-3.43 2.22c-.42-.17-.87-.25-1.34-.25-2.1 0-3.8 1.78-3.8 3.98 0 .5.08.97.24 1.4-1.3.7-2.17 2.07-2.17 3.65 0 1.5.8 2.8 1.97 3.48-.03.24-.05.48-.05.73 0 2.2 1.7 3.98 3.8 3.98.48 0 .93-.09 1.35-.26.6 1.31 1.96 2.23 3.43 2.23 1.48 0 2.83-.92 3.43-2.23.42.17.87.26 1.35.26 2.1 0 3.8-1.78 3.8-3.98 0-.25-.02-.49-.05-.73 1.17-.68 1.97-1.98 1.97-3.48z"/><path fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M8 12.4l2.7 2.7L16.2 9.4"/></svg>`;
// the page's texts that hold the name and season (built again after a save in the editor)
function buildI18n(){
for (const lg of ["en", "fr"]) {
  const FIRST = RNX.first, SEASON = RNX.season;
  const t = I18N[lg], fn = esc0(FIRST);
  t.docTitle = IS_TEAM ? P.display_name : `${P.display_name} · Race Hub`;
  // the title: a small label (Race Hub / Team), then the name (drivers: first name, surname in bold)
  t.title = rnxNameHtml({ team: IS_TEAM, name: P.display_name, first: P.first_name, last: P.last_name, verified: P.verified, badge: VBADGE, label: IS_TEAM ? (lg === "fr" ? "Équipe" : "Team") : "Race Hub" });
  t.eyebrow = `${P.display_name} · ${lg === "en" ? "Season" : "Saison"} ${SEASON}`;
  t.season = `${lg === "en" ? "Season" : "Saison"} ${SEASON}`;
  t.subTitle = lg === "en" ? `Subscribe to ${FIRST}’s calendar` : `S’abonner au calendrier de ${FIRST}`;
  t.shareText = lg === "en" ? `Follow ${FIRST} at {race}, {dates} 🏁` : `Suis ${FIRST} à {race}, {dates} 🏁`;
  for (const se of RNX.series) t["n_" + se.slug] = se.name;
}
}
buildI18n();
const EVENTS = RNX.events;
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9.5 2.5h5"/></g></svg>';
const RESICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M16 5h3v1.5A3.5 3.5 0 0 1 15.5 10M8 5H5v1.5A3.5 3.5 0 0 0 8.5 10M12 12v4M8.5 20h7M10 16h4l.5 4h-5z"/></g></svg>';
const TTICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></g></svg>';
const LOGO = RNX.logo;
const LABEL = RNX.label;

const d = s => { const [y,m,dd] = s.split("-").map(Number); return new Date(y, m-1, dd); };
function dateLabel(ev){
  const a = d(ev.s), b = d(ev.e), M = MSHORT[LANG];
  return {big: a.getTime()===b.getTime() ? `${a.getDate()}` : `${a.getDate()}–${b.getDate()}`, small: a.getMonth()===b.getMonth() ? M[a.getMonth()] : `${M[a.getMonth()]} – ${M[b.getMonth()]}`};
}
EVENTS.sort((x,y)=> x.s.localeCompare(y.s) || x.e.localeCompare(y.e));
const today = new Date(); today.setHours(0,0,0,0);
const nextEv = EVENTS.find(e => d(e.e) >= today);
const mapUrl = ev => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(L(ev.where).replace(/ · /g, ", ") + ", " + L(ev.country));
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

// ===== Horaires / Schedules (from the database) =====
const TIMETABLES = RNX.timetables;
const OFFICIAL = RNX.official;
const dayName = iso => { const s = d(iso).toLocaleDateString(T("locale"), {weekday:"short", day:"numeric", month:"short"}); return s.charAt(0).toUpperCase()+s.slice(1); };

// ===== Search an event (the small magnifier next to the filter) =====
let Q = "";
const evNorm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const SER_NAME = Object.fromEntries((RNX.series || []).map(s => [s.slug, s.name]));
const evMatch = e => {
  if (!Q) return true;
  const hay = evNorm([L(e.name), L(e.where), L(e.country), SER_NAME[e.series], LABEL[e.series], e.note ? L(e.note) : ""].join(" "));
  return evNorm(Q).split(/\s+/).filter(Boolean).every(w => hay.includes(w));
};
function ffSearchSync(){
  const q = document.getElementById("ff-q"); if (q) q.placeholder = T("searchPh");
  const b = document.getElementById("ff-sbtn"); if (b) { b.setAttribute("aria-label", T("searchEv")); b.title = T("searchEv"); }
}
(function(){
  const dd = document.getElementById("ffdd"), btn = document.getElementById("ff-sbtn"), box = document.getElementById("ff-search"), q = document.getElementById("ff-q"), x = document.getElementById("ff-qx");
  if (!btn) return;
  let t = null;
  const open = () => { dd.classList.add("searching"); box.hidden = false; q.focus(); };
  const close = () => { dd.classList.remove("searching"); box.hidden = true; if (Q) { Q = ""; q.value = ""; render(); } btn.focus(); };
  btn.addEventListener("click", open);
  x.addEventListener("click", () => { if (q.value) { q.value = ""; Q = ""; render(); q.focus(); } else close(); });
  q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { Q = q.value.trim(); render(); }, 120); });
  q.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); close(); } if (e.key === "Enter") { e.preventDefault(); q.blur(); } });
})();
let filter = "all", showPast = false;
function render(){
  const list = document.getElementById("list");
  const all = EVENTS.filter(e => (filter==="all" || e.series===filter) && evMatch(e)); ffSearchSync();
  // races that are over go to the bottom, behind a button (a search shows them too)
  const pastEv = all.filter(e => d(e.e) < today), upcoming = all.filter(e => d(e.e) >= today);
  const months = (list0, newestFirst) => { const g = {}; list0.forEach(e => { const k = e.s.slice(0,7); (g[k] ||= []).push(e); }); return { g, keys: Object.keys(g).sort(), newestFirst }; };
  const block = ({ g, keys, newestFirst }) => { const multiY = new Set(keys.map(k => k.slice(0,4))).size > 1; return (newestFirst ? keys.reverse() : keys).map(k => monthHtml(k, newestFirst ? [...g[k]].reverse() : g[k], multiY)).join(""); };
  const openPast = showPast || !!Q;
  list.innerHTML = block(months(upcoming))
    + (pastEv.length ? `<div class="past-wrap"><button type="button" class="past-btn" id="past-btn" aria-expanded="${openPast}">${openPast ? T("hidePast") : T("seePast")} <span>${pastEv.length}</span></button></div>${openPast ? `<div class="past-list">${block(months(pastEv, true))}</div>` : ""}` : "")
    + (Q && !all.length ? `<p class="ff-none">${T("noEv")}</p>` : "");
  const pb = document.getElementById("past-btn"); if (pb) pb.onclick = () => { showPast = !openPast; if (!showPast && Q) return; render(); if (showPast) document.querySelector(".past-list")?.scrollIntoView({ block: "start", behavior: "smooth" }); };
}
// results: "P3 GTP · P7 overall"; DNF etc. when not classified
const resPos = r => r.status && r.status !== "classified" ? T("st_" + r.status) : r.pic ? `P${r.pic}` : r.pos ? `P${r.pos}` : "";
// P1 gold, P2 silver, P3 bronze, the rest white
const podium = r => r.status === "classified" && r.pic >= 1 && r.pic <= 3 ? ` p${r.pic}` : "";
// the session result: the position, and the rookie position next to it when the driver is a rookie
// a team with several cars in a championship: each result says which car
const multiCar = sl => ((TEAM[sl] || {}).list || []).length > 1;
const resCells = (list, sl) => list.length === 1 && !multiCar(sl) ? resCell(list[0]) : `<span class="tt-multi">${list.map(r => `<span class="tt-mr">${r.car ? `<small>#${esc(r.car)}</small>` : ""}${resCell(r)}</span>`).join("")}</span>`;
const resCell = r => { const main = `<span class="tt-pos${podium(r)}" title="${T("results")}">${resPos(r)}</span>`; if (!(r.rk && r.status === "classified")) return main; return `<span class="tt-res"><span class="tt-rk${r.rk <= 3 ? " p" + r.rk : ""}">${T("rookie")} P${r.rk}</span>${main}</span>`; };
function monthHtml(k, evs, multiY){
  return [k].map(k => { const m = +k.slice(5,7)-1, yr = +k.slice(0,4); return `
    <section class="month">
      <h2>${MONTHS[LANG][m]}${multiY && yr !== +String(SEASON).slice(-4) ? ` <span class="yr">${yr}</span>` : ""}</h2>
      <div class="events">
        ${evs.map(ev => { const dl = dateLabel(ev); return `
          <article class="ev ev2 ${ev.series}${d(ev.e) < today ? " past" : ""}" id="race-${ev.id}">
            <div class="ev-date"><b>${dl.big}</b><small>${dl.small}</small>${LOGO[ev.series] ? `<img class="ev-logo${RNX.square[ev.series]?' sq':''}" src="${LOGO[ev.series]}" alt="${LABEL[ev.series]}">` : `<span class="ev-logo-txt">${esc(LABEL[ev.series])}</span>`}</div>
            <div class="ev-main">
              <div class="ev-head"><h3 class="ev-name">${esc(L(ev.name))}</h3><span class="ev-meta">${ev.dur ? `<span class="ev-dur" title="${T("raceLength")}">${CLOCK}${esc(ev.dur)}</span>` : ""}${ev===nextEv?`<span class="ev-next">${T("next")}</span>`:''}</span></div>
              <a class="where" href="${mapUrl(ev)}" target="_blank" rel="noopener" title="${T("maps")}"><svg class="pin" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>${esc(L(ev.where))}</a>
              <div class="ev-actions"><span class="country" title="${esc(L(ev.country))}"><span class="flag" role="img" aria-label="${esc(L(ev.country))}">${ev.flag}</span></span>${(() => { const anyRes = (ev.results || []).some(r => resPos(r)), over = evDone(ev, NOW()) && anyRes, mix = !over && anyRes;
                // during the weekend, as soon as one result is in: "Schedule | Results" on the same button
                return `<button class="tt-btn${TIMETABLES[ev.id]?' has':''}${over ? " is-res" : ""}${mix ? " is-mix" : ""}" data-i="${EVENTS.indexOf(ev)}" aria-label="${over ? T("results") : mix ? T("schedule") + " (" + T("results") + ")" : T("schedule")} – ${esc(L(ev.name))}">${over ? `${RESICON}<span>${T("results")}</span>` : mix ? `${TTICON}<span>${T("schedule")}</span><i class="tt-bsep" aria-hidden="true"></i>${RESICON}` : `${TTICON}<span>${T("schedule")}</span>`}</button>`; })()}${CARS[CAR_OF[ev.carKey || ev.series]] ? `<button class="car-btn" data-series="${ev.carKey || ev.series}" aria-label="${specW((ev.carKey || ev.series))} – ${esc(CARS[CAR_OF[ev.carKey || ev.series]].name)}" title="${specW((ev.carKey || ev.series))}">${carIc(ev.carKey || ev.series)}<span class="car-lbl">${carW((ev.carKey || ev.series))}</span></button>` : ""}${linkBtn(ev)}</div>
              ${ev.note?`<div class="note">${esc(L(ev.note))}</div>`:''}
            </div><button class="share-btn ev-sh" data-i="${EVENTS.indexOf(ev)}" aria-label="${T("share")} – ${esc(L(ev.name))}" title="${T("share")}">${SHAREICON}</button>
          </article>`; }).join("")}
      </div>
    </section>`; }).join("");
}
// Filtre championnat (menu déroulant)
const ffBtn = document.getElementById("ff-btn"), ffMenu = document.getElementById("ff-menu");
const ffOpts = () => [...ffMenu.querySelectorAll("[role=option]")];
function ffSync(){ const o = ffOpts().find(x => x.dataset.f === filter); document.getElementById("ff-cur").innerHTML = o.innerHTML; ffOpts().forEach(x => x.setAttribute("aria-selected", x.dataset.f === filter ? "true" : "false")); }
function ffOpen(){ ffMenu.hidden = false; ffBtn.setAttribute("aria-expanded","true"); (ffOpts().find(x => x.dataset.f === filter) || ffOpts()[0]).focus(); }
function ffClose(focusBtn){ ffMenu.hidden = true; ffBtn.setAttribute("aria-expanded","false"); if (focusBtn) ffBtn.focus(); }
function ffPick(o){ filter = o.dataset.f; ffSync(); render(); ffClose(true); }
ffBtn.addEventListener("click", () => ffMenu.hidden ? ffOpen() : ffClose(false));
ffMenu.addEventListener("click", e => { const o = e.target.closest("[role=option]"); if (o) ffPick(o); });
ffMenu.addEventListener("keydown", e => {
  const os = ffOpts(), i = os.indexOf(document.activeElement);
  if (e.key === "ArrowDown"){ e.preventDefault(); os[Math.min(os.length-1, i+1)].focus(); }
  else if (e.key === "ArrowUp"){ e.preventDefault(); os[Math.max(0, i-1)].focus(); }
  else if (e.key === "Enter" || e.key === " "){ e.preventDefault(); if (i >= 0) ffPick(os[i]); }
  else if (e.key === "Escape" || e.key === "Tab"){ ffClose(e.key === "Escape"); }
});
ffBtn.addEventListener("keydown", e => { if (e.key === "ArrowDown"){ e.preventDefault(); ffOpen(); } });
document.addEventListener("click", e => { if (!ffMenu.hidden && !e.target.closest("#ffdd")) ffClose(false); });

// Timetable dialog
let ttLastFocus = null, ttOpenIdx = null;
let ttMode = "mine";
try { if (localStorage.getItem("ttMode2") === "track") ttMode = "track"; } catch(e){}
const CALICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></g></svg>';
const ICS_BASE = "";
const SUB_URL = rnxSubUrl(P.slug, "all");
const offsetLabel = (date, tz) => { try { return new Intl.DateTimeFormat("en-GB",{timeZone:tz, timeZoneName:"shortOffset"}).formatToParts(date).find(p=>p.type==="timeZoneName").value; } catch(e){ return tz; } };
function fillTT(i){
  const ev = EVENTS[i], t = TIMETABLES[ev.id];
  const link = t ? t.src : OFFICIAL[ev.series];
  let hd = `<div class="tt-head ${ev.series}"><h3 id="tt-title">${esc(L(ev.name))}<button class="share-btn tt-share" data-i="${i}" aria-label="${T("share")} – ${esc(L(ev.name))}" title="${T("share")}">${SHAREICON}</button></h3><small>${LABEL[ev.series]} · ${dateLabel(ev).big} ${dateLabel(ev).small} · ${ev.flag} ${esc(L(ev.country))}</small></div>`;
  let html = "", ft = "";
  const res = (ev.results || []).filter(r => resPos(r));
  const over = evDone(ev, NOW()) && res.length > 0;   // weekend over: the schedule becomes the results
  if (!t && over) html += `<div class="tt-day"><b>${T("results")}</b>${(() => { const g = []; res.forEach(r => { const k = (r.label || "") + "|" + r.start; let x = g.find(y => y.k === k); if (!x) g.push(x = { k, r, list: [] }); x.list.push(r); }); return g.map(x => `<div class="tt-row has-res"><span></span><span>${esc(x.r.label || T("raceWord"))}</span>${resCells(x.list, ev.series)}</div>`).join(""); })()}</div>`;   // results without a schedule
  if (t){
    const viewerTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const zone = ttMode === "track" ? t.tz : viewerTz;
    const first = new Date(t.sessions[0].utc);
    hd += `<div class="tt-modebar"><div class="tt-mode" role="group" aria-label="${T("timeMode")}"><button data-mode="mine" aria-pressed="${ttMode==="mine"}">${T("myTime")}</button><button data-mode="track" aria-pressed="${ttMode==="track"}">${T("trackTime")}</button></div><span class="tt-off" title="${esc(zone.replace(/_/g," "))}">${offsetLabel(first, zone)}</span></div>`;
    const days = [];
    t.sessions.forEach((s, k) => {
      const dt = new Date(s.utc);
      let dl = dt.toLocaleDateString(T("locale"), {timeZone:zone, weekday:"short", day:"numeric", month:"short"}); dl = dl.charAt(0).toUpperCase()+dl.slice(1);
      const tm = dt.toLocaleTimeString(TLOC(), RNX_U.tOpts({timeZone:zone}));
      let g = days[days.length-1]; if (!g || g.label !== dl) { g = {label:dl, rows:[]}; days.push(g); }
      const nowT = NOW(), isLive = sesStart(s) <= nowT && nowT < sesEnd(s), isDone = nowT >= sesEnd(s);
      // a result attached to this session wins; a result attached to none only fills a session that has none of its own
      const own = res.filter(r => r.session === s.id), rl = own.length ? own : res.filter(r => !r.session && r.type === s.type && r.start && Math.abs(Date.parse(r.start + "Z") - Date.parse(s.date + "T" + s.time + ":00Z")) <= 3 * 36e5), rr = rl[0];
      // shared car: the session was driven by a teammate ("J-D Delétraz", "G. Forgione")
      const by = rr && rr.by ? (() => { const w = rr.by.trim().split(/\s+/), l = w.pop(), i = w.flatMap(x => x.split("-")).filter(Boolean).map(x => x[0].toUpperCase()); return `${i.join("-")}${i.length === 1 ? "." : ""} ${l}`.trim(); })() : "";
      const ps = s.type === "power_stage", km = (s.km ? `<span class="tt-km">${Number(s.km).toLocaleString(T("locale"), {maximumFractionDigits:2})} km</span>` : "") + (s.first ? `<span class="tt-km">${T("firstCar")} ${new Date(s.first).toLocaleTimeString(TLOC(), RNX_U.tOpts({timeZone:zone}))}</span>` : "");
      g.rows.push(`<label class="tt-row pick${isDone && !over ? " done" : ""}${isLive ? " is-live" : ""}${rr ? " has-res" : ""}${ps ? " ps" : ""}"><span>${tm}</span><span>${isLive ? '<span class="live-badge sm"><i></i>LIVE</span>' : ""}${esc(L(s.label))}${ps && !/power stage/i.test(L(s.label)) ? ' <span class="ps-tag">Power Stage</span>' : ""}${km}${by ? `<span class="tt-km">${esc(by)}</span>` : ""}</span><input type="checkbox" class="tt-pick" data-k="${k}" aria-label="${esc(L(s.label))}"><i class="box" aria-hidden="true"></i>${rr ? resCells(rl, ev.series) : over ? "<span></span>" : `<button type="button" class="cal-ico" data-k="${k}" aria-label="${T("addOne")} – ${esc(L(s.label))}" title="${T("addOne")}">${CALICON}</button>`}</label>`);
    });
    html += days.map(g => `<div class="tt-day"><b>${esc(g.label)}${g.rows.some(r => r.includes(" has-res")) ? `<span class="tt-colh">${T("results")}</span>` : ""}</b>${g.rows.join("")}</div>`).join("");
    if (!over) ft = `<div class="pick-area"><div class="pick-bar"><button type="button" class="pick-cancel">${T("cancel")}</button><button type="button" class="pick-toggle">${T("selectAll")}</button></div><button type="button" class="cal-all" disabled>${CALICON}<span class="cal-all-txt">${T("pickNone")}</span></button></div>`;
    if (!over) html += `<p class="tt-note">${T("calHint")}</p>`;
  } else if (!over) {
    html += `<p class="tt-empty">${T("notYet")}</p>`;
  }
  html += `<div class="tt-endrow"><a class="tt-link" href="${link}" target="_blank" rel="noopener">${T("official")}</a>${WTL_SIG()}</div>`;
  document.getElementById("tt-hdc").innerHTML = hd;
  document.getElementById("tt-body").innerHTML = html;
  document.getElementById("tt-ft").innerHTML = ft;
}
function updateCue(){
  const body = document.getElementById("tt-body"), modal = body.parentElement;
  const ft = document.getElementById("tt-ft");
  const sel = modal.classList.contains("selecting");
  const barH = sel ? ft.getBoundingClientRect().height : 0;
  modal.style.setProperty("--cue-b", Math.max(0, barH - 30) + "px");
  modal.style.setProperty("--ft-h", sel ? Math.max(0, barH - 26) + "px" : "0px");
  // indice de défilement : s'estompe et glisse vers le bas à mesure qu'on approche de la fin
  const remaining = Math.max(0, body.scrollHeight - body.scrollTop - body.clientHeight);
  const k = Math.min(1, remaining / 90);
  modal.style.setProperty("--cue-k", k.toFixed(3));
  modal.classList.toggle("has-more", remaining > 4);
}
document.getElementById("tt-body").addEventListener("scroll", updateCue, {passive:true});
window.addEventListener("resize", () => { if (!document.getElementById("tt").hidden) updateCue(); });
function updatePickUI(){
  const box = document.querySelector(".tt-modal");
  const all = [...box.querySelectorAll(".tt-pick")], on = all.filter(c => c.checked).length;
  const btn = box.querySelector(".cal-all"); if (!btn) return;
  btn.disabled = on === 0;
  box.querySelector(".cal-all-txt").textContent = on === 0 ? T("pickNone") : (on === 1 ? T("addOneSel") : T("addN").replace("{n}", on));
  box.querySelector(".pick-toggle").textContent = on === all.length ? T("selectNone") : T("selectAll");
  requestAnimationFrame(updateCue);
}
document.getElementById("tt-body").addEventListener("change", e => { if (e.target.classList.contains("tt-pick")) updatePickUI(); });
document.querySelector(".tt-modal").addEventListener("click", e => {
  const box = document.querySelector(".tt-modal");
  const ico = e.target.closest(".cal-ico");
  if (ico){ e.preventDefault(); box.classList.add("selecting"); const c = box.querySelector(`.tt-pick[data-k="${ico.dataset.k}"]`); if (c) c.checked = true; updatePickUI(); return; }
  if (!box.classList.contains("selecting") && e.target.closest(".tt-row.pick")){ e.preventDefault(); return; }
  if (e.target.closest(".pick-cancel")){ box.classList.remove("selecting"); box.querySelectorAll(".tt-pick").forEach(c => c.checked = false); updatePickUI(); return; }
  if (e.target.closest(".pick-toggle")){ const all=[...box.querySelectorAll(".tt-pick")]; const on=all.every(c=>c.checked); all.forEach(c=>c.checked=!on); updatePickUI(); return; }
  if (e.target.closest(".cal-all")){
    const ev = EVENTS[ttOpenIdx], t = TIMETABLES[ev.id];
    const ks = [...box.querySelectorAll(".tt-pick:checked")].map(c => +c.dataset.k); if (!ks.length) return;
    window.location.href = rnxIcsUrl(P.slug, ev.uuid, ks.map(k => t.sessions[k].id));
    return;
  }
});
function openTT(i){ ttOpenIdx = i; document.querySelector(".tt-modal").classList.remove("selecting"); fillTT(i); ttLastFocus = document.activeElement; if (document.getElementById("tt").hidden) lockScroll(); document.getElementById("tt").classList.remove("closing"); document.getElementById("tt").hidden = false; document.getElementById("tt-body").scrollTop = 0; requestAnimationFrame(updateCue); document.getElementById("tt-close").focus(); }
let lockY = 0;
function lockScroll(){ lockY = window.scrollY; const b = document.body.style; b.position = "fixed"; b.top = `-${lockY}px`; b.left = "0"; b.right = "0"; b.width = "100%"; document.documentElement.style.overflow = "hidden"; }
function unlockScroll(){ const b = document.body.style; b.position = b.top = b.left = b.right = b.width = ""; document.documentElement.style.overflow = ""; window.scrollTo(0, lockY); }
function closeTT(){ ttOpenIdx = null; const tt = document.getElementById("tt"); tt.classList.add("closing"); setTimeout(() => { if (tt.classList.contains("closing")) { tt.hidden = true; tt.classList.remove("closing"); } }, 240); unlockScroll(); if (ttLastFocus) ttLastFocus.focus(); }
document.getElementById("tt-hdc").addEventListener("click", e => {
  const b = e.target.closest(".tt-mode button"); if (!b) return;
  const keep = [...document.querySelectorAll("#tt-body .tt-pick:checked")].map(c => c.dataset.k);
  ttMode = b.dataset.mode; try { localStorage.setItem("ttMode2", ttMode); } catch(err){}
  fillTT(ttOpenIdx);
  keep.forEach(k => { const c = document.querySelector(`#tt-body .tt-pick[data-k="${k}"]`); if (c) c.checked = true; }); updatePickUI();
});
const SUBS = [["sub_all","sub_all_d","all"],["sub_qr","sub_qr_d","qr"],["sub_r","sub_r_d","r"]];
// One tap, straight into the phone's own calendar: a page can't see which apps are installed, so we use what the phone
// itself opens. iPhone/Mac: Apple Calendar (which also saves into Google or Outlook accounts set up on the phone).
// Android: the calendar file opens in Google Calendar (or Samsung Calendar) to add the races.
const tr = (en, fr) => LANG === "fr" ? fr : en;
const IS_ANDROID = /Android/i.test(navigator.userAgent), IS_APPLE = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent);
function subHref(f){ const web = rnxSubUrl(P.slug, f); return IS_ANDROID ? web.replace(/^webcal:/, "https:") : web; }
function fillSub(){
  document.getElementById("tt-hdc").innerHTML = `<div class="tt-head lm"><h3 id="tt-title">${T("subTitle")}</h3></div>`;
  document.getElementById("tt-ft").innerHTML = "";
  const g = rnxSubUrl(P.slug, "all");
  document.getElementById("tt-body").innerHTML = `<p class="tt-empty" style="padding-top:0">${T("subIntro")}</p>`
    + SUBS.map(([t,dsc,f]) => `<a class="sub-opt" href="${subHref(f)}"><span><b>${T(t)}</b><small>${T(dsc)}</small></span><span class="arr" aria-hidden="true">›</span></a>`).join("")
    + (IS_ANDROID ? `<p class="tt-empty" style="padding:4px 0 0;font-size:13px">${tr("Opens in your calendar app (Google Calendar: tap Add). New schedules aren’t added automatically on Android: come back here to update.", "S’ouvre dans ton application calendrier (Google Agenda : touche Ajouter). Sur Android, les nouveaux horaires ne s’ajoutent pas tout seuls : reviens ici pour mettre à jour.")}</p>`
      : !IS_APPLE ? `<p class="tt-empty" style="padding:4px 0 0;font-size:13px">${tr("Using Google Calendar on this computer?", "Tu utilises Google Agenda sur cet ordinateur ?")} <a href="https://calendar.google.com/calendar/render?cid=${encodeURIComponent(g)}" target="_blank" rel="noopener" style="color:var(--text)">${tr("Add it to Google Calendar", "L’ajouter à Google Agenda")}</a></p>` : "");
}
document.getElementById("sub-open").addEventListener("click", () => { ttOpenIdx = "sub"; document.querySelector(".tt-modal").classList.remove("selecting"); fillSub(); ttLastFocus = document.activeElement; if (document.getElementById("tt").hidden) lockScroll(); document.getElementById("tt").classList.remove("closing"); document.getElementById("tt").hidden = false; document.getElementById("tt-body").scrollTop = 0; requestAnimationFrame(updateCue); document.getElementById("tt-close").focus(); });
document.getElementById("tt").addEventListener("click", e => { if (e.target.id === "tt") closeTT(); });
document.getElementById("tt-close").addEventListener("click", closeTT);
document.addEventListener("keydown", e => { if (e.key === "Escape" && !document.getElementById("tt").hidden) closeTT(); });
document.addEventListener("click", e => { const b = e.target.closest("#cd .cd-tt, #cd2 .cd-tt"); if (b) openTT(+b.dataset.i); });
document.getElementById("list").addEventListener("click", e => { const b = e.target.closest(".tt-btn"); if (b) openTT(+b.dataset.i); });


// ===== Voitures / Cars =====
// the vehicle's own icon (prototype, GT, single-seater, kart, motorbike), else the default car
// motorcycle championships: "Bike" and "Specs" instead of "Car" and "Car specs"
const isBike = k => /bike/.test((CARS[CAR_OF[k]] || {}).kind || "");
const carW = k => T(isBike(k) ? "bikeShort" : "carShort"), specW = k => T(isBike(k) ? "specsShort" : "carSpecs");
const carIc = k => { const c = CARS[CAR_OF[k]], vk = window.RNX_VK; return vk && c && vk[c.kind] ? vk[c.kind].svg : CARICON; };
const CARICON = '<svg class="car-ic" viewBox="-0.6 0.1 23.4 6.6" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><path stroke-width="0.95" d="M0.3 5.1 L0.8 3.7 Q1.3 2.9 2.6 2.6 Q4.2 2.2 5.6 2.4 L6.7 2.5 L8.7 0.95 Q9.1 0.75 9.8 0.75 L11.4 0.75 Q12.6 0.8 13.6 1.5 L15.6 2.3 Q16.6 2.4 17.6 2.4 L21.9 2.8 L21.9 5.1 L20.5 5.1 A2.05 2.05 0 0 0 16.4 5.1 L7.3 5.1 A2.05 2.05 0 0 0 3.2 5.1 Z"/><path stroke-width="0.7" d="M11.6 0.8 L20.4 1.05 M20.2 1.05 L22.3 0.95 M21.9 1 L21.9 2.8 M20.6 1.1 L20.9 2.7"/><path stroke-width="0.6" d="M7.9 2.2 L9.4 1.35 L11.2 1.35"/><circle stroke-width="0.95" cx="5.25" cy="5.15" r="1.4"/><circle stroke-width="0.95" cx="18.45" cy="5.15" r="1.4"/></g></svg>';
const CAR_OF = RNX.carOf;
const TEAM = RNX.team;
const CARS = RNX.cars;
// a name on this page that matches a linked page (accents, case and spacing ignored; "Wayne Taylor Racing" finds "Cadillac Wayne Taylor Racing")
const nKey = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
function linkFor(name){
  const k = nKey(name); if (!k) return null;
  const L = RNX.links || [];
  return L.find(l => nKey(l.name) === k) || (IS_TEAM ? null : L.find(l => { const x = nKey(l.name); return x.length > 3 && (x.includes(k) || k.includes(x)); })) || null;
}
function fillCar(series){
  const c = CARS[CAR_OF[series]], tm = TEAM[series]; if (!c) return;
  // a team page: the team's name, its drivers (the team itself isn't a driver)
  // names with a linked page (approved by both sides) open that page
  const nm = n => { const l = linkFor(n); return l ? `<a class="pg-link" href="${esc(RNX_BASE + l.slug)}" data-card="${esc(l.slug)}">${esc(n)}</a>` : esc(n); };
  // rally: the crew, driver first then co-driver, whichever of the two this page is
  const crew = t => { const me = esc(P.display_name), o = t.mates.map(nm).join(", "); const [dv, cd] = t.role === "co_driver" ? [o, me] : [me, o]; return [dv && `${T("driverW")}: ${dv}`, cd && `${T("coDriverW")}: ${cd}`].filter(Boolean).join(" · "); };
  const box = t => `<div class="team-box"><span class="team-num">#${esc(t.num)}</span><div><b>${IS_TEAM ? esc(P.display_name) : nm(t.team)}</b>${!IS_TEAM && t.role ? `<span>${crew(t)}</span>` : (IS_TEAM ? t.mates : [P.display_name, ...t.mates]).length ? `<span>${T("drivers")}: ${(IS_TEAM ? t.mates.map(nm) : [esc(P.display_name), ...t.mates.map(nm)]).join(", ")}</span>` : ""}</div></div>`;
  if (multiCar(series)) {
    // several cars: a square per car number on top (class below it), one car shown at a time, lowest number first
    const L2 = [...tm.list].sort((a, b) => (parseInt(a.num, 10) || 1e9) - (parseInt(b.num, 10) || 1e9) || String(a.num).localeCompare(String(b.num)));
    const at = Math.min(Math.max(0, fillCar.pick && fillCar.pick.s === series ? fillCar.pick.i : 0), L2.length - 1);
    const t = L2[at], k = CARS[t.car], full = (RNX.series.find(x => x.slug === series) || {}).name || LABEL[series];
    document.getElementById("tt-hdc").innerHTML = `<div class="tt-head ${series}"><h3 id="tt-title">${esc(k ? k.name : full)}</h3><small>${esc(full)}</small></div>
      <div class="car-tabs" role="tablist" aria-label="${specW(series)}">${L2.map((x, i) => `<button type="button" role="tab" class="car-tab" data-ci="${i}" aria-selected="${i === at}"${i === at ? "" : ' tabindex="-1"'}><b>${x.num ? "#" + esc(x.num) : "#?"}</b>${x.cls ? `<small>${esc(x.cls)}</small>` : ""}</button>`).join("")}</div>`;
    document.getElementById("tt-body").innerHTML = `<div role="tabpanel">${k && k.img ? `<img class="car-img" src="${k.img}" alt="${esc(k.name)}">` : ""}${box(t)}${k ? `<div class="car-specs">${(k.veh && window.RNX_CARSPECS ? RNX_CARSPECS(k.veh) : k.specs).map(([a, v]) => `<div class="spec"><span>${esc(L(a))}</span><span>${esc(L(v))}</span></div>`).join("")}</div>${k.bop ? `<p class="bop-note" style="margin:14px 0 0;font-size:12px;line-height:1.4;opacity:.62">${T("bopNote")}</p>` : ""}${RNX_U.convertible(k.veh) ? `<div class="u-sw"><span role="group" aria-label="${T("units")}"><button type="button" data-u="metric" aria-pressed="${!RNX_U.imperial()}">${T("unitsM")}</button><button type="button" data-u="imperial" aria-pressed="${RNX_U.imperial()}">${T("unitsI")}</button></span></div>` : ""}` : ""}</div>`;
    carSig();
    document.getElementById("tt-ft").innerHTML = "";
    document.getElementById("tt-body").querySelectorAll(".u-sw [data-u]").forEach(b => b.onclick = () => { RNX_U.setUnits(b.dataset.u); fillCar(series); document.querySelector(`.u-sw [data-u="${b.dataset.u}"]`)?.focus(); });
    const go = i => { fillCar.pick = { s: series, i }; fillCar(series); document.getElementById("tt-body").scrollTop = 0; document.querySelector(`.car-tab[data-ci="${i}"]`)?.focus(); };
    document.querySelectorAll(".car-tab").forEach(b => {
      b.onclick = () => go(+b.dataset.ci);
      b.onkeydown = e => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); go((at + d + L2.length) % L2.length); } };
    });
    return;
  }
  document.getElementById("tt-hdc").innerHTML = `<div class="tt-head ${series}"><h3 id="tt-title">${esc(c.name)}</h3><small>${LABEL[series]}${tm ? " · #" + tm.num : ""}</small></div>`;
  const teamBlock = tm ? box(tm) : "";
  document.getElementById("tt-body").innerHTML = `${c.img ? `<img class="car-img" src="${c.img}" alt="${esc(c.name)}">` : ""}${teamBlock}<div class="car-specs">${(c.veh && window.RNX_CARSPECS ? RNX_CARSPECS(c.veh) : c.specs).map(([k,v]) => `<div class="spec"><span>${esc(L(k))}</span><span>${esc(L(v))}</span></div>`).join("")}</div>${c.bop ? `<p class="bop-note" style="margin:14px 0 0;font-size:12px;line-height:1.4;opacity:.62">${T("bopNote")}</p>` : ""}${RNX_U.convertible(c.veh) ? `<div class="u-sw"><span role="group" aria-label="${T("units")}"><button type="button" data-u="metric" aria-pressed="${!RNX_U.imperial()}">${T("unitsM")}</button><button type="button" data-u="imperial" aria-pressed="${RNX_U.imperial()}">${T("unitsI")}</button></span></div>` : ""}`;
  carSig();
  document.getElementById("tt-body").querySelectorAll(".u-sw [data-u]").forEach(b => b.onclick = () => { RNX_U.setUnits(b.dataset.u); fillCar(series); document.querySelector(`.u-sw [data-u="${b.dataset.u}"]`)?.focus(); });
  document.getElementById("tt-ft").innerHTML = "";
}
document.addEventListener("click", e => {
  const b = e.target.closest(".car-btn, .cd-car"); if (!b) return;
  ttOpenIdx = "car:" + b.dataset.series; document.querySelector(".tt-modal").classList.remove("selecting"); fillCar.pick = null;   // opens on the lowest car number
  fillCar(b.dataset.series); ttLastFocus = b;
  if (document.getElementById("tt").hidden) lockScroll(); document.getElementById("tt").classList.remove("closing"); document.getElementById("tt").hidden = false;
  document.getElementById("tt-body").scrollTop = 0; requestAnimationFrame(updateCue);
  const img = document.querySelector("#tt-body .car-img"); if (img) img.addEventListener("load", updateCue, {once:true});
  document.getElementById("tt-close").focus();
});

// ===== Partager une course =====
const SHAREICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/></svg>';   // same icon as the editor's Social media page
const PAGE_URL = RNX.pageUrl;
function toast(msg){ let t=document.getElementById("toast"); if(!t){ t=document.createElement("div"); t.id="toast"; t.setAttribute("role","status"); document.body.appendChild(t); } t.textContent=msg; t.classList.add("on"); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove("on"),2200); }
document.addEventListener("click", async e => {
  const b = e.target.closest(".share-btn"); if (!b) return;
  const ev = EVENTS[+b.dataset.i], dl = dateLabel(ev);
  const text = shareMsg(ev, dl);
  const url = PAGE_URL + "#race-" + ev.id;
  if (navigator.share){ try { await navigator.share({title:`${FIRST} Race Hub`, text: text + "\n" + url}); } catch(err){} return; }
  try { await navigator.clipboard.writeText(text + "\n" + url); toast(T("copied")); } catch(err){ toast(url); }
});
// copy a where-to-watch link (to open it on a TV, a computer…)
document.addEventListener("click", async e => {
  const b = e.target.closest(".ws-copy"); if (!b) return;
  const url = b.dataset.url;
  try { await navigator.clipboard.writeText(url); }
  catch (err) { const t = document.createElement("textarea"); t.value = url; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e2) {} t.remove(); }
  toast(T("copied")); b.classList.add("done"); setTimeout(() => b.classList.remove("done"), 1600);
});
// share the whole page
document.addEventListener("click", async e => {
  if (!e.target.closest(".soc-share")) return; e.preventDefault();
  const text = `${P.display_name} · ${FIRST} Race Hub`;
  if (navigator.share){ try { await navigator.share({ title: `${FIRST} Race Hub`, text, url: PAGE_URL }); } catch(err){} return; }
  try { await navigator.clipboard.writeText(PAGE_URL); toast(T("copied")); } catch(err){ toast(PAGE_URL); }
});
// Message de partage (WhatsApp etc.) : infos clés + horaire en heure du circuit
function shareMsg(ev, dl){
  const tm = TEAM[ev.series], tt = TIMETABLES[ev.id], loc = T("locale");
  const lines = [
    `🏁 *${P.display_name} · ${L(ev.name)}*`,
    `🏆 ${T("n_" + ev.series)} · ⏱️ ${ev.dur}`,
    tm ? (IS_TEAM ? `🚗 ${tm.list.map(t => "#" + t.num).join(" · ")}` : `🚗 #${tm.num} ${tm.team}`) : "",
    `📍 ${L(ev.where).split(" · ")[0]}, ${L(ev.country)} ${ev.flag}`,
    `📅 ${dl.big} ${dl.small} ${ev.s.slice(0,4)}`,
    ""
  ];
  if (tt && tt.sessions && tt.sessions.length){
    lines.push(`🕒 *${T("schedule")}* (${T("shareLocal")} ${L(ev.country)})`);
    let day = "";
    tt.sessions.filter(x => !/GT3/.test(x.label.en || "")).forEach(x => {
      if (x.date !== day){ day = x.date; const lab = new Date(x.date + "T12:00:00Z").toLocaleDateString(loc, {weekday:"short", day:"numeric", month:"short", timeZone:"UTC"}); lines.push(`*${lab.charAt(0).toUpperCase() + lab.slice(1)}*`); }
      lines.push(`${RNX_U.hm(x.time)}  ${L(x.label)}`);
    });
  } else {
    lines.push(`🕒 ${T("shareSoon")}`);
  }
  lines.push("", `👉 ${T("shareMore")}`);
  return lines.filter((l, i, a) => l !== "" || (a[i-1] !== "" && i > 0)).join("\n");
}
// ouvrir directement sur une course partagée (#race-xxx)
function focusHash(){ const id = (location.hash||"").slice(1); if (!id.startsWith("race-")) return; if (!document.getElementById(id) && !showPast && EVENTS.some(e => "race-" + e.id === id)) { showPast = true; render(); } const el = document.getElementById(id); if (!el) return; el.scrollIntoView({block:"center"}); el.classList.add("flash"); setTimeout(()=>el.classList.remove("flash"), 2200); }

// ===== Progression de la saison =====
function seasonProgress(){
  const now = NOW(), total = EVENTS.length, done = EVENTS.filter(e => evDone(e, now)).length;
  const el = document.getElementById("season-prog"); if (!el) return;
  const cur = Math.min(total, done + 1), pct = Math.round(done / total * 100);
  const label = done >= total ? T("seasonDone") : `${T("raceWord")} ${cur} <span>${T("ofWord")} ${total}</span>`;
  const k = LANG + done; if (el.dataset.k === k) return; el.dataset.k = k;
  el.innerHTML = `<b>${label}</b><i style="--p:${pct}%" aria-hidden="true"></i>`;
  el.setAttribute("aria-label", `${done} / ${total}`);
}
// Where to watch
const WATCH = RNX.watch, TV = RNX.tv || {}, TIMING = RNX.timing || {};
// live timing: this race's own page if it has one, else the championship's
const timingOf = ev => ev.timing || TIMING[ev.series] || "";
// during the race weekend (first day to last day, local date)
const raceWeekend = ev => { const d = new Date(), t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; return !!ev.s && ev.s <= t && t <= (ev.e || ev.s); };
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15l13-7.5z"/></svg>';
const W_ICON = {
  stream: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path fill="currentColor" d="M10 8.3v7.4l6.2-3.7z"/></svg>',
  tv: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.8" y="6" width="18.4" height="12.4" rx="2.4"/><path d="M8.5 21h7M9 2.8l3 3.2 3-3.2"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  timing: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4M12 2v3"/></svg>'
};
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch(e){ return ""; } };
// Where to watch: the championship's Official stream + TV broadcast (this race's own page if it has one, else the channels by country)
const LKI = {
  link: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  timing: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4M12 2v3"/></svg>',
  ticket: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/></svg>'
};
const lkIcon = l => { const t = (l || "").toLowerCase(); return /watch|stream|tv|broadcast|live$/.test(t) ? W_ICON.stream : /timing|tracker/.test(t) ? LKI.timing : /ticket/.test(t) ? LKI.ticket : LKI.link; };
// the small link icon on a custom event's card: opens its links in the same popup
const linkBtn = ev => ev.links && ev.links.length ? `<button type="button" class="lk-btn wbtn" data-i="${EVENTS.indexOf(ev)}" aria-haspopup="dialog" aria-label="${T("wLinks")} – ${esc0(L(ev.name))}" title="${T("wLinks")}">${LKI.link}</button>` : "";
function watchLinks(ev){
  const st = WATCH[ev.series] || "", tv = ev.watch || TV[ev.series] || "", lt = timingOf(ev);
  // live timing: inside Where to watch, never a button of its own
  const ltBtn = "";
  if (!st && !tv && lt) return `<button type="button" class="watch wbtn" data-i="${EVENTS.indexOf(ev)}" aria-haspopup="dialog">${PLAY}${T("watch")}</button>` + ltBtn;
  if (!st && !tv) return ev.links && ev.links.length ? `<button type="button" class="watch wbtn" data-i="${EVENTS.indexOf(ev)}" aria-haspopup="dialog">${LKI.link}${T("wLinks")}</button>` : "";
  return `<button type="button" class="watch wbtn" data-i="${EVENTS.indexOf(ev)}" aria-haspopup="dialog">${PLAY}${T("watch")}</button>` + ltBtn;
}
let wLast = null;
// whatsthelink, small, at the very bottom of the Schedule, Car and Where to watch windows
// in the Car window it shares the units switch's row (switch left, logo right), so the window doesn't grow
function carSig(){ const b = document.getElementById("tt-body"), u = b.querySelector(".u-sw"); if (u) u.insertAdjacentHTML("beforeend", WTL_SIG()); else b.insertAdjacentHTML("beforeend", `<div class="u-sw">${WTL_SIG()}</div>`); }
const WTL_SIG = () => `<a class="wtl-sig" href="https://louisdeletraz.app/" target="_blank" rel="noopener" aria-label="whatsthelink"><span class="wtl-by">${T("by")}</span><span class="wtl">whats<i>[</i><em>the</em><i>]</i>link</span></a>`;
// ---------- a connected driver / team: a card with the essentials, and a button to open their page ----------
const PC_CACHE = {};
function pcFetch(slug){
  if (!PC_CACHE[slug]) PC_CACHE[slug] = fetch(RNX_CONFIG.url + "/rest/v1/rpc/page_card", { method: "POST", headers: { apikey: RNX_CONFIG.key, Authorization: "Bearer " + RNX_CONFIG.key, "Content-Type": "application/json" }, body: JSON.stringify({ p_slug: slug }) }).then(r => r.ok ? r.json() : null).catch(() => { delete PC_CACHE[slug]; return null; });
  return PC_CACHE[slug];
}
const pcFlag = c => c && /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65)) : "";
const pcCountry = c => { try { return new Intl.DisplayNames([LANG], { type: "region" }).of(c); } catch(e){ return c; } };
const pcRange = (a, b) => { const f = (d, o) => new Date(d + "T12:00:00").toLocaleDateString(LANG === "fr" ? "fr-FR" : "en-GB", o); if (!a) return ""; if (!b || b === a) return f(a, { day: "numeric", month: "short" }); const sa = a.slice(5, 7) === b.slice(5, 7); return sa ? `${+a.slice(8)}–${f(b, { day: "numeric", month: "short" })}` : `${f(a, { day: "numeric", month: "short" })} – ${f(b, { day: "numeric", month: "short" })}`; };
async function openCard(slug, from){
  const prev = document.querySelector(".ws.pc.on"); if (prev && prev._close) prev._close(true);   // one card at a time
  const el = document.createElement("div");
  el.className = "ws pc"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "pc-h");
  el.innerHTML = `<div class="ws-back" data-close></div><div class="ws-card"><span class="ws-grab" aria-hidden="true"></span><div class="pc-load">${T("pcLoad")}</div></div>`;
  document.body.appendChild(el);
  const hadLock = document.documentElement.classList.contains("ws-lock");   // put the scroll back exactly as it was
  document.documentElement.classList.add("ws-lock");
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
  const close = quiet => { el.classList.remove("on"); if (!hadLock) document.documentElement.classList.remove("ws-lock"); document.removeEventListener("keydown", key, true); setTimeout(() => el.remove(), 320); if (from && !quiet) from.focus({ preventScroll: true }); };
  el._close = close;
  const key = e => { if (e.key === "Escape"){ e.stopPropagation(); close(); } };
  document.addEventListener("keydown", key, true);
  el.addEventListener("click", e => { if (e.target.closest("[data-close]")) close(); const c = e.target.closest("[data-card]"); if (c && el.contains(c)){ e.preventDefault(); openCard(c.dataset.card, from); } });
  const d = await pcFetch(slug);
  const box = el.querySelector(".ws-card"); if (!box) return;
  if (!d){ box.innerHTML = `<span class="ws-grab" aria-hidden="true"></span><div class="pc-load">${T("pcNone")}</div><a class="pc-open" href="${esc(RNX_BASE + slug)}">${T("pcOpen")}</a>`; return; }
  const team = d.kind === "team", url = RNX_BASE + d.slug;
  const pos = d.photo_pos || {};
  const face = team && d.logo_url ? `<span class="pc-ph pc-lg"><img src="${esc(d.logo_url)}" alt=""></span>` : d.photo_url ? `<img class="pc-ph" src="${esc(d.photo_url)}" alt="" style="object-position:${+pos.x || 50}% ${+pos.y || 30}%">` : d.logo_url ? `<span class="pc-ph pc-lg"><img src="${esc(d.logo_url)}" alt=""></span>` : `<span class="pc-ph"></span>`;
  const name = team ? `<b class="pc-l">${esc(d.display_name)}</b>` : `${d.first_name ? `<span class="pc-f">${esc(d.first_name)}</span>` : ""}<b class="pc-l">${esc(d.last_name || d.display_name)}</b>`;
  const meta = [d.nationality ? `<span class="pc-fl" aria-hidden="true">${pcFlag(d.nationality)}</span>${esc(pcCountry(d.nationality))}` : "", !team && d.age ? T("pcAge").replace("{n}", d.age) : "", team && d.founded_year ? T("pcFounded").replace("{y}", d.founded_year) : ""].filter(Boolean).join(`<i aria-hidden="true">·</i>`);
  // one row per championship (a team's cars together: "#10, #40")
  const grp = []; (d.entries || []).forEach(e => { const g = grp.find(x => x.series === e.series); if (g){ if (e.number) g.nums.push(e.number); if (e.class && !g.classes.includes(e.class)) g.classes.push(e.class); if (e.team && !g.teams.includes(e.team)) g.teams.push(e.team); } else grp.push({ series: e.series, logo: e.logo, nums: e.number ? [e.number] : [], classes: e.class ? [e.class] : [], teams: e.team ? [e.team] : [] }); });
  const ents = grp.map(g => `<li>${g.logo ? `<img src="${esc(g.logo)}" alt="">` : ""}<span><b>${esc(g.series)}</b><small>${[g.nums.map(n => "#" + esc(n)).join(", "), !team ? g.teams.map(esc).join(", ") : "", g.classes.map(esc).join(", ")].filter(Boolean).join(" · ")}</small></span></li>`).join("");
  const people = team ? (d.drivers || []).map(x => `<a class="pc-chip" href="${esc(RNX_BASE + x.slug)}" data-card="${esc(x.slug)}">${x.nationality ? `<span aria-hidden="true">${pcFlag(x.nationality)}</span>` : ""}${esc(x.name)}</a>`).join("") : (d.teams || []).map(x => `<a class="pc-chip" href="${esc(RNX_BASE + x.slug)}" data-card="${esc(x.slug)}">${esc(x.name)}</a>`).join("");
  const S = window.RNX_SOC, soc = S && d.socials ? Object.keys(S.ICONS).filter(k => k !== "email" && rnxSafeUrl(d.socials[k])) : [];
  const nx = d.next ? `<div class="pc-kv"><small>${T("pcNext")}</small><b>${esc(d.next.name)}</b><span>${esc(pcRange(d.next.start, d.next.end))}</span></div>` : "";
  const ls = d.last ? `<div class="pc-kv"><small>${T("pcLast")}</small><b>P${esc(d.last.pos)}${d.last.class ? ` <em>${esc(d.last.class)}</em>` : ""}</b><span>${esc(d.last.event)}</span></div>` : "";
  box.innerHTML = `<span class="ws-grab" aria-hidden="true"></span>
    <div class="pc-top">${face}<div class="pc-id"><h3 id="pc-h">${name}${d.verified ? VBADGE : ""}</h3>${meta ? `<div class="pc-meta">${meta}</div>` : ""}</div><button type="button" class="ws-x" data-close aria-label="${T("wClose")}">${W_ICON.x}</button></div>
    ${ents ? `<div class="pc-sec"><div class="pc-h">${T("pcSeason").replace("{y}", d.season || "")}</div><ul class="pc-ents">${ents}</ul></div>` : ""}
    ${people ? `<div class="pc-sec"><div class="pc-h">${team ? T("pcDrivers") : T("pcTeam")}</div><div class="pc-chips">${people}</div></div>` : ""}
    ${nx || ls ? `<div class="pc-two">${nx}${ls}</div>` : ""}
    <div class="pc-foot">${soc.length ? `<div class="pc-soc">${soc.map(k => `<a href="${esc(rnxSafeUrl(d.socials[k]))}" target="_blank" rel="noopener" aria-label="${S.NAMES[k]}" title="${S.NAMES[k]}">${S.ICONS[k]}</a>`).join("")}</div>` : ""}<a class="pc-open" href="${esc(url)}">${team ? T("pcOpenTeam") : T("pcOpen")}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>`;
  box.querySelector(".ws-x")?.focus({ preventScroll: true });
}
document.addEventListener("click", e => { const a = e.target.closest("a.pg-link[data-card]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.closest(".ws.pc")) return; e.preventDefault(); openCard(a.dataset.card, a); });
function openWatch(ev, from){
  const st = WATCH[ev.series] || "", tv = ev.watch || TV[ev.series] || "", lt = timingOf(ev);
  const cp = href => `<button type="button" class="ws-copy" data-url="${esc0(href)}" aria-label="${T("copyLink")}" title="${T("copyLink")}"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/></g></svg></button>`;
  const row = (href, icon, title, sub) => `<div class="ws-item"><a class="ws-row" href="${esc0(href)}" target="_blank" rel="noopener"><span class="ws-ic">${W_ICON[icon]}</span><span class="ws-t"><b>${title}</b><small>${esc0(sub)}</small></span><span class="ws-go">${W_ICON.out}</span></a>${cp(href)}</div>`;
  const el = document.createElement("div");
  el.className = "ws"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "ws-h");
  el.style.setProperty("--c", (RNX.color && RNX.color[ev.series]) || "#ff6a1f");
  el.innerHTML = `<div class="ws-back" data-close></div><div class="ws-card"><span class="ws-grab" aria-hidden="true"></span>
    <div class="ws-head"><div><small>${st || tv || lt ? T("wTitle") : T("wLinks")}</small><h3 id="ws-h">${esc0(L(ev.name))}</h3></div><button type="button" class="ws-x" data-close aria-label="${T("wClose")}">${W_ICON.x}</button></div>
    <div class="ws-list">${st ? row(st, "stream", T("wStream"), hostOf(st)) : ""}${tv ? row(tv, "tv", T("wTv"), ev.watch ? T("wSubRace") : T("wSubAll")) : ""}${lt ? row(lt, "timing", T("wTiming"), ev.timing ? T("wSubTimingRace") : T("wSubTimingAll")) : ""}${(ev.links || []).map(l => `<div class="ws-item"><a class="ws-row" href="${esc0(l.url)}" target="_blank" rel="noopener"><span class="ws-ic">${lkIcon(l.label)}</span><span class="ws-t"><b>${esc0(l.label)}</b><small>${esc0(hostOf(l.url))}</small></span><span class="ws-go">${W_ICON.out}</span></a>${cp(l.url)}</div>`).join("")}</div>
    ${st || tv || lt ? `<p class="ws-note">${T("wOpens")}</p>` : ""}${WTL_SIG()}</div>`;
  document.body.appendChild(el);
  wLast = from || null;
  document.documentElement.classList.add("ws-lock");
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
  el.querySelector(".ws-row, .ws-x").focus({ preventScroll: true });
  const close = () => { el.classList.remove("on"); document.documentElement.classList.remove("ws-lock"); document.removeEventListener("keydown", key, true); setTimeout(() => el.remove(), 320); if (wLast) wLast.focus({ preventScroll: true }); };
  const key = e => {
    if (e.key === "Escape"){ e.stopPropagation(); close(); }
    if (e.key === "Tab"){ const f = [...el.querySelectorAll("a,button")]; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0){ e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1){ e.preventDefault(); f[0].focus(); } }
  };
  document.addEventListener("keydown", key, true);
  el.addEventListener("click", e => { if (e.target.closest("[data-close]")) close(); else if (e.target.closest(".ws-row")) setTimeout(close, 150); });
  // swipe down to close on phones
  const card = el.querySelector(".ws-card"); let y0 = null, dy = 0;
  card.addEventListener("touchstart", e => { if (card.scrollTop <= 0) { y0 = e.touches[0].clientY; dy = 0; card.style.transition = "none"; } }, { passive: true });
  card.addEventListener("touchmove", e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); card.style.transform = `translateY(${dy}px)`; }, { passive: true });
  card.addEventListener("touchend", () => { if (y0 == null) return; card.style.transition = ""; card.style.transform = ""; if (dy > 90) close(); y0 = null; });
}
document.addEventListener("click", e => { const b = e.target.closest(".wbtn"); if (b) openWatch(EVENTS[+b.dataset.i], b); });
const watchBtn = ev => `<button class="share-btn cd-share" data-i="${EVENTS.indexOf(ev)}" aria-label="${T("share")} – ${esc(L(ev.name))}" title="${T("share")}">${SHAREICON}</button><div class="cd-btns">${(ev.results || []).some(r => resPos(r)) ? `<button class="watch ghost cd-tt is-mix" data-i="${EVENTS.indexOf(ev)}" aria-label="${T("schedule")} (${T("results")})">${TTICON}${T("schedule")}<i class="tt-bsep" aria-hidden="true"></i>${RESICON}</button>` : `<button class="watch ghost cd-tt" data-i="${EVENTS.indexOf(ev)}">${TTICON}${T("schedule")}</button>`}${CARS[CAR_OF[ev.carKey || ev.series]] ? `<button class="watch ghost cd-car" data-series="${ev.carKey || ev.series}" aria-label="${specW((ev.carKey || ev.series))} – ${esc(CARS[CAR_OF[ev.carKey || ev.series]].name)}">${carIc(ev.carKey || ev.series)}${carW((ev.carKey || ev.series))}</button>` : ""}${watchLinks(ev)}</div>`;

// Countdown
// ===== Horloge (avec mode démo : ?demo=pre | next | live | between | race | done) =====
const DEMO = (() => { try { return new URLSearchParams(location.search).get("demo"); } catch(e){ return null; } })();
const DEMO_BASE = (() => {
  const J = id => TIMETABLES[id] && TIMETABLES[id].sessions;
  if (!DEMO) return null;
  const ses = J("jerez") || (EVENTS.map(e => TIMETABLES[e.id]).find(t => t && new Date(t.sessions[t.sessions.length - 1].utc).getTime() > Date.now()) || {}).sessions;   // the next race weekend with a schedule
  if (!ses) return null;
  const at = (i, plusMin) => new Date(new Date(ses[Math.min(i, ses.length - 1)].utc).getTime() + plusMin*60000);
  return {pre: at(0, -2*24*60 - 5*60), next: at(0, -95), live: at(0, 20), between: at(0, 100), race: at(6, 75), done: at(ses.length - 1, 6*60)}[DEMO] || null;
})();
const LOAD_T = Date.now();
const NOW = () => DEMO_BASE ? new Date(DEMO_BASE.getTime() + (Date.now() - LOAD_T)) : new Date();
const sesStart = s => new Date(s.utc), sesEnd = s => new Date(new Date(s.utc).getTime() + s.min*60000);
function evDone(ev, now){
  const t = TIMETABLES[ev.id];
  if (t) return now >= sesEnd(t.sessions[t.sessions.length-1]);
  return now >= new Date(d(ev.e).getTime() + 86400000);
}
function sessionState(ev, now){
  const t = TIMETABLES[ev.id]; if (!t) return null;
  const live = t.sessions.find(s => sesStart(s) <= now && now < sesEnd(s));
  const next = t.sessions.find(s => sesStart(s) > now);
  return {live, next};
}
// US visitors reading in English: "3:10 PM" (US English), not "3:10 pm"
function TLOC(){ const l = T("locale"); return RNX_U.us && l === "en-GB" ? "en-US" : l; }
const fmtLocal = dt => { let x = dt.toLocaleString(TLOC(), RNX_U.tOpts({weekday:"short"})); return x.charAt(0).toUpperCase()+x.slice(1); };
const fmtTime = dt => dt.toLocaleTimeString(TLOC(), RNX_U.tOpts());
let cdKey = null;
// two races on the same weekend (Louis kept both, or hasn't chosen yet): fans see both cards, one above the other
function tick(){
  const now = NOW(), cd = document.getElementById("cd");
  if (cdKey === null){ cd.dataset.k = ""; const c2 = document.getElementById("cd2"); if (c2) c2.dataset.k = ""; cdKey = 1; }
  const ev = EVENTS.find(e => !evDone(e, now));
  const other = ev && EVENTS.find(o => o !== ev && !evDone(o, now) && o.series !== ev.series && o.s <= ev.e && ev.s <= o.e);
  let c2 = document.getElementById("cd2");
  if (other && !c2){ c2 = document.createElement("div"); c2.id = "cd2"; cd.after(c2); }
  if (c2 && !other){ c2.remove(); c2 = null; }
  cd.classList.toggle("cd-pair", !!other);
  tickOne(cd, ev, now, false);
  if (other) tickOne(c2, other, now, true);
}
function tickOne(cd, ev, now, second){
  const keep = cls => cls + (second ? " cd-second" : (cd.classList.contains("cd-pair") ? " cd-pair" : ""));
  if (!ev){ const k = LANG+"end"; if (cd.dataset.k===k) return; cd.dataset.k=k; cd.className="countdown"; cd.innerHTML = `<div class="cd-label"><small>${T("season")}</small><b>${T("over")}</b></div>`; return; }
  const st = sessionState(ev, now);
  const p = n => String(n).padStart(2,"0");
  const sub = `${ev.flag} ${esc(L(ev.country))} · ${LABEL[ev.series]} · ${dateLabel(ev).big} ${dateLabel(ev).small}`;
  // 1) session en cours -> LIVE
  if (st && st.live){
    const k = LANG+"live"+ev.id+st.live.utc; if (cd.dataset.k === k) return; cd.dataset.k = k;
    cd.className = keep("countdown " + ev.series);
    cd.innerHTML = `<div class="cd-label"><small>${esc(L(ev.name))}</small><b class="live-line"><span class="live-badge"><i></i>LIVE</span>${esc(L(st.live.label))}</b><span>${sub}</span><span class="cd-sub">${T("endsAround")} ${fmtTime(sesEnd(st.live))}${st.next ? ` · ${T("then")} ${esc(L(st.next.label))} ${fmtLocal(sesStart(st.next))}` : ""}</span></div><div class="cd-right">${watchBtn(ev)}</div>`;
    return;
  }
  // 2) compte à rebours : vers la prochaine session si horaire connu, sinon vers le début du week-end
  const target = st && st.next ? sesStart(st.next) : d(ev.s);
  const inWeekend = now >= d(ev.s);
  if (!st && inWeekend){
    const k = LANG+"cur"+ev.id; if (cd.dataset.k === k) return; cd.dataset.k = k;
    cd.className = keep("countdown " + ev.series);
    cd.innerHTML = `<div class="cd-label"><small>${T("now")}</small><b>${esc(L(ev.name))}</b><span>${sub}</span></div><div class="cd-right"><b style="color:var(--c);font:700 26px 'Barlow Condensed';text-transform:uppercase">${T("racing")}</b>${watchBtn(ev)}</div>`;
    return;
  }
  let t = Math.max(0, target - now);
  const D = Math.floor(t/86400000); t%=86400000;
  const H = Math.floor(t/3600000); t%=3600000;
  const M = Math.floor(t/60000), Sx = Math.floor((t%60000)/1000);
  const key = LANG+"nxt"+ev.id+(st && st.next ? st.next.utc : "");
  if (cd.dataset.k === key){
    const set=(u,v)=>{const el=cd.querySelector(`[data-u="${u}"]`); if(el) el.textContent=v;};
    set("d",D); set("h",p(H)); set("m",p(M)); set("s",p(Sx)); return;
  }
  cd.dataset.k = key;
  const firstSession = st && st.next && TIMETABLES[ev.id].sessions[0] === st.next;
  const label = second && !(st && st.next && !firstSession) ? T("sameWeekend") : st && st.next ? (firstSession && !inWeekend ? T("nextRace") : T("nextSession")) : T("nextRace");
  const sesLine = st && st.next ? `<span class="cd-sub"><b class="cd-ses">${esc(L(st.next.label))}</b> — ${fmtLocal(sesStart(st.next))} <span class="cd-yt">(${T("yourTimeShort")})</span></span>` : "";
  cd.className = keep("countdown " + ev.series);
  cd.innerHTML = `<div class="cd-label"><small>${label}</small><b>${esc(L(ev.name))}</b><span>${sub}</span>${sesLine}</div>
    <div class="cd-right"><div class="cd-units"><div><b data-u="d">${D}</b><small>${T("days")}</small></div><div><b data-u="h">${p(H)}</b><small>${T("hours")}</small></div><div><b data-u="m">${p(M)}</b><small>${T("min")}</small></div><div><b data-u="s">${p(Sx)}</b><small>${T("sec")}</small></div></div>${watchBtn(ev)}</div>`;
}
// rafraîchir l'horaire ouvert chaque minute (sessions passées / live)
setInterval(() => { if (typeof ttOpenIdx === "number" && !document.getElementById("tt").hidden){ const keep=[...document.querySelectorAll("#tt-body .tt-pick:checked")].map(c=>c.dataset.k); const st=document.getElementById("tt-body").scrollTop; fillTT(ttOpenIdx); keep.forEach(k=>{const c=document.querySelector(`#tt-body .tt-pick[data-k="${k}"]`); if(c) c.checked=true;}); document.getElementById("tt-body").scrollTop=st; updatePickUI(); } }, 60000);
if (DEMO_BASE){ const b = document.createElement("div"); b.className = "demo-badge"; b.textContent = "DEMO · " + DEMO; document.body.appendChild(b); }

// the name: surname on one line (shrinks if long), team names on two lines at most; same lines on every screen
function fitTitle(){
  const h = document.querySelector(".hero h1"), box = document.querySelector(".hero"); if (!h || !box) return;
  h.classList.toggle("team-title", IS_TEAM);
  rnxFitName(h, box);
}
window.addEventListener("resize", () => { clearTimeout(window.__ftT); window.__ftT = setTimeout(fitTitle, 120); });
document.fonts && document.fonts.ready.then(fitTitle);

// Apply language
function applyLang(lang){
  LANG = lang;
  document.documentElement.lang = lang;
  document.title = T("docTitle");
  document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = T(el.dataset.i18n));
  document.querySelectorAll("[data-i18n-html]").forEach(el => el.innerHTML = T(el.dataset.i18nHtml));
  fitTitle();
  document.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", T(el.dataset.i18nAria)); if (el.hasAttribute("title")) el.title = T(el.dataset.i18nAria); });
  document.querySelectorAll("[data-i18n-alt]").forEach(el => el.alt = T(el.dataset.i18nAlt));
  document.querySelectorAll(".lang button").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang===lang ? "true" : "false"));
  // the photo keeps its height when the language changes (French text is longer and would shrink it on phones)
  render(); ffSync(); cdKey = null; tick(); seasonProgress(); if (document.getElementById("page-cue") && !fitW) fitHero(true);
  if (ttOpenIdx === "sub") fillSub(); else if (typeof ttOpenIdx === "string" && ttOpenIdx.startsWith("car:")) fillCar(ttOpenIdx.slice(4)); else if (ttOpenIdx !== null) fillTT(ttOpenIdx);
  if (ttOpenIdx !== null) requestAnimationFrame(updateCue);
}
document.querySelectorAll(".lang button").forEach(b => b.addEventListener("click", () => {
  try { localStorage.setItem("lang", b.dataset.lang); } catch(e){}
  applyLang(b.dataset.lang);
}));
applyLang(LANG);
setInterval(tick, 1000); setInterval(seasonProgress, 60000);
setTimeout(focusHash, 300); window.addEventListener("hashchange", focusHash);
// Indice « More races » : visible à l'ouverture, s'estompe en défilant
function pageCue(){
  const cue = document.getElementById("page-cue"), list = document.getElementById("list");
  const listTop = list.getBoundingClientRect().top;
  const scrollable = document.documentElement.scrollHeight > window.innerHeight + 40;
  const cd = document.getElementById("cd"), room = cd ? window.innerHeight - cd.getBoundingClientRect().bottom : 999;
  if (!scrollable || listTop < window.innerHeight * 0.55 || room < (cue.offsetHeight || 32) + 12) { cue.style.setProperty("--pc", 0); }
  else { const k = Math.max(0, Math.min(1, 1 - window.scrollY / 140)); cue.style.setProperty("--pc", k.toFixed(3)); }
}
// Ajuste la hauteur de la photo pour que la prochaine course tienne pile au-dessus de l'indice « More races »
var fitW = 0;
function fitHero(force){
  // the photo block has one fixed shape (the same as the editor's previews); only the scroll hint needs placing
  const hero = document.querySelector(".hero"); if (!hero) return;
  if (!force && window.innerWidth === fitW) return;
  fitW = window.innerWidth;
  hero.style.minHeight = "";
  pageCue();
}
window.addEventListener("resize", () => fitHero(false));
window.addEventListener("load", () => fitHero(true));
if (document.fonts) document.fonts.ready.then(() => fitHero(true));
fitHero(true);
window.addEventListener("scroll", pageCue, {passive:true});
// "Made with whatsthelink": a small pill that shows while a fan scrolls past the photo, fades when they stop,
// and stays away near the end of the page (the sign-off is there) and for the page's owner (Edit my page sits there)
(function(){
  const pill = document.getElementById("wtl-pill"); if (!pill || document.documentElement.classList.contains("embed")) return;
  let t = 0;
  const hide = () => pill.classList.remove("on");
  window.addEventListener("scroll", () => {
    const hero = document.querySelector(".hero"), end = document.querySelector(".wtl-end");
    const past = hero && hero.getBoundingClientRect().bottom < 0;
    const nearEnd = end && end.getBoundingClientRect().top < window.innerHeight + 40;
    if (!past || nearEnd || document.getElementById("rx-gotoedit") || document.body.classList.contains("rx-on")) { hide(); return; }
    pill.classList.add("on"); clearTimeout(t); t = setTimeout(hide, 2200);
  }, {passive:true});
})();
window.addEventListener("resize", pageCue);
pageCue();
// after a save in the editor (the data was refilled in place): draw the page again, keeping the scroll position
window.__fanRerender = () => {
  const y = window.scrollY;
  rnxDecorate(RNX); buildI18n();
  if (filter !== "all" && !RNX.series.some(s => s.slug === filter)) filter = "all";
  applyLang(LANG);
  window.scrollTo(0, y);
};
})();

/* language menu */
(function(){
  var b=document.getElementById("lang-b"), m=document.getElementById("lang-menu"); if(!b||!m) return;
  function open(on){ m.hidden=!on; b.setAttribute("aria-expanded",String(on)); if(on){ var s=m.querySelector('[aria-pressed="true"]')||m.querySelector("button"); s&&s.focus(); } }
  b.addEventListener("click",function(e){ e.stopPropagation(); open(m.hidden); });
  m.querySelectorAll("button").forEach(function(x){ x.addEventListener("click",function(){ open(false); b.focus(); }); });
  document.addEventListener("click",function(e){ if(!m.hidden&&!e.target.closest(".lang-m")) open(false); });
  document.addEventListener("keydown",function(e){ if(m.hidden) return; if(e.key==="Escape"){ open(false); b.focus(); } else if(e.key==="ArrowDown"||e.key==="ArrowUp"){ e.preventDefault(); var l=[].slice.call(m.querySelectorAll("button")), i=l.indexOf(document.activeElement); l[(i+(e.key==="ArrowDown"?1:l.length-1))%l.length].focus(); } });
})();

