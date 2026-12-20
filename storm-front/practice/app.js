/* Storm Front practice mode (week 5; design doc: "a practice mode lets cadets try their seat ahead of time").
   Pick a side and a seat (or the whole staff), then play against the computer staff (bot.js) that plays from its own fogged
   view: it is there to give your seat something to react to, not to teach strategy. Your own staff's other
   seats hold in place unless you pick the whole staff. Fog of war is on, as in a real match.
   Saved in localStorage d250-storm-front-practice-v1. */
(function () {
"use strict";
var E = window.SFEngine, NAME = E.SIDE_NAME, esc = SFUI.esc;
/* ?tour=1 is the guided turn (tour.js): its own save, a fixed opening as the whole USA staff. */
var TOUR = /[?&]tour=1/.test(location.search);
/* ?side=china runs it as the China staff; ?embed=1 is the sandbox a match seat opens in its lobby (play/): no bar,
   its own save per side, and nothing here ever reaches the match or the White Cell. */
var TSIDE = /[?&]side=china/.test(location.search) ? "china" : "usa", EMBED = TOUR && /[?&]embed=1/.test(location.search);
if (EMBED) document.documentElement.classList.add("embed");
var KEY = TOUR ? "d250-storm-front-tour-v1" + (TSIDE === "china" ? "-china" : "") : "d250-storm-front-practice-v1";
var $ = function (id) { return document.getElementById(id); };
function blank() { return {units: {}, cyber: null, sat: null, mainEffort: null, meLock: false, posture: {}, repair: [], buy: [], buyA2: [], buyA3: [], buyMob: [], buyA6: [], buyJ: [], buyA5: [], approve: {}, decoys: []}; }
var S = load();
function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); return s && s.game && s.game.v === 1 && s.side ? s : null; } catch (e) { return null; } }
function save() { try { if (S) localStorage.setItem(KEY, JSON.stringify(S)); else localStorage.removeItem(KEY); } catch (e) {} }
var pick = {side: "usa", seat: "A3"};
function seats() { return S.seat === "all" ? E.SEATS.map(function (q) { return q.id; }) : [S.seat]; }
function team() { var t = []; seats().forEach(function (s) { t = t.concat(E.seatTeam(s)); }); return t; }

var ui = SFUI.make({
  els: {map: $("map"), panel: $("panel"), sel: $("sel"), cmd: $("cmd"), log: $("logbox")},
  state: function () { return S.game; },
  view: function () { return E.view(S.game, S.side); },
  side: function () { return S.side; },
  orders: function () { return S.orders; },
  can: function (u) { return seats().some(function (s) { return E.seatOrders(s, u); }); },
  get team() { return S ? team() : []; },
  locked: function () { return S.game.over; },
  /* a stand-in approves for a seat nobody plays; the guided turn approves everything so it stays short */
  autoApprove: function (by) { return TOUR || seats().indexOf(by || "JFACC") < 0; },
  changed: function () { save(); },
  events: function () { return S.events; },
  listTitle: "Your side's units",
  seatNote: function (id) { return seats().indexOf(id) >= 0 ? " (you)" : ""; },
  panelTop: function () {
    var g = S.game;
    return '<div class="phrow"><h2 class="ph"><span class="dot ' + S.side + '"></span>' + NAME[S.side] + ", " + esc(S.seat === "all" ? "whole staff" : SFUI.SEAT_NAME[S.seat] || S.seat) + "</h2>" + SFGuide.button(seats(), S.side, "Guide") + "</div>" +
      (g.over ? '<p class="banner ok">Practice over: ' + esc(g.winner === "draw" ? "a draw" : NAME[g.winner] + " wins") + ". Reset Everything starts another.</p>" :
        '<p class="note">You give orders for your ' + (S.seat === "all" ? "whole staff" : "seat") + "; " + (S.seat === "all" ? "" : "the rest of your staff holds in place, and ") + "the computer staff plays the other side. Press End day when you're done.</p>");
  },
  onPanel: function () {},
  pin: function () {}, pinSeat: function () { return S && S.seat && S.seat !== "all" ? S.seat : "JFACC"; },
  after: function () { drawTop(); save(); }
});

