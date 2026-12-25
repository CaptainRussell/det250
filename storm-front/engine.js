/* Storm Front (Storm HQ, Det 250): the rules engine.
   One file with no page code in it, so the White Cell host (week 2), the one-screen test mode and
   the Node tests (tools/storm-front-test.mjs) all run the same rules. Every turn resolves from the
   two sides' orders and a seeded random number generator, so the same orders on the same seed
   always give the same day (replays and the debrief depend on it). Nothing a person thinks or
   writes changes an outcome (Captain Russell, 12 Dec 2026): the engine reads orders only.
   The math is written up in storm-front/COMBAT.md; change both together. */
(function (root) {
"use strict";

var SF = root.SF_DATA || (typeof require === "function" ? require("./data.js") : null);
var UNITS = SF.UNITS, SC = SF.SCENARIO;
var MAPGEN = root.SFMap || (typeof require === "function" ? require("./mapgen.js") : null);
/* Random maps (Captain Russell, 19 Dec 2026): a match carries its map as a seed spec (st.map, null = the Classic map).
   SCENARIO stays the one object every screen holds; useMap swaps its contents in place, so every module that kept a
   reference sees the match's map. Every exported call that gets a state or a view switches to that state's map first. */
var CLASSIC = JSON.parse(JSON.stringify(SC)), MAP_KEY = "classic";
/* Island bonuses are dealt at random each game (Captain Russell, 20 Dec 2026) and kept in st.perks
   ({island id: bonus key}, null = the map's own). useMap writes them onto SCENARIO.islands. */
var ISL_BONUS = SF.ISLAND_PERKS || {};
function perkKey(perks) { return perks ? Object.keys(perks).sort().map(function (k) { return k + ":" + perks[k]; }).join(",") : ""; }
function applyPerks(perks) {
  if (!perks) return;
  SC.islands.forEach(function (isl) {
    var p = perks[isl.id], d = p && ISL_BONUS[p]; if (!d) return;
    isl.bonus = p; isl.note = d.note; if (d.income) isl.income = d.income; else delete isl.income;
  });
}
function dealPerks(seed) {
  var keys = shuffled(Object.keys(ISL_BONUS), rngFor(seed, "perks")), out = {};
  SC.islands.forEach(function (isl, i) { out[isl.id] = keys[i % keys.length]; });
  return out;
}
var PERK_KEY = "", BASE_ISL = null;
function useMap(spec, perks) {
  var k = spec && MAPGEN ? MAPGEN.specKey(MAPGEN.resolveSpec(spec)) : "classic";
  if (k !== MAP_KEY) {
    var next = k === "classic" ? CLASSIC : MAPGEN.generate(spec);
    if (!next) { next = CLASSIC; k = "classic"; }
    Object.keys(SC).forEach(function (q) { delete SC[q]; });
    var c = JSON.parse(JSON.stringify(next)); Object.keys(c).forEach(function (q) { SC[q] = c[q]; });
    MAP_KEY = k; TILE_AT = null; BASE_ISL = null; PERK_KEY = "";
  }
  /* the bonuses change in place, so nothing else on SCENARIO is touched */
  var pk = perkKey(perks);
  if (pk !== PERK_KEY) {
    if (!BASE_ISL) BASE_ISL = SC.islands.map(function (i) { return {bonus: i.bonus, note: i.note, income: i.income}; });
    SC.islands.forEach(function (isl, n) { var b = BASE_ISL[n] || {}; isl.bonus = b.bonus; isl.note = b.note; if (b.income) isl.income = b.income; else delete isl.income; });
    applyPerks(perks); PERK_KEY = pk;
  }
  return SC;
}
/* A saved match on a random map made before the board grew to 14 rows (22 Dec 2026) would redraw as a different
   map, so the pages start fresh instead. Classic only gained rows in the south and still loads. */
/* Matches saved under older rules (before cyber left the game and the A6 joined the A2, 24 Dec 2026) start fresh too. */
var RULES = 9;
function mapFits(st) { return st.rules === RULES && (!st.map || st.rows === SC.h); }
function mapKey() { return MAP_KEY + (PERK_KEY ? "|" + PERK_KEY : ""); }
var SIDES = ["usa", "china"];
var OTHER = {usa: "china", china: "usa"};
var SIDE_NAME = {usa: "USA", china: "China"};

/* ---------- small helpers ---------- */
function clone(o) { return JSON.parse(JSON.stringify(o)); }
/* Hex grid (Captain Russell, 13 Dec 2026: square cells made diagonal moves too strong). Pointy-top hexes in
   "odd-r" rows: cell (x, y) keeps its column and row, and every odd row sits half a cell to the right. Every cell
   has 6 neighbours, all 1 apart, so a range of N is the same in every direction. */
function cube(x, y) { var q = x - (y - (y & 1)) / 2; return [q, y, -q - y]; }
/* the cells on a straight hex line from a to b, both ends included */
function hexLine(ax, ay, bx, by) {
  var a = cube(ax, ay), b = cube(bx, by), n = dist(ax, ay, bx, by), out = [];
  for (var i = 0; i <= n; i++) {
    var t = n ? i / n : 0, f = [0, 1, 2].map(function (k) { return a[k] + (b[k] - a[k]) * t + 1e-6 * (k + 1); });
    var r = f.map(Math.round), d = [0, 1, 2].map(function (k) { return Math.abs(r[k] - f[k]); });
    if (d[0] > d[1] && d[0] > d[2]) r[0] = -r[1] - r[2]; else if (d[1] > d[2]) r[1] = -r[0] - r[2]; else r[2] = -r[0] - r[1];
    out.push([r[0] + (r[1] - (r[1] & 1)) / 2, r[1]]);
  }
  return out;
}
function dist(ax, ay, bx, by) {
  var a = cube(ax, ay), b = cube(bx, by);
  return (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])) / 2;
}
/* Drawing geometry, in cell units (a hex is 1 wide and HEX_H tall; rows are ROW_H apart). Pure, shared by every screen. */
var HEX_H = 2 / Math.sqrt(3), ROW_H = 1.5 / Math.sqrt(3);
function hexLeft(x, y) { return x + ((y & 1) ? .5 : 0); }
function hexTop(x, y) { return y * ROW_H; }
function hexMid(x, y) { return [hexLeft(x, y) + .5, hexTop(x, y) + HEX_H / 2]; }
function hexPts(x, y) {
  var m = hexMid(x, y), h = HEX_H / 2, q = HEX_H / 4;
  return [[m[0], m[1] - h], [m[0] + .5, m[1] - q], [m[0] + .5, m[1] + q], [m[0], m[1] + h], [m[0] - .5, m[1] + q], [m[0] - .5, m[1] - q]];
}
function mapW() { return SC.w + .5; }
function mapH() { return (SC.h - 1) * ROW_H + HEX_H; }
/* The cell next door across each of the 6 edges of hexPts (edge i runs from point i to point i + 1). */
function hexNeighbors(x, y) {
  var o = y & 1;
  return [[x + o, y - 1], [x + 1, y], [x + o, y + 1], [x - 1 + o, y + 1], [x - 1, y], [x - 1 + o, y - 1]];
}
function inBoard(x, y) { return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < SC.w && y < SC.h; }
/* A plain place name for a cell (Captain Russell, 19 Dec 2026: no sectors on the map). It names a city, an
   island, a side's coast or the sea by the nearest island, and never gives away a base. */
function placeOf(x, y) {
  var c = cityAt(x, y); if (c) return c;
  var isl = islandAt(x, y); if (isl) return isl.name;
  if (isCoast("usa", x, y)) return "the US coast";
  if (isCoast("china", x, y)) return "the Chinese coast";
  var best = null, bd = 99;
  SC.islands.forEach(function (i) { i.cells.forEach(function (q) { var d = dist(x, y, q[0], q[1]); if (d < bd) { bd = d; best = i; } }); });
  if (!best) return "open sea";
  if (bd <= 1) return "the sea off " + best.name;
  var m = best.cells[0], dx = x - m[0], dy = y - m[1], dir = "";
  if (Math.abs(dy) * 2 >= Math.abs(dx)) dir += dy < 0 ? "north" : "south";
  if (Math.abs(dx) * 2 >= Math.abs(dy)) dir += dx < 0 ? "west" : "east";
  return "open sea " + dir + " of " + best.name;
}
function focusOf(k) { for (var i = 0; i < FOCUS.length; i++) if (FOCUS[i].k === k) return FOCUS[i]; return null; }
function def(u) { return UNITS[u.type]; }
/* SAM posture, set by the A4/A7 each day (Captain Russell, 21 Dec 2026). Every posture fires.
   sensors: Enhanced Sensors, +1 vision. stealth: hidden from every enemy sensor until it shoots
   (then seen through the next day). scoot: Hit and Run, after it fires it moves to a next cell for free.
   Old saves: "active" reads as sensors, "silent" as stealth. */
var SAM_MODES = {
  sensors: {name: "Enhanced Sensors", fx: "Sees 1 cell farther", text: "Its radar sees 1 cell farther. The enemy can see it from 2 cells farther than usual."},
  stealth: {name: "Stealth", fx: "Hidden until it shoots", text: "Hidden from every enemy sensor, satellite photo included, until it shoots. Once it fires, the enemy sees it through the next day."},
  scoot: {name: "Hit and Run", fx: "Moves after it fires", text: "After it fires, it moves to a next cell for free, so a strike aimed at where it fired from finds nothing."}
};
var SAM_MODE_KEYS = ["sensors", "stealth", "scoot"];
function samMode(u) { var m = u && u.mode; return m === "silent" ? "stealth" : m === "active" || !SAM_MODES[m] ? "sensors" : m; }
function samHidden(st, u) { return !!(def(u) && def(u).sam && u.type !== "decoy" && samMode(u) === "stealth" && !(u.shot != null && u.shot >= st.turn - 1)); }
/* SAM missiles (Captain Russell, 21 Dec 2026): a battery holds magMax missiles; each shot or intercept uses one.
   The A4/A7 hands out the day's reloads. */
/* Fighters carry missiles too since 24 Dec 2026 (Captain Russell: the A4/A7 arms the A3's jets): each shot uses one, and a
   reload fills a fighter parked on a base before it takes off. */
var RELOADS = 2;
function reloadsFor(st, side) { return RELOADS + (learned(st, side, "racks") ? 1 : 0) + buildings(st, side, "munitions").filter(function (b) { return placeIsOwn(st, side, b.place); }).length; }
/* A posture is locked in like the main effort (Captain Russell, 21 Dec 2026): it takes effect the moment it is locked
   (vision, stealth) and can't change again until the next day. The host writes it onto the live game. */
function postureLocked(st, u) { return !!(u && u.modeDay === st.turn); }
function lockPosture(st, side, id, mode) {
  var u = unitById(st, id), d = u && def(u);
  if (!u || !u.alive || u.side !== side || !d || !d.sam || u.type === "decoy" || !SAM_MODES[mode] || postureLocked(st, u)) return false;
  u.mode = mode; u.modeDay = st.turn; return true;
}
/* Airlift cargo (Captain Russell, 21 Dec 2026): an airlifter starts empty. On one of its own bases it loads garrisons
   (up to its slots) or one SAM battery from that cell, and the choice is LOCKED IN like a SAM posture: it takes effect
   at once and stays aboard until it lands. Garrisons are real units bought in Force Development (Captain Russell,
   21 Dec 2026: no troops from thin air); a packed unit rides with the airlifter and can't fire, move or be seen.
   u.cargo is the list of unit ids aboard (null when empty); each packed unit has aboard = the airlifter's id. */
function cargoOf(u) { return Array.isArray(u.cargo) ? u.cargo : u.cargo && u.cargo !== "garrison" ? [u.cargo] : []; }
function cargoUnits(st, u) { return cargoOf(u).map(function (id) { return unitById(st, id); }).filter(function (q) { return q && q.alive && q.aboard === u.id; }); }
function cargoCap(st, u) { var d = def(u); return d && d.carry ? d.carry + (has(st, u.side, "lift") ? 1 : 0) : 0; }
function garrisonUnitsAboard(st, u) { return cargoUnits(st, u).filter(function (q) { return q.type === "garrison"; }); }
function garrisonsAboard(st, u) { return garrisonUnitsAboard(st, u).length; }
/* a SAM battery or an engineer team: it fills an airlifter alone and lands on an island its side holds */
function bigLoad(q) { return !!q && q.type !== "decoy" && !!(def(q).sam || def(q).eng); }
function aboardSam(st, u) { return cargoUnits(st, u).filter(bigLoad)[0] || null; }
function cargoEmpty(st, u) { return !u.stores && !cargoUnits(st, u).length; }
/* Supply runs (Captain Russell, 24 Dec 2026): an airlifter on its Main Base can load supplies instead of a unit and deliver
   them to an Outpost or to an island its side holds. The trip across the water pays more than one along the coast. */
var SUPPLY_RUN = {home: 2, island: 4};
function deliverWorth(st, side, x, y) {
  var isl = islandAt(x, y), b = baseAt(st, x, y), own = !!b && b.side === side && b.kind !== "main", plus = learned(st, side, "route") ? 1 : 0;
  if (isl) return islandOwner(st, isl) === side && (own || landingOk(x, y, st)) ? SUPPLY_RUN.island + plus : 0;
  return own ? SUPPLY_RUN.home + plus : 0;
}
function loadList(what) { return (Array.isArray(what) ? what : what ? [what] : []).map(String).filter(function (id, i, a) { return a.indexOf(id) === i; }); }
function aboardList(u) { return u.stores ? ["supply"] : cargoOf(u); }
function sameLoad(a, b) { return loadList(a).slice().sort().join() === loadList(b).slice().sort().join(); }
/* Units on this airlifter's cell that it could load: its side's garrisons and SAM batteries, not already aboard. */
function loadable(st, u) {
  return st.units.filter(function (q) { return q.alive && q.side === u.side && !q.aboard && q.x === u.x && q.y === u.y && !q.work && (q.type === "garrison" || bigLoad(q)); }).sort(function (p, q) { return +p.id.slice(1) - +q.id.slice(1); });
}
function loadWhy(st, side, u, what) {
  var d = u && def(u), b = u && baseAt(st, u.x, u.y), ids = loadList(what);
  if (!u || !u.alive || u.side !== side || !d || !d.carry) return "Only an airlifter loads cargo.";
  if (damaged(u)) return "Damaged: it can't load until it is repaired.";
  if (!cargoEmpty(st, u)) return "Already loaded: land the cargo first.";
  if (!b || b.side !== side) return "Fly to one of your bases to load.";
  if (!ids.length) return "Pick a garrison, a SAM battery, an engineer team or supplies on this base.";
  if (ids.indexOf("supply") >= 0) return ids.length > 1 ? "Supplies fill the whole airlifter." : b.kind !== "main" ? "Supplies load at your Main Base." : "";
  var qs = ids.map(function (id) { return unitById(st, id); });
  for (var i = 0; i < qs.length; i++) {
    var q = qs[i];
    if (!q || !q.alive || q.side !== side || !(q.type === "garrison" || bigLoad(q))) return "Pick your own garrisons, one SAM battery or one engineer team.";
    if (q.work) return q.label + " is at work on this base.";
    if (q.x !== u.x || q.y !== u.y) return q.label + " must be on this base.";
    if (q.aboard) return q.label + " is already aboard.";
  }
  var big = qs.filter(bigLoad);
  if (big.length && qs.length > 1) return (def(big[0]).sam ? "A SAM battery" : "An engineer team") + " fills the whole airlifter.";
  if (qs.length > cargoCap(st, u)) return "It carries " + cargoCap(st, u) + " garrison" + (cargoCap(st, u) > 1 ? "s" : "") + ".";
  return "";
}
function lockCargo(st, side, id, what) {
  var u = unitById(st, id); if (loadWhy(st, side, u, what)) return false;
  var ids = loadList(what);
  u.loadDay = st.turn;
  if (ids[0] === "supply") { u.stores = true; return true; }
  u.cargo = ids;
  ids.forEach(function (q) { unitById(st, q).aboard = u.id; });
  return true;
}
/* Take one unit off an airlifter where it is (a garrison landing, a SAM set up). */
function unload(st, a, q) {
  q.aboard = null; q.x = a.x; q.y = a.y;
  var left = cargoOf(a).filter(function (id) { return id !== q.id; });
  a.cargo = left.length ? left : null;
}
/* Missiles left on a SAM or a fighter (null for anything else), and how many it holds when full. */
function magMax(st, u) { var d = def(u); return !d || !d.mag ? 0 : d.mag + (d.aa && st && learned(st, u.side, "rails") ? 1 : 0); }
function magOf(u) { var d = def(u); return d && d.mag ? (u.ammo == null ? d.mag : u.ammo) : null; }
/* Why this unit can't take one of today's reloads, or "" if it can. */
function reloadWhy(st, side, u) {
  var d = u && def(u);
  if (!u || !u.alive || u.side !== side || !d || !(d.mag || d.salvos)) return "Pick one of your fighters, SAMs or bombers.";
  if (d.mag ? magOf(u) >= magMax(st, u) : (u.salvos || 0) >= d.salvos) return u.label + " is already full.";
  if (isAir(u) && (!u.parked || !fieldAt(st, side, u.x, u.y))) return u.label + " must be parked at a base or strip.";
  return "";
}
function key(x, y) { return x + "," + y; }

/* Seeded random numbers (mulberry32), one stream per day. */
function hash(str) { var h = 2166136261 >>> 0; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rngFor(seed, turn) {
  var a = hash(String(seed) + ":" + turn);
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* The odds table: every attack is one roll against a chance set by its net step. */
function pctFor(net) { return net <= 0 ? 10 : Math.min(95, 10 + 15 * net); }

/* ---------- week 3 helpers: prices, upgrades, buildings, fields, effects ---------- */
var BLD = SF.BUILDINGS || {}, UPG = SF.UPGRADES || {}, ITEMS = SF.ITEMS || {}, INJ = SF.INJECTS || [];
var APPROVE = SF.APPROVE != null ? SF.APPROVE : 6;   /* 0 = the JFACC approves every use of supply */
/* The main effort (Captain Russell, 13 Dec 2026: an area of the fight, not a map sector): one focus a turn, each a
   boost for that day only. Since 18 Dec 2026
   (Captain Russell) the boosts are doubled. The JFACC sets it since 24 Dec 2026 (it was the A5/A9): the commander decides
   where the day's weight goes. */
var FOCUS = [
  {k: "burn", name: "Afterburners", fx: "Every aircraft moves 1 cell farther, with 1 more fuel range", text: "Every one of your aircraft moves 1 cell farther today, and its fuel range is 1 longer."},
  {k: "research", name: "Research", fx: "+2 research points", fxRes: 2, text: "+2 research points the moment it is locked in."},
  {k: "isr", name: "Intelligence", fx: "Every unit and base sees 2 cells farther", text: "Everything that spots for you sees 2 cells farther today, on the map as soon as the JFACC locks it in: every aircraft, drone, SAM, garrison and base."},
  {k: "logistics", name: "Logistics", fx: "+4 supply", fxSup: 4, text: "+4 supply the moment it is locked in."},
  {k: "show", name: "Show of force", fx: "+1 VP", text: "+1 VP the moment it is locked in."}
];
var FOCUS_KEYS = FOCUS.map(function (f) { return f.k; });
/* The staff's course of action (Captain Russell, 23 Dec 2026: the schemes of maneuver are the COAs, and the six
   abilities that used to be called COAs are perks). Both sides pick from the same five, the ones they also read the
   enemy by (most likely and most dangerous). A COA never changes the dice: it is the plan the staff briefs and follows,
   and the computer staff's game plan. The target of each one and its arrows are in plan.js (SCH). */
var COAS = {
  hop: {name: "Island hop", text: "Take the islands one at a time, in order.", risk: "Airlifters have no weapons. If the sky isn't clear, they get shot down on the way in."},
  sweep: {name: "Sweep, then seize", text: "Win the air first, then land garrisons.", risk: "Fighters can't take islands. Sweep too long and the enemy lands first."},
  base: {name: "Strike their base", text: "Hit their garrisons, their SAMs and their Main Base.", risk: "Their bases stay hidden until you find them, and SAMs guard them."},
  turtle: {name: "Turtle defense", text: "Hold close to home and let them come to you.", risk: "Defense doesn't take islands. Hold too long and the enemy scores them."},
  feint: {name: "Feint and land", text: "Show force at one island, land on another.", risk: "Your force is split. If they see through it, you are weaker at both islands."}
};
function coaOf(st, side) { return st && st.coa ? st.coa[side] || null : null; }
/* Sets the side's COA. Locked: once a side has one it can't change. */
function setCoa(st, side, k) {
  if (!COAS[k]) return false;
  if (!st.coa) st.coa = {usa: null, china: null};
  if (!st.coa[side]) st.coa[side] = k;
  return st.coa[side] === k;
}
/* The side's perk: one ability that lasts the whole match, picked by the A5/A9 before the Decision and locked. The same six on both sides, each with its own picture, one per side (3D renders since 23 Dec 2026). The White Cell
   laptop sets it when day 1 starts; test mode at the pick. The enemy never sees which one you picked. st.sidePerk, not
   st.perks, which holds the islands' bonuses. */
var PERKS = [
  {k: "air", name: "Aces", fx: "A fighter that shoots down an aircraft hits more often",
    effect: "A fighter that shoots down an enemy aircraft becomes an ace. Its hit chance goes up 15% for the rest of the match, for example from 55% to 70%."},
  {k: "seize", name: "Hold on landing", fx: "Garrisons hold an island the day they land",
    effect: "A garrison holds an island, and scores it, the day it lands. Normally it takes until the next day."},
  {k: "strike", name: "Burn their stockpile", fx: "Every hit on an enemy base burns 2 supply",
    effect: "Every hit on an enemy Main Base or Outpost also destroys 2 of the enemy's supply."},
  {k: "isr", name: "Second look", fx: "2 satellite photos a day",
    effect: "Your satellite takes 2 photos every day. Normally it takes 1."},
  {k: "defend", name: "Scramble", fx: "Parked fighters shoot at aircraft within 2 cells",
    effect: "Fighters parked at a base shoot at enemy aircraft that end the day within 2 cells. Normally a parked fighter can't shoot."},
  {k: "sustain", name: "Fast builders", fx: "Outposts cost 3 supply, not 5",
    effect: "An Outpost costs 3 supply. Normally it costs 5."}
];
function perkInfo(k) { return PERKS.filter(function (p) { return p.k === k; })[0] || null; }
function perkArt(k, side) { return "perk-" + k + "-" + side + ".webp"; }
function perkOf(st, side) { return st && st.sidePerk ? st.sidePerk[side] || null : null; }
function hasPerk(st, side, k) { return perkOf(st, side) === k; }
function setPerk(st, side, k) {
  if (!perkInfo(k)) return false;
  if (!st.sidePerk) st.sidePerk = {usa: null, china: null};
  if (!st.sidePerk[side]) st.sidePerk[side] = k;
  return st.sidePerk[side] === k;
}
function mainBase(st, side) { var id = Object.keys(st.bases).filter(function (k) { return st.bases[k].side === side && st.bases[k].kind === "main"; })[0]; return id ? st.bases[id] : null; }
function garrisonCost(st, side) { return unitCost(side, "garrison"); }

var FOCUS_NOW = null; /* set only while a day resolves its sensors */
/* China's units cost 1 less (2 at least). Upgrades cost research points, not supply (Captain Russell, 14 Dec 2026:
   1 or 2 each, and each side earns them from its bases, researchFor); the USA's are ready the day they are bought. */
function unitCost(side, type) { var c = UNITS[type].cost; return side === "china" ? Math.max(2, c - 1) : c; }
function upgCost(side, k) { return UPG[k].cost; }
function researchOf(st, side) { return (st.research && st.research[side]) || 0; }
function has(st, side, k) { return !!(st.upgrades && st.upgrades[side] && st.upgrades[side].done[k]); }
function active(st, k, side) {
  return (st.effects || []).filter(function (e) { return e.k === k && st.turn >= e.from && st.turn <= e.to && (side == null || !e.side || e.side === side); });
}
function inArea(a, x, y, n) { return !!a && x >= a[0] && x < a[0] + n && y >= a[1] && y < a[1] + n; }
/* An area is a square block [left, top, size] (the typhoon, the intel windfall) or a hex patch [x, y, radius, "hex"]
   (the satellite photo): every cell within that many steps of the centre. */
function inZone(a, x, y, n) { if (!a) return false; return a[3] === "hex" ? dist(a[0], a[1], x, y) <= a[2] : inArea(a, x, y, a[2] || n || 4); }
function zoneCells(a, n) {
  var out = [], x, y; if (!a) return out;
  if (a[3] === "hex") { for (y = a[1] - a[2]; y <= a[1] + a[2]; y++) for (x = a[0] - a[2] - 1; x <= a[0] + a[2] + 1; x++) if (inBoard(x, y) && dist(a[0], a[1], x, y) <= a[2]) out.push([x, y]); }
  else { var k = a[2] || n || 4; for (y = a[1]; y < a[1] + k; y++) for (x = a[0]; x < a[0] + k; x++) if (inBoard(x, y)) out.push([x, y]); }
  return out;
}
/* Injects that move (Captain Russell, 20 Dec 2026: map-based and side-neutral): a typhoon, an ash cloud or GPS jamming
   carries a path, one [x, y, radius] per day; effectArea gives the hex patch for a day (today by default). */
function effectArea(e, turn) {
  if (e.path) { var p = e.path[Math.max(0, Math.min(e.path.length - 1, turn - e.from))]; return p ? [p[0], p[1], p[2], "hex"] : null; }
  return e.area || null;
}
function inEffect(st, k, x, y, side) { return active(st, k, side).some(function (e) { var a = effectArea(e, st.turn); return !!a && (e.path ? inZone(a, x, y) : inZone(a, x, y, 3)); }); }
function closedToAir(st, x, y) { return inEffect(st, "typhoon", x, y); }
/* An island under an inject (monsoon, depot fire, supply cache) */
function islandEffect(st, k, isl) { return !!isl && active(st, k).some(function (e) { return e.island === isl.id; }); }
function solarStorm(st) { return active(st, "solar").length > 0; }

/* Who holds an island for building and refuel purposes: the side with a garrison on it, if only one has. */
function islandOwner(st, isl) {
  var on = {};
  st.units.forEach(function (g) { if (g.alive && g.type === "garrison" && !g.aboard && islandAt(g.x, g.y) === isl) on[g.side] = true; });
  return on.usa && !on.china ? "usa" : on.china && !on.usa ? "china" : null;
}
/* What holding an island gives, in a few words for labels (Captain Russell, 20 Dec 2026: the benefits of each
   island were not apparent). The full rule is the island's note, printed in the packet. */
/* What holding an island gives, in two parts: the Victory Points every island scores (islandVp, a day and at the end) and
   its own benefit (islandBonus). islandPerk is both on one line, points first (Captain Russell, 22 Dec 2026: every place
   that says what an island gives shows its Victory Points too). */
function islandVp(isl) { return isl && isl.bonus === "capital" ? SCORE.capital : SCORE.island; }
function islandBonus(isl) {
  if (!isl) return "";
  var d = ISL_BONUS[isl.bonus], sup = "+" + (SC.income.island + (isl.income || 0)) + " supply a day";
  return !d ? sup : isl.bonus === "port" ? d.label : d.label + ", " + sup;
}
function islandPerk(isl) { return isl ? islandVp(isl) + " VP a day, " + islandBonus(isl) : ""; }
function holdsBonus(st, side, b) { return SC.islands.some(function (i) { return i.bonus === b && st.islands[i.id] && st.islands[i.id].holder === side; }); }
function islandByBonus(b) { return SC.islands.filter(function (q) { return q.bonus === b; })[0] || null; }
function islandById(id) { return SC.islands.filter(function (q) { return q.id === id; })[0] || null; }
/* A place is a base id, "isl:<island id>" or "cell:x,y" (an ACE strip on the coast). */
function placeAt(st, x, y) {
  var b = baseAt(st, x, y); if (b) return b.id;
  var isl = islandAt(x, y); if (isl) return "isl:" + isl.id;
  return "cell:" + x + "," + y;
}
function placeXY(st, place) {
  if (st.bases[place]) return [st.bases[place].x, st.bases[place].y];
  if (place.indexOf("isl:") === 0) { var i = islandById(place.slice(4)); return i ? i.cells[0].slice() : null; }
  if (place.indexOf("cell:") === 0) return place.slice(5).split(",").map(Number);
  return null;
}
function placeName(st, place) {
  if (st.bases[place]) return st.bases[place].name;
  if (place.indexOf("isl:") === 0) { var i = islandById(place.slice(4)); return i ? i.name : place; }
  var c = placeXY(st, place); return c ? placeOf(c[0], c[1]) : place;
}
/* Is this place still the side's to use (its base, an island its garrison holds, its own coast)? */
function placeIsOwn(st, side, place) {
  if (st.bases[place]) return st.bases[place].side === side;
  if (place.indexOf("isl:") === 0) { var i = islandById(place.slice(4)); return !!i && islandOwner(st, i) === side; }
  if (place.indexOf("cell:") === 0) { var c = placeXY(st, place); return isCoast(side, c[0], c[1]); }
  return false;
}
function buildings(st, side, kind, place) {
  return (st.buildings || []).filter(function (b) { return b.alive && (!side || b.side === side) && (!kind || b.kind === kind) && (!place || b.place === place); });
}
function hasB(st, side, kind, place) { return buildings(st, side, kind, place).some(function (b) { return placeIsOwn(st, side, b.place); }); }
/* A field is where the side's aircraft refuel and park: its bases, island airstrips and ACE strips, and with
   Forward refueling points any island it holds. Returns the place id or null. */
function fieldAt(st, side, x, y) {
  var isl = islandAt(x, y);
  if (isl && islandEffect(st, "depotfire", isl)) return null;     /* the fuel depot is burning: no refuel there */
  var b = baseAt(st, x, y); if (b) return b.side === side ? b.id : null;
  if (isl) {
    var p = "isl:" + isl.id;
    if (islandOwner(st, isl) !== side) return null;
    return hasB(st, side, "airstrip", p) || hasB(st, side, "ace", p) || has(st, side, "farp") ? p : null;
  }
  var c = "cell:" + x + "," + y;
  return hasB(st, side, "ace", c) ? c : null;
}
function fieldCells(st, side) {
  var out = [];
  Object.keys(st.bases).forEach(function (k) { var b = st.bases[k]; if (b.side === side) out.push([b.x, b.y]); });
  SC.islands.forEach(function (i) { i.cells.forEach(function (c) { if (!baseAt(st, c[0], c[1]) && fieldAt(st, side, c[0], c[1])) out.push(c); }); });
  buildings(st, side, "ace").forEach(function (b) { if (b.place.indexOf("cell:") === 0 && placeIsOwn(st, side, b.place)) out.push(placeXY(st, b.place)); });
  return out;
}
/* Aircraft parked where their side has no field any more (its strip was destroyed, or the garrison holding the island is
   gone) are in the air again and need fuel like any other. A burning fuel depot only stops the refueling. */
function offFields(st) {
  living(st).forEach(function (u) {
    if (!isAir(u) || !u.parked || u.x == null || fieldAt(st, u.side, u.x, u.y) || islandEffect(st, "depotfire", islandAt(u.x, u.y))) return;
    u.parked = false;
  });
}
function nearField(st, side, x, y) {
  return fieldCells(st, side).reduce(function (m, c) { return Math.min(m, dist(x, y, c[0], c[1])); }, 99);
}

/* ---------- a new game ---------- */
function shuffled(list, rnd) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function newGame(opts) {
  opts = opts || {};
  var map = opts.map && MAPGEN ? MAPGEN.resolveSpec(opts.map) : null;
  useMap(map);
  /* opts.perks: "map" keeps the map's own bonuses (the engine tests), an object sets them, else dealt */
  var perks = opts.perks === "map" ? null : opts.perks && typeof opts.perks === "object" ? opts.perks : dealPerks(opts.seed != null ? String(opts.seed) : String(Date.now()));
  useMap(map, perks);
  var st = {
    v: 1, rules: RULES, scenario: SC.id, rows: SC.h, map: map, perks: perks, turn: 1, turns: SC.turns, over: false, winner: null,
    seed: opts.seed != null ? String(opts.seed) : String(Date.now()),
    supply: clone(SC.startSupply), research: clone(SC.startResearch || {usa: 0, china: 0}), vp: {usa: 0, china: 0}, coa: {usa: null, china: null}, basesSet: {usa: false, china: false}, sidePerk: {usa: null, china: null}, dp: {usa: freshDp(), china: freshDp()}, moe: {usa: [], china: []},
    shipping: [],
    bases: {}, islands: {}, units: [], known: {usa: {}, china: {}}, satNow: {}, satBlind: {},
    upgrades: {usa: {done: {}, doing: []}, china: {done: {}, doing: []}},
    buildings: [], effects: [], injects: [], deck: [], lastInject: 0,
    history: [], nextId: 1
  };
  st.deck = shuffled(INJ.map(function (c) { return c.k; }), rngFor(st.seed, "deck"));
  SC.bases.forEach(function (b) {
    addBase(st, b).stock = (SC.salvoStock && SC.salvoStock[b.id]) || 0;
  });
  SC.islands.forEach(function (i) { st.islands[i.id] = {id: i.id, holder: null}; });
  SIDES.forEach(function (side) { SC.start[side].forEach(function (row) { addUnit(st, side, row[0], row[1] ? st.bases[row[1]] : null); }); });
  SIDES.forEach(function (s) { remember(st, s, visibility(st, s, null)); st.dp[s].board = dpBoard(st, s); });
  return st;
}
/* ---------- bases (Captain Russell, 22 Dec 2026) ----------
   Each side starts with its Main Base only and builds Outposts during the match. A base has hit points: strikes and
   missiles wear it down. An Outpost that falls is gone with everything built on it. A Main Base destroyed ends the match on the
   spot: the side that destroyed it wins, whatever the points say (Captain Russell, 24 Dec 2026). */
var BASE_HP = {main: 8, forward: 3}, OUTPOST_MAX = 3, FIX_HP = 2;
function addBase(st, b) {
  return (st.bases[b.id] = {id: b.id, side: b.side, kind: b.kind, name: b.name, x: b.x, y: b.y, hp: BASE_HP[b.kind], out: false,
    runway: "open", posture: "ready", stock: 0});
}
/* A new Outpost, numbered in the order the side built them. */
function addOutpost(st, side, x, y) {
  st.outposts = st.outposts || {usa: 0, china: 0};
  var n = ++st.outposts[side];
  return addBase(st, {id: (side === "usa" ? "usa-o" : "cn-o") + n, side: side, kind: "forward", name: SIDE_NAME[side] + " Outpost " + n, x: x, y: y});
}
/* Why an Outpost can't go here, or "" if it can: the side's own home land or an island its garrison holds, not in a city,
   at least 2 cells from its other bases, OUTPOST_MAX standing or in work at once. queued: cells other teams start on
   today; me: the team that asks, so its own site doesn't count against it. */
function outpostWhy(st, side, x, y, queued, me) {
  if (!inBoard(x, y)) return "Pick a cell on the map.";
  var isl = islandAt(x, y), q = (queued || []).concat(living(st, side).filter(function (t) { return t.work && !t.work.fix && t.id !== me; }).map(function (t) { return [t.x, t.y]; }));
  var own = Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === side; });
  if (own.filter(function (b) { return b.kind !== "main"; }).length + q.length >= OUTPOST_MAX) return OUTPOST_MAX + " Outposts at a time.";
  if (isl ? islandOwner(st, isl) !== side : !homeCell(side, x, y)) return isl ? "Your garrison must hold " + isl.name + " first." : "Only on your own home land, or an island your garrison holds.";
  if (cityAt(x, y)) return "Not in a city.";
  if (baseAt(st, x, y)) return "A base already stands here.";
  if (own.some(function (b) { return dist(b.x, b.y, x, y) < 2; }) || q.some(function (c) { return dist(c[0], c[1], x, y) < 2; })) return "At least 2 cells from your other bases.";
  return "";
}
function outpostCells(st, side, queued) {
  var out = [];
  for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) if (!outpostWhy(st, side, x, y, queued)) out.push([x, y]);
  return out;
}
/* The cells where a side's engineer teams start an Outpost today (order op), but the team me */
function queuedOutposts(st, side, orders, me) {
  var us = (orders && orders.units) || {};
  return Object.keys(us).filter(function (id) { return us[id] && us[id].op && id !== me; }).map(function (id) { return unitById(st, id); })
    .filter(function (u) { return u && u.alive && u.side === side && !u.work; }).map(function (u) { return [u.x, u.y]; });
}
function outpostCost(st, side) { return BLD.outpost.cost - (hasPerk(st, side, "sustain") ? 2 : 0); }
/* Base repairs (Captain Russell, 24 Dec 2026: the engineers do them): an engineer team standing on one of its side's bases
   opens the cratered runway and gives back up to FIX_HP hit points. Order fix, one team to a base; work.fix is the base. */
