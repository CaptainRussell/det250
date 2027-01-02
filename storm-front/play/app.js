/* Storm Front: a seat's screen (weeks 2 and 3). Join the White Cell's room with its code, take one or more seats
   on one side, then see only what that side sees and order only the units your seats own. Every edit is
   sent to the White Cell laptop, which keeps the one draft per side and sends it back to the whole staff.
   The day ends on the White Cell's clock (no Done marks or JFACC commit since 20 Dec 2026). Before planning the seat
   sees only the lobby; while the planning clock runs it sees the planning room; once the COA is locked in it may look over the map, and orders open at day 1.
   A dual-hatted device wears one hat at a time (sessionStorage d250-storm-front-hat).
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
/* a signed-in cadet plays under their rank and name; only guests type one (Captain Russell, 20 Dec 2026) */
var profName = prof ? (D250Profile.pName && D250Profile.pName(prof.key)) || prof.name || "" : "";
var room = ((new URLSearchParams(location.search)).get("room") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);

/* a seat holder's face: the org chart photo of the Storm HQ profile that joined with it (Captain Russell, 16 Dec 2026) */
function faceOf(key, px) { return key && window.D250Profile && D250Profile.face ? D250Profile.face(key, px) : ""; }
function isBot(k) { return !!(S.seatBots && S.seatBots[k]); }
function seatFace(k, px) { return isBot(k) ? SFUI.robot(px) : faceOf(S.seatKeys && S.seatKeys[k], px); }
var S = null, G = null, D = null, net = null, picking = false, got = 0, localAt = 0, note = "", lastSig = "", pendingDraw = false;

/* ---------- joining ---------- */
function joinForm(msg) {
  showGame(false);
  $("gate").innerHTML = '<div class="card"><h2>Join a Storm Front match</h2><form id="joinForm">' +
    (msg ? '<p class="banner">' + esc(msg) + "</p>" : "") +
    '<label class="fld">Room code<input class="textin code" id="jCode" maxlength="4" autocomplete="off" autocapitalize="characters" value="' + esc(room || "") + '" required></label>' +
    (profName ? '<p class="fld">Joining as<b class="joinas">' + faceOf(prof.key, 28) + esc(profName) + "</b></p>"
      : '<label class="fld">Your name<input class="textin" id="jName" maxlength="40" value="' + esc(P.name || "") + '" required></label>') +
    '<p class="note">The White Cell has the room code on its laptop.' + (profName ? "" : " Signed in to Storm HQ, your name fills in by itself.") + "</p>" +
    '<div class="row"><button type="submit" class="btn go">Join</button></div></form></div>';
  $("joinForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var c = $("jCode").value.toUpperCase().replace(/[^A-Z]/g, ""), n = profName || $("jName").value.trim();
    if (c.length !== 4 || !n) return;
    P.name = n; P.room = c; saveP(); room = c;
    var u = new URL(location.href); u.searchParams.set("room", c); history.replaceState(null, "", u.href);
    connect();
  });
}
/* the room's code in the toolbar; a small window drops the word and keeps the code (style.css) */
function roomTag(c) {
  var el = $("roomTxt"); if (el.dataset.code === String(c)) return; el.dataset.code = c;
  el.textContent = ""; var w = document.createElement("span"); w.textContent = "Room "; el.appendChild(w); el.appendChild(document.createTextNode(c));
}
function myName() { return QP.get("name") || profName || P.name || "Cadet"; }
function connect() {
  $("gate").hidden = false;
  $("gate").innerHTML = '<div class="card"><h2>Joining room ' + esc(room) + '</h2><p class="note">Connecting to the White Cell laptop.</p></div>';
  roomTag(room);
  var stuck = setTimeout(function () { if (!S) $("gate").innerHTML = '<div class="card"><h2>Still looking for room ' + esc(room) + '</h2><p class="note">Check the code with the White Cell, and that its laptop has the room open. On a phone, switching to cellular data can help.</p><div class="row"><button type="button" class="btn sm" id="reJoin">Enter a different code</button></div></div>'; var b = $("reJoin"); if (b) b.onclick = function () { joinForm(); }; }, 15000);
  net = window.SFNet.join(room, cid, {
    onMsg: onMsg,
    onOpen: hello,
    onStatus: function (s) {
      var el = $("netTxt"); el.textContent = {connecting: "Connecting", live: "Connected", error: "Connection trouble, retrying", reconnecting: "Reconnecting"}[s] || s; el.className = "net " + s;
      if (s === "live") { hello(); clearTimeout(stuck); }
      lostBanner(s !== "live");
    }
  });
}
/* Lost the White Cell (21 Dec 2026): after 5 s without the host, a banner says so, so nobody keeps giving orders
   that never arrive. It goes away by itself once the link is back. */
