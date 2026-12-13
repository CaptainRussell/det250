/* Storm Front: the one-screen test mode. Both sides' orders are given on this one screen, then
   Resolve turn runs the engine. Switch between the USA and China views to see each side's fog of
   war; the White Cell view shows the whole truth. The map and order panels are the same ones the
   seats use in a real match (../ui.js). Saved in localStorage d250-storm-front-test-v1. */
(function () {
"use strict";
var E = window.SFEngine, SC = E.SCENARIO, NAME = E.SIDE_NAME, esc = SFUI.esc;
var KEY = "d250-storm-front-test-v1";
var ALL_TEAM = ["mainEffort", "approve", "cyber", "sat", "decoys", "posture", "repair", "buy"];

var S = load() || fresh();
function fresh() { return {game: E.newGame({seed: Math.floor(Math.random() * 1e9)}), orders: {usa: blank(), china: blank()}, view: "usa", events: [], showMoves: false}; }
function blank() { return {units: {}, cyber: null, sat: null, mainEffort: null, posture: {}, repair: [], buy: [], approve: {}, decoys: []}; }
function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); return s && s.game && s.game.v === 1 && s.game.upgrades ? s : null; } catch (e) { return null; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
var $ = function (id) { return document.getElementById(id); };
function side() { return S.view === "white" ? null : S.view; }

var ui = SFUI.make({
  els: {map: $("map"), panel: $("panel")},
  state: function () { return S.game; },
  view: function () { return side() ? E.view(S.game, side()) : null; },
  side: side,
  orders: function () { return side() ? S.orders[side()] : null; },
  can: function () { return true; },
  team: ALL_TEAM,
  locked: function () { return S.game.over; },
  changed: function () { save(); },
  events: function () { return S.events; },
  panelTop: function () {
    var sd = side(), g = S.game;
    if (!sd) return whiteHtml();
    return '<h2 class="ph"><span class="dot ' + sd + '"></span>' + NAME[sd] + " orders, turn " + g.turn + "</h2>" +
      (g.over ? '<p class="note">The game is over. Reset Everything starts a new one.</p>' : "");
  },
  onPanel: function (act, t) {
    if (act === "roe") { S.game.roe.homeStrikes = t.checked; save(); ui.redraw(); }
    if (act === "inject") { var r = E.releaseInject(S.game); S.game = r.state; S.events = S.events.concat(r.events); render(); }
  },
  after: function () { drawTop(); save(); }
});

function whiteHtml() {
  var g = S.game, h = '<h2 class="ph">White Cell view</h2><p class="note">Everything, with no fog. In a real match only the White Cell laptop shows this; each seat sees only its own side. Orders are given in the USA and China views.</p>';
  h += '<section class="card"><h3>Rules of engagement</h3><label class="chk"><input type="checkbox" data-act="roe"' + (g.roe.homeStrikes ? " checked" : "") +
    "> Strikes on home bases allowed</label><p class=\"note\">Off at the start. In a match only the random ROE inject turns it on; this switch is for testing.</p></section>";
  h += '<section class="card"><h3>Inject deck</h3><p class="note">The game draws an inject about every other turn. ' + (g.deck || []).length + ' cards left; the next is hidden.</p><div class="row"><button type="button" class="btn sm" data-act="inject"' + (g.over ? " disabled" : "") + ">Release the next inject now</button></div></section>";
  h += whiteSupply(g);
  h += '<section class="card"><h3>Islands</h3>' + SC.islands.map(function (i) { var hd = g.islands[i.id].holder;
    return '<p class="brow"><span><b>' + esc(i.name) + "</b> <small>" + esc(i.note) + "</small></span><span class=\"hold " + (hd || "") + '">' + (hd ? NAME[hd] : "Not held") + "</span></p>"; }).join("") + "</section>";
  return h + '<section class="card"><h3>Match</h3><p class="note">Seed ' + esc(g.seed) + ". The same seed and the same orders always play out the same way.</p></section>";
}
function whiteSupply(g) {
  return '<section class="card"><h3>Supply and upgrades</h3>' + E.SIDES.map(function (s) {
    var up = g.upgrades[s], done = Object.keys(up.done).map(function (k) { return E.UPGRADES[k].name; });
    var bl = E.buildings(g, s).map(function (b) { return E.BUILDINGS[b.kind].short; });
    return '<p class="brow"><span><b>' + NAME[s] + "</b> " + g.supply[s] + " supply, +" + E.incomeFor(g, s).total + " a turn<br><small>Upgrades: " + esc(done.join(", ") || "none") + (up.doing ? "; " + esc(E.UPGRADES[up.doing.k].name) + " ready turn " + up.doing.ready : "") +
      "<br>Buildings: " + esc(bl.join(", ") || "none") + "</small></span></p>";
  }).join("") + "</section>";
}
function drawTop() {
  var g = S.game;
  $("turnTxt").textContent = g.over ? "Game over: " + (g.winner === "draw" ? "a draw" : NAME[g.winner] + " wins") : "Turn " + g.turn + " of " + g.turns;
  [].forEach.call(document.querySelectorAll("#viewSeg button"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === S.view)); });
  $("score").innerHTML = E.SIDES.map(function (s) { return '<span class="sc ' + s + '"><b>' + NAME[s] + "</b> " + g.vp[s] + " VP <small>" + g.supply[s] + " supply</small></span>"; }).join("");
  $("resolveBtn").disabled = g.over;
}
function drawLog() {
  $("logTitle").textContent = S.events.length ? "Turn " + S.events[0].turn + " results" : "Last turn";
  $("showMoves").checked = S.showMoves;
  $("log").innerHTML = SFUI.logHtml(S.events, S.showMoves, "Give orders on both sides, then Resolve turn. Test mode lists every event; in a real match each seat sees only what its side saw.");
}
function render() { ui.redraw(); drawLog(); }

$("viewSeg").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  S.view = b.dataset.v; ui.pick = null;
  var u = ui.sel && E.unitById(S.game, ui.sel); if (u && side() && u.side !== side()) ui.sel = null;
  render();
});
$("resolveBtn").addEventListener("click", function () {
  if (S.game.over) return;
  var r = E.resolve(S.game, S.orders);
  S.game = r.state; S.events = r.events; S.orders = {usa: blank(), china: blank()}; ui.sel = null; ui.pick = null; ui.hl = null;
  render();
  document.querySelector(".logbox").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest"});
});
var resetArmed = 0;
$("resetBtn").addEventListener("click", function () {
  var b = this;
  if (Date.now() - resetArmed > 3000) { resetArmed = Date.now(); b.textContent = "Press again to reset"; setTimeout(function () { b.textContent = "Reset Everything"; }, 3000); return; }
  resetArmed = 0; b.textContent = "Reset Everything"; var v = S.view; S = fresh(); S.view = v; ui.sel = null; ui.pick = null; render();
});
$("showMoves").addEventListener("change", function () { S.showMoves = this.checked; drawLog(); save(); });
function hlFrom(li) { ui.highlight(li.dataset.at.split(",").map(Number)); }
$("log").addEventListener("click", function (e) { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); });
$("log").addEventListener("keydown", function (e) { if (e.key === "Enter") { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); } });
$("legend").innerHTML = SFUI.legendHtml();
render();
})();