function fixCost(st, side) { return has(st, side, "rrr") ? 1 : 2; }
function baseHurt(b) { return !!b && !b.out && (b.runway === "cratered" || (b.hp != null && b.hp < BASE_HP[b.kind])); }
function fixTeam(st, b) { return b ? st.units.filter(function (t) { return t.alive !== false && t.side === b.side && t.work && t.work.fix === b.id; })[0] || null : null; }
/* a new hit sets the engineers' work back a day; nothing more to pay */
function setBack(st, b) { var t = fixTeam(st, b); if (t) t.work.turn = st.turn; }
/* Why this team can't repair here, or "" if it can. orders: the side's draft, so two teams never take the same base. */
function fixWhy(st, side, u, orders) {
  var b = baseAt(st, u.x, u.y), us = (orders && orders.units) || {};
  if (!b || b.side !== side) return "The team must be on one of your bases.";
  if (!baseHurt(b)) return "Nothing to repair here.";
  if (fixTeam(st, b) || Object.keys(us).some(function (id) { var t = us[id] && us[id].fix && id !== u.id ? unitById(st, id) : null; return t && t.side === side && t.x === u.x && t.y === u.y; })) return "Another team is on it.";
  return "";
}
/* Each staff picks its Main Base in planning, on its own home land and not in a city. setBases moves it (and whatever
   stands on it) before day 1; with no pick it stays where the scenario puts it. */
var BASE_SLOTS = [["main", "main"]];
function baseIdOf(side, slot) { var sfx = (BASE_SLOTS.filter(function (q) { return q[0] === slot; })[0] || [])[1]; return sfx ? (side === "usa" ? "usa-" : "cn-") + sfx : null; }
function homeCell(side, x, y) {
  if (!inBoard(x, y)) return false;
  return isCoast(side, x, y) || SC.bases.some(function (b) { return b.side === side && b.x === x && b.y === y; });
}
function baseSpotOk(side, x, y, others) {
  if (!homeCell(side, x, y)) return "Pick a cell on your own home land.";
  if (cityAt(x, y)) return "Not in a city.";
  if ((others || []).some(function (p) { return p && dist(p[0], p[1], x, y) < 2; })) return "Keep it at least 2 cells from your other bases.";
  return null;
}
function defaultBases(side) { var o = {}; BASE_SLOTS.forEach(function (q) { var b = SC.bases.filter(function (z) { return z.id === baseIdOf(side, q[0]); })[0]; o[q[0]] = [b.x, b.y]; }); return o; }
function basesOk(side, spots) {
  if (!spots) return "No locations picked.";
  var seen = [];
  for (var i = 0; i < BASE_SLOTS.length; i++) {
    var p = spots[BASE_SLOTS[i][0]]; if (!p || p.length !== 2) return "Pick where your Main Base goes.";
    var e = baseSpotOk(side, p[0], p[1], seen); if (e) return e; seen.push(p);
  }
  return null;
}
function setBases(st, side, spots) {
  if (basesOk(side, spots)) return false;
  if (st.basesSet) st.basesSet[side] = true;
  BASE_SLOTS.forEach(function (q) {
    var b = st.bases[baseIdOf(side, q[0])], p = spots[q[0]]; if (!b) return;
    if (b.x === p[0] && b.y === p[1]) return;
    var ox = b.x, oy = b.y; b.x = p[0]; b.y = p[1]; b.moved = true;
    st.units.forEach(function (u) { if (u.side === side && u.x === ox && u.y === oy && !u._mv) { u.x = p[0]; u.y = p[1]; u._mv = true; } });
    (st.buildings || []).forEach(function (bd) { if (bd.side === side && bd.place === b.id) { bd.x = p[0]; bd.y = p[1]; } });
  });
  st.units.forEach(function (u) { delete u._mv; });
  if (st.basesSet) st.basesSet[side] = true;
  /* what each side has seen starts over from the new layout */
  st.seenBases = {usa: {}, china: {}};
  SIDES.forEach(function (s) { st.known[s] = {}; remember(st, s, visibility(st, s, null)); });
  return true;
}
function addUnit(st, side, type, at, extra) {
  var d = UNITS[type], n = st.units.filter(function (q) { return q.side === side && q.type === type; }).length + 1;
  var x = at ? (at.length ? at[0] : at.x) : null, y = at ? (at.length ? at[1] : at.y) : null;
  var u = {id: "u" + (st.nextId++), type: type, side: side, label: (type === "garrison" ? "Garrison" : d.short) + " " + n, hp: d.hp, x: x, y: y, parked: false, alive: true};
  if (d.kind === "air" && x != null) u.parked = !!fieldAt(st, side, x, y);
  if (d.salvos) u.salvos = d.salvos;
  if (d.sam) u.mode = "sensors";
  if (d.mag) u.ammo = magMax(st, u);
  if (d.carry) u.cargo = null;   /* starts empty: the DIRMOBFOR loads it on a base (Captain Russell, 21 Dec 2026) */
  if (d.multirole) u.loadout = "aa";
  if (extra) Object.keys(extra).forEach(function (k) { u[k] = extra[k]; });
  st.units.push(u);
  return u;
}

function unitById(st, id) { for (var i = 0; i < st.units.length; i++) if (st.units[i].id === id) return st.units[i]; return null; }
function living(st, side) { return st.units.filter(function (u) { return u.alive && (!side || u.side === side); }); }
function baseAt(st, x, y) { for (var k in st.bases) { var b = st.bases[k]; if (b.x === x && b.y === y) return b; } return null; }
function islandAt(x, y) {
  for (var i = 0; i < SC.islands.length; i++) for (var j = 0; j < SC.islands[i].cells.length; j++) {
    var c = SC.islands[i].cells[j]; if (c[0] === x && c[1] === y) return SC.islands[i];
  }
  return null;
}
function isCoast(side, x, y) {
  return SC.coast[side].some(function (r) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; });
}
/* ---------- ground types (data.js TILES, COMBAT.md "Ground") ---------- */
var TILE_AT = null;
function tileMap() {
  if (TILE_AT) return TILE_AT;
  var m = {}, T = SC.tiles || {};
  ["hills", "city", "jungle"].forEach(function (k) { (T[k] || []).forEach(function (c) { m[key(c[0], c[1])] = k; }); });
  return (TILE_AT = m);
}
function landCell(x, y) {
  if (SC.bases.some(function (b) { return b.x === x && b.y === y; }) || islandAt(x, y)) return true;
  return isCoast("usa", x, y) || isCoast("china", x, y);
}
/* One of: base, city, hills, jungle, beach (island), coast (home land), sea. */
function tileAt(x, y) {
  if (!inBoard(x, y)) return "sea";
  var t = tileMap()[key(x, y)]; if (t) return t;
  if (islandAt(x, y)) return "beach";
  if (landCell(x, y)) return "coast";
  return "sea";
}
function cityAt(x, y) { var c = ((SC.tiles || {}).city || []).filter(function (q) { return q[0] === x && q[1] === y; })[0]; return c ? c[2] : null; }
/* Airlift can land a garrison or an ACE strip anywhere but jungle and high ground. */
function landingOk(x, y, st) { var t = tileAt(x, y); if (t === "jungle" || t === "hills") return false; return !(st && islandEffect(st, "monsoon", islandAt(x, y))); }

/* Land a side's SAMs and decoys may stand on: its own coast and bases, and islands it holds. */
function friendlyLand(st, side, x, y) {
  if (isCoast(side, x, y)) return true;
  var b = baseAt(st, x, y); if (b) return b.side === side;
  var isl = islandAt(x, y); return !!(isl && (st.islands[isl.id].holder === side || islandOwner(st, isl) === side));
}
/* The satellite is overhead every day (Captain Russell, 13 Dec 2026), never during an outage. */
function satTurn(st, side) {
  return !active(st, "satout", side).length && !(st.satBlind && st.satBlind[side] === st.turn) &&
    living(st, side).some(function (u) { return def(u).kind === "space"; });
}
/* The satellite photo is immediate intel (Captain Russell, 13 Dec 2026): the moment the A2/A6 aims it, the side sees the
   enemy where they are right now, for the rest of the day; never where they move next. One photo a day (satCap).
   satShot takes it (returns the area, or null if it can't). */
function satCap(st, side) { return hasPerk(st, side, "isr") ? 2 : 1; }   /* the Second look perk's extra photo (22 Dec 2026) */
/* Today's photos so far: {turn, at, area (the latest), shots: [{at, area}]} or null */
function satTaken(st, side) { var n = st.satNow && st.satNow[side]; return n && n.turn === st.turn ? n : null; }
function satShots(n) { return n ? n.shots || [{at: n.at, area: n.area}] : []; }
function satLeft(st, side) { return Math.max(0, satCap(st, side) - satShots(satTaken(st, side)).length); }
/* satUsed: today's photos once none are left to take, else null */
function satUsed(st, side) { return satLeft(st, side) ? null : satTaken(st, side); }
function satAreas(st, side) { return satShots(satTaken(st, side)).map(function (q) { return q.area; }); }
function satShot(st, side, c) {
  if (st.over || satUsed(st, side) || !satTurn(st, side) || !c || !inBoard(c[0], c[1])) return null;
  var area = satBox(st, side, c), had = satShots(satTaken(st, side));
  st.satNow = st.satNow || {}; st.satNow[side] = {turn: st.turn, at: [c[0], c[1]], area: area, shots: had.concat([{at: [c[0], c[1]], area: area}])};
  remember(st, side, visibility(st, side, satAreas(st, side)));
  return area;
}
/* The A2/A6's aims for today, one per photo left (Captain Russell, 23 Dec 2026: with Second look both photos are aimed at
   once). The first is orders.sat, the second orders.sat2. */
var SAT_AIMS = ["sat", "sat2"];
function satAims(orders) { return SAT_AIMS.filter(function (f) { return orders && orders[f]; }).map(function (f) { return {f: f, at: orders[f], key: "sat:" + orders[f]}; }); }
/* Takes the photo of an approved aim and tidies the draft: that aim and its approval clear while a photo is left, and
   the last photo stays as orders.sat, locked in. Returns the area, or null (the aim clears). */
function satTake(st, side, orders, c) {
  var at = [c[0], c[1]], k = "sat:" + at, area = satShot(st, side, at);
  satAims(orders).forEach(function (q) { if (q.key === k) orders[q.f] = null; });
  if (area && satLeft(st, side) > 0) { if (orders.approve) delete orders.approve[k]; }
  else if (area) { orders.sat = at; orders.sat2 = null; }
  return area;
}
/* The photo is a hex patch centered on the cell the A2/A6 picked (Captain Russell, 14 Dec 2026: a radius on the hex grid):
   that cell and the ring around it, 7 cells, or two rings, 19 cells, with the constellation upgrade.
   Returns [x, y, radius, "hex"]; zoneCells lists its cells. */
function satBox(st, side, c) {
  if (!c) return null;
  if (solarStorm(st)) return [c[0], c[1], 0, "hex"];         /* solar storm: one cell only */
  return [c[0], c[1], (has(st, side, "constellation") ? 2 : 1) + (holdsBonus(st, side, "ground") ? 1 : 0), "hex"];
}
function isAir(u) { return def(u).kind === "air"; }
function airborne(u) { return u.alive && isAir(u) && !u.parked; }
/* Damaged (Captain Russell, 21 Dec 2026, gameplay review): an aircraft hit but not destroyed can't shoot, strike,
   refuel or land a garrison. It flies home the next day by itself (rtbCell) and is repaired after a full day on the
   ground, or the day it lands at a field with a maintenance hangar. A second hit destroys it. */
function damaged(u) { return !!(u && u.alive && isAir(u) && u.hp < def(u).hp); }
/* fighterUp: an armed kind of jet in the air, missiles or not (it still contests the sky over an island).
   shootsAir: one that has a missile left to fire. */
function shootsAir(u) { return fighterUp(u) && magOf(u) !== 0; }
function fighterUp(u) {
  var d = def(u); if (!d.aa || !airborne(u) || damaged(u)) return false;
  return !d.multirole || (u.loadout || "aa") === "aa";
}
/* The deeper combat options (Captain Russell, 21 Dec 2026, gameplay review, each kept to one simple choice):
   SEAD_RANGE: a multirole jet on its SEAD loadout fires an anti-radiation missile at an enemy SAM this close.
   TANKER_REACH: a tanker refuels aircraft this close (3 since 21 Dec 2026; it was 2).
   MARKS: the A2 designates up to this many enemy targets a day; strikes, missiles and SEAD on them get +1, and
   fighters and SAMs shoot at them first. */
var SEAD_RANGE = 2, TANKER_REACH = 3, MARKS = 2;
/* Fighter tasking (A3): Sweep fights the enemy fighters first; Hunt goes for bombers, tankers, radar planes and
   other support aircraft first, at -1 when it has to slip past enemy fighters to do it. */
var TASKS = {
  sweep: {name: "Sweep", fx: "Fight fighters first", text: "Fights the enemy fighters first, so they can't reach your bombers and support planes."},
  hunt: {name: "Hunt", fx: "Bombers and support first", text: "Goes for bombers, tankers, radar planes and drones first. Hits 15% less often when it has to slip past enemy fighters."}
};
function taskOf(u) { return u && u.task === "hunt" ? "hunt" : "sweep"; }
/* Can this unit take a fighter task? Air superiority fighters and multirole jets (on any loadout; it counts on air-to-air). */
function taskable(u) { var d = def(u); return !!(d && isAir(u) && d.aa && !d.wingman); }
function aaRangeOf(st, u) { var d = def(u); return (d.aaRange || 1) + (d.aa && has(st, u.side, "lraam") ? 1 : 0); }
/* SAM reach: +1 on a Chinese base (integrated air defense). */
function samRangeOf(st, u) {
  var d = def(u), b = baseAt(st, u.x, u.y);
  return d.samRange + (u.side === "china" && b && b.side === "china" ? 1 : 0) + (tileAt(u.x, u.y) === "hills" ? 1 : 0);
}
/* How far a SAM stops a missile: Extended-range interceptors reach 2 cells farther (24 Dec 2026, when every SAM's own
   reach grew from 2 cells to 3). */
function interceptRangeOf(st, u) { return samRangeOf(st, u) + (has(st, u.side, "erint") ? 2 : 0); }
/* Every enemy base can be struck from day 1 (Captain Russell, 23 Dec 2026; home bases were off limits until day 6). */
function noStrikeAt(st, x, y) { return inEffect(st, "nostrike", x, y); }

/* ---------- what each side can see ---------- */
/* How far one unit sees from where it is (intel: the Intelligence main effort's extra cells). The map's range bubbles read it too. */
function sensorOf(st, u, intel) {
  var d = def(u); intel = intel || 0;
  if (inEffect(st, "seafog", u.x, u.y)) return {x: u.x, y: u.y, see: 0, seeStealth: 0};   /* blind in the fog */
  var plus = (has(st, u.side, "sensor") && (d.role === "ISR drone" || d.role === "Early warning") ? 1 : 0) + ((d.kind === "ground" || d.kind === "decoy") && tileAt(u.x, u.y) === "hills" ? 1 : 0);
  var es = d.sam && samMode(u) === "sensors" ? 1 : 0;   /* Enhanced Sensors */
  return {x: u.x, y: u.y, see: d.see + plus + intel + es, seeStealth: (d.seeStealth || 1) + plus + intel, sams: d.kind === "air" && learned(st, u.side, "radars")};
}
function sensors(st, side) {
  var out = [], intel = FOCUS_NOW && FOCUS_NOW[side] === "isr" ? 2 : 0;
  living(st, side).forEach(function (u) {
    var d = def(u); if (u.x == null || !d.see) return;
    out.push(sensorOf(st, u, intel));
  });
  for (var k in st.bases) { var b = st.bases[k]; if (b.side === side) out.push(inEffect(st, "seafog", b.x, b.y) ? {x: b.x, y: b.y, see: 0, seeStealth: 0} : {x: b.x, y: b.y, see: 2 + intel, seeStealth: 1 + intel}); }
  SC.islands.forEach(function (i) {
    if (i.bonus === "radar" && st.islands[i.id].holder === side)
      i.cells.forEach(function (c) { out.push({x: c[0], y: c[1], see: 3, seeStealth: 1}); });
  });
  buildings(st, side, "radar").forEach(function (b) { if (placeIsOwn(st, side, b.place)) out.push({x: b.x, y: b.y, see: 4, seeStealth: 1}); });
  return out;
}
/* The datalink's two ends: a drone or radar plane of the A2/A6, and an A3 fighter. */
var LINK_REACH = 1;
function linkSensor(st, side, u) { return !!(u && u.alive !== false && u.side === side && isAir(u) && def(u).seat === "A2" && def(u).see && !damaged(u)); }
function linkFighter(st, side, u) { return !!(u && u.alive !== false && u.side === side && taskable(u) && !damaged(u)); }
/* How hard a unit is to see where it stands now: 0 plain, 1 stealthy, 2 very low observable.
   A parked aircraft is on the ramp and an active SAM radiates, so stealth stops counting. */
function stealthNow(u) {
  var d = def(u);
  if (d.sam) return 0;   /* a SAM radiates; a Stealth one is hidden in visibility() instead */
  if (!isAir(u) || u.parked) return 0;
  return d.stealth || 0;
}
function sees(s, u) {
  var dd = dist(s.x, s.y, u.x, u.y), d = def(u), st = stealthNow(u), t = tileAt(u.x, u.y);
  if (d.sam && s.sams) s = {see: s.see + 1, seeStealth: s.seeStealth + 1};   /* the advantage Map their radars */
  if (d.sam && samMode(u) !== "scoot") return dd <= s.see + 2;   /* its radar gives it away; a Hit and Run one keeps it off */
  if (t === "jungle" && !isAir(u)) return dd <= Math.min(1, s.see);       /* hidden under the canopy */
  if (st === 0) return dd <= s.see;
  var r = Math.min(s.see, s.seeStealth);
  if (st === 2) r -= 1;
  return dd <= r;
}
function inSat(area, u) {
  if (!area || u.x == null) return false;
  if (!inZone(area, u.x, u.y)) return false;
  return !(isAir(u) && !u.parked && (def(u).stealth || 0) > 0);
}
/* Returns {units: {id: true}, cells: {"x,y": true}} for one side. satArea is that side's photo today (or a list of them).
   An intel windfall shows every enemy unit in its area; Signals intelligence shows every active enemy SAM. */
