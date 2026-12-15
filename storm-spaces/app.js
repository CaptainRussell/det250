/* Storm Spaces (Storm HQ, Det 250; Captain Russell, Dec 2026, asked for by the cadet A6/DT).
   Reservations for the AFROTC Classroom (Armory 141) and the Cadet Conference Room
   (Armory 101), plus open hours for the Uniform Room (Armory 69) and Flight Simulator Room (see ROOMS), live for everyone: the bookings sit in a private Google Sheet behind
   the Apps Script in tools/storm-spaces/Code.gs, which locks while it saves, so two
   people can never hold the same time.

   SPACES_URL is that script's /exec address. Empty = "not open yet".
   ?local=1 runs on a pretend back end in this browser (localStorage d250-spaces-local-v1,
   no password), for testing the page; add &cadre=1 to test as cadre.

   Sign in: the cadet or cadre password (hub sign-in, or the lock card here). The page
   sends the script only a SHA-256 fingerprint of it ("storm-spaces|" + password), never
   the password. Cadre also send the fingerprints of both passwords once per tab
   ("setup"), which sets the script up the first time and keeps the cadet one current
   after a password change.

   Views (Captain Russell, 9 Dec 2026): Day (both rooms; rooms as rows and hours across
   on wide screens, like the ISU Library room grid; rooms as columns on phones) and Week
   (one room, Mon to Fri). 30 minute slots from 0600 to 2200. A booking can be cancelled
   by the account that made it, on any device (Captain Russell, 10 Dec 2026), or by cadre.
   Repeat (Captain Russell, 9 Dec 2026, for weekly battle rhythm items): Doesn't repeat,
   or Pick days until a date (one day picked = every week; Captain Russell, 10 Dec 2026). No semester options (Captain
   Russell, 10 Dec 2026: confusing, and one more thing to update each semester). One request books every date; if some are taken the page lists
   them and offers to book the open ones. A repeat shares a series id, so it can be
   cancelled from one date on, and Upcoming Bookings shows it as one row.
   Change time (Captain Russell, 15 Dec 2026): whoever can cancel a booking can also change its
   date, start, end and what it's for (Change time / Change hours in its details); a series
   date changes alone or with every later date. Same checks and bumps as a new booking.
   Priority (Captain Russell, 9 Dec 2026): Gray cadre reserved (cadre only; classes are
   Gray too), Purple high (WG/CC, WG/CD, WG/IG, WG/COS, WG/GMCA, A6/DT), Blue medium (POC), Green low (GMC), White
   not AFROTC. The booker picks it (it starts from who they are). A booking can bump
   lower priority bookings; the page lists them and asks before it does.
   Attendees: picked from the same roster search; the script sends the host and every
   attendee an Outlook invite (emails live only in the private Emails.gs in Apps Script).
   Drag: on the Week view, press on an open slot and drag down to pick the whole time
   (mouse or pen); a tap still opens one hour.
   State in localStorage d250-spaces-v1: view, room, me, owner. */
