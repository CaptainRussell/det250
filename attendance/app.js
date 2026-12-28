/* Storm HQ (Det 250): Attendance (Captain Russell, 10 Dec 2026).

   PT (Mon, Wed) and LLAB (Tue, Thu) attendance by flight. Each cadet is Present, Excused or
   Unexcused at each event. Only cadre, the WG/CC and WG/CD (any flight), SQ/CCs (their squadron's
   flights), FLT/CCs and FTOs (their own flight) mark; every POC cadet (AS 300, AS 400, a seated
   Graybeard) and the WG/GMCA see every flight, read only (Captain Russell, 11 Dec 2026). Nobody marks themselves. Every mark keeps who made it and
   when. Any excusal needs cadre approval: cadets ask, cadre approve or deny. Every cadet sees their own record.
   Cadre Flight Mentors (mentors in data/roster.js) have no attendance requirement.

   Sign in with the Storm HQ profile (name and PIN, shared/profile.js). The records are a private
   Google Sheet ("Storm HQ Attendance") behind tools/storm-spaces/Attendance.gs, which lives in the
   same Apps Script project (and /exec address) as the profiles. ?local=1 runs the page on a
   pretend back end in localStorage d250-att-local-v1, with the same rules, for testing. */
(function(){
"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const P = window.D250Profile, R = window.D250_ROSTER || {}, PEOPLE = R.people || {}, SEATS = R.seats || [];
P.root = "../"; if (window.D250SignIn) D250SignIn.root = "../";
const LOCAL = P.local, LOCAL_KEY = "d250-att-local-v1";
const FLIGHTS = Object.keys(R.flights || {}), FN = R.flightNames || {};
/* flights whose member lists are not final yet (pending in data/roster.js) */
const PENDING = (R.pending && R.pending.flights) || [];
const flightLabel = f => f === "all" ? "All cadets" : f === "none" ? "No flight" : flightName(f) + " Flight" + (PENDING.includes(f) ? " · Roster pending" : "");
const flightName = f => f === "all" ? "All" : f === "none" ? "No flight" : (FN[f] || ({afl:"Alpha", bfl:"Bravo", cfl:"Charlie", dfl:"Delta"})[f] || f);
const CLS = {AS100:"AS 100", AS200:"AS 200", AS250:"AS 250", AS300:"AS 300", AS400:"AS 400", AS500:"AS 500", Graybeard:"Graybeard"};
const ORDER = ["AS400", "Graybeard", "AS300", "AS500", "AS250", "AS200", "AS100"];
const POC = c => c === "AS300" || c === "AS400" || c === "Graybeard";
/* Row groups in one flight: its trainees are BC (Alpha, Bravo) or BCL (Echo, Foxtrot), the rest POC; the All roster says GMC and POC (Captain Russell, 22 Dec 2026). */
const inFlightList = k => ui.flight !== "all" && ((R.flights || {})[ui.flight] || []).includes(k);
const isPoc = k => POC(PEOPLE[k][2]) && !inFlightList(k);
const grpOf = k => isPoc(k) ? "POC" : /^bcl-/.test(ui.flight) ? "BCL" : /^bc-/.test(ui.flight) ? "BC" : "GMC";
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dParts = d => { const p = d.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); };
const dShort = d => { const t = dParts(d); return `${DOW[t.getDay()]} ${t.getDate()} ${MON[t.getMonth()]}`; };
const today = (() => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; })();
const LABEL = {P:"Present", E:"Excused", U:"Unexcused"};
/* Why a cadet was Unexcused (Captain Russell, 11 Dec 2026). A mark travels as "U:Late"; Other can carry a short note, "U:Other: note". */
const WHY = ["Late", "Absent", "Sent home", "Other"];

/* ---------- the roster: who is in which flight ---------- */
function members(f){
  const list = [...((R.flights || {})[f] || []), ...((R.flightsPoc || {})[f] || [])];
  SEATS.forEach(s => { if (!s.cadre && s.poc && s.poc[0] && (s.id === f || s.parent === f) && !list.includes(s.poc[0])) list.push(s.poc[0]); });
  return list.filter(k => PEOPLE[k] && inTracker(k));
}
/* Graybeards are leaving, so they are not tracked (Captain Russell, 11 Dec 2026), unless they hold a cadet seat (WG/CC Kingery). */
function inTracker(k){ const p = PEOPLE[k]; return p && p[2] !== "Cadre" && (p[2] !== "Graybeard" || SEATS.some(s => !s.cadre && s.poc && s.poc[0] === k)); }
const FLIGHT_OF = {};
FLIGHTS.forEach(f => members(f).forEach(k => FLIGHT_OF[k] = f));
/* An event can be for one squadron only: "BCL" (Echo, Foxtrot and their squadron and flight staff) or "BC" (Alpha, Bravo).
   It shows and counts only for those cadets (Captain Russell, 28 Dec 2026), and cadre set it on the event. */
const forFlight = (e, f) => !e.only || String(f || "").startsWith(e.only.toLowerCase() + "-");
const forCadet = (e, k) => forFlight(e, FLIGHT_OF[k]);
const forTab = e => ui.flight === "all" || forFlight(e, ui.flight);
const onlyTxt = e => e.only ? ` · ${e.only} only` : "";
const forSelect = (id, v) => `<select id="${id}" aria-label="Who it is for">${[["", "Everyone"], ["BCL", "BCL only"], ["BC", "BC only"]].map(([x, n]) => `<option value="${x}"${x === v ? " selected" : ""}>${n}</option>`).join("")}</select>`;
const cadets = () => Object.keys(PEOPLE).filter(inTracker);
const noFlight = () => cadets().filter(k => !FLIGHT_OF[k]);
/* All: every cadet this profile can mark, on one roster (Captain Russell, 11 Dec 2026). */
const allOf = () => [...new Set([...S.me.flights.flatMap(members), ...(S.me.cadre ? noFlight() : [])])];
const listOf = f => (f === "all" ? allOf() : f === "none" ? noFlight() : members(f)).sort((a, b) => (f === ui.flight && f !== "none" ? isPoc(b) - isPoc(a) : 0) || byCls(a, b));
function byCls(a, b){ const A = PEOPLE[a], B = PEOPLE[b]; return ORDER.indexOf(A[2]) - ORDER.indexOf(B[2]) || A[0].localeCompare(B[0]) || A[1].localeCompare(B[1]); }
const seatOf = k => SEATS.find(s => !s.cadre && s.poc && s.poc[0] === k);
const nameOf = k => PEOPLE[k] ? P.pName(k) : k;
const shortName = k => { const p = PEOPLE[k]; return p ? `${p[0]}, ${p[1]}` : k; };
/* Semester grid name: condensed rank and last name, e.g. C/Capt Bienfang; a shared last name adds the first initial,
   e.g. C/4C Z. Johnson (Captain Russell, 11 Dec 2026).
   Twins with the same initial (Zariah and Zion Johnson) get the whole first name. */
const LASTS = {}, INITS = {}; Object.keys(PEOPLE).forEach(k => { const p = PEOPLE[k]; if (p[2] === "Cadre") return;
  LASTS[p[0]] = (LASTS[p[0]] || 0) + 1; const i = p[0] + "|" + (p[1] || "")[0]; INITS[i] = (INITS[i] || 0) + 1; });
const gridName = k => { const p = PEOPLE[k]; if (!p) return k; const r = P.cadetRank ? P.cadetRank(k) : "";
  const f = LASTS[p[0]] > 1 && p[1] ? (INITS[p[0] + "|" + p[1][0]] > 1 ? p[1] : p[1][0] + ".") + " " : "";
  return `${r ? r + " " : ""}${f}${p[0]}`; };
const sub = k => { const p = PEOPLE[k], s = seatOf(k); return [CLS[p[2]] || p[2], s ? s.des : "", ui.flight === "all" ? (FLIGHT_OF[k] ? flightName(FLIGHT_OF[k]) : "No flight") : ""].filter(Boolean).join(" · "); };

