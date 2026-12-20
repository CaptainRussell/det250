/* Storm Front: a seat's screen (weeks 2 and 3). Join the White Cell's room with its code, take one or more seats
   on one side, then see only what that side sees and order only the units your seats own. Every edit is
   sent to the White Cell laptop, which keeps the one draft per side and sends it back to the whole staff.
   Seats mark themselves Done; the JFACC commits the side's orders or sends them back with a note.
   localStorage d250-storm-front-play-v1 keeps your name and last room; sessionStorage d250-storm-front-cid
   keeps this tab's id, so a reload rejoins with the same seats (and two tabs can test two seats). */
(function () {
"use strict";
var E = window.SFEngine, NAME = E.SIDE_NAME, esc = SFUI.esc, SEAT = SFUI.SEAT_NAME;
var KEY = "d250-storm-front-play-v1", CID = "d250-storm-front-cid";
var LOCAL = /[?&]local=1/.test(location.search);
var $ = function (id) { return document.getElementById(id); };

var P = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
function saveP() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} }
/* the seat bench (bench/) opens every seat in one tab: ?cid= gives each frame its own identity, ?name= and
   ?seat=usa:A2 join and take that seat without the picker */
var QP = new URLSearchParams(location.search);
if (QP.get("bench") === "1") document.documentElement.classList.add("bench");
var BENCH_SEATS = (QP.get("seat") || "").split(",").filter(Boolean), benchDone = !BENCH_SEATS.length;
var cid = QP.get("cid") ? "b-" + QP.get("cid").replace(/[^a-z0-9-]/gi, "").slice(0, 30) : sessionStorage.getItem(CID);
if (!cid) { cid = "c" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); sessionStorage.setItem(CID, cid); }
var prof = window.D250Profile && D250Profile.get();
var room = ((new URLSearchParams(location.search)).get("room") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);

/* a seat holder's face: the org chart photo of the Storm HQ profile that joined with it (Captain Russell, 16 Dec 2026) */
function faceOf(key, px) { return key && window.D250Profile && D250Profile.face ? D250Profile.face(key, px) : ""; }
function seatFace(k, px) { return faceOf(S.seatKeys && S.seatKeys[k], px); }
var S = null, G = null, D = null, net = null, picking = false, got = 0, localAt = 0, note = "", lastSig = "", pendingDraw = false;

/* ---------- joining ---------- */
function joinForm(msg) {
  showGame(false);
  $("gate").innerHTML = '<div class="card"><h2>Join a Storm Front match</h2><form id="joinForm">' +
    (msg ? '<p class="banner">' + esc(msg) + "</p>" : "") +
    '<label class="fld">Room code<input class="textin code" id="jCode" maxlength="4" autocomplete="off" autocapitalize="characters" value="' + esc(room || "") + '" required></label>' +
    '<label class="fld">Your name<input class="textin" id="jName" maxlength="40" value="' + esc((prof && prof.name) || P.name || "") + '" required></label>' +
    '<p class="note">The White Cell has the room code on its laptop. ' + (prof ? "Your name comes from your Storm HQ sign-in." : "Signed in to Storm HQ, your name fills in by itself.") + "</p>" +
    '<div class="row"><button type="submit" class="btn go">Join</button></div></form></div>';
  $("joinForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var c = $("jCode").value.toUpperCase().replace(/[^A-Z]/g, ""), n = $("jName").value.trim();
    if (c.length !== 4 || !n) return;
    P.name = n; P.room = c; saveP(); room = c;
    var u = new URL(location.href); u.searchParams.set("room", c); history.replaceState(null, "", u.href);
    connect();
  });
}
function myName() { return QP.get("name") || (prof && prof.name) || P.name || "Cadet"; }
function connect() {
  $("gate").hidden = false;
  $("gate").innerHTML = '<div class="card"><h2>Joining room ' + esc(room) + '</h2><p class="note">Connecting to the White Cell laptop.</p></div>';
  $("roomTxt").textContent = "Room " + room;
  var stuck = setTimeout(function () { if (!S) $("gate").innerHTML = '<div class="card"><h2>Still looking for room ' + esc(room) + '</h2><p class="note">Check the code with the White Cell, and that its laptop has the room open. On a phone, switching to cellular data can help.</p><div class="row"><button type="button" class="btn sm" id="reJoin">Enter a different code</button></div></div>'; var b = $("reJoin"); if (b) b.onclick = function () { joinForm(); }; }, 15000);
  net = window.SFNet.join(room, cid, {
    onMsg: onMsg,
    onOpen: hello,
    onStatus: function (s) {
      var el = $("netTxt"); el.textContent = {connecting: "Connecting", live: "Connected", error: "Connection trouble, retrying", reconnecting: "Reconnecting"}[s] || s; el.className = "net " + s;
      if (s === "live") { hello(); clearTimeout(stuck); }
    }
  });
}
function hello() { if (net) net.send({t: "hello", name: myName(), key: (prof && prof.key) || ""}); }
function send(m) { if (net) net.send(m); }