(function(){
"use strict";
const SPACES_URL = "https://script.google.com/macros/s/AKfycbwkDrEohIm1xtL7oYONKSoN5p-LQaDz2IaD99OQkjFVof66edOZp4C-IJ6yvvKwKbAW5A/exec";
const QS = new URLSearchParams(location.search);
const LOCAL = QS.get("local") === "1";
/* Two kinds of room. Reserve: the Classroom and Conference Room, booked by time with
   priorities. Open hours (Captain Russell, 12 Dec 2026, from C/Marschang): the Uniform Room
   and the Flight Simulator Room, where whoever runs the room posts when it is open for
   walk-ins, so cadets stop digging through announcements. No priority, no bumping, no
   invites; anyone signed in can post, their face shows on the hours, and the poster or
   cadre can take them down. eg: the "What it's for" example (Captain Russell, 10 Dec 2026). */
const ROOMS = [
  {id:"141", name:"AFROTC Classroom", short:"Classroom", loc:"Armory 141", eg:"A-Staff Meeting"},
  {id:"101", name:"Cadet Conference Room", short:"Conference Room", loc:"Armory 101", eg:"Cadet ACA"},
  {id:"69", name:"Uniform Room", short:"Uniform Room", loc:"Armory 69", hours:true, eg:"Uniform issue and turn-in"},
  {id:"sim", name:"Flight Simulator Room", short:"Flight Sim", loc:"", hours:true, eg:"Walk-in sim time"}
];
const isHours = id => !!(ROOMS.find(r => r.id === id) || {}).hours;
const roomLoc = id => (ROOMS.find(r => r.id === id) || {}).loc || "";
const roomFull = id => roomName(id) + (roomLoc(id) ? ", " + roomLoc(id) : "");
const OPEN = 360, CLOSE = 1320, STEP = 30, N = (CLOSE - OPEN) / STEP;
const POLL = 30000, MAX_REPEAT = 60;
const DOW = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const MON = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wide = matchMedia("(min-width: 760px)");

/* ---------- dates (plain YYYY-MM-DD, worked in UTC so no time zone shifts) ---------- */
const parse = d => { const p = d.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); };
const fmt = t => t.toISOString().slice(0, 10);
const add = (d, n) => { const t = parse(d); t.setUTCDate(t.getUTCDate() + n); return fmt(t); };
const dow = d => parse(d).getUTCDay();
const sunday = d => add(d, -dow(d));
const monthStart = d => d.slice(0, 8) + "01";
const addMonths = (d, n) => { const t = parse(d); return fmt(new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + n, 1))); };
function todayStr(){ const n = new Date(); return n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0") + "-" + String(n.getDate()).padStart(2, "0"); }
function nowMin(){ const n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
const hhmm = m => String(Math.floor(m / 60)).padStart(2, "0") + String(m % 60).padStart(2, "0");
const longDate = d => { const t = parse(d); return DOW[t.getUTCDay()] + ", " + MON[t.getUTCMonth()] + " " + t.getUTCDate() + ", " + t.getUTCFullYear(); };
const shortDate = d => { const t = parse(d); return DOW[t.getUTCDay()].slice(0, 3) + " " + t.getUTCDate() + " " + MON[t.getUTCMonth()].slice(0, 3); };
const roomName = id => (ROOMS.find(r => r.id === id) || {}).name || "";

/* ---------- people: the one Storm HQ roster (data/roster.js), with org chart faces ---------- */
const PEOPLE = (window.D250_ROSTER && window.D250_ROSTER.people) || {};
const RING = {AS100:"r100", AS200:"r200", AS250:"r250", AS300:"r300", AS400:"r400", AS500:"r500", Graybeard:"rgb", Cadre:"rcadre"};
const CLASS_ORDER = ["Cadre","AS400","Graybeard","AS300","AS500","AS250","AS200","AS100"];
const CLASS_LABEL = {AS100:"AS 100", AS200:"AS 200", AS250:"AS 250", AS300:"AS 300", AS400:"AS 400", AS500:"AS 500", Graybeard:"Graybeard", Cadre:"Cadre"};
const CADRE_RANK = {CacicJohn:"Lt Col", MatthewsJordan:"Maj", RussellScott:"Capt", OrrTy:"Capt", CabralMatthew:"TSgt", MooreGabrielle:"SSgt"};
const pName = k => { const p = PEOPLE[k]; if (!p) return ""; if (!p[1]) return "Ms. " + p[0];
  return (CADRE_RANK[k] ? CADRE_RANK[k] + " " : "") + p[1] + " " + p[0]; };   // a booking keeps this name
const BY_NAME = {}; Object.keys(PEOPLE).forEach(k => { BY_NAME[pName(k).toLowerCase()] = k; });
const keyOf = name => BY_NAME[String(name || "").trim().toLowerCase()] || "";
function face(k, size, name){
  const p = PEOPLE[k], nm = p ? pName(k) : String(name || "");
  const ini = nm.split(/\s+/).filter(Boolean).map(w => w[0]).filter(c => /[A-Za-z]/.test(c)).slice(-2).join("").toUpperCase() || "?";
  return `<span class="face ${p ? RING[p[2]] || "" : ""}" style="--sz:${size || 28}px" aria-hidden="true"><b>${esc(ini)}</b>${p ? `<img src="../org-chart/photos/${esc(k)}.jpg" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}</span>`;
}
/* Who teaches each AFAS class in Room 141 (Captain Russell, 9 Dec 2026), matched on the class title. */
const CLASS_INFO = {
  "1420": {who:["MatthewsJordan","CabralMatthew"], group:"AS 100 Freshman Class"},
  "2520": {who:["CacicJohn"], group:"AS 200 Sophomore Class"},
  "3420": {who:["RussellScott"], group:"AS 300 Junior Class"},
  "4420": {who:["OrrTy"], group:"AS 400 Senior Class"}
};
const classInfo = t => { const m = String(t || "").match(/\b(\d{4})\b/); return m && CLASS_INFO[m[1]] || null; };
const faces = (ks, size) => `<span class="faces">${ks.map(k => face(k, size)).join("")}</span>`;

/* ---------- priority ---------- */
const LEVELS = [
  {id:"cadre",  name:"Cadre",      color:"Gray",   who:"Reserved, cadre only"},
  {id:"high",   name:"High",       color:"Purple", who:"Command team, A6/DT"},
  {id:"medium", name:"Medium",     color:"Blue",   who:"POC"},
  {id:"low",    name:"Low",        color:"Green",  who:"GMC"},
  {id:"none",   name:"Non-AFROTC", color:"White",  who:"Not AFROTC related"}
];
const RANK = {none:0, low:1, medium:2, high:3, cadre:4, cls:5, open:9};   // open hours: never bumped, never bump
const lv = b => RANK[b && b.level] != null ? b.level : "medium";   // bookings from before priorities count as medium
const lvInfo = id => LEVELS.find(l => l.id === id) || LEVELS[2];
const WING_SEATS = ["wgcc","wgcd","wgcos","wgig","gmca","a6"];
const WING = new Set(((window.D250_ROSTER && window.D250_ROSTER.seats) || []).filter(x => WING_SEATS.includes(x.id) && x.poc && x.poc[0]).map(x => x.poc[0]));
const isCadre = k => !!PEOPLE[k] && PEOPLE[k][2] === "Cadre";
function defaultLevel(k){
  if (ME && k === ME.key) return tier();
  const c = PEOPLE[k] ? PEOPLE[k][2] : "";
  if (c === "Cadre") return "cadre";
  if (WING.has(k)) return "high";
  if (c === "AS300" || c === "AS400" || c === "Graybeard") return "medium";
  return c ? "low" : "medium";
}

/* ---------- saved state ---------- */
const SKEY = "d250-spaces-v1";
const S = (() => { try{ return JSON.parse(localStorage.getItem(SKEY)) || {}; }catch(_){ return {}; } })();
if (!S.owner){ const a = new Uint8Array(16); crypto.getRandomValues(a); S.owner = Array.from(a, b => b.toString(16).padStart(2, "0")).join(""); }
S.view = "month";   // always open on this month (Captain Russell, 10 Dec 2026; it opened on the week before)
if (ROOMS.some(r => r.id === QS.get("room"))) S.room = QS.get("room");   // ?room=141 / 101 / 69 / sim: the QR sign on each room door (Captain Russell, 10 Dec 2026)
if (!ROOMS.some(r => r.id === S.room)) S.room = "141";
if (S.me && !PEOPLE[S.me]) S.me = "";
const save = () => { try{ localStorage.setItem(SKEY, JSON.stringify({view:S.view, room:S.room, me:S.me || "", owner:S.owner})); }catch(_){} };
save();

let DATE = QS.get("date") && /^\d{4}-\d{2}-\d{2}$/.test(QS.get("date")) ? QS.get("date") : todayStr();
let KEY = "", ROLE = "", CADET_KEY = "", DATA = null, TIMER = 0, BUSY = false;
/* You (Captain Russell, 9 Dec 2026): Storm Spaces needs a profile (shared/profile.js, sign in
   with your name and PIN). You book as yourself, up to your own color (tier). */
const PF = window.D250Profile;
let ME = null;
const tier = () => ME && RANK[ME.tier] != null ? ME.tier : "none";

async function sha(s){
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("storm-spaces|" + s));
  return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
}

/* ---------- the pretend back end for ?local=1 (same rules as Code.gs) ---------- */
const SEED = [
  ["141","AFAS 1420",[2],"0850","0940"], ["141","AFAS 2520",[2],"0955","1045"],
  ["141","AFAS 4420",[2,4],"1100","1215"], ["141","AFAS 3420",[1,3],"1415","1530"]
].map(r => ({room:r[0], title:r[1], days:r[2], start:+r[3].slice(0,2)*60 + +r[3].slice(2), end:+r[4].slice(0,2)*60 + +r[4].slice(2),
  from:"2027-01-19", to:"2027-05-07", skip:[["2027-03-15","2027-03-19"]]}));
function localApi(q){
  const LK = "d250-spaces-local-v1";
  let db; try{ db = JSON.parse(localStorage.getItem(LK)) || {b:[]}; }catch(_){ db = {b:[]}; }
  const put = () => localStorage.setItem(LK, JSON.stringify(db));
  const live = db.b.filter(b => !b.x);
  const pub = b => ({id:b.id, room:b.room, date:b.date, start:b.start, end:b.end, name:b.name, purpose:b.purpose, series:b.series || "",
    level:lv(b), host:b.host || "", guests:b.guests || [], mine:isMine(b), invited:!!ME && (b.guests || []).includes(ME.key)});
  function isMine(b){ return b.host ? (!!ME && b.host === ME.key) : b.owner === q.owner; }
  const role = ME ? ME.role : "cadet", t = todayStr();
  if (q.action === "setup") return {ok:true};
  if (q.action === "list") return {ok:true, role, today:t, now:nowMin(), from:q.from, to:q.to,
    bookings:live.filter(b => b.date >= q.from && b.date <= q.to).map(pub), classes:SEED};
  if (q.action === "mine") return {ok:true, bookings:live.filter(b => (isMine(b) || (ME && (b.guests || []).includes(ME.key))) && b.date >= t).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start).map(pub)};
  if (q.action === "book"){
    if (!ME) return {ok:false, profile:true, error:"Sign in with your name to book."};
    if (!q.purpose) return {ok:false, error:"Say what it's for."};
    if (isHours(q.room)){ q.level = "open"; q.guests = []; }
    else if (q.level === "open") q.level = "none";
    if (!isHours(q.room) && RANK[q.level] > RANK[ME.tier]) return {ok:false, error:"Your highest color is " + lvInfo(ME.tier).name + ". Pick that or a lower one."};
    q.name = ME.name; q.host = ME.key;
    const rank = RANK[q.level] != null ? RANK[q.level] : 2, bump = [];
    const dates = (q.dates && q.dates.length ? q.dates : [q.date]).slice().sort();
    if (dates[0] < t || (dates[0] === t && q.start < nowMin() - STEP)) return {ok:false, error:"That time has already passed."};
    const taken = [], open = [];
    dates.forEach(d => {
      const c = SEED.find(c => c.room === q.room && classOn(c, d) && c.start < q.end && q.start < c.end);
      const over = c ? [] : live.filter(b => b.room === q.room && b.date === d && b.start < q.end && q.start < b.end);
      const o = over.find(b => RANK[lv(b)] >= rank);
      if (c) taken.push({date:d, why:c.title + " " + hhmm(c.start) + " to " + hhmm(c.end)});
      else if (o) taken.push({date:d, why:o.name + " " + hhmm(o.start) + " to " + hhmm(o.end) + (lv(o) === "open" ? " (open hours)" : " (" + lvInfo(lv(o)).name + ")")});
      else { open.push(d); bump.push(...over); }
    });
    if (taken.length && (!q.skipTaken || !open.length)) return {ok:false, taken,
      error:dates.length === 1 ? "Already taken: " + taken[0].why + " in " + roomName(q.room) + "." : taken.length + " of the " + dates.length + " dates are taken in " + roomName(q.room) + "."};
    if (bump.length && !q.bump) return {ok:false, bump:bump.map(b => ({date:b.date, why:b.purpose + ", " + b.name + " " + hhmm(b.start) + " to " + hhmm(b.end), level:lv(b)})),
      error:"This bumps " + (bump.length === 1 ? "a lower priority booking" : bump.length + " lower priority bookings") + "."};
    bump.forEach(b => { b.x = 1; });
    const series = open.length > 1 ? "S" + Math.random().toString(16).slice(2, 9) : "";
    const made = open.map(d => ({id:Math.random().toString(16).slice(2, 10), room:q.room, date:d, start:q.start, end:q.end, name:q.name, purpose:q.purpose, owner:q.owner, series,
      level:q.level, host:q.host, guests:q.guests || []}));
    db.b.push(...made); put(); return {ok:true, booked:made.length, skipped:taken, series, bumped:bump.length, invited:q.level === "open" ? 0 : 1 + (q.guests || []).length, booking:pub(made[0])};
  }
  if (q.action === "cancel"){
    const b = live.find(b => b.id === q.id); if (!b) return {ok:false, gone:true, error:"That booking is already gone."};
    if (!isMine(b) && role !== "cadre") return {ok:false, error:"Only the person who booked it, or cadre, can cancel it."};
    if (lv(b) === "cadre" && role !== "cadre") return {ok:false, error:"Only cadre signed in with the cadre password can change Gray (cadre) time."};
    const list = q.all && b.series ? live.filter(x => x.series === b.series && x.date >= b.date) : [b];
    list.forEach(x => { x.x = 1; }); put(); return {ok:true, cancelled:list.length};
  }
  if (q.action === "edit"){
    const b = live.find(b => b.id === q.id); if (!b) return {ok:false, gone:true, error:"That booking is gone. It may have been cancelled or bumped."};
    if (!isMine(b) && role !== "cadre") return {ok:false, error:"Only the person who booked it, or cadre, can change it."};
    if (lv(b) === "cadre" && role !== "cadre") return {ok:false, error:"Only cadre can change Gray (cadre) time."};
    const list = q.all && b.series ? live.filter(x => x.series === b.series && x.date >= b.date) : [b], ids = list.map(x => x.id);
    const plan = list.map(x => ({x, d:list.length === 1 && q.date ? q.date : x.date}));
    if (plan.some(p => p.d < t || (p.d === t && q.start < nowMin() - STEP))) return {ok:false, error:"That time has already passed."};
    const rank = RANK[lv(b)], taken = [], bump = [];
    plan.forEach(p => {
      const c = SEED.find(c => c.room === b.room && classOn(c, p.d) && c.start < q.end && q.start < c.end);
      const over = c ? [] : live.filter(o => o.room === b.room && o.date === p.d && !ids.includes(o.id) && o.start < q.end && q.start < o.end);
      const o = over.find(o => RANK[lv(o)] >= rank);
      if (c) taken.push({date:p.d, why:c.title + " " + hhmm(c.start) + " to " + hhmm(c.end)});
      else if (o) taken.push({date:p.d, why:o.name + " " + hhmm(o.start) + " to " + hhmm(o.end) + (lv(o) === "open" ? " (open hours)" : " (" + lvInfo(lv(o)).name + ")")});
      else bump.push(...over);
    });
    if (taken.length) return {ok:false, taken, error:plan.length === 1 ? "Already taken: " + taken[0].why + " in " + roomName(b.room) + "." : taken.length + " of the " + plan.length + " dates are taken at that time in " + roomName(b.room) + ". Nothing changed."};
    if (bump.length && !q.bump) return {ok:false, bump:bump.map(o => ({date:o.date, why:o.purpose + ", " + o.name + " " + hhmm(o.start) + " to " + hhmm(o.end), level:lv(o)})),
      error:"This bumps " + (bump.length === 1 ? "a lower priority booking" : bump.length + " lower priority bookings") + "."};
    bump.forEach(o => { o.x = 1; });
    const purpose = q.purpose || (isHours(b.room) ? "Open hours" : b.purpose);
    plan.forEach(p => { p.x.date = p.d; p.x.start = q.start; p.x.end = q.end; p.x.purpose = purpose; });
    put(); return {ok:true, changed:list.length, bumped:bump.length, invited:lv(b) === "open" ? 0 : 1 + (b.guests || []).length, booking:pub(list[0])};
  }
  return {ok:false, error:"Unknown action."};
}
/* The loading wheel in the middle of the screen: shown while a call the reader is
   waiting on runs (not the quiet 30 second refresh), after a short delay so a fast
   answer never flashes it. */
let SPIN_N = 0, SPIN_T = 0;
function spin(on){
  SPIN_N = Math.max(0, SPIN_N + (on ? 1 : -1));
  const el = $("#spinner");
  if (!el) return;
  clearTimeout(SPIN_T);
  const show = v => {   // a popover sits in the top layer, so it shows over an open dialog too
    if (el.showPopover){ try{ v ? (el.matches(":popover-open") && el.hidePopover(), el.showPopover()) : el.hidePopover(); }catch(_){} }
    el.hidden = !v;
  };
  const place = () => {   // centre it on the visible part of the schedule grid
    const g = $("#grid"); if (!g) return;
    const r = g.getBoundingClientRect(), top = Math.max(r.top, 0), bot = Math.min(r.bottom, innerHeight);
    const y = bot > top ? (top + bot) / 2 : innerHeight / 2, x = r.width ? r.left + r.width / 2 : innerWidth / 2;
    el.style.setProperty("--sx", x + "px"); el.style.setProperty("--sy", y + "px");
  };
  if (SPIN_N) SPIN_T = setTimeout(() => { if (SPIN_N){ place(); show(true); } }, 200);
  else show(false);
}
async function api(body, quiet){
  body = Object.assign({key:KEY, owner:S.owner, session:ME ? ME.session : ""}, body);
  if (!quiet) spin(true);
  try{
    if (LOCAL){ await new Promise(r => setTimeout(r, 400)); return localApi(body); }
    const r = await fetch(SPACES_URL, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(body)});
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { if (!quiet) spin(false); }
}

/* ---------- what is in a room on a day ---------- */
function classOn(c, d){
  if (d < c.from || d > c.to || c.days.indexOf(dow(d)) < 0) return false;
  return !(c.skip || []).some(s => d >= s[0] && d <= s[1]);
}
function items(room, d){
  if (!DATA) return [];
  const out = [];
  (DATA.classes || []).forEach(c => { if (c.room === room && classOn(c, d)) out.push({kind:"cls", start:c.start, end:c.end, title:c.title, c}); });
  (DAYS.get(d) || []).forEach(b => { if (b.room === room) out.push({kind:"book", start:b.start, end:b.end, title:b.purpose, b}); });
  return out.sort((a, b) => a.start - b.start);
}
const isPast = (d, m) => { const t = todayStr(); return d < t || (d === t && m + STEP <= nowMin()); };
/* Free for a booking at level `lvl`: no class, and no booking at the same or a higher level
   (lower ones would be bumped). With no level, any booking counts as taken. */
const blocks = (it, lvl) => it.kind === "cls" || !lvl || RANK[lv(it.b)] >= RANK[lvl];
/* While a booking's time is being changed, it (and with "this and later dates", the rest
   of its series) never counts as in its own way. */
const self = i => i.kind === "book" && !!B.edit && (i.b.id === B.edit.id || (B.edit.all && !!B.edit.series && i.b.series === B.edit.series));
const freeAt = (room, d, s, e, lvl) => !items(room, d).some(i => !self(i) && i.start < e && s < i.end && blocks(i, lvl));
const bumps = (room, d, s, e, lvl) => items(room, d).filter(i => i.kind === "book" && !self(i) && i.start < e && s < i.end && !blocks(i, lvl)).map(i => i.b);

/* ---------- range on screen ---------- */
/* Week = Sunday to Saturday. Month = the Sundays to Saturdays that cover the month
   (5 or 6 weeks, at most 42 days, the most one list call returns). */
function rangeFor(view, date){
  if (view === "month"){ const a = sunday(monthStart(date)), e = add(addMonths(date, 1), -1); return [a, add(sunday(e), 6)]; }
  const m = sunday(date); return [m, add(m, 6)];
}
const range = () => rangeFor(S.view, DATE);

/* ---------- what this tab already knows (Captain Russell, 10 Dec 2026: moving week to week
   should feel instant, not like a reload). Every list answer is kept by day, so a week or
   month already seen draws at once and refreshes quietly behind it, and the next and previous
   week or month are fetched in the background so the arrows rarely wait at all. ---------- */
const DAYS = new Map();   // date -> bookings that day (only days a list answer covered)
let META = null;          // the last list answer: classes, role, today
function eachDay(a, b, f){ for (let d = a; d <= b; d = add(d, 1)) f(d); }
function absorb(r, a, b){
  eachDay(a, b, d => DAYS.set(d, []));
  (r.bookings || []).forEach(x => { if (x.date >= a && x.date <= b) DAYS.get(x.date).push(x); });
  META = r;
}
function covered(a, b){ let ok = true; eachDay(a, b, d => { if (!DAYS.has(d)) ok = false; }); return ok; }
function rebuild(){   // DATA = what the grid draws for the range on screen
  const [a, b] = range(), bk = [];
  eachDay(a, b, d => { (DAYS.get(d) || []).forEach(x => bk.push(x)); });
  DATA = META ? Object.assign({}, META, {from:a, to:b, bookings:bk}) : null;
}
let PREF = false;
async function prefetch(){   // the next and previous week or month, quietly, one at a time
  if (PREF) return; PREF = true;
  try{
    for (const n of [1, -1]){
      const [a, b] = rangeFor(S.view, step(n));
      if (covered(a, b)) continue;
      const r = await api({action:"list", from:a, to:b}, true);
      if (!r || !r.ok) break;
      absorb(r, a, b);
    }
  }catch(_){} finally{ PREF = false; }
}
function days(){ const [a] = range(); return [0,1,2,3,4,5,6].map(i => add(a, i)); }

/* ---------- draw ---------- */
function evHtml(it, d, horiz){
  const pos = horiz
    ? `left:calc(${(it.start - OPEN) / (CLOSE - OPEN) * 100}% + 2px);width:calc(${(it.end - it.start) / (CLOSE - OPEN) * 100}% - 4px)`
    : `top:calc(${(it.start - OPEN) / (CLOSE - OPEN) * 100}% + 1px);height:calc(${(it.end - it.start) / (CLOSE - OPEN) * 100}% - 2px)`;
  const time = hhmm(it.start) + " to " + hhmm(it.end), short = hhmm(it.start) + "-" + hhmm(it.end);
  const narrow = horiz && it.end - it.start < 80 ? " narrow" : (!horiz && it.end - it.start <= 30 ? " short" : !horiz && it.end - it.start <= 60 ? " mid" : ""), tshow = narrow === " narrow" ? hhmm(it.start) : short;   // short: a 30 minute block is one line (Captain Russell, 10 Dec 2026); mid: up to an hour, the title (one line) and time, the face shows who (Captain Russell, 15 Dec 2026: text was cut off)
  const past = d < todayStr() || (d === todayStr() && it.end <= nowMin());
  if (it.kind === "cls"){ const ci = classInfo(it.title);
    return `<button type="button" class="ev cls${narrow}${past ? " past" : ""}" style="${pos}" data-cls="${esc(it.title)}" data-d="${d}" data-s="${it.start}" data-e="${it.end}" title="${esc(it.title + (ci ? ", " + ci.group : "") + ", " + time)}">${ci ? faces(ci.who, 20) : ""}<b data-short="${esc((it.title.match(/\d{4}/) || [it.title])[0])}">${esc(it.title)}</b><span>${tshow}</span></button>`; }
  const b = it.b, mine = b.mine, k = b.host || keyOf(b.name);
  if (lv(b) === "open")
    return `<button type="button" class="ev book lv-open${narrow}${mine ? " mine" : ""}${past ? " past" : ""}" style="${pos}" data-id="${esc(b.id)}" title="${esc("Open, " + time + ", " + b.purpose + ", hosted by " + b.name)}"><span class="faces">${face(k, 20, b.name)}</span><b>Open</b><span class="who">${esc(b.purpose === "Open hours" ? b.name : b.purpose)}</span><span>${tshow}</span></button>`;
  return `<button type="button" class="ev book lv-${lv(b)}${narrow}${mine ? " mine" : ""}${past ? " past" : ""}" style="${pos}" data-id="${esc(b.id)}" title="${esc(b.purpose + ", " + b.name + ", " + time + ", " + lvInfo(lv(b)).name + " priority")}"><span class="faces">${face(k, 20, b.name)}</span><b>${esc(b.purpose)}</b><span class="who">${esc(b.name)}</span><span>${tshow}</span></button>`;
}
function laneHtml(room, d, horiz){
  const its = items(room, d);
  let s = `<div class="slots" style="grid-template-${horiz ? "columns" : "rows"}:repeat(${N},minmax(0,1fr))">`;
  for (let m = OPEN; m < CLOSE; m += STEP){
    const past = isPast(d, m), busy = its.some(i => i.start < m + STEP && m < i.end);
    const lab = (past ? "Past: " : busy ? "Taken: " : isHours(room) ? "Post open hours: " : "Book ") + roomName(room) + ", " + shortDate(d) + ", " + hhmm(m);
    s += `<button type="button" class="slot${past ? " past" : ""}${busy ? " busy" : ""}" data-room="${room}" data-d="${d}" data-m="${m}" aria-label="${lab}"${past || busy ? ' tabindex="-1"' : ""}></button>`;
  }
  s += "</div>" + its.map(it => evHtml(it, d, horiz)).join("");
  if (d === todayStr()){
    const n = nowMin();
    if (n >= OPEN && n <= CLOSE) s += `<div class="now" style="${horiz ? "left" : "top"}:${(n - OPEN) / (CLOSE - OPEN) * 100}%" aria-hidden="true"></div>`;
  }
  return `<div class="lane" data-room="${room}" data-d="${d}">${s}</div>`;
}
function monthHtml(){
  const [a, z] = range(), mon = parse(DATE).getUTCMonth(), t = todayStr();
  let h = `<div class="mo" role="grid" aria-label="${esc(MON[mon] + ", " + roomName(S.room))}"><div class="mo-h" role="row">`;
  DOW.forEach(d => { h += `<div role="columnheader"><span class="lg">${d.slice(0, 3)}</span><span class="sm">${d.slice(0, 1)}</span></div>`; });
  h += "</div>";
  for (let w = a; w <= z; w = add(w, 7)){
    const wk = parse(w), we = parse(add(w, 6));
    h += `<button type="button" class="mo-w${w <= t && t <= add(w, 6) ? " cur" : ""}" data-week="${w}" aria-label="Open the week of ${MON[wk.getUTCMonth()]} ${wk.getUTCDate()} to ${MON[we.getUTCMonth()]} ${we.getUTCDate()}">`;
    for (let k = 0; k < 7; k++){
      const d = add(w, k), its = items(S.room, d), out = parse(d).getUTCMonth() !== mon;
      h += `<span class="mo-d${out ? " out" : ""}${d === t ? " today" : ""}${d < t ? " past" : ""}"><span class="n">${parse(d).getUTCDate()}</span>`;
      its.slice(0, 3).forEach(it => { const op = it.b && lv(it.b) === "open"; h += `<span class="chip ${it.kind}${it.b ? " lv-" + lv(it.b) : ""}${it.b && it.b.mine ? " mine" : ""}"><i>${hhmm(it.start)}${op ? "-" + hhmm(it.end) : ""}</i> ${op ? "Open" : esc(it.title)}</span>`; });
      if (its.length > 3) h += `<span class="more">+${its.length - 3} more</span>`;
      if (its.length) h += `<span class="dots" aria-hidden="true">${its.slice(0, 4).map(it => `<i class="${it.kind}${it.b ? " lv-" + lv(it.b) : ""}"></i>`).join("")}</span>`;
      h += "</span>";
    }
    h += "</button>";
  }
  return h + "</div>";
}
let REDRAW = false;
function draw(){
  if (DRAG){ REDRAW = true; return; }   // never pull the grid out from under a drag; redrawn when it ends
  const g = $("#grid");
  if (S.view === "month") g.innerHTML = monthHtml();
  else {
    const cols = days().map(d => ({d, room:S.room, head:`<b><span class="lg">${DOW[dow(d)].slice(0, 3)}</span><span class="sm">${DOW[dow(d)].slice(0, 1)}</span></b><span><span class="lg">${parse(d).getUTCDate()} ${MON[parse(d).getUTCMonth()].slice(0, 3)}</span><span class="sm">${parse(d).getUTCDate()}</span></span>`}));
    let h = `<div class="vt${!wide.matches ? " dense" : ""}" style="--cols:${cols.length};--n:${N}"><div class="vt-h"><div></div>`;
    cols.forEach(c => { h += `<div class="${c.d === todayStr() ? "today" : ""}${dow(c.d) % 6 === 0 ? " wkend" : ""}">${c.head}</div>`; });
    h += `</div><div class="vt-b"><div class="times">`;
    for (let m = OPEN; m < CLOSE; m += 60) h += `<span style="top:${(m - OPEN) / (CLOSE - OPEN) * 100}%">${hhmm(m)}</span>`;
    h += "</div>" + cols.map(c => laneHtml(c.room, c.d, false)).join("") + "</div></div>";
    g.innerHTML = h;
  }
  // header
  if (S.view === "week"){ const [a, b] = range(); const A = parse(a), B = parse(b);
    $("#when").textContent = "Week of " + MON[A.getUTCMonth()].slice(0, 3) + " " + A.getUTCDate() + " to " + (A.getUTCMonth() !== B.getUTCMonth() ? MON[B.getUTCMonth()].slice(0, 3) + " " : "") + B.getUTCDate() + ", " + B.getUTCFullYear(); }
  else { const t = parse(DATE); $("#when").textContent = MON[t.getUTCMonth()] + " " + t.getUTCFullYear(); }
  document.querySelectorAll("#viewSeg button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === S.view)));
  const rb = r => `<button type="button" data-room="${r.id}" aria-pressed="${r.id === S.room}" title="${esc(r.name + (r.loc ? ", " + r.loc : ""))}">${esc(r.short)}</button>`;
  $("#roomSeg").innerHTML = `<span class="rg" role="group" aria-label="Reserve a room"><span class="rg-l">Reserve</span>${ROOMS.filter(r => !r.hours).map(rb).join("")}</span><span class="rg" role="group" aria-label="Open hours"><span class="rg-l">Open hours</span>${ROOMS.filter(r => r.hours).map(rb).join("")}</span>`;
  const H = isHours(S.room);
  document.querySelectorAll(".legend .k-res").forEach(x => { x.hidden = H; });
  document.querySelectorAll(".legend .k-hrs").forEach(x => { x.hidden = !H; });
  $("#grid").setAttribute("aria-label", H ? roomName(S.room) + " open hours" : "Room schedule");
  const unit = S.view === "month" ? "month" : "week";
  $("#prev").setAttribute("aria-label", "Previous " + unit);
  $("#next").setAttribute("aria-label", "Next " + unit);
  if (!$("#mini").hidden) miniDraw();
}

/* ---------- the small month calendar that pops out of the date button ---------- */
let MINI = "";
function miniDraw(){
  const m = MINI || monthStart(DATE), t = parse(m), a = sunday(m), mon = t.getUTCMonth(), today = todayStr();
  const [r0, r1] = range();
  let h = `<div class="mini-top"><button type="button" class="mini-nav" data-mm="-1" aria-label="Previous month"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button><b>${MON[mon]} ${t.getUTCFullYear()}</b><button type="button" class="mini-nav" data-mm="1" aria-label="Next month"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></button></div><div class="mini-g">`;
  DOW.forEach(d => { h += `<span class="mini-dh">${d.slice(0, 2)}</span>`; });
  for (let i = 0; i < 42; i++){
    const d = add(a, i), p = parse(d);
    if (i >= 35 && p.getUTCMonth() !== mon) break;
    const cls = [p.getUTCMonth() !== mon ? "out" : "", d === today ? "today" : "", S.view === "week" && d >= r0 && d <= r1 ? "sel" : ""].filter(Boolean).join(" ");
    h += `<button type="button" class="${cls}" data-d="${d}" aria-label="${longDate(d)}">${p.getUTCDate()}</button>`;
  }
  $("#mini").innerHTML = h + `</div><button type="button" class="btn small mini-today" data-d="${today}">Today</button>`;
}
function miniOpen(on){
  const el = $("#mini"), b = $("#pickBtn");
  if (on){ MINI = monthStart(DATE); el.hidden = false; miniDraw(); b.setAttribute("aria-expanded", "true"); }
  else { el.hidden = true; b.setAttribute("aria-expanded", "false"); }
}

/* ---------- loading ---------- */
function live(ok, text){ const l = $("#live"); l.classList.toggle("off", !ok); l.lastElementChild.textContent = text; }
async function load(quiet){
  const [from, to] = range();
  if (!quiet) live(false, "Updating…");
  try{
    const r = await api({action:"list", from, to}, quiet);
    if (!r.ok){
      if (r.setup && ROLE === "cadre" && await setup()) return load(quiet);
      if (r.auth && ROLE === "cadre" && await setup()) return load(quiet);
      if (r.auth && ME){ PF.signOut(); ME = null; showLock("Your sign-in has expired. Sign in again."); return; }
      $("#grid").classList.remove("loading");
      live(false, r.setup ? "Not set up yet" : "Can't load");
      if (!quiet) toast(r.error || "Couldn't load the schedule.", true);
      return;
    }
    if (r.me && ME && r.me.key === ME.key && r.me.tier !== ME.tier){ ME.tier = r.me.tier; ME.role = r.me.role; }
    absorb(r, from, to);
    if (range()[0] !== from || range()[1] !== to) return;   // the reader moved on while it loaded (kept for later)
    rebuild(); $("#grid").classList.remove("loading"); draw();
    prefetch();
    const n = new Date(); live(true, "Live · updated " + hhmm(n.getHours() * 60 + n.getMinutes()));
  }catch(_){ $("#grid").classList.remove("loading"); live(false, "Can't reach Storm Spaces. Retrying."); }
}
function poll(){ clearInterval(TIMER); TIMER = setInterval(() => { if (!document.hidden && !BUSY) load(true); }, POLL); }
document.addEventListener("visibilitychange", () => { if (!document.hidden && KEY) load(true); });

let SETUP_TRIED = false;
async function setup(){   // cadre only: sends both fingerprints (first time, or after a cadet password change)
  if (SETUP_TRIED) return false; SETUP_TRIED = true;
  if (!CADET_KEY){ toast("Save the cadet password on the Cadre Admin page (Site passwords) first, then reopen Storm Spaces.", true); return false; }
  try{
    const r = await api({action:"setup", cadet:CADET_KEY, cadre:KEY, old:KEY});
    if (!r.ok){ toast("Storm Spaces is set up with another cadre password. In Apps Script, Project Settings, delete the CADET and CADRE script properties, then reopen this page.", true); return false; }
    return true;
  }catch(_){ return false; }
}

/* ---------- toast ---------- */
let TT = 0;
function toast(t, bad){ const el = $("#toast"); el.textContent = t; el.style.background = bad ? "var(--d250-surface-2)" : ""; el.style.color = bad ? "var(--d250-ink)" : ""; el.style.border = bad ? "1px solid var(--d250-line-strong)" : "";
  el.classList.add("show"); clearTimeout(TT); TT = setTimeout(() => el.classList.remove("show"), bad ? 6500 : 3200); }

/* ---------- booking dialog ---------- */
const B = {room:"141", date:"", start:OPEN, end:0, me:"", level:"medium", guests:[], skip:false, bump:false, edit:null};
function fillTimes(){
  const st = $("#bStart");
  st.innerHTML = ""; for (let m = OPEN; m < CLOSE; m += STEP){
    const ok = !isPast(B.date, m) && (!DATA_COVERS(B.date) || freeAt(B.room, B.date, m, m + STEP, B.level));
    st.insertAdjacentHTML("beforeend", `<option value="${m}"${ok ? "" : " disabled"}>${hhmm(m)}${ok ? "" : " (taken)"}</option>`);
  }
  st.value = String(B.start);
  fillEnd();
}
function fillEnd(){
  const en = $("#bEnd"), prev = +en.value || 0; en.innerHTML = "";
  let last = B.start + STEP;
  if (DATA_COVERS(B.date)) while (last < CLOSE && freeAt(B.room, B.date, B.start, last + STEP, B.level)) last += STEP;
  else last = CLOSE;
  for (let m = B.start + STEP; m <= last; m += STEP) en.insertAdjacentHTML("beforeend", `<option value="${m}">${hhmm(m)}</option>`);
  const pick = B.end || prev; B.end = 0;
  const want = pick > B.start && pick <= last ? pick : Math.min(B.start + 60, last);
  en.value = String(want);
  check();
}
const DATA_COVERS = d => !!META && DAYS.has(d);
function reasonShow(on){ const w = $("#bReasonWrap"); if (on) w.hidden = false; else if (!$("#bReason").value.trim()) w.hidden = true; }
function check(){
  const m = $("#bMsg"); m.classList.remove("bad"); m.textContent = "";
  const s = B.start, e = +$("#bEnd").value;
  const ds = B.edit ? [B.date] : repeatDates();
  if (isPast(B.date, s)){ m.textContent = "That time has already passed."; m.classList.add("bad"); }
  else if (DATA_COVERS(B.date) && !freeAt(B.room, B.date, s, e, B.level)){ m.textContent = (isHours(B.room) ? "Open hours are already posted for the " + roomName(B.room) + " then." : roomName(B.room) + " is taken then.") + " Pick another time."; m.classList.add("bad"); }
  else {
    m.textContent = (B.edit ? "New time: " : "") + roomName(B.room) + ", " + (B.edit && B.edit.all ? "this and every later date from " : "") + shortDate(B.date) + ", " + hhmm(s) + " to " + hhmm(e) + "." + (B.edit ? "" : repeatLine(ds));
    const bp = DATA_COVERS(B.date) ? bumps(B.room, B.date, s, e, B.level) : [];
    if (bp.length) m.insertAdjacentHTML("beforeend", `<span class="bumpnote">This bumps ${bp.map(b => `<b class="lvdot lv-${lv(b)}"></b>${esc(b.purpose)} (${esc(lvInfo(lv(b)).name)}, ${esc(b.name)})`).join(", ")}. ${bp.length > 1 ? "Their hosts get" : "Its host gets"} an email saying who bumped them.</span>`);
    reasonShow(bp.length > 0);
    // The bump is on screen, so one press does it (a repeat still asks, since other dates aren't shown).
    if (bp.length && ds.length === 1 && !(B.edit && B.edit.all) && !B.skip){ B.bump = true; $("#bGo").textContent = B.edit ? "Bump and save" : "Bump and book"; return; }
  }
  B.bump = false;
  if (!B.skip) $("#bGo").textContent = goLabel();
}
const goLabel = () => B.edit ? "Save new time" : isHours(B.room) ? "Post hours" : "Book it";
/* ---------- repeat ---------- */
/* Custom days (Captain Russell, 10 Dec 2026, from C/Marschang): pick any days of the week,
   e.g. Monday and Thursday, until a date or over a semester. */
let RDAYS = [];
const daysLabel = ds => { const n = ds.map(d => DOW[d].slice(0, 3)); return n.length > 1 ? n.slice(0, -1).join(", ") + " and " + n[n.length - 1] : n[0] || ""; };
function daysDates(from, to){
  const out = [], set = RDAYS.length ? RDAYS : [dow(B.date)];
  for (let x = from; x <= to && out.length < MAX_REPEAT; x = add(x, 1)) if (set.includes(dow(x))) out.push(x);
  return out;
}
function daysDraw(){
  const v = $("#bRep").value, on = v === "days";
  $("#bDays").hidden = !on; if (!on) return;
  $("#bDays").innerHTML = DOW.map((d, i) => `<button type="button" data-dw="${i}" aria-pressed="${RDAYS.includes(i)}" aria-label="${d}">${d.slice(0, 3)}</button>`).join("");
}
function repeatDates(){
  const v = $("#bRep").value;
  if (v === "days"){ const u = $("#bUntil").value, out = u ? daysDates(B.date, u) : []; return out.length ? out : [B.date]; }
  return [B.date];
}
function fillRepeat(keep){
  const sel = $("#bRep"), was = keep ? sel.value : "";
  let h = '<option value="">Doesn\'t repeat</option><option value="days">Pick days, until a date</option>';
  sel.innerHTML = h;
  sel.value = [...sel.options].some(o => o.value === was) ? was : "";
  const u = $("#bUntil"); u.min = add(B.date, 7);
  if (!u.value || u.value <= B.date)u.value = add(B.date, 7 * 8);
  if (!keep || !RDAYS.length) RDAYS = [dow(B.date)];
  $("#bUntilWrap").hidden = sel.value !== "days"; daysDraw();
}
function repeatLine(ds){
  if (ds.length < 2) return "";
  const dd = [...new Set(ds.map(dow))].sort();
  return " Every " + (dd.length > 1 ? daysLabel(dd) : DOW[dow(ds[0])]) + ", " + ds.length + " dates, " + shortDate(ds[0]) + " to " + shortDate(ds[ds.length - 1]) + ".";
}
$("#bRep").addEventListener("change", () => { $("#bUntilWrap").hidden = $("#bRep").value !== "days"; daysDraw(); B.skip = false; check(); });
$("#bDays").addEventListener("click", e => { const b = e.target.closest("button[data-dw]"); if (!b) return; const i = +b.dataset.dw;
  RDAYS = RDAYS.includes(i) ? (RDAYS.length > 1 ? RDAYS.filter(x => x !== i) : RDAYS) : [...RDAYS, i].sort(); daysDraw(); B.skip = false; check(); });
$("#bUntil").addEventListener("change", () => { B.skip = false; check(); });

/* ---------- who is booking: pick yourself from the roster ---------- */
const ALL = Object.keys(PEOPLE).sort((a, b) => CLASS_ORDER.indexOf(PEOPLE[a][2]) - CLASS_ORDER.indexOf(PEOPLE[b][2]) || PEOPLE[a][0].localeCompare(PEOPLE[b][0]));
/* You always book as yourself (your profile). */
function whoDraw(){
  $("#bWho").innerHTML = ME ? `<div class="who-pick">${face(ME.key, 36)}<span class="who-txt"><b>${esc(ME.name)}</b><small>${esc(CLASS_LABEL[(PEOPLE[ME.key] || [])[2]] || "")}</small></span></div>` : "";
}
function whoList(q, list, ok){
  q = q.trim().toLowerCase();
  const hit = ALL.filter(k => ok(k) && (!q || pName(k).toLowerCase().split(" ").some(w => w.startsWith(q)) || pName(k).toLowerCase().startsWith(q) || PEOPLE[k][0].toLowerCase().startsWith(q)));
  let h = "", grp = "";
  hit.forEach(k => { const c = PEOPLE[k][2]; if (c !== grp){ grp = c; h += `<div class="who-g">${esc(CLASS_LABEL[c] || c)}</div>`; }
    h += `<button type="button" role="option" data-k="${esc(k)}">${face(k, 28)}<span>${esc(pName(k))}</span></button>`; });
  $(list).innerHTML = h || '<p class="hint">No one on the roster matches. Check the spelling.</p>';
}

/* ---------- attendees: the same roster search, many people ---------- */
const guestOk = k => k !== B.me && !B.guests.includes(k);
function guestsDraw(){
  $("#bGuests").innerHTML = B.guests.map(k => `<span class="gchip">${face(k, 24)}<span>${esc(pName(k))}</span><button type="button" data-rm="${esc(k)}" aria-label="Remove ${esc(pName(k))}">×</button></span>`).join("");
  $("#bGuestN").textContent = B.guests.length ? B.guests.length + " invited" : "";
}
function guestSearch(){
  const q = $("#bGuestQ").value, l = $("#bGuestList");
  l.hidden = !q.trim(); if (!l.hidden) whoList(q, "#bGuestList", guestOk);
}
$("#bGuestQ").addEventListener("input", guestSearch);
$("#bGuestQ").addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); const f = $("#bGuestList button"); if (f) f.click(); } if (e.key === "Escape" && e.target.value){ e.preventDefault(); e.stopPropagation(); e.target.value = ""; guestSearch(); } });
$("#bGuestList").addEventListener("click", e => { const o = e.target.closest("button[data-k]"); if (!o) return;
  B.guests.push(o.dataset.k); guestsDraw(); $("#bGuestQ").value = ""; guestSearch(); $("#bGuestQ").focus(); });
$("#bGuests").addEventListener("click", e => { const r = e.target.closest("[data-rm]"); if (!r) return; B.guests = B.guests.filter(k => k !== r.dataset.rm); guestsDraw(); });

/* ---------- priority picker ---------- */
function levelBtns(){
  $("#bLevel").innerHTML = LEVELS.filter(l => RANK[l.id] <= RANK[tier()]).map(l =>
    `<button type="button" class="lv-${l.id}" data-lv="${l.id}" aria-pressed="${l.id === B.level}" title="${esc(l.color + ": " + l.who)}">${esc(l.name)}</button>`).join("");
  const L = lvInfo(B.level), lower = LEVELS.filter(x => RANK[x.id] < RANK[L.id]).map(x => x.name);
  $("#bLevelNote").textContent = L.color + ": " + L.who + ". " + (lower.length ? "Can bump " + (lower.length > 1 ? lower.slice(0, -1).join(", ") + " and " + lower[lower.length - 1] : lower[0]) + "." : "Can't bump anything.");
}
function setLevel(id){
  if (RANK[id] > RANK[tier()]) id = tier();
  B.level = id; levelBtns(); if (B.date){ const st = B.start; fillTimes(); B.start = st; }
}
$("#bLevel").addEventListener("click", e => { const b = e.target.closest("button[data-lv]"); if (!b) return; B.skip = false; setLevel(b.dataset.lv); });

function roomBtns(){
  const H = isHours(B.room);
  $("#bRoom").innerHTML = ROOMS.filter(r => !!r.hours === H).map(r => `<button type="button" data-room="${r.id}" aria-pressed="${r.id === B.room}">${esc(r.name)}${r.loc ? `<small>${esc(r.loc)}</small>` : ""}</button>`).join("");
  const r = ROOMS.find(x => x.id === B.room); $("#bWhy").placeholder = "e.g. " + (r ? r.eg : "A-Staff Meeting");
  // Open hours: a note instead of a purpose, and no priority or invites.
  $("#bookT").textContent = H ? "Post open hours" : "Book a room";
  $("#bWhoL").textContent = H ? "Hosted by" : "Booking as";
  $("#bWhyL").innerHTML = H ? 'Note <small class="hint">(optional)</small>' : "What it's for";
  $("#bWhy").required = !H;
  $("#bLevelWrap").hidden = H; $("#bGuestWrap").hidden = H;
  // Changing a time (Captain Russell, 15 Dec 2026): the room, priority, attendees and repeat stay as booked.
  const E = !!B.edit;
  $("#bRoom").hidden = E; $("#bRepRow").hidden = E; if (E){ $("#bDays").hidden = true; $("#bLevelWrap").hidden = true; $("#bGuestWrap").hidden = true; }
  $("#bScope").hidden = !(E && B.edit.series);
  if (E){ $("#bookT").textContent = H ? "Change open hours" : "Change time";
    $("#bScope").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.all === "1") === !!B.edit.all)));
    $("#bDate").disabled = !!B.edit.all; }
  else $("#bDate").disabled = false;
}
async function openBook(room, d, m, end){
  B.edit = null;
  B.room = room; B.date = d; B.start = m; B.end = end || 0; B.skip = false; $("#bRep").value = ""; $("#bUntil").value = "";
  if (!DATA_COVERS(d)) await loadFor(d);
  roomBtns(); $("#bDate").value = d; B.me = ME ? ME.key : ""; whoDraw(); $("#bWhy").value = ""; $("#bReason").value = ""; $("#bReasonWrap").hidden = true;
  B.guests = []; guestsDraw(); $("#bGuestQ").value = ""; guestSearch();
  B.level = isHours(room) ? "open" : tier(); if (!isHours(room)) levelBtns();
  $("#bEnd").innerHTML = ""; fillRepeat(false); fillTimes();
  $("#bGo").disabled = false; $("#bGo").textContent = goLabel(); check();
  $("#bookDlg").showModal();
  $("#bWhy").focus();
}
/* Change the time of a booking you can cancel, instead of cancelling and booking again
   (Captain Russell, 15 Dec 2026). */
async function openEdit(b){
  B.edit = {id:b.id, series:b.series || "", all:false, from:b};
  B.room = b.room; B.date = b.date; B.start = b.start; B.end = b.end; B.skip = false; B.bump = false; $("#bRep").value = "";
  if (!DATA_COVERS(b.date)) await loadFor(b.date);
  B.level = lv(b); B.guests = (b.guests || []).slice(); B.me = b.host || "";
  roomBtns(); $("#bDate").value = b.date; $("#bDate").min = todayStr();
  $("#bWho").innerHTML = `<div class="who-pick">${face(b.host || keyOf(b.name), 36, b.name)}<span class="who-txt"><b>${esc(b.name)}</b><small>${esc(CLASS_LABEL[(PEOPLE[b.host] || [])[2]] || "")}</small></span></div>`;
  $("#bWhy").value = isHours(b.room) && b.purpose === "Open hours" ? "" : b.purpose; $("#bReason").value = ""; $("#bReasonWrap").hidden = true;
  $("#bEnd").innerHTML = ""; fillTimes();
  $("#bGo").disabled = false; $("#bGo").textContent = goLabel(); check();
  $("#bookDlg").showModal(); $("#bStart").focus();
}
$("#bScope").addEventListener("click", e => { const b = e.target.closest("button[data-all]"); if (!b || !B.edit) return;
  B.edit.all = b.dataset.all === "1"; B.bump = false;
  if (B.edit.all && B.date !== B.edit.from.date){ B.date = B.edit.from.date; $("#bDate").value = B.date; }
  roomBtns(); const st = B.start; fillTimes(); B.start = st; });
$("#bookDlg").addEventListener("close", () => { B.edit = null; $("#bDate").disabled = false; $("#bDate").min = ""; });
async function loadFor(d){   // the dialog moved to a date outside the loaded range
  try{ const r = await api({action:"list", from:d, to:d}); if (r.ok){ absorb(r, d, d); rebuild(); } }catch(_){}
}
$("#bRoom").addEventListener("click", e => { const b = e.target.closest("button[data-room]"); if (!b) return; B.room = b.dataset.room; B.skip = false; roomBtns(); fillTimes(); });
$("#bDate").addEventListener("change", async e => { if (!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return; B.date = e.target.value; B.skip = false; if (!DATA_COVERS(B.date)) await loadFor(B.date); fillRepeat(true); fillTimes(); });
$("#bStart").addEventListener("change", e => { B.start = +e.target.value; B.skip = false; fillEnd(); });
$("#bEnd").addEventListener("change", () => { B.skip = false; check(); });
$("#bCancel").addEventListener("click", () => { $("#bookDlg").close(); restore(); });
$("#bookForm").addEventListener("submit", async ev => {
  ev.preventDefault();
  const purpose = $("#bWhy").value.trim() || (isHours(B.room) ? "Open hours" : ""), m = $("#bMsg");
  if (!ME){ m.textContent = "Sign in with your name to book."; m.classList.add("bad"); return; }
  if (!purpose){ m.textContent = "Say what it's for."; m.classList.add("bad"); $("#bWhy").focus(); return; }
  if (B.bump && !$("#bReason").value.trim()){ reasonShow(true); m.textContent = "Tell them why you're bumping them. It goes in their email."; m.classList.add("bad"); $("#bReason").focus(); return; }   // required (Captain Russell, 10 Dec 2026)
  const go = $("#bGo"); go.disabled = true; go.textContent = B.edit ? "Saving…" : "Booking…"; BUSY = true;
  if (B.edit) return saveEdit(purpose, m, go);
  try{
    const dates = repeatDates();
    const r = await api({action:"book", room:B.room, date:B.date, dates, skipTaken:!!B.skip, bump:!!B.bump, reason:$("#bReason").value.trim(), start:B.start, end:+$("#bEnd").value, purpose,
      level:B.level, guests:B.guests});
    if (!r.ok && Array.isArray(r.bump) && r.bump.length){   // lower priority bookings are in the way: show them and ask
      m.innerHTML = esc(r.error) + "<ul>" + r.bump.slice(0, 6).map(x => `<li><b class="lvdot lv-${esc(x.level)}"></b>${esc(shortDate(x.date))}: ${esc(x.why)}</li>`).join("") + (r.bump.length > 6 ? `<li>and ${r.bump.length - 6} more</li>` : "") + "</ul>" + (r.bump.length > 1 ? "Their hosts get an email." : "Its host gets an email.");
      m.classList.add("bad"); B.bump = true; go.textContent = "Bump and book"; reasonShow(true); return;
    }
    if (!r.ok){
      const tk = Array.isArray(r.taken) ? r.taken : [];
      if (dates.length > 1 && tk.length && tk.length < dates.length){   // some dates of a repeat are taken: offer the rest
        m.innerHTML = esc(r.error) + "<ul>" + tk.slice(0, 6).map(x => `<li>${esc(shortDate(x.date))}: ${esc(x.why)}</li>`).join("") + (tk.length > 6 ? `<li>and ${tk.length - 6} more</li>` : "") + "</ul>";
        m.classList.add("bad"); B.skip = true; B.bump = false; go.textContent = "Book the " + (dates.length - tk.length) + " open dates"; return;
      }
      m.textContent = r.error || "That didn't save. Try again."; m.classList.add("bad");
      if (r.taken && dates.length === 1){ await loadFor(B.date); fillTimes(); m.textContent = r.error; m.classList.add("bad"); }
      return; }
    $("#bookDlg").close();
    const extra = (r.bumped ? " Bumped " + r.bumped + "." : "") + (r.invited ? " Outlook invites sent to " + r.invited + "." : "");
    if (r.note) toast(r.note, true);
    else if (dates.length > 1 && r.booked == null) toast("Only the first date was booked. The Storm Spaces script needs its update (Deploy > Manage deployments > New version).", true);
    else if (isHours(B.room)) toast("Posted: " + roomName(B.room) + " open " + (dates.length > 1 ? r.booked + " dates from " : "") + shortDate(r.booking.date) + ", " + hhmm(r.booking.start) + " to " + hhmm(r.booking.end) + ".");
    else if (dates.length > 1) toast("Booked " + r.booked + " dates: " + roomName(B.room) + ", every " + DOW[dow(r.booking.date)] + ", " + hhmm(r.booking.start) + " to " + hhmm(r.booking.end) + (r.skipped && r.skipped.length ? " (" + r.skipped.length + " taken dates skipped)" : "") + "." + extra);
    else toast("Booked: " + roomName(B.room) + ", " + shortDate(B.date) + ", " + hhmm(r.booking.start) + " to " + hhmm(r.booking.end) + "." + extra);
    if (!(B.date >= range()[0] && B.date <= range()[1])){ DATE = B.date; }
    if (B.room !== S.room){ S.room = B.room; save(); }
    DAYS.clear(); await load(true); mine();
  }catch(_){ m.textContent = "Can't reach Storm Spaces. Check your connection and try again."; m.classList.add("bad"); }
  finally{ go.disabled = false; if (!B.skip && !B.bump) go.textContent = goLabel(); BUSY = false; }
});
async function saveEdit(purpose, m, go){
  const E = B.edit;
  try{
    const r = await api({action:"edit", id:E.id, all:!!E.all, date:B.date, start:B.start, end:+$("#bEnd").value, purpose, bump:!!B.bump, reason:$("#bReason").value.trim()});
    if (!r.ok && Array.isArray(r.bump) && r.bump.length){
      m.innerHTML = esc(r.error) + "<ul>" + r.bump.slice(0, 6).map(x => `<li><b class="lvdot lv-${esc(x.level)}"></b>${esc(shortDate(x.date))}: ${esc(x.why)}</li>`).join("") + (r.bump.length > 6 ? `<li>and ${r.bump.length - 6} more</li>` : "") + "</ul>" + (r.bump.length > 1 ? "Their hosts get an email." : "Its host gets an email.");
      m.classList.add("bad"); B.bump = true; go.textContent = "Bump and save"; reasonShow(true); return;
    }
    if (!r.ok){
      const tk = Array.isArray(r.taken) ? r.taken : [];
      m.innerHTML = esc(r.error || "That didn't save. Try again.") + (tk.length > 1 ? "<ul>" + tk.slice(0, 6).map(x => `<li>${esc(shortDate(x.date))}: ${esc(x.why)}</li>`).join("") + (tk.length > 6 ? `<li>and ${tk.length - 6} more</li>` : "") + "</ul>" : "");
      m.classList.add("bad");
      if (r.gone){ DAYS.clear(); load(true); mine(); }
      else if (r.taken && !E.all){ await loadFor(B.date); fillTimes(); m.textContent = r.error; m.classList.add("bad"); }
      return;
    }
    const d = B.date, room = B.room, op = isHours(room);
    $("#bookDlg").close();
    const extra = (r.bumped ? " Bumped " + r.bumped + "." : "") + (r.invited ? " Updated Outlook invites sent to " + r.invited + "." : "");
    if (r.note) toast(r.note, true);
    else if (r.changed == null) toast("That didn't save. The Storm Spaces script needs its update (Deploy > Manage deployments > New version).", true);
    else toast((op ? "Open hours moved: " : "Time changed: ") + (r.changed > 1 ? r.changed + " dates from " : "") + shortDate(d) + ", " + hhmm(r.booking.start) + " to " + hhmm(r.booking.end) + "." + extra);
    if (!(d >= range()[0] && d <= range()[1])) DATE = d;
    if (room !== S.room){ S.room = room; save(); }
    DAYS.clear(); await load(true); mine();
  }catch(_){ m.textContent = "Can't reach Storm Spaces. Check your connection and try again."; m.classList.add("bad"); }
  finally{ go.disabled = false; if (!B.bump && B.edit) go.textContent = goLabel(); BUSY = false; }
}
function restore(){ rebuild(); if (!covered(...range())) load(true); }

/* ---------- details dialog ---------- */
let INFO = null;
function openInfo(html, title, del){
  $("#infoT").innerHTML = title; $("#infoFacts").innerHTML = html; $("#iMsg").textContent = "";
  const ed = $("#iEdit"); ed.hidden = !del || !INFO; ed.textContent = INFO && lv(INFO) === "open" ? "Change hours" : "Change time";
  const d = $("#iDel"); d.hidden = !del; d.dataset.armed = ""; d.textContent = delLabel(false); d.disabled = false;
  const a = $("#iDelAll"); a.hidden = !(del && INFO && INFO.series); a.dataset.armed = ""; a.textContent = delLabel(true); a.disabled = false;
  $("#infoDlg").showModal(); $("#iClose").focus();
}
$("#iClose").addEventListener("click", () => $("#infoDlg").close());
function delLabel(all){
  const op = INFO && lv(INFO) === "open";
  if (all) return op ? "Take down this and later dates" : "Cancel this and later dates";
  return INFO && INFO.series ? (op ? "Take down this date" : "Cancel this date") : (op ? "Take down these hours" : "Cancel booking");
}
$("#infoFacts").addEventListener("click", async e => {
  if (!e.target.closest("#iBump") || !INFO) return;
  const b = INFO; let st = b.start; while (isPast(b.date, st) && st < b.end - STEP) st += STEP;
  $("#infoDlg").close();
  if (b.room !== S.room){ S.room = b.room; save(); draw(); }
  await openBook(b.room, b.date, st, b.end);
  $("#bReasonWrap").hidden = false;
});
async function cancelIt(btn, all, label){
  const op = INFO && lv(INFO) === "open";
  if (!btn.dataset.armed){ btn.dataset.armed = "1"; btn.textContent = op ? "Press again to take down" : "Press again to cancel"; return; }
  btn.disabled = true; btn.textContent = op ? "Taking down…" : "Cancelling…"; BUSY = true;
  const undo = () => { btn.disabled = false; btn.dataset.armed = ""; btn.textContent = label; };
  try{
    const r = await api({action:"cancel", id:INFO.id, all});
    if (!r.ok && !r.gone){ $("#iMsg").textContent = r.error || "That didn't work."; $("#iMsg").classList.add("bad"); undo(); return; }
    $("#infoDlg").close(); toast(op ? (r.cancelled > 1 ? r.cancelled + " dates of open hours taken down" : "Open hours taken down") : r.cancelled > 1 ? r.cancelled + " dates cancelled" : "Booking cancelled"); DAYS.clear(); await load(true); mine();
  }catch(_){ $("#iMsg").textContent = "Can't reach Storm Spaces. Try again."; $("#iMsg").classList.add("bad"); undo(); }
  finally{ BUSY = false; }
}
$("#iEdit").addEventListener("click", async () => { if (!INFO) return; const b = INFO; $("#infoDlg").close(); if (b.room !== S.room){ S.room = b.room; save(); draw(); } await openEdit(b); });
$("#iDel").addEventListener("click", () => cancelIt($("#iDel"), false, delLabel(false)));
$("#iDelAll").addEventListener("click", () => cancelIt($("#iDelAll"), true, delLabel(true)));
function showHours(b){   // open hours in the Uniform Room or Flight Simulator Room
  const can = b.mine || ROLE === "cadre";
  const days = b.series ? [...new Set((DATA.bookings || []).filter(x => x.series === b.series).map(x => dow(x.date)))].sort() : [];
  openInfo(`<dt>Room</dt><dd>${esc(roomFull(b.room))}</dd><dt>Open</dt><dd>${esc(shortDate(b.date))}, ${hhmm(b.start)} to ${hhmm(b.end)}</dd>${b.purpose !== "Open hours" ? `<dt>Note</dt><dd>${esc(b.purpose)}</dd>` : ""}<dt>Hosted by</dt><dd class="person">${face(b.host || keyOf(b.name), 40, b.name)}<span>${esc(b.name)}</span></dd>${b.series ? `<dt>Repeats</dt><dd>Every ${days.length > 1 ? daysLabel(days) : DOW[dow(b.date)]}</dd>` : ""}<dt></dt><dd>Walk in. No booking needed.</dd>`,
    esc(roomName(b.room)) + " open hours" + (b.mine ? '<span class="tag">Yours</span>' : ""), can && !(b.date < todayStr()));
}
function showBooking(b){
  INFO = b;
  if (lv(b) === "open"){ showHours(b); return; }
  const L = lvInfo(lv(b)), can = (b.mine || ROLE === "cadre") && (lv(b) !== "cadre" || ROLE === "cadre");
  const g = (b.guests || []).filter(k => PEOPLE[k]);
  // Bump from here (Captain Russell, 10 Dec 2026, from C/Marschang): tap a lower priority booking, then Bump this time.
  const bumpable = ME && !b.mine && RANK[lv(b)] < RANK[tier()] && !isPast(b.date, b.end - STEP);
  const days = b.series ? [...new Set((DATA.bookings || []).filter(x => x.series === b.series).map(x => dow(x.date)))].sort() : [];
  openInfo(`<dt>Room</dt><dd>${esc(roomFull(b.room))}</dd><dt>When</dt><dd>${esc(shortDate(b.date))}, ${hhmm(b.start)} to ${hhmm(b.end)}</dd><dt>Priority</dt><dd><b class="lvdot lv-${L.id}"></b>${esc(L.name)} (${esc(L.color)}), ${esc(L.who)}</dd><dt>Booked by</dt><dd class="person">${face(b.host || keyOf(b.name), 40, b.name)}<span>${esc(b.name)}</span></dd>${g.length ? `<dt>Attendees</dt><dd class="people">${g.map(k => `<span class="person">${face(k, 32)}<span>${esc(pName(k))}</span></span>`).join("")}</dd>` : ""}${b.series ? `<dt>Repeats</dt><dd>Every ${days.length > 1 ? daysLabel(days) : DOW[dow(b.date)]}</dd>` : ""}${bumpable ? `<dt></dt><dd class="bumprow"><button class="btn primary small" type="button" id="iBump">Bump this time</button><small>Your ${esc(lvInfo(tier()).name)} priority outranks ${esc(L.name)}. You'll pick your times and tell them why before anything changes.</small></dd>` : ""}`,
    esc(b.purpose) + (b.mine ? '<span class="tag">Yours</span>' : ""), can && !(b.date < todayStr()));
}

/* ---------- clicks on the grid ---------- */
$("#grid").addEventListener("click", e => {
  const ev = e.target.closest(".ev");
  if (ev){
    if (ev.dataset.id){ const b = (DATA.bookings || []).find(x => x.id === ev.dataset.id); if (b) showBooking(b); }
    else { INFO = null; const ci = classInfo(ev.dataset.cls);
      openInfo(`${ci ? `<dt>Class</dt><dd>${esc(ci.group)}</dd><dt>${ci.who.length > 1 ? "Instructors" : "Instructor"}</dt><dd class="people">${ci.who.map(k => `<span class="person">${face(k, 40)}<span>${esc(pName(k))}</span></span>`).join("")}</dd>` : ""}<dt>Room</dt><dd>AFROTC Classroom, Armory 141</dd><dt>When</dt><dd>${esc(shortDate(ev.dataset.d))}, ${hhmm(+ev.dataset.s)} to ${hhmm(+ev.dataset.e)}</dd><dt></dt><dd>Class time. The room can't be booked then.</dd>`, esc(ev.dataset.cls), false); }
    return;
  }
  if (NOCLICK){ NOCLICK = false; return; }
  const s = e.target.closest(".slot");
  if (s && !s.classList.contains("past") && !s.classList.contains("busy")) openBook(s.dataset.room, s.dataset.d, +s.dataset.m);
});