/* The old practice opponent (random legal orders), kept as a fallback if bot.js doesn't load. */
function botOrders(g, side, seed) {
  var r = seed, rnd = function () { r = (r * 16807) % 2147483647; return r / 2147483647; };
  var o = blank();
  g.units.filter(function (u) { return u.alive && u.side === side; }).forEach(function (u) {
    var cells = E.moveCells(g, u); if (!cells.length) return;
    var d = E.UNITS[u.type], c = {};
    var safe = cells.filter(function (p) { var f = E.fuelCheck(g, u, p); return !f || f.ok; });
    if (safe.length && rnd() < .7) c.to = safe[Math.floor(rnd() * safe.length)];
    if (d.sam) c.mode = rnd() < .75 ? "active" : "silent";
    if (d.carry && c.to && E.islandAt(c.to[0], c.to[1]) && E.landingOk(c.to[0], c.to[1])) c.drop = true;
    var t = {units: {}, approve: {}}; t.units[u.id] = c; t.approve[E.spendKey("drop", u.id)] = true;
    if (!E.validate(g, side, t).errors.length) o.units[u.id] = c;
    else if (c.drop) { delete c.drop; if (!E.validate(g, side, t).errors.length) o.units[u.id] = c; }
  });
  var air = g.units.filter(function (u) { return u.alive && u.side === side && E.isAir(u); });
  o.cyber = rnd() < .5 || !air.length ? {attack: [Math.floor(rnd() * 16), Math.floor(rnd() * 12)]} : {protect: air[Math.floor(rnd() * air.length)].id};
  if (E.satTurn(g, side)) o.sat = [Math.floor(rnd() * 16), Math.floor(rnd() * 12)];
  if (rnd() < .5) {
    var cat = E.catalog(g, side).filter(function (q) { return q.item.indexOf("unit:") === 0; });
    if (cat.length) { var q = cat[Math.floor(rnd() * cat.length)], base = Object.keys(g.bases).filter(function (k) { return g.bases[k].side === side; })[0];
      var t2 = {buy: [{id: "p" + g.turn, item: q.item, at: base}], approve: {}}; t2.approve["p" + g.turn] = true; if (!E.validate(g, side, t2).errors.length) { o.buy = t2.buy; o.approve = t2.approve; } }
  }
  E.spendsOf(g, side, o).forEach(function (x) { o.approve[x.key] = true; });
  if (E.validate(g, side, o).errors.length) { Object.keys(E.BUY_FIELD).forEach(function (k) { o[E.BUY_FIELD[k]] = []; }); o.sat = null; }
  return o;
}

function drawPick() {
  var on = !S;
  $("pick").hidden = !on; document.querySelector(".layout").hidden = on;
  [$("resolveBtn"), $("resetBtn")].forEach(function (b) { b.hidden = on; });
  if (!on) return;
  var opts = E.SEATS.map(function (q) { return [q.id, q.name]; }).concat([["all", "Whole staff"]]);
  $("pick").innerHTML = '<h2>Practice a seat</h2><p class="note">Try your seat before the match. Fog of war is on. The other side is a computer staff: it lands garrisons, covers its islands and strikes what it can see, from its own fogged view. It plays simply, so a good staff should beat it.</p>' +
    '<div class="fld"><span>Side</span><div class="seg">' + E.SIDES.map(function (s) { return '<button type="button" data-ps="' + s + '" aria-pressed="' + (pick.side === s) + '">' + NAME[s] + "</button>"; }).join("") + "</div></div>" +
    '<div class="fld"><span>Seat</span><div class="seg wrapseg">' + opts.map(function (q) { return '<button type="button" data-pseat="' + esc(q[0]) + '" aria-pressed="' + (pick.seat === q[0]) + '">' + esc(q[1]) + "</button>"; }).join("") + "</div></div>" +
    '<div class="row">' + SFGuide.button(pick.seat === "all" ? [] : [pick.seat], pick.side, "Read the seat guide") + '<button type="button" class="btn go" id="startBtn">Start practice</button></div>';
}
$("pick").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  if (b.dataset.ps) { pick.side = b.dataset.ps; drawPick(); }
  else if (b.dataset.pseat) { pick.seat = b.dataset.pseat; drawPick(); }
  else if (b.id === "startBtn") {
    S = {game: E.newGame({seed: Math.floor(Math.random() * 1e9)}), side: pick.side, seat: pick.seat, botSeed: Math.floor(Math.random() * 1e6) + 1, botStyle: ["balanced", "aggressive", "defensive"][Math.floor(Math.random() * 3)], orders: blank(), events: [], showMoves: false};
    /* the computer staff plays its own COA (the player's side has none in practice) */
    if (window.SFBot) E.setCoa(S.game, E.OTHER[S.side], SFBot.pickCoa(S.botStyle), SFBot.pickScheme(S.botStyle));
    save(); render();
  }
});
function drawTop() {
  if (!S) return;
  var g = S.game, v = E.view(g, S.side);
  $("turnTxt").textContent = g.over ? "Practice over" : "Day " + g.turn + " of " + g.turns;
  SFFX.score($("score"), g.vp, null, [S.side]); var pend = {}; pend[S.side] = E.approvedSpend(g, S.side, S.orders); var rq = {}; rq[S.side] = {have: E.researchOf(g, S.side), pend: E.approvedResearch(g, S.side, S.orders)}; var ic = {}; ic[S.side] = E.projected(g, S.side, S.orders); SFFX.supply($("supply"), g.supply, [S.side], pend, rq, ic);
  $("resolveBtn").disabled = g.over;
}
function drawLog() {
  if (!S) return;
  $("showMoves").checked = S.showMoves;
  $("logTitle").textContent = S.events.length ? "Day " + S.events[0].turn + ": what your side saw" : "Last day";
  $("replayBtn").hidden = SFFX.calm() || !S.events.some(function (e) { return e.at; });
  $("log").innerHTML = SFUI.logHtml(S.events, S.showMoves, "Give your orders, then press End day.");
}
function render() { drawPick(); if (S) { ui.redraw(); drawLog(); } }

