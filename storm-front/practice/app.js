/* Storm Front practice mode (week 5; design doc: "a practice mode lets cadets try their seat ahead of time").
   Pick a side and a seat (or the whole staff), then play against the computer staff (bot.js) that plays from its own fogged
   view: it is there to give your seat something to react to, not to teach strategy. Your own staff's other
   seats hold in place unless you pick the whole staff. Fog of war is on, as in a real match.
   Saved in localStorage d250-storm-front-practice-v1. */
(function () {
"use strict";
var E = window.SFEngine, NAME = E.SIDE_NAME, esc = SFUI.esc;
var KEY = "d250-storm-front-practice-v1";
var $ = function (id) { return document.getElementById(id); };
function blank() { return {units: {}, sat: null, sat2: null, mainEffort: null, meLock: false, posture: {}, buy: [], buyA2: [], buyA3: [], buyMob: [], buyJ: [], learn: [], reload: [], mark: [], approve: {}}; }
var S = load();
function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); return s && s.game && s.game.v === 1 && s.side && E.mapFits(s.game) ? s : null; } catch (e) { return null; } }
function save() { try { if (S) localStorage.setItem(KEY, JSON.stringify(S)); else localStorage.removeItem(KEY); } catch (e) {} }
var pick = {side: "usa", seat: "A3"};
function seats() { return S.seat === "all" ? E.SEATS.map(function (q) { return q.id; }) : [S.seat]; }
function team() { var t = []; seats().forEach(function (s) { t = t.concat(E.seatTeam(s)); }); return t; }