function onMsg(m) {
  if (!m) return;
  if (m.t === "err") return toast(m.text);
  if (m.t === "pin") { if (ui && typeof m.x === "number" && typeof m.y === "number") ui.showPin(m.x, m.y, m.seat, m.name); return; }
  if (m.t !== "state") return;
  var sig = JSON.stringify(Object.assign({}, m, {left: null}));
  var same = sig === lastSig; lastSig = sig;
  var was = S ? {phase: S.phase, turn: S.turn, last: S.lastTurn, committed: !!S.committed, side: S.side} : null;
  S = m; got = Date.now(); localAt = got;
  if (S.view) { G = E.stateFromView(S.view); D = JSON.parse(JSON.stringify(S.draft)); }
  if (S.plan) PL.merge(S.side, S.plan);
  if (!benchDone) {
    var need = BENCH_SEATS.filter(function (k) { return S.mine.indexOf(k) < 0; });
    if (!need.length) { benchDone = true; picking = false; draw(); return; }
    if (Date.now() - (onMsg.asked || 0) > 1500) { onMsg.asked = Date.now(); need.forEach(function (k) { send({t: "seat", seat: k, take: true}); }); }
  }
  if (!S.mine.length) picking = true;
  if (same) return drawTop();
  if (was && S.lastTurn && S.lastTurn !== was.last && (S.events || []).length && !picking) SFFX.hold();
  draw();
  effects(was);
  tourCheck();
}
/* Week 7: what just happened gets an effect: the turn's playback, a day banner, the commit stamp, the end. */
function effects(was) {
  if (!was || picking || !S.side || !S.view) return;
  var newTurn = S.lastTurn && S.lastTurn !== was.last && (S.events || []).length;
  var after = function () {
    if (S.phase === "over" && was.phase !== "over") return SFFX.gameOver(S.winner, S.view.vp);
    if (S.phase === "orders" && (was.phase !== "orders" || was.turn !== S.turn)) SFFX.banner("Day " + S.turn + " of " + S.turns, "Orders are open", S.side);
    if (S.phase === "plan" && was.phase !== "plan") SFFX.banner("Planning time", "The COA brief", "gold");
  };
  if (newTurn) { ui.showLog(); replay(after); } else after();
}