/* ---------- the pretend back end (?local=1), same rules as Attendance.gs ---------- */
const SEED = {plan:[["2027-01-19", "Inprocessing (BCL LLAB)", "BCL"], ["2027-02-18", "Communication Skills GLP", "BCL"], ["2027-04-08", "LLAB", "", true],
  ["2027-04-10", "LRCs and TCCC", "BCL"], ["2027-04-15", "FDE III", "BCL"], ["2027-05-06", "Bag Drag", "BCL"]],
  from:"2027-01-21", to:"2027-05-07", skip:[["2027-03-15", "2027-03-19"]], days:{1:"PT", 2:"LLAB", 3:"PT", 4:"LLAB"}};
function seedEvents(){
  const list = SEED.plan.map(([d, title, only, off]) => ({id:d + "-LLAB", date:d, kind:"LLAB", title, off:!!off, only})); let t = dParts(SEED.from); const end = dParts(SEED.to);
  while (t <= end){
    const d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`, k = SEED.days[t.getDay()];
    if (k && !SEED.skip.some(s => d >= s[0] && d <= s[1]) && !list.some(e => e.id === d + "-" + k)) list.push({id:d + "-" + k, date:d, kind:k, title:k, off:false, only:""});
    t.setDate(t.getDate() + 1);
  }
  return list.sort((a, b) => a.date < b.date ? -1 : 1);
}
function localDb(){ try{ return JSON.parse(localStorage.getItem(LOCAL_KEY)) || null; }catch(_){ return null; } }
function localApi(q){
  const db = localDb() || {events:seedEvents(), marks:{}, excusals:[]};
  const save = () => localStorage.setItem(LOCAL_KEY, JSON.stringify(db));
  const k = String(q.session || "").split(".")[1], p = PEOPLE[k];
  if (!p) return {ok:false, auth:true, error:"Sign in to Storm HQ with your name and PIN."};
  const cadre = p[2] === "Cadre", mine = SEATS.filter(s => !s.cadre && s.poc && s.poc[0] === k), wing = mine.some(s => s.id === "wgcc" || s.id === "wgcd");
  const viewer = (POC(p[2]) && inTracker(k)) || mine.some(s => s.id === "gmca");   // every POC and the GMCA see every flight
  const lead = cadre || wing ? FLIGHTS.slice() : FLIGHTS.filter(f => mine.some(s => s.id === f || s.parent === f || (SEATS.find(x => x.id === f) || {}).parent === s.id));
  const seen = cadre || viewer ? FLIGHTS.slice() : lead;
  const me = {key:k, cadre, wing, flights:seen, mark:lead};
  const sees = new Set([k, ...seen.flatMap(members), ...(cadre ? cadets() : [])]);
  const ev = Object.fromEntries(db.events.map(e => [e.id, e])), now = new Date().toISOString().slice(0, 16).replace("T", " ");
  const fail = error => ({ok:false, error});
  if (q.action === "att-load"){
    const marks = {};
    const by = {};
    for (const [e, m] of Object.entries(db.marks)) for (const [c, s] of Object.entries(m)) if (sees.has(c) && s){ (marks[e] = marks[e] || {})[c] = s; const b = ((db.by || {})[e] || {})[c]; if (b) (by[e] = by[e] || {})[c] = b; }
    return {ok:true, events:db.events, marks, by, excusals:db.excusals.filter(x => x.status !== "Deleted" && (sees.has(x.who) || x.by === k)), me};
  }
  if (q.action === "att-mark"){
    const e = ev[q.event]; if (!e) return fail("That event is not on the schedule."); if (e.off) return fail("That event was cancelled.");
    if (!cadre && !lead.length) return fail("Only cadre, the WG/CC and WG/CD, SQ/CCs, FLT/CCs and FTOs take attendance.");
    let saved = 0, skipped = 0;
    for (const [c, s] of Object.entries(q.marks || {})){
      if (!PEOPLE[c] || PEOPLE[c][2] === "Cadre" || !/^([PE]|U(:(Late|Absent|Sent home|Other(: .{1,60})?))?)?$/.test(s)) continue;
      const appr = db.excusals.some(x => x.who === c && x.status === "Approved" && x.events.includes(e.id));
      if (c === k || !forCadet(e, c) || (!cadre && (!lead.includes(FLIGHT_OF[c]) || s === "E" || appr))){ skipped++; continue; }   // nobody marks themselves
      (db.marks[e.id] = db.marks[e.id] || {})[c] = s; db.by = db.by || {}; (db.by[e.id] = db.by[e.id] || {})[c] = s ? [k, now] : null; saved++;
    }
    save(); return {ok:true, saved, skipped};
  }
  if (q.action === "att-excuse"){
    const who = q.who || k;
    if (!PEOPLE[who] || PEOPLE[who][2] === "Cadre") return fail("Pick a cadet.");
    if (who !== k && !cadre && !lead.includes(FLIGHT_OF[who])) return fail("You can ask only for yourself or a cadet in your flight.");
    const ids = (q.events || []).filter(id => ev[id] && !ev[id].off && forCadet(ev[id], who));
    if (!ids.length) return fail("Pick at least one PT or LLAB.");
    if (String(q.reason || "").trim().length < 4) return fail("Say why in a few words.");
    const x = {id:"X" + Date.now().toString(36).toUpperCase(), who, events:ids, reason:String(q.reason).trim().slice(0, 500), by:k, at:now,
      status:cadre ? "Approved" : "Pending", decidedBy:cadre ? P.pName(k) : "", decidedAt:cadre ? now : "", note:""};
    db.excusals.push(x);
    if (cadre) ids.forEach(e => { (db.marks[e] = db.marks[e] || {})[who] = "E"; db.by = db.by || {}; (db.by[e] = db.by[e] || {})[who] = [k, now]; });
    save(); return {ok:true, id:x.id, status:x.status};
  }
  if (q.action === "att-decide"){
    if (!cadre) return fail("Only cadre approve excusals.");
    const x = db.excusals.find(x => x.id === q.id); if (!x) return fail("That request is gone.");
    const was = x.status; x.status = q.status; x.decidedBy = P.pName(k); x.decidedAt = now; x.note = String(q.note || "").slice(0, 300);
    if (q.status === "Approved") x.events.forEach(e => { (db.marks[e] = db.marks[e] || {})[x.who] = "E"; db.by = db.by || {}; (db.by[e] = db.by[e] || {})[x.who] = [k, now]; });
    else if (was === "Approved") x.events.forEach(e => { if ((db.marks[e] || {})[x.who] === "E") db.marks[e][x.who] = ""; });
    save(); return {ok:true};
  }
  if (q.action === "att-withdraw"){
    const x = db.excusals.find(x => x.id === q.id); if (!x) return fail("That request is gone.");
    if (x.who !== k && x.by !== k && !cadre) return fail("That request is not yours.");
    if (x.status !== "Pending") return fail("Only a pending request can be withdrawn.");
    x.status = "Withdrawn"; save(); return {ok:true};
  }
  if (q.action === "att-delete"){
    const x = db.excusals.find(x => x.id === q.id); if (!x) return fail("That request is gone.");
    if (x.who !== k && x.by !== k && !cadre) return fail("That request is not yours.");
    if (x.status !== "Denied" && x.status !== "Withdrawn") return fail("Only a denied or withdrawn request can be deleted.");
    x.status = "Deleted"; save(); return {ok:true};
  }
  if (q.action === "att-event"){
    if (!cadre) return fail("Only cadre change the schedule.");
    const id = q.date + "-" + q.kind, e = ev[id];
    if (e){ e.off = !!q.cancel; if (q.only !== undefined) e.only = q.only; } else if (!q.cancel){ db.events.push({id, date:q.date, kind:q.kind, title:q.kind, off:false, only:q.only || ""}); db.events.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.kind < b.kind ? -1 : 1); }
    save(); return {ok:true};
  }
  return fail("Unknown action.");
}
async function call(body){
  body.session = (P.get() || {}).session;
  if (LOCAL){ await new Promise(r => setTimeout(r, 200)); return localApi(body); }
  const r = await fetch(P.url, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(body)});
  return r.json();
}

/* ---------- state ---------- */
const UI_KEY = "d250-attendance-v1";
let S = null, ui = Object.assign({view:"", flight:"", ev:"", sort:"az", who:"", back:""}, (() => { try{ return JSON.parse(sessionStorage.getItem(UI_KEY)) || {}; }catch(_){ return {}; } })());
const keepUi = () => { try{ sessionStorage.setItem(UI_KEY, JSON.stringify(ui)); }catch(_){} };
const status = t => { $("#status").textContent = t || ""; };
const isStaff = () => S.me.cadre || S.me.flights.length > 0;
/* Every cadet whose record this profile may open (Captain Russell, 11 Dec 2026: pick one cadet to see their record). */
const seenAll = () => [...new Set([...S.me.flights.flatMap(members), ...(S.me.cadre ? noFlight() : [])])];
function openCadet(k){ flush(); if (ui.view !== "cadet") ui.back = ui.view; ui.who = k; ui.view = "cadet"; draw(); scrollTo(0, 0); }
/* Marking is only for cadre, WG/CC, WG/CD, SQ/CC, FLT/CC and FTO seats; every POC and the GMCA only look (Captain Russell, 11 Dec 2026). */
const marker = () => S.me.cadre || S.me.mark.length > 0;
const canMark = k => S.me.cadre || S.me.mark.includes(FLIGHT_OF[k]);
const myFlights = () => { const f = [...S.me.flights, ...(S.me.cadre ? ["none"] : [])]; return f.length > 1 ? [...f, "all"] : f; };
const liveEvents = () => S.events.filter(e => !e.off);
const rawMark = (e, k) => (S.marks[e] || {})[k] || "";
const mark = (e, k) => rawMark(e, k).charAt(0);
const whyOf = (e, k) => rawMark(e, k).slice(2);
/* Who made a mark and when (Captain Russell, 11 Dec 2026: accountability). by = [marker key or name, "yyyy-MM-dd HH:mm"]. */
const byOf = (e, k) => (S.by[e] || {})[k] || null;
const byName = b => !b ? "" : PEOPLE[b[0]] ? gridName(b[0]) : String(b[0]);
const byTxt = (e, k) => { const b = byOf(e, k); if (!b) return ""; const t = String(b[1] || ""), d = t.slice(0, 10);
  return `marked by ${byName(b)}${d ? ", " + dShort(d) + " " + t.slice(11, 16).replace(":", "") : ""}`; };
/* Other with a note shows just the note (Captain Russell, 11 Dec 2026: "Other: " took room). */
const whyShow = w => w.startsWith("Other: ") ? w.slice(7) : w;
const markTxt = (e, k) => { const s = mark(e, k), w = whyOf(e, k); return s ? LABEL[s] + (w ? " (" + whyShow(w) + ")" : "") : ""; };
const pendingFor = (k, e) => S.excusals.some(x => x.who === k && x.status === "Pending" && x.events.includes(e));
const approvedFor = (k, e) => S.excusals.some(x => x.who === k && x.status === "Approved" && x.events.includes(e));
/* SPMT % over every scheduled event of the semester, not just the ones marked so far (Captain Russell, 11 Dec 2026):
   only an Unexcused counts against you, so missing the first of 20 PT sessions shows 95%. 80% is the minimum to pass;
   yellow when 2 more misses or fewer would drop below it, red once below. */
function rates(k){
  const o = {PT:{t:0, u:0}, LLAB:{t:0, u:0}};
  liveEvents().forEach(e => { const c = o[e.kind]; if (!c || !forCadet(e, k)) return; c.t++; if (mark(e.id, k) === "U") c.u++; });
  const one = c => { if (!c.t) return {v:null, t:0, u:0, left:0, lvl:""};
    const allow = Math.floor(c.t * 0.2 + 1e-9), left = allow - c.u;   // misses still allowed while staying at 80% or more
    return {v:(c.t - c.u) / c.t, t:c.t, u:c.u, left, lvl:left < 0 ? "bad" : left <= 1 ? "warn" : ""}; };
  return {PT:one(o.PT), LLAB:one(o.LLAB)};
}
const lvlCls = x => x.lvl ? " " + x.lvl : "";
const leftTxt = x => x.v == null ? "No events yet" : x.left < 0 ? `${x.u} missed of ${x.t}: below the 80% minimum` : `${x.u} missed of ${x.t} · ${x.left} more allowed`;
const pct = v => v == null ? "–" : Math.round(v * 100) + "%";
function defaultEvent(){
  const live = liveEvents().filter(forTab), past = live.filter(e => e.date <= today);
  return (past[past.length - 1] || live[0] || {}).id || "";
}

async function load(quiet){
  if (!quiet) status("Loading…");
  try{
    const r = await call({action:"att-load"});
    if (!r.ok){ if (r.auth){ P.signOut(); return start(); } status(r.error || "Couldn't load."); return; }
    S = r; S.by = r.by || {}; S.me.mark = S.me.mark || S.me.flights; status("");
    const views = isStaff() ? ["take", "grid", "x", ...(S.me.cadre ? [] : ["me"])] : ["me"];
    if (!views.includes(ui.view) && !(ui.view === "cadet" && seenAll().includes(ui.who))) ui.view = views[0];
    /* A new tab opens on your own flight on today's SPMT (Captain Russell, 11 Dec 2026), else the first flight you mark. */
    if (!myFlights().includes(ui.flight)){ const own = FLIGHT_OF[S.me.key], f = myFlights();
      ui.flight = f.includes(own) ? own : S.me.mark.find(x => f.includes(x)) || f[0] || ""; }
    if (!S.events.some(e => e.id === ui.ev)) ui.ev = defaultEvent();
    draw();
  }catch(_){ status("Couldn't reach the attendance sheet. Check your connection and reload."); }
}

/* ---------- drawing ---------- */
function draw(){
  keepUi();
  const staff = isStaff(), pend = S.excusals.filter(x => x.status === "Pending" && (S.me.cadre || x.who === S.me.key || x.by === S.me.key)).length;
  const take = marker() ? ["take", "Take attendance"] : ["take", "By event"];
  const views = staff ? [take, ["grid", "Semester"], ["x", "Excusals"], ...(S.me.cadre ? [] : [["me", "My record"]])] : [["me", "My record"]];
  $("#views").innerHTML = views.length > 1 ? views.map(([v, n]) => `<button type="button" data-view="${v}" aria-pressed="${ui.view === v}">${n}${v === "x" && pend ? `<span class="n">${pend}</span>` : ""}</button>`).join("") : "";
  $("#views").hidden = views.length < 2;
  const fl = myFlights(), showFl = staff && (ui.view === "take" || ui.view === "grid") && fl.length > 1;
  $("#flights").innerHTML = showFl ? fl.map(f => `<button type="button" data-flight="${f}" aria-pressed="${ui.flight === f}">${esc(flightName(f))}${PENDING.includes(f) ? `<span class="pend">Pending</span>` : ""}</button>`).join("") : "";
  $("#flights").hidden = !showFl;
  if (ui.view === "cadet") $("#views").querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === ui.back)));
  ({take:drawTake, grid:drawGrid, x:drawExcusals, me:() => drawMe(S.me.key), cadet:drawCadet})[ui.view]();
}
const face = (k, px) => P.face(k, px || 30);

function drawTake(){
  const e = S.events.find(x => x.id === ui.ev);
  if (!e){ $("#view").innerHTML = `<div class="card empty">No PT or LLAB on the schedule yet.</div>`; return; }
  const mineEv = forTab(e), list = mineEv ? listOf(ui.flight).filter(k => forCadet(e, k)) : [], i = S.events.indexOf(e);
  const prev = S.events.slice(0, i).reverse().find(x => forTab(x) && (!x.off || S.me.cadre)), next = S.events.slice(i + 1).find(x => forTab(x) && (!x.off || S.me.cadre));
  const t = {P:0, E:0, U:0, "":0}; list.forEach(k => t[mark(e.id, k)]++);
  const viewOnly = !list.some(canMark);
  const head = `<div class="evbar">
      <button class="btn arrow" type="button" data-go="${prev ? prev.id : ""}" ${prev ? "" : "disabled"} aria-label="Previous event">‹</button>
      <div class="evname"><b>${esc(dShort(e.date))} · ${esc(e.kind)}${esc(onlyTxt(e))}</b><span>${esc(flightLabel(ui.flight))}${e.date === today ? " · Today" : e.date > today ? " · Upcoming" : ""}${viewOnly && list.length ? " · View only" : ""}</span></div>
      <button class="btn arrow" type="button" data-go="${next ? next.id : ""}" ${next ? "" : "disabled"} aria-label="Next event">›</button>
      ${e.off || !mineEv ? "" : `<div class="tally">${["P", "U", "E"].map(s => `<span class="chip" style="--c:var(--st-${s.toLowerCase()})"><i></i>${t[s]} ${LABEL[s]}</span>`).join("")}<span class="chip">${t[""]} not marked</span></div>`}
      <div class="acts">${S.me.cadre ? `${e.off || e.only === undefined ? "" : forSelect("evFor", e.only)}<button class="btn" type="button" id="cancelEv">${e.off ? "Restore this event" : "Cancel this event"}</button>` : ""}</div>
    </div>`;
  if (e.off){ $("#view").innerHTML = `<div class="card">${head}<div class="off"><b>No ${esc(e.kind)} this day</b><span class="muted">Cadre cancelled it, so it doesn't count.</span></div></div>`; return wireTake(e, list); }
  if (!mineEv){ $("#view").innerHTML = `<div class="card">${head}<div class="off"><b>${esc(e.only)} only</b><span class="muted">${esc(flightName(ui.flight))} has no ${esc(e.kind)} this day, so it doesn't count for them.</span></div></div>`; return wireTake(e, list); }
  let html = "", grp = "";
  list.forEach(k => {
    const g = flightName(ui.flight) && ui.flight !== "none" ? grpOf(k) : CLS[PEOPLE[k][2]];
    if (g !== grp){ grp = g; html += `<div class="grp">${esc(g)}</div>`; }
    const s = mark(e.id, k), appr = approvedFor(k, e.id), pend = pendingFor(k, e.id), lockE = !S.me.cadre, self = k === S.me.key, ro = !canMark(k);
    html += `<div class="row"><span class="who">${face(k)}<span class="nm"><button type="button" class="open" data-who="${k}" title="Open ${esc(nameOf(k))}'s record">${esc(nameOf(k))}</button><small>${esc(sub(k))}${pend ? ' · <span class="tag">Excusal pending</span>' : appr ? ' · <span class="tag">Excused by cadre</span>' : ""}<span class="why" data-why="${k}">${s === "U" ? whyTag(e.id, k) : ""}</span><span class="by" data-by="${k}">${byTag(e.id, k)}</span></small></span></span>
      <span class="pick" role="group" aria-label="${esc(nameOf(k))}">${["P", "U", "E"].map(x => `<button type="button" data-k="${k}" data-s="${x}" aria-pressed="${s === x}" title="${self ? "You can't mark yourself" : ro ? LABEL[x] + ": view only" : (x === "U" ? "Unexcused: pick why" : LABEL[x]) + (x === "E" && lockE ? ": cadre approve excusals" : "")}" ${self || ro || (x === "E" && lockE) || (appr && !S.me.cadre) ? "disabled" : ""}>${x}</button>`).join("")}</span></div>`;
  });
  $("#view").innerHTML = `<div class="card">${head}<div class="rows">${html || `<div class="empty" style="grid-column:1/-1">No cadets in this flight yet. The flight roster comes from the 250th Cadet Wing org chart.</div>`}</div></div>
    <div class="legend"><span><i style="--c:var(--st-p)"></i>Present</span><span><i style="--c:var(--st-u)"></i>Unexcused</span><span><i style="--c:var(--st-e)"></i>Excused (cadre approve every excusal)</span>${viewOnly ? `<span>View only: cadre, the WG/CC and WG/CD, SQ/CCs, FLT/CCs and FTOs take attendance.</span>` : `<span>U asks why: Late, Absent, Sent home or Other.</span><span>Tap a picked P or E again to clear it.</span>`}</div>`;
  wireTake(e, list);
}
function byTag(ev, k){ const b = byOf(ev, k); return b && mark(ev, k) ? ` · <span class="mk" title="${esc(byTxt(ev, k))}">by ${esc(byName(b))}</span>` : ""; }
function whyTag(ev, k){ const w = whyOf(ev, k); return ` · <span class="tag u"${w ? ` title="${esc(whyShow(w))}"` : ""}>${w ? esc(whyShow(w)) : "Why? not picked"}</span>`; }
/* The Unexcused reasons pop out over the row, so nothing on the page moves (no layout shift rule). */
function whyPop(btn, ev, k, done, clear){
  let pop = $("#whyPop"); if (pop) pop.remove();
  pop = document.createElement("div"); pop.id = "whyPop"; pop.className = "whypop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Why unexcused");
  const cur = whyOf(ev, k), note = cur.startsWith("Other: ") ? cur.slice(7) : "";
  pop.innerHTML = `<b>Why unexcused?</b><div class="opts">${WHY.map(w => `<button type="button" data-w="${w}" aria-pressed="${cur === w || (w === "Other" && cur.startsWith("Other"))}">${w}</button>`).join("")}</div>
    <div class="oth" ${cur.startsWith("Other") ? "" : "hidden"}><input id="whyNote" maxlength="60" placeholder="Short note (optional)" value="${esc(note)}"><button type="button" class="btn primary" id="whyOk">Save</button></div>
    <button type="button" class="clr" id="whyClr">Clear the mark</button>`;
  document.body.appendChild(pop);
  const r = btn.getBoundingClientRect(), w = pop.offsetWidth;
  pop.style.left = Math.max(8, Math.min(window.scrollX + r.right - w, window.scrollX + document.documentElement.clientWidth - w - 8)) + "px";
  pop.style.top = (window.scrollY + r.bottom + 6) + "px";
  const close = () => { pop.remove(); document.removeEventListener("pointerdown", away, true); document.removeEventListener("keydown", esc_, true); };
  const away = e => { if (!pop.contains(e.target)) close(); };
  const esc_ = e => { if (e.key === "Escape") close(); };
  setTimeout(() => { document.addEventListener("pointerdown", away, true); document.addEventListener("keydown", esc_, true); });
  pop.querySelectorAll("[data-w]").forEach(b => b.onclick = () => {
    if (b.dataset.w === "Other"){ pop.querySelectorAll("[data-w]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); pop.querySelector(".oth").hidden = false; $("#whyNote").focus(); return; }
    done(b.dataset.w); close();
  });
  const ok = () => { const n = $("#whyNote").value.trim().replace(/\s+/g, " ").slice(0, 60); done(n ? "Other: " + n : "Other"); close(); };
  $("#whyClr").onclick = () => { clear(); close(); };
  $("#whyOk").onclick = ok; $("#whyNote").onkeydown = e => { if (e.key === "Enter") ok(); };
  (pop.querySelector('[aria-pressed="true"]') || pop.querySelector("[data-w]")).focus();
}
let queue = {}, qTimer = 0, qEvent = "";
function queueMark(ev, k, s){
  if (qEvent && qEvent !== ev) flush();
  qEvent = ev; queue[k] = s; (S.marks[ev] = S.marks[ev] || {})[k] = s;
  const t = new Date(), at = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
  (S.by[ev] = S.by[ev] || {})[k] = s ? [S.me.key, at] : null;
  status("Saving…"); clearTimeout(qTimer); qTimer = setTimeout(flush, 450);
}
async function flush(){
  clearTimeout(qTimer);
  const marks = queue, event = qEvent; queue = {}; qEvent = "";
  if (!Object.keys(marks).length) return;
  try{
    const r = await call({action:"att-mark", event, marks});
    if (!r.ok){ status(r.error || "Not saved."); return load(true); }
    status(r.skipped ? `Saved. ${r.skipped} left as they were (cadre only).` : "Saved");
    if (r.skipped) load(true);
  }catch(_){ status("Not saved: no connection. Try again."); }
}
function wireTake(e, list){
  $("#view").querySelectorAll("[data-go]").forEach(b => b.onclick = () => { if (b.dataset.go){ flush(); ui.ev = b.dataset.go; draw(); } });
  $("#view").querySelectorAll(".pick button").forEach(b => b.onclick = () => {
    const k = b.dataset.k, on = b.getAttribute("aria-pressed") === "true", tag = $("#view").querySelector(`[data-why="${k}"]`);
    const set = v => { queueMark(e.id, k, v); const s = v.charAt(0);
      b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.s === s)));
      if (tag) tag.innerHTML = s === "U" ? whyTag(e.id, k) : "";
      const bt = $("#view").querySelector(`[data-by="${k}"]`); if (bt) bt.innerHTML = byTag(e.id, k); tally(e, list); };
    if (b.dataset.s === "U"){ if (!on) set("U"); whyPop(b, e.id, k, w => set("U:" + w), () => set("")); return; }   // a second tap on U changes the reason; Clear the mark takes it off
    set(on ? "" : b.dataset.s);
  });
  /* No Mark the rest Present: each cadet is marked one at a time (Captain Russell, 11 Dec 2026). */
  const wf = $("#evFor");
  if (wf) wf.onchange = async () => {
    wf.disabled = true; await flush(); status("Saving…");
    const r = await call({action:"att-event", date:e.date, kind:e.kind, cancel:false, only:wf.value});
    if (!r.ok){ status(r.error); wf.disabled = false; } else { status("Saved"); load(true); }
  };
  const c = $("#cancelEv");
  if (c) c.onclick = async () => {
    c.disabled = true; status("Saving…");
    const r = await call({action:"att-event", date:e.date, kind:e.kind, cancel:!e.off});
    if (!r.ok) status(r.error); else { status("Saved"); load(true); }
  };
}
function tally(e, list){
  const t = {P:0, E:0, U:0, "":0}; list.forEach(k => t[mark(e.id, k)]++);
  const chips = $("#view").querySelectorAll(".tally .chip");
  ["P", "U", "E"].forEach((s, i) => { if (chips[i]) chips[i].lastChild.textContent = `${t[s]} ${LABEL[s]}`; });
  if (chips[3]) chips[3].textContent = `${t[""]} not marked`;
}

