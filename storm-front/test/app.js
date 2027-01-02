/* Storm Front: the one-screen test mode. Both sides' orders are given on this one screen, then
   Resolve turn runs the engine. Switch between the USA and China views to see each side's fog of
   war; the White Cell view shows the whole truth. The map and order panels are the same ones the
   seats use in a real match (../ui.js). Saved in localStorage d250-storm-front-test-v1. */
(function () {
"use strict";
var E = window.SFEngine, SC = E.SCENARIO, NAME = E.SIDE_NAME, esc = SFUI.esc;
var KEY = "d250-storm-front-test-v1";
var ALL_TEAM = ["mainEffort", "meLock", "approve", "sat", "sat2", "mark", "posture", "reload", "buy", "buyA2", "buyA3", "buyMob", "buyJ", "learn"];

var S = load() || fresh();
/* test mode always opens as the White Cell (Captain Russell, 20 Dec 2026) */
S.view = "white"; S.seat = null; S.watch = false;
/* random maps (19 Dec 2026): the Map pick in the toolbar; a new pick or Reset Everything deals a new map */
function mapSpec(k) { return k ? {seed: String(Math.floor(Math.random() * 1e9)), layout: k === "any" ? undefined : k} : null; }
function fresh(mk, days) { var g = E.newGame({seed: Math.floor(Math.random() * 1e9), map: mapSpec(mk), days: days}); return upgrade({game: g, orders: {usa: blank(), china: blank()}, view: "white", events: [], showMoves: false}); }
/* Week 4: both plans, the debrief snapshots and each day's events. Before day 1 resolves, each side's COA brief opens full screen. */
function upgrade(s) {
  if (!s.plans) s.plans = {usa: SFPlan.blank(), china: SFPlan.blank()};
  SFPlan.fix(s.plans.usa).wgRun = null; SFPlan.fix(s.plans.china).wgRun = null;
  if (!s.snaps) s.snaps = [SFPlan.snap(s.game)];
  if (!s.turnEvents) s.turnEvents = [null];
  return s;
}
function phase() { return S.game.over ? "over" : S.snaps.length < 2 ? "plan" : "orders"; }
var ALL_SEATS = E.SEATS.map(function (q) { return q.id; });
function blank() { return {units: {}, sat: null, sat2: null, mainEffort: null, meLock: false, posture: {}, buy: [], buyA2: [], buyA3: [], buyMob: [], buyJ: [], learn: [], reload: [], mark: [], approve: {}, branch: null}; }
function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); return s && s.game && s.game.v === 1 && s.game.upgrades && E.mapFits(s.game) ? upgrade(s) : null; } catch (e) { return null; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
var $ = function (id) { return document.getElementById(id); };
function side() { return S.view === "white" ? null : S.view; }

var ui = SFUI.make({
  els: {map: $("map"), panel: $("panel"), sel: $("sel"), cmd: $("cmd"), log: $("logbox")},
  state: function () { return S.game; },
  view: function () { return side() ? E.view(S.game, side(), S.orders[side()], S.orders[E.OTHER[side()]]) : null; },
  side: side,
  tree: function () { return side() ? SFPlan.treeState(S.plans[side()], side()) : null; },
  orders: function () { return side() ? S.orders[side()] : null; },
  /* the White Cell sees both staffs' planned moves at once, no fog (Captain Russell, 20 Dec 2026) */
  allOrders: function () { return S.orders; },
  /* Playing as (Captain Russell, 13 Dec 2026): the whole staff, or one seat, which then orders only what that seat orders in a real match */
  /* the White Cell may view as a side's whole staff, but never plays for it (Captain Russell, 20 Dec 2026) */
  can: function (u) { return !S.watch && (!S.seat || E.seatOrders(S.seat, u)); },
  get team() { return S.watch ? [] : S.seat ? E.seatTeam(S.seat) : ALL_TEAM; },
  locked: function () { return S.game.over || !!S.watch; },
  changed: function (p) { if (p && p.team && p.team.ally && side()) { E.allyPick(S.game, side(), p.team.ally); S.orders[side()].ally = null; } if (p && p.team && p.team.cyber && side()) { E.useCyber(S.game, side()); S.orders[side()].cyber = null; } if (p && p.team && p.team.meLock && side()) E.payFocus(S.game, side(), (S.orders[side()] || {}).mainEffort); if (p && p.team && p.team.learn && side()) { p.team.learn.forEach(function (k) { E.learn(S.game, side(), k); }); S.orders[side()].learn = []; } Object.keys((p && p.units) || {}).forEach(function (id) { var o = p.units[id], u = o && o.modeLock && E.unitById(S.game, id); if (u) E.lockPosture(S.game, u.side, id, o.mode); var c = o && o.loadLock && o.load && E.unitById(S.game, id); if (c) E.lockCargo(S.game, c.side, id, o.load, S.orders[c.side]); if (o && o.looksLock && o.looks) { E.lockLooks(S.game, E.unitById(S.game, id).side, id, o.looks); delete o.looks; delete o.looksLock; } if (o && o.unload) { var uq = E.unitById(S.game, id); E.unloadNow(S.game, uq.side, id, o.unload); delete o.unload; } }); save(); },
  events: function () { return S.events; },
  panelTop: function () {
    var sd = side(), g = S.game;
    if (!sd) { var ct = $("coaTop"); if (ct) ct.innerHTML = ""; return whiteHtml(); }
    if (S.watch) return headHtml(sd);
    return headHtml(sd);
  },
  mapNotes: function () { var sd = side(); return !sd ? [] : [SFFX.ended(!!S.game.over) ? "The game is over. The after action review is under the map." : "", S.watch ? "Watching only: what the " + NAME[sd] + " staff sees. Pick a seat under Playing as to give orders." : ""]; },
  /* the plan and the Analysis Window sit under Actions available (21 Dec 2026, usability pass) */
  panelEnd: function () { return side() ? PL.card() : ""; },
  mapClick: function (x, y) { return PL.mapClick(x, y); },
  overlayExtra: function (c) { return PL.overlay(c); },
  coaOn: function () { return PL.coaOn(); }, coaOff: function () { PL.coaOff(); }, coaCard: function () { return PL.coaCard(); },
  focusNote: function () { return side() ? PL.callNote() : ""; },
  onPanel: function (act, t) {
    if (act && act.indexOf("p-") === 0) { PL.act(act, t); save(); return; }
    if (act === "savegame") return saveGame();
    if (act === "loadgame") return $("loadFile").click();
    if (act === "watch") { S.view = t.dataset.val; S.seat = null; S.watch = true; ui.sel = null; ui.pick = null; save(); return render(); }
    if (act === "days") { if (E.setDays(S.game, t.value)) { save(); render(); } return; }
    if (act === "inject") { var r = E.releaseInject(S.game); S.game = r.state; S.events = S.events.concat(r.events); if (S.turnEvents.length > 1) S.turnEvents[S.turnEvents.length - 1] = S.events; if (S.game.over) S.snaps.push(SFPlan.snap(S.game)); save(); ui.released(); SFFX.hold(); render(); watch(!!S.game.over, r.events); }
  },
  /* the photo of an approved aim; a side with two aims has each taken when approved (23 Dec 2026) */
  satShot: function (sd, c) { E.satTake(S.game, sd, S.orders[sd], c); save(); },
  /* map pins show here only (no staff to share them with) */
  pin: function () {}, pinSeat: function () { return S.seat || "JFACC"; },
  after: function () { drawTop(); save(); }
});

/* Saved games (Jan 2027): the same file the White Cell console saves and loads, so a match can move from the room to this one screen
   when the network won't connect the seats, and back. */
var fileMsg = "";
function saveGame() {
  var g = S.game, d = new Date(), two = function (n) { return String(n).padStart(2, "0"); }, mp = g.map, over = !!g.over, begun = S.snaps.length > 1;
  var m = Object.assign({secs: 180, seats: {}}, S.keep, {v: 2, game: g, phase: over ? "over" : begun ? "orders" : "lobby", mapPick: mp ? {kind: "random", layout: mp.layout || "", n: mp.n || ""} : {kind: "classic", layout: "", n: ""},
    drafts: S.orders, events: S.events, turns: S.turnEvents.slice(1).map(function (e, i) { return {turn: i + 1, orders: {}, events: e}; }), plans: S.plans, snaps: S.snaps});
  m.left = m.secs * 1000;
  var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({app: "storm-front", kind: "saved-game", saved: d.toISOString(), match: m})], {type: "application/json"}));
  a.download = "storm-front-test-" + (begun ? "day" + g.turn : "lobby") + "-" + d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()) + ".json";
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
/* the match in a saved file, or a sentence on what is wrong with it */
function readSave(text) {
  var f, now = S.game; try { f = JSON.parse(text, function (k, v) { return typeof v === "string" ? v.replace(/</g, "\u2039") : v; }); } catch (e) { f = null; }   /* no markup from a file */
  var m = f && f.app === "storm-front" && f.kind === "saved-game" && f.match;
  if (!m || !m.game) return "That file isn't a saved Storm Front game.";
  if (m.v !== 2 || m.game.v !== 1 || !m.game.upgrades || !E.mapFits(m.game)) return "That game was saved on an older version of Storm Front and can't be opened any more.";
  try {
    E.useMap(m.game.map, m.game.perks, m.game.turns);
    var dr = m.drafts || {}, s = upgrade({game: m.game, orders: {usa: Object.assign(blank(), dr.usa), china: Object.assign(blank(), dr.china)}, view: "white", events: m.events || [], showMoves: false,
      plans: m.plans, snaps: m.snaps, turnEvents: [null].concat((m.turns || []).map(function (t) { return t.events || []; }))});
    E.SIDES.forEach(function (sd) { E.view(s.game, sd, s.orders[sd], s.orders[E.OTHER[sd]]); });
    /* who held which seat, the room code and the clocks go back into the file if the match moves to a White Cell laptop again */
    s.keep = {}; ["code", "hold", "seats", "secs", "planSecs", "tpLevel", "tpStyle", "quick", "auto"].forEach(function (k) { if (m[k] !== undefined) s.keep[k] = m[k]; });
    return s;
  } catch (e) { E.useMap(now.map, now.perks, now.turns); return "That file is damaged and can't be opened."; }
}
function loadGame(text) {
  var s = readSave(text); if (typeof s === "string") { fileMsg = s; return render(); }
  SFFX.stop(); fileMsg = ""; S = s; S.mapKind = S.game.map ? "any" : ""; $("mapSel").value = S.mapKind; ui.sel = null; ui.pick = null; save(); render();
}