/* ---------- seat picker ---------- */
function drawPicker() {
  showGame(false);
  var h = '<div class="card"><h2>Pick your seat' + (S.mine.length ? "s" : "") + '</h2><p class="note">Seven seats a side, the same titles on both sides. One device plays one side and may hold more than one seat (dual hatted), so a staff of 4 to 7 works. With 4: JFACC + A5/A9, A2 + A6, A3, DIRMOBFOR + A4/A7.</p><div class="pickcols">';
  h += E.SIDES.map(function (sd) {
    return '<div class="pickcol"><p class="ph"><span class="dot ' + sd + '"></span>' + NAME[sd] + "</p>" + E.SEATS.map(function (st) {
      var k = sd + ":" + st.id, mine = S.mine.indexOf(k) >= 0, tp = S.seats[k] === "Test player", taken = S.seats[k] && !mine && !tp, other = S.side && S.side !== sd;
      return '<button type="button" class="pickseat ' + sd + '" data-seat="' + esc(k) + '" aria-pressed="' + mine + '"' + (taken || other ? " disabled" : "") + ">" + '<span class="sartw">' + SFUI.img(SFUI.seatArt(st.id), "sart", "") + (S.seats[k] && !tp ? '<span class="sface">' + seatFace(k, 34) + "</span>" : "") + "</span><b>" + esc(st.name) + "</b><small>" + esc(st.long) + "</small><small>" +
        (mine ? "Your seat (tap to leave)" : tp ? "Test player (tap to take over)" : taken ? esc(S.seats[k]) : "Open") + "</small></button>";
    }).join("") + "</div>";
  }).join("");
  h += '</div><div class="row"><button type="button" class="btn go" id="pickDone"' + (S.mine.length ? "" : " disabled") + ">Go to the map</button></div></div>";
  $("gate").innerHTML = h; $("gate").hidden = false;
  $("gate").onclick = function (e) {
    var b = e.target.closest("[data-seat]"); if (b && !b.disabled) return send({t: "seat", seat: b.dataset.seat, take: b.getAttribute("aria-pressed") !== "true"});
    if (e.target.id === "pickDone" && S.mine.length) { picking = false; draw(); }
  };
}
function showGame(on) { document.querySelector(".layout").hidden = !on; $("gate").hidden = on; }

/* ---------- the game screen ---------- */
function seatIds() { return S.mine.map(function (k) { return k.split(":")[1]; }); }
function isJFACC() { return seatIds().indexOf("JFACC") >= 0; }
function open() { return S.phase === "orders" && !S.committed; }
var ui = SFUI.make({
  els: {map: $("map"), panel: $("panel"), sel: $("sel"), cmd: $("cmd"), log: $("logbox")},
  state: function () { return G; },
  view: function () { return S.view; },
  side: function () { return S.side; },
  orders: function () { return D; },
  can: function (u) { return seatIds().some(function (s) { return E.seatOrders(s, u); }); },
  get team() { var t = []; if (S) seatIds().forEach(function (s) { t = t.concat(E.seatTeam(s)); }); return t; },
  locked: function () { return !open(); },
  changed: function (p) { send({t: "patch", units: p.units || {}, team: p.team || {}}); },
  events: function () { return S.events || []; },
  listTitle: "Your side's units",
  seatNote: function (id) { return seatIds().indexOf(id) >= 0 ? " (you)" : ""; },
  requests: function () { return S.requests || []; },
  request: function (e) { send({t: "request", entry: e}); toast("Request sent to your A4/A7."); },
  satShot: function () {},   /* the White Cell laptop takes the photo when the aim arrives, then sends the new view */
  requestDone: function (id) { send({t: "reqdone", id: id}); },
  panelTop: function () { return staffHtml("top") + (S.plan ? PL.card() : ""); },
  panelEnd: function () { return staffHtml("end"); },
  panelOnly: function () { return S.phase === "over" ? staffHtml() : null; },
  mapClick: function (x, y) { return PL.mapClick(x, y); },
  overlayExtra: function (c) { return PL.overlay(c); },
  focusNote: function () { return S && S.plan ? PL.callNote() : ""; },
  onPanel: onPanel,
  /* a pin the whole staff sees (19 Dec 2026): in this seat's color, relayed by the White Cell laptop */
  pin: function (x, y) { send({t: "pin", x: x, y: y, seat: pinSeat()}); },
  pinSeat: function () { return pinSeat(); },
  pinName: function () { return myName(); },
  after: drawTop
});
function pinSeat() { var ids = S ? seatIds() : []; return E.SEATS.map(function (q) { return q.id; }).filter(function (id) { return ids.indexOf(id) >= 0; })[0] || "JFACC"; }