var lostT = 0;
function lostBanner(on) {
  clearTimeout(lostT);
  var el = $("netLost");
  if (!on) { if (el) el.remove(); return; }
  if (!S || el) return;
  lostT = setTimeout(function () {
    if ($("netLost")) return;
    var b = document.createElement("div"); b.id = "netLost"; b.className = "netlost"; b.setAttribute("role", "alert");
    b.innerHTML = "<b>Lost the White Cell laptop</b><span>Reconnecting. Orders you give now don't reach your staff until it is back.</span>" + '<button type="button" class="btn sm" id="otherRoom">Join another room</button>';
    (document.querySelector("dialog[open]") || document.body).appendChild(b);   /* over an open planning room too */
    $("otherRoom").onclick = function () { P.room = ""; saveP(); var u = new URL(location.href); u.searchParams.delete("room"); location.replace(u.href); };
  }, 5000);
}
/* the White Cell opened another match: this screen follows it to the new room */
function movedTo(code) {
  P.room = room = String(code).replace(/[^A-Z]/g, "").slice(0, 4); if (!P.name) P.name = myName(); saveP();
  var u = new URL(location.href); u.searchParams.set("room", room);
  var d = document.createElement("div"); d.className = "netlost"; d.setAttribute("role", "alert");
  d.innerHTML = "<b>The White Cell opened another match</b><span>Joining room " + esc(room) + ".</span>";
  (document.querySelector("dialog[open]") || document.body).appendChild(d);
  setTimeout(function () { location.replace(u.href); }, 2500);
}
function hello() { sawSent = 0; if (net) net.send({t: "hello", name: myName(), key: (prof && prof.key) || ""}); }
/* tells the White Cell this screen has finished a day's playback, so the next day can start (28 Dec 2026) */
var sawSent = 0;
setInterval(function () { if (net && S && S.phase === "replay" && S.lastTurn && sawSent !== S.lastTurn && !SFFX.busy()) { sawSent = S.lastTurn; net.send({t: "saw", day: S.lastTurn}); } }, 500);
function send(m) { if (net) net.send(m); }