function visibility(st, side, satArea) {
  var ss = sensors(st, side), vis = {}, cells = {}, sat = !satArea ? [] : Array.isArray(satArea[0]) ? satArea : [satArea];
  var wind = active(st, "windfall", side).map(function (e) { return e.area; });
  var sigint = has(st, side, "sigint");
  var fish = active(st, "fishing").map(function (e) { return effectArea(e, st.turn); });
  ss.forEach(function (s) {
    for (var x = s.x - s.see; x <= s.x + s.see; x++) for (var y = s.y - s.see; y <= s.y + s.see; y++)
      if (inBoard(x, y) && dist(s.x, s.y, x, y) <= s.see) cells[key(x, y)] = true;   /* hex steps, the same reach that spots units */
  });
  sat.concat(wind).concat(fish).forEach(function (a) { zoneCells(a, 4).forEach(function (c) { cells[key(c[0], c[1])] = true; }); });
  living(st, OTHER[side]).forEach(function (u) {
    if (u.x == null || samHidden(st, u) || u.aboard) return;   /* a packed SAM rides inside its airlifter */   /* a Stealth SAM that hasn't fired is hidden from everything */
    var fogged = inEffect(st, "seafog", u.x, u.y);
    if (fish.some(function (a) { return inZone(a, u.x, u.y); })) { vis[u.id] = true; return; }   /* the fishing fleet reports everyone */
    if (fogged) { if (ss.some(function (s) { return s.x === u.x && s.y === u.y; })) vis[u.id] = true; return; }
    if (sat.some(function (a) { return inSat(a, u); }) || ss.some(function (s) { return sees(s, u); }) ||
        wind.some(function (a) { return inArea(a, u.x, u.y, 4); }) ||
        (sigint && def(u).sam && samMode(u) !== "scoot")) vis[u.id] = true;
  });
  return {units: vis, cells: cells};
}
/* A decoy takes on a real unit's look, with the number the next real one would have */
function dress(st, u, looks) {
  var n = st.units.filter(function (q) { return q !== u && q.side === u.side && (q.type === looks || (q.type === "decoy" && q.looks === looks)); }).length + 1;
  u.looks = looks; u.fake = UNITS[looks].short + " " + n;
}
/* What an enemy unit looks like to a side: a decoy shows as the unit it imitates until it is exposed. */
function exposed(st, side, u) { return !!u.exposed; }
function shownType(st, side, u) { return u.type === "decoy" && !exposed(st, side, u) ? u.looks : u.type; }
function shownLabel(st, side, u) { return u.type === "decoy" && !exposed(st, side, u) ? u.fake : u.label; }
/* sawAt (optional): {unit id: [x, y]} for units that moved after they were seen */
function remember(st, side, vis, sawAt) {
  var mem = st.known[side];
  /* an enemy base stays hidden in the fog until one of your sensors has seen its cell (Captain Russell, 19 Dec 2026) */
  st.seenBases = st.seenBases || {usa: {}, china: {}};
  Object.keys(st.bases).forEach(function (k) { var b = st.bases[k]; if (b.side !== side && vis.cells[key(b.x, b.y)]) st.seenBases[side][k] = true; });
  Object.keys(vis.units).forEach(function (id) {
    var u = unitById(st, id), was = (sawAt && sawAt[id]) || [u.x, u.y];
    /* decoys last the whole match: only a hit gives one away (Captain Russell, 19 Dec 2026) */
    var fake = u.type === "decoy" && !exposed(st, side, u);
    mem[id] = {type: shownType(st, side, u), label: shownLabel(st, side, u), x: was[0], y: was[1], hp: u.hp, parked: !!u.parked || (fake && UNITS[u.looks].kind === "air"), turn: st.turn};
  });
  Object.keys(mem).forEach(function (id) { var u = unitById(st, id); if (!u || !u.alive) delete mem[id]; });
}

/* ---------- moves ---------- */
function surging(orders, u) { return allBuys(orders).some(function (q) { return q.b && q.b.item === "item:surge" && q.b.unit === u.id; }); }
function moveAllowance(st, u, orders) {
  var d = def(u); if (!d.move) return 0;
  if (u.rest === st.turn) return 0;                                   /* sits out after a surge */
  if (u.work) return 0;                                               /* an engineer team at work stays put */
  if (active(st, "tanker").some(function (e) { return e.unit === u.id; })) return 0;
  var m = d.move + ((isAir(u) && d.seat === "A2" && learned(st, u.side, "patrol")) || (d.eng && learned(st, u.side, "road")) ? 1 : 0);
  if (isAir(u) && u.parked && damaged(u)) return 0;               /* in for repair */
  if (isAir(u) && u.parked) {
    var place = fieldAt(st, u.side, u.x, u.y), b = baseAt(st, u.x, u.y);
    if (b && b.runway !== "open") return 0;          /* can't launch off a cratered runway */
    if (closedToAir(st, u.x, u.y)) return 0;        /* grounded under the typhoon */
    if (b && b.posture === "dispersed") m -= 1;
    if (place && hasB(st, u.side, "fuelfarm", place)) m += 1;
  }
  m = Math.max(0, m);
  /* Afterburners main effort (Captain Russell, 20 Dec 2026): every aircraft moves 1 farther today */
  if (isAir(u) && m > 0 && orders && orders.mainEffort === "burn" && !(u.side === "china" && active(st, "comms", "china").length)) m += 1;
  return surging(orders, u) ? m * 2 : m;
}
/* Land a SAM or decoy can drive to today: up to m cells, every one of them its side's own land, so it never crosses the
   sea (Captain Russell, 23 Dec 2026: SAMs move 2 on land, decoys 3). */
function roadCells(st, u, m) {
  var seen = {}, edge = [[u.x, u.y]]; seen[key(u.x, u.y)] = true;
  for (var i = 0; i < m; i++) {
    var next = [];
    edge.forEach(function (c) { hexNeighbors(c[0], c[1]).forEach(function (n) {
      if (!inBoard(n[0], n[1]) || seen[key(n[0], n[1])] || !friendlyLand(st, u.side, n[0], n[1])) return;
      seen[key(n[0], n[1])] = true; next.push(n); }); });
    edge = next;
  }
  return seen;
}
/* Cells a unit may end its move on today (its own cell included). Pass the side's orders so a
   surge sortie counts. */
/* One aircraft a side in an open cell (Captain Russell, 22 Dec 2026: stacks crowded the map): where another of the
   side's aircraft ends the day, by its order or by staying put. Fields (bases, airstrips) hold any number, and a CCA
   may share its fighter's cell. first: only units listed before u count as holding a cell they both ordered. */
function airTaken(st, u, orders, first) {
  var out = {}, os = (orders && orders.units) || {}, w = !!def(u).wingman, past = false;
  if (!isAir(u)) return out;
  st.units.forEach(function (q) {
    if (q.id === u.id) { past = true; return; }
    if (!q.alive || q.side !== u.side || q.x == null || !isAir(q) || !!def(q).wingman !== w || damaged(q)) return;
    var to = os[q.id] && os[q.id].to;
    if (first && to && past) return;
    var x = to ? to[0] : q.x, y = to ? to[1] : q.y;
    if (!fieldAt(st, u.side, x, y)) out[key(x, y)] = q;
  });
  return out;
}
/* Tankers extend range (Captain Russell, 24 Dec 2026): an aircraft on a tanker's refuel plan may fly TANK_MOVE cells
   farther today, to any cell within TANKER_REACH of where that tanker ends the day (the same distance it refuels at).
   Returns the tanker, with the cell it ends in as .at, or null. */
var TANK_MOVE = 2;
function tankerFor(st, u, orders) {
  var os = (orders && orders.units) || {}, hit = null;
  if (!isAir(u) || def(u).refuel || !moveAllowance(st, u, orders)) return null;
  st.units.some(function (t) {
    var o = os[t.id]; if (!o || !Array.isArray(o.tank) || !t.alive || t.side !== u.side || !def(t).refuel || damaged(t)) return false;
    if (o.tank.slice(0, tankCap(st, u.side, t)).indexOf(u.id) < 0 || active(st, "tanker").some(function (e) { return e.unit === t.id; })) return false;
    var at = o.to && dist(t.x, t.y, o.to[0], o.to[1]) <= moveAllowance(st, t, orders) ? o.to : [t.x, t.y];
    if (inEffect(st, "ash", at[0], at[1])) return false;
    hit = {tanker: t, at: [at[0], at[1]]}; return true;
  });
  return hit;
}
function moveCells(st, u, orders, first) {
  var out = [], base = moveAllowance(st, u, orders), d = def(u), taken = airTaken(st, u, orders, first), tk = tankerFor(st, u, orders), m = base + (tk ? TANK_MOVE : 0);
  if (u.x == null) return out;
  var road = (d.kind === "ground" && u.type !== "garrison") || d.kind === "decoy" ? roadCells(st, u, m) : null;
  for (var x = u.x - m; x <= u.x + m; x++) for (var y = u.y - m; y <= u.y + m; y++) {
    if (!inBoard(x, y) || dist(u.x, u.y, x, y) > m) continue;
    if (tk && dist(u.x, u.y, x, y) > base && dist(tk.at[0], tk.at[1], x, y) > TANKER_REACH) continue;
    var here = x === u.x && y === u.y;
    if (u.type === "garrison" && !here && (u.aboard || !islandAt(u.x, u.y) || islandAt(x, y) !== islandAt(u.x, u.y))) continue;   /* on a base it waits for an airlifter */
    if (road && !road[key(x, y)]) continue;
    if (d.kind === "air" && !here && closedToAir(st, x, y)) continue;
    if (!here && taken[key(x, y)]) continue;
    out.push([x, y]);
  }
  return out;
}
/* The cell within n hexes that is closest to the target (fewest hexes, then the straightest line); same answer every time. */
function stepToward(x, y, tx, ty, n) {
  if (dist(x, y, tx, ty) <= n) return [tx, ty];
  var best = [x, y], bd = Infinity, bm = hexMid(tx, ty);
  for (var cy = y - n; cy <= y + n; cy++) for (var cx = x - n - 1; cx <= x + n + 1; cx++) {
    if (!inBoard(cx, cy) || dist(x, y, cx, cy) > n) continue;
    var m = hexMid(cx, cy), e = dist(cx, cy, tx, ty) * 100 + Math.hypot(m[0] - bm[0], m[1] - bm[1]);
    if (e < bd) { bd = e; best = [cx, cy]; }
  }
  return best;
}

/* Where a damaged airborne aircraft flies today: the nearest friendly field it can reach, else as close to one as it can get. */
/* Damaged aircraft pick in roster order and keep out of each other's open cells, so one cell never holds two of them. */
function rtbCell(st, u, orders) {
  var used = {}, at = null;
  st.units.some(function (q) {
    if (q.id !== u.id && (!q.alive || q.side !== u.side || q.x == null || q.parked || !damaged(q))) return false;
    at = rtbPick(st, q.id === u.id ? u : q, orders, used);
    if (!fieldAt(st, u.side, at[0], at[1])) used[key(at[0], at[1])] = 1;
    return q.id === u.id;
  });
  return at || [u.x, u.y];
}
function rtbPick(st, u, orders, used) {
  var cells = moveCells(st, u, orders).filter(function (c) { return !used[key(c[0], c[1])]; }); if (!cells.length) return [u.x, u.y];
  var fl = fieldCells(st, u.side), best = null, bd = Infinity;
  cells.forEach(function (c) {
    var f = fieldAt(st, u.side, c[0], c[1]);
    var e = f ? dist(u.x, u.y, c[0], c[1]) : 1000 + 10 * fl.reduce(function (m, q) { return Math.min(m, dist(c[0], c[1], q[0], q[1])); }, 99) + dist(u.x, u.y, c[0], c[1]);
    if (e < bd) { bd = e; best = c; }
  });
  return best || [u.x, u.y];
}
/* Scoring (Captain Russell, 21 Dec 2026, gameplay review: score the mission, not the body count) */
var SCORE = {killDiv: 4, island: 2, capital: 3, end: 8, outpost: 8, show: 1};
function killPts(type) { return Math.ceil(UNITS[type].cost / SCORE.killDiv); }
/* Close air support for a ground fight: a strike aircraft (strike 2 or more, a multirole jet on its strike loadout) next to the island */
function casOk(a) { var d = def(a); return isAir(a) && airborne(a) && !damaged(a) && (d.strike || 0) >= 2 && (!d.multirole || a.loadout === "strike"); }

/* ---------- odds (shown before a cadet commits, and used to resolve) ---------- */
/* kind: "aa" (air-to-air), "sam" (SAM at an aircraft), "strike" (an aircraft hits a ground target),
   "salvo" (a cruise missile or DF-26 hits its target), "intercept" (a SAM at a missile).
   ctx: {mainEffort (the shooter's focus key), theirFocus (the target side's focus), from: [x,y] for a salvo's bomber, target: [x,y], wing: true with a CCA wingman,
   missile: label for the DF-26, hunt: a Hunt fighter slipping past enemy fighters, marked: an A2 designated target}.
   kind "sead": a multirole jet's anti-radiation missile at a SAM. */
function odds(st, a, t, kind, ctx) {
  ctx = ctx || {};
  var da = def(a), parts = [], net = 0;
  function add(label, n) { if (n) { parts.push([label, n]); net += n; } }
  var at = kind === "salvo" ? null : [a.x, a.y];
  if (kind === "aa") { add(da.short + " air-to-air", da.aa); add(def(t).short + " evades", -(def(t).evade || 0)); if (learned(st, t.side, "tactics")) add("Knows your tactics", -1); if (ctx.hunt) add("Past enemy fighters", -1); if (a.ace) add("Ace", 1); }
  if (kind === "sead") { add(da.short + " anti-radiation missile", 3); if (def(t).sam && samMode(t) === "sensors") add("Radar on (Enhanced Sensors)", 1); }
  if (kind === "sam") { add(da.short, da.sam); add(def(t).short + " evades", -(def(t).evade || 0)); if (learned(st, t.side, "jink")) add("Breaks the lock", -1); }
  if (kind === "intercept") {
    add(da.short, da.sam); add("Against missiles", da.vsMissile || 0);
    if (ctx.salvoStealth) add("Stealthy missile", -1);
  }
  if (kind === "strike" || kind === "salvo") {
    add(kind === "salvo" ? (ctx.missile || "Cruise missile") : da.short + " strike", kind === "salvo" ? 4 : da.strike);
    if (kind === "strike" && has(st, a.side, "pods")) add("Targeting pods", 1);
    if (learned(st, a.side, "bda")) add("Damage assessment", 1);
    var tx = ctx.target ? ctx.target[0] : t.x, ty = ctx.target ? ctx.target[1] : t.y;
    if (inEffect(st, "gps", tx, ty)) add("GPS jamming", -1);
    if (t && t.parked) { var b = baseAt(st, t.x, t.y); if (b && b.posture === "dispersed") add("Dispersed base", -1); }
  }
  if (kind === "ground") { add(da.short + " ground fight", 2); add("Close air support", Math.min(2, ctx.cas || 0)); if (learned(st, a.side, "ground")) add("Learned the ground", 1); }
  if (ctx.marked && (kind === "strike" || kind === "salvo" || kind === "sead")) add("A2 designated target", 1);
  if (ctx.wing && (kind === "aa" || kind === "strike")) add("CCA wingman", 1);
  return {pct: pctFor(net), net: net, parts: parts, steps: stepsOf(parts)};
}
/* The same parts in percent (Captain Russell, 22 Dec 2026: a flat +1 means little to a cadet without a reference point):
   the first is the chance to start from, each later one the points it adds or takes away. They add up to the odds. */
function stepsOf(parts) {
  var net = 0, last = 0;
  return parts.map(function (p, i) { net += p[1]; var now = pctFor(net), d = i ? now - last : now; last = now; return [p[0], d]; });
}

/* ---------- the tech tree (Captain Russell, 16 Dec 2026) ---------- */
/* The building an item needs standing first, or null: units, buildings, upgrades and one-time items each name it. */
function needsOf(item) {
  var p = String(item || "").split(":"), k = p[1];
  if (p[0] === "unit") return UNITS[k] && UNITS[k].needs || null;
  if (p[0] === "bld") return BLD[k] && BLD[k].needs || null;
  if (p[0] === "upg") return UPG[k] && UPG[k].needs || null;
  if (p[0] === "item") return ITEMS[k] && ITEMS[k].needs || null;
  return null;
}
function unlocked(st, side, item) { var n = needsOf(item); return !n || hasB(st, side, n); }
/* Where a bought unit may arrive: the bases where its production building stands (any base if it needs none). */
function arrivalsFor(st, side, type) {
  var n = UNITS[type] && UNITS[type].needs;
  return Object.keys(st.bases).filter(function (k) { return st.bases[k].side === side && (!n || hasB(st, side, n, k)); });
}

/* ---------- prices and the buy list ---------- */
/* A buy entry: {id, item: "unit:<type>" | "bld:<kind>" | "upg:<key>" | "item:resupply" | "item:surge",
   at: base id (units) or place id (buildings), unit: aircraft id (surge)}. */
function buyInfo(st, side, b) {
  var p = String(b && b.item || "").split(":"), kind = p[0], k = p[1];
  if (kind === "unit" && UNITS[k]) return {kind: kind, k: k, name: UNITS[k].name, cost: unitCost(side, k)};
  if (kind === "bld" && BLD[k]) return {kind: kind, k: k, name: BLD[k].name, cost: k === "outpost" ? outpostCost(st, side) : BLD[k].cost};
  if (kind === "upg" && UPG[k]) return {kind: kind, k: k, name: UPG[k].name, cost: upgCost(side, k), res: true};
  if (kind === "item" && ITEMS[k]) return {kind: kind, k: k, name: ITEMS[k].name, cost: ITEMS[k].cost};
  return null;
}
/* Who buys what (Captain Russell, 13 Dec 2026: each directorate buys the upgrades for its own area; the A4/A7 keeps
   units, buildings and munitions resupply). Each seat has its own buy list in the orders, so two seats never
   overwrite each other: A4/A7 buy, A2 buyA2, A3 buyA3 (upgrades and the surge sortie), DIRMOBFOR buyMob. */
/* Every seat may ask for any item from Force Development (Captain Russell, 19 Dec 2026): it goes on that seat's own
   list (the JFACC buyJ, the A5/A9 buyA5) and waits for the item's approver (approverOf). itemSeat still names the
   directorate whose area an item is, for labels and the computer staff. */
var BUY_FIELD = {"A4/A7": "buy", A2: "buyA2", A3: "buyA3", DIRMOBFOR: "buyMob", JFACC: "buyJ", A5: "buyA5"};
function buyField(seat) { return BUY_FIELD[seat] || null; }
/* Who approves a buy (Captain Russell, 19 Dec 2026): buildings the A4/A7, research the A5/A9, units (and the one-time
   items, garrisons, repairs and the A2/A6's satellite photos) the JFACC. All answers live in the one approve map; the host
   takes a new answer only from the seat that approves it. */
function approverOf(item) {
  var k = String(item || "").split(":")[0];
  return k === "bld" ? "A4/A7" : k === "upg" ? "A5" : "JFACC";
}
var BLD_SEAT = {munitions: "A3", radar: "A2", airstrip: "DIRMOBFOR"};
function itemSeat(item) {
  var p = String(item || "").split(":");
  if (p[0] === "upg") return UPG[p[1]] ? UPG[p[1]].seat : null;
  if (item === "item:surge") return "A3";
  /* each seat buys its own units once their building stands (Captain Russell, 16 Dec 2026) */
  if (p[0] === "unit" && UNITS[p[1]] && UNITS[p[1]].seat !== "JFACC") return UNITS[p[1]].seat;
  /* each staff member buys the buildings of its own work: Squadron Operations under the A3, the ISR Operations Center
     under the A2/A6 (Captain Russell, 19 Dec 2026); the rest stay with the A4/A7 */
  if (p[0] === "bld" && BLD[p[1]]) return BLD[p[1]].prod || BLD_SEAT[p[1]] || "A4/A7";
  return "A4/A7";
}
/* Every seat's buy entries, A4/A7 first: [{b, seat, f}]. */
function allBuys(orders) {
  var out = []; if (!orders) return out;
  Object.keys(BUY_FIELD).forEach(function (s) { (orders[BUY_FIELD[s]] || []).forEach(function (b) { out.push({b: b, seat: s, f: BUY_FIELD[s]}); }); });
  return out;
}
/* The upgrades a side has in work (any number, each ready the day after purchase). Older saves kept one object or null. */
/* The key the JFACC approves a non-buy spend under: ace:<unit>, op:<engineer team>, fix:<engineer team>. */
function spendKey(kind, v) { return kind + ":" + v; }
/* The satellite photo needs the JFACC's approval too (Captain Russell, 19 Dec 2026): the A2/A6 picks a target, the JFACC
   approves, and only then is it taken. Key sat:<x>,<y>. */
function actKeys(orders) {
  var out = [];
  satAims(orders).forEach(function (q, i, all) { if (!i || q.key !== all[0].key) out.push({key: q.key, k: "sat", at: q.at}); });
  return out;
}
/* Every use of supply in a draft, for the JFACC's approval card: [{key, name, cost, seat}]. Not checked; validate does that. */
function spendsOf(st, side, orders) {
  var out = [];
  orders = orders || {};
  Object.keys(orders.units || {}).forEach(function (id) {
    var o = orders.units[id] || {}, u = unitById(st, id); if (!u || u.side !== side) return;
    var nm = UNITS[u.type].name;
    if (o.ace) out.push({key: spendKey("ace", id), name: "ACE strip (" + u.label + ")", cost: BLD.ace.cost, seat: "DIRMOBFOR"});
    if (o.op) out.push({key: spendKey("op", id), name: "Outpost (" + u.label + ")", cost: outpostCost(st, side), seat: "A4/A7", by: "A4/A7"});   /* a base, so it is approved like a building */
    if (o.fix) out.push({key: spendKey("fix", id), name: "Repair " + (baseAt(st, u.x, u.y) || {name: "base"}).name + " (" + u.label + ")", cost: fixCost(st, side), seat: "A4/A7"});
  });
  allBuys(orders).forEach(function (q) { var i = buyInfo(st, side, q.b || {}); if (i && q.b.id) out.push({key: String(q.b.id), name: i.name, cost: i.cost, seat: q.seat, buy: true, res: !!i.res, item: q.b.item, by: approverOf(q.b.item)}); });
  actKeys(orders).forEach(function (a) {
    out.push({key: a.key, cost: 0, seat: "A2", act: a.k, name: "Satellite photo, " + placeOf(a.at[0], a.at[1])});
  });
  out.forEach(function (x) { if (!x.by) x.by = "JFACC"; });
  /* approve[key] is true once the JFACC approves (locked in) and false once denied (removed) (Captain Russell, 14 Dec 2026) */
  var ok = orders.approve || {};
  return out.filter(function (x) { return (x.cost > APPROVE || x.act) && ok[x.key] !== false; });
}
/* Research points the JFACC has already approved for today (upgrades). */
function approvedResearch(st, side, orders) {
  var ok = (orders && orders.approve) || {};
  return spendsOf(st, side, orders).reduce(function (n, x) { return n + (ok[x.key] && x.res ? x.cost : 0); }, 0);
}
/* Supply the JFACC has already approved for today, taken off the shown supply at once (Captain Russell, 13 Dec 2026). */
function approvedSpend(st, side, orders) {
  var ok = (orders && orders.approve) || {};
  return spendsOf(st, side, orders).reduce(function (n, x) { return n + (ok[x.key] && !x.res ? x.cost : 0); }, 0);
}
/* What is left once today's approvals are paid for (Captain Russell, 19 Dec 2026: projected funding never goes negative). */
function budgetLeft(st, side, orders) {
  return {sup: (st.supply[side] || 0) - approvedSpend(st, side, orders), rp: researchOf(st, side) - approvedResearch(st, side, orders)};
}
/* Why a spend can't be approved now, or "" if it fits. extra: {sup, rp} already promised on screen but not confirmed. */
function approveBlock(st, side, orders, x, extra) {
  if (!x || x.act || !x.cost) return "";
  var L = budgetLeft(st, side, orders), e = extra || {};
  if (x.res) { var r = L.rp - (e.rp || 0); return x.cost > r ? "Not enough research points: " + x.cost + " RP, " + Math.max(0, r) + " left." : ""; }
  var sp = L.sup - (e.sup || 0); return x.cost > sp ? "Not enough supply: costs " + x.cost + ", " + Math.max(0, sp) + " left." : "";
}
/* Takes back any approval past the budget, keeping the ones in keep (already locked in) first. Returns the keys taken back. */
function trimApprovals(st, side, orders, keep) {
  var ap = orders.approve || {}, out = [], sup = st.supply[side] || 0, rp = researchOf(st, side), xs = spendsOf(st, side, orders).filter(function (x) { return ap[x.key] === true && !x.act; });
  keep = keep || {};
  xs.sort(function (a, b) { return (keep[b.key] === true) - (keep[a.key] === true); }).forEach(function (x) {
    if (x.res) { if (x.cost <= rp) rp -= x.cost; else { delete ap[x.key]; out.push(x.key); } }
    else if (x.cost <= sup) sup -= x.cost; else { delete ap[x.key]; out.push(x.key); }
  });
  return out;
}
function doingOf(up) { var d = up && up.doing; return !d ? [] : Array.isArray(d) ? d : [d]; }
/* Everything a side may buy, for the seat screens: [{item, group, seat, name, cost, approve}]. */
function catalog(st, side) {
  var out = [];
  SF.ROLES.forEach(function (r) { var t = side === "usa" ? r[1] : r[2]; if (UNITS[t].kind === "space") return; out.push({item: "unit:" + t, group: "Units", seat: UNITS[t].seat}); });
  var own = side === "usa" ? "cca" : "df26"; out.push({item: "unit:" + own, group: "Units", seat: UNITS[own].seat});
  out.push({item: "unit:decoy", group: "Units", seat: "A2"});   /* a unit since 23 Dec 2026 (Captain Russell) */
  out.push({item: "unit:garrison", group: "Units", seat: "DIRMOBFOR"});   /* bought, then airlifted (Captain Russell, 21 Dec 2026) */
  /* buildings come first: in the tech tree they unlock everything else */
  out.push({item: "unit:" + (side === "usa" ? "redhorse" : "cneng"), group: "Units", seat: "A4/A7"});   /* builds Outposts (24 Dec 2026) */
  var blds = []; Object.keys(BLD).forEach(function (k) { if (BLD[k].where === "airlift" || BLD[k].where === "team" || k === "depot" || k === "airstrip" || (BLD[k].side && BLD[k].side !== side)) return;   /* the supply depot is off sale (Captain Russell, 20 Dec 2026: five rows, one per directorate) */ blds.push({item: "bld:" + k, group: "Buildings", seat: itemSeat("bld:" + k)}); });
  out = blds.concat(out);
  Object.keys(UPG).forEach(function (k) { out.push({item: "upg:" + k, group: "Upgrades", seat: UPG[k].seat}); });
  /* no one-time items on sale since 19 Dec 2026 (Captain Russell: munitions resupply and the surge sortie were cut so
     Force Development fits one screen); the engine still reads them in an old buy list */
  return out.map(function (c) { var i = buyInfo(st, side, c); c.name = i.name; c.cost = i.cost; c.res = !!i.res; c.approve = i.cost > APPROVE;
    c.needs = needsOf(c.item); c.locked = !unlocked(st, side, c.item); return c; });
}
/* Places a building may go, for the seat screens: [{place, name}]. */
function placesFor(st, side, kind) {
  var w = BLD[kind] && BLD[kind].where, out = [];
  if (w === "base" || w === "place") Object.keys(st.bases).forEach(function (k) { if (st.bases[k].side === side) out.push({place: k, name: st.bases[k].name}); });
  if (w === "place" || w === "island") SC.islands.forEach(function (i) { if (islandOwner(st, i) === side) out.push({place: "isl:" + i.id, name: i.name}); });
  return out;
}
/* The supply a day will bring in, with the reasons (for the seat screens and the resolve step). */
/* Income comes from what the side holds (Captain Russell, 20 Dec 2026: tied to the bases, not for existing):
   supply from the Main Base, each Outpost with an open runway, the islands, depots and
   Agile logistics; research points from the Main Base. Pass the day's main effort to count Logistics or Research. */