const SORTS = [["az", "POC, GMC by name"], ["low", "Lowest attendance"]];
function drawGrid(){
  /* Semester grid: POC then GMC (BC or BCL in one flight), each by last name (Captain Russell, 11 Dec 2026). */
  /* Sort (Captain Russell, 11 Dec 2026): POC then GMC by last name, or Lowest attendance (cadets of concern): each cadet's
     lower of LLAB % and PT % first, then the other %, then last name. */
  const isP = k => isPoc(k) ? 0 : 1, byLast = (a, b) => PEOPLE[a][0].localeCompare(PEOPLE[b][0]) || PEOPLE[a][1].localeCompare(PEOPLE[b][1]);
  const srt = SORTS.some(x => x[0] === ui.sort) ? ui.sort : "az", R8 = {};
  const pv = (k, kind) => { const x = (R8[k] = R8[k] || rates(k))[kind]; return x.v == null ? 2 : x.v; };
  const lo = k => Math.min(pv(k, "LLAB"), pv(k, "PT")), hi = k => Math.max(pv(k, "LLAB"), pv(k, "PT"));
  const list = listOf(ui.flight).sort(srt === "az" ? (a, b) => (ui.flight !== "none" ? isP(a) - isP(b) : 0) || byLast(a, b)
    : (a, b) => lo(a) - lo(b) || hi(a) - hi(b) || byLast(a, b)), evs = liveEvents().filter(forTab);
  let month = "";
  const heads = evs.map(e => { const m = e.date.slice(0, 7), cut = m !== month; month = m;
    return `<th class="${e.kind === "LLAB" ? "llab" : ""}${cut ? " cut" : ""}" title="${esc(dShort(e.date))} ${e.kind}${esc(onlyTxt(e))}"><span class="k">${e.kind === "LLAB" ? "LLAB" : "PT"}</span>${dParts(e.date).getDate()}${cut ? `<span class="k">${MON[dParts(e.date).getMonth()]}</span>` : ""}</th>`; }).join("");
  month = "";
  const cuts = evs.map(e => { const m = e.date.slice(0, 7), c = m !== month; month = m; return c; });
  let grp = "";
  const rows = list.map(k => { const r = rates(k);
    const g = srt === "az" && ui.flight !== "none" ? grpOf(k) : "";
    const sep = g && g !== grp ? `<tr class="sep"><td class="nm">${g}</td><td colspan="${evs.length + 2}"></td></tr>` : ""; grp = g;
    return `${sep}<tr><td class="nm"><button type="button" class="who" data-who="${k}" title="Open ${esc(nameOf(k))}'s record">${face(k, 24)}<span class="gn">${esc(gridName(k))}</span>${ui.flight === "all" ? `<small class="fl">${esc(FLIGHT_OF[k] ? flightName(FLIGHT_OF[k]) : "None")}</small>` : ""}</button></td><td class="pc${lvlCls(r.LLAB)}" title="${esc(leftTxt(r.LLAB))}">${pct(r.LLAB.v)}</td><td class="pc${lvlCls(r.PT)}" title="${esc(leftTxt(r.PT))}">${pct(r.PT.v)}</td>${evs.map((e, i) => {
      if (!forCadet(e, k)) return `<td class="c na${cuts[i] ? " cut" : ""}" title="${esc(shortName(k))}: ${esc(dShort(e.date))} ${e.kind} is ${esc(e.only)} only"></td>`;
      const s = mark(e.id, k), q = !s && pendingFor(k, e.id);
      return `<td class="c${cuts[i] ? " cut" : ""}"><button type="button" data-open="${e.id}" title="${esc(shortName(k))}: ${esc(dShort(e.date))} ${e.kind}${s ? ", " + markTxt(e.id, k) + (byOf(e.id, k) ? ", " + byTxt(e.id, k) : "") : q ? ", excusal pending" : ""}"><span class="${s || (q ? "Q" : "")}">${s || (q ? "?" : "")}</span></button></td>`; }).join("")}</tr>`; }).join("");
  const off = S.events.filter(e => e.off);
  $("#view").innerHTML = `<div class="card"><div class="sortbar"><b>Sort</b><div class="seg" role="group" aria-label="Sort">${SORTS.map(([v, n]) => `<button type="button" data-sort="${v}" aria-pressed="${srt === v}">${v === "az" ? `POC, ${/^bcl-/.test(ui.flight) ? "BCL" : /^bc-/.test(ui.flight) ? "BC" : "GMC"} by name` : n}</button>`).join("")}</div>${S.me.cadre && list.length ? `<button class="btn primary" type="button" id="printPdf" title="A fixed copy of ${ui.flight === "all" ? "every flight" : esc(flightLabel(ui.flight).split(" · ")[0])}: pick Save as PDF as the printer">Print ${ui.flight === "all" ? "all flights" : esc(flightName(ui.flight))} to PDF</button>` : ""}</div><div class="gridwrap"><table class="g"><thead><tr><th class="nm">${esc(flightLabel(ui.flight))} · ${list.length}</th><th>LLAB</th><th>PT</th>${heads}</tr></thead><tbody>${rows || `<tr><td class="nm" colspan="3">No cadets in this flight yet.</td></tr>`}</tbody></table></div>
    ${S.me.cadre ? `<div class="sched"><b>Schedule</b><input type="date" id="addD" aria-label="Date"><select id="addK" aria-label="PT or LLAB"><option>PT</option><option>LLAB</option></select>${S.events.some(e => e.only !== undefined) ? forSelect("addFor", "") : ""}<button class="btn" type="button" id="addEv">Add event</button>
      ${off.length ? `<span class="muted">Cancelled:</span>${off.map(e => `<button class="btn" type="button" data-restore="${e.id}">${esc(dShort(e.date))} ${e.kind} · Restore</button>`).join("")}` : ""}</div>` : ""}</div>
    <div class="legend"><span><i style="--c:var(--st-p)"></i>P Present</span><span><i style="--c:var(--st-u)"></i>U Unexcused</span><span><i style="--c:var(--st-e)"></i>E Excused</span><span>? Excusal pending</span>${evs.some(e => !list.every(k => forCadet(e, k))) ? `<span><i style="--c:var(--d250-line-strong)"></i>Not scheduled for that cadet</span>` : ""}<span>Percentages are over every PT or LLAB scheduled for that cadet this semester; only Unexcused counts against. <span class="pcw">Yellow</span>: 2 misses or fewer from dropping below 80%. <span class="pcb">Red</span>: below 80%. Tap a cell to open that event, or a name to open that cadet's record.</span></div>`;
  $("#view").querySelectorAll("[data-open]").forEach(b => b.onclick = () => { ui.ev = b.dataset.open; ui.view = "take"; draw(); });
  $("#view").querySelectorAll("[data-sort]").forEach(b => b.onclick = () => { ui.sort = b.dataset.sort; draw(); });
  const pr = $("#printPdf"); if (pr) pr.onclick = () => printRecord(pr);
  const add = $("#addEv");
  if (add) add.onclick = async () => {
    const d = $("#addD").value; if (!d) return status("Pick a date first.");
    status("Saving…"); const r = await call({action:"att-event", date:d, kind:$("#addK").value, cancel:false, only:$("#addFor") ? $("#addFor").value : undefined});
    if (!r.ok) status(r.error); else { status("Saved"); load(true); }
  };
  $("#view").querySelectorAll("[data-restore]").forEach(b => b.onclick = async () => {
    const e = S.events.find(x => x.id === b.dataset.restore); status("Saving…");
    const r = await call({action:"att-event", date:e.date, kind:e.kind, cancel:false});
    if (!r.ok) status(r.error); else { status("Saved"); load(true); }
  });
}