function onMsg(m) {
  if (!m) return;
  if (m.t === "err") return toast(m.text);
  if (m.t === "moved") return movedTo(m.code);
  if (m.t === "pin") { if (ui && typeof m.x === "number" && typeof m.y === "number" && !PL.showPin(m.x, m.y, m.seat, m.name)) ui.showPin(m.x, m.y, m.seat, m.name); return; }
  if (m.t !== "state") return;
  var sig = JSON.stringify(Object.assign({}, m, {left: null}));
  var same = sig === lastSig; lastSig = sig;
  var was = S ? {phase: S.phase, turn: S.turn, last: S.lastTurn, side: S.side, now: today(S).length} : null;
  S = m; got = Date.now(); localAt = got;
  if (S.view) { G = E.stateFromView(S.view); D = JSON.parse(JSON.stringify(S.draft)); } else { G = null; D = null; }
  if (S.plan) PL.merge(S.side, S.plan);
  if (!benchDone) {
    var need = BENCH_SEATS.filter(function (k) { return S.mine.indexOf(k) < 0; });
    if (!need.length) { benchDone = true; picking = false; draw(); return; }
    if (Date.now() - (onMsg.asked || 0) > 1500) { onMsg.asked = Date.now(); need.forEach(function (k) { send({t: "seat", seat: k, take: true}); }); }
  }
  if (!S.mine.length) picking = true; else if (S.phase === "lobby") picking = false;
  if (same) return drawTop();
  var more = was && was.turn === S.turn && was.side === S.side && !(S.lastTurn && S.lastTurn !== was.last) ? today(S).slice(was.now) : [];
  if (more.length && !picking) ui.released();
  if (!picking && (more.length || was && S.lastTurn && S.lastTurn !== was.last && (S.events || []).length)) SFFX.hold();
  draw();
  effects(was, more);
  /* joining a match that is already over opens on its after action review */
  if (!was && S.phase === "over" && !picking) PL.aarFocus(250);
}
/* today's inject and what it did; the list only grows when the White Cell releases another one, which plays as it comes (1 Jan 2027) */
function today(s) { return (s.events || []).filter(function (e) { return e.turn === s.turn; }); }
/* Week 7: what just happened gets an effect: the turn's playback, a day banner, the commit stamp, the end. */
function effects(was, more) {
  if (!was || picking || !S.side || !S.view) return;
  var newTurn = S.lastTurn && S.lastTurn !== was.last && (S.events || []).length;
  var after = function () {
    /* the match is over: the after action review comes to the top once the burst has played (Captain Russell, 21 Dec 2026) */
    if (S.phase === "over" && was.phase !== "over") { draw(); SFFX.gameOver(S, S.view.vp); return PL.aarFocus(SFFX.calm() ? 0 : 3700); }
    if (S.phase === "orders" && (was.phase !== "orders" || was.turn !== S.turn)) SFFX.banner("Day " + S.turn + " of " + S.turns, "Orders are open", S.side);
    if (S.phase === "plan" && was.phase !== "plan") SFFX.banner("Mission planning", "Step 1: Mission analysis", "gold");
  };
  if (newTurn) { ui.showLog(); replay(after); } else if (more && more.length) SFFX.play($("map"), more, {state: G, side: S.side, card: false, done: after}); else after();
}

/* ---------- the lobby: seat picker and staff (no map before planning, Captain Russell, 20 Dec 2026) ---------- */
function drawPicker() {
  showGame(false);
  var ph = S.phase, prep = ph === "lobby" || ph === "plan";
  var h = '<div class="card"><h2>' + (ph === "lobby" ? "Lobby: pick your seat" + (S.mine.length ? "s" : "") : S.mine.length ? "Change seats" : "Pick your seat") + '</h2><p class="note">One device can hold more than one seat on its side. With 4 cadets: JFACC + A5/A9, DIRMOBFOR + A4/A7, A2, A3.</p>';
  /* back on a new tab or another device: the host hands the old seat over once the old screen has been quiet for 25 s */
  var held = S.mine.length ? [] : Object.keys(S.seats).filter(function (k) { var key = S.seatKeys && S.seatKeys[k]; return S.seats[k] && !isBot(k) && (prof && prof.key ? key === prof.key : !key && String(S.seats[k]).trim().toLowerCase() === myName().trim().toLowerCase()); });
  if (held.length) h += '<p class="banner ok">Was ' + held.map(function (k) { var id = k.split(":")[1]; return E.SEATS.filter(function (q) { return q.id === id; })[0].name.split(" /")[0]; }).join(" and ") + " yours? It comes back to you here about 30 seconds after your old screen closes.</p>";
  h += '<div class="pickcols">';
  h += E.SIDES.map(function (sd) {
    return '<div class="pickcol"><p class="ph">' + SFUI.flag(sd) + NAME[sd] + "</p>" + E.SEATS.map(function (st) {
      var k = sd + ":" + st.id, mine = S.mine.indexOf(k) >= 0, tp = isBot(k), taken = S.seats[k] && !mine && !tp, other = S.side && S.side !== sd;
      return '<button type="button" class="pickseat ' + sd + '" data-seat="' + esc(k) + '" aria-pressed="' + mine + '"' + (taken || other ? " disabled" : "") + ">" + '<span class="sartw">' + SFUI.img(SFUI.seatArt(st.id), "sart", "") + (S.seats[k] ? '<span class="sface">' + seatFace(k, 34) + "</span>" : "") + "</span><b>" + esc(st.name.split(" /")[0]) + "</b><small>" + esc(st.long) + "</small><small>" +
        (mine ? "Your seat (tap to leave)" : tp ? "Computer (tap to take over)" : taken ? esc(S.seats[k]) : "Open") + "</small></button>";
    }).join("") + "</div>";
  }).join("");
  h += "</div>";
  if (ph === "lobby") h += '<p class="banner ok lobbywait">' + (S.mine.length ? "You're in. " : "") + "Mission planning opens on its own when the White Cell starts the clock.</p>";
  else if (S.mine.length) h += '<div class="row"><button type="button" class="btn go" id="pickDone">' + (prep ? "Back to planning" : "Back to the map") + "</button></div>";
  h += "</div>";
  $("gate").innerHTML = h; $("gate").hidden = false;
  $("gate").onclick = function (e) {
    var b = e.target.closest("[data-seat]"); if (b && !b.disabled) return send({t: "seat", seat: b.dataset.seat, take: b.getAttribute("aria-pressed") !== "true"});
    if (e.target.id === "pickDone" && S.mine.length) { picking = false; draw(); }
  };
}
/* behind the planning room: the side's staff, never the map */
function drawPlanGate() {
  showGame(false);
  $("gate").innerHTML = '<div class="card"><h2>Mission planning</h2><p class="note">The planning room is open.</p>' + staffBox() + "</div>";
}
function showGame(on) { document.querySelector(".layout").hidden = !on; $("gate").hidden = on; }