/* Planning, decision points and the debrief (week 4, ../plan.js). Edits go to the White Cell laptop, which checks them again. */
var PL = SFPlan.screen({
  plan: function () { return S.plan; },
  seats: function () { return seatIds(); },
  phase: function () { return S.phase; },
  side: function () { return S.side; },
  send: function (sd, path, value) { send({t: "plan", path: path, value: value}); },
  redraw: function () { ui.redraw(); },
  view: function () { return S.view; },
  orders: function () { return D; },
  setOrder: function (sd, f, v) { return ui.setTeam(f, v); },
  aarEl: $("aar"),
  aarData: function (turn) {
    if (!S || S.phase !== "over" || !S.aar) return null;
    return {game: S.aar.game, snaps: S.aar.snaps, events: S.aar.events, plans: (function () { var o = {}; o[S.side] = S.plan; return o; })(), side: S.side, turn: turn,
      terrain: SFUI.terrainSvg(), edit: (function () { var o = {}; o[S.side] = true; return o; })()};
  }
});
PL.listen($("panel"));

/* The COA brief (Captain Russell, 13 Dec 2026): when the game starts, every seat gets the brief full screen and the
   JFACC picks. It opens by itself once when the seat first reaches the map before day 1, and again when the White
   Cell starts planning; Actions available reopens it. A pick made on another screen redraws it in place. */
var briefSeen = {};
function briefCheck() {
  if (SFPlan.stage(S.phase) !== "plan") { var dl = document.getElementById("sfDoc"); var bo = PL.briefOpen(); if (dl && dl.open && bo && !bo.only) dl.close(); return; }
  if (!S.plan || !S.side || picking || document.getElementById("tourwrap")) return;
  if (PL.briefOpen()) return PL.refresh();
  if (briefSeen[S.phase]) return;
  briefSeen[S.phase] = true;
  /* the JFACC already locked in the COA: this seat goes straight to the map (Captain Russell, 14 Dec 2026) */
  if (SFPlan.activeCoa(S.plan)) return;
  PL.brief(S.side);
}

/* Guided turn sandbox (Captain Russell, 13 Dec 2026: a simulated turn before the game begins that can't touch the
   real game): before turn 1 a seat opens practice/?tour=1&embed=1 over its screen, as its own side. It runs a
   separate game in this device's own save; nothing is sent to the White Cell and the match never waits for it. */
function tourOpen() {
  if (document.getElementById("tourwrap")) return;
  var w = document.createElement("div"); w.id = "tourwrap"; w.className = "tourwrap"; w.setAttribute("role", "dialog"); w.setAttribute("aria-label", "Guided day, practice");
  w.innerHTML = '<div class="tourwrap-bar"><b>Guided day</b><span>Practice only: nothing here changes the real match.</span><button type="button" class="btn sm go" data-tour="close">Back to the match</button></div>' +
    '<iframe title="Guided turn" src="../practice/?tour=1&embed=1&side=' + (S && S.side === "china" ? "china" : "usa") + '"></iframe>';
  document.body.appendChild(w); document.documentElement.classList.add("tourup");
}
function tourClose() { var w = document.getElementById("tourwrap"); if (w) w.remove(); document.documentElement.classList.remove("tourup"); }
document.addEventListener("click", function (e) { var b = e.target.closest("[data-tour]"); if (!b) return; if (b.dataset.tour === "open") tourOpen(); else tourClose(); });
addEventListener("message", function (e) { if (e.origin === location.origin && e.data && e.data.sfTour === "close") tourClose(); });
function tourCheck() {
  if (!S || !S.side) return;
  /* turn 1 starting closes the sandbox: the real match needs the seat now */
  if (S.phase !== "lobby" && S.phase !== "plan") { if (S.phase === "orders") tourClose(); return; }
  /* the White Cell's Everyone take the guided turn opens it once on each seat (late joiners too, never again after a reload) */
  var K = "d250-storm-front-tour-call";
  if (S.tourCall && !picking && !document.documentElement.classList.contains("bench") && sessionStorage.getItem(K) !== String(S.tourCall)) { sessionStorage.setItem(K, String(S.tourCall)); tourOpen(); }
}

