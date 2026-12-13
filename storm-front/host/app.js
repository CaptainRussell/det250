/* Storm Front: the White Cell console (weeks 2 and 3). This laptop holds the one real game and runs the engine.
   It opens a room (SFNet, PeerJS) and every seat's device joins with the room code. Each device is sent
   only its own side's view (SFEngine.view), its side's draft orders, chat and events, never the other
   side's. The White Cell sets the pace (start the turn, pause, add a minute, resolve now) and never
   changes an outcome. Saved in localStorage d250-storm-front-host-v1, so a reload keeps the match.

   Messages from a seat device (m.t): hello {name, key} · seat {seat:"usa:A3", take} · patch {units, team}
   · ready {seat, on} · commit {on} · sendback {note} · chat {text} · request {entry} (a purchase request)
   · reqdone {id} (A4/A7 bought or dismissed it) · hi (ping)
   To a device: {t:"state", ...} (see stateFor) and {t:"err", text}. */
(function () {
"use strict";
var E = window.SFEngine, NAME = E.SIDE_NAME, esc = SFUI.esc;
var KEY = "d250-storm-front-host-v1";
var LOCAL = /[?&]local=1/.test(location.search);
var $ = function (id) { return document.getElementById(id); };
var SEAT_IDS = E.SEATS.map(function (s) { return s.id; });

function blank() { return {units: {}, cyber: null, sat: null, mainEffort: null, posture: {}, repair: [], buy: [], approve: {}, decoys: []}; }
function code4() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ", s = ""; for (var i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function fresh(secs) {
  return {v: 2, code: code4(), game: E.newGame({seed: Math.floor(Math.random() * 1e9)}), phase: "lobby", secs: secs || 180,
    clients: {}, seats: {}, drafts: {usa: blank(), china: blank()}, ready: {}, committed: {usa: null, china: null},
    sendback: {usa: null, china: null}, chat: {usa: [], china: []}, requests: {usa: [], china: []}, deadline: null, left: null, events: [], turns: [], view: "white", showMoves: false};
}
function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2 && s.game && s.game.upgrades) { s.requests = s.requests || {usa: [], china: []}; return s; } return null; } catch (e) { return null; } }
var H = load() || fresh();
function save() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }

/* ---------- seats and clients ---------- */
function sideOfSeat(sk) { return sk.split(":")[0]; }
function seatsOf(cid) { return Object.keys(H.seats).filter(function (k) { return H.seats[k] === cid; }); }
function sideOf(cid) { var s = seatsOf(cid)[0]; return s ? sideOfSeat(s) : null; }
function who(cid) { var c = H.clients[cid]; return c ? c.name : "Someone"; }
function now() { return Date.now(); }
function leftMs() { return H.left != null ? H.left : H.deadline ? Math.max(0, H.deadline - now()) : null; }

function stateFor(cid) {
  var sd = sideOf(cid), seats = {};
  Object.keys(H.seats).forEach(function (k) { var c = H.clients[H.seats[k]]; seats[k] = c ? c.name : "Taken"; });
  var s = {t: "state", code: H.code, phase: H.phase, secs: H.secs, left: leftMs(), paused: H.left != null, seats: seats, mine: seatsOf(cid),
    turn: H.game.turn, turns: H.game.turns, over: H.game.over, winner: H.game.winner};
  if (sd) {
    s.side = sd;
    s.view = E.view(H.game, sd);
    s.draft = H.drafts[sd];
    s.ready = {}; SEAT_IDS.forEach(function (id) { if (H.ready[sd + ":" + id]) s.ready[id] = true; });
    s.committed = H.committed[sd];
    s.sendback = H.sendback[sd];
    s.chat = H.chat[sd].slice(-60);
    s.requests = H.requests[sd];
    s.events = E.eventsFor(H.game, H.events, sd);
    s.lastTurn = H.events.length ? H.events[0].turn : null;
  }
  return s;
}
function push(cid) { if (net) net.send(cid, stateFor(cid)); }
function pushAll() { Object.keys(H.clients).forEach(push); save(); render(); }
function err(cid, text) { if (net) net.send(cid, {t: "err", text: text}); }