function headHtml(sd) {
  return '<div class="phrow gdup"><h2 class="ph">' + SFUI.flag(sd) + NAME[sd] + (S.seat ? " " + esc(S.seat) : "") + ", day " + S.game.turn + "</h2>" + SFGuide.button(S.seat ? [S.seat] : [], sd, "Guide") + "</div>";
}
/* The COA brief opens full screen the first time each side or seat is played before day 1 resolves (Captain Russell, 13 Dec 2026). */
function briefCheck() {
  var sd = side(); if (!sd || phase() !== "plan") return;
  var k = sd + ":" + (S.seat || "all"); S.briefSeen = S.briefSeen || {};
  if (PL.briefOpen()) return PL.refresh();
  if (S.briefSeen[k]) return;
  S.briefSeen[k] = true; save();
  /* the JFACC already locked in the COA and the perk: this seat goes straight to the map (Captain Russell, 14 Dec 2026) */
  if (SFPlan.planDone(SFPlan.fix(S.plans[sd]))) return;
  PL.brief(sd);
}
var PL = SFPlan.screen({
  plan: function (sd) { return S.plans[sd]; },
  seats: function () { return S.watch ? [] : S.seat ? [S.seat] : ALL_SEATS; },
  /* playing one staff seat alone, nobody here can pick, so Start planning stays open */
  noGate: function () { return !!S.seat; },
  pin: function () {}, pinSeat: function () { return S.seat || "JFACC"; },
  forceDev: function (pick, tab) { ui.techTree(pick ? true : null, pick, tab); },
  fdRoom: function () { ui.ttRoom(); }, fdClose: function () { ui.ttClose(); },
  phase: phase,
  side: side,
  /* the perk takes effect at once in test mode, so its odds show on the map before day 1 */
  send: function (sd, path, v) {
    /* the Main Base, the COA and the perk take effect at once in test mode, so the map shows them before day 1 */
    if (path === "step" && v === SFPlan.SI.bases + 1) { E.setBases(S.game, sd, SFPlan.basesOf(S.plans[sd], sd)); var ft = S.plans[sd].pick.first; if (ft && !E.has(S.game, sd, ft)) E.learn(S.game, sd, ft); }
    if (path === "pick.coa") E.setCoa(S.game, sd, SFPlan.activeCoa(S.plans[sd]));
    if (path === "pick.perk") E.setPerk(S.game, sd, SFPlan.activePerk(S.plans[sd]));
    save(); ui.redraw(); },
  redraw: function () { ui.redraw(); },
  view: function (sd) { return E.view(S.game, sd, S.orders[sd]); },
  orders: function (sd) { return S.orders[sd]; },
  setOrder: function (sd, f, v) { return ui.setTeam(f, v); },
  aarEl: $("aar"),
  aarData: function (turn) {
    if (!S.game.over) return null;
    return {game: S.game, snaps: S.snaps, plans: S.plans, side: null, turn: turn, terrain: SFUI.terrainSvg(), events: S.turnEvents, edit: {usa: true, china: true}};
  }
});
PL.listen($("panel")); PL.listen($("coaTop"));
var islWas = null;
function whiteHtml() {
  var g = S.game, h = '<h2 class="ph">White Cell view</h2><p class="note">Everything, with no fog. In a real match only the White Cell laptop shows this; each seat sees only its own side. Orders are given in the USA and China views.</p>' +
    '<div class="row"><button type="button" class="btn sm" data-act="savegame">Save game</button><button type="button" class="btn sm" data-act="loadgame">Load a saved game</button></div>' + (fileMsg ? '<p class="warn" role="alert">' + esc(fileMsg) + "</p>" : "");
  if (phase() === "plan") h += '<section class="card mapcard"><h3>Match length</h3>' + SFUI.daysRow(g.turns) + "</section>";
  h += '<section class="card"><h3>Inject deck</h3><p class="note">The game draws an inject every 2 or 3 days from day 4. ' + (g.deck || []).length + ' cards left; the next is hidden.</p><div class="row"><button type="button" class="btn sm" data-act="inject"' + (g.over ? " disabled" : "") + ">Release the next inject now</button></div></section>";
  h += whiteCoas();
  h += whiteSupply(g);
  if (!SFFX.busy()) islWas = JSON.parse(JSON.stringify(g.islands));   /* who holds what waits for the playback */
  h += '<section class="card"><h3>Islands</h3>' + SC.islands.map(function (i) { var hd = ((islWas || g.islands)[i.id] || {}).holder;
    return '<p class="brow"><span><b>' + esc(i.name) + "</b> <small>" + esc(i.note) + "</small></span><span class=\"hold " + (hd || "") + '">' + (hd ? NAME[hd] : ((islWas || g.islands)[i.id] || {}).contested ? "Contested" : "Unclaimed") + "</span></p>"; }).join("") + "</section>";
  return h + '<section class="card"><h3>Match</h3><p class="note">Seed ' + esc(g.seed) + ". The same seed and the same orders always play out the same way.</p></section>";
}
/* each staff's COA and perk, once they are locked in, and whether its bases are placed (Captain Russell, 20 Dec 2026) */
function whiteCoas() {
  return '<section class="card"><h3>Courses of action</h3>' + E.SIDES.map(function (sd) {
    var p = SFPlan.fix(S.plans[sd]), c = SFPlan.pickedCoa(p), pk = E.perkInfo(SFPlan.activePerk(p));
    var bases = !S.game.basesSet || S.game.basesSet[sd] ? "Main Base placed." : "Main Base not placed yet, so the map doesn't show it.";
    return '<div class="coal ' + sd + (c ? "" : " none") + '">' + (c ? SFUI.img(SFPlan.SCH[c.sch].art, "", "") : "") + '<span><small>' + SFUI.flag(sd) + NAME[sd] + (c ? ", locked in" : "") + "</small><b>" + (c ? esc(SFPlan.schName(c.sch)) : "No COA locked in yet") + "</b>" +
      (c ? "<small>" + esc(SFPlan.optText(sd, SFPlan.basesOf(p, sd), c.sch, c.opt)) + " · " + (pk ? "Perk: " + esc(pk.name) : "No perk yet") + "</small>" : "") + "<small>" + bases + '</small></span><button type="button" class="btn xs" data-act="watch" data-val="' + sd + '">View as ' + NAME[sd] + "</button></div>";
  }).join("") + "</section>";
}
function whiteSupply(g) {
  return '<section class="card"><h3>Supply and research</h3>' + E.SIDES.map(function (s) {
    var up = g.upgrades[s], done = Object.keys(up.done).map(function (k) { return E.UPGRADES[k].name; });
    var n = {}, bl; E.buildings(g, s).forEach(function (b) { n[b.kind] = (n[b.kind] || 0) + 1; });
    bl = Object.keys(n).map(function (k) { return E.BUILDINGS[k].name + (n[k] > 1 ? " ×" + n[k] : ""); });
    return '<p class="brow"><span><b>' + NAME[s] + "</b> " + g.supply[s] + " supply, +" + E.incomeFor(g, s).total + " a day<br><small>Talents: " + esc(done.join(", ") || "none") +
      "<br>Buildings: " + esc(bl.join(", ") || "none") + "</small></span></p>";
  }).join("") + "</section>";
}
function drawTop() {
  var g = S.game;
  $("turnTxt").textContent = g.over && !SFFX.ended(true) ? "Day " + g.turn + " results" : g.over ? "Game over: " + (g.winner === "draw" ? "a draw" : NAME[g.winner] + " wins") : "Day " + g.turn + " of " + g.turns;
  $("asSel").value = S.view === "white" ? "white" : S.watch ? "watch:" + S.view : S.view + ":" + (S.seat || "");
  var who = S.view === "white" ? E.SIDES : [S.view];
  SFFX.score($("score"), g.vp, null, who); var pend = {}; who.forEach(function (s) { pend[s] = E.approvedSpend(g, s, S.orders[s]); }); var rp = {}; who.forEach(function (s) { rp[s] = {have: E.researchOf(g, s), xp: E.xpOf(g, s)}; }); var ic = {}; if (!SFFX.ended(!!g.over)) who.forEach(function (s) { ic[s] = E.projected(g, s, S.orders[s]); }); SFFX.supply($("supply"), g.supply, who, pend, rp, g.over ? null : ic);
  $("resolveBtn").disabled = g.over;
}
function drawLog() {
  $("logTitle").textContent = S.events.length ? "Day " + S.events[0].turn + " results" : "Last day";
  $("showMoves").checked = S.showMoves;
  $("replayBtn").hidden = SFFX.calm() || !S.events.some(function (e) { return e.at; });
  $("log").innerHTML = SFUI.logHtml(S.events, S.showMoves, "Give orders on both sides, then Resolve day. Test mode lists every event; in a real match each seat sees only what its side saw.");
  SFUI.logUpTo();
}
function render() { SFUI.inGame(!SFFX.ended(!!S.game.over)); SFUI.tint(side()); ui.redraw(); drawLog(); PL.drawAar(); briefCheck(); }