/* part "top": the header and banners; part "end": the commit card and the staff list (they sit under Actions available
   on the game screen); no part: all of it (lobby, planning, game over). */
function staffHtml(part) {
  var sd = S.side, h = '<h2 class="ph"><span class="dot ' + sd + '"></span>' + NAME[sd] + " staff, day " + S.turn + "</h2>";
  if (S.phase === "lobby" || S.phase === "plan") h += '<p class="banner ok">' + (S.phase === "plan" ? "Planning time. " : "Waiting for the White Cell. ") + "Talk the COA brief over with your staff; the JFACC picks one. Day 1 starts when the White Cell says so.</p>";
  if (S.phase === "over") h += '<p class="note">The after action review is under the map.</p>';
  if (S.phase === "replay") h += '<p class="banner ok">Day ' + S.lastTurn + " is over. Read what your side saw under the map; the White Cell starts the next day.</p>";
  if (S.phase === "over") h += '<p class="banner ok">Game over: ' + esc(S.winner === "draw" ? "a draw" : NAME[S.winner] + " wins") + ", " + S.view.vp.usa + " to " + S.view.vp.china + ".</p>";
  if (S.phase === "orders" && S.sendback) h += '<p class="banner"><b>Sent back by the JFACC:</b> ' + esc(S.sendback.text) + "</p>";
  if (S.committed) h += '<p class="banner ok">Orders committed by ' + esc(S.committed.by) + ". They are locked until the day resolves" + (isJFACC() ? "" : " or the JFACC unlocks them") + ".</p>";
    h += '<div class="row">' + SFGuide.button(seatIds(), sd) + (S.phase === "lobby" || S.phase === "plan" ? '<button type="button" class="btn sm go" data-tour="open">Guided day (practice)</button>' : "") + "</div>";
  if (part === "top") return h;
  if (part === "end") h = "";
  var staff = '<section class="card"><h3>Your staff</h3><div class="staff">'  + E.SEATS.map(function (st) {
    var k = sd + ":" + st.id, mine = S.mine.indexOf(k) >= 0, holder = S.seats[k];
    var tag = st.id === "JFACC" ? (S.committed ? '<span class="tag go">Committed</span>' : "") : (S.ready[st.id] ? '<span class="tag go">Done</span>' : S.phase === "orders" && holder ? '<span class="tag">Working</span>' : "");
    return '<div class="sbrow' + (mine ? " mine" : "") + '"><span>' + esc(st.name) + "</span>" + (holder ? seatFace(k, 22) : "") + "<b>" + (holder ? esc(holder) + (mine ? " (you)" : "") : "<small>Open</small>") + "</b>" + tag + "</div>";
  }).join("") + '</div><button type="button" class="lnk" data-act="seats">Change seats</button></section>';
  if (S.phase !== "orders") h += staff;
  if (S.phase === "orders") {
    h += '<section class="card"><h3>' + (isJFACC() ? "Your call" : "When you're done") + "</h3>";
    seatIds().forEach(function (id) {
      if (id === "JFACC") return;
      var on = !!S.ready[id];
      h += '<div class="row"><button type="button" class="btn sm' + (on ? "" : " go") + '" data-act="ready" data-seat="' + esc(id) + '"' + (S.committed ? " disabled" : "") + ">" + (on ? "Not done yet: " : "Done: ") + esc(SEAT[id]) + "</button></div>";
    });
    if (isJFACC()) {
      var done = E.SEATS.filter(function (st) { return st.id !== "JFACC" && S.ready[st.id]; }).length;
      h += '<p class="note">' + done + " of " + (E.SEATS.length - 1) + " staff seats are done. Check the plan on the map, then commit, or send it back with a note.</p>";
      if (S.committed) h += '<div class="row"><button type="button" class="btn sm" data-act="uncommit">Unlock the orders</button></div>';
      else h += '<div class="row"><button type="button" class="btn go" data-act="commit">Commit ' + NAME[sd] + ' orders</button></div>' +
        '<label class="fld">Send back with a note<input class="textin" id="sbNote" maxlength="200" placeholder="What needs another look?" value="' + esc(note) + '"></label>' +
        '<div class="row"><button type="button" class="btn sm" data-act="sendback">Send back</button></div>';
    } else h += '<p class="note">Your JFACC commits the side\'s orders. Units of other seats show their plans on the map; select one to see who orders it.</p>';
    h += "</section>" + staff;
  }
  return h;
}
function onPanel(act, t) {
  if (act && act.indexOf("p-") === 0) return PL.act(act, t);
  if (act === "seats") { picking = true; return draw(); }
  if (act === "ready") return send({t: "ready", seat: t.dataset.seat, on: !S.ready[t.dataset.seat]});
  if (act === "commit") { SFFX.stamp($("map"), "Orders committed", S.side); return send({t: "commit", on: true}); }
  if (act === "uncommit") return send({t: "commit", on: false});
  if (act === "sendback") { send({t: "sendback", note: note}); note = ""; return; }
}
$("panel").addEventListener("input", function (e) { if (e.target.id === "sbNote") note = e.target.value; });