function onMsg(cid, m) {
  if (!m || typeof m !== "object") return;
  var c = H.clients[cid];
  if (m.t === "hi" && c) { c.seen = now(); return push(cid); }
  if (m.t === "hello") {
    H.clients[cid] = {name: String(m.name || "Cadet").slice(0, 40), key: String(m.key || "").slice(0, 40), seen: now()};
    return pushAll();
  }
  if (!c) return err(cid, "Join the room first.");
  c.seen = now();
  var sd = sideOf(cid), mine = seatsOf(cid);
  if (m.t === "seat") {
    var sk = String(m.seat || ""), p = sk.split(":");
    if (E.SIDES.indexOf(p[0]) < 0 || SEAT_IDS.indexOf(p[1]) < 0) return err(cid, "No such seat.");
    if (m.take) {
      if (H.seats[sk] && H.seats[sk] !== cid && H.clients[H.seats[sk]]) return err(cid, "Someone already has that seat.");
      if (sd && sd !== p[0]) return err(cid, "One device plays one side. Leave your " + NAME[sd] + " seats first.");
      H.seats[sk] = cid;
    } else if (H.seats[sk] === cid) { delete H.seats[sk]; delete H.ready[sk]; }
    return pushAll();
  }
  if (!sd) return err(cid, "Take a seat first.");
  var playing = H.phase === "orders";
  if (m.t === "chat") {
    var text = String(m.text || "").trim().slice(0, 300); if (!text) return;
    if (chatDown(sd) && H.seats[sd + ":JFACC"] !== cid) return err(cid, "Team chat is down this turn (cyber attack on comms). Only your JFACC can post.");
    H.chat[sd].push({who: c.name, seat: mine.map(function (k) { return k.split(":")[1]; }).join(", "), text: text, at: now()});
    if (H.chat[sd].length > 120) H.chat[sd].splice(0, H.chat[sd].length - 120);
    return pushAll();
  }
  if (m.t === "request") {
    var en = m.entry || {};
    if (!E.buyInfo(H.game, sd, en)) return err(cid, "That isn't something your side can buy.");
    H.requests[sd].push({id: "q" + now().toString(36) + Math.floor(Math.random() * 99), item: String(en.item), at: en.at ? String(en.at) : null, unit: en.unit ? String(en.unit) : null,
      who: c.name, seat: mine.map(function (k) { return SFUI.SEAT_NAME[k.split(":")[1]].split(" /")[0]; }).join(", ")});
    if (H.requests[sd].length > 20) H.requests[sd].shift();
    return pushAll();
  }
  if (m.t === "reqdone") {
    if (H.seats[sd + ":A4/A7"] !== cid) return err(cid, "Only A4/A7 works the request queue.");
    H.requests[sd] = H.requests[sd].filter(function (q) { return q.id !== m.id; });
    return pushAll();
  }
  if (!playing) return err(cid, H.phase === "lobby" ? "The White Cell hasn't started turn 1 yet." : "Orders are closed until the White Cell starts the next turn.");
  if (m.t === "patch") {
    if (H.committed[sd]) return err(cid, "Your JFACC has committed. Ask them to unlock the orders first.");
    var D = H.drafts[sd], seatIds = mine.map(function (k) { return k.split(":")[1]; });
    Object.keys(m.units || {}).forEach(function (id) {
      var u = E.unitById(H.game, id);
      if (!u || !u.alive || u.side !== sd || !seatIds.some(function (s) { return E.seatOrders(s, u); })) return;
      var o = m.units[id];
      if (o && typeof o === "object") D.units[id] = JSON.parse(JSON.stringify(o)); else delete D.units[id];
    });
    var team = [];
    seatIds.forEach(function (s) { team = team.concat(E.seatTeam(s)); });
    var EMPTY = {posture: {}, approve: {}, repair: [], buy: [], decoys: []};
    Object.keys(m.team || {}).forEach(function (f) { if (team.indexOf(f) >= 0) D[f] = m.team[f] == null ? (f in EMPTY ? JSON.parse(JSON.stringify(EMPTY[f])) : null) : JSON.parse(JSON.stringify(m.team[f])); });
    /* an edit means the seat isn't done any more */
    mine.forEach(function (k) { delete H.ready[k]; });
    return pushAll();
  }
  if (m.t === "ready") {
    var rk = sd + ":" + m.seat; if (H.seats[rk] !== cid) return;
    if (m.on) H.ready[rk] = true; else delete H.ready[rk];
    return pushAll();
  }
  var jfacc = H.seats[sd + ":JFACC"] === cid;
  if (m.t === "commit") {
    if (!jfacc) return err(cid, "Only the JFACC commits the orders.");
    if (m.on) {
      var V = E.validate(H.game, sd, H.drafts[sd]);
      var bad = V.errors.filter(function (e) { return !/^No unit/.test(e); });
      if (bad.length) return err(cid, "Fix these before you commit: " + bad.join(" "));
      H.committed[sd] = {by: c.name, at: now()}; H.sendback[sd] = null;
    } else H.committed[sd] = null;
    if (H.committed.usa && H.committed.china) return resolveTurn();
    return pushAll();
  }
  if (m.t === "sendback") {
    if (!jfacc) return;
    H.committed[sd] = null;
    SEAT_IDS.forEach(function (id) { if (id !== "JFACC") delete H.ready[sd + ":" + id]; });
    H.sendback[sd] = {text: String(m.note || "").trim().slice(0, 200) || "Rework your orders.", by: c.name, at: now()};
    return pushAll();
  }
}