/* Playing as (Captain Russell, 13 Dec 2026: in place of the master view, so each seat's choices and impact can be seen):
   the White Cell sees everything; a side's whole staff orders every seat; one seat orders only what it orders in a real match. */
$("asSel").innerHTML = '<optgroup label="White Cell"><option value="white">White Cell (sees everything)</option>' + E.SIDES.map(function (sd) { return '<option value="watch:' + sd + '">View as ' + NAME[sd] + " (watch only)</option>"; }).join("") + "</optgroup>" + E.SIDES.map(function (sd) {
  return '<optgroup label="' + NAME[sd] + '"><option value="' + sd + ':">' + NAME[sd] + ": whole staff</option>" + E.SEATS.map(function (q) { return '<option value="' + sd + ":" + esc(q.id) + '">' + NAME[sd] + ": " + esc(q.name) + "</option>"; }).join("") + "</optgroup>";
}).join("");
$("asSel").addEventListener("change", function (e) {
  var v = e.target.value.split(":");
  if (v[0].replace("watch", v[1]) !== S.view) SFFX.stop();   /* a playback belongs to the side it was started for */
  if (v[0] === "watch") { S.view = v[1]; S.seat = null; S.watch = true; }
  else { S.view = v[0]; S.seat = v[1] || null; S.watch = false; }
  ui.pick = null; save();
  var u = ui.sel && E.unitById(S.game, ui.sel); if (u && side() && u.side !== side()) ui.sel = null;
  render();
});
$("resolveBtn").addEventListener("click", function () {
  if (S.game.over) return;
  if (S.game.turn === 1) S.snaps = [SFPlan.snap(S.game)];   /* the review starts from the bases the staffs placed */
  var r = E.resolve(S.game, S.orders);
  S.game = r.state; S.events = r.events; S.orders = {usa: blank(), china: blank()}; ui.sel = null; ui.pick = null; ui.hl = null;
  E.SIDES.forEach(function (sd) { SFPlan.checkDps(S.plans[sd], S.game, sd); });
  S.snaps.push(SFPlan.snap(S.game, r.events)); S.turnEvents.push(r.events); save();
  var dl = document.getElementById("sfDoc"); if (dl && dl.open) dl.close();
  SFFX.hold(); ui.showLog(); render(); watch(true);
});
/* Week 7: the turn plays on the map. A side view plays only what that side saw; the White Cell view plays everything. */
function litLog(i) {
  SFUI.logUpTo(i);
  document.querySelectorAll("#log li.on").forEach(function (li) { li.classList.remove("on"); });
  var li = i >= 0 && document.querySelector('#log li[data-i="' + i + '"]');
  /* scroll only the log's own box, never the page, so the map stays in view while the turn plays */
  if (li) { li.classList.add("on"); var box = document.getElementById("log"); if (box.scrollHeight > box.clientHeight) box.scrollTop += li.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2; }
}
/* inj: only the events of an inject just released */
function watch(fresh, inj) {
  var g = S.game, list = side() ? E.eventsFor(g, inj || S.events, side()) : inj || S.events;
  $("map").scrollIntoView({behavior: SFFX.calm() ? "auto" : "smooth", block: "nearest"});
  SFFX.play($("map"), list, {state: g, side: side(), card: !inj, onStep: function (e) { litLog(S.events.indexOf(e)); }, done: function () {
    litLog(-1);
    /* the match is over: the after action review comes to the top once the burst has played (Captain Russell, 21 Dec 2026) */
    if (fresh && g.over) { render(); SFFX.gameOver(g, g.vp); PL.aarFocus(SFFX.calm() ? 0 : 3700); } else if (fresh) SFFX.banner("Day " + g.turn + " of " + g.turns, "Give orders on both sides", "gold");
  }});
}
$("replayBtn").addEventListener("click", function () { watch(false); });
var resetArmed = 0;
$("resetBtn").addEventListener("click", function () {
  var b = this;
  if (Date.now() - resetArmed > 3000) { resetArmed = Date.now(); b.textContent = "Press again to reset"; setTimeout(function () { b.textContent = "Reset Everything"; }, 3000); return; }
  resetArmed = 0; b.textContent = "Reset Everything"; var v = S.view, mk = $("mapSel").value; S = fresh(mk, S.game.turns); S.mapKind = mk; S.view = v; ui.sel = null; ui.pick = null; render();
});
$("mapSel").addEventListener("change", function () { var v = S.view, mk = this.value; S = fresh(mk, S.game.turns); S.mapKind = mk; S.view = v; ui.sel = null; ui.pick = null; render(); });
$("mapSel").value = S.mapKind || (S.game.map ? "any" : "");
$("showMoves").addEventListener("change", function () { S.showMoves = this.checked; drawLog(); save(); });
$("loadFile").addEventListener("change", function () {
  var f = this.files[0]; this.value = ""; if (!f) return;
  var r = new FileReader(); r.onload = function () { loadGame(String(r.result)); }; r.readAsText(f);
});
function hlFrom(li) { ui.highlight(li.dataset.at.split(",").map(Number)); }
$("log").addEventListener("click", function (e) { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); });
$("log").addEventListener("keydown", function (e) { if (e.key === "Enter") { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); } });
$("legend").innerHTML = SFUI.legendHtml();
render();
/* a finished match opens on its after action review */
/* the result shows once the last day has played (Captain Russell, 24 Dec 2026: no spoilers) */
SFFX.onIdle(function () { render(); });
if (S.game.over) PL.aarFocus(250);
})();