function clockTxt(ms) { if (ms == null) return "--:--"; var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function leftNow() { return S.left == null ? null : S.paused ? S.left : Math.max(0, S.left - (Date.now() - localAt)); }
function drawTop() {
  if (!S) return;
  $("roomTxt").textContent = "Room " + S.code;
  /* who this screen is: your face, your seats and your side's flag; the name is already in the sign-in box (Captain Russell, 16 Dec 2026) */
  var yk = (prof && prof.key) || "", yseats = S.mine.map(function (k) { return k.split(":")[1]; }).join(", ");
  var yflag = S.side ? '<img class="flag" src="../art/flag-' + S.side + (S.side === "usa" ? ".svg" : ".webp") + '" alt="' + esc(NAME[S.side]) + '" title="' + esc(NAME[S.side]) + '">' : "";
  var yh = yseats || S.side ? (yk ? faceOf(yk, 28) : "") + (yseats ? "<b>" + esc(yseats) + "</b>" : "") + yflag : "";
  $("youTxt").title = myName() + (yseats ? ", " + yseats : "") + (S.side ? ", " + NAME[S.side] : "");
  if ($("youTxt").dataset.sig !== yh) { $("youTxt").innerHTML = yh; $("youTxt").dataset.sig = yh; }
  $("turnTxt").textContent = S.over ? "Game over" : "Day " + S.turn + " of " + S.turns;
  var el = $("clock"), ms = leftNow();
  el.textContent = S.phase === "orders" || S.phase === "plan" ? (S.phase === "plan" ? "Planning " : "") + clockTxt(ms) + (S.paused ? " paused" : "") : S.phase === "lobby" ? "Lobby" : S.phase === "over" ? "Game over" : "Between days";
  el.className = "clock" + (S.phase === "orders" && ms != null && ms < 30000 && !S.paused ? (ms < 10000 ? " low crit" : " low") : "");
  if (S.view) { var sp = {}; sp[S.side] = S.view.supply; SFFX.score($("score"), S.view.vp, null, [S.side]); var pd = {}; pd[S.side] = G && D ? E.approvedSpend(G, S.side, D) : 0; var rq = {}; rq[S.side] = {have: S.view.research || 0, pend: G && D ? E.approvedResearch(G, S.side, D) : 0}; var ic = {}; if (G) ic[S.side] = E.projected(G, S.side, D); SFFX.supply($("supply"), sp, [S.side], pd, rq, G ? ic : null); }
  else { $("score").innerHTML = ""; $("score")._html = null; $("supply").innerHTML = ""; $("supply")._html = null; }
}
setInterval(function () { if (S && (S.phase === "orders" || S.phase === "plan")) drawTop(); }, 500);


var showMoves = false, replayT = 0;
function drawLog() {
  var ev = S.events || [];
  $("logTitle").textContent = S.lastTurn ? "Day " + S.lastTurn + ": what your side saw" : "Last day";
  $("showMoves").checked = showMoves;
  $("replayBtn").hidden = !ev.some(function (e) { return e.at; });
  $("replayBtn").textContent = SFFX.calm() ? "Replay" : "Watch the day";
  $("log").innerHTML = SFUI.logHtml(ev, showMoves, "Nothing yet. After each day this shows what your side saw happen.");
}
/* The turn plays on the map (fx.js); with reduced motion it steps through the log lines instead. */
function replay(then) {
  clearTimeout(replayT);
  if (!SFFX.calm()) {
    ui.highlight(null);
    return SFFX.play($("map"), S.events || [], {state: G, side: S.side,
      onStep: function (e) { litLog(S.events.indexOf(e)); },
      done: function () { litLog(-1); if (typeof then === "function") then(); }});
  }
  var items = [].slice.call(document.querySelectorAll("#log li[data-at]")), i = 0;
  var fast = true;
  if (typeof then === "function") then();
  (function step() {
    items.forEach(function (li) { li.classList.remove("on"); });
    if (i >= items.length) { ui.highlight(null); return; }
    var li = items[i++]; li.classList.add("on"); li.scrollIntoView({block: "nearest", behavior: fast ? "auto" : "smooth"});
    ui.highlight(li.dataset.at.split(",").map(Number));
    replayT = setTimeout(step, fast ? 2200 : 1600);
  })();
}
function litLog(i) {
  document.querySelectorAll("#log li.on").forEach(function (li) { li.classList.remove("on"); });
  var li = i >= 0 && document.querySelector('#log li[data-i="' + i + '"]');
  /* scroll only the log's own box, never the page, so the map stays in view while the turn plays */
  if (li) { li.classList.add("on"); var box = document.getElementById("log"); if (box.scrollHeight > box.clientHeight) box.scrollTop += li.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2; }
}
$("replayBtn").addEventListener("click", function () { replay(); });
$("showMoves").addEventListener("change", function () { showMoves = this.checked; drawLog(); });
function hlFrom(li) { clearTimeout(replayT); ui.highlight(li.dataset.at.split(",").map(Number)); }
$("log").addEventListener("click", function (e) { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); });
$("log").addEventListener("keydown", function (e) { if (e.key === "Enter") { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); } });