function xItem(x){
  const can = S.me.cadre && x.status === "Pending", undo = S.me.cadre && (x.status === "Approved" || x.status === "Denied");
  const mineX = x.who === S.me.key || x.by === S.me.key;
  const delOk = (S.me.cadre || mineX) && (x.status === "Denied" || x.status === "Withdrawn");   // Captain Russell, 11 Dec 2026
  const evs = x.events.map(id => S.events.find(e => e.id === id)).filter(Boolean);
  return `<div class="x" data-x="${esc(x.id)}">${face(x.who, 40)}<div class="body">
      <div class="t">${esc(nameOf(x.who))} <span class="st ${esc(x.status)}">${esc(x.status)}</span></div>
      <div class="ev">${evs.map(e => `<span>${esc(dShort(e.date))} · ${esc(e.kind)}</span>`).join("")}</div>
      <p class="why">${esc(x.reason)}</p>
      <div class="meta">Asked ${esc(x.at)}${x.by && x.by !== x.who ? " by " + esc(nameOf(x.by)) : ""}${x.decidedBy ? ` · ${esc(x.status)} by ${esc(x.decidedBy)} ${esc(x.decidedAt)}` : ""}${x.note ? ` · “${esc(x.note)}”` : ""}</div>
      ${can ? `<div class="acts"><input type="text" maxlength="300" placeholder="Note (optional)" aria-label="Note"><button class="btn primary" type="button" data-dec="Approved">Approve</button><button class="btn" type="button" data-dec="Denied">Deny</button></div>`
        : (undo || delOk) ? `<div class="acts">${undo ? `<button class="btn" type="button" data-dec="${x.status === "Approved" ? "Denied" : "Approved"}">Change to ${x.status === "Approved" ? "Denied" : "Approved"}</button>` : ""}${delOk ? `<button class="btn" type="button" data-del="1">Delete</button>` : ""}</div>`
        : x.status === "Pending" && mineX ? `<div class="acts"><button class="btn" type="button" data-wd="1">Withdraw</button></div>` : ""}
    </div></div>`;
}
function xList(list, empty){
  const ord = {Pending:0, Approved:1, Denied:2, Withdrawn:3};
  list = list.slice().sort((a, b) => ord[a.status] - ord[b.status] || (a.at < b.at ? 1 : -1));
  return list.length ? list.map(xItem).join("") : `<div class="empty">${esc(empty)}</div>`;
}
function xForm(self){
  const who = typeof self === "string" ? [self] : self ? [S.me.key] : S.me.cadre ? cadets().sort(byCls) : [...new Set([S.me.key, ...S.me.mark.flatMap(members)])].filter(k => PEOPLE[k] && PEOPLE[k][2] !== "Cadre").sort(byCls);
  const from = (() => { const t = dParts(today); t.setDate(t.getDate() - 14); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; })();
  const first = who.includes(S.me.key) ? S.me.key : who[0];   // the cadet the form opens on
  const evs = liveEvents().filter(e => e.date >= from && who.some(k => forCadet(e, k)));
  let mo = "";
  const chips = evs.map(e => { const m = MON[dParts(e.date).getMonth()], h = m !== mo ? `<span class="mo">${m}</span>` : ""; mo = m;
    return h + `<button type="button" data-ev="${e.id}" aria-pressed="false"${forCadet(e, first) ? "" : " hidden"}>${esc(dShort(e.date).replace(/ \w+$/, ""))} ${e.kind}</button>`; }).join("");
  return `<div class="card form"><h2>Ask for an excusal</h2>
    ${who.length > 1 ? `<label for="xWho">Cadet</label><select id="xWho">${who.map(k => `<option value="${k}"${k === S.me.key ? " selected" : ""}>${esc(shortName(k))}${k === S.me.key ? " (you)" : ""}</option>`).join("")}</select>` : ""}
    <label>PT and LLAB</label><div class="evpick" id="xEv">${chips || '<span class="muted">No events left this semester.</span>'}</div>
    <label for="xWhy">Reason</label><textarea id="xWhy" maxlength="500" placeholder="For example: a class conflict, a medical appointment, a university trip."></textarea>
    ${who.length === 1 && who[0] !== S.me.key ? `<p class="muted" style="margin:0 0 4px">For ${esc(nameOf(who[0]))}</p>` : ""}<button class="btn primary go" type="button" id="xSend" data-who="${who.length === 1 ? who[0] : ""}">${S.me.cadre ? "Excuse" : "Send to cadre"}</button><div class="msg" id="xMsg" role="status"></div>
    <p class="muted" style="font-size:13px;margin:8px 0 0">${S.me.cadre ? "An excusal you enter is approved at once." : "Cadre approve or deny every excusal. Until then it shows as pending."}</p></div>`;
}
function wireX(){
  $("#view").querySelectorAll("#xEv [data-ev]").forEach(b => b.onclick = () => b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")));
  const pickWho = $("#xWho");   // only the events the picked cadet has
  if (pickWho) pickWho.onchange = () => $("#view").querySelectorAll("#xEv [data-ev]").forEach(b => {
    b.hidden = !forCadet(S.events.find(e => e.id === b.dataset.ev), pickWho.value); if (b.hidden) b.setAttribute("aria-pressed", "false"); });
  const send = $("#xSend");
  if (send) send.onclick = async () => {
    const events = [...$("#view").querySelectorAll('#xEv [aria-pressed="true"]')].map(b => b.dataset.ev), msg = $("#xMsg");
    const who = $("#xWho") ? $("#xWho").value : $("#xSend").dataset.who || S.me.key, reason = $("#xWhy").value.trim();
    msg.className = "msg"; msg.textContent = "";
    if (!events.length){ msg.className = "msg bad"; msg.textContent = "Pick at least one PT or LLAB."; return; }
    if (reason.length < 4){ msg.className = "msg bad"; msg.textContent = "Say why in a few words."; return; }
    send.disabled = true; msg.textContent = "Sending…";
    try{
      const r = await call({action:"att-excuse", who, events, reason});
      if (!r.ok){ msg.className = "msg bad"; msg.textContent = r.error; send.disabled = false; return; }
      await load(true); const m = $("#xMsg"); if (m){ m.className = "msg good"; m.textContent = r.status === "Approved" ? "Excused." : "Sent. Cadre will approve or deny it."; }
    }catch(_){ msg.className = "msg bad"; msg.textContent = "No connection. Try again."; send.disabled = false; }
  };
  $("#view").querySelectorAll("[data-dec]").forEach(b => b.onclick = async () => {
    const x = b.closest("[data-x]"), note = x.querySelector("input"); b.disabled = true; status("Saving…");
    const r = await call({action:"att-decide", id:x.dataset.x, status:b.dataset.dec, note:note ? note.value : ""});
    if (!r.ok) status(r.error); else { status("Saved"); load(true); }
  });
  $("#view").querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
    if (!b.dataset.sure){ b.dataset.sure = "1"; b.textContent = "Press again to delete"; setTimeout(() => { if (b.isConnected){ delete b.dataset.sure; b.textContent = "Delete"; } }, 4000); return; }
    const x = b.closest("[data-x]"); b.disabled = true; status("Deleting…");
    const r = await call({action:"att-delete", id:x.dataset.x});
    if (!r.ok) status(r.error); else { status("Deleted"); load(true); }
  });
  $("#view").querySelectorAll("[data-wd]").forEach(b => b.onclick = async () => {
    const x = b.closest("[data-x]"); b.disabled = true; status("Saving…");
    const r = await call({action:"att-withdraw", id:x.dataset.x});
    if (!r.ok) status(r.error); else { status("Saved"); load(true); }
  });
}
function drawExcusals(){
  const list = S.excusals;
  $("#view").innerHTML = `<div class="xs"><div class="card xlist">${xList(list, S.me.cadre ? "No excusal requests yet." : "No excusal requests for your flight yet.")}</div>${xForm(false)}</div>`;
  wireX();
}
function drawMe(k, head){
  const self = k === S.me.key, r = rates(k), live = liveEvents().filter(e => forCadet(e, k)), mine = S.excusals.filter(x => x.who === k);
  const pend = mine.filter(x => x.status === "Pending").length;
  const strip = live.map(e => { const s = mark(e.id, k), q = !s && pendingFor(k, e.id);
    return `<div class="d ${s} ${e.kind === "LLAB" ? "L" : ""} ${e.date > today ? "fut" : ""}" title="${esc(dShort(e.date))} ${e.kind}${s ? ": " + markTxt(e.id, k) + (byOf(e.id, k) ? ", " + byTxt(e.id, k) : "") : q ? ": excusal pending" : ""}">${esc(dShort(e.date).replace(/^\w+ /, ""))}<br>${e.kind}<b>${s || (q ? "?" : "")}</b></div>`; }).join("");
  const fl = FLIGHT_OF[k];
  const ask = self ? xForm(true) : S.me.cadre || canMark(k) ? xForm(k) : "";
  $("#view").innerHTML = `${head || ""}<div class="mine">
      <div class="card tile"><div class="k">LLAB</div><div class="v${lvlCls(r.LLAB)}">${pct(r.LLAB.v)}</div><div class="s">${esc(leftTxt(r.LLAB))}</div></div>
      <div class="card tile"><div class="k">PT</div><div class="v${lvlCls(r.PT)}">${pct(r.PT.v)}</div><div class="s">${esc(leftTxt(r.PT))}</div></div>
      <div class="card tile"><div class="k">Flight</div><div class="v" style="font-size:24px;line-height:1.5">${fl ? esc(flightName(fl)) : "Not assigned yet"}</div><div class="s">${pend ? pend + " excusal" + (pend > 1 ? "s" : "") + " pending" : "No excusals pending"}</div></div>
    </div>
    <div class="card"><div class="strip">${strip || '<span class="muted">No events on the schedule yet.</span>'}</div></div>
    <div class="legend"><span><i style="--c:var(--st-p)"></i>Present</span><span><i style="--c:var(--st-u)"></i>Unexcused</span><span><i style="--c:var(--st-e)"></i>Excused</span><span>? Excusal pending</span><span>Gold edge = LLAB</span></div>
    <h2 style="margin:22px 2px 10px">${self ? "My excusals" : "Excusals"}</h2>
    <div class="xs${ask ? "" : " one"}"><div class="card xlist">${xList(mine, self ? "You haven't asked for any excusals." : "No excusal requests for this cadet.")}</div>${ask}</div>`;
  wireX();
}