/* ---------- drag to pick a time (Week view, mouse or pen; Captain Russell, 9 Dec 2026) ---------- */
let DRAG = null, NOCLICK = false;
function dragLevel(){ return tier(); }
$("#grid").addEventListener("pointerdown", e => {
  if (e.pointerType === "touch" || e.button !== 0) return;
  const s = e.target.closest(".slot"); if (!s || s.classList.contains("past") || s.classList.contains("busy")) return;
  const lane = s.closest(".lane"), m = +s.dataset.m;
  e.preventDefault();
  DRAG = {lane, room:s.dataset.room, d:s.dataset.d, a:m, s:m, e:m + STEP, lvl:isHours(s.dataset.room) ? "open" : dragLevel(), moved:false};
  const box = document.createElement("div"); box.className = "dragsel"; box.setAttribute("aria-hidden", "true"); lane.appendChild(box); DRAG.box = box;
  dragPaint();
});
function dragPaint(){
  const {box, s, e} = DRAG;
  box.style.top = (s - OPEN) / (CLOSE - OPEN) * 100 + "%"; box.style.height = (e - s) / (CLOSE - OPEN) * 100 + "%";
  box.textContent = hhmm(s) + " to " + hhmm(e);
}
document.addEventListener("pointermove", e => {
  if (!DRAG) return;
  // A quiet refresh can redraw the grid mid-drag; a lane no longer on the page has no height,
  // which used to send the loops below to minus infinity and freeze the page (10 Dec 2026).
  if (!DRAG.lane.isConnected){ dragEnd(false); return; }
  const r = DRAG.lane.getBoundingClientRect();
  if (!(r.height > 0)) return;
  let m = OPEN + Math.floor(Math.min(Math.max(e.clientY - r.top, 0), r.height - 1) / r.height * N) * STEP;
  let s = Math.min(DRAG.a, m), en = Math.max(DRAG.a, m) + STEP;
  // grow from where the press started, and stop at anything that is not open
  let lo = DRAG.a, hi = DRAG.a + STEP;
  s = Math.max(s, OPEN); en = Math.min(en, CLOSE);
  while (lo > s && !isPast(DRAG.d, lo - STEP) && freeAt(DRAG.room, DRAG.d, lo - STEP, lo, DRAG.lvl)) lo -= STEP;
  while (hi < en && freeAt(DRAG.room, DRAG.d, hi, hi + STEP, DRAG.lvl)) hi += STEP;
  if (lo !== DRAG.s || hi !== DRAG.e){ DRAG.s = lo; DRAG.e = hi; DRAG.moved = true; dragPaint(); }
});
function dragEnd(open){
  if (!DRAG) return;
  const d = DRAG; DRAG = null; d.box.remove();
  if (REDRAW){ REDRAW = false; draw(); }
  if (!open) return;
  NOCLICK = true; setTimeout(() => { NOCLICK = false; }, 0);
  openBook(d.room, d.d, d.s, d.moved ? d.e : 0);
}
document.addEventListener("pointerup", () => dragEnd(true));
document.addEventListener("pointercancel", () => dragEnd(false));