/* ---------- the game screen ---------- */
/* every seat this device holds, in the staff's order */
function allIds() { var m = S ? S.mine.map(function (k) { return k.split(":")[1]; }) : []; return E.SEATS.map(function (q) { return q.id; }).filter(function (id) { return m.indexOf(id) >= 0; }); }
/* Hats (Captain Russell, 20 Dec 2026): a dual-hatted device wears one seat at a time on the game screen, and the
   hat decides what the screen shows and does (that seat's units, actions and approvals). Kept per tab. */
var HAT = "d250-storm-front-hat";
function hatGet() { try { return (JSON.parse(sessionStorage.getItem(HAT)) || {})[cid] || ""; } catch (e) { return ""; } }
function hatSet(id) { try { var o = JSON.parse(sessionStorage.getItem(HAT)) || {}; o[cid] = id; sessionStorage.setItem(HAT, JSON.stringify(o)); } catch (e) {} }
function hatNow() { var ids = allIds(), h = hatGet(); return ids.indexOf(h) >= 0 ? h : ids[0] || ""; }
function seatIds() { var ids = allIds(); return ids.length > 1 ? [hatNow()] : ids; }
function open() { return S.phase === "orders"; }
var ui = SFUI.make({
  els: {map: $("map"), panel: $("panel"), sel: $("sel"), cmd: $("cmd"), log: $("logbox")},
  state: function () { return G; },
  view: function () { return S.view; },
  side: function () { return S.side; },
  seats: function () { return seatIds(); },
  tree: function () { return S.plan ? SFPlan.treeState(S.plan, S.side) : null; },
  seatFace: function (sd, id, px) { return seatFace(sd + ":" + id, px); },
  orders: function () { return D; },
  /* somebody plays the A4/A7, so its teams' orders hold the airlifter up */
  a4Played: function () { var k = S.side + ":A4/A7"; return !!S.seats[k] && !isBot(k); },
  can: function (u) { return seatIds().some(function (s) { return E.seatOrders(s, u); }); },
  get team() { var t = []; if (S) seatIds().forEach(function (s) { t = t.concat(E.seatTeam(s)); }); return t; },
  locked: function () { return !open(); },
  look: function () { return lookNow(); },
  lookNo: function () { var el = $("lookbar"); el.classList.remove("nudge"); void el.offsetWidth; el.classList.add("nudge"); },
  changed: function (p) { send({t: "patch", units: p.units || {}, team: p.team || {}}); },
  events: function () { return S.events || []; },
  listTitle: "Your side's units",
  seatNote: function (id) { return allIds().indexOf(id) >= 0 ? " (you)" : ""; },
  requests: function () { return S.requests || []; },
  request: function (e) { send({t: "request", entry: e}); toast("Request sent to your A4/A7."); },
  satShot: function () {},   /* the White Cell laptop takes the photo when the aim arrives, then sends the new view */
  requestDone: function (id) { send({t: "reqdone", id: id}); },
  panelTop: function () { return staffHtml(); },
  mapNotes: function () { return mapNotes(); },
  /* the plan and the Analysis Window sit under Actions available (21 Dec 2026, usability pass) */
  panelEnd: function () { return S.plan ? PL.card() : ""; },
  panelOnly: function () { return ended() ? staffHtml() : null; },
  mapClick: function (x, y) { return PL.mapClick(x, y); },
  overlayExtra: function (c) { return PL.overlay(c); },
  coaOn: function () { return PL.coaOn(); }, coaOff: function () { PL.coaOff(); }, coaCard: function () { return PL.coaCard(); },
  focusNote: function () { return S && S.plan ? PL.callNote() : ""; },
  onPanel: onPanel,
  /* a pin the whole staff sees (19 Dec 2026): in this seat's color, relayed by the White Cell laptop */
  pin: function (x, y) { send({t: "pin", x: x, y: y, seat: pinSeat()}); },
  pinSeat: function () { return pinSeat(); },
  pinName: function () { return myName(); },
  after: drawTop
});
function pinSeat() { return (S && seatIds()[0]) || "JFACC"; }