var ui = SFUI.make({
  els: {map: $("map"), panel: $("panel"), sel: $("sel"), cmd: $("cmd"), log: $("logbox")},
  state: function () { return S.game; },
  view: function () { return E.view(S.game, S.side, S.orders, S.foe && S.foe.turn === S.game.turn ? S.foe.orders : null); },
  side: function () { return S.side; },
  orders: function () { return S.orders; },
  can: function (u) { return seats().some(function (s) { return E.seatOrders(s, u); }); },
  get team() { return S ? team() : []; },
  locked: function () { return S.game.over; },
  /* a stand-in approves for a seat nobody plays */
  autoApprove: function (by) { return seats().indexOf(by || "JFACC") < 0; },
  changed: function (p) { if (p && p.team && p.team.ally && S.side) { E.allyPick(S.game, S.side, p.team.ally); S.orders.ally = null; } if (p && p.team && p.team.cyber && S.side) { E.useCyber(S.game, S.side); S.orders.cyber = null; } if (p && p.team && p.team.meLock && S.side) E.payFocus(S.game, S.side, (S.orders || {}).mainEffort); if (p && p.team && p.team.learn && S.side) { p.team.learn.forEach(function (k) { E.learn(S.game, S.side, k); }); S.orders.learn = []; } Object.keys((p && p.units) || {}).forEach(function (id) { var o = p.units[id], u = o && o.modeLock && E.unitById(S.game, id); if (u) E.lockPosture(S.game, u.side, id, o.mode); var c = o && o.loadLock && o.load && E.unitById(S.game, id); if (c) E.lockCargo(S.game, c.side, id, o.load, S.orders); if (o && o.looksLock && o.looks) { E.lockLooks(S.game, E.unitById(S.game, id).side, id, o.looks); delete o.looks; delete o.looksLock; } if (o && o.unload) { var uq = E.unitById(S.game, id); E.unloadNow(S.game, uq.side, id, o.unload); delete o.unload; } }); save(); },
  events: function () { return S.events; },
  listTitle: "Your side's units",
  seatNote: function (id) { return seats().indexOf(id) >= 0 ? " (you)" : ""; },
  panelTop: function () {
    var g = S.game;
    return '<div class="phrow gdup"><h2 class="ph">' + SFUI.flag(S.side) + NAME[S.side] + ", " + esc(S.seat === "all" ? "whole staff" : SFUI.SEAT_NAME[S.seat] || S.seat) + "</h2>" + SFGuide.button(seats(), S.side, "Guide") + "</div>";
  },
  mapNotes: function () { var g = S.game;
    return [g.over && !SFFX.ended(true) ? "" : g.over ? "Practice over: " + E.resultOf(g) + ". Reset Everything starts another." : g.turn === 1 ? "The computer plays the other side" + (S.seat === "all" ? "" : " and the rest of your staff holds") + ". Press End the day when you're done." : ""];
  },
  onPanel: function () {},
  /* the photo of an approved aim; a side with two aims has each taken when approved (23 Dec 2026) */
  satShot: function (sd, c) { E.satTake(S.game, sd, S.orders, c); save(); },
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
    if (d.carry && c.to && E.islandAt(c.to[0], c.to[1])) c.drop = true;
    var t = {units: {}, approve: {}}; t.units[u.id] = c; t.approve[E.spendKey("drop", u.id)] = true;
    if (!E.validate(g, side, t).errors.length) o.units[u.id] = c;
    else if (c.drop) { delete c.drop; if (!E.validate(g, side, t).errors.length) o.units[u.id] = c; }
  });
  var mb = Object.keys(g.bases).map(function (k) { return g.bases[k]; }).filter(function (b) { return b.side === side && b.kind === "main"; })[0];
  if (E.satTurn(g, side)) o.sat = [Math.floor(rnd() * E.SCENARIO.w), Math.floor(rnd() * E.SCENARIO.h)];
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
  $("pick").innerHTML = '<h2>Practice a seat</h2><p class="note">Try your seat before the match. Fog of war is on. The other side is a computer staff: it lands infantry, covers its islands and strikes what it can see, from its own fogged view. Easy uses everything Normal does but builds up slower, so start there.</p>' +
    '<div class="fld"><span>Side</span><div class="seg">' + E.SIDES.map(function (s) { return '<button type="button" data-ps="' + s + '" aria-pressed="' + (pick.side === s) + '">' + NAME[s] + "</button>"; }).join("") + "</div></div>" +
    '<div class="fld"><span>Seat</span><div class="seg wrapseg">' + opts.map(function (q) { return '<button type="button" data-pseat="' + esc(q[0]) + '" aria-pressed="' + (pick.seat === q[0]) + '">' + esc(q[1]) + "</button>"; }).join("") + "</div></div>" +
    '<div class="fld"><span>Computer</span><div class="seg">' + [["easy", "Easy"], ["normal", "Normal"]].map(function (q) { return '<button type="button" data-plevel="' + q[0] + '" aria-pressed="' + ((pick.level || "easy") === q[0]) + '">' + q[1] + "</button>"; }).join("") + "</div></div>" +
    '<div class="row">' + SFGuide.button(pick.seat === "all" ? [] : [pick.seat], pick.side) + '<button type="button" class="btn go" id="startBtn">Start practice</button></div>';
}
$("pick").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  if (b.dataset.ps) { pick.side = b.dataset.ps; drawPick(); }
  else if (b.dataset.pseat) { pick.seat = b.dataset.pseat; drawPick(); }
  else if (b.dataset.plevel) { pick.level = b.dataset.plevel; drawPick(); }
  else if (b.id === "startBtn") {
    S = {game: E.newGame({seed: Math.floor(Math.random() * 1e9)}), side: pick.side, seat: pick.seat, level: pick.level || "easy", botSeed: Math.floor(Math.random() * 1e6) + 1, botStyle: ["balanced", "aggressive", "defensive"][Math.floor(Math.random() * 3)], orders: blank(), events: [], showMoves: false};
    /* the computer staff plays its own COA and perk (the player's side has none in practice) */
    if (window.SFBot) { E.setCoa(S.game, E.OTHER[S.side], SFBot.pickCoa(S.botStyle)); E.setPerk(S.game, E.OTHER[S.side], SFBot.pickPerk(E.OTHER[S.side])); }
    save(); render();
  }
});
function drawTop() {
  if (!S) return;
  var g = S.game, v = E.view(g, S.side);
  $("turnTxt").textContent = g.over && !SFFX.ended(true) ? "Day " + g.turn + " results" : g.over ? "Practice over" : "Day " + g.turn + " of " + g.turns;
  SFFX.score($("score"), g.vp, null, [S.side]); var pend = {}; pend[S.side] = E.approvedSpend(g, S.side, S.orders); var rq = {}; rq[S.side] = {have: E.researchOf(g, S.side), xp: E.xpOf(g, S.side)}; var ic = {}; if (!g.over) ic[S.side] = E.projected(g, S.side, S.orders); SFFX.supply($("supply"), g.supply, [S.side], pend, rq, ic);
  $("resolveBtn").disabled = g.over;
}
function drawLog() {
  if (!S) return;
  $("showMoves").checked = S.showMoves;
  $("logTitle").textContent = S.events.length ? "Day " + S.events[0].turn + ": what your side saw" : "Last day";
  $("replayBtn").hidden = SFFX.calm() || !S.events.some(function (e) { return e.at; });
  $("log").innerHTML = SFUI.logHtml(S.events, S.showMoves, "Give your orders, then press End the day.");
  SFUI.logUpTo();
}
/* The computer side plans its day as the day opens, so its photo and its track warn you during the day (25 Dec 2026) */
function foeDay() {
  /* with nobody in the JFACC seat, the stand-in picks the Allied reinforcements once the day has played */
  var al = S && !S.game.over && !SFFX.busy() && seats().indexOf("JFACC") < 0 && E.alliesOf(S.game, S.side);
  if (al && !al.pick) E.allyPick(S.game, S.side, window.SFBot ? SFBot.pickAlly(S.game, S.side) : al.opts[0]);
  if (!S || S.game.over || !window.SFBot || (S.foe && S.foe.turn === S.game.turn)) return;
  var g = S.game, them = E.OTHER[S.side]; E.allyPick(g, them, SFBot.pickAlly(g, them)); var o = SFBot.orders(g, them, {seed: S.botSeed || 1, style: S.botStyle || "balanced", level: S.level || "normal"});
  E.satAims(o).forEach(function (q) { E.satTake(g, them, o, q.at); });
  if (o.cyber) { E.useCyber(g, them); o.cyber = null; }   /* its cyber attack shows at once */
  o.approve = o.approve || {}; E.markIds(o).forEach(function (id) { o.approve[E.spendKey("mark", id)] = true; });
  S.foe = {turn: g.turn, orders: o}; save();
}
function render() { foeDay(); SFUI.inGame(!!S && !SFFX.ended(!!S.game.over)); SFUI.tint(S && S.side); drawPick(); if (S) { ui.redraw(); drawLog(); } }