/* Logistics, Research and Show of force (1 Victory Point; Captain Russell, 24 Dec 2026) pay out the moment the JFACC locks them in (Captain Russell, 21 Dec 2026: like Afterburners and
   Intelligence, which work at once). */
function focusPaid(st, side) { return !!(st.mePaid && st.mePaid[side] === st.turn); }
function payFocus(st, side, me) {
  if (me !== "logistics" && me !== "research" && me !== "show") return false;
  if (side === "china" && active(st, "comms", "china").length) return false;
  if (focusPaid(st, side)) return false;
  st.mePaid = st.mePaid || {usa: 0, china: 0}; st.mePaid[side] = st.turn;
  if (me === "logistics") st.supply[side] += 4; else if (me === "show") st.vp[side] += SCORE.show; else { st.research = st.research || {usa: 0, china: 0}; st.research[side] = (st.research[side] || 0) + 2; }
  return true;
}
function incomeFor(st, side, me) {
  var inc = 0, parts = [];
  Object.keys(st.bases).forEach(function (k) {
    var b = st.bases[k]; if (b.side !== side) return;
    if (b.kind === "main") inc += SC.income.main;
    else if (b.runway === "open") inc += SC.income.forward;
  });
  parts.push("bases " + inc);
  SC.islands.forEach(function (isl) {
    if (st.islands[isl.id].holder !== side) return;
    if (islandEffect(st, "depotfire", isl)) { parts.push(isl.name + " 0 (depot fire)"); return; }
    var n = SC.income.island + (isl.income || 0); inc += n; parts.push(isl.name + " " + n);
  });
  /* shipping lanes: +1 a day for each island the lane touches that the side holds */
  active(st, "shipping").forEach(function (e) { (e.islands || []).forEach(function (id) {
    if (st.islands[id] && st.islands[id].holder === side) { inc += 1; parts.push("shipping lane 1"); } }); });
  var dep = buildings(st, side, "depot").filter(function (b) { return placeIsOwn(st, side, b.place); }).length;
  if (dep) { inc += 2 * dep; parts.push("supply depot" + (dep > 1 ? "s" : "") + " " + 2 * dep); }
  if (has(st, side, "agile")) { inc += 2; parts.push("agile logistics 2"); }
  if (me === "logistics" && !focusPaid(st, side)) { inc += 4; parts.push("main effort logistics 4"); }
  return {total: inc, parts: parts};
}
/* What the side will earn at the end of today with these orders (its main effort counted unless comms are down). */
function projected(st, side, orders) {
  var me = orders && orders.mainEffort; if (side === "china" && active(st, "comms", "china").length) me = null;
  var i = incomeFor(st, side, me), r = researchFor(st, side, me);
  return {sup: i.total, rp: r.total, supParts: i.parts, rpParts: r.parts};
}
function researchFor(st, side, me) {
  var r = SC.researchFrom || {main: 2, forward: 0}, n = 0, parts = [];
  Object.keys(st.bases).forEach(function (k) {
    var b = st.bases[k]; if (b.side !== side) return;
    if (b.kind === "main") { n += r.main; parts.push("Main Base " + r.main); }
    else if (b.runway === "open" && r.forward) { n += r.forward; parts.push(b.name.replace(/^(USA|China) /, "") + " " + r.forward); }
  });
  SC.islands.forEach(function (isl) { if (isl.bonus === "lab" && st.islands[isl.id].holder === side && !islandEffect(st, "depotfire", isl)) { n += 1; parts.push(isl.name + " 1"); } });
  if (me === "research" && !focusPaid(st, side)) { n += 2; parts.push("main effort research 2"); }
  return {total: n, parts: parts};
}

/* ---------- the A5/A9: decisive points and advantages (Captain Russell, 25 Dec 2026) ----------
   One job made of two: the A5/A9 picks a decisive point, a sub-objective on the way to the real ones (hold the islands
   or destroy the enemy Main Base). The whole staff works toward it, the engine counts the progress when each day ends,
   and reaching it lets the A5/A9 pick one of three advantages. A major point is harder and pays a major advantage.
   n: how many it takes. days: how many days it stays open, today included. min: the fewest days it can take. how: "add"
   counts up, "row" needs that many days in a row, "now" is measured fresh each day. seats: who it leans on.
   count(x) reads one day; x comes from dpDay().
   st.dp[side] = {now: {k, id, name, tier, from, until, have, n}, board: [k], got: {advantage: day}, wait: [{tier, name,
   offer}], log: [{k, name, day, met}], took: [{k, day}]}. */
var POINTS = [
  {k: "sky", tier: "minor", name: "Contest the sky", text: "Hit 2 enemy aircraft.", n: 2, days: 3, min: 1, how: "add", seats: ["A3", "A2"], count: function (x) { return x.airHits; }},
  {k: "home", tier: "minor", name: "Bring everyone home", text: "Two days in a row, fly 3 or more aircraft and lose no units.", n: 2, days: 4, min: 2, how: "row", seats: ["A3", "DIRMOBFOR"], count: function (x) { return x.flew >= 3 && !x.lost; }},
  {k: "lift", tier: "minor", name: "Keep the bridge open", text: "Airlift 2 loads: garrisons, SAMs, engineers or supplies.", n: 2, days: 4, min: 1, how: "add", seats: ["DIRMOBFOR", "A4/A7"], count: function (x) { return x.lifts; }},
  {k: "fuel", tier: "minor", name: "Extend our reach", text: "Refuel 2 aircraft in the air.", n: 2, days: 3, min: 1, how: "add", seats: ["DIRMOBFOR", "A3"], count: function (x) { return x.fuel; }},
  {k: "mark", tier: "minor", name: "Find and finish", text: "Hit a target the A2/A6 designated that day.", n: 1, days: 3, min: 1, how: "add", seats: ["A2", "A3"], count: function (x) { return x.marked; }},
  {k: "look", tier: "minor", name: "Find the enemy", text: "Have 5 enemy units in sight at the end of a day.", n: 5, days: 3, min: 1, how: "now", seats: ["A2"], count: function (x) { return x.seen; }},
  {k: "build", tier: "minor", name: "Build up the base", text: "Finish 2 buildings.", n: 2, days: 3, min: 1, how: "add", seats: ["A4/A7"], count: function (x) { return x.built; }},
  {k: "outpost", tier: "minor", name: "Open an Outpost", text: "Open one with an engineer team.", n: 1, days: 4, min: 2, how: "add", seats: ["A4/A7", "DIRMOBFOR"], count: function (x) { return x.outposts; }},
  {k: "take", tier: "major", name: "Take an island", text: "Hold it for 2 days in a row.", n: 2, days: 5, min: 2, how: "row", seats: ["DIRMOBFOR", "A3"], count: function (x, id) { return x.holds(id); }},
  {k: "hold2", tier: "major", name: "Hold two islands", text: "Hold both at the end of the same day.", n: 2, days: 5, min: 1, how: "now", seats: ["DIRMOBFOR", "A3"], count: function (x) { return x.islands; }},
  {k: "air4", tier: "major", name: "Win air superiority", text: "Shoot down 2 enemy aircraft.", n: 2, days: 4, min: 1, how: "add", seats: ["A3", "A2"], count: function (x) { return x.jets; }},
  {k: "sam", tier: "major", name: "Open a corridor", text: "Hit or silence an enemy SAM.", n: 1, days: 4, min: 1, how: "add", seats: ["A3", "A2"], count: function (x) { return x.sams; }},
  {k: "base", tier: "major", name: "Hit their bases", text: "Hit an enemy base or Outpost twice.", n: 2, days: 5, min: 1, how: "add", seats: ["A3", "A4/A7"], count: function (x) { return x.hits; }}
];
function pointOf(k) { return POINTS.filter(function (p) { return p.k === k; })[0] || null; }
/* Minor advantages: small upgrades that last the rest of the match (once: pays at once and can come up again). Major
   ones are worth more and all work at once. */
var ADVS = [
  {k: "radars", tier: "minor", name: "Map their radars", fx: "Your aircraft spot enemy SAMs from 1 cell farther"},
  {k: "jink", tier: "minor", name: "Break the lock", fx: "Enemy SAMs hit your aircraft 15% less often"},
  {k: "tactics", tier: "minor", name: "Study their tactics", fx: "Enemy fighters hit your aircraft 15% less often"},
  {k: "rails", tier: "minor", name: "Full racks", fx: "Fighters carry 3 missiles, not 2"},
  {k: "turn", tier: "minor", name: "Fast turnaround", fx: "Damaged aircraft are repaired the day they land"},
  {k: "route", tier: "minor", name: "Known routes", fx: "Every supply run brings 1 more supply"},
  {k: "ground", tier: "minor", name: "Learn the ground", fx: "Your garrisons win ground fights 15% more often"},
  {k: "patrol", tier: "minor", name: "Wider patrols", fx: "Drones and radar planes move 1 cell farther"},
  {k: "racks", tier: "minor", name: "Faster loading", fx: "1 more reload every day"},
  {k: "bda", tier: "minor", name: "Damage assessment", fx: "Your strikes and missiles hit 15% more often"},
  {k: "road", tier: "minor", name: "Ready convoys", fx: "Engineer teams move 1 cell farther"},
  {k: "share", tier: "minor", name: "Share the picture", fx: "The A2/A6 designates 3 targets a day, not 2"},
  {k: "fuel", tier: "minor", name: "Fuel planning", fx: "Every aircraft has 1 more fuel range"},
  {k: "stock", tier: "minor", name: "Extra supplies", fx: "+4 supply now", once: true, sup: 4},
  {k: "study", tier: "minor", name: "Research notes", fx: "+2 research points now", once: true, res: 2},
  {k: "jet", tier: "major", name: "Reinforcements", fx: "A free stealth multirole fighter lands at your Main Base now", once: true},
  {k: "surge", tier: "major", name: "Full recovery", fx: "Every fighter, SAM and bomber is reloaded and every damaged aircraft is repaired now", once: true},
  {k: "stock2", tier: "major", name: "Major resupply", fx: "+9 supply now", once: true, sup: 9},
  {k: "study2", tier: "major", name: "Breakthrough", fx: "+4 research points now", once: true, res: 4},
  {k: "news", tier: "major", name: "World opinion", fx: "+4 VP now", once: true, vp: 4}
];
var ADV_JET = {usa: "f35", china: "j35"};
function advOf(k) { return ADVS.filter(function (l) { return l.k === k; })[0] || null; }
function freshDp() { return {now: null, board: [], got: {}, wait: [], log: [], took: []}; }
function dpNow(st, side) { return (st.dp && st.dp[side]) || freshDp(); }
function learned(st, side, k) { return !!(st && st.dp && st.dp[side] && st.dp[side].got[k]); }
/* Why this decisive point can't be picked now, or "" if it can. */
function dpWhy(st, side, q) {
  var p = q && pointOf(q.k), D = dpNow(st, side);
  if (!p) return "Pick a decisive point.";
  if (D.board.indexOf(p.k) < 0) return p.name + " isn't on today's list.";
  if (p.k !== "take") return "";
  var isl = islandById(q.id);
  return !isl ? "Pick the island." : st.islands[isl.id].holder === side ? "You already hold " + isl.name + "." : "";
}
function dpName(q) { var i = q.k === "take" && islandById(q.id); return i ? "Take " + i.name : (pointOf(q.k) || {name: ""}).name; }
/* The point the staff works on: the one picked today, else the one already under way. */
function dpPlan(st, side, orders) {
  var o = orders && orders.dp, now = dpNow(st, side).now;
  if (!o || dpWhy(st, side, o) || (now && now.k === o.k && (now.id || null) === (o.id || null))) return now;
  var p = pointOf(o.k); return {k: p.k, id: o.id || null, name: dpName(o), tier: p.tier, from: st.turn, until: Math.min(st.turns, st.turn + p.days - 1), have: 0, n: p.n};
}
/* Today's list: three minor and up to three major points that can still be reached, dealt from the seed. Taking an
   island is always on it while there is one to take. */
function dpBoard(st, side) {
  var held = SC.islands.filter(function (i) { return st.islands[i.id].holder === side; }).length, last = dpNow(st, side).log.slice(-1)[0], left = st.turns - st.turn;
  var can = POINTS.filter(function (p) {
    if (p.min > left || (last && last.k === p.k && p.k !== "take")) return false;
    if (p.k === "take") return held < SC.islands.length;
    if (p.k === "hold2") return held < 2 && SC.islands.length > 1;
    return p.k !== "outpost" || Object.keys(st.bases).filter(function (k) { return st.bases[k].side === side && st.bases[k].kind !== "main" && !st.bases[k].out; }).length < OUTPOST_MAX;
  });
  var draw = function (tier, n) { var l = shuffled(can.filter(function (p) { return p.tier === tier; }), rngFor(st.seed, "dp:" + side + ":" + tier + ":" + st.turn));
    l.sort(function (a, b) { return (b.k === "take") - (a.k === "take"); }); return l.slice(0, n).map(function (p) { return p.k; }); };
  return draw("minor", 3).concat(draw("major", 3));
}
/* What one side did in a day, for the points to count. seen: the enemy units it has in sight as the day ends. */
function dpDay(st, side, ev, marks, seen) {
  var own = function (k, f) { return ev.filter(function (e) { return e.k === k && e.side === side && (!f || f(e)); }).length; }, by = function (e) { return e.unit ? unitById(st, e.unit) : null; };
  var foe = function (f) { return function (e) { var u = by(e); return !!u && u.side !== side && u.type !== "decoy" && f(u); }; }, fl = {};
  /* every shot, strike or missile of ours that hit an enemy unit of that kind (decoys don't count) */
  var hits = function (f) { return ev.filter(function (e) { var u = e.side === side && e.hit && e.target && unitById(st, e.target); return !!u && u.side !== side && u.type !== "decoy" && f(u); }); };
  ev.forEach(function (e) { var u = e.k === "move" && e.side === side && by(e); if (u && isAir(u)) fl[u.id] = 1; });
  return {jets: own("kill", foe(isAir)), airHits: hits(isAir).length, sams: hits(function (u) { return !!def(u).sam; }).length, hits: own("basehit") + own("basefall"), lifts: own("drop") + own("deliver"), fuel: own("refuel"),
    built: own("build", function (e) { return BLD[e.what] && e.what !== "ace"; }), outposts: own("build", function (e) { return e.what === "outpost"; }), flew: Object.keys(fl).length,
    lost: ev.some(function (e) { var u = (e.k === "kill" || e.k === "lost") && by(e); return !!u && u.side === side && u.type !== "decoy"; }), marked: ev.filter(function (e) { return e.side === side && e.hit && (e.target ? marks.indexOf(e.target) >= 0 : (e.k === "strike" || e.k === "salvo") && st.buildings.some(function (b) { return marks.indexOf(b.id) >= 0 && b.x === e.at[0] && b.y === e.at[1]; })); }).length, seen: seen,
    islands: SC.islands.filter(function (i) { return st.islands[i.id].holder === side; }).length, holds: function (id) { return !!st.islands[id] && st.islands[id].holder === side; }};
}
/* Takes one of the advantages waiting to be picked. It works at once. */
function takeAdv(st, side, k) {
  var D = st.dp && st.dp[side], w = D && D.wait[0], a = advOf(k); if (!w || !a || w.offer.indexOf(k) < 0 || st.over) return false;
  D.wait.shift();
  if (a.sup) st.supply[side] += a.sup;
  if (a.res) st.research[side] = (st.research[side] || 0) + a.res;
  if (a.vp) st.vp[side] += a.vp;
  if (k === "jet") { var mb = mainBase(st, side), nu = addUnit(st, side, ADV_JET[side], mb); nu.parked = true; }
  if (k === "surge") living(st, side).forEach(function (u) { var d = def(u); if (d.mag) u.ammo = magMax(st, u); if (d.salvos) u.salvos = d.salvos; if (isAir(u)) u.hp = d.hp; });
  if (!a.once) D.got[k] = st.turn;
  D.took.push({k: k, day: st.turn});
  return true;
}
/* The day is over: count the point under way, pay or close it, and deal tomorrow's list. */
function dpClose(st, side, x, log) {
  var D = st.dp[side], q = D.now, p = q && pointOf(q.k);
  if (p) {
    var c = p.count(x, q.id); q.have = p.how === "add" ? q.have + (+c || 0) : p.how === "row" ? (c ? q.have + 1 : 0) : +c || 0;
    var met = q.have >= q.n, shut = !met && st.turn >= q.until;
    if (met || shut) {
      D.now = null; D.log.push({k: q.k, name: q.name, tier: q.tier, day: st.turn, met: met});
      /* one reached on the last day has nothing left to use it on */
      if (met && st.turn < st.turns) { var rnd = rngFor(st.seed, "adv:" + side + ":" + st.turn);
        D.wait.push({tier: q.tier, name: q.name, offer: shuffled(ADVS.filter(function (a) { return a.tier === q.tier && !D.got[a.k]; }).map(function (a) { return a.k; }), rnd).slice(0, 3)}); }
      var at = q.k === "take" ? islandById(q.id).cells[0] : null, mb = at ? null : mainBase(st, side); if (!at && mb) at = [mb.x, mb.y];
      log({k: "dp", side: side, at: at ? at.slice() : null, met: met, text: SIDE_NAME[side] + " decisive point, " + q.name + ": " + (met ? "reached." : "not reached in time.")});
    }
  }
  D.board = st.turn < st.turns ? (function () { st.turn++; try { return dpBoard(st, side); } finally { st.turn--; } })() : [];
}
function marksFor(st, side) { return MARKS + (learned(st, side, "share") ? 1 : 0); }

/* ---------- checking orders ---------- */
/* orders = {units: {id: {to:[x,y], loadout:"aa"|"strike", strike:{x,y,target}, salvo:{x,y,target,n},
   fire:{x,y,target} (DF-26), mode:"sensors"|"stealth"|"scoot" (SAM posture), drop:true, deliver:true (a supply run), lift:unit id (airlift a SAM or engineer team), op:true (an engineer team starts an Outpost), fix:true (it repairs the base it stands on), looks:type (a decoy)}},
   sat:[x,y], sat2:[x,y] (Second look), mainEffort:focus key, meLock:true,
   buy:[{id, item, at, unit}] (A4/A7), approve:{buyId:true|false} (JFACC: true approved and locked, false denied), reload:[unit id] (A4/A7: fighters, SAMs, bombers),
   mark:[enemy unit or building id] (A2, up to marksFor), link:{s: sensor id, f: fighter id} (A2), dp:{k, id} (A5, the decisive point), adv:[key] (A5)}. A unit's loadout may also be "sead" (multirole), and task "sweep"|"hunt" (fighters).
   Returns {orders (only what is legal), errors: [text], spend: the supply it will cost, research: the research points}. */