/* Planning, decision points and the debrief (week 4, ../plan.js). Edits go to the White Cell laptop, which checks them again. */
var PL = SFPlan.screen({
  plan: function () { return S.plan; },
  /* planning goes by the hat you wear too, and its switch sits in the planning room's head (Captain Russell, 21 Dec 2026) */
  seats: function () { return seatIds(); },
  hatBar: function () { return staffBox(true); },
  /* pins on the planning maps, the same ones as on the game map (Captain Russell, 24 Dec 2026) */
  pin: function (x, y) { send({t: "pin", x: x, y: y, seat: pinSeat()}); }, pinSeat: pinSeat, pinName: function () { return myName(); },
  /* Force Development opens view only during planning (Captain Russell, 21 Dec 2026) */
  forceDev: function (pick, tab) { if (G) ui.techTree(pick ? true : null, pick, tab); },
  fdRoom: function () { if (G) ui.ttRoom(); }, fdClose: function () { if (G) ui.ttClose(); },
  /* the planning clock, beside the planning room's title (Captain Russell, 24 Dec 2026: the room covers the toolbar's) */
  clock: function () { return planClock(); },
  /* while the White Cell's planning clock runs, the planning room stays open and never leads to the map */
  /* the map opens to look around once the COA is locked in (Captain Russell, 25 Dec 2026) */
  hold: function () { return S && S.phase === "plan" && !canLook() ? "The map opens once the COA is locked in." : ""; },
  toMap: function () { return !!S && S.phase === "plan" && canLook(); },
  onBriefClose: function () { if (S && S.phase === "plan" && S.side && !picking) { if (canLook()) looking = true; setTimeout(draw, 0); } },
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
PL.listen($("panel")); PL.listen($("coaTop"));

/* The planning room (Captain Russell, 20 Dec 2026): when the White Cell starts the planning clock, every seat goes
   straight to Mission planning, step 1 Mission analysis (or the step its staff has reached), and stays there: no map
   until day 1, when the room closes by itself and the map opens. */
var roomOpen = false, looking = false;
function canLook() { return !!(S && S.plan && S.view && SFPlan.planDone(S.plan)); }
/* the game map before day 1: to look at only, under a banner that says so */
function lookNow() { return !!S && S.phase === "plan" && looking && canLook(); }
function drawLookBar() {
  var el = $("lookbar"), on = lookNow(); el.hidden = !on; document.documentElement.classList.toggle("looking", on); if (!on) return;
  if (!el.innerHTML) el.innerHTML = '<span><b>Still planning.</b> Look around until day 1 starts.</span><button type="button" class="btn sm" data-lookback>Back to the plan</button>';
}
document.addEventListener("click", function (e) { if (e.target.closest("[data-lookback]")) { looking = false; ui.sel = null; draw(); } });
function roomCheck() {
  if (!S || !S.side || picking) return;
  if (S.phase !== "plan" || !canLook()) looking = false;
  if (S.phase === "plan") {
    if (PL.briefOpen()) return PL.refresh();
    if (lookNow()) return;
    if (!roomOpen) PL.st.tab = null;
    roomOpen = true;
    return PL.brief(S.side);
  }
  if (roomOpen) { roomOpen = false; PL.closeRoom(); }
}

/* the match is over here once its last day has played (no spoilers) */
function ended() { return SFFX.ended(!!S && S.phase === "over"); }
/* Key notifications, in the strip under the map (Captain Russell, 23 Dec 2026). */
var flash = "", flashT = 0;
function mapNotes() {
  if (!S || !S.side) return [];
  /* the result waits for the last day's playback */
  if (S.phase === "over" && !ended()) return ["Day " + S.turn + " is over.", flash];
  return [ended() ? "Game over: " + E.resultOf(S) + ". " + S.view.vp.usa + " to " + S.view.vp.china + ". The after action review is under the map."
    : S.phase === "replay" ? "Day " + S.lastTurn + " is over. The next day starts soon." : "", flash];
}
/* Over Actions available: only the Guide. */
function staffHtml() {
  var sd = S.side, h = "";
  if (ended()) h += '<h2 class="ph">' + SFUI.flag(sd) + NAME[sd] + " staff</h2>";
  return h + '<div class="row gdup">' + SFGuide.button(seatIds(), sd) + "</div>";
}
/* Your staff, on the left (Captain Russell, 20 Dec 2026): every seat with its holder's face, an empty photo for an
   open seat, yours outlined, the hat you wear in gold. */
function initials(n) { return String(n || "").split(/\s+/).filter(function (w) { return /^[A-Za-z]/.test(w); }).map(function (w) { return w[0]; }).slice(-2).join("").toUpperCase(); }
/* One place for seats and hats (Captain Russell, 21 Dec 2026): click one of your own seats here to wear that hat.
   inl: the one-row copy in the planning room's head. */
function staffBox(inl) {
  if (!S || !S.side) return "";
  var sd = S.side, multi = allIds().length > 1, hat = multi ? hatNow() : "", lead = inl && S.plan && S.phase === "plan" ? SFPlan.stepSeat(S.plan) : "";
  return '<div class="stf' + (inl ? " inl" : "") + '">' + (inl ? "" : '<p class="stfh">' + SFUI.flag(sd) + NAME[sd] + ' staff<button type="button" class="lnk" data-act="seats">Change seats</button></p>') + '<div class="stfg">' + E.SEATS.map(function (st) {
    var k = sd + ":" + st.id, holder = S.seats[k], mine = S.mine.indexOf(k) >= 0, key = S.seatKeys && S.seatKeys[k], tp = isBot(k);
    var f = holder ? (key || tp ? seatFace(k, inl ? 26 : 32) : '<span class="stfi">' + esc(initials(holder)) + "</span>") : '<span class="stfe" aria-hidden="true"></span>';
    var sw = mine && multi, tag = sw ? "button" : "span";
    return "<" + tag + (sw ? ' type="button" data-hat="' + esc(st.id) + '" aria-pressed="' + (hat === st.id) + '"' : "") + ' class="stft' + (mine ? " mine" : "") + (sw ? " sw" : "") + (hat === st.id ? " hat" : "") + (lead === st.id ? " lead" : "") + '" title="' + esc(st.long + ": " + (holder ? holder + (mine ? " (you)" : "") : "open")) + '">' + (lead === st.id ? '<em class="ldtag">Leading</em>' : "") + f + "<b>" + esc(st.name.split(" /")[0]) + "</b></" + tag + ">";
  }).join("") + "</div></div>";
}
function drawStaff() { var h = staffBox(); if ($("staff").dataset.sig !== h) { $("staff").innerHTML = h; $("staff").dataset.sig = h; } }
$("staff").addEventListener("click", function (e) { var b = e.target.closest("[data-act]"); if (b && b.dataset.act === "seats") { picking = true; draw(); } });
function onPanel(act, t) {
  if (act && act.indexOf("p-") === 0) return PL.act(act, t);
  if (act === "seats") { picking = true; return draw(); }
}

function clockTxt(ms) { if (ms == null) return "--:--"; var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function leftNow() { return S.left == null ? null : S.paused ? S.left : Math.max(0, S.left - (Date.now() - localAt)); }
function clockCls(ms) { return "clock" + (ms != null && ms < 30000 && !S.paused ? (ms < 10000 ? " low crit" : " low") : ""); }
function planClock() {
  if (!S || S.phase !== "plan") return null;
  var ms = leftNow();
  return {txt: clockTxt(ms) + (S.paused ? " paused" : ""), cls: clockCls(ms)};
}
function drawPlanClock() {
  var c = planClock(), el = document.querySelector("[data-planclock]");
  if (!c || !el) return;
  el.textContent = c.txt; el.className = c.cls + " prclock";
}
function drawTop() {
  if (!S) return;
  drawPlanClock();
  roomTag(S.code);
  /* who this screen is: your face, your seats and your side's flag; the name is already in the sign-in box (Captain Russell, 16 Dec 2026) */
  var yk = (prof && prof.key) || "", ids = allIds();
  var yflag = S.side ? '<img class="flag" src="../art/flag-' + S.side + ".webp" + '" alt="' + esc(NAME[S.side]) + '">' : "";
  /* the hat you wear: its seat icon big, and a switch of your seats when you hold more than one (Captain Russell, 20 Dec 2026) */
  var hn = hatNow(), hname = function (id) { return esc(SEAT[id] ? SEAT[id].split(" /")[0] : id); };
  /* the hat switch lives in Your staff now (Captain Russell, 21 Dec 2026): the toolbar keeps your face, flag and the hat's icon */
  var yh = ids.length ? (yk ? faceOf(yk, 28) : "") + yflag + '<span class="hatico">' + SFUI.img(SFUI.seatArt(hn), "", "") + "</span><b>" + hname(hn) + "</b>" : "";
  if ($("youTxt").dataset.sig !== yh) { $("youTxt").innerHTML = yh; $("youTxt").dataset.sig = yh; }
  $("turnTxt").textContent = S.over && !ended() ? "Day " + S.turn + " results" : S.over ? "Game over" : S.phase === "lobby" ? "" : "Day " + S.turn + " of " + S.turns;
  var el = $("clock"), ms = leftNow();
  el.textContent = S.phase === "orders" || S.phase === "plan" ? (S.phase === "plan" ? "Planning " : "") + clockTxt(ms) + (S.paused ? " paused" : "") : S.phase === "lobby" ? "Lobby" : S.phase === "over" ? "" : S.left != null && !SFFX.busy() ? "Day " + S.turn + " in " + Math.ceil(ms / 1000) : "Day " + (S.turn - 1) + " results";
  el.hidden = !el.textContent;
  if (window.SFSound) SFSound.clock(S.phase === "orders" && !S.paused ? ms : null);
  el.className = S.phase === "orders" || S.phase === "plan" ? clockCls(ms) : "clock";
  if (S.view) { var sp = {}; sp[S.side] = S.view.supply; SFFX.score($("score"), S.view.vp, null, [S.side]); var pd = {}; pd[S.side] = G && D ? E.approvedSpend(G, S.side, D) : 0; var rq = {}; rq[S.side] = {have: S.view.research || 0, xp: S.view.xp || 0}; var ic = {}; if (G && !ended()) ic[S.side] = E.projected(G, S.side, D); SFFX.supply($("supply"), sp, [S.side], pd, rq, G ? ic : null); }
  else { $("score").innerHTML = ""; $("score")._html = null; $("supply").innerHTML = ""; $("supply")._html = null; }
}
setInterval(function () { if (S && (S.phase === "orders" || S.phase === "plan")) drawTop(); }, 500);
document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-hat]"); if (!b || b.dataset.hat === hatNow()) return;
  hatSet(b.dataset.hat); ui.sel = null; ui.pick = null; ui.atab = null; draw(); drawTop(); drawStaff(); if (PL.briefOpen()) PL.refresh();
});