/* ---------- turns ---------- */
function startTurn() {
  if (H.game.over) return;
  H.phase = "orders"; H.left = null; H.deadline = now() + H.secs * 1000;
  H.drafts = {usa: blank(), china: blank()}; H.ready = {}; H.committed = {usa: null, china: null}; H.sendback = {usa: null, china: null};
  pushAll();
}
function resolveTurn() {
  if (H.phase !== "orders") return;
  var t = H.game.turn, orders = {}, notes = [];
  E.SIDES.forEach(function (s) {
    if (H.committed[s]) orders[s] = H.drafts[s];
    /* the US trait, mission command: the seats' orders still go through without the JFACC's commit */
    else if (s === "usa") { orders[s] = H.drafts[s]; notes.push({k: "note", side: s, turn: t, text: "USA did not commit in time. Mission command: the US seats' orders went ahead anyway (anything not legal was dropped)."}); }
    else { orders[s] = blank(); notes.push({k: "note", side: s, turn: t, text: NAME[s] + " did not commit in time, so its units held where they were."}); }
  });
  var r = E.resolve(H.game, orders);
  H.game = r.state; H.events = notes.concat(r.events);
  H.turns.push({turn: t, orders: orders, events: H.events});
  H.phase = H.game.over ? "over" : "replay"; H.deadline = null; H.left = null;
  H.drafts = {usa: blank(), china: blank()}; H.ready = {}; H.committed = {usa: null, china: null}; H.sendback = {usa: null, china: null};
  ui.sel = null; ui.pick = null;
  pushAll();
}
setInterval(function () {
  if (H.phase === "orders" && H.left == null && H.deadline && now() >= H.deadline) resolveTurn();
  drawClock();
}, 500);

function chatDown(sd) { return sd === "china" && H.phase === "orders" && E.active(H.game, "comms", "china").length > 0; }
function releaseInject() {
  if (H.game.over) return;
  var r = E.releaseInject(H.game); H.game = r.state; H.events = H.events.concat(r.events);
  pushAll();
}
function endMatch() {
  var r = E.endNow(H.game); H.game = r.state; H.events = r.events;
  H.turns.push({turn: H.game.turn, orders: {}, events: r.events, ended: true});
  H.phase = "over"; H.deadline = null; H.left = null;
  pushAll();
}

/* ---------- the console ---------- */
function hostSide() { return H.view === "white" ? null : H.view; }
var ui = SFUI.make({
  els: {map: $("map"), panel: $("panel")},
  state: function () { return H.game; },
  view: function () { return hostSide() ? E.view(H.game, hostSide()) : null; },
  side: hostSide,
  orders: function () { return hostSide() ? H.drafts[hostSide()] : null; },
  can: function () { return false; },
  team: ["mainEffort", "approve", "cyber", "sat", "decoys", "posture", "repair", "buy"],
  locked: function () { return true; },
  changed: function () {},
  events: function () { return H.events; },
  listTitle: "Units and their plans",
  panelTop: panelHtml,
  onPanel: onPanel,
  after: drawTop
});