function validate(st, side, orders) {
  orders = orders || {};
  var out = {units: {}, sat: null, mainEffort: null, posture: {}, buy: [], approve: {}}, errors = [];
  /* every use of supply needs the JFACC's approval (Captain Russell, 13 Dec 2026): buys by their id, the rest by spendKey */
  var okd = orders.approve || {}, needOk = function (key, cost, label, who) {
    if (cost > APPROVE && okd[key] === false) return false;   /* the JFACC denied it: dropped, no error */
    if (cost > APPROVE && !okd[key]) { errors.push(label + " (" + cost + " supply) needs the " + (who || "JFACC") + "'s approval."); return false; }
    if (cost > APPROVE) out.approve[key] = true; return true;
  }, actOk = function (key, label) {
    if (okd[key] === false) return false;
    if (!okd[key]) { errors.push(label + " needs the JFACC's approval."); return false; }
    out.approve[key] = true; return true;
  };
  var spend = 0, have = st.supply[side] || 0, rspend = 0, rhave = researchOf(st, side); var aceIsl = {}, opSites = [];
  Object.keys(orders.units || {}).forEach(function (id) {
    var o = orders.units[id] || {}, u = unitById(st, id);
    if (!u || !u.alive || u.side !== side) { errors.push("No unit " + id + " to order."); return; }
    var d = def(u), c = {}, name = u.label;
    if (o.to) {
      var ok = moveCells(st, u, orders, true).some(function (p) { return p[0] === o.to[0] && p[1] === o.to[1]; });
      var tkn = !ok && airTaken(st, u, orders, true)[key(o.to[0], o.to[1])];
      if (ok) c.to = [o.to[0], o.to[1]]; else if (tkn) errors.push(name + ": " + tkn.label + " already ends the day in that tile. One aircraft to an open tile."); else errors.push(name + ": can't reach " + o.to + ".");
    }
    if (o.loadout) { if (d.multirole && (o.loadout === "aa" || o.loadout === "strike" || o.loadout === "sead")) c.loadout = o.loadout; else errors.push(name + ": no loadout choice."); }
    if (o.task) { if (taskable(u) && TASKS[o.task]) c.task = o.task; else errors.push(name + ": no fighter task to set."); }
    /* what a decoy looks like to the enemy from today on (the A2 picks) */
    if (o.looks) { if (d.kind === "decoy" && ((SF.DECOY_LOOKS || {})[side] || []).indexOf(o.looks) >= 0) c.looks = o.looks; else errors.push(name + ": can't look like that."); }
    /* a tanker's refuel plan (Captain Russell, 21 Dec 2026): the aircraft it means to refuel today, served first */
    if (o.tank) {
      var cap = tankCap(st, side, u);
      if (!d.refuel || !Array.isArray(o.tank)) errors.push(name + ": only a tanker plans refuels.");
      else { var tk = o.tank.filter(function (id2, i) { var q = unitById(st, id2); return q && q.alive && q.side === side && isAir(q) && !def(q).refuel && o.tank.indexOf(id2) === i; });
        if (tk.length > cap) errors.push(name + ": refuels at most " + cap + " aircraft a day.");
        if (tk.length) c.tank = tk.slice(0, cap); }
    }
    var end = c.to || [u.x, u.y];
    function strikeOk(x, y) {
      if (noStrikeAt(st, x, y)) { errors.push(name + ": " + placeOf(x, y) + " is inside today's no-strike area (ROE inject)."); return false; }
      return true;
    }
    if (o.strike) {
      var lo = c.loadout || u.loadout;
      if (!d.strike || !isAir(u)) errors.push(name + ": can't strike.");
      else if (d.multirole && lo !== "strike") errors.push(name + ": needs the strike loadout to strike.");
      else if (!inBoard(o.strike.x, o.strike.y) || dist(end[0], end[1], o.strike.x, o.strike.y) > 1) errors.push(name + ": the target must be next to where it ends its move.");
      else if (strikeOk(o.strike.x, o.strike.y)) c.strike = {x: o.strike.x, y: o.strike.y, target: o.strike.target || null};
    }
    if (o.salvo) {
      if (!u.salvos) errors.push(name + ": no salvos aboard.");
      else if (!inBoard(o.salvo.x, o.salvo.y) || dist(end[0], end[1], o.salvo.x, o.salvo.y) > d.salvoRange) errors.push(name + ": that target is beyond " + d.salvoRange + " cells.");
      else if (strikeOk(o.salvo.x, o.salvo.y)) c.salvo = {x: o.salvo.x, y: o.salvo.y, target: o.salvo.target || null, n: Math.max(1, Math.min(u.salvos, o.salvo.n || 1))};
    }
    if (o.fire) {
      if (!d.missile) errors.push(name + ": can't fire missiles.");
      else if (u.ready && u.ready > st.turn) errors.push(name + ": reloading, ready on day " + u.ready + ".");
      else if (!inBoard(o.fire.x, o.fire.y) || dist(u.x, u.y, o.fire.x, o.fire.y) > d.missile.range) errors.push(name + ": that target is beyond " + d.missile.range + " cells.");
      else if (strikeOk(o.fire.x, o.fire.y)) c.fire = {x: o.fire.x, y: o.fire.y, target: o.fire.target || null};
    }
    if (o.mode && postureLocked(st, u)) { /* locked in today: it stays as it is */ }
    else if (o.mode) { if (d.sam && u.type !== "decoy" && SAM_MODES[o.mode]) c.mode = o.mode; else if (d.sam && (o.mode === "active" || o.mode === "silent")) c.mode = samMode({mode: o.mode}); else errors.push(name + ": no posture to set."); }
    var loads = 0, gAboard = d.carry ? garrisonsAboard(st, u) : 0, sAboard = d.carry ? aboardSam(st, u) : null;
    /* a load order (computer staffs; a person's screen locks it in at once) loads on this base before it flies */
    if (o.load && d.carry) {
      var lw = loadWhy(st, side, u, o.load);
      if (lw && !(u.loadDay === st.turn && sameLoad(o.load, aboardList(u)))) errors.push(name + ": " + lw);
      else if (!lw) { c.load = loadList(o.load); var lq = c.load.map(function (q) { return unitById(st, q); }).filter(Boolean);
        gAboard = lq.filter(function (q) { return q.type === "garrison"; }).length; sAboard = lq.filter(bigLoad)[0] || null; }
    }
    if (u.aboard && unitById(st, u.aboard) && unitById(st, u.aboard).alive) {
      if (o.to || o.fire || o.mode || o.ace || o.op || o.fix) errors.push(name + " is packed aboard " + unitById(st, u.aboard).label + ": it moves with it and can't act.");
      out.units[id] = {}; return;
    }
    if (o.drop) {
      if (!d.carry) errors.push(name + ": can't carry a garrison.");
      else if (!gAboard) errors.push(name + ": no garrison aboard. Buy one in Force Development, then load it on a base and lock it in.");
      else if (!islandAt(end[0], end[1])) errors.push(name + ": a garrison drops only on an island.");
      else if (!landingOk(end[0], end[1])) errors.push(name + ": airlift can't land in jungle; pick a beach cell.");
      else if (!landingOk(end[0], end[1], st)) errors.push(name + ": monsoon rains close " + islandAt(end[0], end[1]).name + " to airlift landings.");
      else { c.drop = true; loads++; }   /* the garrison was paid for when it was bought */
    }
    /* a supply run: the stores aboard come off at an Outpost or a held island */
    if (o.deliver) {
      if (!d.carry || !(u.stores || (c.load && c.load[0] === "supply"))) errors.push(name + ": no supplies aboard. Load them at your Main Base and lock them in.");
      else if (!deliverWorth(st, side, end[0], end[1])) errors.push(name + ": deliver supplies to an Outpost or an island your garrison holds.");
      else { c.deliver = true; loads++; }
    }
    /* ACE strip (USA, Captain Russell, 21 Dec 2026): a garrison that stays put on an island its side holds builds one */
    if (o.ace) {
      var ai = islandAt(u.x, u.y);
      if (u.type !== "garrison" || side !== "usa") errors.push(name + ": only a US garrison builds an ACE strip.");
      else if (c.to) errors.push(name + ": the garrison must stay put to build the ACE strip.");
      else if (!ai || islandOwner(st, ai) !== side) errors.push(name + ": your side must hold the island first.");
      else if (hasB(st, side, "ace", "isl:" + ai.id) || hasB(st, side, "airstrip", "isl:" + ai.id) || aceIsl[ai.id]) errors.push(name + ": " + ai.name + " already has a strip.");
      else if (needOk(spendKey("ace", id), BLD.ace.cost, name + ": the ACE strip")) { c.ace = true; aceIsl[ai.id] = true; spend += BLD.ace.cost; }
    }
    /* An engineer team that stays put starts an Outpost where it stands (Captain Russell, 24 Dec 2026) */
    if (o.op) {
      var ow = d.eng && !u.work ? outpostWhy(st, side, u.x, u.y, opSites, id) : "";
      if (!d.eng) errors.push(name + ": only an engineer team builds an Outpost.");
      else if (u.work) errors.push(name + ": already at work.");
      else if (c.to) errors.push(name + ": the team must stay put to build the Outpost.");
      else if (ow) errors.push(name + ": can't build an Outpost here. " + ow);
      else if (needOk(spendKey("op", id), outpostCost(st, side), name + ": the Outpost", "A4/A7")) { c.op = true; opSites.push([u.x, u.y]); spend += outpostCost(st, side); }
    }
    /* ...or repairs the base it stands on */
    if (o.fix) {
      var fw = d.eng && !u.work ? fixWhy(st, side, u, {units: out.units}) : "";
      if (!d.eng) errors.push(name + ": only an engineer team repairs a base.");
      else if (u.work) errors.push(name + ": already at work.");
      else if (c.to || c.op) errors.push(name + ": the team must stay put to repair the base.");
      else if (fw) errors.push(name + ": can't repair. " + fw);
      else if (needOk(spendKey("fix", id), fixCost(st, side), name + ": the repair")) { c.fix = true; spend += fixCost(st, side); }
    }
    /* airlift a SAM (Captain Russell, 21 Dec 2026): the airlifter starts the day on one of its bases in the SAM's cell
       and flies it to an island its side holds, in place of garrisons */
    if (o.lift) {
      var sam = unitById(st, o.lift), li = islandAt(end[0], end[1]);
      if (!d.carry) errors.push(name + ": can't carry it.");
      else if (!sam || !sAboard || sAboard.id !== sam.id) errors.push(name + ": load it first: on one of your bases, pick it as the cargo and lock it in.");
      else if (loads) errors.push(name + ": it has no room.");
      else if (!li) errors.push(name + ": fly " + sam.label + " to an island your side holds.");
      else if (!friendlyLand(st, side, end[0], end[1])) errors.push(name + ": your side must hold " + li.name + " first.");
      else if (!landingOk(end[0], end[1], st)) errors.push(name + ": airlift can't land there (jungle, high ground or monsoon).");
      else { c.lift = sam.id; loads++; }
    }
    if (damaged(u)) {
      if (o.strike || o.salvo || o.drop || o.lift || o.deliver || o.ace || o.load) errors.push(name + " is damaged: it can't strike or carry today.");
      c = u.parked ? {} : {to: rtbCell(st, u, orders)};
    }
    out.units[id] = c;
  });
  /* a SAM being airlifted doesn't move on its own; one airlifter per SAM */
  var liftedSam = {}, loadedSam = {};
  Object.keys(out.units).forEach(function (id) {
    var c = out.units[id]; if (!c.load) return;
    var bad = c.load.filter(function (q) { if (q === "supply") return false; var sc = out.units[q]; return loadedSam[q] || (sc && (sc.to || sc.fire || sc.ace || sc.op || sc.fix)); });
    if (bad.length) { errors.push(unitById(st, id).label + ": " + unitById(st, bad[0]).label + " can't be loaded and also move or act today."); delete c.load; delete c.lift; delete c.drop; return; }
    c.load.forEach(function (q) { if (q !== "supply") loadedSam[q] = true; });
  });
  Object.keys(out.units).forEach(function (id) {
    var c = out.units[id]; if (!c.lift) return;
    if (liftedSam[c.lift]) { errors.push(unitById(st, id).label + ": " + unitById(st, c.lift).label + " is already moving today."); delete c.lift; return; }
    liftedSam[c.lift] = true;
  });
  /* Reloads (A4/A7, Captain Russell, 21 and 24 Dec 2026): a reload fills a SAM or a fighter parked at a base or strip, or
     puts one salvo on a bomber parked there; the side gets reloadsFor(st, side) a day, loaded before anything moves */
  out.reload = [];
  var rmax = reloadsFor(st, side);
  (orders.reload || []).forEach(function (rid) {
    var why = out.reload.indexOf(rid) >= 0 ? "one reload per unit a day." : reloadWhy(st, side, unitById(st, rid));
    if (why) errors.push("Reload: " + why); else if (out.reload.length >= rmax) errors.push("Reload: " + rmax + " a day."); else out.reload.push(rid);
  });
  /* once every photo is taken there is nothing left to aim */
  if (!satUsed(st, side)) {
    var aims = satAims(orders);
    if (aims.length && !satTurn(st, side)) errors.push("Satellite: not overhead today.");
    else aims.forEach(function (q, i) {
      if (i && q.key === aims[0].key) return;
      if (!inBoard(q.at[0], q.at[1])) return errors.push("Satellite: aim it at a cell on the map.");
      if (satAims(out).length >= satLeft(st, side)) return;
      if (actOk(q.key, i ? "Second satellite photo" : "Satellite photo")) out[q.f] = [q.at[0], q.at[1]];
    });
  }
  if (orders.mainEffort) { if (FOCUS_KEYS.indexOf(orders.mainEffort) >= 0) out.mainEffort = orders.mainEffort; else errors.push("Main effort: pick one of the focus areas."); }
  /* A2 target designation (Captain Russell, 21 Dec 2026, gameplay review): up to MARKS enemy targets the side sees now */
  out.mark = [];
  if (orders.mark && orders.mark.length) {
    var mvis = visNow(st, side, orders);
    orders.mark.forEach(function (id) {
      if (out.mark.indexOf(id) >= 0) return;
      if (out.mark.length >= marksFor(st, side)) { errors.push("Designation: " + marksFor(st, side) + " targets a day."); return; }
      if (markable(st, side, id, orders, mvis)) out.mark.push(id); else errors.push("Designation: the A2 can only mark an enemy target your side sees now.");
    });
  }
  /* the A2/A6's datalink (Captain Russell, 24 Dec 2026): one sensor feeds one fighter, which shoots 1 cell farther at
     anything that sensor sees */
  out.link = null;
  if (orders.link && (orders.link.s || orders.link.f)) {
    var ls = unitById(st, orders.link.s), lf = unitById(st, orders.link.f);
    if (!linkSensor(st, side, ls) || !linkFighter(st, side, lf)) errors.push("Datalink: link one of your drones or radar planes to one of your fighters.");
    else out.link = {s: ls.id, f: lf.id};
  }
  /* the A5/A9's decisive point for the staff to work on from today */
  out.dp = null;
  if (orders.dp && orders.dp.k) {
    var gw = dpWhy(st, side, orders.dp); if (gw) errors.push("Decisive point: " + gw); else out.dp = {k: orders.dp.k, id: orders.dp.k === "take" ? String(orders.dp.id) : null};
  }
  /* the advantage picked (a screen takes it at once; a computer staff's is taken as the day resolves) */
  out.adv = (orders.adv || []).filter(function (k) { var w = dpNow(st, side).wait[0]; return !!w && w.offer.indexOf(k) >= 0; });
  /* no base posture since 19 Dec 2026 (Captain Russell): every base stays ready */
  /* the buy list, in order: each entry must be legal, approved if it is over APPROVE, and affordable */
  var approve = okd, seen = {}, surged = {};
  allBuys(orders).forEach(function (q) {
    var b = q.b || {}, info = buyInfo(st, side, b), label = info ? info.name : "That item";
    if (!info || !b.id || seen[b.id]) { errors.push("Buy list: " + label + " isn't something you can buy."); return; }
    seen[b.id] = true;
    if (info.cost > APPROVE && approve[b.id] === false) return;   /* denied by its approver: dropped, no error */
    if (!unlocked(st, side, b.item)) { errors.push("Buy list: " + label + " needs a " + BLD[needsOf(b.item)].name + " first."); return; }
    var e = {id: String(b.id), item: b.item};
    if (info.kind === "unit") {
      var ud = UNITS[info.k];
      if ((ud.side !== side && ud.side !== "both") || ud.kind === "space") { errors.push("Buy list: " + label + " isn't yours to buy."); return; }
      var base = st.bases[b.at] || null;
      if (!base || base.side !== side) { errors.push("Buy list: " + label + " must arrive at one of your bases."); return; }
      if (arrivalsFor(st, side, info.k).indexOf(base.id) < 0) { errors.push("Buy list: " + label + " arrives at a base with a " + BLD[ud.needs].name + "."); return; }
      e.at = base.id;
    }
    if (info.kind === "bld") {
      var bd = BLD[info.k];
      if (bd.where === "airlift" || (bd.side && bd.side !== side)) { errors.push("Buy list: " + label + " isn't yours to buy."); return; }
      if (bd.where === "team") { errors.push("Buy list: an engineer team builds an Outpost."); return; }
      if (!placesFor(st, side, info.k).some(function (q) { return q.place === b.at; })) { errors.push("Buy list: " + label + " can't go there."); return; }
      if (buildings(st, side, info.k, b.at).length || out.buy.some(function (q) { return q.item === b.item && q.at === b.at; })) { errors.push("Buy list: there is already a " + label + " at " + placeName(st, b.at) + "."); return; }
      e.at = b.at;
    }
    if (info.kind === "upg") {
      var U2 = st.upgrades[side];
      if (U2.done[info.k]) { errors.push("Buy list: you already have " + label + "."); return; }
      /* no limit per directorate: a seat may buy several upgrades the same day (Captain Russell, 13 Dec 2026) */
      if (doingOf(U2).some(function (d) { return d.k === info.k; }) || out.buy.some(function (q) { return q.item === b.item; })) { errors.push("Buy list: " + label + " is already on its way."); return; }
    }
    if (info.kind === "item" && info.k === "surge") {
      var su = unitById(st, b.unit);
      if (!su || !su.alive || su.side !== side || !isAir(su) || su.rest === st.turn || surged[su.id]) { errors.push("Buy list: pick an aircraft that can fly today for the surge sortie."); return; }
      surged[su.id] = true; e.unit = su.id;
    }
    if (info.cost > APPROVE && !approve[e.id]) { errors.push("Buy list: " + label + " (" + info.cost + (info.res ? " RP" : "") + ") needs the " + (approverOf(b.item) === "A5" ? "A5/A9" : approverOf(b.item)) + "'s approval."); return; }
    if (info.res) {
      if (rspend + info.cost > rhave) { errors.push("Buy list: not enough research points for " + label + " (" + info.cost + " RP); " + Math.max(0, rhave - rspend) + " left."); return; }
      rspend += info.cost; e.res = true;
    } else {
      if (spend + info.cost > have) { errors.push("Buy list: not enough supply for " + label + " (" + info.cost + "); " + Math.max(0, have - spend) + " left."); return; }
      spend += info.cost;
    }
    e.cost = info.cost;
    if (info.cost > APPROVE) out.approve[e.id] = true;
    out.buy.push(e);
  });
  if (spend > have) errors.push("Supply: these orders spend " + spend + " but you have " + have + ".");
  return {orders: out, errors: errors, spend: spend, research: rspend};
}

/* ---------- resolving a day ---------- */
var AIR_PRIORITY = ["Bomber", "Early warning", "Tanker", "Stealth multirole", "Airlift", "Air superiority", "Drone wingman", "ISR drone"];
var SAM_PRIORITY = ["Bomber", "Stealth multirole", "Early warning", "Tanker", "Airlift", "Air superiority", "Drone wingman", "ISR drone"];
function rank(list, u) { var i = list.indexOf(def(u).role); return i < 0 ? 99 : i; }

/* The A5/A9's measures of effectiveness (Captain Russell, 18 Dec 2026), recorded for each side at the end of every
   day: points, islands held, own aircraft flying, own units (and aircraft) lost and enemy units destroyed so far, supply on hand.
   Wave 18 (20 Dec 2026, the Analysis Window): more per day, fields only added, all from what the side itself knows:
   rp research on hand, inc / rinc tomorrow's supply and research income, me the main effort used, units / lostBy /
   killsBy counts by unit type (own alive, own lost, enemy destroyed), bld / bldBy own buildings, bldLost own buildings
   lost, bldKills enemy buildings destroyed, upg upgrades done, hold island id -> holder, seen / seenBy the enemy units
   in sight at day end (as the side sees them: an unexposed decoy counts as what it imitates). ctx = {vis, me}. */