/* One cadet's record, opened by tapping a name (Captain Russell, 11 Dec 2026). */
function drawCadet(){
  const k = ui.who, all = seenAll().sort((a, b) => PEOPLE[a][0].localeCompare(PEOPLE[b][0]) || PEOPLE[a][1].localeCompare(PEOPLE[b][1]));
  const head = `<div class="card cadethead"><button class="btn" type="button" id="cBack">‹ Back</button>${face(k, 48)}
    <div class="nm"><b>${esc(nameOf(k))}</b><small>${esc([CLS[PEOPLE[k][2]] || PEOPLE[k][2], (seatOf(k) || {}).des, FLIGHT_OF[k] ? flightName(FLIGHT_OF[k]) + " Flight" : "No flight"].filter(Boolean).join(" · "))}</small></div>
    <label class="pickc"><span>Cadet</span><select id="cPick" aria-label="Open another cadet's record">${all.map(x => `<option value="${x}"${x === k ? " selected" : ""}>${esc(shortName(x))}</option>`).join("")}</select></label></div>`;
  drawMe(k, head);
  $("#cBack").onclick = () => { ui.view = ui.back || "grid"; draw(); };
  $("#cPick").onchange = e => openCadet(e.target.value);
}

/* ---------- Print to PDF (Captain Russell, 22 Dec 2026) ----------
   A fixed copy of the semester for inspections, cadre only, from the Semester view: the flight on screen, or every flight
   from the All tab. It reads the Sheet again first, so the copy is never older than the record. Pages: the summary (every
   cadet's LLAB and PT counts and percentages against 80%), each flight's LLAB and PT marks by date, then every Unexcused
   and every excusal (no reasons: some are medical). It lists the cadets on the roster today, so print before the roster moves to the next semester. */