/* A redraw from someone else's edit must not close an open dropdown or drop what is being typed. */
function draw() {
  if (!S) return;
  if (picking || !S.side) return drawPicker();
  var a = document.activeElement;
  var inG = a && ["panel", "sel", "cmd"].some(function (id) { return $(id).contains(a); });
  if (a && a.tagName === "SELECT" && inG) { pendingDraw = true; return; }
  var keep = a && (a.id || (a.dataset && a.dataset.pf)) && inG ? {id: a.id, pf: a.dataset.pf, s: a.selectionStart, top: $("panel").scrollTop} : null;
  showGame(true);
  ui.redraw(); drawLog(); PL.drawAar();
  briefCheck();
  if (keep) { var el = keep.id ? $(keep.id) : $("panel").querySelector('[data-pf="' + keep.pf + '"]'); if (el) { el.focus({preventScroll: true}); try { el.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
}
["panel", "sel", "cmd"].forEach(function (id) { $(id).addEventListener("focusout", function () { if (pendingDraw) { pendingDraw = false; setTimeout(draw, 0); } }); });

var tt = 0;
function toast(text) {
  var el = document.querySelector(".toast") || document.body.appendChild(Object.assign(document.createElement("div"), {className: "toast", role: "status"}));
  el.textContent = text; el.hidden = false; clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 6000);
}

$("legend").innerHTML = SFUI.legendHtml();
showGame(false);
if (room.length === 4 && (QP.get("name") || (prof && prof.name) || P.name)) connect(); else joinForm();
})();