function joinUrl() {
  var u = new URL("../play/", location.href); u.search = "?room=" + H.code + (LOCAL ? "&local=1" : ""); return u.href;
}
function qr(text) {
  try { var q = window.qrcode(0, "M"); q.addData(text); q.make(); return q.createDataURL(5, 2); } catch (e) { return ""; }
}
function clockTxt(ms) { if (ms == null) return "--:--"; var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function drawClock() {
  var el = $("clock"); if (!el) return;
  var ms = leftMs();
  el.textContent = H.phase === "orders" ? clockTxt(ms) + (H.left != null ? " paused" : "") : H.phase === "lobby" ? "Lobby" : H.phase === "over" ? "Game over" : "Between turns";
  el.className = "clock" + (H.phase === "orders" && ms != null && ms < 30000 ? " low" : "");
}
function seatBoard() {
  return '<div class="seatboard">' + E.SIDES.map(function (s) {
    return '<div class="sbcol"><p class="ph"><span class="dot ' + s + '"></span>' + NAME[s] + (H.committed[s] ? ' <span class="tag go">Committed</span>' : "") + "</p>" + E.SEATS.map(function (st) {
      var k = s + ":" + st.id, c = H.clients[H.seats[k]];
      return '<div class="sbrow"><span>' + esc(st.name) + "</span><b>" + (c ? esc(c.name) : '<small>Open</small>') + "</b>" + (H.ready[k] ? '<span class="tag">Done</span>' : "") +
        (c ? '<button type="button" class="lnk" data-act="kick" data-seat="' + esc(k) + '" title="Free this seat">Free</button>' : "") + "</div>";
    }).join("") + "</div>";
  }).join("") + "</div>";
}
function panelHtml() {
  var h = "";
  if (H.phase === "lobby") {
    var url = joinUrl();
    h += '<section class="card room"><h3>Room ' + esc(H.code) + '</h3><img class="qr" src="' + qr(url) + '" alt="QR code for the join link" width="150" height="150">' +
      '<p class="note">Each cadet opens <b>' + esc(url.replace(/^https?:\/\//, "").replace(/\?.*$/, "")) + "</b> and types room <b>" + esc(H.code) + "</b>, or scans the code. Then they pick a seat.</p>" +
      '<div class="row"><button type="button" class="btn sm" data-act="copy">Copy join link</button></div></section>';
  }
  h += '<section class="card"><h3>Turn ' + H.game.turn + " of " + H.game.turns + "</h3>";
  if (H.phase === "lobby" || H.phase === "replay") {
    h += '<label class="fld">Order time per turn <select data-act="secs">' + [120, 180, 240, 300].map(function (s) { return '<option value="' + s + '"' + (H.secs === s ? " selected" : "") + ">" + s / 60 + " minutes</option>"; }).join("") + "</select></label>";
    h += '<div class="row"><button type="button" class="btn go" data-act="start">Start turn ' + H.game.turn + "</button></div>";
    if (H.phase === "replay") h += '<p class="note">Turn ' + (H.game.turn - 1) + " is resolved. Let each staff look over its results, then start the next turn.</p>";
  } else if (H.phase === "orders") {
    h += '<div class="row"><button type="button" class="btn sm" data-act="pause">' + (H.left != null ? "Resume clock" : "Pause clock") + '</button><button type="button" class="btn sm" data-act="more">+1 minute</button>' +
      '<button type="button" class="btn sm go" data-act="resolve">Resolve now</button></div><p class="note">The turn resolves when both JFACCs commit, or when the clock runs out. A side that hasn\'t committed then holds in place.</p>';
  } else h += '<p class="note">' + esc(H.game.winner === "draw" ? "A draw" : NAME[H.game.winner] + " wins") + ", " + H.game.vp.usa + " to " + H.game.vp.china + ".</p>";
  h += "</section>";
  if (!H.game.over) h += '<section class="card"><h3>Injects</h3><p class="note">The game draws one about every other turn. You may release the next card early; the deck picks which one. ' + (H.game.deck || []).length + ' cards left.</p>' +
    '<div class="row"><button type="button" class="btn sm" data-act="inject">Release the next inject now</button><button type="button" class="lnk" data-act="end">End the match now</button></div></section>';
  h += whiteSupply(H.game);
  h += '<section class="card"><h3>Seats</h3>' + seatBoard() + '<p class="note">' + Object.keys(H.clients).length + " device" + (Object.keys(H.clients).length === 1 ? "" : "s") + " in the room. One device may hold several seats of one side.</p></section>";
  return h;
}
function whiteSupply(g) {
  return '<section class="card"><h3>Supply and upgrades</h3>' + E.SIDES.map(function (s) {
    var up = g.upgrades[s], done = Object.keys(up.done).map(function (k) { return E.UPGRADES[k].name; });
    var bl = E.buildings(g, s).map(function (b) { return E.BUILDINGS[b.kind].short; }), d = H.drafts[s] || {};
    return '<p class="brow"><span><b>' + NAME[s] + "</b> " + g.supply[s] + " supply, +" + E.incomeFor(g, s).total + " a turn" + ((d.buy || []).length ? ", " + d.buy.length + " on the buy list" : "") +
      "<br><small>Upgrades: " + esc(done.join(", ") || "none") + (up.doing ? "; " + esc(E.UPGRADES[up.doing.k].name) + " ready turn " + up.doing.ready : "") +
      "<br>Buildings: " + esc(bl.join(", ") || "none") + "</small></span></p>";
  }).join("") + "</section>";
}
var resetArmed = 0, endArmed = 0;
function onPanel(act, t) {
  if (act === "inject") return releaseInject();
  if (act === "end") {
    if (now() - endArmed > 3000) { endArmed = now(); t.textContent = "Press again to end and score the match"; setTimeout(function () { if (t.isConnected) t.textContent = "End the match now"; }, 3000); return; }
    endArmed = 0; return endMatch();
  }
  if (act === "start") return startTurn();
  if (act === "resolve") return resolveTurn();
  if (act === "pause") { if (H.left != null) { H.deadline = now() + H.left; H.left = null; } else { H.left = leftMs(); } return pushAll(); }
  if (act === "more") { if (H.left != null) H.left += 60000; else H.deadline += 60000; return pushAll(); }
  if (act === "secs") { H.secs = +t.value; save(); return; }
  if (act === "kick") { var k = t.dataset.seat; delete H.seats[k]; delete H.ready[k]; return pushAll(); }
  if (act === "copy") { try { navigator.clipboard.writeText(joinUrl()); t.textContent = "Copied"; } catch (e) {} return; }
}
function drawChat() {
  $("chats").innerHTML = E.SIDES.map(function (s) {
    return '<div><p class="seat">' + NAME[s] + '</p><ol class="chat">' + (H.chat[s].slice(-8).map(function (m) { return '<li' + (m.wc ? ' class="wc"' : "") + "><b>" + esc(m.who) + "</b> " + esc(m.text) + "</li>"; }).join("") || '<li class="none">Nothing yet.</li>') + "</ol></div>";
  }).join("");
}
$("chatForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var inp = $("chatIn"), text = inp.value.trim().slice(0, 300); if (!text) return;
  E.SIDES.forEach(function (s) { H.chat[s].push({who: "White Cell", seat: "", text: text, at: now(), wc: true}); });
  inp.value = ""; pushAll();
});

function drawTop() {
  var g = H.game;
  $("turnTxt").textContent = g.over ? "Game over: " + (g.winner === "draw" ? "a draw" : NAME[g.winner] + " wins") : "Turn " + g.turn + " of " + g.turns;
  $("roomTxt").textContent = "Room " + H.code;
  [].forEach.call(document.querySelectorAll("#viewSeg button"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === H.view)); });
  $("score").innerHTML = E.SIDES.map(function (s) { return '<span class="sc ' + s + '"><b>' + NAME[s] + "</b> " + g.vp[s] + " VP <small>" + g.supply[s] + " supply</small></span>"; }).join("");
  drawClock();
}
function drawLog() {
  $("logTitle").textContent = H.events.length ? "Turn " + H.events[H.events.length - 1].turn + " results" : "Last turn";
  $("showMoves").checked = H.showMoves;
  $("log").innerHTML = SFUI.logHtml(H.events, H.showMoves, "Nothing has happened yet. Each seat will see only what its own side saw.");
}
function render() { ui.redraw(); drawLog(); drawChat(); }