/* ---------- toolbar ---------- */
function go(d){   // a range already seen draws at once and refreshes quietly; a new one dims until it loads
  DATE = d; rebuild();
  const known = covered(...range());
  $("#grid").classList.toggle("loading", !known);
  draw(); load(known);
}
const step = n => S.view === "month" ? addMonths(DATE, n) : add(DATE, 7 * n);
$("#prev").addEventListener("click", () => go(step(-1)));
$("#next").addEventListener("click", () => go(step(1)));
$("#today").addEventListener("click", () => go(todayStr()));
$("#pickBtn").addEventListener("click", e => { e.stopPropagation(); miniOpen($("#mini").hidden); });
$("#mini").addEventListener("click", e => {
  e.stopPropagation();
  const n = e.target.closest("[data-mm]"); if (n){ MINI = addMonths(MINI, +n.dataset.mm); miniDraw(); return; }
  const b = e.target.closest("[data-d]"); if (!b) return;
  miniOpen(false); S.view = "week"; save(); go(b.dataset.d);   // a picked day opens its week
});
document.addEventListener("click", e => { if (!$("#mini").hidden && !e.target.closest("#mini")) miniOpen(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#mini").hidden){ miniOpen(false); $("#pickBtn").focus(); } });
$("#grid").addEventListener("click", e => {   // month view: a week opens in the Week view
  const w = e.target.closest(".mo-w"); if (!w) return;
  S.view = "week"; save(); go(w.dataset.week);
});
$("#viewSeg").addEventListener("click", e => { const b = e.target.closest("button[data-view]"); if (!b || b.dataset.view === S.view) return; S.view = b.dataset.view; save(); go(DATE); });
$("#roomSeg").addEventListener("click", e => { const b = e.target.closest("button[data-room]"); if (!b) return; S.room = b.dataset.room; save(); draw(); });
wide.addEventListener("change", () => draw());
setInterval(() => { if (DATA && !document.hidden) draw(); }, 60000);   // moves the now line and greys out past slots
document.addEventListener("keydown", e => {
  if (e.target.closest("input, select, textarea, dialog") || e.altKey || e.ctrlKey || e.metaKey || $("#app").hidden) return;
  if (e.key === "ArrowLeft") $("#prev").click(); else if (e.key === "ArrowRight") $("#next").click();
});

/* ---------- upcoming bookings: yours, and ones you are invited to (Captain Russell, 10 Dec 2026) ---------- */
async function mine(){
  const box = $("#mineList");
  try{
    const r = await api({action:"mine"});
    if (!r.ok){ box.innerHTML = `<p class="hint">${esc(r.error || "Couldn't load your bookings.")}</p>`; return; }
    if (!r.bookings.length){ box.innerHTML = (ME ? '<p class="hint">No upcoming bookings.</p>' : '<p class="hint">Sign in to see your bookings.</p>'); return; }
    const rows = [], seen = {};
    r.bookings.forEach(b => { if (b.series){ if (seen[b.series]){ seen[b.series].n++; seen[b.series].last = b.date; return; } seen[b.series] = Object.assign({n:1, last:b.date}, b); rows.push(seen[b.series]); } else rows.push(b); });
    box.innerHTML = rows.map(b => `<div class="mrow"><span class="t">${b.n > 1 ? "Every " + DOW[dow(b.date)].slice(0, 3) + ", " + b.n + " dates from " + esc(shortDate(b.date)) : esc(shortDate(b.date))}, ${hhmm(b.start)} to ${hhmm(b.end)}</span><span>${esc(roomName(b.room))}</span><span class="p">${lv(b) === "open" ? (b.purpose === "Open hours" ? "Open hours" : "Open hours: " + esc(b.purpose)) : esc(b.purpose)}${b.invited && !b.mine ? `<span class="tag inv">Invited by ${esc(b.name)}</span>` : ""}</span><button class="btn small" type="button" data-go="${esc(b.date)}">Show</button></div>`).join("");
  }catch(_){ box.innerHTML = '<p class="hint">Can\'t reach Storm Spaces.</p>'; }
}
$("#mineList").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b){ go(b.dataset.go); window.scrollTo({top:0, behavior:reduce ? "auto" : "smooth"}); } });
$("#mineFold").addEventListener("toggle", () => { if ($("#mineFold").open) mine(); });