var showMoves = false, replayT = 0;
function drawLog() {
  var ev = S.events || [];
  $("logTitle").textContent = S.lastTurn ? "Day " + S.lastTurn + ": what your side saw" : "Last day";
  $("showMoves").checked = showMoves;
  $("replayBtn").hidden = !ev.some(function (e) { return e.at; });
  $("log").innerHTML = SFUI.logHtml(ev, showMoves, "Nothing yet. After each day this shows what your side saw happen.");
  SFUI.logUpTo();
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
  SFUI.logUpTo(i);
  document.querySelectorAll("#log li.on").forEach(function (li) { li.classList.remove("on"); });
  var li = i >= 0 && document.querySelector('#log li[data-i="' + i + '"]');
  /* scroll only the log's own box, never the page, so the map stays in view while the turn plays */
  if (li) { li.classList.add("on"); var box = document.getElementById("log"); if (box.scrollHeight > box.clientHeight) box.scrollTop += li.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2; }
}
/* the result shows once the last day has played (Captain Russell, 24 Dec 2026: no spoilers) */
SFFX.onIdle(function () { if (S && S.side && S.view && !picking) draw(); });
$("replayBtn").addEventListener("click", function () { replay(); });
$("showMoves").addEventListener("change", function () { showMoves = this.checked; drawLog(); });
function hlFrom(li) { clearTimeout(replayT); ui.highlight(li.dataset.at.split(",").map(Number)); }
$("log").addEventListener("click", function (e) { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); });
$("log").addEventListener("keydown", function (e) { if (e.key === "Enter") { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); } });