const STAMP = () => { const t = new Date(); return `${t.getDate()} ${MON[t.getMonth()]} ${t.getFullYear()}, ${String(t.getHours()).padStart(2, "0")}${String(t.getMinutes()).padStart(2, "0")}`; };
const dLong = d => `${dShort(d)} ${d.slice(0, 4)}`;
function recordHtml(scope){
  const inScope = e => scope === "all" || forFlight(e, scope), evs = liveEvents().filter(inScope), off = S.events.filter(e => e.off && inScope(e)), last = evs.length ? evs[evs.length - 1].date : "";
  const term = last ? `${+last.slice(5, 7) <= 6 ? "Spring" : "Fall"} ${last.slice(0, 4)}` : R.term || "";
  const byLast = (a, b) => PEOPLE[a][0].localeCompare(PEOPLE[b][0]) || PEOPLE[a][1].localeCompare(PEOPLE[b][1]);
  const groups = (scope === "all" ? [...FLIGHTS, "none"] : [scope]).map(f => [f, (f === "none" ? noFlight() : members(f)).sort(byLast)]).filter(g => g[1].length);
  const people = groups.flatMap(g => g[1]).sort(byLast), inIt = new Set(people), flightTxt = f => f === "none" ? "No flight" : flightName(f) + " Flight";
  const KINDS = ["LLAB", "PT"], KN = {LLAB:"Leadership Laboratory (LLAB)", PT:"Physical Training (PT)"};
  const evK = Object.fromEntries(KINDS.map(x => [x, evs.filter(e => e.kind === x)]));
  const count = (k, kind) => { const c = {P:0, E:0, U:0, "":0}; evK[kind].forEach(e => { if (forCadet(e, k)) c[mark(e.id, k)]++; }); return c; };
  const ahead = evs.filter(e => e.date > today).length;
  const open = evs.filter(e => e.date <= today).reduce((n, e) => n + people.filter(k => forCadet(e, k) && !mark(e.id, k)).length, 0);
  const pend = S.excusals.filter(x => x.status === "Pending" && inIt.has(x.who)).length;
  const todo = [ahead ? `${ahead} event${ahead > 1 ? "s" : ""} still to come` : "", open ? `${open} blank mark${open > 1 ? "s" : ""} on past events` : "", pend ? `${pend} excusal${pend > 1 ? "s" : ""} waiting on cadre` : ""].filter(Boolean);
  const some = evs.filter(e => e.only);   // events for one squadron: the number scheduled differs by cadet
  const sched = x => [...new Set(people.map(k => evK[x].filter(e => forCadet(e, k)).length))].sort((a, b) => a - b).join(" or ") || evK[x].length;
  const title = `${term} LLAB and PT Attendance Record`;
  const nums = (k, kind) => { const c = count(k, kind), r = rates(k)[kind], bad = r.lvl === "bad";
    return `<td class="cut">${c.P}</td><td>${c.E}</td><td${c.U ? ' class="u"' : ""}>${c.U}</td><td>${c[""]}</td><td class="pc${bad ? " bad" : ""}">${pct(r.v)}</td><td${bad ? ' class="bad"' : ""}>${r.v == null ? "–" : bad ? "Below" : "Met"}</td>`; };
  const cls = k => CLS[PEOPLE[k][2]] || PEOPLE[k][2];
  const sum = `<section><h1>${esc(title)}</h1>
    <p class="sub">AFROTC Detachment 250, Iowa State University · ${scope === "all" ? "All flights" : esc(flightTxt(scope))} · ${people.length} cadets · ${evK.LLAB.length} LLAB and ${evK.PT.length} PT${evs.length ? ` · ${esc(dLong(evs[0].date))} to ${esc(dLong(last))}` : ""}</p>
    <p class="sub">Printed ${esc(STAMP())} by ${esc(nameOf(S.me.key))} from the Storm HQ Attendance record.</p>
    ${todo.length ? `<p class="todo"><b>Not final:</b> ${esc(todo.join(", "))}.</p>` : ""}
    <p class="note">P = Present, E = Excused, U = Unexcused, Blank = not marked. Each percentage is the share of the semester's scheduled LLAB or PT that was not an Unexcused absence. Excused and blank marks do not count against a cadet. The minimum is 80% in LLAB and 80% in PT.${off.length ? ` Cancelled and not counted: ${esc(off.map(e => `${dShort(e.date)} ${e.kind}`).join(", "))}.` : ""}${some.length ? ` For one squadron and counted only for its cadets: ${esc(some.map(e => `${dShort(e.date)} ${e.kind} (${e.only})`).join(", "))}.` : ""}</p>
    <table class="sum"><thead><tr><th rowspan="2" class="l">Cadet</th><th rowspan="2" class="l">Class</th><th rowspan="2" class="l">Flight</th>${KINDS.map(x => `<th colspan="6" class="cut">${x} (${sched(x)} scheduled)</th>`).join("")}</tr>
      <tr>${KINDS.map(() => `<th class="cut">P</th><th>E</th><th>U</th><th>Blank</th><th>%</th><th>80% min</th>`).join("")}</tr></thead>
      <tbody>${people.map(k => `<tr><td class="l">${esc(nameOf(k))}</td><td class="l">${esc(cls(k))}</td><td class="l">${esc(FLIGHT_OF[k] ? flightName(FLIGHT_OF[k]) : "None")}</td>${KINDS.map(x => nums(k, x)).join("")}</tr>`).join("")}</tbody></table></section>`;
  const grid = (f, list, kind) => { const es = evK[kind].filter(e => forFlight(e, f)); if (!es.length) return "";
    const months = []; es.forEach(e => { const m = MON[dParts(e.date).getMonth()], l = months[months.length - 1]; if (l && l[0] === m) l[1]++; else months.push([m, 1]); });
    const cut = es.map((e, i) => !i || es[i - 1].date.slice(0, 7) !== e.date.slice(0, 7) ? "cut" : "");
    return `<section><h2>${esc(flightTxt(f))} · ${esc(KN[kind])}</h2><table class="marks"><thead><tr><th rowspan="2" class="l nm">Cadet</th>${months.map(m => `<th colspan="${m[1]}" class="cut">${m[0]}</th>`).join("")}<th rowspan="2" class="cut pcx">${kind} %</th></tr>
      <tr>${es.map((e, i) => `<th class="${cut[i]}">${DOW[dParts(e.date).getDay()].slice(0, 2)}<br>${dParts(e.date).getDate()}</th>`).join("")}</tr></thead>
      <tbody>${list.map(k => { const r = rates(k)[kind]; return `<tr><td class="l nm">${esc(nameOf(k))}</td>${es.map((e, i) => { const s = mark(e.id, k); return `<td class="${[cut[i], s.toLowerCase()].filter(Boolean).join(" ")}">${s}</td>`; }).join("")}<td class="cut pc${r.lvl === "bad" ? " bad" : ""}">${pct(r.v)}</td></tr>`; }).join("")}</tbody></table></section>`; };
  const un = evs.flatMap(e => people.filter(k => mark(e.id, k) === "U").map(k => [e, k]));
  const xs = S.excusals.filter(x => inIt.has(x.who) && x.status !== "Withdrawn").sort((a, b) => byLast(a.who, b.who) || (a.at < b.at ? -1 : 1));
  const when = s => { s = String(s || ""); return s ? `${dShort(s.slice(0, 10))} ${s.slice(11, 16).replace(":", "")}` : ""; };
  const detail = `<section><h2>Unexcused absences (${un.length})</h2>${un.length ? `<table class="list"><thead><tr><th>Date</th><th>Event</th><th>Cadet</th><th>Why</th><th>Marked by</th></tr></thead><tbody>${un.map(([e, k]) => { const b = byOf(e.id, k);
      return `<tr><td>${esc(dShort(e.date))}</td><td>${e.kind}</td><td>${esc(nameOf(k))}</td><td>${esc(whyShow(whyOf(e.id, k)) || "Not given")}</td><td>${esc(b ? [byName(b), when(b[1])].filter(Boolean).join(", ") : "")}</td></tr>`; }).join("")}</tbody></table>` : `<p>None.</p>`}</section>
    <section><h2>Excusals (${xs.length})</h2>${xs.length ? `<p>Reasons stay in the live record because some are medical.</p>` : ""}${xs.length ? `<table class="list"><thead><tr><th>Cadet</th><th>PT and LLAB</th><th>Asked</th><th>Decision</th></tr></thead><tbody>${xs.map(x => `<tr><td>${esc(nameOf(x.who))}</td><td>${x.events.map(id => S.events.find(e => e.id === id)).filter(Boolean).map(e => `<span class="nb">${esc(dShort(e.date))} ${e.kind}</span>`).join(", ")}</td><td>${esc(when(x.at))}</td><td>${esc(x.status)}${x.decidedBy ? ` by ${esc(x.decidedBy)}, ${esc(when(x.decidedAt))}` : ""}</td></tr>`).join("")}</tbody></table>` : `<p>None.</p>`}</section>`;
  return {title, html:sum + groups.map(([f, list]) => KINDS.map(x => grid(f, list, x)).join("")).join("") + detail};
}
async function printRecord(btn){
  btn.disabled = true; status("Getting the latest record…");
  const scope = ui.flight;
  try{
    await flush();
    const r = await call({action:"att-load"});
    if (!r.ok){ status(r.error || "Couldn't load the record, so nothing was printed."); return; }
    S = Object.assign(r, {by:r.by || {}}); S.me.mark = S.me.mark || S.me.flights;
  }catch(_){ status("No connection, so nothing was printed. Try again."); return; }
  finally{ btn.disabled = false; }
  status("");
  const rec = recordHtml(scope), was = document.title, box = document.createElement("div");
  box.id = "record"; box.innerHTML = rec.html; document.body.appendChild(box);
  document.documentElement.classList.add("printrec");
  document.title = `${rec.title}${scope === "all" ? "" : " - " + flightName(scope)}`;   // the PDF's file name
  addEventListener("afterprint", () => { box.remove(); document.documentElement.classList.remove("printrec"); document.title = was; }, {once:true});
  window.print();
}

/* ---------- start ---------- */
document.addEventListener("click", e => {
  const v = e.target.closest("[data-view]"), f = e.target.closest("[data-flight]"), w = e.target.closest("[data-who]");
  if (w && S && PEOPLE[w.dataset.who]) return openCadet(w.dataset.who);
  if (v){ flush(); ui.view = v.dataset.view; draw(); }
  if (f){ flush(); ui.flight = f.dataset.flight; draw(); }
});
addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S && !Object.keys(queue).length) load(true); });
function start(){
  const prof = P.get();
  if (!prof){
    $("#lock").hidden = false; $("#app").hidden = true;
    P.mount($("#signin"), {onDone(){ setTimeout(() => location.reload(), 250); }});
    return;
  }
  $("#lock").hidden = true; $("#app").hidden = false; load();
}
start();
})();