/* ---------- sign in ---------- */
const ss = k => { try{ return sessionStorage.getItem(k) || ""; }catch(_){ return ""; } };
async function keys(){
  const SI = window.D250SignIn, role = SI ? SI.role() : "";
  const admin = ss("d250-admin-pass") || ss("d250-cadre-pass"), docs = ss("d250-docs-pass");
  if (role === "cadre" && admin){ ROLE = "cadre"; KEY = await sha(admin); CADET_KEY = docs ? await sha(docs) : ""; return true; }
  if (docs){ ROLE = "cadet"; KEY = await sha(docs); return true; }
  return false;
}
async function openApp(){
  $("#loading").hidden = true; $("#lockwrap").hidden = true; $("#app").hidden = false;
  draw();
  if (LOCAL && ME) ROLE = ME.role;
  PF.shareKeys();
  // Cadre: keep the script's cadet fingerprint current (first set up, or after a cadet password change).
  if (ROLE === "cadre" && CADET_KEY && !LOCAL){ try{ const r = await api({action:"setup", cadet:CADET_KEY, cadre:KEY, old:KEY}); if (r.ok) SETUP_TRIED = true; }catch(_){} }
  load(); poll(); if ($("#mineFold").open) mine();
}
function showLock(msg){
  $("#loading").hidden = true; $("#app").hidden = true; $("#lockwrap").hidden = false;
  if (msg) $("#lockMsg").textContent = msg;
  PF.mount($("#pfBox"), {async onDone(p){ ME = p; try{ PF.badge && PF.badge(); }catch(_){} await keys(); openApp(); }});
}
async function start(){
  if (!SPACES_URL && !LOCAL){ $("#loading").hidden = true; $("#lockwrap").hidden = false; $("#pfBox").hidden = true;
    $("#lockMsg").textContent = "Storm Spaces isn't open yet. Check back soon."; return; }
  const SI = window.D250SignIn;
  if (SI && !LOCAL){ try{ await SI.resume(); }catch(_){} try{ await SI.sync(); }catch(_){} }
  ME = PF.get();
  if (!ME){ showLock(); return; }
  if (LOCAL){ ROLE = ME.role; KEY = "local"; openApp(); return; }
  await keys(); if (!ROLE) ROLE = ME.role;
  openApp();
  PF.check().then(p => { if (p && ME && p.key === ME.key){ ME = p; } });
}
start();
})();
