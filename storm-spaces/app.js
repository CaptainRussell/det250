/* Storm Spaces (Storm HQ, Det 250; Captain Russell, Dec 2026, asked for by the cadet A6/DT).
   Reservations for the AFROTC Classroom (Armory 141) and the Cadet Conference Room
   (Armory 101), live for everyone: the bookings sit in a private Google Sheet behind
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
   on the device that made it (a random owner secret in localStorage) or by cadre.
   Repeat (Captain Russell, 9 Dec 2026, for weekly battle rhythm items): Doesn't repeat,
   Every week until a date, or the semester (every week on that weekday over the same
   weeks as the AFAS classes, skipping spring break; TERMS from the script, TERMS_LOCAL
   here as the fallback). One request books every date; if some are taken the page lists
   them and offers to book the open ones. A repeat shares a series id, so it can be
   cancelled from one date on, and My bookings shows it as one row.
   State in localStorage d250-spaces-v1: view, room, name, owner. */
(function(){
"use strict";
const SPACES_URL = "https://script.google.com/macros/s/AKfycbwkDrEohIm1xtL7oYONKSoN5p-LQaDz2IaD99OQkjFVof66edOZp4C-IJ6yvvKwKbAW5A/exec";
const QS = new URLSearchParams(location.search);
const LOCAL = QS.get("local") === "1";
const ROOMS = [{id:"141", name:"AFROTC Classroom"}, {id:"101", name:"Cadet Conference Room"}];
const OPEN = 360, CLOSE = 1320, STEP = 30, N = (CLOSE - OPEN) / STEP;
const POLL = 30000, MAX_REPEAT = 60;
const TERMS_LOCAL = [{name:"Spring 2027", from:"2027-01-19", to:"2027-05-07", skip:[["2027-03-15","2027-03-19"]]}];
const terms = () => (DATA && DATA.terms) || TERMS_LOCAL;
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
const monday = d => add(d, -((dow(d) + 6) % 7));
function todayStr(){ const n = new Date(); return n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0") + "-" + String(n.getDate()).padStart(2, "0"); }
function nowMin(){ const n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
const hhmm = m => String(Math.floor(m / 60)).padStart(2, "0") + String(m % 60).padStart(2, "0");
const longDate = d => { const t = parse(d); return DOW[t.getUTCDay()] + ", " + MON[t.getUTCMonth()] + " " + t.getUTCDate() + ", " + t.getUTCFullYear(); };
const shortDate = d => { const t = parse(d); return DOW[t.getUTCDay()].slice(0, 3) + " " + t.getUTCDate() + " " + MON[t.getUTCMonth()].slice(0, 3); };
const roomName = id => (ROOMS.find(r => r.id === id) || {}).name || "";

/* ---------- saved state ---------- */
const SKEY = "d250-spaces-v1";
const S = (() => { try{ return JSON.parse(localStorage.getItem(SKEY)) || {}; }catch(_){ return {}; } })();
if (!S.owner){ const a = new Uint8Array(16); crypto.getRandomValues(a); S.owner = Array.from(a, b => b.toString(16).padStart(2, "0")).join(""); }
S.view = "week";   // always open on the Week view (Captain Russell, 9 Dec 2026)
if (!ROOMS.some(r => r.id === S.room)) S.room = "141";
const save = () => { try{ localStorage.setItem(SKEY, JSON.stringify({view:S.view, room:S.room, name:S.name || "", owner:S.owner})); }catch(_){} };
save();

let DATE = QS.get("date") && /^\d{4}-\d{2}-\d{2}$/.test(QS.get("date")) ? QS.get("date") : todayStr();
let KEY = "", ROLE = "", CADET_KEY = "", DATA = null, TIMER = 0, BUSY = false;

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
  const pub = b => ({id:b.id, room:b.room, date:b.date, start:b.start, end:b.end, name:b.name, purpose:b.purpose, series:b.series || "", mine:b.owner === q.owner});
  const role = QS.get("cadre") === "1" ? "cadre" : "cadet", t = todayStr();
  if (q.action === "setup") return {ok:true};
  if (q.action === "list") return {ok:true, role, today:t, now:nowMin(), from:q.from, to:q.to,
    bookings:live.filter(b => b.date >= q.from && b.date <= q.to).map(pub), classes:SEED, terms:TERMS_LOCAL};
  if (q.action === "mine") return {ok:true, bookings:live.filter(b => b.owner === q.owner && b.date >= t).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start).map(pub)};
  if (q.action === "book"){
    if (!q.name || !q.purpose) return {ok:false, error:"Enter your name and what it's for."};
    const dates = (q.dates && q.dates.length ? q.dates : [q.date]).slice().sort();
    if (dates[0] < t || (dates[0] === t && q.start < nowMin() - STEP)) return {ok:false, error:"That time has already passed."};
    const taken = [], open = [];
    dates.forEach(d => {
      const c = SEED.find(c => c.room === q.room && classOn(c, d) && c.start < q.end && q.start < c.end);
      const o = c ? null : live.find(b => b.room === q.room && b.date === d && b.start < q.end && q.start < b.end);
      if (c) taken.push({date:d, why:c.title + " " + hhmm(c.start) + " to " + hhmm(c.end)});
      else if (o) taken.push({date:d, why:o.name + " " + hhmm(o.start) + " to " + hhmm(o.end)});
      else open.push(d);
    });
    if (taken.length && (!q.skipTaken || !open.length)) return {ok:false, taken,
      error:dates.length === 1 ? "Already taken: " + taken[0].why + " in Room " + q.room + "." : taken.length + " of the " + dates.length + " dates are taken in Room " + q.room + "."};
    const series = open.length > 1 ? "S" + Math.random().toString(16).slice(2, 9) : "";
    const made = open.map(d => ({id:Math.random().toString(16).slice(2, 10), room:q.room, date:d, start:q.start, end:q.end, name:q.name, purpose:q.purpose, owner:q.owner, series}));
    db.b.push(...made); put(); return {ok:true, booked:made.length, skipped:taken, series, booking:pub(made[0])};
  }
  if (q.action === "cancel"){
    const b = live.find(b => b.id === q.id); if (!b) return {ok:false, gone:true, error:"That booking is already gone."};
    if (b.owner !== q.owner && role !== "cadre") return {ok:false, error:"Only the person who booked it, or cadre, can cancel it."};
    const list = q.all && b.series ? live.filter(x => x.series === b.series && x.date >= b.date) : [b];
    list.forEach(x => { x.x = 1; }); put(); return {ok:true, cancelled:list.length};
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
  body = Object.assign({key:KEY, owner:S.owner}, body);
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
  (DATA.bookings || []).forEach(b => { if (b.room === room && b.date === d) out.push({kind:"book", start:b.start, end:b.end, title:b.purpose, b}); });
  return out.sort((a, b) => a.start - b.start);
}
const isPast = (d, m) => { const t = todayStr(); return d < t || (d === t && m + STEP <= nowMin()); };
const freeAt = (room, d, s, e) => !items(room, d).some(i => i.start < e && s < i.end);

/* ---------- range on screen ---------- */
function range(){
  if (S.view === "week"){ const m = monday(DATE); return [m, add(m, 4)]; }
  return [DATE, DATE];
}
function days(){ const [a] = range(); return S.view === "week" ? [0,1,2,3,4].map(i => add(a, i)) : [DATE]; }

/* ---------- draw ---------- */
function evHtml(it, d, horiz){
  const pos = horiz
    ? `left:calc(${(it.start - OPEN) / (CLOSE - OPEN) * 100}% + 2px);width:calc(${(it.end - it.start) / (CLOSE - OPEN) * 100}% - 4px)`
    : `top:calc(${(it.start - OPEN) / (CLOSE - OPEN) * 100}% + 1px);height:calc(${(it.end - it.start) / (CLOSE - OPEN) * 100}% - 2px)`;
  const time = hhmm(it.start) + " to " + hhmm(it.end), short = hhmm(it.start) + "-" + hhmm(it.end);
  const narrow = horiz && it.end - it.start < 80 ? " narrow" : "", tshow = narrow ? hhmm(it.start) : short;
  const past = d < todayStr() || (d === todayStr() && it.end <= nowMin());
  if (it.kind === "cls") return `<button type="button" class="ev cls${narrow}${past ? " past" : ""}" style="${pos}" data-cls="${esc(it.title)}" data-d="${d}" data-s="${it.start}" data-e="${it.end}" title="${esc(it.title + ", " + time)}"><b>${esc(it.title)}</b><span>${tshow}</span></button>`;
  const b = it.b, mine = b.mine;
  return `<button type="button" class="ev book${narrow}${mine ? " mine" : ""}${past ? " past" : ""}" style="${pos}" data-id="${esc(b.id)}" title="${esc(b.purpose + ", " + b.name + ", " + time)}"><b>${esc(b.purpose)}</b><span class="who">${esc(b.name)}</span><span>${tshow}</span></button>`;
}
function laneHtml(room, d, horiz){
  const its = items(room, d);
  let s = `<div class="slots" style="grid-template-${horiz ? "columns" : "rows"}:repeat(${N},minmax(0,1fr))">`;
  for (let m = OPEN; m < CLOSE; m += STEP){
    const past = isPast(d, m), busy = its.some(i => i.start < m + STEP && m < i.end);
    const lab = (past ? "Past: " : busy ? "Taken: " : "Book ") + "Room " + room + ", " + shortDate(d) + ", " + hhmm(m);
    s += `<button type="button" class="slot${past ? " past" : ""}${busy ? " busy" : ""}" data-room="${room}" data-d="${d}" data-m="${m}" aria-label="${lab}"${past || busy ? ' tabindex="-1"' : ""}></button>`;
  }
  s += "</div>" + its.map(it => evHtml(it, d, horiz)).join("");
  if (d === todayStr()){
    const n = nowMin();
    if (n >= OPEN && n <= CLOSE) s += `<div class="now" style="${horiz ? "left" : "top"}:${(n - OPEN) / (CLOSE - OPEN) * 100}%" aria-hidden="true"></div>`;
  }
  return `<div class="lane" data-room="${room}" data-d="${d}">${s}</div>`;
}
function draw(){
  const g = $("#grid");
  const ds = days();
  if (S.view === "day" && wide.matches){
    let h = `<div class="tl" style="--hrs:${(CLOSE - OPEN) / 60}"><div class="tl-row tl-h"><div class="corner">Room</div><div class="hours" style="grid-template-columns:repeat(${(CLOSE - OPEN) / 60},1fr)">`;
    for (let m = OPEN; m < CLOSE; m += 60) h += `<span>${hhmm(m)}</span>`;
    h += "</div></div>";
    ROOMS.forEach(r => { h += `<div class="tl-row"><div class="rl"><b>${esc(r.name)}</b><span>Armory ${r.id}</span></div>${laneHtml(r.id, DATE, true)}</div>`; });
    g.innerHTML = h + "</div>";
  } else {
    const cols = S.view === "week" ? ds.map(d => ({d, room:S.room, head:`<b>${DOW[dow(d)].slice(0, 3)}</b><span>${parse(d).getUTCDate()} ${MON[parse(d).getUTCMonth()].slice(0, 3)}</span>`}))
      : ROOMS.map(r => ({d:DATE, room:r.id, head:`<b>${esc(r.name)}</b><span>Armory ${r.id}</span>`}));
    let h = `<div class="vt${cols.length > 3 && !wide.matches ? " dense" : ""}" style="--cols:${cols.length};--n:${N}"><div class="vt-h"><div></div>`;
    cols.forEach(c => { h += `<div class="${S.view === "week" && c.d === todayStr() ? "today" : ""}">${c.head}</div>`; });
    h += `</div><div class="vt-b"><div class="times">`;
    for (let m = OPEN; m < CLOSE; m += 60) h += `<span style="top:${(m - OPEN) / (CLOSE - OPEN) * 100}%">${hhmm(m)}</span>`;
    h += "</div>" + cols.map(c => laneHtml(c.room, c.d, false)).join("") + "</div></div>";
    g.innerHTML = h;
  }
  // header
  if (S.view === "week"){ const [a, b] = range(); const A = parse(a), B = parse(b);
    $("#when").textContent = "Week of " + MON[A.getUTCMonth()].slice(0, 3) + " " + A.getUTCDate() + " to " + (A.getUTCMonth() !== B.getUTCMonth() ? MON[B.getUTCMonth()].slice(0, 3) + " " : "") + B.getUTCDate() + ", " + B.getUTCFullYear(); }
  else $("#when").textContent = longDate(DATE);
  $("#pick").value = DATE;
  document.querySelectorAll("#viewSeg button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === S.view)));
  const rs = $("#roomSeg"); rs.hidden = S.view !== "week";
  rs.innerHTML = ROOMS.map(r => `<button type="button" data-room="${r.id}" aria-pressed="${r.id === S.room}" title="Armory ${r.id}">${esc(r.name)}</button>`).join("");
  $("#prev").setAttribute("aria-label", S.view === "week" ? "Previous week" : "Previous day");
  $("#next").setAttribute("aria-label", S.view === "week" ? "Next week" : "Next day");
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
      live(false, r.setup ? "Not set up yet" : "Can't load");
      if (!quiet) toast(r.error || "Couldn't load the schedule.", true);
      return;
    }
    if (range()[0] !== from || range()[1] !== to) return;   // the reader moved on while it loaded
    DATA = r; draw();
    const n = new Date(); live(true, "Live · updated " + hhmm(n.getHours() * 60 + n.getMinutes()));
  }catch(_){ live(false, "Can't reach Storm Spaces. Retrying."); }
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
const B = {room:"141", date:"", start:OPEN};
function fillTimes(){
  const st = $("#bStart");
  st.innerHTML = ""; for (let m = OPEN; m < CLOSE; m += STEP){
    const ok = !isPast(B.date, m) && (!DATA_COVERS(B.date) || freeAt(B.room, B.date, m, m + STEP));
    st.insertAdjacentHTML("beforeend", `<option value="${m}"${ok ? "" : " disabled"}>${hhmm(m)}${ok ? "" : " (taken)"}</option>`);
  }
  st.value = String(B.start);
  fillEnd();
}
function fillEnd(){
  const en = $("#bEnd"), prev = +en.value || 0; en.innerHTML = "";
  let last = B.start + STEP;
  if (DATA_COVERS(B.date)) while (last < CLOSE && freeAt(B.room, B.date, B.start, last + STEP)) last += STEP;
  else last = CLOSE;
  for (let m = B.start + STEP; m <= last; m += STEP) en.insertAdjacentHTML("beforeend", `<option value="${m}">${hhmm(m)}</option>`);
  const want = prev > B.start && prev <= last ? prev : Math.min(B.start + 60, last);
  en.value = String(want);
  check();
}
const DATA_COVERS = d => !!DATA && d >= DATA.from && d <= DATA.to;
function check(){
  const m = $("#bMsg"); m.classList.remove("bad"); m.textContent = "";
  const s = B.start, e = +$("#bEnd").value;
  if (isPast(B.date, s)){ m.textContent = "That time has already passed."; m.classList.add("bad"); }
  else if (DATA_COVERS(B.date) && !freeAt(B.room, B.date, s, e)){ m.textContent = "Room " + B.room + " is taken then. Pick another time."; m.classList.add("bad"); }
  else m.textContent = "Room " + B.room + ", " + shortDate(B.date) + ", " + hhmm(s) + " to " + hhmm(e) + "." + repeatLine(repeatDates());
  if (!B.skip) $("#bGo").textContent = "Book it";
}
/* ---------- repeat ---------- */
const inSkip = (t, d) => (t.skip || []).some(r => d >= r[0] && d <= r[1]);
function termDates(t, d){   // every week on d's weekday over the term's weeks, from d (or the term's first such day)
  let x = d; while (x < t.from) x = add(x, 7);
  const out = []; for (; x <= t.to && out.length < MAX_REPEAT; x = add(x, 7)) if (!inSkip(t, x)) out.push(x);
  return out;
}
function repeatDates(){
  const v = $("#bRep").value;
  if (v === "week"){ const u = $("#bUntil").value, out = [];
    for (let x = B.date; u && x <= u && out.length < MAX_REPEAT; x = add(x, 7)) out.push(x);
    return out.length ? out : [B.date]; }
  if (v.startsWith("term:")){ const t = terms()[+v.slice(5)]; return t ? termDates(t, B.date) : [B.date]; }
  return [B.date];
}
function fillRepeat(keep){
  const sel = $("#bRep"), was = keep ? sel.value : "", day = DOW[dow(B.date)];
  let h = '<option value="">Doesn\'t repeat</option><option value="week">Every ' + day + ' until a date</option>';
  terms().forEach((t, i) => { if (B.date <= t.to) h += `<option value="term:${i}">Every ${day}, ${esc(t.name)} semester</option>`; });
  sel.innerHTML = h;
  sel.value = [...sel.options].some(o => o.value === was) ? was : "";
  const u = $("#bUntil"); u.min = add(B.date, 7);
  if (!u.value || u.value <= B.date){ const t = terms().find(t => B.date >= t.from && B.date <= t.to); u.value = t ? t.to : add(B.date, 7 * 8); }
  $("#bUntilWrap").hidden = sel.value !== "week";
}
function repeatLine(ds){
  if (ds.length < 2) return "";
  const v = $("#bRep").value, t = v.startsWith("term:") ? terms()[+v.slice(5)] : null;
  return " Every " + DOW[dow(ds[0])] + ", " + ds.length + " dates, " + shortDate(ds[0]) + " to " + shortDate(ds[ds.length - 1]) + (t && (t.skip || []).length ? ", skips break weeks" : "") + ".";
}
$("#bRep").addEventListener("change", () => { $("#bUntilWrap").hidden = $("#bRep").value !== "week"; B.skip = false; check(); });
$("#bUntil").addEventListener("change", () => { B.skip = false; check(); });

function roomBtns(){
  $("#bRoom").innerHTML = ROOMS.map(r => `<button type="button" data-room="${r.id}" aria-pressed="${r.id === B.room}">${esc(r.name)}<small>Armory ${r.id}</small></button>`).join("");
}
async function openBook(room, d, m){
  B.room = room; B.date = d; B.start = m; B.skip = false; $("#bRep").value = ""; $("#bUntil").value = "";
  if (!DATA_COVERS(d)) await loadFor(d);
  roomBtns(); $("#bDate").value = d; $("#bName").value = S.name || ""; $("#bWhy").value = "";
  $("#bEnd").innerHTML = ""; fillRepeat(false); fillTimes();
  $("#bGo").disabled = false; $("#bGo").textContent = "Book it";
  $("#bookDlg").showModal();
  (S.name ? $("#bWhy") : $("#bName")).focus();
}
async function loadFor(d){   // the dialog moved to a date outside the loaded range
  try{ const r = await api({action:"list", from:d, to:d}); if (r.ok){ DATA = Object.assign({}, r, {bookings:r.bookings, classes:r.classes}); } }catch(_){}
}
$("#bRoom").addEventListener("click", e => { const b = e.target.closest("button[data-room]"); if (!b) return; B.room = b.dataset.room; B.skip = false; roomBtns(); fillTimes(); });
$("#bDate").addEventListener("change", async e => { if (!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return; B.date = e.target.value; B.skip = false; if (!DATA_COVERS(B.date)) await loadFor(B.date); fillRepeat(true); fillTimes(); });
$("#bStart").addEventListener("change", e => { B.start = +e.target.value; B.skip = false; fillEnd(); });
$("#bEnd").addEventListener("change", () => { B.skip = false; check(); });
$("#bCancel").addEventListener("click", () => { $("#bookDlg").close(); restore(); });
$("#bookForm").addEventListener("submit", async ev => {
  ev.preventDefault();
  const name = $("#bName").value.trim(), purpose = $("#bWhy").value.trim(), m = $("#bMsg");
  if (!name || !purpose){ m.textContent = "Enter your name and what it's for."; m.classList.add("bad"); return; }
  S.name = name; save();
  const go = $("#bGo"); go.disabled = true; go.textContent = "Booking…"; BUSY = true;
  try{
    const dates = repeatDates();
    const r = await api({action:"book", room:B.room, date:B.date, dates, skipTaken:!!B.skip, start:B.start, end:+$("#bEnd").value, name, purpose});
    if (!r.ok){
      const tk = Array.isArray(r.taken) ? r.taken : [];
      if (dates.length > 1 && tk.length && tk.length < dates.length){   // some dates of a repeat are taken: offer the rest
        m.innerHTML = esc(r.error) + "<ul>" + tk.slice(0, 6).map(x => `<li>${esc(shortDate(x.date))}: ${esc(x.why)}</li>`).join("") + (tk.length > 6 ? `<li>and ${tk.length - 6} more</li>` : "") + "</ul>";
        m.classList.add("bad"); B.skip = true; go.textContent = "Book the " + (dates.length - tk.length) + " open dates"; return;
      }
      m.textContent = r.error || "That didn't save. Try again."; m.classList.add("bad");
      if (r.taken && dates.length === 1){ await loadFor(B.date); fillTimes(); m.textContent = r.error; m.classList.add("bad"); }
      return; }
    $("#bookDlg").close();
    if (dates.length > 1 && r.booked == null) toast("Only the first date was booked. The Storm Spaces script needs its update (Deploy > Manage deployments > New version).", true);
    else if (dates.length > 1) toast("Booked " + r.booked + " dates: Room " + B.room + ", every " + DOW[dow(r.booking.date)] + ", " + hhmm(r.booking.start) + " to " + hhmm(r.booking.end) + (r.skipped && r.skipped.length ? " (" + r.skipped.length + " taken dates skipped)" : ""));
    else toast("Booked: Room " + B.room + ", " + shortDate(B.date) + ", " + hhmm(r.booking.start) + " to " + hhmm(r.booking.end));
    if (B.date !== DATE && !(S.view === "week" && B.date >= range()[0] && B.date <= range()[1])){ DATE = B.date; }
    if (S.view === "week" && B.room !== S.room){ S.room = B.room; save(); }
    await load(true); mine();
  }catch(_){ m.textContent = "Can't reach Storm Spaces. Check your connection and try again."; m.classList.add("bad"); }
  finally{ go.disabled = false; if (!B.skip) go.textContent = "Book it"; BUSY = false; }
});
function restore(){ if (DATA && (DATA.from !== range()[0] || DATA.to !== range()[1])) load(true); }

/* ---------- details dialog ---------- */
let INFO = null;
function openInfo(html, title, del){
  $("#infoT").innerHTML = title; $("#infoFacts").innerHTML = html; $("#iMsg").textContent = "";
  const d = $("#iDel"); d.hidden = !del; d.dataset.armed = ""; d.textContent = INFO && INFO.series ? "Cancel this date" : "Cancel booking"; d.disabled = false;
  const a = $("#iDelAll"); a.hidden = !(del && INFO && INFO.series); a.dataset.armed = ""; a.textContent = "Cancel this and later dates"; a.disabled = false;
  $("#infoDlg").showModal(); $("#iClose").focus();
}
$("#iClose").addEventListener("click", () => $("#infoDlg").close());
async function cancelIt(btn, all, label){
  if (!btn.dataset.armed){ btn.dataset.armed = "1"; btn.textContent = "Press again to cancel"; return; }
  btn.disabled = true; btn.textContent = "Cancelling…"; BUSY = true;
  const undo = () => { btn.disabled = false; btn.dataset.armed = ""; btn.textContent = label; };
  try{
    const r = await api({action:"cancel", id:INFO.id, all});
    if (!r.ok && !r.gone){ $("#iMsg").textContent = r.error || "That didn't work."; $("#iMsg").classList.add("bad"); undo(); return; }
    $("#infoDlg").close(); toast(r.cancelled > 1 ? r.cancelled + " dates cancelled" : "Booking cancelled"); await load(true); mine();
  }catch(_){ $("#iMsg").textContent = "Can't reach Storm Spaces. Try again."; $("#iMsg").classList.add("bad"); undo(); }
  finally{ BUSY = false; }
}
$("#iDel").addEventListener("click", () => cancelIt($("#iDel"), false, INFO && INFO.series ? "Cancel this date" : "Cancel booking"));
$("#iDelAll").addEventListener("click", () => cancelIt($("#iDelAll"), true, "Cancel this and later dates"));
function showBooking(b){
  INFO = b;
  const can = b.mine || ROLE === "cadre";
  openInfo(`<dt>Room</dt><dd>${esc(roomName(b.room))}, Armory ${esc(b.room)}</dd><dt>When</dt><dd>${esc(shortDate(b.date))}, ${hhmm(b.start)} to ${hhmm(b.end)}</dd><dt>Booked by</dt><dd>${esc(b.name)}</dd>${b.series ? `<dt>Repeats</dt><dd>Every ${DOW[dow(b.date)]}</dd>` : ""}`,
    esc(b.purpose) + (b.mine ? '<span class="tag">Yours</span>' : ""), can && !(b.date < todayStr()));
}

/* ---------- clicks on the grid ---------- */
$("#grid").addEventListener("click", e => {
  const ev = e.target.closest(".ev");
  if (ev){
    if (ev.dataset.id){ const b = (DATA.bookings || []).find(x => x.id === ev.dataset.id); if (b) showBooking(b); }
    else { INFO = null; openInfo(`<dt>Room</dt><dd>AFROTC Classroom, Armory 141</dd><dt>When</dt><dd>${esc(shortDate(ev.dataset.d))}, ${hhmm(+ev.dataset.s)} to ${hhmm(+ev.dataset.e)}</dd><dt></dt><dd>Class time. The room can't be booked then.</dd>`, esc(ev.dataset.cls), false); }
    return;
  }
  const s = e.target.closest(".slot");
  if (s && !s.classList.contains("past") && !s.classList.contains("busy")) openBook(s.dataset.room, s.dataset.d, +s.dataset.m);
});

/* ---------- toolbar ---------- */
function go(d){ DATE = d; DATA = null; draw(); load(); }
$("#prev").addEventListener("click", () => go(add(DATE, S.view === "week" ? -7 : -1)));
$("#next").addEventListener("click", () => go(add(DATE, S.view === "week" ? 7 : 1)));
$("#today").addEventListener("click", () => go(todayStr()));
$("#pickBtn").addEventListener("click", () => {   // open the calendar from the button itself, not by clicking a hidden box
  const p = $("#pick");
  try{ if (p.showPicker){ p.showPicker(); return; } }catch(_){}
  p.style.pointerEvents = "auto"; p.focus(); p.click(); p.style.pointerEvents = "";
});
$("#pick").addEventListener("change", e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) go(e.target.value); });
$("#viewSeg").addEventListener("click", e => { const b = e.target.closest("button[data-view]"); if (!b || b.dataset.view === S.view) return; S.view = b.dataset.view; save(); go(DATE); });
$("#roomSeg").addEventListener("click", e => { const b = e.target.closest("button[data-room]"); if (!b) return; S.room = b.dataset.room; save(); draw(); });
wide.addEventListener("change", () => draw());
setInterval(() => { if (DATA && !document.hidden) draw(); }, 60000);   // moves the now line and greys out past slots
document.addEventListener("keydown", e => {
  if (e.target.closest("input, select, textarea, dialog") || e.altKey || e.ctrlKey || e.metaKey || $("#app").hidden) return;
  if (e.key === "ArrowLeft") $("#prev").click(); else if (e.key === "ArrowRight") $("#next").click();
});

/* ---------- my bookings ---------- */
async function mine(){
  const box = $("#mineList");
  try{
    const r = await api({action:"mine"});
    if (!r.ok){ box.innerHTML = `<p class="hint">${esc(r.error || "Couldn't load your bookings.")}</p>`; return; }
    if (!r.bookings.length){ box.innerHTML = '<p class="hint">No upcoming bookings from this device.</p>'; return; }
    const rows = [], seen = {};
    r.bookings.forEach(b => { if (b.series){ if (seen[b.series]){ seen[b.series].n++; seen[b.series].last = b.date; return; } seen[b.series] = Object.assign({n:1, last:b.date}, b); rows.push(seen[b.series]); } else rows.push(b); });
    box.innerHTML = rows.map(b => `<div class="mrow"><span class="t">${b.n > 1 ? "Every " + DOW[dow(b.date)].slice(0, 3) + ", " + b.n + " dates from " + esc(shortDate(b.date)) : esc(shortDate(b.date))}, ${hhmm(b.start)} to ${hhmm(b.end)}</span><span>${esc(roomName(b.room))}</span><span class="p">${esc(b.purpose)}</span><button class="btn small" type="button" data-go="${esc(b.date)}">Show</button></div>`).join("");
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
  // Cadre: keep the script's cadet fingerprint current (first set up, or after a cadet password change).
  if (ROLE === "cadre" && CADET_KEY && !LOCAL){ try{ const r = await api({action:"setup", cadet:CADET_KEY, cadre:KEY, old:KEY}); if (r.ok) SETUP_TRIED = true; }catch(_){} }
  load(); poll(); if ($("#mineFold").open) mine();
}
async function start(){
  if (LOCAL){ ROLE = QS.get("cadre") === "1" ? "cadre" : "cadet"; KEY = "local"; openApp(); return; }
  if (!SPACES_URL){ $("#loading").hidden = true; $("#lockwrap").hidden = false; $("#unlock").hidden = true;
    $("#lockMsg").textContent = "Storm Spaces isn't open yet. Check back soon."; return; }
  const SI = window.D250SignIn;
  if (SI){ try{ await SI.resume(); }catch(_){} try{ await SI.sync(); }catch(_){} }
  if (await keys()){ openApp(); return; }
  $("#loading").hidden = true; $("#lockwrap").hidden = false; $("#pw").focus();
}
$("#unlock").addEventListener("submit", async ev => {
  ev.preventDefault();
  const pw = $("#pw").value, btn = $("#go"), err = $("#err"), SI = window.D250SignIn;
  btn.disabled = true; btn.textContent = "Checking…"; err.textContent = "";
  try{
    const role = SI ? await SI.adopt(pw) : "";
    if ((role === "cadre" || role === "cadet") && await keys()){ openApp(); return; }
    err.textContent = "That password didn't work. Try again.";
    const l = $("#lock"); l.classList.remove("shake"); void l.offsetWidth; l.classList.add("shake");
  }catch(_){ err.textContent = "That password didn't work. Try again."; }
  finally{ btn.disabled = false; btn.textContent = "Unlock"; }
});
start();
})();