$("viewSeg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; H.view = b.dataset.v; ui.sel = null; save(); render(); });
$("showMoves").addEventListener("change", function () { H.showMoves = this.checked; save(); drawLog(); });
function hlFrom(li) { ui.highlight(li.dataset.at.split(",").map(Number)); }
$("log").addEventListener("click", function (e) { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); });
$("log").addEventListener("keydown", function (e) { if (e.key === "Enter") { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); } });
$("resetBtn").addEventListener("click", function () {
  var b = this;
  if (now() - resetArmed > 3000) { resetArmed = now(); b.textContent = "Press again: new match and room"; setTimeout(function () { b.textContent = "Reset Everything"; }, 3000); return; }
  resetArmed = 0; b.textContent = "Reset Everything";
  var old = H; H = fresh(old.secs); save(); location.reload();
});
$("legend").innerHTML = SFUI.legendHtml();

var net = null;
function status(s) { var el = $("netTxt"); el.textContent = {connecting: "Opening the room", live: "Room open", error: "Connection trouble, retrying", reconnecting: "Reconnecting"}[s] || s; el.className = "net " + s; }
net = window.SFNet.host(H.code, {onMsg: onMsg, onStatus: status, onOpen: function () { Object.keys(H.clients).forEach(push); }});
render();
setTimeout(function () { Object.keys(H.clients).forEach(push); }, 300);
})();