$("resolveBtn").addEventListener("click", function () {
  if (!S || S.game.over) return;
  var g = S.game, them = E.OTHER[S.side], orders = {};
  orders[S.side] = S.orders; orders[them] = S.foe && S.foe.turn === g.turn ? S.foe.orders : botOrders(g, them, (g.turn * 7919 + 17) % 2147483647 || 1);
  var r = E.resolve(g, orders);
  S.game = r.state; S.events = E.eventsFor(r.state, r.events, S.side); S.orders = blank(); ui.sel = null; ui.pick = null; ui.hl = null;
  save(); SFFX.hold(); ui.showLog(); render(); watch(true);
});
/* Week 7: the turn plays on the map, then a banner opens the next one. */
function litLog(i) {
  SFUI.logUpTo(i);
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
    if (fresh && g.over) { render(); SFFX.gameOver(g, g.vp); } else if (fresh) SFFX.banner("Day " + g.turn + " of " + g.turns, "Your orders", S.side);
  }});
}
/* the result shows once the last day has played (Captain Russell, 24 Dec 2026: no spoilers) */
SFFX.onIdle(function () { if (S) render(); });
$("replayBtn").addEventListener("click", function () { watch(false); });
var resetArmed = 0;
$("resetBtn").addEventListener("click", function () {
  var b = this;
  if (Date.now() - resetArmed > 3000) { resetArmed = Date.now(); b.textContent = "Press again to reset"; setTimeout(function () { b.textContent = "Reset Everything"; }, 3000); return; }
  resetArmed = 0; b.textContent = "Reset Everything"; if (S) { pick.side = S.side; pick.seat = S.seat; pick.level = S.level || "easy"; } S = null; ui.sel = null; save(); render();
});
$("showMoves").addEventListener("change", function () { S.showMoves = this.checked; drawLog(); save(); });
$("log").addEventListener("click", function (e) { var li = e.target.closest("li[data-at]"); if (li) ui.highlight(li.dataset.at.split(",").map(Number)); });
$("legend").innerHTML = SFUI.legendHtml();
render();
})();