/* A redraw from someone else's edit must not close an open dropdown or drop what is being typed. */
function draw() {
  if (!S) return;
  SFUI.inGame(!picking && !!S.side && S.phase !== "lobby" && !ended());
  SFUI.tint(!picking && S.phase !== "lobby" && S.side);
  drawTop();
  document.querySelector(".sfplay").classList.toggle("lobbyon", S.phase === "lobby");
  if (picking || !S.side || S.phase === "lobby") return drawPicker();
  drawLookBar();
  if (!S.view || S.phase === "plan" && !lookNow()) { drawPlanGate(); return roomCheck(); }
  var a = document.activeElement;
  var inG = a && ["panel", "sel", "cmd"].some(function (id) { return $(id).contains(a); });
  if (a && a.tagName === "SELECT" && inG) { pendingDraw = true; return; }
  var keep = a && (a.id || (a.dataset && a.dataset.pf)) && inG ? {id: a.id, pf: a.dataset.pf, s: a.selectionStart, top: $("panel").scrollTop} : null;
  showGame(true);
  roomCheck();
  drawStaff(); ui.redraw(); drawLog(); PL.drawAar();
  if (keep) { var el = keep.id ? $(keep.id) : $("panel").querySelector('[data-pf="' + keep.pf + '"]'); if (el) { el.focus({preventScroll: true}); try { el.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
}
["panel", "sel", "cmd"].forEach(function (id) { $(id).addEventListener("focusout", function () { if (pendingDraw) { pendingDraw = false; setTimeout(draw, 0); } }); });

var tt = 0;
function toast(text) {
  /* in the game it shows with the other notifications under the map; before that, at the foot of the screen */
  if (S && S.side && !picking && S.phase !== "lobby" && (S.phase !== "plan" || lookNow())) {
    flash = text; clearTimeout(flashT); flashT = setTimeout(function () { flash = ""; ui.redraw(); }, 6000); ui.redraw(); return; }
  var el = document.querySelector(".toast") || document.body.appendChild(Object.assign(document.createElement("div"), {className: "toast", role: "status"}));
  el.textContent = text; el.hidden = false; clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 6000);
}

$("legend").innerHTML = SFUI.legendHtml();
showGame(false);
if (room.length === 4 && (QP.get("name") || (prof && prof.name) || P.name)) connect(); else joinForm();
})();