function moeOf(st, s, ctx) {
  var o = OTHER[s], real = function (u) { return u.type !== "decoy"; }, cx = ctx || {};
  var tally = function (list, f) { var t = {}; list.forEach(function (u) { var k = f ? f(u) : u.type; t[k] = (t[k] || 0) + 1; }); return t; };
  var mine = st.units.filter(function (u) { return u.side === s && real(u); }), theirs = st.units.filter(function (u) { return u.side === o && real(u); });
  var bl = (st.buildings || []), hold = {};
  SC.islands.forEach(function (i) { hold[i.id] = st.islands[i.id].holder || null; });
  var seenU = cx.vis ? st.units.filter(function (u) { return u.side === o && u.alive && cx.vis.units[u.id] && !(u.type === "decoy" && exposed(st, s, u)); }) : [];
  return {d: st.turn, vp: st.vp[s], evp: st.vp[o], isl: SC.islands.filter(function (i) { return st.islands[i.id].holder === s; }).length,
    air: mine.filter(function (u) { return u.alive && isAir(u); }).length,
    lost: mine.filter(function (u) { return !u.alive; }).length,
    airLost: mine.filter(function (u) { return !u.alive && isAir(u); }).length,
    kills: theirs.filter(function (u) { return !u.alive; }).length, sup: st.supply[s],
    airKills: theirs.filter(function (u) { return !u.alive && isAir(u); }).length,
    rp: researchOf(st, s), inc: incomeFor(st, s).total, rinc: researchFor(st, s).total, me: cx.me || null,
    units: tally(mine.filter(function (u) { return u.alive; })), lostBy: tally(mine.filter(function (u) { return !u.alive; })),
    killsBy: tally(theirs.filter(function (u) { return !u.alive; })),
    bld: bl.filter(function (b) { return b.side === s && b.alive; }).length, bldBy: tally(bl.filter(function (b) { return b.side === s && b.alive; }), function (b) { return b.kind; }),
    bldLost: bl.filter(function (b) { return b.side === s && !b.alive; }).length, bldKills: bl.filter(function (b) { return b.side === o && !b.alive; }).length,
    upg: Object.keys((st.upgrades && st.upgrades[s] && st.upgrades[s].done) || {}).length,
    hold: hold, seen: seenU.length, seenBy: tally(seenU, function (u) { return shownType(st, s, u); })};
}
function resolve(prev, rawOrders) {
  if (prev.over) throw new Error("The game is over.");
  var st = clone(prev), rnd = rngFor(st.seed, st.turn), ev = [];
  if (!st.research) st.research = {usa: 0, china: 0};
  st.basesSet = {usa: true, china: true};   /* day 1 has begun: every base is where it will stay */
  var O = {}, errors = {};
  SIDES.forEach(function (s) { var v = validate(prev, s, (rawOrders || {})[s]); O[s] = v.orders; errors[s] = v.errors; });
  function log(e) { e.turn = st.turn; ev.push(e); }
  /* a Logistics, Research or Show of force main effort not paid when it was locked in (computer staffs) pays now, before any spend */
  SIDES.forEach(function (s) { if (!payFocus(st, s, O[s].mainEffort)) return;
    if (O[s].mainEffort === "show") log({k: "vp", side: s, vp: SCORE.show, text: SIDE_NAME[s] + " main effort Show of force: +" + SCORE.show + " VP."});
    else log({k: "income", side: s, quiet: true, text: SIDE_NAME[s] + " main effort " + (O[s].mainEffort === "logistics" ? "Logistics: +4 supply" : "Research: +2 research points") + "."}); });
  if (!st.moe) st.moe = {usa: [], china: []};
  function roll(pct) { var r = Math.floor(rnd() * 100) + 1; return {roll: r, hit: r <= pct}; }
  function byIdF(p, q) { return p.id < q.id ? -1 : 1; }
  var dmg = {};   /* damage taken this step, applied together */
  /* a SAM shot uses a missile and marks the battery as having fired today (a Stealth one is then seen; a Hit and Run one moves) */
  var scoots = {}, sawAt = {};   /* sawAt: where a Hit and Run SAM stood when the enemy last saw it */
  function samFired(q) {
    q.ammo = magOf(q) - 1; q.shot = st.turn;
    if (samMode(q) === "scoot") scoots[q.id] = true;
    if (q.ammo === 0) log({k: "info", side: q.side, at: [q.x, q.y], quiet: true, text: SIDE_NAME[q.side] + " " + q.label + " is out of missiles until the A4/A7 reloads it."});
  }
  /* Hit and Run: each SAM that fired moves to a next cell of its side's land, picked by the seeded roll,
     away from where it fired. */
  function scootAll() {
    Object.keys(scoots).sort().forEach(function (id) {
      var q = unitById(st, id); delete scoots[id];
      if (!q || !q.alive) return;
      var opts = hexNeighbors(q.x, q.y).filter(function (c) { return inBoard(c[0], c[1]) && friendlyLand(st, q.side, c[0], c[1]); });
      if (!opts.length) { log({k: "info", side: q.side, at: [q.x, q.y], quiet: true, text: SIDE_NAME[q.side] + " " + q.label + " has no land next to it to move to."}); return; }
      var to = opts[Math.floor(rnd() * opts.length)], from = [q.x, q.y];
      if (!sawAt[q.id]) sawAt[q.id] = from;
      q.x = to[0]; q.y = to[1];
      log({k: "move", side: q.side, unit: q.id, from: from, at: [q.x, q.y], scoot: true, text: SIDE_NAME[q.side] + " " + q.label + " fires and moves (Hit and Run) to " + placeOf(q.x, q.y) + "."});
    });
  }
  function kill(u, by, how) {
    if (!u.alive) return;
    u.alive = false; u.hp = 0;
    var d = def(u);
    if (d.carry) st.units.forEach(function (q) { if (q.alive && q.aboard === u.id) kill(q, by, "lost aboard " + u.label); });
    if (u.type === "decoy") { u.exposed = true; log({k: "kill", side: by || u.side, at: [u.x, u.y], unit: u.id, text: SIDE_NAME[u.side] + " " + u.fake + " was a decoy" + (how ? " (" + how + ")" : "") + ". No points."}); return; }
    if (by) { var pts = killPts(u.type); st.vp[by] += pts;
      log({k: "kill", side: by, at: [u.x, u.y], unit: u.id, text: SIDE_NAME[u.side] + " " + u.label + " destroyed" + (how ? " (" + how + ")" : "") + ". " + SIDE_NAME[by] + " +" + pts + " VP.", vp: pts}); }
  }
  function hurt(u, n, by, how) {
    if (!u.alive || n <= 0) return;
    u.hp -= n; if (u.hp <= 0) { kill(u, by, how); return; }
    if (isAir(u)) log({k: "damaged", side: u.side, at: [u.x, u.y], unit: u.id, both: true, text: SIDE_NAME[u.side] + " " + u.label + " is damaged (" + how + ") and heads home for repair."});
  }

  /* an advantage picked but not taken yet (computer staffs) works from now, and today's decisive point is under way */
  st.dp = st.dp || {usa: freshDp(), china: freshDp()};
  SIDES.forEach(function (s) { O[s].adv.forEach(function (k) { takeAdv(st, s, k); }); if (O[s].dp) st.dp[s].now = dpPlan(st, s, O[s]); });
  /* The satellite photo is taken before anything moves (it is normally taken already, when the A2/A6 aimed it) */
  SIDES.forEach(function (s) { satAims(O[s]).forEach(function (q) { if (!satUsed(st, s)) satShot(st, s, q.at); }); });

  /* 0. Purchases are paid now; an upgrade starts; everything else arrives at the end of the turn */
  var surge = {};
  SIDES.forEach(function (s) {
    O[s].buy.forEach(function (b) {
      var info = buyInfo(st, s, b);
      if (info.res) st.research[s] -= b.cost; else st.supply[s] -= b.cost;
      log({k: "buy", side: s, quiet: true, text: SIDE_NAME[s] + " buys " + info.name + (b.at ? " (" + placeName(st, b.at) + ")" : "") + ": -" + b.cost + (info.res ? " research points." : " supply.")});
      /* the USA's upgrades work the day they are bought (its side difference since 14 Dec 2026); China's the next day */
      if (info.kind === "upg" && s === "usa") { st.upgrades[s].done[info.k] = true; log({k: "upgrade", side: s, what: info.k, text: SIDE_NAME[s] + " upgrade ready today: " + UPG[info.k].name + "."}); }
      else if (info.kind === "upg") st.upgrades[s].doing = doingOf(st.upgrades[s]).concat([{k: info.k, ready: st.turn + 1}]);
      if (info.kind === "item" && info.k === "surge") surge[b.unit] = true;
    });
  });

  /* the A4/A7's reloads for the day, loaded before anything takes off */
  SIDES.forEach(function (s) { (O[s].reload || []).forEach(function (rid) {
    var r = unitById(st, rid), rd = r && def(r); if (!r || !r.alive) return;
    if (rd.mag) { r.ammo = magMax(st, r); log({k: "info", side: s, at: [r.x, r.y], quiet: true, text: SIDE_NAME[s] + " " + r.label + " reloaded: " + r.ammo + " missiles."}); }
    else if (r.salvos < rd.salvos) { r.salvos++; log({k: "info", side: s, at: [r.x, r.y], quiet: true, text: SIDE_NAME[s] + " " + r.label + " reloaded 1 salvo."}); }
  }); });

  /* 1. Posture, SAM modes and loadouts take effect */
  SIDES.forEach(function (s) {
    Object.keys(O[s].posture).forEach(function (bid) { st.bases[bid].posture = O[s].posture[bid]; });
    Object.keys(O[s].units).forEach(function (id) {
      var u = unitById(st, id), o = O[s].units[id];
      if (o.mode) u.mode = o.mode;
      if (o.loadout) u.loadout = o.loadout;
      if (o.task) u.task = o.task;
      if (o.looks && o.looks !== u.looks) dress(st, u, o.looks);
      if (o.load) lockCargo(st, s, id, o.load);   /* a load order not yet locked in loads before the move */
    });
  });
  /* SAMs a SEAD missile silences today */
  var offline = {};

  /* 2. Movement, all at once */
  var dest = {}, path = {}, startParked = {}, longLeg = {};
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) { var o = O[s].units[id], u = unitById(st, id); if (!o.to) return; dest[id] = o.to;
      if (dist(u.x, u.y, o.to[0], o.to[1]) > moveAllowance(st, u, O[s])) { var tk = tankerFor(st, u, O[s]); if (tk) longLeg[id] = tk.tanker.id; } });
  });
  st.units.forEach(function (u) {
    if (!u.alive || !isAir(u)) return;
    if (u.parked) startParked[u.id] = true;
    if (damaged(u) && !u.parked) { dest[u.id] = rtbCell(st, u, O[u.side]); log({k: "info", side: u.side, at: [u.x, u.y], quiet: true, text: SIDE_NAME[u.side] + " " + u.label + " is damaged and flies home."}); }
  });
  st.units.forEach(function (u) {
    var to = dest[u.id]; if (!to || !u.alive) return;
    var from = [u.x, u.y];
    if (to[0] === u.x && to[1] === u.y) return;
    path[u.id] = hexLine(u.x, u.y, to[0], to[1]);
    u.x = to[0]; u.y = to[1];
    if (isAir(u)) u.parked = !!fieldAt(st, u.side, u.x, u.y);
    log({k: "move", side: u.side, unit: u.id, from: from, at: [u.x, u.y], quiet: true, text: SIDE_NAME[u.side] + " " + u.label + " moves to " + placeOf(u.x, u.y) + "."});
  });
  /* packed SAMs ride with their airlifter; a deliver order unpacks it where the airlifter ends */
  st.units.forEach(function (q) { var a = q.alive && q.aboard && unitById(st, q.aboard); if (!a || !a.alive) return;
    var from = [q.x, q.y]; q.x = a.x; q.y = a.y;
    if (from[0] !== q.x || from[1] !== q.y) log({k: "move", side: q.side, unit: q.id, carrier: a.id, from: from, at: [q.x, q.y], quiet: true, text: SIDE_NAME[q.side] + " " + a.label + " carries " + q.label + " to " + placeOf(q.x, q.y) + "."}); });
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id), q = o.lift && unitById(st, o.lift); if (!q || !a.alive || !q.alive || q.aboard !== a.id) return;
      unload(st, a, q);
      log({k: "move", land: true, carrier: a.id, side: s, unit: q.id, from: [q.x, q.y], at: [q.x, q.y], text: SIDE_NAME[s] + " " + a.label + " lands " + q.label + " on " + placeOf(q.x, q.y) + "."});
    });
  });
  /* CCA wingmen: a CCA that ends its move in the same cell as one of its side's airborne fighters flies as that
     fighter's wingman today (no escort order since 14 Dec 2026, Captain Russell) */
  var wing = {}, byId = function (p, q) { return p.id < q.id ? -1 : 1; };
  SIDES.forEach(function (s) {
    living(st, s).filter(function (c) { return def(c).wingman && airborne(c); }).sort(byId).forEach(function (c) {
      var lead = living(st, s).filter(function (l) { return l.id !== c.id && airborne(l) && def(l).aa && !def(l).wingman && l.x === c.x && l.y === c.y && !wing[l.id]; }).sort(byId)[0];
      if (lead) { wing[lead.id] = c.id; log({k: "info", side: s, at: [c.x, c.y], quiet: true, text: SIDE_NAME[s] + " " + c.label + " flies as " + lead.label + "'s wingman."}); }
    });
  });
  function wingOf(u) { var w = wing[u.id] && unitById(st, wing[u.id]); return w && w.alive ? w : null; }
  /* a hit meant for a fighter with a wingman hits the wingman first */
  function hurtAir(t, n, by, how) {
    var w = wingOf(t);
    if (w && n > 0) { log({k: "info", side: t.side, at: [t.x, t.y], text: SIDE_NAME[t.side] + " " + w.label + " takes the hit meant for " + t.label + "."}); hurt(w, 1, by, how); n--; }
    hurt(t, n, by, how);
  }

  /* A comms outage cuts the side's main effort for the turn (the US keeps it: mission command). */
  var ME = {usa: O.usa.mainEffort, china: active(st, "comms", "china").length ? null : O.china.mainEffort};
  SIDES.forEach(function (s) { var f = focusOf(ME[s]); if (f) log({k: "info", side: s, quiet: true, text: SIDE_NAME[s] + " main effort: " + f.name + "."}); });

  /* 3. Sensors after the move (each side's satellite photo counts today) */
  var vis = {}; FOCUS_NOW = ME;
  st.meVis = {turn: st.turn, usa: ME.usa === "isr", china: ME.china === "isr"};
  SIDES.forEach(function (s) {
    satShots(satTaken(st, s)).forEach(function (took) { log({k: "sat", side: s, area: took.area, text: SIDE_NAME[s] + " satellite photographed " + zoneCells(took.area).length + " cells around " + placeOf(took.at[0], took.at[1]) + " earlier in the day."}); });
    vis[s] = visibility(st, s, null);
  });
  FOCUS_NOW = null;

  /* what each side's A2 designated: first in line for fighters, SAMs, SEAD, strikes and missiles */
  var marks = {usa: O.usa.mark || [], china: O.china.mark || []};
  function marked(side, id) { return !!id && marks[side].indexOf(id) >= 0; }

  /* 4. Air combat: every armed fighter shoots once (twice on a surge); one shot down today still fires. With the Scramble perk (
     Captain Russell, 22 Dec 2026) a fighter parked at one of its bases also shoots, at enemy aircraft within 2 cells. */
  var shots = [], SCRAMBLE = 2;
  function scrambles(a) {
    var d = def(a), b = a.x != null && baseAt(st, a.x, a.y);
    return hasPerk(st, a.side, "defend") && a.alive && isAir(a) && a.parked && !!d.aa && !d.wingman && !damaged(a) && magOf(a) !== 0 && (!d.multirole || (a.loadout || "aa") === "aa") &&
      !!b && b.side === a.side && b.runway === "open";
  }
  var linkOf = {};
  SIDES.forEach(function (s) { var l = O[s].link, q = l && unitById(st, l.s); if (!q || !q.alive) return;
    linkOf[s] = {s: l.s, f: l.f, eye: sensorOf(st, q, ME[s] === "isr" ? 2 : 0)}; });
  st.units.forEach(function (a) {
    var scr = scrambles(a);
    if ((!shootsAir(a) && !scr) || a.rest === st.turn) return;
    var them = OTHER[a.side], rg = scr ? Math.max(SCRAMBLE, aaRangeOf(st, a)) : aaRangeOf(st, a);
    var eye = linkOf[a.side] && linkOf[a.side].f === a.id ? linkOf[a.side].eye : null;
    var inRange = st.units.filter(function (t) {
      if (t.side !== them || !airborne(t) || !vis[a.side].units[t.id]) return false;
      var far = dist(a.x, a.y, t.x, t.y) - rg;
      return far <= 0 || (far <= LINK_REACH && !!eye && sees(eye, t));
    });
    if (!inRange.length) return;
    var fighters = inRange.filter(shootsAir), others = inRange.filter(function (t) { return !shootsAir(t); });
    /* Sweep (the default): escorts screen, fight the fighters first. Hunt: go for the support aircraft first. */
    var hunt = taskOf(a) === "hunt" && others.length > 0, past = hunt && fighters.length > 0;
    var sh = {a: a, rg: rg, link: eye ? linkOf[a.side].s : null, scr: scr, past: past, near: fighters.length > 0, pools: [inRange.filter(function (t) { return marked(a.side, t.id); })].concat(hunt ? [others, fighters] : [fighters, others]), wing: !!wingOf(a)};
    shots.push(sh); if (surge[a.id] && magOf(a) !== 1) shots.push(sh);
  });
  /* Focus fire (Captain Russell, 24 Dec 2026: put the shots on one aircraft and kill it, don't wound several). A side's
     fighters work as one: they pick the enemy aircraft they have the best chance to shoot down with everyone in range
     (weighed by what it costs), and keep firing at it until it is down. Whoever still has a shot then goes for the next one.
     What the A2 designated comes before Sweep and Hunt (Captain Russell, the same day). */
  var hitBy = {}, fired = {};
  function hitsLeft(t) { return t.hp + (wingOf(t) ? 1 : 0) - (dmg[t.id] || 0); }
  function poolOf(sh) { for (var i = 0; i < sh.pools.length; i++) { var p = sh.pools[i].filter(function (t) { return hitsLeft(t) > 0; }); if (p.length) return p; } return []; }
  function aaPct(sh, t) { return odds(st, sh.a, t, "aa", {mainEffort: ME[sh.a.side], wing: sh.wing, hunt: !shootsAir(t) && (sh.past || (sh.near && marked(sh.a.side, t.id)))}).pct; }
  /* the chance that at least n of these shots hit */
  function chanceOf(pcts, n) {
    var d = [1];
    pcts.forEach(function (p) { var q = p / 100, e = []; for (var i = 0; i <= d.length; i++) e[i] = (d[i] || 0) * (1 - q) + (d[i - 1] || 0) * q; d = e; });
    return d.slice(n).reduce(function (x, y) { return x + y; }, 0);
  }
  function pickFocus(mine) {
    var c = {};
    mine.forEach(function (sh) { poolOf(sh).forEach(function (t) { var o = c[t.id] || (c[t.id] = {t: t, pcts: [], air: !shootsAir(t)}); o.pcts.push(aaPct(sh, t)); }); });
    return Object.keys(c).map(function (id) { var o = c[id]; o.left = hitsLeft(o.t); o.down = Math.round(1000 * chanceOf(o.pcts, o.left) * (def(o.t).cost || 1)); return o; }).sort(function (p, q) {
      return (q.down - p.down) || (p.left - q.left) || (q.pcts.length - p.pcts.length) || (p.air && q.air ? rank(AIR_PRIORITY, p.t) - rank(AIR_PRIORITY, q.t) : (def(q.t).aa || 0) - (def(p.t).aa || 0)) || (p.t.id < q.t.id ? -1 : 1);
    })[0];
  }
  function fireAt(sh, t) {
    var a = sh.a, pct = aaPct(sh, t), r = roll(pct), viaLink = sh.link && dist(a.x, a.y, t.x, t.y) > sh.rg;
    fired[a.id] = (fired[a.id] || 0) + 1;
    log({k: "shot", side: a.side, from: [a.x, a.y], at: [t.x, t.y], unit: a.id, target: t.id, pct: pct, roll: r.roll, hit: r.hit, cap: sh.scr || undefined, hunt: taskOf(a) === "hunt" || undefined, link: viaLink ? sh.link : undefined,
      text: SIDE_NAME[a.side] + " " + a.label + (sh.scr ? " scrambles and" : taskOf(a) === "hunt" ? " (Hunt)" : "") + " fires at " + t.label + " (" + pct + "%" + (viaLink ? ", through the datalink" : "") + "): " + (r.hit ? "hit." : "miss.")});
    if (r.hit) { dmg[t.id] = (dmg[t.id] || 0) + 1; (hitBy[t.id] = hitBy[t.id] || []).push(a); }
  }
  SIDES.forEach(function (s) {
    var mine = shots.filter(function (sh) { return sh.a.side === s; }), f;
    while (mine.length && (f = pickFocus(mine))) {
      var t = f.t, on = mine.filter(function (sh) { return poolOf(sh).indexOf(t) >= 0; });
      /* the shooters with the fewest other targets fire first, so the ones left over can still reach another */
      on.sort(function (p, q) { return (poolOf(p).length - poolOf(q).length) || (aaPct(q, t) - aaPct(p, t)) || (p.a.id < q.a.id ? -1 : p.a.id > q.a.id ? 1 : 0); });
      while (on.length && hitsLeft(t) > 0) { var sh = on.shift(); mine.splice(mine.indexOf(sh), 1); fireAt(sh, t); }
    }
  });
  /* the missiles come off the jets once every shot is fired, so both sides' fighters shoot as they flew in */
  Object.keys(fired).sort().forEach(function (id) {
    var a = unitById(st, id); if (magOf(a) == null) return;
    a.ammo = Math.max(0, magOf(a) - fired[id]);
    if (!a.ammo) log({k: "info", side: a.side, at: [a.x, a.y], quiet: true, text: SIDE_NAME[a.side] + " " + a.label + " is out of missiles until it lands and the A4/A7 reloads it."});
  });
  var newAces = {};
  Object.keys(dmg).forEach(function (id) {
    var t = unitById(st, id), w = wingOf(t); hurtAir(t, dmg[id], OTHER[t.side], "air-to-air");
    if (!t.alive || (w && !w.alive)) hitBy[id].forEach(function (a) { newAces[a.id] = a; });
  });
  /* Aces (a perk, Captain Russell, 22 Dec 2026): a fighter that shoots one down hits more often from now on */
  Object.keys(newAces).sort().forEach(function (id) { var a = newAces[id];
    if (!hasPerk(st, a.side, "air") || a.ace || !a.alive) return;
    a.ace = true; log({k: "ace", side: a.side, at: [a.x, a.y], unit: a.id, text: SIDE_NAME[a.side] + " " + a.label + " is an ace: its hit chance is 15% higher from now on."}); });
  dmg = {};

  /* 4b. SEAD (Captain Russell, 21 Dec 2026, gameplay review): a multirole jet on its SEAD loadout fires one
     anti-radiation missile at an enemy SAM its side sees within SEAD_RANGE of where it ends the day (an A2 designated
     SAM first, then one not already offline, then the nearest). A hit silences the SAM for the day: no shots at
     aircraft and no intercepts. A Stealth SAM that hasn't fired can't be seen, so it can't be targeted. */
  /* the strike rules hold for SEAD too: nothing in a no-strike area, a city or a shipping lane */
  function seadOk(side, x, y) {
    return !noStrikeAt(st, x, y) && !cityAt(x, y) &&
      !st.shipping.some(function (c) { return c[0] === x && c[1] === y; });
  }
  st.units.filter(function (a) { return def(a).multirole && a.loadout === "sead" && airborne(a); }).sort(byIdF).forEach(function (a) {
    if (damaged(a) || a.rest === st.turn) return;
    var them = OTHER[a.side];
    var cand = st.units.filter(function (t) {
      return t.alive && t.side === them && vis[a.side].units[t.id] && UNITS[shownType(st, a.side, t)].sam && dist(a.x, a.y, t.x, t.y) <= SEAD_RANGE && seadOk(a.side, t.x, t.y);
    }).sort(function (p, q) {
      return ((marked(a.side, q.id) ? 1 : 0) - (marked(a.side, p.id) ? 1 : 0)) || ((offline[p.id] ? 1 : 0) - (offline[q.id] ? 1 : 0)) ||
        (dist(a.x, a.y, p.x, p.y) - dist(a.x, a.y, q.x, q.y)) || (p.id < q.id ? -1 : 1);
    });
    var t = cand[0];
    if (!t) { log({k: "info", side: a.side, at: [a.x, a.y], quiet: true, text: SIDE_NAME[a.side] + " " + a.label + " found no enemy SAM radar within " + SEAD_RANGE + " cells for its anti-radiation missile."}); return; }
    var so = odds(st, a, t, "sead", {marked: marked(a.side, t.id)}), sr = roll(so.pct), tl = shownLabel(st, a.side, t);
    log({k: "sead", side: a.side, from: [a.x, a.y], at: [t.x, t.y], unit: a.id, target: t.id, pct: so.pct, roll: sr.roll, hit: sr.hit,
      text: SIDE_NAME[a.side] + " " + a.label + " fires an anti-radiation missile at " + tl + " (" + so.pct + "%): " + (sr.hit ? (t.type === "decoy" ? "hit." : "hit, its radar is silenced for the day.") : "miss.")});
    if (!sr.hit) return;
    if (t.type === "decoy") { kill(t, a.side, "anti-radiation missile"); return; }
    offline[t.id] = true;
  });

  /* 5. SAMs fire at aircraft. China's integrated air defense lets a SAM fire at anything its side sees;
     a US SAM fires only at aircraft its own radar sees.
     Run the gauntlet (Captain Russell, 21 Dec 2026, gameplay review): after that, a SAM also takes one shot at each
     enemy aircraft its own radar saw fly through its reach today (any cell of the flight after the start), as long
     as it has missiles left. */
  function radarSees(own, t) {   /* sea fog: a radar inside sees nothing past its own cell, and nothing else sees in */
    if (inEffect(st, "seafog", own.x, own.y) || inEffect(st, "seafog", t.x, t.y)) return own.x === t.x && own.y === t.y;
    return sees(own, t);
  }
  function passCell(s, own, rg, t) {
    var p = path[t.id]; if (!p) return null;
    for (var i = 1; i < p.length; i++) {
      var c = p[i]; if (dist(s.x, s.y, c[0], c[1]) > rg) continue;
      if (radarSees(own, {type: t.type, side: t.side, alive: true, parked: false, x: c[0], y: c[1]})) return c;
    }
    return null;
  }
  st.units.forEach(function (s) {
    var d = def(s);
    if (!s.alive || !d.sam || s.aboard || magOf(s) <= 0 || offline[s.id]) return;
    var them = OTHER[s.side], rg = samRangeOf(st, s), own = {x: s.x, y: s.y, see: Math.max(d.see + (samMode(s) === "sensors" ? 1 : 0), rg), seeStealth: d.seeStealth || 1};
    var tgts = st.units.filter(function (t) {
      if (t.side !== them || !airborne(t) || dist(s.x, s.y, t.x, t.y) > rg) return false;
      return s.side === "china" ? vis[s.side].units[t.id] : radarSees(own, t);
    }).sort(function (p, q) { return ((marked(s.side, q.id) ? 1 : 0) - (marked(s.side, p.id) ? 1 : 0)) || (rank(SAM_PRIORITY, p) - rank(SAM_PRIORITY, q)) || (p.id < q.id ? -1 : 1); });
    var fired = 0;
    for (var pass = 0; pass < 2 && fired < d.samShots && magOf(s) > 0; pass++)
      for (var i = 0; i < tgts.length && fired < d.samShots && magOf(s) > 0; i++) {
        var t = tgts[i]; if (!t.alive) continue;
        var o = odds(st, s, t, "sam", {mainEffort: ME[s.side]}), r = roll(o.pct); fired++; samFired(s);
        log({k: "sam", side: s.side, from: [s.x, s.y], at: [t.x, t.y], unit: s.id, target: t.id, pct: o.pct, roll: r.roll, hit: r.hit,
          text: SIDE_NAME[s.side] + " " + s.label + " fires at " + t.label + " (" + o.pct + "%): " + (r.hit ? "hit." : "miss.")});
        if (r.hit) hurtAir(t, 1, s.side, "SAM");
      }
    var shotAt = {}; tgts.forEach(function (t) { shotAt[t.id] = true; });
    st.units.filter(function (t) { return t.side === them && t.alive && isAir(t) && !shotAt[t.id] && path[t.id]; }).sort(byIdF).forEach(function (t) {
      if (!t.alive || magOf(s) <= 0) return;
      var c = passCell(s, own, rg, t); if (!c) return;
      var o = odds(st, s, t, "sam", {mainEffort: ME[s.side]}), r = roll(o.pct); samFired(s);
      log({k: "sam", side: s.side, from: [s.x, s.y], at: [c[0], c[1]], unit: s.id, target: t.id, pct: o.pct, roll: r.roll, hit: r.hit, gauntlet: true,
        text: SIDE_NAME[s.side] + " " + s.label + " fires at " + t.label + " as it flies past (" + o.pct + "%): " + (r.hit ? "hit." : "miss.")});
      if (r.hit) hurtAir(t, 1, s.side, "SAM");
    });
  });

  scootAll();   /* Hit and Run SAMs that fired move now, before the strikes come in */

  /* 6. Strikes by aircraft, then cruise missile salvos and DF-26 shots */
  /* What a strike at a cell hits: the named target if the side can see it, else the most costly thing it can
     see there (parked aircraft, ground units, buildings). */
  function pickGround(side, x, y, want) {
    var them = OTHER[side];
    var here = st.units.filter(function (t) {
      if (!t.alive || t.side !== them || t.x !== x || t.y !== y || (isAir(t) && !t.parked)) return false;
      return vis[side].units[t.id];
    });
    var blds = buildings(st, them).filter(function (b) { return b.x === x && b.y === y && vis[side].cells[key(x, y)]; });
    var all = here.map(function (t) { return {u: t, cost: UNITS[t.type === "decoy" ? t.looks : t.type].cost}; })
      .concat(blds.map(function (b) { return {b: b, cost: BLD[b.kind].cost - 1}; }));
    var bs = baseAt(st, x, y), base = bs && bs.side === them ? {base: bs, cost: 0} : null;
    if (want && base && bs.id === want) return base;   /* the base itself was named */
    if (want) { var w = all.filter(function (q) { return (q.u || q.b).id === want; })[0]; if (w) return w; }
    var mk = all.filter(function (q) { return marked(side, (q.u || q.b).id); }).sort(function (p, q) { return q.cost - p.cost; })[0]; if (mk) return mk;
    all.sort(function (p, q) { return (q.cost - p.cost) || ((p.u || p.b).id < (q.u || q.b).id ? -1 : 1); });
    return all[0] || base;
  }
  /* Decentralized execution, the USA's mission command trait (Captain Russell, 22 Dec 2026, his pick on a decision card;
     it replaced a supply allowance): when nothing the side can see is left in the cell a US aircraft was sent against,
     its crew picks another target within its reach by itself (a bomber with nothing else in range keeps its salvo) (what the A2 designated first, then the most costly), under
     the same rules as any strike. A Chinese aircraft follows its order and finds nothing. */
  function adapt(s, a, x, y, rg, what) {
    if (s !== "usa") return null;
    var b = baseAt(st, x, y); if (pickGround(s, x, y) || (b && b.side !== s)) return null;
    var best = null;
    for (var cy = 0; cy < SC.h; cy++) for (var cx = 0; cx < SC.w; cx++) {
      if (dist(a.x, a.y, cx, cy) > rg || !seadOk(s, cx, cy)) continue;
      var t = pickGround(s, cx, cy); if (!t || t.base) continue;
      var q = {x: cx, y: cy, t: t, m: marked(s, (t.u || t.b).id) ? 1 : 0, d: dist(x, y, cx, cy)};
      if (!best || q.m - best.m > 0 || (q.m === best.m && (q.t.cost > best.t.cost || (q.t.cost === best.t.cost && q.d < best.d)))) best = q;
    }
    if (!best) return null;
    log({k: "adapt", side: s, from: [a.x, a.y], at: [best.x, best.y], unit: a.id,
      text: "Decentralized execution: " + SIDE_NAME[s] + " " + a.label + " finds its target gone and " + what + " " + thingName(best.t) + " at " + placeOf(best.x, best.y) + " instead."});
    return best;
  }
  /* An Outpost falls (hit points gone, or the enemy took its island): it and every building on it are gone. */
  function fall(b, by, how) {
    var there = buildings(st, b.side, null, b.id).length;
    (st.buildings || []).forEach(function (q) { if (q.place === b.id) q.alive = false; });
    delete st.bases[b.id];
    st.units.forEach(function (u) { if (u.alive && isAir(u) && u.parked && u.x === b.x && u.y === b.y) u.parked = !!fieldAt(st, u.side, u.x, u.y); });
    st.vp[by] += SCORE.outpost;
    log({k: "basefall", side: by, both: true, at: [b.x, b.y], vp: SCORE.outpost, text: b.name + " is " + how + (there ? ", with " + there + " building" + (there > 1 ? "s" : "") + " on it" : "") + ". " + SIDE_NAME[by] + " +" + SCORE.outpost + " VP."});
  }
  function hitBase(b, n, by, how) {
    b.hp = Math.max(0, (b.hp == null ? BASE_HP[b.kind] : b.hp) - n);
    if (b.runway === "open") crater(b, by);
    setBack(st, b);
    if (b.hp > 0) { log({k: "basehit", side: by, both: true, at: [b.x, b.y], text: b.name + " takes damage (" + how + "): " + b.hp + " of " + BASE_HP[b.kind] + " hit points left."}); return; }
    if (b.kind !== "main") { fall(b, by, "destroyed"); return; }
    if (b.out) return;
    b.out = true;
    log({k: "basefall", side: by, both: true, main: true, at: [b.x, b.y], text: b.name + " is destroyed."});
  }
  /* Burn their stockpile (a perk, Captain Russell, 22 Dec 2026): any hit on an enemy base destroys 2 supply */
  function burnStock(s, x, y) {
    var b = baseAt(st, x, y), o = OTHER[s]; if (!hasPerk(st, s, "strike") || !b || b.side !== o) return;
    var n = Math.min(2, st.supply[o]); if (!n) return;
    st.supply[o] -= n;
    log({k: "burn", side: s, both: true, at: [x, y], text: SIDE_NAME[s] + " burns " + n + " of " + SIDE_NAME[o] + "'s supply at " + b.name + "."});
  }
  /* A Main Base destroyed ends the match on the spot (Captain Russell, 24 Dec 2026): nothing after that exchange of
     fire is played, no island is scored and nothing arrives. Checked after the aircraft strikes and again after the
     missiles, so both sides' shots in one exchange count; if both Main Bases fall in it, the points decide. */
  function wonIt(s) { return !!(mainBase(st, OTHER[s]) || {}).out; }   /* this side holds its remaining fire */
  function baseLost() { return SIDES.some(function (s) { return (mainBase(st, s) || {}).out; }); }
  function endDay() {
    SIDES.forEach(function (s) { remember(st, s, vis[s], sawAt); st.moe[s].push(moeOf(st, s, {vis: vis[s], me: ME[s]})); });
    st.history.push({turn: st.turn, orders: O, errors: errors, events: ev});
    var down = SIDES.filter(function (s) { return mainBase(st, s).out; });
    if (down.length > 1) finish(st, log); else endGame(st, OTHER[down[0]], "base", log);
    return {state: st, events: ev, errors: errors};
  }
  function hitThing(tg, n, by, how) {
    if (tg.base) { hitBase(tg.base, n, by, how); return; }
    if (tg.b) { tg.b.alive = false; log({k: "kill", side: by, at: [tg.b.x, tg.b.y], text: SIDE_NAME[tg.b.side] + " " + BLD[tg.b.kind].name + " at " + placeName(st, tg.b.place) + " destroyed (" + how + ")."}); return; }
    var t = tg.u;
    if (isAir(t) && t.parked) { var pl = fieldAt(st, t.side, t.x, t.y); if (pl && hasB(st, t.side, "shelters", pl)) n = Math.floor(n / 2); }
    if (n <= 0) { log({k: "info", side: by, at: [t.x, t.y], text: t.label + " was in a hardened shelter and took no damage."}); return; }
    hurt(t, n, by, how);
  }
  function thingName(tg) { return tg.base ? tg.base.name : tg.b ? BLD[tg.b.kind].name : tg.u.type === "decoy" ? tg.u.fake : tg.u.label; }
  function crater(b, s) { b.runway = "cratered"; log({k: "crater", side: s, of: b.side, at: [b.x, b.y], text: b.name + " runway cratered."}); }
  function shipping(side, x, y) {
    if (st.shipping.some(function (c) { return c[0] === x && c[1] === y; })) {
      st.vp[side] -= 5; log({k: "vp", side: side, at: [x, y], vp: -5, text: SIDE_NAME[side] + " struck in a civilian shipping lane: -5 VP."});
    }
    var city = cityAt(x, y);
    if (city) { st.vp[side] -= 2; log({k: "vp", side: side, at: [x, y], vp: -2, text: SIDE_NAME[side] + " struck into " + city + ", a city: -2 VP (collateral damage)."}); }
  }
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.strike || !a.alive || !airborne(a) || a.rest === st.turn || wonIt(s)) return;
      if (damaged(a)) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " was damaged and turns back without striking."}); return; }
      if (dist(a.x, a.y, o.strike.x, o.strike.y) > 1) { log({k: "info", side: s, text: SIDE_NAME[s] + " " + a.label + " ended too far from its target to strike."}); return; }
      for (var n = 0; n < (surge[a.id] ? 2 : 1) && !wonIt(s); n++) {
        var ad = adapt(s, a, o.strike.x, o.strike.y, 1, "strikes"); if (ad) o.strike = {x: ad.x, y: ad.y, target: (ad.t.u || ad.t.b).id};
        var t = pickGround(s, o.strike.x, o.strike.y, o.strike.target);
        if (!t) { log({k: "info", side: s, at: [o.strike.x, o.strike.y], text: SIDE_NAME[s] + " " + a.label + " found nothing it could see to strike."}); return; }
        var od = odds(st, a, t && t.u ? t.u : {x: o.strike.x, y: o.strike.y, type: "garrison"}, "strike", {mainEffort: ME[s], theirFocus: ME[OTHER[s]], target: [o.strike.x, o.strike.y], wing: !!wingOf(a), marked: marked(s, (t.u || t.b || t.base).id)});
        var r = roll(od.pct);
        log({k: "strike", side: s, from: [a.x, a.y], at: [o.strike.x, o.strike.y], unit: a.id, target: t && t.u ? t.u.id : null, pct: od.pct, roll: r.roll, hit: r.hit,
          text: SIDE_NAME[s] + " " + a.label + " strikes " + thingName(t) + " (" + od.pct + "%): " + (r.hit ? "hit." : "miss.")});
        shipping(s, o.strike.x, o.strike.y);
        if (r.hit) { burnStock(s, o.strike.x, o.strike.y); hitThing(t, def(a).dmg || 1, s, "strike"); }
      }
    });
  });
  if (baseLost()) return endDay();
  var intercepts = {};
  /* one missile on its way: SAMs in range try to intercept it, then it hits what is there */
  function missile(s, a, tx, ty, want, label, stealthy, dmgN, how) {
    log({k: "launch", side: s, from: [a.x, a.y], at: [tx, ty], unit: a.id, text: SIDE_NAME[s] + " " + a.label + " launches " + label + " at " + placeOf(tx, ty) + "."});
    var defenders = st.units.filter(function (q) {
      var qd = def(q); return q.alive && q.side !== s && qd.sam && !q.aboard && !offline[q.id] && magOf(q) > 0 && dist(q.x, q.y, tx, ty) <= interceptRangeOf(st, q);
    }).sort(function (p, q) { return p.id < q.id ? -1 : 1; });
    for (var j = 0; j < defenders.length; j++) {
      var q = defenders[j], used = intercepts[q.id] || 0; if (used >= def(q).intercepts || magOf(q) <= 0) continue;
      intercepts[q.id] = used + 1; samFired(q);
      var io = odds(st, q, a, "intercept", {salvoStealth: stealthy, mainEffort: ME[q.side]}), ir = roll(io.pct);
      log({k: "intercept", side: q.side, from: [q.x, q.y], at: [tx, ty], unit: q.id, pct: io.pct, roll: ir.roll, hit: ir.hit,
        text: SIDE_NAME[q.side] + " " + q.label + " tries to intercept (" + io.pct + "%): " + (ir.hit ? "shot down." : "missed.")});
      if (ir.hit) return;
    }
    var t = pickGround(s, tx, ty, want);
    if (!t) { log({k: "info", side: s, at: [tx, ty], text: "The missile found nothing it could see at " + placeOf(tx, ty) + "."}); return; }
    var so = odds(st, a, t && t.u ? t.u : {x: tx, y: ty, type: "garrison"}, "salvo", {mainEffort: ME[s], theirFocus: ME[OTHER[s]], target: [tx, ty], from: [a.x, a.y], missile: how === "DF-26" ? "DF-26 missile" : null, marked: marked(s, (t.u || t.b || t.base).id)}), sr = roll(so.pct);
    log({k: "salvo", side: s, at: [tx, ty], unit: a.id, target: t && t.u ? t.u.id : null, pct: so.pct, roll: sr.roll, hit: sr.hit,
      text: "Missile hits at " + thingName(t) + " (" + so.pct + "%): " + (sr.hit ? "hit." : "miss.")});
    shipping(s, tx, ty);
    if (sr.hit) { burnStock(s, tx, ty); hitThing(t, dmgN, s, how); }
  }
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.salvo || !a.alive || !a.salvos || wonIt(s)) return;
      var d = def(a), sb = baseAt(st, a.x, a.y);
      if (damaged(a)) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " was damaged and holds its salvo."}); return; }
      if (dist(a.x, a.y, o.salvo.x, o.salvo.y) > d.salvoRange) { log({k: "info", side: s, text: SIDE_NAME[s] + " " + a.label + " ended out of range of its salvo target."}); return; }
      var n = Math.min(o.salvo.n, a.salvos);
      for (var i = 0; i < n && !wonIt(s); i++) {
        var ad = adapt(s, a, o.salvo.x, o.salvo.y, d.salvoRange, "fires at"); if (ad) o.salvo = {x: ad.x, y: ad.y, target: (ad.t.u || ad.t.b).id, n: o.salvo.n};
        else if (s === "usa" && !pickGround(s, o.salvo.x, o.salvo.y) && !((baseAt(st, o.salvo.x, o.salvo.y) || {side: s}).side !== s)) {
          log({k: "hold", side: s, at: [a.x, a.y], unit: a.id, text: "Decentralized execution: " + SIDE_NAME[s] + " " + a.label + " finds its target gone and nothing else in range, so it keeps its salvo."}); break; }
        a.salvos--; missile(s, a, o.salvo.x, o.salvo.y, o.salvo.target, "a " + (s === "usa" ? "JASSM-ER" : "CJ-20") + " salvo", d.salvoStealth, 2, "cruise missile"); }
    });
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.fire || !a.alive || wonIt(s)) return;
      a.ready = st.turn + def(a).missile.every;
      missile(s, a, o.fire.x, o.fire.y, o.fire.target, "a DF-26 missile", false, def(a).missile.dmg, "DF-26");
    });
  });

  if (baseLost()) return endDay();
  scootAll();   /* Hit and Run SAMs that intercepted a missile move too */
  offFields(st);   /* a strip that was just destroyed strands what was parked on it: those need fuel now */

  /* 7. Logistics: fuel, landing, reloads, garrisons, ACE strips, repairs */
  var garrisonsBefore = st.units.filter(function (g) { return g.type === "garrison" && !g.aboard; }), landed = {};
  var fuelShort = active(st, "fuel").length ? 1 : 0, downed = {};
  active(st, "tanker").forEach(function (e) { downed[e.unit] = true; });
  SIDES.forEach(function (s) {
    var tankers = living(st, s).filter(function (u) { return def(u).refuel && isAir(u); });
    var left = {}; tankers.forEach(function (t) { left[t.id] = downed[t.id] || damaged(t) || inEffect(st, "ash", t.x, t.y) ? 0 : Math.max(0, def(t).refuel + (has(st, s, "boom") ? 2 : 0) - fuelShort); });
    var bases = Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === s; });
    function near(u) { return nearField(st, s, u.x, u.y); }
    var burn = ME[s] === "burn" ? 1 : 0;              /* Afterburners: fuel range 1 longer today */
    function rch(u) { return def(u).reach + burn + (learned(st, s, "fuel") ? 1 : 0) - (inEffect(st, "ash", u.x, u.y) ? 1 : 0); }   /* volcanic ash: 1 shorter */
    /* the tankers' refuel plans first (Captain Russell, 21 Dec 2026): a planned aircraft goes to its own tanker when
       that tanker is in reach and has fuel to give; everyone else, and a plan that can't be met, falls back to the
       nearest tanker with fuel left */
    var plan = {}; tankers.forEach(function (t) { var o = O[s].units[t.id]; (o && o.tank || []).forEach(function (id) { if (!plan[id]) plan[id] = t.id; }); });
    var flying = living(st, s).filter(airborne).sort(function (p, q) { return (plan[q.id] ? 1 : 0) - (plan[p.id] ? 1 : 0) || (near(q) - rch(q)) - (near(p) - rch(p)) || (p.id < q.id ? -1 : 1); });
    /* an aircraft that flew farther on its tanker's fuel took one of that tanker's refuels on the way (24 Dec 2026) */
    var fueled = {};
    living(st, s).forEach(function (u) {
      var t = longLeg[u.id] && unitById(st, longLeg[u.id]); if (!t || !t.alive || !left[t.id] || !isAir(u)) return;
      left[t.id]--; fueled[u.id] = true;
      log({k: "refuel", side: s, from: [t.x, t.y], at: [u.x, u.y], tanker: t.id, unit: u.id, leg: true, text: SIDE_NAME[s] + " " + t.label + " refuels " + u.label + " on the way, so it flew farther today."});
    });
    flying.forEach(function (u) {
      if (def(u).refuel || fueled[u.id]) return;                       /* tankers checked last, on their own reach */
      if (near(u) <= rch(u)) return;
      var pt = plan[u.id] && unitById(st, plan[u.id]);
      if (pt && pt.alive && left[pt.id] > 0 && dist(pt.x, pt.y, u.x, u.y) <= TANKER_REACH) { left[pt.id]--; log({k: "refuel", side: s, from: [pt.x, pt.y], at: [u.x, u.y], tanker: pt.id, unit: u.id, quiet: true, text: SIDE_NAME[s] + " " + pt.label + " refuels " + u.label + " as planned."}); return; }
      var tk = tankers.filter(function (t) { return t.alive && left[t.id] > 0 && dist(t.x, t.y, u.x, u.y) <= TANKER_REACH; })
        .sort(function (p, q) { return dist(p.x, p.y, u.x, u.y) - dist(q.x, q.y, u.x, u.y) || (p.id < q.id ? -1 : 1); })[0];
      if (tk) { left[tk.id]--; log({k: "refuel", side: s, from: [tk.x, tk.y], at: [u.x, u.y], tanker: tk.id, unit: u.id, quiet: true, text: SIDE_NAME[s] + " " + tk.label + " refuels " + u.label + "."}); return; }
      log({k: "lost", side: s, unit: u.id, at: [u.x, u.y], text: SIDE_NAME[s] + " " + u.label + " ran out of fuel and was lost (no base or strip within " + rch(u) + " cells, no tanker within " + TANKER_REACH + ")."});
      kill(u, null);
    });
    tankers.forEach(function (t) {
      if (t.alive && airborne(t) && near(t) > rch(t)) { log({k: "lost", side: s, unit: t.id, at: [t.x, t.y], text: SIDE_NAME[s] + " " + t.label + " ran out of fuel and was lost."}); kill(t, null); }
    });
    /* munitions storage adds a spare salvo every 2 turns; bombers on the ramp reload */
    buildings(st, s, "munitions").forEach(function (b) { if (st.turn % 2 === 0 && st.bases[b.place]) { st.bases[b.place].stock++; log({k: "info", side: s, quiet: true, text: st.bases[b.place].name + " munitions storage adds a spare salvo."}); } });
    living(st, s).forEach(function (u) {
      var d = def(u); if (!d.salvos || !u.parked) return;
      var pl = fieldAt(st, s, u.x, u.y);
      if (has(st, s, "mags") && pl) { u.salvos = d.salvos; return; }
      var b = baseAt(st, u.x, u.y);
      if (b) { while (u.salvos < d.salvos && b.stock > 0) { u.salvos++; b.stock--; } }
      if (islandByBonus("fuel") && pl && islandAt(u.x, u.y) === islandByBonus("fuel") && u.salvos < d.salvos) { u.salvos++; log({k: "info", side: s, quiet: true, text: u.label + " rearms one salvo at " + islandByBonus("fuel").name + "'s fuel depot."}); }
    });
    /* repairs (Captain Russell, 21 Dec 2026, gameplay review): a damaged aircraft that spent the whole day parked on a
       friendly field is repaired; a maintenance hangar repairs it the day it lands */
    living(st, s).forEach(function (u) {
      if (!isAir(u) || !u.parked || u.hp >= def(u).hp) return;
      var pl = fieldAt(st, s, u.x, u.y); if (!pl) return;
      var mx = hasB(st, s, "maint", pl), quick = learned(st, s, "turn");
      if (startParked[u.id] || mx || quick) { u.hp = def(u).hp; log({k: "repair", side: s, at: [u.x, u.y], unit: u.id, text: SIDE_NAME[s] + " " + u.label + " is repaired" + (mx ? " in the maintenance hangar" : "") + " and ready tomorrow."}); }
    });
    /* garrisons: drops are checked against the islands as they stood before anyone landed this
       turn, so if both sides land on one island in the same day, both get ashore and it is contested */
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.drop || !a.alive || !garrisonsAboard(st, a)) return;
      if (damaged(a)) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " was damaged and couldn't land its garrison."}); return; }
      var isl = islandAt(a.x, a.y); if (!isl) return;
      var onIsl = function (side) { return garrisonsBefore.some(function (g) { return g.side === side && g.alive && islandAt(g.x, g.y) === isl; }); };
      if (onIsl(s) || landed[s + isl.id]) { log({k: "info", side: s, text: SIDE_NAME[s] + " already has a garrison on " + isl.name + "."}); return; }
      if (onIsl(OTHER[s])) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " couldn't land a garrison: " + SIDE_NAME[OTHER[s]] + " troops are on " + isl.name + "."}); return; }
      var gq = garrisonUnitsAboard(st, a)[0]; if (!gq) return;
      landed[s + isl.id] = true; unload(st, a, gq); gq.landed = st.turn;
      log({k: "drop", side: s, at: [a.x, a.y], unit: gq.id, carrier: a.id, text: SIDE_NAME[s] + " " + a.label + " lands " + gq.label + " on " + isl.name + "."});
    });
    /* supply runs: the stores are the side's to spend from tomorrow */
    Object.keys(O[s].units).forEach(function (id) {
      var a = unitById(st, id); if (!O[s].units[id].deliver || !a.alive || !a.stores) return;
      if (damaged(a)) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " was damaged and couldn't deliver its supplies."}); return; }
      var n = deliverWorth(st, s, a.x, a.y); if (!n) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " couldn't deliver: " + placeOf(a.x, a.y) + " is no longer yours."}); return; }
      a.stores = false; st.supply[s] += n;
      log({k: "deliver", side: s, at: [a.x, a.y], unit: a.id, sup: n, text: SIDE_NAME[s] + " " + a.label + " delivers supplies to " + (baseAt(st, a.x, a.y) || {name: placeOf(a.x, a.y)}).name + ": +" + n + " supply."});
    });
    /* ACE strips (USA, 21 Dec 2026): a garrison still alive on an island its side still holds builds it; ready the next day */
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], gq = unitById(st, id); if (!o.ace || !gq || !gq.alive) return;
      var isl = islandAt(gq.x, gq.y); if (!isl || islandOwner(st, isl) !== s || hasB(st, s, "ace", "isl:" + isl.id)) return;
      if (st.supply[s] < BLD.ace.cost) { log({k: "info", side: s, text: SIDE_NAME[s] + " couldn't pay " + BLD.ace.cost + " supply for an ACE strip."}); return; }
      st.supply[s] -= BLD.ace.cost;
      st.buildings.push({id: "b" + (st.nextId++), side: s, kind: "ace", place: "isl:" + isl.id, x: gq.x, y: gq.y, alive: true, built: st.turn});
      log({k: "build", side: s, at: [gq.x, gq.y], what: "ace", text: SIDE_NAME[s] + " " + gq.label + " builds an ACE strip on " + isl.name + " (-" + BLD.ace.cost + " supply). Aircraft can refuel and park there from tomorrow."});
    });
    /* An engineer team that lived through the day starts its Outpost: paid now, open at the end of the next day (24 Dec 2026) */
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], t = unitById(st, id); if (!o.op || !t || !t.alive || t.work) return;
      var cost = outpostCost(st, s), isl = islandAt(t.x, t.y);
      if (isl && islandOwner(st, isl) !== s) { log({k: "info", side: s, at: [t.x, t.y], text: SIDE_NAME[s] + " " + t.label + " couldn't start its Outpost: your garrison no longer holds " + isl.name + "."}); return; }
      if (st.supply[s] < cost) { log({k: "info", side: s, text: SIDE_NAME[s] + " couldn't pay " + cost + " supply for an Outpost."}); return; }
      st.supply[s] -= cost; t.work = {turn: st.turn};
      log({k: "build", side: s, at: [t.x, t.y], unit: t.id, what: "opwork", text: SIDE_NAME[s] + " " + t.label + " starts an Outpost at " + placeOf(t.x, t.y) + " (-" + cost + " supply). It opens at the end of day " + (st.turn + 1) + "."});
    });
    /* Base repairs (24 Dec 2026): paid when the team starts, done at the end of the next day (the same day with Rapid
       runway repair). A repair opens the runway and gives back up to FIX_HP hit points. */
    var mend = function (t, b) {
      t.work = null; b.runway = "open"; b.hp = Math.min(BASE_HP[b.kind], b.hp + FIX_HP);
      log({k: "repair", side: s, at: [b.x, b.y], team: t.id, text: SIDE_NAME[s] + " " + t.label + " repairs " + b.name + ": runway open, " + b.hp + " of " + BASE_HP[b.kind] + " hit points."});
    };
    living(st, s).forEach(function (t) {
      if (!t.work || !t.work.fix) return; var b = st.bases[t.work.fix];
      if (!b) t.work = null; else if (t.work.turn < st.turn) mend(t, b);
    });
    Object.keys(O[s].units).forEach(function (id) {
      var t = unitById(st, id), b = t && baseAt(st, t.x, t.y), cost = fixCost(st, s);
      if (!O[s].units[id].fix || !t.alive || t.work || !b || b.side !== s) return;
      if (st.supply[s] < cost) { log({k: "info", side: s, text: SIDE_NAME[s] + " couldn't pay " + cost + " supply to repair " + b.name + "."}); return; }
      st.supply[s] -= cost;
      if (has(st, s, "rrr")) { mend(t, b); return; }
      t.work = {turn: st.turn, fix: b.id};
      log({k: "repair", side: s, at: [b.x, b.y], team: t.id, start: true, text: SIDE_NAME[s] + " " + t.label + " starts repairs at " + b.name + " (-" + cost + " supply). They finish at the end of day " + (st.turn + 1) + "."});
    });
  });

  /* 7b. Ground combat (Captain Russell, 21 Dec 2026, gameplay review): on an island where both sides have a garrison,
     each side's garrison rolls once a day at step 2, +1 for each of its strike aircraft next to the island (close air
     support, up to +2). A hit does 1 damage. Both sides see the fight. */
  SC.islands.forEach(function (isl) {
    var g = {};
    SIDES.forEach(function (s) { g[s] = living(st, s).filter(function (q) { return q.type === "garrison" && !q.aboard && islandAt(q.x, q.y) === isl; }).sort(function (p, q) { return (p.hp - q.hp) || byIdF(p, q); }); });
    if (!g.usa.length || !g.china.length) return;
    var hits = [];
    SIDES.forEach(function (s) {
      var a = g[s][0], t = g[OTHER[s]][0];
      var cas = living(st, s).filter(function (q) { return casOk(q) && isl.cells.some(function (c) { return dist(c[0], c[1], q.x, q.y) <= 1; }); }).length;
      var od = odds(st, a, t, "ground", {cas: cas}), r = roll(od.pct);
      log({k: "ground", side: s, both: true, from: [a.x, a.y], at: [t.x, t.y], unit: a.id, target: t.id, pct: od.pct, roll: r.roll, hit: r.hit,
        text: SIDE_NAME[s] + " " + a.label + " fights for " + isl.name + (cas ? " with " + Math.min(2, cas) + " aircraft in close air support" : "") + " (" + od.pct + "%): " + (r.hit ? "hit." : "miss.")});
      if (r.hit) hits.push([t, s]);
    });
    hits.forEach(function (h) { hurt(h[0], 1, h[1], "ground fight"); });
  });

  /* 7a. Supply cache: the first side with a garrison alone on the island at day end collects the 5 supply */
  active(st, "cache").forEach(function (e) {
    var isl = SC.islands.filter(function (q) { return q.id === e.island; })[0], own = isl && islandOwner(st, isl);
    if (!own) return;
    st.supply[own] += 5; e.to = st.turn - 1; e.claimed = own;
    log({k: "info", side: own, both: true, at: isl.cells[0], text: SIDE_NAME[own] + " garrison on " + isl.name + " finds the supply cache: +5 supply."});
  });

  /* 8. Islands, points and income */
  SC.islands.forEach(function (isl) {
    var on = {};
    /* a garrison holds from the day after it lands (Captain Russell, 22 Dec 2026), the same day with the Hold on landing perk */
    var ready = {};
    SIDES.forEach(function (s) {
      var g = living(st, s).filter(function (q) { return q.type === "garrison" && !q.aboard && islandAt(q.x, q.y) === isl; });
      on[s] = g.length > 0; ready[s] = g.some(function (q) { return q.landed !== st.turn || hasPerk(st, s, "seize"); });
    });
    var holder = null;
    SIDES.forEach(function (s) {
      var them = OTHER[s];
      /* whoever holds the air (Captain Russell, 21 Dec 2026, gameplay review): enemy fighters within 1 cell stop the hold
         only while none of yours are there to contest them */
      var near = function (sd) { return living(st, sd).some(function (f) { return fighterUp(f) && isl.cells.some(function (c) { return dist(c[0], c[1], f.x, f.y) <= 1; }); }); };
      var threatened = near(them) && !near(s);
      if (ready[s] && !on[them] && !threatened) holder = s;
    });
    st.islands[isl.id].holder = holder;
    if (holder) { var hv = isl.bonus === "capital" ? SCORE.capital : SCORE.island; st.vp[holder] += hv; log({k: "vp", side: holder, vp: hv, text: SIDE_NAME[holder] + " holds " + isl.name + ": +" + hv + " VP."}); }
    /* an enemy Outpost on an island you now hold is overrun */
    if (holder) Object.keys(st.bases).forEach(function (k) { var b = st.bases[k]; if (b.side !== holder && islandAt(b.x, b.y) === isl) fall(b, holder, "overrun on " + isl.name); });
    if (holder && isl.bonus === "stockpile" && !st.islands[isl.id].looted) { st.islands[isl.id].looted = holder; st.supply[holder] += 6;
      log({k: "info", side: holder, text: SIDE_NAME[holder] + " takes the supply stockpile on " + isl.name + ": +6 supply."}); }
  });
  SIDES.forEach(function (s) {
    var inc = incomeFor(st, s, ME[s]), rs = researchFor(st, s, ME[s]);
    st.supply[s] += inc.total;
    st.research[s] += rs.total;
    log({k: "income", side: s, quiet: true, text: SIDE_NAME[s] + " income +" + inc.total + " supply (" + inc.parts.join(", ") + ") and +" + rs.total + " research points (" + rs.parts.join(", ") + ")."});
  });

  /* 9. Arrivals: Outposts, bought units and buildings are ready for the next day */
  SIDES.forEach(function (s) {
    /* an Outpost opens the day after its team started, once its side still has the ground; on an island it waits for the garrison */
    living(st, s).forEach(function (t) {
      if (!t.work || t.work.fix || t.work.turn >= st.turn) return;
      if (outpostWhy(st, s, t.x, t.y, null, t.id)) { log({k: "info", side: s, at: [t.x, t.y], text: SIDE_NAME[s] + " " + t.label + "'s Outpost waits: your garrison must hold the island."}); return; }
      t.work = null;
      var nb = addOutpost(st, s, t.x, t.y);
      living(st, s).forEach(function (u) { if (isAir(u) && u.x === nb.x && u.y === nb.y) u.parked = true; });
      log({k: "build", side: s, at: [nb.x, nb.y], unit: t.id, what: "outpost", text: nb.name + " is open at " + placeOf(nb.x, nb.y) + "."});
    });
    O[s].buy.forEach(function (b) {
      var info = buyInfo(st, s, b);
      if (info.kind === "unit") {
        var base = st.bases[b.at] || mainBase(st, s), u = addUnit(st, s, info.k, base);
        if (info.k === "decoy") dress(st, u, SF.DECOY_LOOKS[s][0]);
        if (isAir(u)) u.parked = true;
        log({k: "arrive", side: s, at: [base.x, base.y], text: SIDE_NAME[s] + " " + u.label + " arrives at " + base.name + "."});
      }
      if (info.kind === "bld") {
        var xy = placeXY(st, b.at);
        if (!placeIsOwn(st, s, b.at)) { st.supply[s] += b.cost; log({k: "info", side: s, text: SIDE_NAME[s] + " couldn't build " + info.name + ": " + placeName(st, b.at) + " was lost. Supply refunded."}); return; }
        st.buildings.push({id: "b" + (st.nextId++), side: s, kind: info.k, place: b.at, x: xy[0], y: xy[1], alive: true, built: st.turn});
        log({k: "build", side: s, at: xy, what: info.k, text: SIDE_NAME[s] + " builds " + info.name + " at " + placeName(st, b.at) + "."});
      }
      if (info.kind === "item" && info.k === "resupply") {
        living(st, s).forEach(function (u) { if (def(u).salvos) u.salvos = def(u).salvos; });
        log({k: "info", side: s, text: SIDE_NAME[s] + " munitions resupply: every bomber is full of salvos."});
      }
      if (info.kind === "item" && info.k === "surge") { var su = unitById(st, b.unit); if (su && su.alive) su.rest = st.turn + 1; }
    });
  });

  /* 9b. The A5/A9's decisive point is counted, and tomorrow's list is dealt (25 Dec 2026) */
  SIDES.forEach(function (s) {
    dpClose(st, s, dpDay(st, s, ev, O[s].mark || [], st.units.filter(function (u) { return u.alive && u.side !== s && u.x != null && !u.aboard && vis[s].units[u.id]; }).length), log);
  });

  offFields(st);
  /* 10. Remember what each side saw; next day or the end */
  SIDES.forEach(function (s) { remember(st, s, vis[s], sawAt); });
  SIDES.forEach(function (s) { st.moe[s].push(moeOf(st, s, {vis: vis[s], me: ME[s]})); });
  st.history.push({turn: st.turn, orders: O, errors: errors, events: ev});
  if (st.turn >= st.turns) {
    finish(st, log);
  } else {
    st.turn++;
    SIDES.forEach(function (s) {
      var keep = [];
      doingOf(st.upgrades[s]).forEach(function (dg) {
        if (dg.ready > st.turn) { keep.push(dg); return; }
        st.upgrades[s].done[dg.k] = true;
        log({k: "upgrade", side: s, what: dg.k, text: SIDE_NAME[s] + " upgrade ready: " + UPG[dg.k].name + "."});
      });
      st.upgrades[s].doing = keep;
    });
    refreshEffects(st);
    /* about one inject every other turn: a 65% chance two turns after the last one, certain after three */
    var since = st.turn - (st.lastInject || 0), ir = rngFor(st.seed, "inject-roll:" + st.turn)();
    if (since >= 3 || (since === 2 && ir < 0.65)) drawInject(st, log);
  }
  return {state: st, events: ev, errors: errors};
}
function finish(st, log) {
  SC.islands.forEach(function (isl) {
    var h = st.islands[isl.id].holder;
    if (h) { st.vp[h] += SCORE.end; log({k: "vp", side: h, vp: SCORE.end, text: SIDE_NAME[h] + " holds " + isl.name + " at the end: +" + SCORE.end + " VP."}); }
  });
  endGame(st, st.vp.usa === st.vp.china ? "draw" : (st.vp.usa > st.vp.china ? "usa" : "china"), "points", log);
}
/* by: "points" after the last day (or when the White Cell ends it), "base" when a Main Base was destroyed */
function endGame(st, winner, by, log) {
  st.over = true; st.winner = winner; st.wonBy = by;
  log({k: "end", text: "Game over: " + (winner === "draw" ? "a draw" : resultOf(st)) + (by === "base" ? "." : ", " + st.vp.usa + " to " + st.vp.china + ".")});
}
/* The result in words, for every screen: g needs only winner and wonBy */
function resultOf(g) {
  if (!g.winner || g.winner === "draw") return "A draw";
  return SIDE_NAME[g.winner] + " wins" + (g.wonBy === "base" ? ", " + (g.winner === "usa" ? "China's" : "the USA's") + " Main Base is destroyed" : "");
}
/* The White Cell may end a match early (the LLAB is out of time); it is scored as if this were the last day. */
function endNow(prev) {
  var st = clone(prev), ev = [];
  if (st.over) return {state: st, events: ev};
  finish(st, function (e) { e.turn = st.turn; ev.push(e); });
  st.history.push({turn: st.turn, ended: true, orders: {}, events: ev});
  return {state: st, events: ev};
}