$("resolveBtn").addEventListener("click", function () {
  if (!S || S.game.over) return;
  var g = S.game, them = E.OTHER[S.side], orders = {};
  orders[S.side] = S.orders; orders[them] = window.SFBot ? SFBot.orders(g, them, {seed: S.botSeed || 1, style: S.botStyle || "balanced"}) : botOrders(g, them, (g.turn * 7919 + 17) % 2147483647 || 1);
  var r = E.resolve(g, orders);
  S.game = r.state; S.events = E.eventsFor(r.state, r.events, S.side); S.orders = blank(); ui.sel = null; ui.pick = null; ui.hl = null;
  save(); SFFX.hold(); ui.showLog(); render(); watch(true);
});
/* Week 7: the turn plays on the map, then a banner opens the next one. */
function litLog(i) {
  document.querySelectorAll("#log li.on").forEach(function (li) { li.classList.remove("on"); });
  var li = i >= 0 && document.querySelector('#log li[data-i="' + i + '"]');
  /* scroll only the log's own box, never the page, so the map stays in view while the turn plays */
  if (li) { li.classList.add("on"); var box = document.getElementById("log"); if (box.scrollHeight > box.clientHeight) box.scrollTop += li.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2; }
}
function watch(fresh) {
  var g = S.game;
  $("map").scrollIntoView({behavior: SFFX.calm() ? "auto" : "smooth", block: "nearest"});
  SFFX.play($("map"), S.events, {state: g, side: S.side, onStep: function (e) { litLog(S.events.indexOf(e)); }, done: function () {
    litLog(-1);
    if (fresh && g.over) SFFX.gameOver(g.winner, g.vp); else if (fresh) SFFX.banner("Day " + g.turn + " of " + g.turns, "Your orders", S.side);
  }});
}
$("replayBtn").addEventListener("click", function () { watch(false); });
var resetArmed = 0;
$("resetBtn").addEventListener("click", function () {
  var b = this;
  if (Date.now() - resetArmed > 3000) { resetArmed = Date.now(); b.textContent = "Press again to reset"; setTimeout(function () { b.textContent = "Reset Everything"; }, 3000); return; }
  resetArmed = 0; b.textContent = "Reset Everything"; if (S) { pick.side = S.side; pick.seat = S.seat; } S = TOUR ? tourGame() : null; ui.sel = null; save(); render(); if (TOUR) { sessionStorage.setItem("d250-storm-front-tour-step", "0"); location.reload(); }
});
$("showMoves").addEventListener("change", function () { S.showMoves = this.checked; drawLog(); save(); });
$("log").addEventListener("click", function (e) { var li = e.target.closest("li[data-at]"); if (li) ui.highlight(li.dataset.at.split(",").map(Number)); });
$("legend").innerHTML = SFUI.legendHtml();
/* The guided turn starts on turn 2: both sides held on turn 1, so the first income (sides start with 10 supply) is in. */
function tourGame() { var g = E.resolve(E.newGame({seed: 2026, perks: "map"}), {usa: blank(), china: blank()}).state;
  return {game: g, tourStart: g.turn, side: TSIDE, seat: "all", botSeed: 7, botStyle: "balanced", orders: blank(), events: [], showMoves: false, tour: true}; }
if (TOUR && (!S || EMBED)) { S = tourGame(); save(); } /* the lobby sandbox starts fresh every time it opens */
render();
if (TOUR) window.SFPractice = {side: TSIDE, embed: EMBED, state: function () { return S; }, ui: ui,
  restart: function () { S = tourGame(); ui.sel = null; ui.pick = null; save(); render(); }};
})();