/* ---------- injects ---------- */
function refreshEffects(st) {
  st.effects = (st.effects || []).filter(function (e) { return e.to >= st.turn; });
  st.shipping = [];
  active(st, "shipping").forEach(function (e) { st.shipping = st.shipping.concat(e.cells); });
}
/* Draw the next card for the current turn. Seeded, so the same game always draws the same injects. */
function drawInject(st, log) {
  if (!st.deck || !st.deck.length) st.deck = shuffled(INJ.map(function (c) { return c.k; }), rngFor(st.seed, "deck" + st.injects.length));
  var k = st.deck.shift(), card = INJ.filter(function (c) { return c.k === k; })[0] || {k: k, name: k, text: ""};
  var rnd = rngFor(st.seed, "inject:" + st.turn + ":" + st.injects.length), T = st.turn;
  function pick(list) { return list[Math.floor(rnd() * list.length)]; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  /* Every card is side-neutral (Captain Russell, 20 Dec 2026): it lands on the map, and whoever is there feels it. */
  var side = null, text = "", to = "both", e = null;
  function area(r) { var ax = 3 + Math.floor(rnd() * 10), ay = 2 + Math.floor(rnd() * (SC.h - 4)); return [ax, ay, r, "hex"]; }
  /* a spot at sea, for the fishing fleet */
  function seaSpot() { for (var i = 0; i < 40; i++) { var a = area(2); var t = tileAt(a[0], a[1]); if (t === "sea" && !islandAt(a[0], a[1])) return a; } return area(2); }
  /* a drift of n days, one cell a day in a random direction, kept on the map */
  function drift(a, n) { var p = [[a[0], a[1], a[2]]], dx = pick([-1, 0, 1]), dy = pick([-1, 1]);
    for (var i = 1; i < n; i++) { var q = p[i - 1]; p.push([clamp(q[0] + dx, 1, SC.w - 2), clamp(q[1] + dy, 1, SC.h - 2), a[2]]); } return p; }
  var places = function (p) { return p.map(function (q) { return placeOf(q[0], q[1]); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(", then "); };
  var isls = SC.islands.slice();
  if (k === "typhoon") {
    /* forms at the north or south edge and tracks 2 cells a day for 3 days, weakening: radius 2, 1, then the eye */
    var north = rnd() < 0.5, tx = 4 + Math.floor(rnd() * 8), ty = north ? 1 : SC.h - 2, step = north ? 2 : -2, sway = pick([-1, 0, 1]), path = [];
    for (var d = 0; d < 3; d++) path.push([clamp(tx + sway * d, 1, SC.w - 2), clamp(ty + step * d, 1, SC.h - 2), 2 - d]);
    e = {k: "typhoon", path: path, from: T, to: T + 2};
    text = "A typhoon forms near " + placeOf(path[0][0], path[0][1]) + " and tracks " + (north ? "south" : "north") + " 2 cells a day for 3 days, weakening as it goes. No aircraft may end a day inside it, and nothing launches from under it.";
  }
  if (k === "quake") {
    var q = area(2), hit = [];
    Object.keys(st.bases).forEach(function (bk) { var b = st.bases[bk]; if (inZone(q, b.x, b.y) && b.runway === "open") { b.runway = "cratered"; setBack(st, b); hit.push(b.name); } });
    (st.buildings || []).forEach(function (b) { if (b.alive && (b.kind === "airstrip" || b.kind === "ace")) { var c = placeXY(st, b.place); if (c && inZone(q, c[0], c[1])) { b.alive = false; hit.push(SIDE_NAME[b.side] + " " + BLD[b.kind].name); } } });
    e = {k: "quake", area: q, from: T, to: T};
    text = "An earthquake near " + placeOf(q[0], q[1]) + " closes every runway within 2 cells" + (hit.length ? ": " + hit.join(", ") + ". Each stays closed until it is repaired." : ". No runway was in reach.");
  }
  if (k === "ash") {
    var ap = drift(area(1), 2); e = {k: "ash", path: ap, from: T, to: T + 1};
    text = "A volcanic ash cloud drifts over " + places(ap) + " for 2 days: tankers inside can't refuel, and aircraft ending the day inside lose 1 fuel range.";
  }
  if (k === "gps") { var gp = drift(area(2), 2); e = {k: "gps", path: gp, from: T, to: T + 1};
    text = "GPS jamming within 2 cells of " + places(gp) + " for 2 days, drifting 1 cell a day: every strike and missile there hits 15% less often."; }
  if (k === "solar") { e = {k: "solar", from: T, to: T};
    text = "A solar storm: today both satellite photos show a single cell."; }
  if (k === "fishing") { var fa = seaSpot(); e = {k: "fishing", area: fa, from: T, to: T};
    text = "A fishing fleet works the sea within 2 cells of " + placeOf(fa[0], fa[1]) + " today and reports what it sees: every unit there is visible to both sides."; }
  if (k === "seafog") { var sf = area(3); e = {k: "seafog", area: sf, from: T, to: T};
    text = "A sea fog bank covers 3 cells around " + placeOf(sf[0], sf[1]) + " today: units inside are seen only from their own cell, and sensors inside see nothing beyond it."; }
  if (k === "evac") {
    var spots = ((SC.tiles || {}).city || []).map(function (c) { return [c[0], c[1], c[2]]; });
    var sp = spots.length ? pick(spots) : null, ea = sp ? [sp[0], sp[1], 2, "hex"] : area(2);
    e = {k: "nostrike", area: ea, from: T, to: T + 1, evac: true};
    text = "Civilian evacuation around " + (sp ? sp[2] : placeOf(ea[0], ea[1])) + ": no strikes or missiles within 2 cells, today and next.";
  }
  if (k === "shipping") {
    var li = pick(isls), row = li.cells[0][1], cells = [];
    for (var x = 1; x < SC.w - 1; x++) if (!islandAt(x, row) && !landCell(x, row)) cells.push([x, row]);
    var touched = isls.filter(function (i) { return i.cells.some(function (c) { return c[1] === row || c[1] === row - 1 || c[1] === row + 1; }); }).map(function (i) { return i.id; });
    e = {k: "shipping", cells: cells, islands: touched, from: T, to: T + 2};
    text = "A shipping lane opens past " + touched.map(function (id) { return SC.islands.filter(function (i) { return i.id === id; })[0].name; }).join(" and ") +
      " for 3 days: whoever holds " + (touched.length > 1 ? "each of those islands" : "it") + " gets +1 supply a day. A strike or missile in the lane costs 5 VP.";
  }
  if (k === "cache") { var ci = pick(isls), own = islandOwner(st, ci);
    e = {k: "cache", island: ci.id, from: T, to: T + 30};
    text = "A supply cache is spotted on " + ci.name + ": the first side to have a garrison alone there at day end gets 5 supply." + (own ? " " + SIDE_NAME[own] + " already holds it." : ""); }
  if (k === "debris") { e = {k: "satout", from: T, to: T, debris: true};
    text = "Space debris: both sides' satellites are out of position today. No satellite photos."; }
  if (k === "depotfire") { var fi = islandByBonus("fuel") || pick(isls); e = {k: "depotfire", island: fi.id, from: T, to: T + 1};
    text = "Fire at the " + (fi.bonus === "fuel" ? "fuel " : "") + "depot on " + fi.name + " for 2 days: the island gives no income, and no aircraft can refuel or rearm there."; }
  if (k === "monsoon") { var mi = pick(isls); e = {k: "monsoon", island: mi.id, from: T, to: T + 1};
    text = "Monsoon rains on " + mi.name + " for 2 days: no airlift can land a garrison there."; }
  if (k === "wave") {
    var withG = isls.filter(function (i) { return st.units.some(function (g) { return g.alive && g.type === "garrison" && !g.aboard && islandAt(g.x, g.y) === i; }); });
    var wi = withG.length ? pick(withG) : pick(isls), hurtG = [];
    st.units.forEach(function (g) { if (g.alive && g.type === "garrison" && !g.aboard && islandAt(g.x, g.y) === wi && tileAt(g.x, g.y) === "beach") {
      g.hp -= 1; hurtG.push(SIDE_NAME[g.side] + " " + g.label); if (g.hp <= 0) { g.alive = false; g.hp = 0; } } });
    e = {k: "wave", island: wi.id, from: T, to: T};
    text = "A rogue wave sweeps the beaches of " + wi.name + (hurtG.length ? ": " + hurtG.join(", ") + " lose" + (hurtG.length > 1 ? "" : "s") + " 1 hit point." : ". No garrison was on the beach.");
  }
  /* old cards, kept so a saved match still loads */
  if (k === "crater" || k === "tanker" || k === "comms" || k === "windfall" || k === "defector" || k === "reinforce" || k === "fuel" || k === "roe-sector" || k === "satout")
    text = card ? card.text : "";
  if (e) st.effects.push(e);
  refreshEffects(st);
  if (k === "quake" || k === "wave") offFields(st);
  var rec = {turn: T, k: k, name: card.name, side: side, to: to, text: text};
  st.injects.push(rec); st.lastInject = T;
  /* where it lands, for the day's playback: a hex patch, or the island's cells */
  var where = e ? (effectArea(e, T) || null) : null, wcells = null;
  if (e && e.island) { var wi2 = SC.islands.filter(function (i) { return i.id === e.island; })[0]; if (wi2) wcells = wi2.cells.map(function (c) { return [c[0], c[1]]; }); }
  if (e && e.cells) wcells = e.cells.map(function (c) { return [c[0], c[1]]; });
  log({k: "inject", side: side, to: to, inject: k, name: card.name, area: where, cells: wcells, text: "Inject for day " + T + ", " + card.name + ": " + text});
  return rec;
}
function defectorText(st, side, seat) {
  var them = OTHER[side], h = st.history[st.history.length - 1], name = seat;
  SEATS.forEach(function (s) { if (s.id === seat) name = s.name; });
  if (!h || !h.orders) return "A defector from " + SIDE_NAME[them] + "'s " + name + " seat has nothing to report yet.";
  var o = h.orders[them] || {}, bits = [];
  Object.keys(o.units || {}).forEach(function (id) {
    var u = unitById(st, id), c = o.units[id]; if (!u || UNITS[u.type].seat !== seat) return;
    var b = [];
    if (c.to) b.push("to " + placeOf(c.to[0], c.to[1]));
    if (c.strike) b.push("strike at " + placeOf(c.strike.x, c.strike.y)); if (c.salvo) b.push("salvo at " + placeOf(c.salvo.x, c.salvo.y));
    if (c.fire) b.push("DF-26 at " + placeOf(c.fire.x, c.fire.y)); if (c.drop) b.push("garrison drop"); if (c.ace) b.push("ACE strip"); if (c.op) b.push("starts an Outpost"); if (c.fix) b.push("repairs the base"); if (c.mode) b.push(c.mode);
    if (b.length) bits.push(u.label + " " + b.join(", "));
  });
  allBuys(o).forEach(function (q) { if (itemSeat(q.b.item) !== seat) return; var i = buyInfo(st, them, q.b); if (i) bits.push("bought " + i.name); });
  if (seat === "A2") satAims(o).forEach(function (q) { bits.push("satellite photo at " + placeOf(q.at[0], q.at[1])); });
  return "A defector from " + SIDE_NAME[them] + "'s " + name + " seat reports their day " + h.turn + " orders: " + (bits.length ? bits.join("; ") : "nothing ordered that day") + ".";
}
/* The White Cell releases the next card now, for the current turn. It can't choose which card. */
function releaseInject(prev) {
  var st = clone(prev), ev = [];
  if (st.over) return {state: st, events: ev};
  drawInject(st, function (e) { e.turn = st.turn; ev.push(e); });
  return {state: st, events: ev};
}

/* how many aircraft a tanker can refuel today (before a fuel shortage inject) */
function tankCap(st, side, u) { return Math.max(0, (def(u).refuel || 0) + (has(st, side, "boom") ? 2 : 0)); }
/* ---------- one side's picture of the game (all a seat is ever sent from week 2 on) ---------- */
/* draft (optional): the side's orders for today. The Intelligence main effort shows on the map as soon as the JFACC locks
   it in for the day, and it ends when the day resolves (Captain Russell, 21 Dec 2026: it no longer carries into the
   next day, so it works for the one day it was picked). st.meVis is kept only for the record. */
function meVisNow(st, side, draft) {
  return !!(draft && draft.meLock && draft.mainEffort === "isr");
}
/* What a side sees right now, as its screen shows it (satellite photo and a locked-in Intelligence main effort counted) */
function visNow(st, side, draft) {
  var took = satTaken(st, side), fn = FOCUS_NOW, fo = {}; fo[side] = meVisNow(st, side, draft) ? "isr" : null; FOCUS_NOW = fo;
  var vis = visibility(st, side, took ? satAreas(st, side) : null); FOCUS_NOW = fn; return vis;
}
/* What a side's sensors see in a given state, with or without the Intelligence main effort (the playback's moving fog) */
function sightOf(st, side, intel) {
  var fn = FOCUS_NOW, fo = {}; fo[side] = intel ? "isr" : null; FOCUS_NOW = fo;
  var vis = visibility(st, side, null); FOCUS_NOW = fn; return vis;
}
/* The enemy targets a side may designate now: units it sees (decoys look real) and buildings in cells it sees */
function markable(st, side, id, draft, vis) {
  vis = vis || visNow(st, side, draft);
  var u = unitById(st, id); if (u) return u.alive && u.side !== side && !!vis.units[u.id];
  var b = (st.buildings || []).filter(function (q) { return q.id === id; })[0];
  return !!(b && b.alive && b.side !== side && vis.cells[key(b.x, b.y)]);
}
function view(st, side, draft) {
  var took = satTaken(st, side), vis = visNow(st, side, draft), them = OTHER[side];
  return {
    turn: st.turn, turns: st.turns, over: st.over, winner: st.winner, wonBy: st.wonBy || null, side: side, map: st.map || null, perks: st.perks || null,
    mePaid: focusPaid(st, side), supply: st.supply[side], research: researchOf(st, side), researchInc: researchFor(st, side).total, vp: clone(st.vp), shipping: clone(st.shipping),
    satTurn: satTurn(st, side), sat: took ? clone(took) : null, satLeft: satLeft(st, side), income: incomeFor(st, side), coa: coaOf(st, side),
    sidePerk: perkOf(st, side), dp: clone(dpNow(st, side)), moe: clone((st.moe || {})[side] || []),
    upgrades: clone(st.upgrades[side]),
    units: living(st, side).map(clone),
    enemies: living(st, them).filter(function (u) { return vis.units[u.id]; })
      .map(function (u) { var dc = u.type === "decoy" && !exposed(st, side, u);
        return {id: u.id, type: shownType(st, side, u), side: u.side, label: noCount(shownLabel(st, side, u)), x: u.x, y: u.y, hp: dc ? UNITS[u.looks].hp : u.hp,
          parked: !!u.parked || (dc && UNITS[u.looks].kind === "air")}; }),
    ghosts: Object.keys(st.known[side]).filter(function (id) { return !vis.units[id]; })
      .map(function (id) { var g = st.known[side][id]; return {id: id, type: g.type, label: noCount(g.label), x: g.x, y: g.y, turn: g.turn}; }),
    cells: vis.cells,
    bases: Object.keys(st.bases).filter(function (k) { var b = st.bases[k]; return b.side === side || vis.cells[key(b.x, b.y)] || (st.seenBases && st.seenBases[side][k]); }).map(function (k) {
      var b = st.bases[k], seen = b.side === side || vis.cells[key(b.x, b.y)];
      return {id: b.id, side: b.side, kind: b.kind, name: b.name, x: b.x, y: b.y, posture: b.side === side ? b.posture : null,
        hp: seen ? b.hp : null, out: !!b.out, runway: seen ? b.runway : "unknown", stock: b.side === side ? b.stock : null};
    }),
    buildings: (st.buildings || []).filter(function (b) { return b.alive && (b.side === side || vis.cells[key(b.x, b.y)]); }).map(clone),
    effects: (st.effects || []).filter(function (e) { return !(e.k === "windfall" && e.side !== side); }).map(clone),
    injects: (st.injects || []).filter(function (i) { return i.to === "both" || i.to === side; }).map(clone),
    islands: clone(st.islands)
  };
}

/* Where an aircraft would end its turn, against its reach: {near, reach, ok}. Tankers aren't counted. */
function fuelCheck(st, u, at, orders) {
  var d = def(u); if (!isAir(u) || !d.reach) return null;
  var reach = d.reach + (learned(st, u.side, "fuel") ? 1 : 0) + (orders && orders.mainEffort === "burn" && !(u.side === "china" && active(st, "comms", "china").length) ? 1 : 0) - (inEffect(st, "ash", at[0], at[1]) ? 1 : 0);
  if (fieldAt(st, u.side, at[0], at[1])) return {near: 0, reach: reach, ok: true, landing: true};
  var near = nearField(st, u.side, at[0], at[1]);
  return {near: near, reach: reach, ok: near <= reach};
}

/* ---------- seats (week 2): who may order what ---------- */
/* The six seats, the same titles on both sides (Captain Russell, 12 Dec 2026; the A5/A9 added 18 Dec 2026: it builds
   the COAs in planning, then picks the decisive points and the advantages they bring, and leads the debrief; it orders no units of its own; on
   24 Dec 2026 the A6 joined the A2 as the A2/A6, which aims the satellite, and cyber left the game). The A2/A6 keeps the id A2. */
var SEATS = [
  {id: "JFACC", name: "JFACC", long: "Joint Force Air Component Commander", team: ["mainEffort", "meLock", "approve", "buyJ"]},
  {id: "DIRMOBFOR", name: "DIRMOBFOR", long: "Director of Mobility Forces", team: ["buyMob"]},
  {id: "A3", name: "A3 / Combat Ops", long: "Combat operations", team: ["buyA3"]},
  {id: "A2", name: "A2/A6 / ISR and Communications", long: "Intelligence, surveillance, reconnaissance and communications", team: ["mark", "link", "sat", "sat2", "buyA2"]},
  {id: "A4/A7", name: "A4/A7 / Logistics and Mission Support", long: "Logistics, installations and base defense", team: ["buy", "approve", "reload"]},
  {id: "A5", name: "A5/A9 / Plans and Assessment", long: "Strategy, plans, assessment and analysis", team: ["dp", "adv", "approve", "buyA5"]}
];
function seatOfType(type) { var d = UNITS[type]; return d ? d.seat : null; }
/* A seat orders the units of its own seat (the DIRMOBFOR moves garrisons, 1 cell a day on their island; Captain Russell, 21 Dec 2026); satellites take no unit orders. */
function seatOrders(seat, u) { var d = UNITS[u.type]; return d && d.seat === seat && d.kind !== "space"; }
function seatTeam(seat) { for (var i = 0; i < SEATS.length; i++) if (SEATS[i].id === seat) return SEATS[i].team; return []; }

/* Which of a day's events a side would know about: its own actions, anything done to its units or
   bases, and the end of the game. */
/* A side never learns how many of a type the enemy has: an enemy "F-22 3" reads as "F-22" (Captain Russell, 19 Dec 2026). */
function noCount(label) { return String(label == null ? "" : label).replace(/ \d+$/, ""); }
function hideCounts(st, side, e) {
  var them = OTHER[side], labs = [];
  st.units.forEach(function (u) { if (u.side !== them) return; [u.label, u.fake].forEach(function (l) { if (l && / \d+$/.test(l)) labs.push(l); }); });
  if (!labs.length) return e;
  labs.sort(function (a, b) { return b.length - a.length; });
  var re = new RegExp("(" + SIDE_NAME[them] + " )(" + labs.map(function (l) { return l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")(?!\\d)", "g");
  var c = clone(e);
  if (c.text) {
    c.text = c.text.replace(re, function (m, a, l) { return a + noCount(l); });
    /* named without its side ("fires at J-20 2"): the types differ by side; both sides have garrisons, so only a target there */
    var alt = function (ls) { return ls.map(function (l) { return l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"); };
    var gar = labs.filter(function (l) { return /^Garrison /.test(l); }), own = labs.filter(function (l) { return gar.indexOf(l) < 0; });
    if (own.length) c.text = c.text.replace(new RegExp("(^|[^\\w-])(" + alt(own) + ")(?!\\d)", "g"), function (m, a, l) { return a + noCount(l); });
    if (gar.length && e.side === side) c.text = c.text.replace(new RegExp("((?:strikes|hits at|fires at) )(" + alt(gar) + ")(?!\\d)", "g"), function (m, a, l) { return a + noCount(l); });
  }
  if (c.seen) c.seen.forEach(function (q) { if (q.side === them) q.label = noCount(q.label); });
  return c;
}
function eventsFor(st, events, side) {
  return events.filter(function (e) {
    if (e.k === "inject") return !e.to || e.to === "both" || e.to === side;
    if (e.k === "end" || e.both) return true;
    if (e.side === side) return true;
    if (e.target) { var t = unitById(st, e.target); if (t && t.side === side) return true; }
    if (e.k === "crater" && e.of) return e.of === side;
    if (e.k === "crater" && e.at) { var b = baseAt(st, e.at[0], e.at[1]); if (b && b.side === side) return true; }
    if (e.k === "kill" && e.unit) { var u = unitById(st, e.unit); if (u && u.side === side) return true; }
    if (e.k === "intercept" || e.k === "salvo") { return e.at && visibility(st, side, null).cells[key(e.at[0], e.at[1])]; }
    return false;
  }).map(function (e) { return hideCounts(st, side, e); });
}

/* A stand-in game state built from one side's view, so a seat's screen can check moves and orders
   with the same rules as the host (the host checks everything again when the turn resolves). */
function stateFromView(v) {
  var bases = {};
  v.bases.forEach(function (b) { bases[b.id] = {id: b.id, side: b.side, kind: b.kind, name: b.name, x: b.x, y: b.y, hp: b.hp == null ? BASE_HP[b.kind] : b.hp, out: !!b.out,
    runway: b.runway === "unknown" ? "open" : b.runway, posture: b.posture || "ready", stock: b.stock || 0}; });
  var ups = {usa: {done: {}, doing: []}, china: {done: {}, doing: []}}; ups[v.side] = clone(v.upgrades || ups[v.side]);
  return {map: v.map || null, perks: v.perks || null, turn: v.turn, turns: v.turns, over: v.over, shipping: v.shipping, bases: bases, islands: v.islands,
    units: v.units.concat(v.enemies.map(function (e) { var c = clone(e); c.alive = true; return c; })),
    upgrades: ups, buildings: clone(v.buildings || []), effects: clone(v.effects || []), injects: clone(v.injects || []),
    supply: {usa: v.side === "usa" ? v.supply : 0, china: v.side === "china" ? v.supply : 0},
    research: {usa: v.side === "usa" ? v.research || 0 : 0, china: v.side === "china" ? v.research || 0 : 0}, vp: v.vp, known: {usa: {}, china: {}},
    mePaid: (function () { var c = {usa: 0, china: 0}; if (v.mePaid) c[v.side] = v.turn; return c; })(),
    satNow: (function () { var n = {}; if (v.sat) n[v.side] = clone(v.sat); return n; })(), satBlind: (function () { var n = {}; if (v.satTurn === false) n[v.side] = v.turn; return n; })(), coa: (function () { var c = {usa: null, china: null}; c[v.side] = v.coa || null; return c; })(),
    sidePerk: (function () { var c = {usa: null, china: null}; c[v.side] = v.sidePerk || null; return c; })(),
dp: (function () { var c = {usa: freshDp(), china: freshDp()}; if (v.dp) c[v.side] = clone(v.dp); return c; })()};
}

var Engine = {
  useMap: useMap, mapKey: mapKey, dealPerks: dealPerks, holdsBonus: holdsBonus, ISL_BONUS: ISL_BONUS, CLASSIC: CLASSIC, islandByBonus: islandByBonus, islandPerk: islandPerk, islandVp: islandVp, islandBonus: islandBonus,
  SIDES: SIDES, OTHER: OTHER, SIDE_NAME: SIDE_NAME, UNITS: UNITS, SCENARIO: SC,
  newGame: newGame, mapFits: mapFits, resolve: resolve, validate: validate, view: view, visibility: visibility,
  odds: odds, pctFor: pctFor, SEAD_RANGE: SEAD_RANGE, TANKER_REACH: TANKER_REACH, tankCap: tankCap, MARKS: MARKS, TASKS: TASKS, taskOf: taskOf, taskable: taskable, visNow: visNow, sightOf: sightOf, markable: markable, moveCells: moveCells, airTaken: airTaken, moveAllowance: moveAllowance,
  dist: dist, hexMid: hexMid, hexPts: hexPts, hexLeft: hexLeft, hexTop: hexTop, hexNeighbors: hexNeighbors, HEX_H: HEX_H, ROW_H: ROW_H, mapW: mapW, mapH: mapH, placeOf: placeOf, unitById: unitById, baseAt: baseAt, islandAt: islandAt,
  sensorOf: sensorOf, sees: sees, RELOADS: RELOADS, fuelCheck: fuelCheck, SEATS: SEATS, hasB: hasB, needsOf: needsOf, unlocked: unlocked, arrivalsFor: arrivalsFor, BUY_FIELD: BUY_FIELD, buyField: buyField, approverOf: approverOf, itemSeat: itemSeat, allBuys: allBuys, doingOf: doingOf, spendKey: spendKey, actKeys: actKeys, spendsOf: spendsOf, approvedSpend: approvedSpend, approvedResearch: approvedResearch, budgetLeft: budgetLeft, approveBlock: approveBlock, trimApprovals: trimApprovals, researchOf: researchOf, inZone: inZone, zoneCells: zoneCells, satUsed: satUsed, satShot: satShot, seatOfType: seatOfType, seatOrders: seatOrders, seatTeam: seatTeam, eventsFor: eventsFor, stateFromView: stateFromView, satTurn: satTurn, satBox: satBox, shootsAir: shootsAir, airborne: airborne, friendlyLand: friendlyLand,
  /* week 3 */
  FOCUS: FOCUS, focusOf: focusOf, COAS: COAS, coaOf: coaOf, setCoa: setCoa, PERKS: PERKS, perkInfo: perkInfo, perkArt: perkArt, perkOf: perkOf, setPerk: setPerk, garrisonCost: garrisonCost, moeOf: moeOf,
  APPROVE: APPROVE, BUILDINGS: BLD, UPGRADES: UPG, ITEMS: ITEMS, INJECTS: INJ, DECOY_LOOKS: SF.DECOY_LOOKS,
  unitCost: unitCost, upgCost: upgCost, has: has, active: active, buyInfo: buyInfo, catalog: catalog, placesFor: placesFor,
  BASE_SLOTS: BASE_SLOTS, baseIdOf: baseIdOf, baseSpotOk: baseSpotOk, basesOk: basesOk, setBases: setBases, defaultBases: defaultBases, homeCell: homeCell,
  placeName: placeName, placeAt: placeAt, incomeFor: incomeFor, researchFor: researchFor, projected: projected, fieldAt: fieldAt, fieldCells: fieldCells, islandOwner: islandOwner, isCoast: isCoast,
  closedToAir: closedToAir, noStrikeAt: noStrikeAt, aaRangeOf: aaRangeOf, samRangeOf: samRangeOf, buildings: buildings, SAM_MODES: SAM_MODES, SAM_MODE_KEYS: SAM_MODE_KEYS, samMode: samMode, samHidden: samHidden, postureLocked: postureLocked, lockPosture: lockPosture, payFocus: payFocus, focusPaid: focusPaid, addUnit: addUnit, cargoOf: cargoOf, cargoUnits: cargoUnits, loadable: loadable, sameLoad: sameLoad, garrisonUnitsAboard: garrisonUnitsAboard, cargoCap: cargoCap, garrisonsAboard: garrisonsAboard, aboardSam: aboardSam, cargoEmpty: cargoEmpty, loadWhy: loadWhy, lockCargo: lockCargo, magOf: magOf, magMax: magMax, reloadWhy: reloadWhy, reloadsFor: reloadsFor, interceptRangeOf: interceptRangeOf, fighterUp: fighterUp,
  SUPPLY_RUN: SUPPLY_RUN, deliverWorth: deliverWorth, aboardList: aboardList, TANK_MOVE: TANK_MOVE, tankerFor: tankerFor, LINK_REACH: LINK_REACH, linkSensor: linkSensor, linkFighter: linkFighter,
  POINTS: POINTS, pointOf: pointOf, dpNow: dpNow, dpWhy: dpWhy, dpName: dpName, dpPlan: dpPlan, dpBoard: dpBoard, dpDay: dpDay, ADVS: ADVS, ADV_JET: ADV_JET, advOf: advOf, learned: learned, takeAdv: takeAdv, marksFor: marksFor,
  releaseInject: releaseInject, endNow: endNow, resultOf: resultOf, isAir: isAir,
  /* bases, perks and percent (22 Dec 2026) */
  BASE_HP: BASE_HP, OUTPOST_MAX: OUTPOST_MAX, addOutpost: addOutpost, addBase: addBase, outpostWhy: outpostWhy, outpostCells: outpostCells, queuedOutposts: queuedOutposts, outpostCost: outpostCost, bigLoad: bigLoad,
  hasPerk: hasPerk, stepsOf: stepsOf, satTaken: satTaken, satShots: satShots, satLeft: satLeft, satAreas: satAreas, satCap: satCap, satAims: satAims, satTake: satTake,
  /* gameplay review (21 Dec 2026) */
  damaged: damaged, rtbCell: rtbCell, fixCost: fixCost, FIX_HP: FIX_HP, baseHurt: baseHurt, fixTeam: fixTeam, fixWhy: fixWhy, SCORE: SCORE, killPts: killPts, casOk: casOk,
  /* week 5: ground types */
  TILES: SF.TILES, tileAt: tileAt, cityAt: cityAt, landingOk: landingOk, effectArea: effectArea, inEffect: inEffect, islandEffect: islandEffect
};
/* every call that gets a state or a view plays on that match's map */
Object.keys(Engine).forEach(function (k) {
  var f = Engine[k];
  if (typeof f !== "function" || k === "useMap" || k === "mapKey" || k === "newGame") return;
  Engine[k] = function (a) { if (a && typeof a === "object" && Array.isArray(a.units)) useMap(a.map || null, a.perks || null); return f.apply(this, arguments); };
});
root.SFEngine = Engine;
if (typeof module !== "undefined" && module.exports) module.exports = Engine;
})(typeof window !== "undefined" ? window : globalThis);
