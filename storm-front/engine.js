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
var QUAKE = 2;   /* the earthquake's damage to every base and Outpost (Captain Russell, 27 Dec 2026; it was 1) */
var DAYS = {min: 8, max: 15, def: 12};
function useMap(spec, perks, days) {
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
  SC.turns = days || DAYS.def;   /* the match's own length, for the mission, the packet and the planning text */
  return SC;
}
/* A saved match on a random map made before the board grew to 14 rows (22 Dec 2026) would redraw as a different
   map, so the pages start fresh instead. Classic only gained rows in the south and still loads. */
/* Matches saved under older rules (before cyber left the game and the A6 joined the A2, 24 Dec 2026) start fresh too. */
var RULES = 16;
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
/* Map coordinates (Captain Russell, 1 Jan 2027): a letter for the column and a number for the row, like a chess board,
   with 1 at the bottom: A1 is the bottom left tile. */
function coord(x, y) { return String.fromCharCode(65 + x) + (SC.h - y); }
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
   sensors: Enhanced Sensors, +1 vision and +1 reach. rapid: Rapid Deployment, two missiles at each target.
   (Rapid Deployment replaced Hit and Run on 25 Dec 2026, Captain Russell; an old save's "scoot" reads as it.)
   (The Stealth posture left the game on 25 Dec 2026, Captain Russell.) */
var SAM_MODES = {
  sensors: {name: "Enhanced Sensors", fx: "Sees and shoots 1 tile farther", text: "It sees and shoots 1 tile farther. Its radar is on, so the enemy can see it from 2 tiles farther than usual."},
  rapid: {name: "Rapid Deployment", fx: "Two missiles at each target", text: "It fires two missiles at each target, so a 55% shot hits about 80% of the time, but it runs out of missiles twice as fast."}
};
var SAM_MODE_KEYS = ["sensors", "rapid"];
function samMode(u) { var m = u && u.mode; if (m === "scoot") m = "rapid"; return SAM_MODES[m] ? m : "sensors"; }
/* SAM missiles (Captain Russell, 21 Dec 2026): a battery holds magMax missiles; each shot or intercept uses one.
   The A4/A7 hands out the day's reloads. */
function reloadsFor(st, side) { return 2 + buildings(st, side, "wsa").length; }
/* A posture is locked in like the main effort (Captain Russell, 21 Dec 2026): it takes effect the moment it is locked
   and can't change again until the next day. The host writes it onto the live game. */
/* Enhanced Sensors sees and shoots farther only for the day it is locked in (or ordered), like the Intelligence main effort
   (Captain Russell, 25 Dec 2026); the next day it is picked again. */
function sensing(st, u) { return postureLocked(st, u) && !!def(u).sam && samMode(u) === "sensors"; }
function rapidFire(st, u) { return postureLocked(st, u) && !!def(u).sam && samMode(u) === "rapid"; }
function postureLocked(st, u) { return !!(u && u.modeDay === st.turn); }
function lockPosture(st, side, id, mode) {
  var u = unitById(st, id), d = u && def(u);
  if (!u || !u.alive || u.side !== side || !d || !d.sam || u.type === "decoy" || !SAM_MODES[mode] || postureLocked(st, u)) return false;
  u.mode = mode; u.modeDay = st.turn; return true;
}
/* Airlift cargo (Captain Russell, 21 Dec 2026): an airlifter starts empty. On or off a base it loads infantry
   and engineer teams (1 space each) or a SAM battery (2 spaces) from that cell, and the choice is LOCKED IN like a SAM posture: it takes effect
   at once and stays aboard until it lands. Infantry are real units bought in Force Development (Captain Russell,
   21 Dec 2026: no troops from thin air); a packed unit rides with the airlifter and can't fire, move or be seen.
   u.cargo is the list of unit ids aboard (null when empty); each packed unit has aboard = the airlifter's id. */
function cargoOf(u) { return Array.isArray(u.cargo) ? u.cargo : u.cargo && u.cargo !== "garrison" ? [u.cargo] : []; }
function cargoUnits(st, u) { return cargoOf(u).map(function (id) { return unitById(st, id); }).filter(function (q) { return q && q.alive && q.aboard === u.id; }); }
function cargoCap(st, u) { var d = def(u); return d && d.carry ? d.carry + (has(st, u.side, "lift") ? 1 : 0) : 0; }
function garrisonUnitsAboard(st, u) { return cargoUnits(st, u).filter(function (q) { return q.type === "garrison"; }); }
function garrisonsAboard(st, u) { return garrisonUnitsAboard(st, u).length; }
/* a SAM battery or an engineer team: it lands on its own land, or an island the enemy isn't alone on. */
function bigLoad(q) { return !!q && q.type !== "decoy" && !!(def(q).sam || def(q).eng); }
/* Spaces a load takes (Captain Russell, 26 Dec 2026): a SAM battery 2, so with Strategic airlift an infantry unit or a team flies with it. */
function spaceOf(q) { return def(q).sam ? 2 : 1; }
function spacesOf(qs) { return qs.reduce(function (n, q) { return n + spaceOf(q); }, 0); }
function bigsAboard(st, u) { return cargoUnits(st, u).filter(bigLoad); }
function aboardSam(st, u) { return bigsAboard(st, u)[0] || null; }
function cargoEmpty(st, u) { return !cargoUnits(st, u).length; }
/* Spaces still free (Captain Russell, 25 Dec 2026): a part-loaded C-17 with Strategic airlift takes a second load. */
function cargoRoom(st, u) { return Math.max(0, cargoCap(st, u) - spacesOf(cargoUnits(st, u))); }
function loadList(what) { return (Array.isArray(what) ? what : what ? [what] : []).map(String).filter(function (id, i, a) { return a.indexOf(id) === i; }); }
/* The big loads an airlifter sets down today (order lift): one unit id, or a list when a SAM and a team land together. */
function liftOrder(ids) { return ids.length > 1 ? ids : ids[0]; }
function sameLoad(a, b) { return loadList(a).slice().sort().join() === loadList(b).slice().sort().join(); }
/* Is a unit close enough to load: in the airlifter's own cell, or anywhere on the same base (its tile or its buildings' tiles)? */
function inReachOf(st, u, q) {
  if (q.x === u.x && q.y === u.y) return true;
  var p = q.x != null && u.x != null && padAt(st, u.side, u.x, u.y); return !!p && padAt(st, u.side, q.x, q.y) === p;
}
/* Units this airlifter could load, on a base or off one (Captain Russell, 25 Dec 2026): its side's infantry and SAM batteries, not already aboard. */
function loadable(st, u) {
  return st.units.filter(function (q) { return q.alive && q.side === u.side && !q.aboard && !q.work && inReachOf(st, u, q) && (q.type === "garrison" || bigLoad(q)); }).sort(function (p, q) { return +p.id.slice(1) - +q.id.slice(1); });
}
/* An engineer team or a SAM battery its own seat already gave a job today isn't cargo (Captain Russell, 27 Dec 2026: they are
   the A4/A7's troops, so the two seats talk first). A posture alone doesn't count. */
function busyToday(q, orders) {
  var o = q && bigLoad(q) && orders && orders.units && orders.units[q.id];
  return !!(o && (o.to || o.op || o.site || o.fix || o.fire));
}
function loadWhy(st, side, u, what, orders) {
  var d = u && def(u), ids = loadList(what), on = u ? cargoOf(u) : [];
  if (!u || !u.alive || u.side !== side || !d || !d.carry) return "Only an airlifter loads cargo.";
  if (damaged(u)) return "Damaged: it can't load until it is repaired.";
  if (!cargoRoom(st, u)) return "Already loaded: land the cargo first.";
  if (ids.length && ids.every(function (id) { return on.indexOf(id) >= 0; })) return "Already aboard.";
  ids = ids.filter(function (id) { return on.indexOf(id) < 0; });   /* what is aboard stays; the rest is added to it */
  if (!ids.length) return "Pick an infantry unit, a SAM battery or an engineer team here.";
  var qs = ids.map(function (id) { return unitById(st, id); });
  for (var i = 0; i < qs.length; i++) {
    var q = qs[i];
    if (!q || !q.alive || q.side !== side || !(q.type === "garrison" || bigLoad(q))) return "Pick your own infantry, SAM batteries or engineer teams.";
    if (q.work) return q.label + " is at work.";
    if (!inReachOf(st, u, q)) return q.label + " must be in the same tile or on the same base.";
    if (q.aboard) return q.label + " is already aboard.";
    if (busyToday(q, orders)) return "The A4/A7 has orders for " + q.label + " today.";
  }
  if (spacesOf(qs) > cargoRoom(st, u)) return "It has " + cargoCap(st, u) + " spaces. A SAM battery takes 2, an infantry unit or engineer team 1.";
  return "";
}
/* orders: the side's draft. A unit loses the orders it had once it is packed (it rides along now). anyway: nobody
   plays the A4/A7, so its teams' orders don't hold the airlifter up. */
function lockCargo(st, side, id, what, orders, anyway) {
  var u = unitById(st, id); if (loadWhy(st, side, u, what, anyway ? null : orders)) return false;
  var had = cargoUnits(st, u).map(function (q) { return q.id; }), ids = loadList(what).filter(function (id) { return had.indexOf(id) < 0; });
  u.loadDay = st.turn; u.cargo = had.concat(ids);
  ids.forEach(function (q) { var t = unitById(st, q); t.aboard = u.id; t.x = u.x; t.y = u.y; if (orders && orders.units) delete orders.units[q]; });
  return true;
}
/* Take one unit off an airlifter where it is (an infantry unit landing, a SAM set up). */
function unload(st, a, q) {
  q.aboard = null; q.x = a.x; q.y = a.y;
  var left = cargoOf(a).filter(function (id) { return id !== q.id; });
  a.cargo = left.length ? left : null;
}
/* Where an airlifter can set a unit down (Captain Russell, 25 Dec 2026: a loaded team was stuck aboard until it reached
   an island): its own land, home coast included, or an island (Captain Russell, 26 Dec 2026: with nobody on it, or your own
   troops ashore). Only an infantry unit lands where the enemy is alone, and that is a landing at day end (order drop). */
function setDownWhy(st, side, q, x, y) {
  var b = baseAt(st, x, y), isl = islandAt(x, y);
  if (b && b.side === side) return "";
  if (!friendlyLand(st, side, x, y)) return isl ? "The enemy is on " + isl.name + ". Land an infantry unit there first." : "End the move on an island or your own land.";
  return "";
}
/* Unload one unit right where the airlifter is, at once. */
function unloadNow(st, side, id, qid) {
  var a = unitById(st, id), q = unitById(st, qid);
  if (!a || !a.alive || a.side !== side || !q || !q.alive || q.aboard !== a.id || setDownWhy(st, side, q, a.x, a.y)) return false;
  unload(st, a, q); return true;
}
function magOf(u) { var d = def(u); return d && d.sam ? (u.ammo == null ? d.mag || 4 : u.ammo) : null; }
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

/* the lowest roll of 1 to 100 that hits at a given chance */
function rollFor(pct) { return 101 - pct; }
/* The odds table: every attack is one roll against a chance set by its net step. */
function pctFor(net) { return net <= 0 ? 10 : Math.min(95, 10 + 15 * net); }

/* ---------- week 3 helpers: prices, upgrades, buildings, fields, effects ---------- */
var BLD = SF.BUILDINGS || {}, UPG = SF.UPGRADES || {}, ITEMS = SF.ITEMS || {}, INJ = SF.INJECTS || [];
var APPROVE = SF.APPROVE != null ? SF.APPROVE : 6;   /* 0 = the JFACC approves every use of supply */
/* The main effort (Captain Russell, 13 Dec 2026: an area of the fight, not a map sector): one focus a turn, each a
   boost for that day only. Since 18 Dec 2026
   (Captain Russell) the A5/A9 sets it, its only job during execution, so the boosts are doubled. */
var FOCUS = [
  {k: "burn", name: "Afterburners", fx: "Today only: every aircraft moves 1 tile farther, with 1 more fuel range", text: "Today only: every one of your aircraft moves 1 tile farther, and its fuel range is 1 longer."},
  {k: "research", name: "Research", fx: "+5 XP", text: "+5 XP the moment it is locked in, half a research point."},
  {k: "isr", name: "Intelligence", fx: "Today only: every unit and base sees 2 tiles farther", text: "Today only: everything that spots for you sees 2 tiles farther, on the map as soon as the A5/A9 locks it in: every aircraft, drone, SAM, infantry and base."},
  {k: "logistics", name: "Logistics", fx: "+4 supply", fxSup: 4, text: "+4 supply the moment it is locked in."},
  {k: "show", name: "Show of force", fx: "+1 VP", text: "+1 VP the moment it is locked in."}
];
var FOCUS_KEYS = FOCUS.map(function (f) { return f.k; });
/* The staff's course of action (Captain Russell, 23 Dec 2026: the schemes of maneuver are the COAs, and the six
   abilities that used to be called COAs are perks). Both sides pick from the same five, the ones they also read the
   enemy by (most likely and most dangerous). A COA never changes the dice: it is the plan the staff briefs and follows,
   and the computer staff's game plan. The target of each one and its arrows are in plan.js (SCH). */
var COAS = {
  hop: {name: "Island hop", text: "Build Outposts on the islands one at a time, in order.", risk: "Airlifters have no weapons. If the sky isn't clear, they get shot down on the way in."},
  sweep: {name: "Sweep, then seize", text: "Win the air first, then land infantry and engineers.", risk: "Fighters can't claim islands. Sweep too long and the enemy lands first."},
  base: {name: "Strike their base", text: "Hit their Outposts, their SAMs and their Main Base.", risk: "Their bases stay hidden until you find them, and SAMs guard them."},
  turtle: {name: "Turtle defense", text: "Hold close to home and let them come to you.", risk: "Defense doesn't claim islands. Wait too long and the enemy scores them."},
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
/* The side's perk: one ability that lasts the whole match, picked and controlled by the JFACC (28 Dec 2026). Each side has
   its own list (Captain Russell, 25 Dec 2026: three a side, unique to each; one is settled so far and PERK_SLOTS leaves room
   on the Perk step for the rest). The White Cell laptop sets it when day 1 starts; test mode at the pick. The enemy never
   sees which one you picked, only the list. foe: the same line read from the other side. unit: the free unit it brings. st.sidePerk, not st.perks, which holds the islands' bonuses. */
var PERK_SLOTS = 3;
var PERKS = [
  {k: "cyber", side: "usa", name: "Offensive Cyber Team", fx: "Takes every Chinese SAM offline for 2 days, once a match",
    effect: "Once a match, the JFACC takes every Chinese SAM offline for 2 days.",
    foe: "Once a match, their JFACC can take every one of your SAMs offline for 2 days."},
  {k: "fleet", side: "china", unit: "boat", name: "Fishing Fleet", fx: "A free boat that scouts at sea",
    effect: "You start with a free fishing boat. It moves 3 tiles a day at sea and sees 2 tiles. The USA can see it but can't fire on it.",
    foe: "They start with a free fishing boat. It moves 3 tiles a day at sea and sees 2 tiles. You can see it but can't fire on it."}
];
function perkInfo(k, side) { return PERKS.filter(function (p) { return p.k === k && (!side || p.side === side); })[0] || null; }
function perksFor(side) { return PERKS.filter(function (p) { return p.side === side; }); }
function perkArt(k, side) { return "perk-" + k + "-" + side + ".webp"; }
/* a perk that left the game, or the other side's, in an older save counts as none */
function perkOf(st, side) { var k = st && st.sidePerk ? st.sidePerk[side] : null; return k && perkInfo(k, side) ? k : null; }
function hasPerk(st, side, k) { return perkOf(st, side) === k; }
function setPerk(st, side, k) {
  var p = perkInfo(k, side); if (!p) return false;
  if (!st.sidePerk) st.sidePerk = {usa: null, china: null};
  if (!perkOf(st, side)) {
    st.sidePerk[side] = k;
    if (p.unit) addUnit(st, side, p.unit, launchCell(st, side));
  }
  return st.sidePerk[side] === k;
}
/* The USA's Offensive Cyber Team perk (Captain Russell, 28 Dec 2026): once a match the JFACC takes every enemy SAM offline, at
   once, for the rest of that day and all of the next. A SAM that is down can't fire, intercept or see; it can still move and
   be airlifted. Point defense goes down with it; infantry, fighters and the DF-26 don't use the network. Both sides are told
   right away. st.cyber = {by, turn} stays for the rest of the match, so the ability can't be used twice. */
var CYBER_DAYS = 2;
function cyberReady(st, side) { return hasPerk(st, side, "cyber") && !st.cyber && !st.over; }
function useCyber(st, side) {
  if (!cyberReady(st, side)) return false;
  st.cyber = {by: side, turn: st.turn}; return true;
}
/* Are this side's SAMs down on a day (today by default)? */
function samsDown(st, side, turn) { var c = st.cyber, t = turn || st.turn; return !!c && c.by !== side && t >= c.turn && t < c.turn + CYBER_DAYS; }
function samDown(st, u) { return !!def(u).sam && samsDown(st, u.side); }
/* Where a side's boat puts to sea: the open water nearest its Main Base, on the side toward the enemy. */
function launchCell(st, side) {
  var b = mainBase(st, side), e = mainBase(st, OTHER[side]), best = null, sea = openSea();
  Object.keys(sea).forEach(function (k) {
    var c = k.split(",").map(Number), n = dist(b.x, b.y, c[0], c[1]) * 100 + (e ? dist(e.x, e.y, c[0], c[1]) : 0);
    if (!best || n < best.n) best = {n: n, c: c};
  });
  return best ? best.c : [b.x, b.y];
}
/* the largest stretch of connected sea, so a boat never starts in a landlocked pocket */
function openSea() {
  var seen = {}, top = {}, n = 0;
  for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) {
    if (seen[key(x, y)] || !seaCell(x, y)) continue;
    var got = spread(x, y, SC.w * SC.h, seaCell), m = Object.keys(got).length;
    Object.keys(got).forEach(function (k) { seen[k] = true; });
    if (m > n) { n = m; top = got; }
  }
  return top;
}
function mainBase(st, side) { var id = Object.keys(st.bases).filter(function (k) { return st.bases[k].side === side && st.bases[k].kind === "main"; })[0]; return id ? st.bases[id] : null; }
function garrisonCost(st, side) { return unitCost(st, side, "garrison"); }

var FOCUS_NOW = null; /* set only while a day resolves its sensors */
/* Modernization is the A5/A9's talent tree, one a side (Captain Russell, 25 Dec 2026): one research point a talent, earned by
   filling the XP bar (xpFor). China's Mass production takes 1 off every unit, never below 1: no unit is free (Captain Russell, 25 Dec 2026). */
function unitCost(st, side, type) { return Math.max(1, UNITS[type].cost - (has(st, side, "massprod") ? 1 : 0)); }
function researchOf(st, side) { return (st.research && st.research[side]) || 0; }
/* Is this talent working? One point each, no ranks (Captain Russell, 25 Dec 2026). */
function has(st, side, k) { return !!(st.upgrades && st.upgrades[side] && st.upgrades[side].done[k]); }
/* Why the A5/A9 can't pick this talent now, or "": "side" (the other side's), "max", "req" (the one above it comes first) or "points". */
function learnWhy(st, side, k) {
  var u = UPG[k]; if (!u || st.over) return "max";
  if (u.side !== side) return "side";
  if (has(st, side, k)) return "max";
  if (u.req && !has(st, side, u.req)) return "req";
  return researchOf(st, side) < 1 ? "points" : "";
}
/* The A5/A9 picks a talent: one research point, at once and for good, on either side. It needs no building, no
   request and no approval (Captain Russell, 25 Dec 2026). */
function learn(st, side, k) {
  if (learnWhy(st, side, k)) return false;
  var up = st.upgrades[side]; st.research[side] -= 1;
  up.log = (up.log || []).concat([{k: k, turn: st.turn}]);   /* what was picked when, for the Today tab */
  up.done[k] = 1;
  /* a talent can bring units: count of them, 1 if it doesn't say */
  for (var n = UPG[k].unit ? UPG[k].count || 1 : 0; n > 0; n--) {
    addUnit(st, side, UPG[k].unit, mainBase(st, side));
  }
  if (k === "heavy") living(st, side).forEach(function (u) { if (def(u).salvos) u.salvos = Math.min(salvoCap(st, u), (u.salvos || 0) + 1); });
  if (k === "swing") living(st, side).forEach(function (u) { if (def(u).multirole) u.swing = true; });
  return true;
}
/* Cruise missile salvos a bomber carries when full (Heavier loads: 1 more) */
function salvoCap(st, u) { var d = def(u); return d.salvos ? d.salvos + (has(st, u.side, "heavy") ? 1 : 0) : 0; }
/* XP fills the bar; each full bar is one research point. Returns the points earned. */
var XP = SC.xp;
function xpOf(st, side) { return (st.xp && st.xp[side]) || 0; }
function gainXp(st, side, n) {
  if (!st.xp) st.xp = {usa: 0, china: 0};
  var t = xpOf(st, side) + n, p = Math.floor(t / XP.bar);
  st.xp[side] = t % XP.bar; st.research[side] = researchOf(st, side) + p;
  return p;
}
function active(st, k, side) {
  return (st.effects || []).filter(function (e) { return e.k === k && st.turn >= e.from && st.turn <= e.to && (side == null || !e.side || e.side === side); });
}
function inArea(a, x, y, n) { return !!a && x >= a[0] && x < a[0] + n && y >= a[1] && y < a[1] + n; }
/* An area is a square block [left, top, size] or a hex patch [x, y, radius, "hex"] (the satellite photo, the typhoon): every cell within that many steps of the centre. */
function inZone(a, x, y, n) { if (!a) return false; return a[3] === "hex" ? dist(a[0], a[1], x, y) <= a[2] : inArea(a, x, y, a[2] || n || 4); }
function zoneCells(a, n) {
  var out = [], x, y; if (!a) return out;
  if (a[3] === "hex") { for (y = a[1] - a[2]; y <= a[1] + a[2]; y++) for (x = a[0] - a[2] - 1; x <= a[0] + a[2] + 1; x++) if (inBoard(x, y) && dist(a[0], a[1], x, y) <= a[2]) out.push([x, y]); }
  else { var k = a[2] || n || 4; for (y = a[1]; y < a[1] + k; y++) for (x = a[0]; x < a[0] + k; x++) if (inBoard(x, y)) out.push([x, y]); }
  return out;
}
/* The typhoon moves: it carries a path, one [x, y, radius] per day; effectArea gives the hex patch for a day. */
function effectArea(e, turn) {
  if (e.path) { var p = e.path[Math.max(0, Math.min(e.path.length - 1, turn - e.from))]; return p ? [p[0], p[1], p[2], "hex"] : null; }
  return e.area || null;
}
function inEffect(st, k, x, y, side) { return active(st, k, side).some(function (e) { var a = effectArea(e, st.turn); return !!a && (e.path ? inZone(a, x, y) : inZone(a, x, y, 3)); }); }
/* ---------- the ten injects' rules (Captain Russell, 25 Dec 2026: fewer cards, each one felt by both sides) ---------- */
/* Typhoon: an aircraft that ends the day inside it is lost, on the ground or in the air */
function inStorm(st, x, y) { return inEffect(st, "typhoon", x, y); }
/* Solar storm: a satellite photo is a single cell */
function solarStorm(st) { return active(st, "solar").length > 0; }
/* Sea fog: over water, nothing sees or is seen past the next cell */
function seaFog(st, x, y) { return active(st, "seafog").length > 0 && seaCell(x, y); }
/* Fishing season: every unit over water shows to both sides */
function fishSeen(st, x, y) { return active(st, "fishing").length > 0 && seaCell(x, y); }
/* Tailwinds: every aircraft moves WIND cells farther. Fuel range: that much longer in a tailwind, shorter in a fuel shortage. */
var WIND = 2;
function windMove(st) { return active(st, "tailwind").length ? WIND : 0; }
/* Supercruise: the F-22 and F-35A move 1 farther, and their fuel range is 1 longer (Captain Russell, 26 Dec 2026) */
function cruises(st, u) { return (u.type === "f22" || u.type === "f35") && has(st, u.side, "cruise"); }
function windFuel(st) { return windMove(st) - (active(st, "shortage").length ? WIND : 0); }
/* World spotlight: everything the island nearest the middle of the map gives counts double until the match ends */
function spotOf(st, isl) { return st && isl && active(st, "spotlight").some(function (e) { return e.island === isl.id; }) ? 2 : 1; }
function middleIsland() {
  var d = function (i) { var n = i.cells.length, x = 0, y = 0; i.cells.forEach(function (c) { var m = hexMid(c[0], c[1]); x += m[0] / n; y += m[1] / n; }); return Math.hypot(x - mapW() / 2, y - mapH() / 2); };
  return SC.islands.slice().sort(function (a, b) { return d(a) - d(b) || (a.id < b.id ? -1 : 1); })[0] || null;
}
/* Allied reinforcements: each side picks one of the same three roles, and it is at its Main Base at once. ALLIES are the
   roles on offer, each side with its own system. A side that never picks gets the first one when the day ends. */
var ALLIES = [["f22", "j20"], ["f35", "j35"], ["b2", "h6k"], ["kc46", "yy20"], ["c17", "y20"], ["e3", "kj500"], ["rq4", "wz7"], ["patriot", "hq9"], ["redhorse", "cneng"]];
function alliesOf(st, side) {
  var a = st.ally; return a && a.turn === st.turn && a.opts[side] ? {turn: a.turn, opts: a.opts[side], pick: a.pick[side] || null} : null;
}
function allyPick(st, side, type) {
  var a = alliesOf(st, side); if (st.over || !a || a.pick || a.opts.indexOf(type) < 0) return null;
  st.ally.pick[side] = type;
  return addUnit(st, side, type, mainBase(st, side));
}

/* Who claims an island: the side with an Outpost on it (Captain Russell, 26 Dec 2026; an infantry unit alone did until then).
   An infantry unit protects the engineers and their Outpost, and fights any enemy ashore. */
function islandBase(st, isl) { for (var k in st.bases) { var b = st.bases[k]; if (islandAt(b.x, b.y) === isl) return b; } return null; }
/* "a Radar site", "an Outpost" */
function an(name) { return (/^[AEIO]/.test(name) ? "an " : "a ") + name; }
function islandOwner(st, isl) { var b = islandBase(st, isl); return b ? b.side : null; }
/* Does the side have an infantry unit ashore on the island? */
function ashore(st, side, isl) { return st.units.some(function (g) { return g.alive !== false && g.side === side && g.type === "garrison" && !g.aboard && g.x != null && islandAt(g.x, g.y) === isl; }); }
function onIsland(st, side, isl) { return islandOwner(st, isl) === side || ashore(st, side, isl); }
/* What an infantry unit ashore on the island attacks today (Captain Russell, 26 Dec 2026): enemy troops first, then an engineer
   team, then a SAM or another ground unit, then the enemy Outpost once nothing protects it. {unit} or {base}, or null. */
function groundFoe(st, side, isl) { return foeAmong(st, side, function (x, y) { return islandAt(x, y) === isl; }); }
/* On the mainland, either side's, an infantry unit attacks what is within 1 cell of it (Captain Russell, 28 Dec 2026:
   infantry may attack everything, the enemy Main Base included); on an island, anything on that island. */
function attackerFoe(st, a) {
  var isl = islandAt(a.x, a.y);
  return isl ? groundFoe(st, a.side, isl) : foeAmong(st, a.side, function (x, y) { return !islandAt(x, y) && dist(a.x, a.y, x, y) <= 1; });
}
/* The first thing to attack among the cells in reach: troops, engineers, other ground units, then with nobody left to
   protect them a base, then a building. {unit}, {base} or {b}. */
function foeAmong(st, side, inReach) {
  var them = OTHER[side], rank = function (q) { return q.type === "garrison" ? 0 : def(q).eng ? 1 : 2; };
  var foes = st.units.filter(function (q) { return q.alive !== false && q.side === them && !q.aboard && q.x != null && overGround(q) && def(q).kind !== "sea" && inReach(q.x, q.y); })
    .sort(function (p, q) { return rank(p) - rank(q) || p.hp - q.hp || (p.id < q.id ? -1 : 1); });
  if (foes[0]) return {unit: foes[0]};
  var base = Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === them && !b.out && inReach(b.x, b.y); })[0];
  if (base) return {base: base};
  var bld = allBuildings(st, them).filter(function (b) { return inReach(b.x, b.y); }).sort(function (p, q) { return bldHp(p) - bldHp(q) || (p.id < q.id ? -1 : 1); })[0];
  return bld ? {b: bld} : null;
}
/* The enemy's mainland, where an airlifter can land infantry to raid it. Only infantry. */
function raidCell(side, x, y) { return homeCell(OTHER[side], x, y); }
/* The enemy alone is on it: only an infantry unit can land there. Checked in full when the day resolves. */
function enemyAlone(st, side, isl) { return onIsland(st, OTHER[side], isl) && !onIsland(st, side, isl); }
/* What holding an island gives, in a few words for labels (Captain Russell, 20 Dec 2026: the benefits of each
   island were not apparent). The full rule is the island's note, printed in the packet. */
/* What holding an island gives, in two parts: the Victory Points every island scores (islandVp, a day and at the end) and
   its own benefit (islandBonus). islandPerk is both on one line, points first (Captain Russell, 22 Dec 2026: every place
   that says what an island gives shows its Victory Points too). */
/* st (a state or a view, optional): the World spotlight inject doubles its island */
function islandVp(isl, st) { return (isl && isl.bonus === "capital" ? SCORE.capital : SCORE.island) * spotOf(st, isl); }
function islandSupply(isl, st) { return (SC.income.island + (isl.income || 0)) * spotOf(st, isl); }
function islandXp(isl, st) { return (XP.island + (isl.bonus === "lab" ? XP.lab : 0)) * spotOf(st, isl); }
function islandBonus(isl, st) {
  if (!isl) return "";
  var d = ISL_BONUS[isl.bonus], two = spotOf(st, isl) > 1, sup = "+" + islandSupply(isl, st) + " supply a day", l = d && (two ? d.label2 : d.label);
  return !d ? sup : isl.bonus === "port" ? l : l + ", " + sup;
}
function islandPerk(isl, st) { return isl ? islandVp(isl, st) + " VP a day, " + islandBonus(isl, st) : ""; }
function holdsBonus(st, side, b) { return SC.islands.some(function (i) { return i.bonus === b && st.islands[i.id] && st.islands[i.id].holder === side; }); }
function islandByBonus(b) { return SC.islands.filter(function (q) { return q.bonus === b; })[0] || null; }
function islandById(id) { return SC.islands.filter(function (q) { return q.id === id; })[0] || null; }
/* A place is a base id, "isl:<island id>" or "cell:x,y". */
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
  var bld = (st.buildings || []).filter(function (b) { return b.id === place; })[0]; if (bld) return "the " + SF.BUILDINGS[bld.kind].name; /* a unit bought today appears on its building's tile */
  if (place.indexOf("isl:") === 0) { var i = islandById(place.slice(4)); return i ? i.name : place; }
  var c = placeXY(st, place); return c ? placeOf(c[0], c[1]) : place;
}
/* Is this place still the side's to use (its base, an island it has an Outpost on, its own coast)? */
function placeIsOwn(st, side, place) {
  if (st.bases[place]) return st.bases[place].side === side;
  if (place.indexOf("isl:") === 0) { var i = islandById(place.slice(4)); return !!i && islandOwner(st, i) === side; }
  if (place.indexOf("cell:") === 0) { var c = placeXY(st, place); return isCoast(side, c[0], c[1]); }
  return false;
}
/* A building stands on its own tile (x, y) and serves one of its side's bases (place), so it falls with an Outpost it serves.
   left: days of work still to do; until then it is only a site. allBuildings counts sites too, buildings only what works. */
function allBuildings(st, side) { return (st.buildings || []).filter(function (b) { return b.alive && BLD[b.kind] && (!side || b.side === side); }); }
function buildingAt(st, x, y, side) { return allBuildings(st, side).filter(function (b) { return b.x === x && b.y === y; })[0] || null; }
function buildings(st, side, kind, place) {
  return allBuildings(st, side).filter(function (b) { return !b.left && !b.stale && (!kind || b.kind === kind) && (!place || b.place === place); });
}
function hasB(st, side, kind, place) { return buildings(st, side, kind, place).some(function (b) { return placeIsOwn(st, side, b.place); }); }
/* The side's base this cell belongs to: the base's own tile, or the tile of a building that stands at it. Returns its id or null. */
function padAt(st, side, x, y) {
  var b = baseAt(st, x, y); if (b) return b.side === side ? b.id : null;
  var q = buildingAt(st, x, y, side); return q && !q.left && !q.stale && st.bases[q.place] && placeIsOwn(st, side, q.place) ? q.place : null;
}
/* Buildings that make aircraft have their own ramp (Captain Russell, 27 Dec 2026: units appear at the building that made them). */
var RAMP = {}; Object.keys(UNITS).forEach(function (t) { if (UNITS[t].kind === "air" && UNITS[t].needs) RAMP[UNITS[t].needs] = true; });
/* A field is where the side's aircraft refuel and park: its Main Base, its Outposts and the ramps of the buildings that make
   aircraft. Returns the id of the base it belongs to, or null. */
function fieldAt(st, side, x, y) {
  var p = padAt(st, side, x, y); return p && (baseAt(st, x, y) || RAMP[buildingAt(st, x, y, side).kind]) ? p : null;
}
/* Fuel farm (Captain Russell, 26 Dec 2026): an aircraft that launches from its base moves 2 more and has 2 more fuel range that day. */
var FARM = 2;
function farmBoost(st, u) { var p = isAir(u) && u.parked && fieldAt(st, u.side, u.x, u.y); return p && hasB(st, u.side, "fuelfarm", p) ? FARM : 0; }
function fieldCells(st, side) {
  var out = [];
  Object.keys(st.bases).forEach(function (k) { var b = st.bases[k]; if (b.side === side) out.push([b.x, b.y]); });
  buildings(st, side).forEach(function (b) { if (RAMP[b.kind] && fieldAt(st, side, b.x, b.y)) out.push([b.x, b.y]); });
  return out;
}
/* Aircraft on one of their side's fields are parked. Anywhere else (their base was destroyed) they are in the air again and need
   fuel like any other. A ramp that finishes under an aircraft parks it (Captain Russell's full review, 1 Jan 2027: it stayed in
   the air over its own ramp, with no repair or reload, and could still be shot at). */
function offFields(st) {
  living(st).forEach(function (u) { if (isAir(u) && u.x != null) u.parked = !!fieldAt(st, u.side, u.x, u.y); });
}
function nearField(st, side, x, y) {
  return fieldCells(st, side).reduce(function (m, c) { return Math.min(m, dist(x, y, c[0], c[1])); }, 99);
}

/* ---------- a new game ---------- */
function shuffled(list, rnd) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
/* How many days the match runs (Captain Russell, 25 Dec 2026): the White Cell sets it, 8 to 15, before day 1. */
function cleanDays(n) { n = Math.round(+n); return n ? Math.max(DAYS.min, Math.min(DAYS.max, n)) : DAYS.def; }
function setDays(st, n) {
  if (st.turn !== 1 || st.over || (st.history || []).length) return false;
  st.turns = SC.turns = cleanDays(n); return true;
}
function newGame(opts) {
  opts = opts || {};
  var map = opts.map && MAPGEN ? MAPGEN.resolveSpec(opts.map) : null;
  useMap(map);
  /* opts.perks: "map" keeps the map's own bonuses (the engine tests), an object sets them, else dealt */
  var perks = opts.perks === "map" ? null : opts.perks && typeof opts.perks === "object" ? opts.perks : dealPerks(opts.seed != null ? String(opts.seed) : String(Date.now()));
  useMap(map, perks, cleanDays(opts.days));
  var st = {
    v: 1, rules: RULES, scenario: SC.id, rows: SC.h, map: map, perks: perks, turn: 1, turns: SC.turns, over: false, winner: null,
    seed: opts.seed != null ? String(opts.seed) : String(Date.now()),
    supply: clone(SC.startSupply), research: clone(SC.startResearch || {usa: 0, china: 0}), xp: {usa: 0, china: 0}, vp: {usa: 0, china: 0}, coa: {usa: null, china: null}, basesSet: {usa: false, china: false}, sidePerk: {usa: null, china: null}, moe: {usa: [], china: []},
    bases: {}, islands: {}, units: [], known: {usa: {}, china: {}}, satNow: {}, satBlind: {},
    upgrades: {usa: {done: {}}, china: {done: {}}},
    buildings: [], effects: [], injects: [], deck: [], lastInject: 0,
    history: [], nextId: 1
  };
  st.deck = shuffled(INJ.map(function (c) { return c.k; }), rngFor(st.seed, "deck"));
  SC.bases.forEach(function (b) {
    addBase(st, b).stock = (SC.salvoStock && SC.salvoStock[b.id]) || 0;
  });
  SC.islands.forEach(function (i) { st.islands[i.id] = {id: i.id, holder: null}; });
  SIDES.forEach(function (side) { SC.start[side].forEach(function (row) { addUnit(st, side, row[0], row[1] ? st.bases[row[1]] : null); }); });
  SIDES.forEach(function (s) { remember(st, s, visibility(st, s, null)); });
  return st;
}
/* ---------- bases (Captain Russell, 22 Dec 2026) ----------
   Each side starts with its Main Base only and builds Outposts during the match. A base has hit points: strikes and
   missiles wear it down. An Outpost that falls is gone with everything built on it. A Main Base destroyed ends the match on the
   spot: the side that destroyed it wins, whatever the points say (Captain Russell, 24 Dec 2026). */
var BASE_HP = {main: 6, forward: 3}, OUTPOST_MAX = 3, FIX_HP = 2, BLD_HP = 2, MAKE = 2, REACH = {main: 2, forward: 1};
function addBase(st, b) {
  return (st.bases[b.id] = {id: b.id, side: b.side, kind: b.kind, name: b.name, x: b.x, y: b.y, hp: BASE_HP[b.kind], out: false,
    runway: "open", posture: "ready", stock: 0});
}
/* An Outpost is gone, with every building on it (returns how many). */
function dropBase(st, b) {
  var there = buildings(st, b.side, null, b.id).length;
  (st.buildings || []).forEach(function (q) { if (q.place === b.id) q.alive = false; });
  delete st.bases[b.id];
  st.units.forEach(function (u) { if (u.alive && isAir(u) && u.parked && u.x === b.x && u.y === b.y) u.parked = !!fieldAt(st, u.side, u.x, u.y); });
  return there;
}
/* A new Outpost, numbered in the order the side built them. */
function addOutpost(st, side, x, y) {
  st.outposts = st.outposts || {usa: 0, china: 0};
  var n = ++st.outposts[side];
  return addBase(st, {id: (side === "usa" ? "usa-o" : "cn-o") + n, side: side, kind: "forward", name: SIDE_NAME[side] + " Outpost " + n, x: x, y: y});
}
/* A side has OUTPOST_MAX Outposts at a time, standing or in work, wherever it likes (Captain Russell, 1 Jan 2027: no limit on home
   land or to an island; a second one on an island pays nothing more, so nobody gains by it). Work already paid for still
   finishes (a match saved before the cap). Why one can't go here, or "" if it can: the side's own home land or an island
   without an enemy Outpost or enemy troops alone on it, not in a city, at least 2 cells from its other bases. queued: cells other
   teams start on today; me: the team that asks, so its own site doesn't count against it. */
function outpostWhy(st, side, x, y, queued, me) {
  if (!inBoard(x, y)) return "Pick a tile on the map.";
  var isl = islandAt(x, y), q = (queued || []).concat(living(st, side).filter(function (t) { return atOutpost(t) && t.id !== me; }).map(function (t) { return [t.x, t.y]; }));
  var own = Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === side; });
  if (!isl && !homeCell(side, x, y)) return tileAt(x, y) === "sea" ? "Open sea. An Outpost needs an island or your own home land." : "Only on an island or your own home land.";
  if (isl && islandOwner(st, isl) === OTHER[side]) return "The enemy has an Outpost on " + isl.name + ".";
  if (isl && !friendlyLand(st, side, x, y)) return "Enemy troops are on " + isl.name + ". Land an infantry unit first.";
  var busy = me && unitById(st, me);
  if (!(busy && atOutpost(busy)) && own.filter(function (b) { return b.kind !== "main"; }).length + q.length >= OUTPOST_MAX) return "You have all " + OUTPOST_MAX + " Outposts you can have at a time.";
  if (cityAt(x, y)) return "Not in a city.";
  if (baseAt(st, x, y)) return "A base already stands here.";
  if (buildingAt(st, x, y)) return "A building already stands here.";
  /* which one it is too close to (Captain Russell, 1 Jan 2027: say why a tile is no good) */
  var by = own.filter(function (b) { return dist(b.x, b.y, x, y) < 2; }).sort(function (a) { return a.kind === "main" ? -1 : 1; })[0];
  if (by) return "Too close to your " + (by.kind === "main" ? "Main Base" : by.name.replace(SIDE_NAME[side] + " ", "")) + ". An Outpost goes at least 2 tiles away.";
  if (q.some(function (c) { return dist(c[0], c[1], x, y) < 2; })) return "Too close to an Outpost another team is building.";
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
    .filter(function (u) { return u && u.alive && u.side === side && !u.work; }).map(function (u) { return us[u.id].to || [u.x, u.y]; });
}
/* An engineer team's work: {turn} an Outpost, {fix: id} a repair, {site: building id} a building going up */
function atOutpost(t) { return !!t.work && !t.work.fix && !t.work.site; }
/* ---------- putting up buildings (Captain Russell, 27 Dec 2026) ----------
   A team walks to an open tile and builds there. The tile is on its side's own ground, within 2 cells of its Main Base, next to
   one of its Outposts, or next to a building that already stands, so a base spreads out as it grows. As many of each kind as
   the side can pay for, but a unique one (the Supply depot), which is one to a base (Captain Russell, 27 Dec 2026), or two with
   China's War reserves (same day). A building serves the base it grew from. */
function perBase(st, side, k) { return !BLD[k].one ? Infinity : k === "depot" && has(st, side, "warres") ? 2 : 1; }
/* The base a building on this tile would serve: the nearest one in reach (for a depot, the nearest with room for one), or why
   there is none. queued: sites other teams start today [{k, x, y, place}]. */
function siteBase(st, side, k, x, y, queued) {
  var taken = {}; if (BLD[k].one) allBuildings(st, side).concat((queued || []).map(function (q) { return {kind: q.k, place: q.place}; })).forEach(function (b) { if (b.kind === k) taken[b.place] = (taken[b.place] || 0) + 1; });
  var max = perBase(st, side, k), opts = Object.keys(st.bases).map(function (id) { return st.bases[id]; }).filter(function (b) { return b.side === side && !b.out; }).map(function (b) { return {b: b, d: dist(b.x, b.y, x, y), ok: dist(b.x, b.y, x, y) <= REACH[b.kind]}; });
  opts.forEach(function (o) { if (!o.ok) o.ok = buildings(st, side, null, o.b.id).some(function (q) { return dist(q.x, q.y, x, y) === 1; }); });
  var isl = islandAt(x, y);
  opts = opts.filter(function (o) { return o.ok && (islandAt(o.b.x, o.b.y) || null) === (isl || null); });
  if (!opts.length) return {why: isl ? "Too far from your Outpost. Build next to it or another building here." : "Too far from your base. Build within " + REACH.main + " tiles of your Main Base, or next to an Outpost or another building."};
  if (BLD[k].home && isl) return {why: "Only on your home land."};
  var free = opts.filter(function (o) { return (taken[o.b.id] || 0) < max; }).sort(function (p, q) { return p.d - q.d || (p.b.id < q.b.id ? -1 : 1); })[0];
  return free ? {base: free.b.id} : {why: opts[0].b.name.replace(SIDE_NAME[side] + " ", "Your ") + " already has " + (max > 1 ? "two." : "one.")};
}
/* Why this building can't go up here, or "" if it can */
function siteWhy(st, side, k, x, y, queued) {
  if (!BLD[k] || BLD[k].team) return "Not something a team builds here.";
  if (!unlocked(st, side, "bld:" + k)) return "Needs " + an(BLD[BLD[k].needs].name) + " first.";
  if (!inBoard(x, y)) return "Pick a tile on the map.";
  var isl = islandAt(x, y);
  if (!isCoast(side, x, y) && !(isl && islandOwner(st, isl) === side)) return isl ? "You haven't claimed " + isl.name + ". It needs your Outpost first." : tileAt(x, y) === "sea" ? "Open sea. Buildings go on your own land." : "Only on your own land.";
  if (cityAt(x, y)) return "Not in a city.";
  if (baseAt(st, x, y)) return "A base already stands here.";
  if (buildingAt(st, x, y) || (queued || []).some(function (q) { return q.x === x && q.y === y; })) return "A building already stands here.";
  return siteBase(st, side, k, x, y, queued).why || "";
}
/* The sites other teams start today */
function queuedSites(st, side, orders, me) {
  var us = (orders && orders.units) || {}, out = [];
  Object.keys(us).forEach(function (id) {
    var o = us[id], u = o && o.site && id !== me ? unitById(st, id) : null; if (!u || u.side !== side || !u.alive || u.work || !BLD[o.site]) return;
    var c = o.to || [u.x, u.y]; if (buildingAt(st, c[0], c[1], side)) return;
    out.push({k: o.site, x: c[0], y: c[1], place: siteBase(st, side, o.site, c[0], c[1], out).base});
  });
  return out;
}
/* Every tile this building may go up on */
function siteCells(st, side, k, queued) {
  var out = [];
  for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) if (!siteWhy(st, side, k, x, y, queued)) out.push([x, y]);
  return out;
}
/* One of the side's unfinished sites of this kind on the tile: another team may join the work for free */
function openSite(st, side, k, x, y) { var b = buildingAt(st, x, y, side); return b && b.left && (!k || b.kind === k) ? b : null; }
/* Is this team only lending a hand: a site already under way, or one that a team listed before it in the same orders
   starts today on that tile? Then the building is already paid for. */
function joinsSite(st, side, orders, id, k, x, y) {
  if (openSite(st, side, k, x, y)) return true;
  var us = (orders && orders.units) || {}, ids = Object.keys(us), at = ids.indexOf(id), ap = (orders && orders.approve) || {};
  return ids.some(function (q, i) {
    var o = us[q], u = i < at || at < 0 ? o && o.site === k && unitById(st, q) : null; if (!u || u.side !== side || !u.alive || u.work) return false;
    var c = o.to || [u.x, u.y]; return c[0] === x && c[1] === y && ap[buildKey(st, q, o)] !== false;
  });
}
/* The teams at work on a site now */
function crewOf(st, b) { return st.units.filter(function (t) { return t.alive !== false && t.side === b.side && t.work && t.work.site === b.id; }); }
/* What a building makes, for one side: unit types. "main" is the Main Base. */
function makes(side, k) { return Object.keys(UNITS).filter(function (t) { var d = UNITS[t]; return d.needs === k && !d.free && (d.side === side || d.side === "both"); }); }
function outpostCost(st, side) { return st && side && has(st, side, "rapidbase") ? 3 : BLD.outpost.cost; }
/* Repairs (Captain Russell, 24 Dec 2026: the engineers do them): an engineer team on one of its side's bases opens the
   cratered runway and gives back up to FIX_HP hit points; on a building it gives back all of them. The team may drive there
   and repair the same day, and every repair costs 1 supply (27 Dec 2026). A building is done that day, a base at the end of the
   next. Order fix, one team to a base; work.fix is the base. */
var FIX_COST = 1;
function fixCost() { return FIX_COST; }
function fixDone(st, b) { return st.turn + (b && b.place ? 0 : 1); }
function hurtAt(st, side, x, y) { var b = baseAt(st, x, y) || buildingAt(st, x, y, side); return b && b.side === side ? b : null; }
function baseHurt(b) { return !!b && !b.out && (b.place ? !b.left && b.hp < BLD_HP : b.runway === "cratered" || (b.hp != null && b.hp < BASE_HP[b.kind])); }
function fixTeam(st, b) { return b ? st.units.filter(function (t) { return t.alive !== false && t.side === b.side && t.work && t.work.fix === b.id; })[0] || null : null; }
/* a new hit sets the engineers' work back a day; nothing more to pay */
function setBack(st, b) { var t = fixTeam(st, b); if (t) t.work.turn = st.turn; }
/* Why this team can't repair here, or "" if it can. orders: the side's draft, so two teams never take the same base.
   at: the cell the team ends the day on, when it moves first. */
function fixWhy(st, side, u, orders, at) {
  var c = at || [u.x, u.y], b = hurtAt(st, side, c[0], c[1]), us = (orders && orders.units) || {};
  if (!b) return "The team must be on one of your bases or buildings.";
  if (!baseHurt(b)) return "Nothing to repair here.";
  if (fixTeam(st, b) || Object.keys(us).some(function (id) { var t = us[id] && us[id].fix && id !== u.id ? unitById(st, id) : null; var e = t && (us[id].to || [t.x, t.y]); return t && t.side === side && e[0] === c[0] && e[1] === c[1]; })) return "Another team is on it.";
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
  if (!homeCell(side, x, y)) return "Pick a tile on your own home land.";
  if (cityAt(x, y)) return "Not in a city.";
  if ((others || []).some(function (p) { return p && dist(p[0], p[1], x, y) < 2; })) return "Keep it at least 2 tiles from your other bases.";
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
  st.units.forEach(function (u) { delete u._mv; if (u.side === side && u.alive && def(u).kind === "sea") { var c = launchCell(st, side); u.x = c[0]; u.y = c[1]; } });
  if (st.basesSet) st.basesSet[side] = true;
  /* what each side has seen starts over from the new layout */
  st.seenBases = {usa: {}, china: {}}; st.seenB = {usa: {}, china: {}};
  SIDES.forEach(function (s) { st.known[s] = {}; remember(st, s, visibility(st, s, null)); });
  return true;
}
function bldHp(b) { return b.hp == null ? BLD_HP : b.hp; }
function addBuilding(st, side, k, x, y, place, left) {
  var b = {id: "b" + (st.nextId++), side: side, kind: k, place: place, x: x, y: y, hp: BLD_HP, alive: true, built: st.turn}; if (left) b.left = left;
  st.buildings.push(b); return b;
}
function addUnit(st, side, type, at, extra) {
  var d = UNITS[type], n = st.units.filter(function (q) { return q.side === side && q.type === type; }).length + 1;
  var x = at ? (at.length ? at[0] : at.x) : null, y = at ? (at.length ? at[1] : at.y) : null;
  var u = {id: "u" + (st.nextId++), type: type, side: side, label: (type === "garrison" ? "Infantry" : d.short) + " " + n, hp: d.hp, x: x, y: y, parked: false, alive: true};
  if (d.kind === "air" && x != null) u.parked = !!fieldAt(st, side, x, y);
  if (d.salvos) u.salvos = salvoCap(st, u);
  if (d.sam) { u.mode = "sensors"; u.ammo = d.mag || 4; }
  if (d.carry) u.cargo = null;   /* starts empty: the DIRMOBFOR loads it on a base (Captain Russell, 21 Dec 2026) */
  if (d.multirole) { u.loadout = "aa"; if (has(st, side, "swing")) u.swing = true; }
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

/* Land a side's SAMs, teams and decoys may stand on: its own coast and bases, and any island the enemy isn't alone on. On
   the host this reads only what everyone can see (who holds the island), so a refused order never gives away hidden
   troops; the day's resolve checks the rest (enemyAlone). */
function friendlyLand(st, side, x, y) {
  if (isCoast(side, x, y)) return true;
  var b = baseAt(st, x, y); if (b) return b.side === side;
  var isl = islandAt(x, y), h = isl && st.islands[isl.id].holder; if (!isl) return false;
  return onIsland(st, side, isl) || !(h && h !== side || (st.standIn === side && onIsland(st, OTHER[side], isl)));
}
/* The satellite is overhead every day, and a Data-link lets the staff use it (Captain Russell, 27 Dec 2026). */
function satTurn(st, side) {
  return !(st.satBlind && st.satBlind[side] === st.turn) &&
    living(st, side).some(function (u) { return def(u).kind === "space"; }) && hasB(st, side, "datalink");
}
/* The satellite photo is immediate intel (Captain Russell, 13 Dec 2026): the moment the A2 aims it, the side sees the
   enemy where they are right now, for the rest of the day; never where they move next. One photo a day (satCap).
   satShot takes it (returns the area, or null if it can't). */
function satCap(st, side) { return 1; }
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
/* The A2's aims for today, one per photo left (Captain Russell, 23 Dec 2026: with two photos a day both photos are aimed at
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
/* The photo is a hex patch centered on the cell the A2 picked (Captain Russell, 14 Dec 2026: a radius on the hex grid):
   that cell and the ring around it, 7 cells, or two rings, 19 cells, with the constellation upgrade.
   Returns [x, y, radius, "hex"]; zoneCells lists its cells. */
function satBox(st, side, c) {
  if (!c) return null;
  if (solarStorm(st)) return [c[0], c[1], 0, "hex"];         /* solar storm: one cell only */
  return [c[0], c[1], (has(st, side, "constellation") ? 2 : 1) + (holdsBonus(st, side, "ground") ? spotOf(st, islandByBonus("ground")) : 0), "hex"];
}
function isAir(u) { return def(u).kind === "air"; }
function airborne(u) { return u.alive && isAir(u) && !u.parked; }
/* Damaged (Captain Russell, 21 Dec 2026, gameplay review): an aircraft hit but not destroyed can't shoot, strike,
   refuel or land an infantry unit. It flies home the next day by itself (rtbCell) and is repaired after a full day on the
   ground, or the day it lands at a field with a maintenance hangar. A second hit destroys it. */
function damaged(u) { return !!(u && u.alive && isAir(u) && u.hp < def(u).hp); }
/* Carries air-to-air missiles today: a multirole jet on that loadout, or on any with Swing role (u.swing) */
function airArmed(u) { return !def(u).multirole || !!u.swing || (u.loadout || "aa") === "aa"; }
function shootsAir(u) {
  var d = def(u); if (!d.aa || !airborne(u) || damaged(u)) return false;
  return airArmed(u);
}
/* The deeper combat options (Captain Russell, 21 Dec 2026, gameplay review, each kept to one simple choice):
   SEAD_RANGE: a multirole jet on its SEAD loadout fires an anti-radiation missile at an enemy SAM this close.
   Track and Target (Captain Russell, 25 Dec 2026, in place of the 7 cell area): the A2 picks enemy units its side
   sees, order mark = [unit id, ...]. Each stays in sight as the day plays out and, where it ends up, all the next day; every
   attack on it that day gets +1, and it comes first for anything that can reach it, ahead of Sweep, Hunt and named targets. */
var SEAD_RANGE = 2;
/* Track and Target belongs to the radar plane (Captain Russell, 25 Dec 2026: it sees stealth, so the tracking fits it
   better than the scout drone). Since 26 Dec 2026 it reaches TRACK_R cells from the plane, well past its own Vision, so
   any of the side's sensors can find the target; each plane tracks one unit a day, two with Air battle managers. */
var TRACK_R = 8;
function markIds(orders) {
  var m = orders && orders.mark;
  return (Array.isArray(m) ? m : []).filter(function (id, i, all) { return typeof id === "string" && all.indexOf(id) === i; });
}
function trackPlanes(st, side) { return living(st, side).filter(function (u) { return def(u).role === "Early warning" && u.x != null && !damaged(u); }); }
function trackEach(st, side) { return has(st, side, "abm") ? 2 : 1; }
/* How many units the side can track today */
function trackCap(st, side) { return trackPlanes(st, side).length * trackEach(st, side); }
/* The nearest radar plane with the unit t in reach, or null */
function trackRadar(st, side, t) {
  if (!t || t.x == null) return null;
  var far = function (p) { return dist(p.x, p.y, t.x, t.y); };
  return trackPlanes(st, side).filter(function (p) { return far(p) <= TRACK_R; }).sort(function (p, q) { return far(p) - far(q); })[0] || null;
}
/* Which radar plane tracks which unit: {unit id: plane id}. A plane moves over to another target when that lets one more
   unit be tracked. Units left out are out of reach, or every plane near them is full. */
function trackPlan(st, side, ids) {
  var planes = trackPlanes(st, side), each = trackEach(st, side), by = {};
  function place(id, tried) {
    var t = unitById(st, id); if (!t || t.x == null) return false;
    return planes.some(function (p) {
      if (tried[p.id] || dist(p.x, p.y, t.x, t.y) > TRACK_R) return false;
      tried[p.id] = true;
      var on = Object.keys(by).filter(function (k) { return by[k] === p.id; });
      if (on.length < each || on.some(function (k) { return place(k, tried); })) { by[id] = p.id; return true; }
      return false;
    });
  }
  ids.forEach(function (id) { place(id, {}); });
  return by;
}
function trackFits(st, side, ids) { return Object.keys(trackPlan(st, side, ids)).length === ids.length; }
/* The marks after picking one more unit: added while a plane near it is free, else in place of the latest pick the JFACC
   hasn't approved. Null when neither works. */
function trackAdd(st, side, orders, id) {
  var ids = markIds(orders);
  if (ids.indexOf(id) >= 0) return ids;
  if (trackFits(st, side, ids.concat(id))) return ids.concat(id);
  for (var i = ids.length - 1; i >= 0; i--) {
    var rest = ids.filter(function (q, j) { return j !== i; }).concat(id);
    if (!markOk(orders, ids[i]) && trackFits(st, side, rest)) return rest;
  }
  return null;
}
/* The units a side tracked yesterday: [{turn, id, x, y}], each in sight on that cell until it moves off it */
function trackOf(st, side) { return [].concat((st.track || {})[side] || []).filter(function (t) { return t.turn === st.turn; }); }
/* A tanker refuels aircraft this close. */
function tankerReach(st, side) { return 3; }
/* Tanker boom (Captain Russell, 28 Dec 2026): the tankers themselves never run out of fuel. */
function endlessFuel(st, u) { return !!def(u).refuel && has(st, u.side, "boom"); }
/* Fighter tasking (A3): Sweep fights the enemy fighters first; Hunt goes for bombers, tankers, radar planes and
   other support aircraft first (no lower chance for it since 25 Dec 2026, Captain Russell). */
var TASKS = {
  sweep: {name: "Sweep"},
  hunt: {name: "Hunt"}
};
function taskOf(u) { return u && u.task === "hunt" ? "hunt" : "sweep"; }
/* Can this unit take a fighter task? Air superiority fighters and multirole jets (on any loadout; it counts on air-to-air). */
function taskable(u) { var d = def(u); return !!(d && isAir(u) && d.aa); }
/* An infantry unit's anti-air shot (both sides, Captain Russell, 27 Dec 2026): one aircraft a day within a cell, wherever it stands ashore. */
function flakOf(st, u) {
  var f = u && u.alive !== false && !u.aboard && u.x != null && def(u).flak; if (!f) return null;
  return {power: f.power, range: f.range + (has(st, u.side, "garrange") ? 1 : 0)};   /* Longer-range infantry, a Chinese talent */
}
/* China's Point defense talent (27 Dec 2026): each Air Defense Site that stands fires at one aircraft a day. */
var POINT_DEF = {power: 3, range: 2};
function pointDefense(st, b) { return !!b && b.kind === "adsite" && !b.left && b.alive !== false && has(st, b.side, "pointdef"); }
function aaRangeOf(st, u) { var d = def(u); return (d.aaRange || 1) + (d.aa && has(st, u.side, "firstlook") ? 1 : 0); }
/* SAM reach: +1 on a Chinese base with Home defense, +1 on high ground. */
function samRangeOf(st, u) {
  var d = def(u);
  return d.samRange + (sensing(st, u) ? 1 : 0) + (has(st, u.side, "home") && padAt(st, u.side, u.x, u.y) ? 1 : 0) + (tileAt(u.x, u.y) === "hills" ? 1 : 0);
}

/* ---------- what each side can see ---------- */
/* How far one unit sees from where it is (intel: the Intelligence main effort's extra cells). The map's range bubbles read it too. */
function sensorOf(st, u, intel) {
  var d = def(u); intel = intel || 0;
  if (samDown(st, u)) return {x: u.x, y: u.y, see: 0, seeStealth: 0};   /* offline: its radar is dark */
  if (seaFog(st, u.x, u.y)) return {x: u.x, y: u.y, see: Math.min(1, d.see || 0), seeStealth: 1};   /* it sees only the next cell */
  var plus = ((d.kind === "ground" || d.kind === "decoy") && tileAt(u.x, u.y) === "hills" ? 1 : 0);
  var es = sensing(st, u) || (d.flak && has(st, u.side, "garrange")) ? 1 : 0;   /* Enhanced Sensors, Longer-range infantry */
  return {x: u.x, y: u.y, see: d.see + plus + intel + es, seeStealth: (d.seeStealth || 1) + plus + intel};
}
function sensors(st, side) {
  var out = [], intel = FOCUS_NOW && FOCUS_NOW[side] === "isr" ? 2 : 0;
  living(st, side).forEach(function (u) {
    var d = def(u); if (u.x == null || !d.see) return;
    out.push(sensorOf(st, u, intel));
  });
  for (var k in st.bases) { var b = st.bases[k]; if (b.side === side) out.push({x: b.x, y: b.y, see: 2 + intel, seeStealth: 1 + intel}); }
  SC.islands.forEach(function (i) {
    if (i.bonus === "radar" && st.islands[i.id].holder === side)
      i.cells.forEach(function (c) { var r = 3 * spotOf(st, i); out.push({x: c[0], y: c[1], see: r, seeStealth: r, full: true}); });   /* full: even an F-22 (Captain Russell, 25 Dec 2026) */
  });
  buildings(st, side, "radar").forEach(function (b) { if (placeIsOwn(st, side, b.place)) out.push({x: b.x, y: b.y, see: 3, seeStealth: 3, full: true}); });   /* stealth at the full 3, an F-22 too, like the radar island (Captain Russell, 27 Dec 2026) */
  return out;
}
/* How hard a unit is to see where it stands now: 0 plain, 1 stealthy, 2 very low observable.
   A parked aircraft is on the ramp and an active SAM radiates, so stealth stops counting. */
function stealthNow(u) {
  var d = def(u);
  if (d.sam) return 0;   /* a SAM radiates */
  if (!isAir(u) || u.parked) return 0;
  return d.stealth || 0;
}
function sees(s, u, dark) {   /* dark: a SAM knocked offline, whose radar gives nothing away */
  var dd = dist(s.x, s.y, u.x, u.y), d = def(u), st = stealthNow(u), t = tileAt(u.x, u.y);
  if (d.sam && !dark && samMode(u) !== "rapid") return dd <= s.see + 2;   /* its radar gives it away; a Rapid Deployment one keeps it off until it fires */
  if (t === "jungle" && !isAir(u)) return dd <= Math.min(1, s.see);       /* hidden under the canopy */
  if (st === 0) return dd <= s.see;
  var r = Math.min(s.see, s.seeStealth);
  if (st === 2 && !s.full) r -= 1;
  return dd <= r;
}
function inSat(area, u) {
  if (!area || u.x == null) return false;
  if (!inZone(area, u.x, u.y)) return false;
  return !(isAir(u) && !u.parked && (def(u).stealth || 0) > 0);
}
/* Returns {units: {id: true}, cells: {"x,y": true}} for one side. satArea is that side's photo today (or a list of them).
   Signals intelligence shows every enemy SAM on any posture (and a decoy that looks like one) and every DF-26
   (Captain Russell, 25 Dec 2026). */
function visibility(st, side, satArea, onto) {
  var ss = sensors(st, side), vis = {}, cells = {}, sat = !satArea ? [] : Array.isArray(satArea[0]) ? satArea : [satArea];
  var sigint = has(st, side, "sigint");
  /* the Listening post's find: known where it was this morning, and lost again once it moves off that cell */
  var ear = (st.heard || {})[side]; if (ear && ear.turn !== st.turn) ear = null;
  var ears = ear ? [ear].concat(ear.also || []) : [];
  ears.forEach(function (q) { cells[key(q.x, q.y)] = true; });
  /* Track and Target: the cells of the units tracked today (onto) and of the ones tracked yesterday, with everything on them */
  var spots = [];
  trackOf(st, side).concat((onto || []).map(function (id) { return unitById(st, id); })).forEach(function (q) { if (q && q.alive !== false && q.x != null) spots.push([q.x, q.y]); });
  spots.forEach(function (c) { cells[key(c[0], c[1])] = true; });
  ss.forEach(function (s) {
    for (var x = s.x - s.see; x <= s.x + s.see; x++) for (var y = s.y - s.see; y <= s.y + s.see; y++)
      if (inBoard(x, y) && dist(s.x, s.y, x, y) <= (seaFog(st, x, y) ? Math.min(1, s.see) : s.see)) cells[key(x, y)] = true;   /* hex steps, the same reach that spots units */
  });
  sat.forEach(function (a) { zoneCells(a, 4).forEach(function (c) { cells[key(c[0], c[1])] = true; }); });
  if (active(st, "fishing").length) for (var fx = 0; fx < SC.w; fx++) for (var fy = 0; fy < SC.h; fy++) if (seaCell(fx, fy)) cells[key(fx, fy)] = true;
  living(st, OTHER[side]).forEach(function (u) {
    if (u.x == null || u.aboard || plainDecoy(u)) return;   /* a packed SAM rides inside its airlifter; a decoy with no look yet is still packed up */
    if (spots.some(function (c) { return c[0] === u.x && c[1] === u.y; })) { vis[u.id] = true; return; }
    var as = sigint && UNITS[shownType(st, side, u)];
    if (as && (as.sam || as.missile)) { vis[u.id] = true; return; }
    if (ears.some(function (q) { return q.id === u.id && q.x === u.x && q.y === u.y; })) { vis[u.id] = true; return; }
    if (fishSeen(st, u.x, u.y)) { vis[u.id] = true; return; }   /* the fishing boats report everyone */
    var fog = seaFog(st, u.x, u.y);
    if (sat.some(function (a) { return inSat(a, u); }) || ss.some(function (s) { return sees(s, u, samDown(st, u)) && (!fog || dist(s.x, s.y, u.x, u.y) <= 1); })) vis[u.id] = true;
  });
  return {units: vis, cells: cells};
}
/* A decoy arrives as a plain decoy (Captain Russell, 25 Dec 2026): the A2 picks what it looks like and locks it in, which takes effect
   at once and holds for the rest of the match. Until then it stays packed up: it doesn't move and the enemy never sees it. */
function plainDecoy(u) { return !!u && u.type === "decoy" && !u.looks; }
function looksOk(side, looks) { return ((SF.DECOY_LOOKS || {})[side] || []).indexOf(looks) >= 0; }
function lockLooks(st, side, id, looks) {
  var u = unitById(st, id);
  if (!plainDecoy(u) || !u.alive || u.side !== side || !looksOk(side, looks)) return false;
  dress(st, u, looks); return true;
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
/* Which steps of each move the other side's sensors catch, from where those sensors start or end the day: the move event
   keeps their numbers (seen), and the side's last known spot is the last of them (Captain Russell, 25 Dec 2026: an enemy
   that flies off vanishes where the fog begins). */
function glimpse(st, dawn, path, events) {
  var moves = events.filter(function (e) { return e.k === "move" && path[e.unit]; }); if (!moves.length) return;
  SIDES.forEach(function (side) {
    var mv = moves.filter(function (e) { return e.side !== side; }), probes = [];
    mv.forEach(function (e) { var u = unitById(st, e.unit); path[e.unit].forEach(function (c, i) {
      /* parked only where it stands on a field: on the way it is in the air */
      probes.push(Object.assign({}, u, {id: e.unit + "#" + i, x: c[0], y: c[1], parked: isAir(u) && !!fieldAt(st, u.side, c[0], c[1])})); }); });
    var got = {};
    [dawn, st.units].forEach(function (us) {
      var vis = visibility(Object.assign({}, st, {units: us.filter(function (q) { return q.side === side; }).concat(probes)}), side, null).units;
      Object.keys(vis).forEach(function (id) { got[id] = 1; }); });
    mv.forEach(function (e) {
      var w = path[e.unit], hit = w.map(function (c, i) { return i; }).filter(function (i) { return got[e.unit + "#" + i]; }); if (!hit.length) return;
      e.seen = hit; e.course = w;
      var u = unitById(st, e.unit), c = w[hit[hit.length - 1]], fake = u.type === "decoy" && !exposed(st, side, u);
      st.known[side][u.id] = {type: shownType(st, side, u), label: shownLabel(st, side, u), x: c[0], y: c[1], hp: u.hp, parked: !!fieldAt(st, u.side, c[0], c[1]) && isAir(u) || (fake && UNITS[u.looks].kind === "air"), turn: st.turn};
    });
  });
}
/* What a side is told of an enemy move it caught a glimpse of: only the stretch from the first step it saw to the last,
   and one step more at each end so the unit comes out of the fog and goes back into it. */
function glimpsed(st, side, e) {
  var u = unitById(st, e.unit), a = Math.max(0, e.seen[0] - 1), z = Math.min(e.course.length - 1, e.seen[e.seen.length - 1] + 1), w = e.course.slice(a, z + 1);
  return {k: "move", foe: true, side: e.side, unit: e.unit, looks: shownType(st, side, u), from: w[0], at: w[w.length - 1], way: w, late: a, seen: e.seen.map(function (i) { return i - a; }), quiet: true,
    text: SIDE_NAME[e.side] + " " + noCount(shownLabel(st, side, u)) + " moves in sight."};
}
function knownB(st, side, b) { return !!(st.seenB && st.seenB[side] && st.seenB[side][b.id]); }
function remember(st, side, vis) {
  var mem = st.known[side];
  /* an enemy base stays hidden in the fog until one of your sensors has seen its cell (Captain Russell, 19 Dec 2026) */
  st.seenBases = st.seenBases || {usa: {}, china: {}};
  Object.keys(st.bases).forEach(function (k) { var b = st.bases[k]; if (b.side !== side && vis.cells[key(b.x, b.y)]) st.seenBases[side][k] = true; });
  /* the same for its buildings: one seen once stays on the map as it was last seen */
  st.seenB = st.seenB || {usa: {}, china: {}};
  var mb = st.seenB[side];
  Object.keys(mb).forEach(function (id) { if (vis.cells[key(mb[id].x, mb[id].y)]) delete mb[id]; });
  allBuildings(st, OTHER[side]).forEach(function (b) { if (vis.cells[key(b.x, b.y)]) mb[b.id] = {id: b.id, side: b.side, kind: b.kind, place: b.place, x: b.x, y: b.y, hp: b.hp, left: b.left, alive: true, stale: true, turn: st.turn}; });
  Object.keys(vis.units).forEach(function (id) {
    var u = unitById(st, id);
    /* decoys last the whole match: only a hit gives one away (Captain Russell, 19 Dec 2026) */
    var fake = u.type === "decoy" && !exposed(st, side, u);
    mem[id] = {type: shownType(st, side, u), label: shownLabel(st, side, u), x: u.x, y: u.y, hp: u.hp, parked: !!u.parked || (fake && UNITS[u.looks].kind === "air"), turn: st.turn};
  });
  Object.keys(mem).forEach(function (id) { var u = unitById(st, id); if (!u || !u.alive) delete mem[id]; });
}

/* ---------- moves ---------- */
function surging(orders, u) { return allBuys(orders).some(function (q) { return q.b && q.b.item === "item:surge" && q.b.unit === u.id; }); }
function moveAllowance(st, u, orders) {
  var d = def(u); if (!d.move) return 0;
  if (u.rest === st.turn) return 0;                                   /* sits out after a surge */
  if (u.aboard) return 0;                                             /* packed: it rides with its airlifter */
  if (u.work) return 0;                                               /* an engineer team at work stays put */
  var m = d.move + (cruises(st, u) ? 1 : 0);
  if (isAir(u) && u.parked && damaged(u)) return 0;               /* in for repair */
  if (isAir(u) && u.parked) {
    var b = st.bases[fieldAt(st, u.side, u.x, u.y)];
    if (b && b.runway !== "open") return 0;          /* can't launch off a cratered runway */
    if (b && b.posture === "dispersed") m -= 1;
    m += farmBoost(st, u);
  }
  m = Math.max(0, m);
  /* Afterburners main effort (Captain Russell, 20 Dec 2026): every aircraft moves 1 farther today */
  if (isAir(u) && m > 0 && orders && orders.mainEffort === "burn") m += 1;
  if (isAir(u) && m > 0) m += windMove(st);   /* Tailwinds */
  return surging(orders, u) ? m * 2 : m;
}
/* Land a SAM or decoy can drive to today: up to m cells, every one of them its side's own land, so it never crosses the
   sea (Captain Russell, 23 Dec 2026: SAMs move 2 on land, decoys 3; the DF-26 moves 1 since 25 Dec 2026). */
function roadCells(st, u, m) { return spread(u.x, u.y, m, function (x, y) { return friendlyLand(st, u.side, x, y); }); }
/* A boat's way: open sea all along, never over land (Captain Russell, 25 Dec 2026) */
function seaCell(x, y) { return inBoard(x, y) && !landCell(x, y); }
function seaCells(u, m) { return spread(u.x, u.y, m, seaCell); }
/* The way a unit travels, cell by cell, both ends included. An aircraft flies straight. A ground unit or a boat goes
   from tile to tile over ground (or water) it may use, by the fewest steps and, among those, the way nearest a
   straight line (Captain Russell, 25 Dec 2026: only aircraft travel as the crow flies). */
function overGround(u) { var k = def(u).kind; return k === "ground" || k === "decoy" || k === "sea"; }
/* Where an infantry unit walks: its own island, the enemy ashore or not, or the mainland it is on, its own or the enemy's (27 and 28 Dec 2026). Only an
   airlifter takes it from one to the other. */
function onFoot(st, u) { var isl = islandAt(u.x, u.y); return function (x, y) { return islandAt(x, y) === isl && (!!isl || friendlyLand(st, u.side, x, y) || raidCell(u.side, x, y)); }; }
function moveRoute(st, u, to) {
  if (u.x == null || !overGround(u)) return hexLine(u.x, u.y, to[0], to[1]);
  var a = hexMid(u.x, u.y), b = hexMid(to[0], to[1]), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  var off = function (x, y) { var m = hexMid(x, y); return Math.abs((b[0] - a[0]) * (m[1] - a[1]) - (b[1] - a[1]) * (m[0] - a[0])) / len; };
  var ok = u.type === "garrison" ? onFoot(st, u) : def(u).kind === "sea" ? seaCell : function (x, y) { return friendlyLand(st, u.side, x, y); };
  var goal = key(to[0], to[1]), done = {}, edge = {};
  edge[key(u.x, u.y)] = {c: [u.x, u.y], off: 0, prev: null};
  for (var n = 0; n <= SC.w * SC.h && Object.keys(edge).length; n++) {
    if (edge[goal]) { var out = []; for (var p = edge[goal]; p; p = p.prev) out.unshift(p.c); return out; }
    var next = {}; Object.keys(edge).forEach(function (k) { done[k] = true; });
    Object.keys(edge).forEach(function (k) { var e = edge[k]; hexNeighbors(e.c[0], e.c[1]).forEach(function (q) {
      var kq = key(q[0], q[1]); if (!inBoard(q[0], q[1]) || done[kq] || !ok(q[0], q[1])) return;
      var o = e.off + off(q[0], q[1]); if (!next[kq] || o < next[kq].off - 1e-9) next[kq] = {c: q, off: o, prev: e}; }); });
    edge = next;
  }
  return hexLine(u.x, u.y, to[0], to[1]);
}
/* every cell within m steps of a cell, each step onto a cell that ok allows: {"x,y": true} */
function spread(x0, y0, m, ok) {
  var seen = {}, edge = [[x0, y0]]; seen[key(x0, y0)] = true;
  for (var i = 0; i < m && edge.length; i++) {
    var next = [];
    edge.forEach(function (c) { hexNeighbors(c[0], c[1]).forEach(function (n) {
      if (!inBoard(n[0], n[1]) || seen[key(n[0], n[1])] || !ok(n[0], n[1])) return;
      seen[key(n[0], n[1])] = true; next.push(n); }); });
    edge = next;
  }
  return seen;
}
/* Cells a unit may end its move on today (its own cell included). Pass the side's orders so a
   surge sortie counts. */
/* One aircraft a side in an open cell (Captain Russell, 22 Dec 2026: stacks crowded the map): where another of the
   side's aircraft ends the day, by its order or by staying put. Fields (bases) hold any number. first: only units listed before u count as holding a cell they both ordered. */
function airTaken(st, u, orders, first) {
  var out = {}, os = (orders && orders.units) || {}, past = false;
  if (!isAir(u)) return out;
  st.units.forEach(function (q) {
    if (q.id === u.id) { past = true; return; }
    if (!q.alive || q.side !== u.side || q.x == null || !isAir(q) || damaged(q)) return;
    var to = os[q.id] && os[q.id].to;
    if (first && to && past) return;
    var x = to ? to[0] : q.x, y = to ? to[1] : q.y;
    if (!fieldAt(st, u.side, x, y)) out[key(x, y)] = q;
  });
  return out;
}
function moveCells(st, u, orders, first) {
  var out = [], m = moveAllowance(st, u, orders), d = def(u), taken = airTaken(st, u, orders, first);
  if (u.x == null) return out;
  if (plainDecoy(u) && !(((orders && orders.units) || {})[u.id] || {}).looks) return [[u.x, u.y]];   /* packed up until it has a look */
  var road = u.type === "garrison" ? spread(u.x, u.y, m, onFoot(st, u)) : d.kind === "ground" || d.kind === "decoy" ? roadCells(st, u, m) : d.kind === "sea" ? seaCells(u, m) : null;
  for (var x = u.x - m; x <= u.x + m; x++) for (var y = u.y - m; y <= u.y + m; y++) {
    if (!inBoard(x, y) || dist(u.x, u.y, x, y) > m) continue;
    var here = x === u.x && y === u.y;
    if (u.type === "garrison" && !here && u.aboard) continue;
    if (road && !road[key(x, y)]) continue;
    if (!here && taken[key(x, y)]) continue;
    out.push([x, y]);
  }
  return out;
}
/* A side's orders with every move that can't happen taken off. An aircraft whose move is turned down stays put, so a move into its
   tile is turned down too, and so on until nothing changes: two aircraft never end the day in one open tile. */
function movesOk(st, side, orders) {
  var units = Object.assign({}, orders.units || {}), now = Object.assign({}, orders, {units: units}), again = true;
  while (again) {
    again = false;
    st.units.forEach(function (u) {
      var o = units[u.id], to = o && o.to; if (!to || !u.alive || u.side !== side) return;
      if (moveCells(st, u, now, true).some(function (p) { return p[0] === to[0] && p[1] === to[1]; })) return;
      units[u.id] = Object.assign({}, o, {to: null}); again = true;
    });
  }
  return now;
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
  var cells = moveCells(st, u, orders).filter(function (c) { return !used[key(c[0], c[1])]; }), dry = cells.filter(function (c) { return !inStorm(st, c[0], c[1]); });
  if (dry.length) cells = dry;   /* it flies around the typhoon when it can */
  if (!cells.length) return [u.x, u.y];
  var fl = fieldCells(st, u.side), best = null, bd = Infinity;
  cells.forEach(function (c) {
    var f = fieldAt(st, u.side, c[0], c[1]);
    var e = f ? dist(u.x, u.y, c[0], c[1]) : 1000 + 10 * fl.reduce(function (m, q) { return Math.min(m, dist(c[0], c[1], q[0], q[1])); }, 99) + dist(u.x, u.y, c[0], c[1]);
    if (e < bd) { bd = e; best = c; }
  });
  return best || [u.x, u.y];
}
/* Scoring (Captain Russell, 21 Dec 2026, gameplay review: score the mission, not the body count) */
var SCORE = {killDiv: 4, island: 2, capital: 3, end: 8, outpost: 8, building: 1, show: 1};
function killPts(type) { return Math.ceil(UNITS[type].cost / SCORE.killDiv); }
/* Close air support for a ground fight: a strike aircraft (strike 2 or more, a multirole jet on its strike loadout) next to the island */
function casOk(a) { var d = def(a); return isAir(a) && airborne(a) && !damaged(a) && (d.strike || 0) >= 2 && (!d.multirole || a.loadout === "strike"); }

/* Swarm: another of the side's fighters in the air in the next cell (at: where a unit will be, else where it is) */
function swarmed(st, a, at) {
  return has(st, a.side, "swarm") && living(st, a.side).some(function (q) {
    if (q.id === a.id || !isAir(q) || !def(q).aa || damaged(q) || q.x == null) return false;
    var p = at ? at(q) : [q.x, q.y];
    return dist(a.x, a.y, p[0], p[1]) <= 1 && (at || airborne(q));
  });
}
/* ---------- odds (shown before a cadet commits, and used to resolve) ---------- */
/* kind: "aa" (air-to-air), "sam" (SAM at an aircraft), "strike" (an aircraft hits a ground target),
   "salvo" (a cruise missile or DF-26 hits its target), "intercept" (a SAM at a missile).
   ctx: {mainEffort (the shooter's focus key), theirFocus (the target side's focus), from: [x,y] for a salvo's bomber, target: [x,y], at: function (unit) giving where a unit will be, for a preview (Swarm),
   missile: label for the DF-26, marked: the target is the one the A2 tracks today}.
   kind "sead": a multirole jet's anti-radiation missile at a SAM. */
function odds(st, a, t, kind, ctx) {
  ctx = ctx || {};
  var da = ctx.site ? {} : def(a), parts = [], net = 0;
  function add(label, n) { if (n) { parts.push([label, n]); net += n; } }
  var at = kind === "salvo" ? null : [a.x, a.y];
  if (kind === "aa") { add(da.short + " air-to-air", da.aa); add(def(t).short + " evades", -(def(t).evade || 0)); if (swarmed(st, a, ctx.at)) add("Swarm", 1); }
  if (kind === "sead") { add(da.short + " anti-radiation missile", 3); if (def(t).sam && samMode(t) === "sensors") add("Radar on (Enhanced Sensors)", 1); }
  if (kind === "sam") { if (ctx.site) add("Point defense", POINT_DEF.power); else if (da.flak) add("Infantry anti-air", da.flak.power); else add(da.short, da.sam); add(def(t).short + " evades", -(def(t).evade || 0)); }
  if (kind === "intercept") {
    add(da.short, da.sam);
    if (ctx.salvoStealth) add("Stealthy missile", -1);
  }
  if (kind === "strike" || kind === "salvo") {
    add(kind === "salvo" ? (ctx.missile || "Cruise missile") : da.short + " strike", kind === "salvo" ? 4 : da.strike);
    if (has(st, a.side, "pods")) add("Targeting pods", 1);
    if (kind === "salvo" && has(st, a.side, "sattgt")) add("Missile Targeting", 1);
    if (t && t.parked) { var b = baseAt(st, t.x, t.y); if (b && b.posture === "dispersed") add("Dispersed base", -1); }
  }
  if (kind === "ground") { add(da.short + " ground fight", da.ground || 3); add("Close air support", Math.min(2, ctx.cas || 0)); }
  if (ctx.marked && kind !== "intercept" && kind !== "ground") add("Track and Target", 1);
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
  if (p[0] === "unit") return UNITS[k] && UNITS[k].needs !== "main" && UNITS[k].needs || null;
  if (p[0] === "bld") return BLD[k] && BLD[k].needs || null;
  if (p[0] === "item") return ITEMS[k] && ITEMS[k].needs || null;
  return null;
}
/* A second building that has to stand, though it doesn't make the unit (Captain Russell, 27 Dec 2026: the DF-26 is made at an
   Air Defense Site and needs a Weapons Storage Area too), or null */
function alsoOf(item) { var p = String(item || "").split(":"); return p[0] === "unit" && UNITS[p[1]] && UNITS[p[1]].also || null; }
/* The first building an item still waits for, or null */
function missingOf(st, side, item) { return [needsOf(item), alsoOf(item)].filter(function (n) { return n && !hasB(st, side, n); })[0] || null; }
/* The talent an item needs first (China's DF-26), or null */
function talentOf(item) { var p = String(item || "").split(":"); return p[0] === "unit" && UNITS[p[1]] && UNITS[p[1]].talent || null; }
function unlocked(st, side, item) { var t = talentOf(item); return !missingOf(st, side, item) && (!t || has(st, side, t)); }
/* Where a bought unit may appear (Captain Russell, 27 Dec 2026: at the building that makes it): the ids of the buildings that
   make it, or of the Main Base. */
function arrivalsFor(st, side, type) {
  var n = UNITS[type] && UNITS[type].needs;
  if (n && n !== "main") return buildings(st, side, n).filter(function (b) { return placeIsOwn(st, side, b.place); }).map(function (b) { return b.id; });
  return Object.keys(st.bases).filter(function (k) { return st.bases[k].side === side && (!n || st.bases[k].kind === "main"); });
}
/* The building or base with this id */
function makerOf(st, id) { return st.bases[id] || (st.buildings || []).filter(function (b) { return b.id === id; })[0] || null; }
/* The maker a buy entry names. A base id stands for the first building there that makes the unit. */
function makerId(st, side, type, at) {
  var ids = arrivalsFor(st, side, type); if (ids.indexOf(at) >= 0) return at;
  return ids.filter(function (id) { return makerOf(st, id).place === at; })[0] || null;
}
/* Each building makes up to MAKE units a day (Captain Russell, 27 Dec 2026). How many this one still can. */
function makeLeft(st, side, type, at, orders) {
  var n = UNITS[type].needs; at = makerId(st, side, type, at);
  return MAKE - allBuys(orders).filter(function (q) { var p = String(q.b && q.b.item || "").split(":"); return p[0] === "unit" && UNITS[p[1]] && UNITS[p[1]].needs === n && makerId(st, side, p[1], q.b.at) === at && (orders.approve || {})[q.b.id] !== false; }).length;
}

/* ---------- prices and the buy list ---------- */
/* A buy entry: {id, item: "unit:<type>" | "bld:<kind>" | "item:resupply" | "item:surge",
   at: the id of the building that makes it, or of the Main Base (units), unit: aircraft id (surge)}. */
function buyInfo(st, side, b) {
  var p = String(b && b.item || "").split(":"), kind = p[0], k = p[1];
  if (kind === "unit" && UNITS[k]) return {kind: kind, k: k, name: UNITS[k].name, cost: unitCost(st, side, k)};
  if (kind === "bld" && BLD[k]) return {kind: kind, k: k, name: BLD[k].name, cost: k === "outpost" ? outpostCost(st, side) : BLD[k].cost};
  if (kind === "item" && ITEMS[k]) return {kind: kind, k: k, name: ITEMS[k].name, cost: ITEMS[k].cost};
  return null;
}
/* Who buys what (Captain Russell, 13 Dec 2026). Each seat has its own buy list in the orders, so two seats never
   overwrite each other: A4/A7 buy, A2 buyA2, A3 buyA3, DIRMOBFOR buyMob. */
/* Every seat may ask for any item from Force Development (Captain Russell, 19 Dec 2026): it goes on that seat's own
   list (the JFACC buyJ) and waits for the item's approver (approverOf). itemSeat still names the
   directorate whose area an item is, for labels and the computer staff. */
var BUY_FIELD = {"A4/A7": "buy", A2: "buyA2", A3: "buyA3", DIRMOBFOR: "buyMob", JFACC: "buyJ"};
function buyField(seat) { return BUY_FIELD[seat] || null; }
/* Who approves a buy (Captain Russell, 19 Dec 2026): buildings the A4/A7, units (and the one-time
   items, infantry, repairs and the A2's satellite photos) the JFACC. All answers live in the one approve map; the host
   takes a new answer only from the seat that approves it. */
function approverOf(item) {
  var k = String(item || "").split(":")[0];
  return k === "bld" ? "A4/A7" : "JFACC";
}
function itemSeat(item) {
  var p = String(item || "").split(":");
  if (item === "item:surge") return "A3";
  /* each seat buys its own units once their building stands (Captain Russell, 16 Dec 2026) */
  if (p[0] === "unit" && UNITS[p[1]] && UNITS[p[1]].seat !== "JFACC") return UNITS[p[1]].seat;
  /* each staff member buys the buildings of its own work: Squadron Operations under the A3, the ISR Operations Center
     under the A2 (Captain Russell, 19 Dec 2026); the rest stay with the A4/A7 */
  if (p[0] === "bld" && BLD[p[1]]) return BLD[p[1]].prod;
  return "A4/A7";
}
/* Every seat's buy entries, A4/A7 first: [{b, seat, f}]. */
function allBuys(orders) {
  var out = []; if (!orders) return out;
  Object.keys(BUY_FIELD).forEach(function (s) { (orders[BUY_FIELD[s]] || []).forEach(function (b) { out.push({b: b, seat: s, f: BUY_FIELD[s]}); }); });
  return out;
}
/* The key a non-buy spend is approved under: for a repair, a new building or an Outpost its team, kind and tile
   (buildKey), so an approval or a denial never carries over to a different plan. */
function spendKey(kind, v) { return kind + ":" + v; }
function buildKey(st, id, o) { var u = unitById(st, id), c = o.to || (u ? [u.x, u.y] : []); return (o.fix ? "fix:" + id : o.op ? "op:" + id : "site:" + id + ":" + o.site) + ":" + c.join(","); }
/* The satellite photo needs the JFACC's approval too (Captain Russell, 19 Dec 2026): the A2 picks a target, the JFACC
   approves, and only then is it taken. Key sat:<x>,<y>. So does the unit the A2 tracks (25 Dec 2026), key mark:<unit id>. */
function actKeys(orders) {
  var out = [];
  satAims(orders).forEach(function (q, i, all) { if (!i || q.key !== all[0].key) out.push({key: q.key, k: "sat", at: q.at}); });
  markIds(orders).forEach(function (id) { out.push({key: spendKey("mark", id), k: "mark", unit: id}); });
  return out;
}
/* Track and Target counts only once the JFACC approved it. */
function markOk(orders, id) { return (orders.approve || {})[spendKey("mark", id)] === true; }
function marksOk(orders) { return markIds(orders).filter(function (id) { return markOk(orders, id); }); }
/* Every use of supply in a draft, for the JFACC's approval card: [{key, name, cost, seat}]. Not checked; validate does that. */
function spendsOf(st, side, orders) {
  var out = [];
  orders = orders || {};
  Object.keys(orders.units || {}).forEach(function (id) {
    var o = orders.units[id] || {}, u = unitById(st, id); if (!u || u.side !== side) return;
    var nm = UNITS[u.type].name;
    var c = o.to || [u.x, u.y], h = o.fix && hurtAt(st, side, c[0], c[1]);
    if (o.op) out.push({key: buildKey(st, id, o), name: "Outpost (" + u.label + ")", cost: outpostCost(st, side), seat: seatOf(u), by: "A4/A7"});   /* a base, so it is approved like a building */
    if (o.site && BLD[o.site] && !joinsSite(st, side, orders, id, o.site, c[0], c[1])) out.push({key: buildKey(st, id, o), name: BLD[o.site].name + " (" + u.label + ")", cost: BLD[o.site].cost, seat: seatOf(u), by: "A4/A7", item: "bld:" + o.site});
    if (o.fix) out.push({key: buildKey(st, id, o), name: "Repair " + (h ? h.name || "the " + BLD[h.kind].name : "the base") + " (" + u.label + ")", cost: fixCost(st, side, u), seat: seatOf(u)});
  });
  allBuys(orders).forEach(function (q) { var i = buyInfo(st, side, q.b || {}); if (i && q.b.id) out.push({key: String(q.b.id), name: i.name, cost: i.cost, seat: q.seat, buy: true, item: q.b.item, by: approverOf(q.b.item)}); });
  actKeys(orders).forEach(function (a) {
    var mu = a.unit && unitById(st, a.unit);
    out.push({key: a.key, cost: 0, seat: "A2", act: a.k, name: a.k === "mark" ? "Track and Target" + (mu ? ", " + noCount(shownLabel(st, side, mu)) : "") : "Satellite photo, " + placeOf(a.at[0], a.at[1])});
  });
  out.forEach(function (x) { if (!x.by) x.by = "JFACC"; });
  /* approve[key] is true once the JFACC approves (locked in) and false once denied (removed) (Captain Russell, 14 Dec 2026) */
  var ok = orders.approve || {};
  return out.filter(function (x) { return (x.cost > APPROVE || x.act) && ok[x.key] !== false; });
}
/* Supply the JFACC has already approved for today, taken off the shown supply at once (Captain Russell, 13 Dec 2026). */
function approvedSpend(st, side, orders) {
  var ok = (orders && orders.approve) || {};
  return spendsOf(st, side, orders).reduce(function (n, x) { return n + (ok[x.key] ? x.cost : 0); }, 0);
}
/* What is left once today's approvals are paid for (Captain Russell, 19 Dec 2026: projected funding never goes negative). */
function budgetLeft(st, side, orders) {
  return {sup: (st.supply[side] || 0) - approvedSpend(st, side, orders)};
}
/* Why a spend can't be approved now, or "" if it fits. extra: {sup} already promised on screen but not confirmed. */
function approveBlock(st, side, orders, x, extra) {
  if (!x || x.act || !x.cost) return "";
  var L = budgetLeft(st, side, orders), e = extra || {};
  var sp = L.sup - (e.sup || 0); return x.cost > sp ? "Not enough supply: costs " + x.cost + ", " + Math.max(0, sp) + " left." : "";
}
/* Takes back any approval past the budget, keeping the ones in keep (already locked in) first. Returns the keys taken back. */
function trimApprovals(st, side, orders, keep) {
  var ap = orders.approve || {}, out = [], sup = st.supply[side] || 0, xs = spendsOf(st, side, orders).filter(function (x) { return ap[x.key] === true && !x.act; });
  keep = keep || {};
  xs.sort(function (a, b) { return (keep[b.key] === true) - (keep[a.key] === true); }).forEach(function (x) {
    if (x.cost <= sup) sup -= x.cost; else { delete ap[x.key]; out.push(x.key); }
  });
  return out;
}
/* Everything a side may buy, for the seat screens: [{item, group, seat, name, cost, approve}]. */
function catalog(st, side) {
  var out = [];
  SF.ROLES.forEach(function (r) { var t = side === "usa" ? r[1] : r[2]; if (UNITS[t].kind === "space") return; out.push({item: "unit:" + t, group: "Units", seat: UNITS[t].seat}); });
  if (side === "china") out.push({item: "unit:df26", group: "Units", seat: UNITS.df26.seat});
  out.push({item: "unit:decoy", group: "Units", seat: "A2"});   /* a unit since 23 Dec 2026 (Captain Russell) */
  out.push({item: "unit:garrison", group: "Units", seat: "DIRMOBFOR"});   /* bought, then airlifted (Captain Russell, 21 Dec 2026) */
  /* buildings come first: in the tech tree they unlock everything else */
  out.push({item: "unit:" + (side === "usa" ? "redhorse" : "cneng"), group: "Units", seat: "A4/A7"});   /* builds Outposts (24 Dec 2026) */
  var blds = Object.keys(BLD).map(function (k) { return {item: "bld:" + k, group: "Buildings", seat: itemSeat("bld:" + k)}; });
  out = blds.concat(out);
  /* no one-time items on sale since 19 Dec 2026 (Captain Russell: munitions resupply and the surge sortie were cut so
     Force Development fits one screen); the engine still reads them in an old buy list */
  return out.map(function (c) { var i = buyInfo(st, side, c); c.name = i.name; c.cost = i.cost; c.approve = i.cost > APPROVE;
    c.needs = needsOf(c.item); c.also = alsoOf(c.item); c.locked = !unlocked(st, side, c.item); return c; });
}
/* The supply a day will bring in, with the reasons (for the seat screens and the resolve step). */
/* Income comes from what the side holds (Captain Russell, 20 Dec 2026: tied to the bases, not for existing):
   supply from the Main Base, the islands it claims and its Supply depots (an Outpost pays nothing by itself, 27 Dec 2026);
   XP every day and from each island claimed. Pass the day's main effort to count Logistics or Research. */
/* Logistics, Research and Show of force (1 Victory Point; Captain Russell, 24 Dec 2026) pay out the moment the A5/A9 locks them in (Captain Russell, 21 Dec 2026: like Afterburners and
   Intelligence, which work at once). */
function focusPaid(st, side) { return !!(st.mePaid && st.mePaid[side] === st.turn); }
function payFocus(st, side, me) {
  if (me !== "logistics" && me !== "research" && me !== "show") return false;
  if (focusPaid(st, side)) return false;
  st.mePaid = st.mePaid || {usa: 0, china: 0}; st.mePaid[side] = st.turn;
  if (me === "logistics") st.supply[side] += 4; else if (me === "show") st.vp[side] += SCORE.show; else gainXp(st, side, XP.effort);
  return true;
}
function incomeFor(st, side, me) {
  var inc = 0, parts = [];
  Object.keys(st.bases).forEach(function (k) {
    var b = st.bases[k]; if (b.side !== side) return;
    if (b.kind === "main") inc += SC.income.main;
  });
  parts.push("Main Base " + inc);
  SC.islands.forEach(function (isl) {
    if (st.islands[isl.id].holder !== side) return;
    var n = islandSupply(isl, st); inc += n; parts.push(isl.name + " " + n);
  });
  var dep = buildings(st, side, "depot").length;
  if (dep) { inc += SC.income.depot * dep; parts.push("supply depot" + (dep > 1 ? "s" : "") + " " + SC.income.depot * dep); }
  if (me === "logistics" && !focusPaid(st, side)) { inc += 4; parts.push("main effort logistics 4"); }
  return {total: inc, parts: parts};
}
/* What the side will earn at the end of today with these orders (its main effort counted). */
function projected(st, side, orders) {
  var me = orders && orders.mainEffort;
  var i = incomeFor(st, side, me), r = xpFor(st, side, me);
  return {sup: i.total, xp: r.total, supParts: i.parts, xpParts: r.parts};
}
/* XP at the end of the day: every day, each island held, the research station, and a Research main effort not paid yet. */
function xpFor(st, side, me) {
  var n = XP.day, parts = ["every day " + XP.day];
  SC.islands.forEach(function (isl) {
    if (st.islands[isl.id].holder !== side) return;
    var x = islandXp(isl, st); n += x; parts.push(isl.name + " " + x);
  });
  if (me === "research" && !focusPaid(st, side)) { n += XP.effort; parts.push("main effort research " + XP.effort); }
  return {total: n, parts: parts};
}

/* ---------- checking orders ---------- */
/* orders = {units: {id: {to:[x,y], loadout:"aa"|"strike", strike:{x,y,target}, salvo:{x,y,target,n},
   fire:{x,y,target} (DF-26), mode:"sensors"|"rapid" (SAM posture), drop:true, lift:unit id (airlift a SAM or engineer team), op:true (an engineer team starts an Outpost), fix:true (it repairs the base or building it ends the day on), looks:type (a decoy)}},
   sat:[x,y], sat2:[x,y] (a second photo, when a side has one), mainEffort:focus key, meLock:true,
   buy:[{id, item, at, unit}] (A4/A7), approve:{buyId:true|false} (JFACC: true approved and locked, false denied), reload:[unit id] (A4/A7),
   mark:[unit id] (A2, the enemy unit it tracks and targets, [] for none)}. A unit's loadout may also be "sead" (multirole), and task "sweep"|"hunt" (fighters).
   Returns {orders (only what is legal), errors: [text], spend: the supply it will cost}. */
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
  var spend = 0, have = st.supply[side] || 0; var opSites = [], sites = [], moves = movesOk(st, side, orders);
  Object.keys(orders.units || {}).forEach(function (id) {
    var o = orders.units[id] || {}, u = unitById(st, id);
    if (!u || !u.alive || u.side !== side) { errors.push("No unit " + id + " to order."); return; }
    var d = def(u), c = {}, name = u.label;
    if (o.to) {
      var ok = moves.units[id].to, tkn = !ok && airTaken(st, u, moves, true)[key(o.to[0], o.to[1])];
      if (ok) c.to = [o.to[0], o.to[1]]; else if (tkn) errors.push(name + ": " + tkn.label + " already ends the day in that tile."); else errors.push(name + ": can't reach that tile.");
    }
    if (o.loadout) { if (d.multirole && (o.loadout === "aa" || o.loadout === "strike" || o.loadout === "sead")) c.loadout = o.loadout; else errors.push(name + ": no loadout choice."); }
    if (o.task) { if (taskable(u) && TASKS[o.task]) c.task = o.task; else errors.push(name + ": no fighter task to set."); }
    /* what a plain decoy looks like for the rest of the match (the A2 picks); one already locked in keeps its look */
    if (o.looks) { if (d.kind === "decoy" && looksOk(side, o.looks)) { if (plainDecoy(u)) c.looks = o.looks; } else errors.push(name + ": can't look like that."); }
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
      else if (!inBoard(o.salvo.x, o.salvo.y) || dist(end[0], end[1], o.salvo.x, o.salvo.y) > d.salvoRange) errors.push(name + ": that target is beyond " + d.salvoRange + " tiles.");
      else if (strikeOk(o.salvo.x, o.salvo.y)) c.salvo = {x: o.salvo.x, y: o.salvo.y, target: o.salvo.target || null, n: Math.max(1, Math.min(u.salvos, o.salvo.n || 1))};
    }
    if (o.fire) {
      if (!d.missile) errors.push(name + ": can't fire missiles.");
      else if (u.ready && u.ready > st.turn) errors.push(name + ": reloading, ready on day " + u.ready + ".");
      else if (!inBoard(o.fire.x, o.fire.y) || dist(end[0], end[1], o.fire.x, o.fire.y) > d.missile.range) errors.push(name + ": that target is beyond " + d.missile.range + " tiles.");
      else if (strikeOk(o.fire.x, o.fire.y)) c.fire = {x: o.fire.x, y: o.fire.y, target: o.fire.target || null};
    }
    if (o.mode && postureLocked(st, u)) { /* locked in today: it stays as it is */ }
    else if (o.mode) { if (d.sam && u.type !== "decoy" && SAM_MODES[o.mode]) c.mode = o.mode; else errors.push(name + ": no posture to set."); }
    var gAboard = d.carry ? garrisonsAboard(st, u) : 0, big = d.carry ? bigsAboard(st, u) : [];
    /* a load order (computer staffs; a person's screen locks it in at once) loads on this base before it flies */
    if (o.load && d.carry) {
      var lw = loadWhy(st, side, u, o.load);
      if (lw && !(u.loadDay === st.turn && loadList(o.load).every(function (q) { return cargoOf(u).indexOf(q) >= 0; }))) errors.push(name + ": " + lw);
      else if (!lw) { c.load = loadList(o.load).filter(function (q) { return cargoOf(u).indexOf(q) < 0; }); var lq = c.load.map(function (q) { return unitById(st, q); });
        gAboard += lq.filter(function (q) { return q.type === "garrison"; }).length; big = big.concat(lq.filter(bigLoad)); }
    }
    if (u.aboard && unitById(st, u.aboard) && unitById(st, u.aboard).alive) {
      if (o.to || o.fire || o.mode || o.op || o.fix || o.site) errors.push(name + " is packed aboard " + unitById(st, u.aboard).label + ": it moves with it and can't act.");
      out.units[id] = {}; return;
    }
    if (o.drop) {
      if (!d.carry) errors.push(name + ": can't carry an infantry unit.");
      else if (!gAboard) errors.push(name + ": no infantry aboard.");
      else if (!islandAt(end[0], end[1]) && !raidCell(side, end[0], end[1])) errors.push(name + ": infantry land on an island or the enemy's coast.");
      else c.drop = true;   /* the infantry was paid for when it was bought */
    }
    /* An engineer team starts an Outpost or a building where it ends its move (Captain Russell, 24 and 27 Dec 2026)... */
    if (o.op || o.site) {
      var what = o.op ? "an Outpost" : BLD[o.site] ? an(BLD[o.site].name) : "that", join = !o.op && (openSite(st, side, o.site, end[0], end[1]) || sites.some(function (q) { return q.k === o.site && q.x === end[0] && q.y === end[1]; }));
      var ow = !d.eng || u.work || join ? "" : o.op ? outpostWhy(st, side, end[0], end[1], opSites, id) : siteWhy(st, side, o.site, end[0], end[1], sites);
      if (!d.eng) errors.push(name + ": only an engineer team builds.");
      else if (u.work) errors.push(name + ": already at work.");
      else if (o.to && !c.to) { /* it can't get there: said already */ }
      else if (ow) errors.push(name + ": can't build " + what + " here. " + ow);
      else if (join) c.site = o.site;   /* a second team speeds up the work; nothing more to pay */
      else if (o.op ? needOk(buildKey(st, id, o), outpostCost(st, side), name + ": the Outpost", "A4/A7") : needOk(buildKey(st, id, o), BLD[o.site].cost, name + ": the " + BLD[o.site].name, "A4/A7")) {
        if (o.op) { c.op = true; opSites.push(end.slice()); spend += outpostCost(st, side); }
        else { c.site = o.site; sites.push({k: o.site, x: end[0], y: end[1], place: siteBase(st, side, o.site, end[0], end[1], sites).base}); spend += BLD[o.site].cost; }
      }
    }
    /* ...or repairs the base or the building there */
    if (o.fix) {
      var fw = d.eng && !u.work ? fixWhy(st, side, u, {units: out.units}, end) : "";
      if (!d.eng) errors.push(name + ": only an engineer team repairs.");
      else if (u.work) errors.push(name + ": already at work.");
      else if (o.to && !c.to) { /* it can't get there: said already */ }
      else if (c.op || c.site) errors.push(name + ": one job a day, building or repairing.");
      else if (fw) errors.push(name + ": can't repair. " + fw);
      else if (needOk(buildKey(st, id, o), fixCost(st, side, u), name + ": the repair")) { c.fix = true; spend += fixCost(st, side, u); }
    }
    /* airlift a SAM (Captain Russell, 21 Dec 2026): the airlifter starts the day on one of its bases in the SAM's cell
       and flies it to land its side holds, home coast or island, in place of infantry */
    if (o.lift) {
      var downs = [];
      loadList(o.lift).forEach(function (lid) {
        var sam = unitById(st, lid), sw = sam && !c.drop ? setDownWhy(st, side, sam, end[0], end[1]) : "";   /* it lands behind the infantry aboard with it */
        if (!d.carry) errors.push(name + ": can't carry it.");
        else if (!sam || big.indexOf(sam) < 0) errors.push(name + ": load it first.");
        else if (sw) errors.push(name + ": can't land " + sam.label + ". " + sw);
        else downs.push(sam.id);
      });
      if (downs.length) c.lift = liftOrder(downs);
    }
    if (damaged(u)) {
      if (o.strike || o.salvo || o.drop || o.lift || o.load) errors.push(name + " is damaged: it can't strike or carry today.");
      c = u.parked ? {} : {to: rtbCell(st, u, moves)};
    }
    out.units[id] = c;
  });
  /* a SAM being airlifted doesn't move on its own; one airlifter per SAM */
  var liftedSam = {}, loadedSam = {};
  Object.keys(out.units).forEach(function (id) {
    var c = out.units[id]; if (!c.load) return;
    var bad = c.load.filter(function (q) { var sc = out.units[q]; return loadedSam[q] || (sc && (sc.to || sc.fire || sc.op || sc.fix || sc.site)); });
    if (bad.length) { errors.push(unitById(st, id).label + ": " + unitById(st, bad[0]).label + " can't be loaded and also move or act today."); delete c.load; delete c.lift; delete c.drop; return; }
    c.load.forEach(function (q) { loadedSam[q] = true; });
  });
  Object.keys(out.units).forEach(function (id) {
    var c = out.units[id]; if (!c.lift) return;
    var free = loadList(c.lift).filter(function (q) {
      if (liftedSam[q]) { errors.push(unitById(st, id).label + ": " + unitById(st, q).label + " is already moving today."); return false; }
      return liftedSam[q] = true;
    });
    if (free.length) c.lift = liftOrder(free); else delete c.lift;
  });
  /* SAM and bomber reloads (A4/A7, Captain Russell, 21 Dec 2026): a reload fills a SAM's missiles or puts one salvo
     on a bomber parked at a base or strip; the side gets reloadsFor(st, side) a day */
  out.reload = [];
  var rmax = reloadsFor(st, side);
  (orders.reload || []).forEach(function (rid) {
    var r = unitById(st, rid), rd = r && def(r);
    if (!r || !r.alive || r.side !== side || out.reload.indexOf(rid) >= 0) { errors.push("Reload: pick one of your SAMs or bombers."); return; }
    if (out.reload.length >= rmax) { errors.push("Reload: " + rmax + " a day."); return; }
    if (rd.sam && r.type !== "decoy") { if (magOf(r) >= (rd.mag || 4)) errors.push("Reload: " + r.label + " is already full."); else out.reload.push(rid); return; }
    if (rd.salvos) { if (!r.parked || !fieldAt(st, side, r.x, r.y)) errors.push("Reload: " + r.label + " must be parked on a base or Outpost."); else if (r.salvos >= salvoCap(st, r)) errors.push("Reload: " + r.label + " is already full."); else out.reload.push(rid); return; }
    errors.push("Reload: " + r.label + " takes no reloads.");
  });
  /* once every photo is taken there is nothing left to aim */
  if (!satUsed(st, side)) {
    var aims = satAims(orders);
    if (aims.length && !satTurn(st, side)) errors.push("Satellite: not overhead today.");
    else aims.forEach(function (q, i) {
      if (i && q.key === aims[0].key) return;
      if (!inBoard(q.at[0], q.at[1])) return errors.push("Satellite: aim it at a tile on the map.");
      if (satAims(out).length >= satLeft(st, side)) return;
      if (actOk(q.key, i ? "Second satellite photo" : "Satellite photo")) out[q.f] = [q.at[0], q.at[1]];
    });
  }
  if (orders.mainEffort) { if (FOCUS_KEYS.indexOf(orders.mainEffort) >= 0) out.mainEffort = orders.mainEffort; else errors.push("Main effort: pick one of the focus areas."); }
  /* Track and Target: enemy units the side sees now, within reach of its radar planes (Captain Russell, 25 Dec 2026) */
  out.mark = [];
  if (orders.mark && orders.mark.length) {
    var inSight = st.standIn === side ? null : visNow(st, side, Object.assign({}, orders, {mark: []})).units;
    if (!markIds(orders).length) errors.push("Track and Target: pick an enemy unit your side sees.");
    markIds(orders).forEach(function (id) {
      var t = unitById(st, id);
      if (!t || t.side === side || !t.alive || t.aboard || (inSight && !inSight[id])) errors.push("Track and Target: pick an enemy unit your side sees.");
      else if (!trackRadar(st, side, t)) errors.push("Track and Target: pick an enemy unit within " + TRACK_R + " tiles of a radar plane.");
      else if (!trackFits(st, side, out.mark.concat(id))) errors.push("Track and Target: each radar plane tracks " + trackEach(st, side) + " a day.");
      else if (actOk(spendKey("mark", id), "Track and Target")) out.mark.push(id);
    });
  }
  /* no base posture since 19 Dec 2026 (Captain Russell): every base stays ready */
  /* the buy list, in order: each entry must be legal, approved if it is over APPROVE, and affordable */
  var approve = okd, seen = {}, surged = {};
  allBuys(orders).forEach(function (q) {
    var b = q.b || {}, info = buyInfo(st, side, b), label = info ? info.name : "That item";
    if (!info || !b.id || seen[b.id]) { errors.push("Can't buy: " + label + " isn't something you can buy."); return; }
    seen[b.id] = true;
    if (info.cost > APPROVE && approve[b.id] === false) return;   /* denied by its approver: dropped, no error */
    if (!unlocked(st, side, b.item)) { var tl = talentOf(b.item); errors.push("Can't buy: " + label + (tl && !has(st, side, tl) ? " needs the " + UPG[tl].name + " talent first." : " needs " + an(BLD[missingOf(st, side, b.item)].name) + " first.")); return; }
    var e = {id: String(b.id), item: b.item};
    if (info.kind === "unit") {
      var ud = UNITS[info.k];
      if ((ud.side !== side && ud.side !== "both") || ud.kind === "space" || ud.free) { errors.push("Can't buy: " + label + " isn't yours to buy."); return; }
      var from = makerId(st, side, info.k, b.at);
      if (!from) { errors.push("Can't buy: " + label + " has to come from " + (ud.needs === "main" ? "your Main Base" : an(BLD[ud.needs].name) + " that stands") + "."); return; }
      if (makeLeft(st, side, info.k, from, {buy: out.buy}) <= 0) { errors.push("Can't buy: " + (ud.needs === "main" ? st.bases[from].name : "the " + BLD[ud.needs].name) + " makes " + MAKE + " units a day."); return; }
      e.at = from;
    }
    if (info.kind === "bld") {
      errors.push("An engineer team builds " + an(label) + "."); return;
    }
    if (info.kind === "item" && info.k === "surge") {
      var su = unitById(st, b.unit);
      if (!su || !su.alive || su.side !== side || !isAir(su) || su.rest === st.turn || surged[su.id]) { errors.push("Pick an aircraft that can fly today for the surge sortie."); return; }
      surged[su.id] = true; e.unit = su.id;
    }
    if (info.cost > APPROVE && !approve[e.id]) { errors.push("Can't buy: " + label + " (" + info.cost + ") needs the " + approverOf(b.item) + "'s approval."); return; }
    if (spend + info.cost > have) { errors.push("Not enough supply for " + label + " (" + info.cost + "); " + Math.max(0, have - spend) + " left."); return; }
    spend += info.cost;
    e.cost = info.cost;
    if (info.cost > APPROVE) out.approve[e.id] = true;
    out.buy.push(e);
  });
  if (spend > have) errors.push("Supply: these orders spend " + spend + " but you have " + have + ".");
  /* research a computer staff picked for the day; a person's picks are made at once (learn) */
  out.learn = (orders.learn || []).filter(function (k) { return !!UPG[k]; });
  /* its Allied reinforcements pick, the same way (allyPick) */
  var al = alliesOf(st, side); out.ally = al && !al.pick && al.opts.indexOf(orders.ally) >= 0 ? orders.ally : null;
  return {orders: out, errors: errors, spend: spend};
}

/* ---------- resolving a day ---------- */
var AIR_PRIORITY = ["Bomber", "Early warning", "Tanker", "Stealth multirole", "Airlift", "Air superiority", "ISR drone"];
var SAM_PRIORITY = ["Bomber", "Stealth multirole", "Early warning", "Tanker", "Airlift", "Air superiority", "ISR drone"];
function prioOf(list, u) { var i = list.indexOf(def(u).role); return i < 0 ? 99 : i; }

/* The A5/A9's measures of effectiveness (Captain Russell, 18 Dec 2026), recorded for each side at the end of every
   day: points, islands held, own aircraft flying, own units (and aircraft) lost and enemy units destroyed so far, supply on hand.
   Wave 18 (20 Dec 2026, the Analysis Window): more per day, fields only added, all from what the side itself knows:
   rp research points on hand, inc / rinc tomorrow's supply and XP, me the main effort used, units / lostBy /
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
    rp: researchOf(st, s), inc: incomeFor(st, s).total, rinc: xpFor(st, s).total, me: cx.me || null,
    units: tally(mine.filter(function (u) { return u.alive; })), lostBy: tally(mine.filter(function (u) { return !u.alive; })),
    killsBy: tally(theirs.filter(function (u) { return !u.alive; })),
    bld: bl.filter(function (b) { return b.side === s && b.alive; }).length, bldBy: tally(bl.filter(function (b) { return b.side === s && b.alive; }), function (b) { return b.kind; }),
    bldLost: bl.filter(function (b) { return b.side === s && !b.alive; }).length, bldKills: bl.filter(function (b) { return b.side === o && !b.alive; }).length,
    upg: Object.keys(UPG).reduce(function (n, k) { return n + (has(st, s, k) ? 1 : 0); }, 0),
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
    else log({k: "income", side: s, quiet: true, text: SIDE_NAME[s] + " main effort " + (O[s].mainEffort === "logistics" ? "Logistics: +4 supply" : "Research: +" + XP.effort + " XP") + "."}); });
  if (!st.moe) st.moe = {usa: [], china: []};
  /* high rolls win (Captain Russell, 25 Dec 2026): a 10% shot needs a 91 or better (rollFor) */
  function roll(pct) { var r = 100 - Math.floor(rnd() * 100); return {roll: r, hit: r >= rollFor(pct)}; }
  function byIdF(p, q) { return p.id < q.id ? -1 : 1; }
  var dmg = {};   /* damage taken this step, applied together */
  /* A SAM engagement: one missile, or two at once with Rapid Deployment while it has them, each with its own roll.
     Returns {hits, hit, roll, hit1, roll2, hit2, n} for the log. */
  function samFire(q, pct) {
    var n = rapidFire(st, q) ? Math.min(2, magOf(q)) : 1, a = roll(pct), b = n > 1 ? roll(pct) : null;
    q.ammo = magOf(q) - n; q.shot = st.turn;
    if (q.ammo === 0) log({k: "info", side: q.side, at: [q.x, q.y], quiet: true, text: SIDE_NAME[q.side] + " " + q.label + " is out of missiles until the A4/A7 reloads it."});
    var hits = (a.hit ? 1 : 0) + (b && b.hit ? 1 : 0);
    return {n: n, hits: hits, hit: hits > 0, roll: a.roll, hit1: a.hit, roll2: b ? b.roll : undefined, hit2: b ? b.hit : undefined,
      odds: pct + "%" + (n > 1 ? " each" : ""), how: n > 1 ? "fires two missiles at " : "fires at ", res: n < 2 ? (a.hit ? "hit." : "miss.") : hits === 2 ? "both hit." : hits ? "one hits." : "both miss."};
  }
  /* +1 XP for each enemy unit, building or Outpost destroyed; a full bar is a research point */
  function earn(s, n) { if (gainXp(st, s, n)) log({k: "income", side: s, quiet: true, text: SIDE_NAME[s] + " fills its XP bar: +1 research point."}); }
  function kill(u, by, how) {
    if (!u.alive) return;
    u.alive = false; u.hp = 0;
    var d = def(u);
    if (d.carry) st.units.forEach(function (q) { if (q.alive && q.aboard === u.id) kill(q, by, "lost aboard " + u.label); });
    if (u.type === "decoy") { u.exposed = true; log({k: "kill", side: by || u.side, at: [u.x, u.y], unit: u.id, text: SIDE_NAME[u.side] + " " + (u.fake || u.label) + " was a decoy" + (how ? " (" + how + ")" : "") + ". No points."}); return; }
    if (by) { var pts = killPts(u.type); st.vp[by] += pts; if (by !== u.side) earn(by, XP.kill);
      log({k: "kill", side: by, at: [u.x, u.y], unit: u.id, text: SIDE_NAME[u.side] + " " + u.label + " destroyed" + (how ? " (" + how + ")" : "") + ". " + SIDE_NAME[by] + " +" + pts + " VP.", vp: pts}); }
  }
  function hurt(u, n, by, how) {
    if (!u.alive || n <= 0) return;
    u.hp -= n; if (u.hp <= 0) { kill(u, by, how); return; }
    if (isAir(u)) log({k: "damaged", side: u.side, at: [u.x, u.y], unit: u.id, both: true, text: SIDE_NAME[u.side] + " " + u.label + " is damaged (" + how + ") and heads home for repair."});
  }

  /* The satellite photo is taken before anything moves (it is normally taken already, when the A2 aimed it) */
  SIDES.forEach(function (s) { satAims(O[s]).forEach(function (q) { if (!satUsed(st, s)) satShot(st, s, q.at); }); });

  /* 0. Purchases are paid now and arrive at the end of the turn; a computer staff's research picks are made */
  SIDES.forEach(function (s) { O[s].learn.forEach(function (k) { if (learn(st, s, k)) log({k: "upgrade", side: s, what: k, text: SIDE_NAME[s] + " modernizes: " + UPG[k].name + "."}); }); });
  /* Allied reinforcements nobody picked: the computer staff's pick, else the first on the list */
  SIDES.forEach(function (s) {
    var al = alliesOf(st, s), nu = al && !al.pick && allyPick(st, s, O[s].ally || al.opts[0]);
    if (nu) log({k: "arrive", side: s, at: [nu.x, nu.y], text: SIDE_NAME[s] + " allied reinforcements: " + nu.label + " arrives at " + mainBase(st, s).name + "."});
  });
  delete st.ally;
  var surge = {};
  SIDES.forEach(function (s) {
    O[s].buy.forEach(function (b) {
      var info = buyInfo(st, s, b);
      st.supply[s] -= b.cost;
      log({k: "buy", side: s, quiet: true, text: SIDE_NAME[s] + " buys " + info.name + (b.at ? " (" + placeName(st, b.at) + ")" : "") + ": -" + b.cost + " supply."});
      if (info.kind === "item" && info.k === "surge") surge[b.unit] = true;
    });
  });

  /* The Offensive Cyber Team: people's screens use it at once (useCyber); a computer JFACC's order lands here */
  SIDES.forEach(function (s) { if (((rawOrders || {})[s] || {}).cyber) useCyber(st, s); });
  if (st.cyber && st.cyber.turn === st.turn) log({k: "cyber", side: st.cyber.by, both: true, text: (st.cyber.by === "usa" ? "The US Offensive Cyber Team took every Chinese" : "The Chinese Offensive Cyber Team took every US") + " SAM offline through day " + (st.turn + CYBER_DAYS - 1) + "."});

  /* 1. Posture, SAM modes and loadouts take effect */
  SIDES.forEach(function (s) {
    Object.keys(O[s].posture).forEach(function (bid) { st.bases[bid].posture = O[s].posture[bid]; });
    Object.keys(O[s].units).forEach(function (id) {
      var u = unitById(st, id), o = O[s].units[id];
      if (o.mode) { u.mode = o.mode; u.modeDay = st.turn; }
      if (o.loadout) u.loadout = o.loadout;
      if (o.task) u.task = o.task;
      if (o.looks) lockLooks(st, s, id, o.looks);   /* picked but not locked in: it takes the look before the move */
      if (o.load) lockCargo(st, s, id, o.load);   /* a load order not yet locked in loads before the move */
    });
  });
  /* SAMs offline today: every one of a side under a cyber attack, and any a SEAD missile silences */
  var offline = {};
  st.units.forEach(function (u) { if (samDown(st, u)) offline[u.id] = true; });

  /* 2. Movement, all at once */
  var dest = {}, path = {}, startParked = {}, farm = {}, hurtBefore = {};   /* hurtBefore: damaged before today, so a tanker hit today still gives today's fuel (26 Dec 2026) */
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) { var o = O[s].units[id]; if (o.to) dest[id] = o.to; });
  });
  st.units.forEach(function (u) {
    if (!u.alive || !isAir(u)) return;
    if (u.parked) startParked[u.id] = true;
    if (damaged(u)) hurtBefore[u.id] = true;
    if (damaged(u) && !u.parked) { dest[u.id] = rtbCell(st, u, O[u.side]); log({k: "info", side: u.side, at: [u.x, u.y], quiet: true, text: SIDE_NAME[u.side] + " " + u.label + " is damaged and flies home."}); }
  });
  var dawn = st.units.map(function (u) { return Object.assign({}, u); });
  st.units.forEach(function (u) {
    var to = dest[u.id]; if (!to || !u.alive) return;
    var from = [u.x, u.y];
    if (to[0] === u.x && to[1] === u.y) return;
    path[u.id] = moveRoute(st, u, to);
    farm[u.id] = farmBoost(st, u);   /* it launched off a base with a fuel farm */
    u.x = to[0]; u.y = to[1];
    if (isAir(u)) u.parked = !!fieldAt(st, u.side, u.x, u.y);
    var mv = {k: "move", side: u.side, unit: u.id, from: from, at: [u.x, u.y], quiet: true, text: SIDE_NAME[u.side] + " " + u.label + " moves to " + placeOf(u.x, u.y) + "."};
    if (overGround(u)) mv.way = path[u.id];   /* the playback and the debrief follow it */
    log(mv);
  });
  glimpse(st, dawn, path, ev);
  /* packed SAMs ride with their airlifter; a deliver order unpacks it where the airlifter ends */
  st.units.forEach(function (q) { var a = q.alive && q.aboard && unitById(st, q.aboard); if (!a || !a.alive) return;
    var from = [q.x, q.y]; q.x = a.x; q.y = a.y;
    if (from[0] !== q.x || from[1] !== q.y) log({k: "move", side: q.side, unit: q.id, carrier: a.id, from: from, at: [q.x, q.y], quiet: true, text: SIDE_NAME[q.side] + " " + a.label + " carries " + q.label + " to " + placeOf(q.x, q.y) + "."}); });
  /* troops nobody saw may be waiting on the island: then the cargo stays aboard */
  function canLand(s, a, q) {
    var isl = islandAt(a.x, a.y); if (!isl || !enemyAlone(st, s, isl)) return true;
    log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " couldn't land " + q.label + ": " + SIDE_NAME[OTHER[s]] + " troops are on " + isl.name + "."}); return false;
  }
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.lift || !a.alive) return;
      loadList(o.lift).forEach(function (lid) {
        var q = unitById(st, lid), isl = islandAt(a.x, a.y);
        if (!q || !q.alive || q.aboard !== a.id || def(q).eng) return;   /* an engineer team lands with the infantry (step 7) */
        if (o.drop && isl && enemyAlone(st, s, isl)) return;             /* and so does a SAM whose infantry clears the way first */
        if (!canLand(s, a, q)) return;
        unload(st, a, q);
        log({k: "move", land: true, carrier: a.id, side: s, unit: q.id, from: [q.x, q.y], at: [q.x, q.y], text: SIDE_NAME[s] + " " + a.label + " lands " + q.label + " on " + placeOf(q.x, q.y) + "."});
      });
    });
  });
  var ME = {usa: O.usa.mainEffort, china: O.china.mainEffort};
  SIDES.forEach(function (s) { var f = focusOf(ME[s]); if (f) log({k: "info", side: s, quiet: true, text: SIDE_NAME[s] + " main effort: " + f.name + "."}); });

  /* 3. Sensors after the move (each side's satellite photo counts today) */
  var vis = {}; FOCUS_NOW = ME;
  st.meVis = {turn: st.turn, usa: ME.usa === "isr", china: ME.china === "isr"};
  SIDES.forEach(function (s) {
    satShots(satTaken(st, s)).forEach(function (took) { log({k: "sat", side: s, area: took.area, text: SIDE_NAME[s] + " satellite photographed " + zoneCells(took.area).length + " tiles around " + placeOf(took.at[0], took.at[1]) + " earlier in the day."}); });
    vis[s] = visibility(st, s, null, markIds(O[s]));
  });
  FOCUS_NOW = null;

  /* the enemy units each side tracks today: first in line for every attack that can reach them */
  var marks = {usa: markIds(O.usa), china: markIds(O.china)};
  function marked(side, t) { return !!t && !!t.id && marks[side].indexOf(t.id) >= 0; }

  /* 4. Air combat: every armed fighter shoots once (twice on a surge); one shot down today still fires. */
  var shots = [];
  st.units.forEach(function (a) {
    if (!shootsAir(a) || a.rest === st.turn) return;
    var them = OTHER[a.side], rg = aaRangeOf(st, a);
    var inRange = st.units.filter(function (t) {
      return t.side === them && airborne(t) && vis[a.side].units[t.id] && dist(a.x, a.y, t.x, t.y) <= rg;
    });
    if (!inRange.length) return;
    var fighters = inRange.filter(shootsAir), others = inRange.filter(function (t) { return !shootsAir(t); });
    /* Sweep (the default): escorts screen, fight the fighters first. Hunt: go for the support aircraft first. */
    var hunt = taskOf(a) === "hunt" && others.length > 0;
    var sh = {a: a, pools: [inRange.filter(function (t) { return marked(a.side, t); })].concat(hunt ? [others, fighters] : [fighters, others])};
    shots.push(sh); if (surge[a.id]) shots.push(sh);
  });
  /* Focus fire (Captain Russell, 24 Dec 2026: put the shots on one aircraft and kill it, don't wound several). A side's
     fighters work as one: they pick the enemy aircraft they have the best chance to shoot down with everyone in range
     (weighed by what it costs), and keep firing at it until it is down. Whoever still has a shot then goes for the next one.
     What the A2 tracks comes before Sweep and Hunt (Captain Russell, the same day). */
  function hitsLeft(t) { return t.hp - (dmg[t.id] || 0); }
  function poolOf(sh) { for (var i = 0; i < sh.pools.length; i++) { var p = sh.pools[i].filter(function (t) { return hitsLeft(t) > 0; }); if (p.length) return p; } return []; }
  function aaPct(sh, t) { return odds(st, sh.a, t, "aa", {mainEffort: ME[sh.a.side], marked: marked(sh.a.side, t)}).pct; }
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
      return (q.down - p.down) || (p.left - q.left) || (q.pcts.length - p.pcts.length) || (p.air && q.air ? prioOf(AIR_PRIORITY, p.t) - prioOf(AIR_PRIORITY, q.t) : (def(q.t).aa || 0) - (def(p.t).aa || 0)) || (p.t.id < q.t.id ? -1 : 1);
    })[0];
  }
  function fireAt(sh, t) {
    var a = sh.a, pct = aaPct(sh, t), r = roll(pct);
    log({k: "shot", side: a.side, from: [a.x, a.y], at: [t.x, t.y], unit: a.id, target: t.id, pct: pct, roll: r.roll, hit: r.hit, hunt: taskOf(a) === "hunt" || undefined,
      text: SIDE_NAME[a.side] + " " + a.label + (taskOf(a) === "hunt" ? " (Hunt)" : "") + " fires at " + t.label + " (" + pct + "%): " + (r.hit ? "hit." : "miss.")});
    if (r.hit) dmg[t.id] = (dmg[t.id] || 0) + 1;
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
  Object.keys(dmg).forEach(function (id) { var t = unitById(st, id); hurt(t, dmg[id], OTHER[t.side], "air-to-air"); });
  dmg = {};

  /* 4b. SEAD (Captain Russell, 21 Dec 2026, gameplay review): a multirole jet on its SEAD loadout fires one
     anti-radiation missile at an enemy SAM its side sees within SEAD_RANGE of where it ends the day (the tracked
     SAM first, then one not already offline, then the nearest). A hit silences the SAM for the day: no shots at
     aircraft and no intercepts. */
  /* the strike rules hold for SEAD too: nothing in a city */
  function seadOk(side, x, y) { return !cityAt(x, y); }
  st.units.filter(function (a) { return def(a).multirole && a.loadout === "sead" && airborne(a); }).sort(byIdF).forEach(function (a) {
    if (damaged(a) || a.rest === st.turn) return;
    var them = OTHER[a.side];
    var cand = st.units.filter(function (t) {
      return t.alive && t.side === them && vis[a.side].units[t.id] && UNITS[shownType(st, a.side, t)].sam && dist(a.x, a.y, t.x, t.y) <= SEAD_RANGE && seadOk(a.side, t.x, t.y);
    }).sort(function (p, q) {
      return ((marked(a.side, q) ? 1 : 0) - (marked(a.side, p) ? 1 : 0)) || ((offline[p.id] ? 1 : 0) - (offline[q.id] ? 1 : 0)) ||
        (dist(a.x, a.y, p.x, p.y) - dist(a.x, a.y, q.x, q.y)) || (p.id < q.id ? -1 : 1);
    });
    var t = cand[0];
    if (!t) { log({k: "info", side: a.side, at: [a.x, a.y], quiet: true, text: SIDE_NAME[a.side] + " " + a.label + " found no enemy SAM radar within " + SEAD_RANGE + " tiles for its anti-radiation missile."}); return; }
    var so = odds(st, a, t, "sead", {marked: marked(a.side, t)}), sr = roll(so.pct), tl = shownLabel(st, a.side, t);
    log({k: "sead", side: a.side, from: [a.x, a.y], at: [t.x, t.y], unit: a.id, target: t.id, pct: so.pct, roll: sr.roll, hit: sr.hit,
      text: SIDE_NAME[a.side] + " " + a.label + " fires an anti-radiation missile at " + tl + " (" + so.pct + "%): " + (sr.hit ? (t.type === "decoy" ? "hit." : "hit, its radar is silenced for the day.") : "miss.")});
    if (!sr.hit) return;
    if (t.type === "decoy") { kill(t, a.side, "anti-radiation missile"); return; }
    offline[t.id] = true;
  });

  /* 5. SAMs fire at aircraft their own radar sees. 
     Run the gauntlet (Captain Russell, 21 Dec 2026, gameplay review): after that, a SAM also takes one shot at each
     enemy aircraft its own radar saw fly through its reach today (any cell of the flight after the start), as long
     as it has missiles left. */
  function radarSees(own, t) {   /* sea fog: over water, only the next cell */
    return sees(own, t) && (!seaFog(st, t.x, t.y) || dist(own.x, own.y, t.x, t.y) <= 1);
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
    var them = OTHER[s.side], rg = samRangeOf(st, s), own = {x: s.x, y: s.y, see: Math.max(d.see + (sensing(st, s) ? 1 : 0), rg), seeStealth: sensorOf(st, s, 0).seeStealth || 1}, most = d.samShots + (has(st, s.side, "layered") ? 1 : 0);
    var tgts = st.units.filter(function (t) {
      if (t.side !== them || !airborne(t) || dist(s.x, s.y, t.x, t.y) > rg) return false;
      return radarSees(own, t) || marked(s.side, t);   /* a tracked aircraft can't hide from a SAM in range */
    }).sort(function (p, q) { return ((marked(s.side, q) ? 1 : 0) - (marked(s.side, p) ? 1 : 0)) || (prioOf(SAM_PRIORITY, p) - prioOf(SAM_PRIORITY, q)) || (p.id < q.id ? -1 : 1); });
    var fired = 0;
    for (var pass = 0; pass < 2 && fired < most && magOf(s) > 0; pass++)
      for (var i = 0; i < tgts.length && fired < most && magOf(s) > 0; i++) {
        var t = tgts[i]; if (!t.alive) continue;
        var o = odds(st, s, t, "sam", {mainEffort: ME[s.side], marked: marked(s.side, t)}), r = samFire(s, o.pct); fired++;
        log({k: "sam", side: s.side, from: [s.x, s.y], at: [t.x, t.y], unit: s.id, target: t.id, pct: o.pct, roll: r.roll, hit: r.hit, hit1: r.hit1, roll2: r.roll2, hit2: r.hit2,
          text: SIDE_NAME[s.side] + " " + s.label + " " + r.how + t.label + " (" + r.odds + "): " + r.res});
        if (r.hit) hurt(t, r.hits, s.side, "SAM");
      }
    var shotAt = {}; tgts.forEach(function (t) { shotAt[t.id] = true; });
    st.units.filter(function (t) { return t.side === them && t.alive && isAir(t) && !shotAt[t.id] && path[t.id]; }).sort(function (p, q) { return ((marked(s.side, q) ? 1 : 0) - (marked(s.side, p) ? 1 : 0)) || byIdF(p, q); }).forEach(function (t) {
      if (!t.alive || magOf(s) <= 0) return;
      var c = passCell(s, own, rg, t); if (!c) return;
      var o = odds(st, s, t, "sam", {mainEffort: ME[s.side], marked: marked(s.side, t)}), r = samFire(s, o.pct);
      log({k: "sam", side: s.side, from: [s.x, s.y], at: [c[0], c[1]], unit: s.id, target: t.id, pct: o.pct, roll: r.roll, hit: r.hit, hit1: r.hit1, roll2: r.roll2, hit2: r.hit2, gauntlet: true,
        text: SIDE_NAME[s.side] + " " + s.label + " " + r.how + t.label + " as it flies past (" + r.odds + "): " + r.res});
      if (r.hit) hurt(t, r.hits, s.side, "SAM");
    });
  });

  /* 5b. Infantry and Point defense (Captain Russell, 27 Dec 2026): each infantry unit ashore fires once at an aircraft it sees
     within 1 cell of it at the end of the flight, and with China's talent each Air Defense Site fires once at one its side
     sees within 2. Neither has a radar for SEAD to silence, and neither needs a reload. */
  function flak(s, range, site, sees1, how) {
    var t = st.units.filter(function (q) { return q.side === OTHER[s.side] && airborne(q) && dist(s.x, s.y, q.x, q.y) <= range && (sees1(q) || marked(s.side, q)); })
      .sort(function (p, q) { return ((marked(s.side, q) ? 1 : 0) - (marked(s.side, p) ? 1 : 0)) || (prioOf(SAM_PRIORITY, p) - prioOf(SAM_PRIORITY, q)) || byIdF(p, q); })[0];
    if (!t) return;
    var o = odds(st, s, t, "sam", {mainEffort: ME[s.side], marked: marked(s.side, t), site: site}), r = roll(o.pct);
    log({k: "sam", side: s.side, from: [s.x, s.y], at: [t.x, t.y], unit: s.id, target: t.id, pct: o.pct, roll: r.roll, hit: r.hit,
      text: SIDE_NAME[s.side] + " " + how + " fires at " + t.label + " (" + o.pct + "%): " + (r.hit ? "hit." : "miss.")});
    if (r.hit) hurt(t, 1, s.side, site ? "point defense" : "infantry");
  }
  st.units.forEach(function (s) { var f = flakOf(st, s), own; if (f) { own = sensorOf(st, s, 0); flak(s, f.range, false, function (q) { return radarSees(own, q); }, s.label); } });
  (st.buildings || []).forEach(function (b) { if (pointDefense(st, b) && !samsDown(st, b.side)) flak(b, POINT_DEF.range, true, function (q) { return !!vis[b.side].units[q.id]; }, BLD.adsite.name); });

  /* 6. Strikes by aircraft, then cruise missile salvos and DF-26 shots */
  /* What a strike at a cell hits: the unit its side tracks today, else the named target if the side can see it, else the most costly thing it can
     see there (parked aircraft, ground units, buildings). */
  function pickGround(side, x, y, want) {
    var them = OTHER[side];
    var here = st.units.filter(function (t) {
      if (!t.alive || t.side !== them || t.x !== x || t.y !== y || (isAir(t) && !t.parked) || def(t).kind === "sea") return false;   /* nobody fires on a fishing boat */
      return vis[side].units[t.id];
    });
    var tkd = here.filter(function (t) { return marked(side, t); })[0]; if (tkd) return {u: tkd};
    var blds = allBuildings(st, them).filter(function (b) { return b.x === x && b.y === y && (vis[side].cells[key(x, y)] || knownB(st, side, b)); });   /* a building doesn't move: one seen before is still there */
    var all = here.map(function (t) { return {u: t, cost: UNITS[t.type === "decoy" && t.looks || t.type].cost}; })
      .concat(blds.map(function (b) { return {b: b, cost: BLD[b.kind].cost - 1}; }));
    var bs = baseAt(st, x, y), base = bs && bs.side === them ? {base: bs, cost: 0} : null;
    if (want && base && bs.id === want) return base;   /* the base itself was named */
    if (want) { var w = all.filter(function (q) { return (q.u || q.b).id === want; })[0]; if (w) return w; }
    all.sort(function (p, q) { return (q.cost - p.cost) || ((p.u || p.b).id < (q.u || q.b).id ? -1 : 1); });
    return all[0] || base;
  }
  /* An Outpost falls (hit points gone, or the enemy took its island): it and every building on it are gone. */
  function fall(b, by, how) {
    var there = dropBase(st, b);
    st.vp[by] += SCORE.outpost; earn(by, XP.kill);
    log({k: "basefall", side: by, both: true, at: [b.x, b.y], vp: SCORE.outpost, text: b.name + " is " + how + (there ? ", with " + there + " building" + (there > 1 ? "s" : "") + " on it" : "") + ". " + SIDE_NAME[by] + " +" + SCORE.outpost + " VP."});
  }
  function hitBase(b, n, by, how, open) {   /* open: the runway stays open */
    b.hp = Math.max(0, (b.hp == null ? BASE_HP[b.kind] : b.hp) - n);
    if (!open && b.runway === "open") crater(b, by);
    setBack(st, b);
    if (b.hp > 0) { log({k: "basehit", side: by, both: true, at: [b.x, b.y], text: b.name + " takes damage (" + how + "): " + b.hp + " of " + BASE_HP[b.kind] + " hit points left."}); return; }
    if (b.kind !== "main") { fall(b, by, "destroyed"); return; }
    if (b.out) return;
    b.out = true;
    log({k: "basefall", side: by, both: true, main: true, at: [b.x, b.y], text: b.name + " is destroyed."});
  }
  /* A Main Base destroyed ends the match on the spot (Captain Russell, 24 Dec 2026): nothing after that exchange of
     fire is played, no island is scored and nothing arrives. Checked after the aircraft strikes and again after the
     missiles, so both sides' shots in one exchange count; if both Main Bases fall in it, the points decide. */
  function wonIt(s) { return !!(mainBase(st, OTHER[s]) || {}).out; }   /* this side holds its remaining fire */
  function baseLost() { return SIDES.some(function (s) { return (mainBase(st, s) || {}).out; }); }
  function endDay() {
    SIDES.forEach(function (s) { remember(st, s, vis[s]); st.moe[s].push(moeOf(st, s, {vis: vis[s], me: ME[s]})); });
    keepTrack(st, marks);
    st.history.push({turn: st.turn, orders: O, errors: errors, events: ev});
    baseEnd(st, log);
    return {state: st, events: ev, errors: errors};
  }
  function hitThing(tg, n, by, how) {
    if (tg.base) { hitBase(tg.base, n, by, how); return; }
    if (tg.b) {
      var q = tg.b, qn = SIDE_NAME[q.side] + " " + BLD[q.kind].name; if (!q.alive) return;
      q.hp = Math.max(0, bldHp(q) - n); setBack(st, q);
      if (q.hp > 0) { log({k: "basehit", side: by, of: q.side, bld: q.id, both: true, at: [q.x, q.y], text: qn + " takes damage (" + how + "): " + q.hp + " of " + BLD_HP + " hit points left."}); return; }
      q.alive = false; st.vp[by] += SCORE.building; earn(by, XP.kill);
      log({k: "kill", side: by, bld: q.id, both: true, vp: SCORE.building, at: [q.x, q.y], text: qn + " destroyed (" + how + "). " + SIDE_NAME[by] + " +" + SCORE.building + " VP."}); return;
    }
    var t = tg.u;
    hurt(t, n, by, how);
  }
  function thingName(tg) { return tg.base ? tg.base.name : tg.b ? BLD[tg.b.kind].name : tg.u.type === "decoy" && tg.u.fake || tg.u.label; }
  function crater(b, s) { b.runway = "cratered"; log({k: "crater", side: s, of: b.side, at: [b.x, b.y], text: b.name + " runway cratered."}); }
  function collateral(side, x, y) {
    var city = cityAt(x, y);
    if (city) { st.vp[side] -= 2; log({k: "vp", side: side, at: [x, y], vp: -2, text: SIDE_NAME[side] + " struck into " + city + ", a city: -2 VP (collateral damage)."}); }
  }
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.strike || !a.alive || !airborne(a) || a.rest === st.turn || wonIt(s)) return;
      if (damaged(a)) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " was damaged and turns back without striking."}); return; }
      if (dist(a.x, a.y, o.strike.x, o.strike.y) > 1) { log({k: "info", side: s, text: SIDE_NAME[s] + " " + a.label + " ended too far from its target to strike."}); return; }
      for (var n = 0; n < (surge[a.id] ? 2 : 1) && !wonIt(s); n++) {
        var t = pickGround(s, o.strike.x, o.strike.y, o.strike.target);
        if (!t) { log({k: "info", side: s, at: [o.strike.x, o.strike.y], text: SIDE_NAME[s] + " " + a.label + " found nothing it could see to strike."}); return; }
        var od = odds(st, a, t && t.u ? t.u : {x: o.strike.x, y: o.strike.y, type: "garrison"}, "strike", {mainEffort: ME[s], theirFocus: ME[OTHER[s]], target: [o.strike.x, o.strike.y], marked: marked(s, t.u)});
        var r = roll(od.pct);
        log({k: "strike", side: s, from: [a.x, a.y], at: [o.strike.x, o.strike.y], unit: a.id, target: t && t.u ? t.u.id : null, pct: od.pct, roll: r.roll, hit: r.hit,
          text: SIDE_NAME[s] + " " + a.label + " strikes " + thingName(t) + " (" + od.pct + "%): " + (r.hit ? "hit." : "miss.")});
        collateral(s, o.strike.x, o.strike.y);
        if (r.hit) hitThing(t, def(a).dmg || 1, s, "strike");
      }
    });
  });
  if (baseLost()) return endDay();
  var intercepts = {};
  /* one missile on its way: SAMs in range try to intercept it, then it hits what is there */
  function missile(s, a, tx, ty, want, label, stealthy, dmgN, how) {
    log({k: "launch", side: s, from: [a.x, a.y], at: [tx, ty], unit: a.id, text: SIDE_NAME[s] + " " + a.label + " launches " + label + " at " + placeOf(tx, ty) + "."});
    var defenders = st.units.filter(function (q) {
      var qd = def(q); return q.alive && q.side !== s && qd.sam && !q.aboard && !offline[q.id] && magOf(q) > 0 && dist(q.x, q.y, tx, ty) <= samRangeOf(st, q);
    }).sort(function (p, q) { return p.id < q.id ? -1 : 1; });
    for (var j = 0; j < defenders.length; j++) {
      var q = defenders[j], used = intercepts[q.id] || 0; if (used >= def(q).intercepts || magOf(q) <= 0) continue;
      intercepts[q.id] = used + 1;
      var io = odds(st, q, a, "intercept", {salvoStealth: stealthy, mainEffort: ME[q.side]}), ir = samFire(q, io.pct);
      log({k: "intercept", side: q.side, from: [q.x, q.y], at: [tx, ty], unit: q.id, pct: io.pct, roll: ir.roll, hit: ir.hit, hit1: ir.hit1, roll2: ir.roll2, hit2: ir.hit2,
        text: SIDE_NAME[q.side] + " " + q.label + " tries to intercept" + (ir.n > 1 ? " with two missiles" : "") + " (" + ir.odds + "): " + (ir.hit ? "shot down." : "missed.")});
      if (ir.hit) return;
    }
    var t = pickGround(s, tx, ty, want);
    if (!t) { log({k: "info", side: s, at: [tx, ty], text: "The missile found nothing it could see at " + placeOf(tx, ty) + "."}); return; }
    var so = odds(st, a, t && t.u ? t.u : {x: tx, y: ty, type: "garrison"}, "salvo", {mainEffort: ME[s], theirFocus: ME[OTHER[s]], target: [tx, ty], from: [a.x, a.y], missile: how === "DF-26" ? "DF-26 missile" : null, marked: marked(s, t.u)}), sr = roll(so.pct);
    log({k: "salvo", side: s, at: [tx, ty], unit: a.id, target: t && t.u ? t.u.id : null, pct: so.pct, roll: sr.roll, hit: sr.hit,
      text: "Missile hits at " + thingName(t) + " (" + so.pct + "%): " + (sr.hit ? "hit." : "miss.")});
    collateral(s, tx, ty);
    if (sr.hit) hitThing(t, dmgN, s, how);
  }
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.salvo || !a.alive || !a.salvos || wonIt(s)) return;
      var d = def(a), sb = baseAt(st, a.x, a.y);
      if (damaged(a)) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " was damaged and holds its salvo."}); return; }
      if (dist(a.x, a.y, o.salvo.x, o.salvo.y) > d.salvoRange) { log({k: "info", side: s, text: SIDE_NAME[s] + " " + a.label + " ended out of range of its salvo target."}); return; }
      var n = Math.min(o.salvo.n, a.salvos);
      for (var i = 0; i < n && !wonIt(s); i++) {
        a.salvos--; missile(s, a, o.salvo.x, o.salvo.y, o.salvo.target, "a " + (s === "usa" ? "JASSM-ER" : "CJ-20") + " salvo", d.salvoStealth, 2, "cruise missile"); }
    });
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.fire || !a.alive || wonIt(s)) return;
      a.ready = st.turn + (has(st, s, "relaunch") ? 1 : def(a).missile.every);
      missile(s, a, o.fire.x, o.fire.y, o.fire.target, "a DF-26 missile", false, def(a).missile.dmg, "DF-26");
    });
  });

  if (baseLost()) return endDay();
  offFields(st);   /* a strip that was just destroyed strands what was parked on it: those need fuel now */

  /* 7. Logistics: fuel, landing, reloads, infantry, Outposts, repairs */
    /* the typhoon first: every aircraft that ends the day in it is lost, parked ones too (Captain Russell, 25 Dec 2026) */
  living(st).forEach(function (u) {
    if (!u.alive || !isAir(u) || u.x == null || !inStorm(st, u.x, u.y)) return;
    log({k: "lost", storm: true, side: u.side, both: !!vis[OTHER[u.side]].units[u.id], unit: u.id, at: [u.x, u.y], text: SIDE_NAME[u.side] + " " + u.label + " is lost in the typhoon."});
    kill(u, null);
  });
  SIDES.forEach(function (s) {
    var tankers = living(st, s).filter(function (u) { return def(u).refuel && isAir(u); });
    var left = {}; tankers.forEach(function (t) { left[t.id] = hurtBefore[t.id] ? 0 : tankCap(st, s, t); });
    var TR = tankerReach(st, s);
    function near(u) { return nearField(st, s, u.x, u.y); }
    var burn = ME[s] === "burn" ? 1 : 0;              /* Afterburners: fuel range 1 longer today */
    function rch(u) { return Math.max(0, def(u).reach + (cruises(st, u) ? 1 : 0) + (farm[u.id] || 0) + burn + windFuel(st)); }   /* Tailwinds, Fuel shortage */
    /* the tankers' refuel plans first (Captain Russell, 21 Dec 2026): a planned aircraft goes to its own tanker when
       that tanker is in reach and has fuel to give; everyone else, and a plan that can't be met, falls back to the
       nearest tanker with fuel left */
    var plan = {}; tankers.forEach(function (t) { var o = O[s].units[t.id]; (o && o.tank || []).forEach(function (id) { if (!plan[id]) plan[id] = t.id; }); });
    var flying = living(st, s).filter(airborne).sort(function (p, q) { return (plan[q.id] ? 1 : 0) - (plan[p.id] ? 1 : 0) || (near(q) - rch(q)) - (near(p) - rch(p)) || (p.id < q.id ? -1 : 1); });
    flying.forEach(function (u) {
      if (def(u).refuel) return;                       /* tankers checked last, on their own reach */
      if (near(u) <= rch(u)) return;
      var pt = plan[u.id] && unitById(st, plan[u.id]);
      if (pt && pt.alive && left[pt.id] > 0 && dist(pt.x, pt.y, u.x, u.y) <= TR) { left[pt.id]--; log({k: "refuel", side: s, from: [pt.x, pt.y], at: [u.x, u.y], tanker: pt.id, unit: u.id, quiet: true, text: SIDE_NAME[s] + " " + pt.label + " refuels " + u.label + " as planned."}); return; }
      var tk = tankers.filter(function (t) { return t.alive && left[t.id] > 0 && dist(t.x, t.y, u.x, u.y) <= TR; })
        .sort(function (p, q) { return dist(p.x, p.y, u.x, u.y) - dist(q.x, q.y, u.x, u.y) || (p.id < q.id ? -1 : 1); })[0];
      if (tk) { left[tk.id]--; log({k: "refuel", side: s, from: [tk.x, tk.y], at: [u.x, u.y], tanker: tk.id, unit: u.id, quiet: true, text: SIDE_NAME[s] + " " + tk.label + " refuels " + u.label + "."}); return; }
      log({k: "lost", side: s, both: !!vis[OTHER[s]].units[u.id], unit: u.id, at: [u.x, u.y], text: SIDE_NAME[s] + " " + u.label + " ran out of fuel and was lost (no base or Outpost within " + rch(u) + " tiles, no tanker within " + TR + ")."});
      kill(u, null);
    });
    /* the other side is told too when it has the aircraft in sight (both), or it would vanish from its map halfway through a fight */
    tankers.forEach(function (t) {
      if (t.alive && airborne(t) && !endlessFuel(st, t) && near(t) > rch(t)) { log({k: "lost", side: s, both: !!vis[OTHER[s]].units[t.id], unit: t.id, at: [t.x, t.y], text: SIDE_NAME[s] + " " + t.label + " ran out of fuel and was lost."}); kill(t, null); }
    });
    /* bombers on the ramp reload */
    living(st, s).forEach(function (u) {
      var d = def(u), full = salvoCap(st, u); if (!d.salvos || !u.parked) return;
      var pl = fieldAt(st, s, u.x, u.y);
      var b = st.bases[pl];
      if (b) { while (u.salvos < full && b.stock > 0) { u.salvos++; b.stock--; } }
      if (islandByBonus("fuel") && pl && islandAt(u.x, u.y) === islandByBonus("fuel") && u.salvos < full) { var rs = Math.min(full - u.salvos, spotOf(st, islandByBonus("fuel"))); u.salvos += rs; log({k: "info", side: s, quiet: true, text: u.label + " rearms " + rs + (rs > 1 ? " salvos at " : " salvo at ") + islandByBonus("fuel").name + "'s fuel depot."}); }
    });
    /* Layered defense: an HQ-9 on a base fills up every night */
    if (has(st, s, "layered")) living(st, s).forEach(function (q) { if (def(q).sam && !q.aboard && padAt(st, s, q.x, q.y)) q.ammo = def(q).mag || 4; });
    /* the A4/A7's reloads for the day */
    (O[s].reload || []).forEach(function (rid) {
      var r = unitById(st, rid); if (!r || !r.alive) return; var rd = def(r);
      if (rd.sam) { r.ammo = rd.mag || 4; log({k: "info", side: s, at: [r.x, r.y], quiet: true, text: SIDE_NAME[s] + " " + r.label + " reloaded: " + r.ammo + " missiles."}); }
      else if (rd.salvos && r.parked && r.salvos < salvoCap(st, r)) { r.salvos++; log({k: "info", side: s, at: [r.x, r.y], quiet: true, text: SIDE_NAME[s] + " " + r.label + " reloaded 1 salvo."}); }
    });
    /* repairs (Captain Russell, 21 Dec 2026, gameplay review): a damaged aircraft that spent the whole day parked on a
       friendly field is repaired; a maintenance hangar repairs it the day it lands */
    living(st, s).forEach(function (u) {
      if (!isAir(u) || !u.parked || u.hp >= def(u).hp) return;
      var pl = fieldAt(st, s, u.x, u.y); if (!pl) return;
      var mx = hasB(st, s, "maint", pl);
      if (startParked[u.id] || mx) { u.hp = def(u).hp; log({k: "repair", side: s, at: [u.x, u.y], unit: u.id, text: SIDE_NAME[s] + " " + u.label + " is repaired" + (mx ? " in the maintenance hangar" : "") + " and can fly tomorrow."}); }
    });
    /* infantry land, one to an island, whether or not the enemy is there: then they fight for it (26 Dec 2026) */
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.drop || !a.alive || !garrisonsAboard(st, a)) return;
      if (damaged(a)) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " was damaged and couldn't land its infantry."}); return; }
      var isl = islandAt(a.x, a.y);
      if (!isl) {   /* the enemy's coast: everyone aboard goes ashore together (28 Dec 2026) */
        if (raidCell(s, a.x, a.y)) garrisonUnitsAboard(st, a).forEach(function (q) {
          unload(st, a, q);
          log({k: "drop", side: s, both: true, at: [a.x, a.y], unit: q.id, carrier: a.id, text: SIDE_NAME[s] + " " + a.label + " lands " + q.label + " on the " + (s === "usa" ? "Chinese" : "US") + " coast."});
        });
        return;
      }
      if (ashore(st, s, isl)) { log({k: "info", side: s, text: SIDE_NAME[s] + " already has an infantry unit on " + isl.name + "."}); return; }
      var gq = garrisonUnitsAboard(st, a)[0]; if (!gq) return;
      unload(st, a, gq);
      log({k: "drop", side: s, at: [a.x, a.y], unit: gq.id, carrier: a.id, text: SIDE_NAME[s] + " " + a.label + " lands " + gq.label + " on " + isl.name + "."});
    });
    /* An engineer team that lived through the day starts its Outpost: paid now, open at the end of the next day (24 Dec 2026), or of the same day with Rapid base build */
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], t = unitById(st, id); if (!o.op || !t || !t.alive || t.work) return;
      var cost = outpostCost(st, s), isl = islandAt(t.x, t.y);
      if (isl && enemyAlone(st, s, isl)) { log({k: "info", side: s, at: [t.x, t.y], text: SIDE_NAME[s] + " " + t.label + " couldn't start its Outpost: " + SIDE_NAME[OTHER[s]] + " troops are on " + isl.name + "."}); return; }
      if (st.supply[s] < cost) { log({k: "info", side: s, text: SIDE_NAME[s] + " couldn't pay " + cost + " supply for an Outpost."}); return; }
      st.supply[s] -= cost; t.work = {turn: st.turn};
      log({k: "build", side: s, at: [t.x, t.y], unit: t.id, what: "opwork", text: SIDE_NAME[s] + " " + t.label + " starts an Outpost at " + placeOf(t.x, t.y) + " (-" + cost + " supply). It opens at the end of " + (has(st, s, "rapidbase") ? "today" : "day " + (st.turn + 1)) + "."});
    });
    /* A team that lived through the day starts its building, or joins one going up (27 Dec 2026) */
    Object.keys(O[s].units).forEach(function (id) {
      var k = O[s].units[id].site, t = unitById(st, id); if (!k || !t || !t.alive || t.work) return;
      var b = openSite(st, s, k, t.x, t.y), why = b ? "" : siteWhy(st, s, k, t.x, t.y);
      if (why || (!b && st.supply[s] < BLD[k].cost)) { log({k: "info", side: s, at: [t.x, t.y], text: SIDE_NAME[s] + " " + t.label + " couldn't start the " + BLD[k].name + ": " + (why || "not enough supply.")}); return; }
      if (!b) {
        st.supply[s] -= BLD[k].cost;
        b = addBuilding(st, s, k, t.x, t.y, siteBase(st, s, k, t.x, t.y).base, BLD[k].days);
      }
      t.work = {turn: st.turn, site: b.id};
    });
    /* every team on a site does a day of work; with two, a two day job is done in one */
    allBuildings(st, s).filter(function (b) { return b.left; }).forEach(function (b) {
      var crew = crewOf(st, b); if (!crew.length) return;
      b.left = Math.max(0, b.left - crew.length);
      var nm = BLD[b.kind].name;
      if (b.left) { if (crew.some(function (t) { return t.work.turn === st.turn; })) log({k: "build", side: s, at: [b.x, b.y], unit: crew[0].id, what: "sitework", bld: b.id, text: SIDE_NAME[s] + " " + crew[0].label + " starts " + an(nm) + ". It is ready at the end of day " + (st.turn + b.left) + "."}); return; }
      delete b.left; b.built = st.turn; crew.forEach(function (t) { t.work = null; });
      log({k: "build", side: s, at: [b.x, b.y], what: b.kind, bld: b.id, text: SIDE_NAME[s] + " finishes its " + nm + "."});
    });
    /* Repairs (24 Dec 2026; buildings since 27 Dec): paid when the team starts. A building is done the same day, a base at the end of the next (27 Dec 2026). A repair opens the runway and gives back up to FIX_HP hit points. */
    var mend = function (t, b, paid) {
      t.work = null;
      if (b.place) { b.hp = BLD_HP; log({k: "repair", side: s, at: [b.x, b.y], team: t.id, bld: b.id, text: SIDE_NAME[s] + " " + t.label + " repairs the " + BLD[b.kind].name + (paid ? " (-" + paid + " supply)" : "") + "."}); return; }
      b.runway = "open"; b.hp = Math.min(BASE_HP[b.kind], b.hp + FIX_HP);
      log({k: "repair", side: s, at: [b.x, b.y], team: t.id, text: SIDE_NAME[s] + " " + t.label + " repairs " + b.name + ": runway open, " + b.hp + " of " + BASE_HP[b.kind] + " hit points."});
    };
    living(st, s).forEach(function (t) {
      if (!t.work || !t.work.fix) return; var b = st.bases[t.work.fix] || allBuildings(st, s).filter(function (q) { return q.id === t.work.fix; })[0];
      if (!b) t.work = null; else if (t.work.turn < st.turn) mend(t, b);
    });
    Object.keys(O[s].units).forEach(function (id) {
      var t = unitById(st, id), b = t && hurtAt(st, s, t.x, t.y), cost = t && fixCost(st, s, t), bn = b && (b.name || "the " + BLD[b.kind].name);
      var to = O[s].units[id].to;
      if (!O[s].units[id].fix || !t.alive || t.work || !b || b.side !== s || (to && (t.x !== to[0] || t.y !== to[1]))) return;
      if (st.supply[s] < cost) { log({k: "info", side: s, text: SIDE_NAME[s] + " couldn't pay " + cost + " supply to repair " + bn + "."}); return; }
      st.supply[s] -= cost;
      if (b.place) return mend(t, b, cost);
      t.work = {turn: st.turn, fix: b.id};
      log({k: "repair", side: s, at: [b.x, b.y], team: t.id, start: true, text: SIDE_NAME[s] + " " + t.label + " starts repairs on " + bn + " (-" + cost + " supply). They finish at the end of day " + (st.turn + 1) + "."});
    });
  });

  /* the engineer teams the airlifters carried, and a SAM still waiting on its infantry, once every infantry unit is ashore */
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.lift || !a.alive) return;
      loadList(o.lift).forEach(function (lid) {
        var q = unitById(st, lid);
        if (!q || !(def(q).eng || o.drop) || !q.alive || q.aboard !== a.id) return;
        if (damaged(a)) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " was damaged and couldn't land " + q.label + "."}); return; }
        if (!canLand(s, a, q)) return;
        unload(st, a, q);
        log({k: "drop", side: s, at: [a.x, a.y], unit: q.id, carrier: a.id, text: SIDE_NAME[s] + " " + a.label + " lands " + q.label + " on " + placeOf(a.x, a.y) + "."});
      });
    });
  });

  /* 7b. Ground combat (Captain Russell, 26 Dec 2026: an infantry unit fights by default and protects the engineers and their
     Outpost; 28 Dec 2026: on the mainland too, the enemy's coast included). Every infantry unit ashore rolls once a day at an
     enemy on its island, or within 1 cell of it on the mainland, step 3, +1 for each of its side's
     strike aircraft next to the island or the target (close air support, up to +2). An enemy infantry unit comes first and takes 1 damage.
     With none in the way, a hit destroys an engineer team, a SAM or another ground unit, then overruns an Outpost, or takes
     1 hit point off the Main Base (its runway stays open) or a building.
     All of them fire before any damage counts. Both sides see the fight. */
  var hits = [];
  function attack(s, a, f, near, where) {
    var tq = f.unit || f.base || f.b, t = f.unit || {x: tq.x, y: tq.y, type: "garrison"};
    var cas = living(st, s).filter(function (q) { return casOk(q) && near(q); }).length;
    var od = odds(st, a, t, "ground", {cas: cas}), r = roll(od.pct);
    log({k: "ground", side: s, both: true, from: [a.x, a.y], at: [t.x, t.y], unit: a.id, target: f.unit ? t.id : null, pct: od.pct, roll: r.roll, hit: r.hit,
      text: SIDE_NAME[s] + " " + a.label + " attacks " + (f.base ? f.base.name : f.b ? "the " + SIDE_NAME[f.b.side] + " " + BLD[f.b.kind].name : shownLabel(st, s, t)) + where + (cas ? " with " + Math.min(2, cas) + " aircraft in close air support" : "") + " (" + od.pct + "%): " + (r.hit ? "hit." : "miss.")});
    if (r.hit) hits.push([f, s]);
  }
  SIDES.forEach(function (s) {
    living(st, s).filter(function (q) { return q.type === "garrison" && !q.aboard && q.x != null; }).forEach(function (a) {
      var isl = islandAt(a.x, a.y), f = attackerFoe(st, a), tq = f && (f.unit || f.base || f.b); if (!f) return;
      attack(s, a, f, function (q) { return isl ? isl.cells.some(function (c) { return dist(c[0], c[1], q.x, q.y) <= 1; }) : dist(tq.x, tq.y, q.x, q.y) <= 1; }, isl ? " on " + isl.name : "");
    });
  });
  hits.forEach(function (h) {
    var f = h[0], b = f.base;
    if (f.unit) { if (f.unit.alive) hurt(f.unit, f.unit.type === "garrison" ? 1 : f.unit.hp, h[1], "ground fight"); }
    else if (f.b) hitThing(f, 1, h[1], "infantry");
    else if (b.kind !== "main") { if (st.bases[b.id]) fall(b, h[1], "overrun"); }
    else if (!b.out) hitBase(b, 1, h[1], "infantry", true);
  });
  if (baseLost()) return endDay();

  /* An Outpost opens the day after its team started and claims its island the same day. If both sides would open one on
     the same island, the side whose troops hold the ground goes first, else a roll decides; the other team's work waits. */
  var ready = [];
  SIDES.forEach(function (s) { living(st, s).forEach(function (t) { if (atOutpost(t) && (t.work.turn < st.turn || has(st, s, "rapidbase"))) ready.push({s: s, t: t, isl: islandAt(t.x, t.y)}); }); });
  if (ready.some(function (q) { return q.isl && ready.some(function (z) { return z.isl === q.isl && z.s !== q.s; }); })) {
    var coin = rngFor(st.seed, "outpost:" + st.turn)() < .5 ? "usa" : "china";
    ready.sort(function (p, q) { return p.isl && p.isl === q.isl && p.s !== q.s ? (ashore(st, q.s, q.isl) ? 1 : 0) - (ashore(st, p.s, p.isl) ? 1 : 0) || (p.s === coin ? -1 : 1) : 0; });
  }
  ready.forEach(function (q) {
    var s = q.s, t = q.t, why = q.isl && enemyAlone(st, s, q.isl) ? SIDE_NAME[OTHER[s]] + " troops are on " + q.isl.name + "." : outpostWhy(st, s, t.x, t.y, null, t.id);
    if (why) { log({k: "info", side: s, at: [t.x, t.y], text: SIDE_NAME[s] + " " + t.label + "'s Outpost waits. " + why}); return; }
    t.work = null;
    var had = q.isl && islandOwner(st, q.isl) === s, nb = addOutpost(st, s, t.x, t.y);   /* a second one on an island claims nothing new */
    living(st, s).forEach(function (u) { if (isAir(u) && u.x === nb.x && u.y === nb.y) u.parked = true; });
    log({k: "build", side: s, at: [nb.x, nb.y], unit: t.id, what: "outpost", text: nb.name + " is open" + (q.isl && !had ? " and claims " + q.isl.name : " at " + placeOf(nb.x, nb.y)) + "."});
  });

  /* 8. Islands, points and income */
  SC.islands.forEach(function (isl) {
    /* the side with an Outpost there holds the island, and scores it from the day it opens (Captain Russell, 26 Dec 2026).
       Not on a day the enemy controls it: enemy troops ashore with none of yours, or enemy fighters within 1 cell with
       none of yours to meet them (whoever holds the air; Captain Russell, 21 Dec 2026). */
    var holder = islandOwner(st, isl);
    if (holder) {
      var them = OTHER[holder], near = function (sd) { return living(st, sd).some(function (f) { return shootsAir(f) && isl.cells.some(function (c) { return dist(c[0], c[1], f.x, f.y) <= 1; }); }); };
      if ((ashore(st, them, isl) && !ashore(st, holder, isl)) || (near(them) && !near(holder))) holder = null;
    }
    /* contested: the side whose Outpost stands there hears why its island paid nothing (28 Dec 2026) */
    var own = islandOwner(st, isl), land = own && !holder && ashore(st, OTHER[own], isl) && !ashore(st, own, isl);
    st.islands[isl.id].holder = holder; st.islands[isl.id].contested = own && !holder ? own : null;
    if (own && !holder) log({k: "info", side: own, at: isl.cells[0], text: isl.name + " is contested: " + (land ? "enemy troops are ashore and no " + SIDE_NAME[own] + " infantry is there" : "enemy fighters are next to it and no " + SIDE_NAME[own] + " fighter is") + ". It gives nothing today."});
    if (holder) { var hv = islandVp(isl, st); st.vp[holder] += hv; log({k: "vp", side: holder, vp: hv, text: SIDE_NAME[holder] + " claims " + isl.name + ": +" + hv + " VP."}); }
    /* the stockpile: 6 supply once, and 6 more under the World spotlight */
    var si = st.islands[isl.id], more = isl.bonus === "stockpile" ? 6 * spotOf(st, isl) - (si.took || 0) : 0;
    if (holder && more > 0) { si.looted = holder; si.took = (si.took || 0) + more; st.supply[holder] += more;
      log({k: "info", side: holder, text: SIDE_NAME[holder] + " takes the supply stockpile on " + isl.name + ": +" + more + " supply."}); }
  });
  SIDES.forEach(function (s) {
    var inc = incomeFor(st, s, ME[s]), rs = xpFor(st, s, ME[s]);
    st.supply[s] += inc.total;
    log({k: "income", side: s, quiet: true, text: SIDE_NAME[s] + " income +" + inc.total + " supply (" + inc.parts.join(", ") + ") and +" + rs.total + " XP (" + rs.parts.join(", ") + ")."});
    earn(s, rs.total);
  });

  /* 9. Arrivals: bought units and buildings are ready for the next day */
  SIDES.forEach(function (s) {
    O[s].buy.forEach(function (b) {
      var info = buyInfo(st, s, b);
      if (info.kind === "unit") {
        /* a building lost today still hands over what it made, at the base it served */
        var mk = makerOf(st, b.at), up = mk && mk.place && mk.alive, spot = up ? mk : mk && st.bases[mk.place || mk.id] || mainBase(st, s), u = addUnit(st, s, info.k, spot);
        if (isAir(u)) u.parked = true;
        log({k: "arrive", side: s, at: [spot.x, spot.y], text: SIDE_NAME[s] + " " + u.label + " arrives at " + (up ? "the " + BLD[mk.kind].name : spot.name) + "."});
      }
      if (info.kind === "item" && info.k === "resupply") {
        living(st, s).forEach(function (u) { if (def(u).salvos) u.salvos = salvoCap(st, u); });
        log({k: "info", side: s, text: SIDE_NAME[s] + " munitions resupply: every bomber is full of salvos."});
      }
      if (info.kind === "item" && info.k === "surge") { var su = unitById(st, b.unit); if (su && su.alive) su.rest = st.turn + 1; }
    });
  });

  offFields(st);
  /* 10. Remember what each side saw; next day or the end */
  SIDES.forEach(function (s) { remember(st, s, vis[s]); });
  SIDES.forEach(function (s) { st.moe[s].push(moeOf(st, s, {vis: vis[s], me: ME[s]})); });
  st.history.push({turn: st.turn, orders: O, errors: errors, events: ev});
  if (st.turn >= st.turns) {
    finish(st, log);
  } else {
    st.turn++;
    refreshEffects(st);
    listenPosts(st, log);
    /* none while both sides build up (Captain Russell, 27 Dec 2026: the first from day 4), then about one inject every other turn: a 65% chance two turns after the last one, certain after three */
    var since = st.turn - (st.lastInject || 0), ir = rngFor(st.seed, "inject-roll:" + st.turn)();
    if (st.turn >= INJECT_FROM && (since >= 3 || (since === 2 && ir < 0.65))) drawInject(st, log);
  }
  keepTrack(st, marks);
  return {state: st, events: ev, errors: errors};
}
/* What each side tracked today stays in sight where it ended the day, all the next day (a unit that was lost leaves only its
   id, so the day's playback still shows what it did) */
function keepTrack(st, marks) {
  st.track = {};
  SIDES.forEach(function (s) {
    st.track[s] = marks[s].map(function (id) {
      var u = unitById(st, id), t = {turn: st.turn, id: id};
      if (u.alive && u.x != null && !u.aboard) { t.x = u.x; t.y = u.y; }
      return t;
    });
  });
}
function finish(st, log) {
  SC.islands.forEach(function (isl) {
    var h = st.islands[isl.id].holder;
    if (h) { st.vp[h] += SCORE.end; log({k: "vp", side: h, vp: SCORE.end, text: SIDE_NAME[h] + " claims " + isl.name + " at the end: +" + SCORE.end + " VP."}); }
  });
  endGame(st, st.vp.usa === st.vp.china ? "draw" : (st.vp.usa > st.vp.china ? "usa" : "china"), "points", log);
}
/* A Main Base is down: the other side wins at once, or the points decide if both are */
function baseEnd(st, log) {
  var down = SIDES.filter(function (s) { return (mainBase(st, s) || {}).out; });
  if (down.length > 1) finish(st, log); else if (down.length) endGame(st, OTHER[down[0]], "base", log);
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

/* The Listening post island (Captain Russell, 25 Dec 2026): each morning its holder learns where one random enemy unit
   its own sensors can't see is. A decoy can be the one it hears, and reads as what it imitates. */
function listenPosts(st, log) {
  st.heard = {};
  SIDES.forEach(function (s) {
    if (!holdsBonus(st, s, "listen")) return;
    var vis = sightOf(st, s, false).units, isl = islandByBonus("listen");
    var hid = living(st, OTHER[s]).filter(function (u) { return u.x != null && !u.aboard && !plainDecoy(u) && !vis[u.id]; }).sort(function (p, q) { return p.id < q.id ? -1 : 1; });
    if (!hid.length) return;
    var r = rngFor(st.seed, "listen:" + s + ":" + st.turn);
    for (var n = 0; n < spotOf(st, isl) && hid.length; n++) {   /* the World spotlight: two */
    var u = hid.splice(Math.floor(r() * hid.length), 1)[0], found = {id: u.id, x: u.x, y: u.y};
    if (n) st.heard[s].also = [found]; else st.heard[s] = Object.assign({turn: st.turn}, found);
    log({k: "listen", side: s, what: "listen", at: [u.x, u.y], text: SIDE_NAME[s] + " listening post on " + isl.name + " finds an enemy unit near " + placeOf(u.x, u.y) + ": " + UNITS[shownType(st, s, u)].name + "."});
    }
  });
}

/* ---------- injects ---------- */
var INJECT_FROM = 4;
function refreshEffects(st) {
  st.effects = (st.effects || []).filter(function (e) { return e.to >= st.turn; });
}
/* Draw the next card for the current turn. Seeded, so the same game always draws the same injects. Every card hits both
   sides alike (Captain Russell, 25 Dec 2026: ten cards, each with a bigger and different effect). */
function drawInject(st, log) {
  if (!st.deck || !st.deck.length) st.deck = shuffled(INJ.map(function (c) { return c.k; }), rngFor(st.seed, "deck" + st.injects.length));
  var k = st.deck.shift(), card = INJ.filter(function (c) { return c.k === k; })[0];
  var rnd = rngFor(st.seed, "inject:" + st.turn + ":" + st.injects.length), T = st.turn;
  var days = card.days || 1, e = {k: k, from: T, to: T + days - 1}, text = card.text, after = [];
  if (k === "typhoon") {
    e.path = stormPath(rnd() < 0.5);
  }
  if (k === "quake") Object.keys(st.bases).forEach(function (bk) {
    var b = st.bases[bk]; if (b.out) return;
    b.hp = Math.max(0, (b.hp == null ? BASE_HP[b.kind] : b.hp) - QUAKE);
    if (b.hp > 0) { after.push({k: "basehit", side: b.side, at: [b.x, b.y], text: b.name + " takes " + QUAKE + " damage (earthquake): " + b.hp + " of " + BASE_HP[b.kind] + " hit points left."}); return; }
    if (b.kind === "main") { b.out = true; after.push({k: "basefall", side: b.side, both: true, main: true, at: [b.x, b.y], text: b.name + " is destroyed by the earthquake."}); return; }
    var there = dropBase(st, b);
    after.push({k: "basefall", side: b.side, at: [b.x, b.y], text: b.name + " is destroyed by the earthquake" + (there ? ", with " + there + " building" + (there > 1 ? "s" : "") + " on it" : "") + "."});
  });
  if (k === "funding") SIDES.forEach(function (s) { st.supply[s] += FUNDING.supply; st.research[s] = researchOf(st, s) + FUNDING.research; });
  if (k === "allies") {
    var three = shuffled(ALLIES, rnd).slice(0, 3);
    st.ally = {turn: T, opts: {usa: three.map(function (q) { return q[0]; }), china: three.map(function (q) { return q[1]; })}, pick: {usa: null, china: null}};
  }
  if (k === "spotlight") {
    var mid = middleIsland(); e.island = mid.id; e.to = 99;   /* the rest of the match */
    text = "The world is watching " + mid.name + ". Everything it gives the side that claims it counts double for the rest of the match.";
  }
  st.effects.push(e);
  refreshEffects(st);
  var rec = {turn: T, k: k, name: card.name, side: null, to: "both", text: text};
  st.injects.push(rec); st.lastInject = T;
  /* where it lands, for the day's playback: a hex patch, or the island's cells */
  var isl = e.island && SC.islands.filter(function (i) { return i.id === e.island; })[0];
  log({k: "inject", side: null, to: "both", inject: k, name: card.name, area: effectArea(e, T), cells: isl ? isl.cells.map(function (c) { return [c[0], c[1]]; }) : null, text: "Inject for day " + T + ", " + card.name + ": " + text});
  after.forEach(log);
  if (k === "quake") { offFields(st); baseEnd(st, log); }
  return rec;
}
var FUNDING = {supply: 5, research: 1};
/* The typhoon's three days: in at one edge, over the middle on day 2, out at the other edge. It runs between the two home
   lands, across the line that joins them, so it is as far from one side as from the other. */
function stormPath(back) {
  var mid = function (s) { var x = 0, y = 0, n = 0; for (var i = 0; i < SC.w; i++) for (var j = 0; j < SC.h; j++) if (isCoast(s, i, j)) { var m = hexMid(i, j); x += m[0]; y += m[1]; n++; } return [x / n, y / n]; };
  var a = mid("usa"), b = mid("china"), d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, px = -(a[1] - b[1]) / d, py = (a[0] - b[0]) / d;
  var c = [mapW() / 2, mapH() / 2], r = 0.36 * (Math.abs(px) * mapW() + Math.abs(py) * mapH());
  var at = function (t) {
    var X = c[0] + px * t, Y = c[1] + py * t, best = null, bd = 1e9;
    for (var i = 0; i < SC.w; i++) for (var j = 0; j < SC.h; j++) { var m = hexMid(i, j), q = Math.hypot(m[0] - X, m[1] - Y); if (q < bd - 1e-9) { bd = q; best = [i, j, 2]; } }
    return best;
  };
  var p = [at(-r), at(0), at(r)]; return back ? p.reverse() : p;
}
/* The White Cell releases the next card now, for the current turn. It can't choose which card. */
function releaseInject(prev) {
  var st = clone(prev), ev = [];
  if (st.over) return {state: st, events: ev};
  drawInject(st, function (e) { e.turn = st.turn; ev.push(e); });
  return {state: st, events: ev};
}

/* how many aircraft a tanker can refuel today */
function tankCap(st, side, u) { return def(u).refuel || 0; }
/* ---------- one side's picture of the game (all a seat is ever sent from week 2 on) ---------- */
/* draft (optional): the side's orders for today. The Intelligence main effort shows on the map as soon as the A5/A9 locks
   it in for the day, and it ends when the day resolves (Captain Russell, 21 Dec 2026: it no longer carries into the
   next day, so it works for the one day it was picked). st.meVis is kept only for the record. */
function meVisNow(st, side, draft) {
  return !!(draft && draft.meLock && draft.mainEffort === "isr");
}
/* What a side sees right now, as its screen shows it (satellite photo and a locked-in Intelligence main effort counted) */
function visNow(st, side, draft) {
  var took = satTaken(st, side), fn = FOCUS_NOW, fo = {}; fo[side] = meVisNow(st, side, draft) ? "isr" : null; FOCUS_NOW = fo;
  var vis = visibility(st, side, took ? satAreas(st, side) : null, marksOk(draft)); FOCUS_NOW = fn; return vis;
}
/* What a side's sensors see in a given state, with or without the Intelligence main effort (the playback's moving fog) */
function sightOf(st, side, intel) {
  var fn = FOCUS_NOW, fo = {}; fo[side] = intel ? "isr" : null; FOCUS_NOW = fo;
  var vis = visibility(st, side, null); FOCUS_NOW = fn; return vis;
}
/* What a side is told about the enemy's eyes on it (Captain Russell, 25 Dec 2026): its own units the enemy tracks, today's
   once their JFACC approved them (theirs: the enemy's draft) and yesterday's until they move off their cells (old), and the
   part of each enemy satellite photo that covers cells it can see itself. Nothing else about the enemy's picks. */
function warnOf(st, side, draft, theirs) {
  var them = OTHER[side], out = {track: [], sat: []}, now = marksOk(theirs), cells = null;
  var mine = function (id) { var u = id && unitById(st, id); return u && u.side === side && u.alive && u.x != null && !u.aboard ? u : null; };
  now.forEach(function (id) { if (mine(id)) out.track.push({id: id, old: false}); });
  trackOf(st, them).forEach(function (k) {
    var was = now.indexOf(k.id) < 0 ? mine(k.id) : null;
    if (was && was.x === k.x && was.y === k.y) out.track.push({id: k.id, old: true});
  });
  satAreas(st, them).forEach(function (area) {
    cells = cells || sightOf(st, side, meVisNow(st, side, draft)).cells;
    var hit = zoneCells(area).filter(function (c) { return cells[key(c[0], c[1])]; });
    if (hit.length) out.sat.push(hit);
  });
  return out;
}
function view(st, side, draft, theirs) {
  var took = satTaken(st, side), vis = visNow(st, side, draft), them = OTHER[side];
  return {
    turn: st.turn, turns: st.turns, over: st.over, winner: st.winner, wonBy: st.wonBy || null, side: side, map: st.map || null, perks: st.perks || null,
    mePaid: focusPaid(st, side), supply: st.supply[side], research: researchOf(st, side), xp: xpOf(st, side), xpInc: xpFor(st, side).total, vp: clone(st.vp),
    satTurn: satTurn(st, side), sat: took ? clone(took) : null, satLeft: satLeft(st, side), income: incomeFor(st, side), coa: coaOf(st, side),
    sidePerk: perkOf(st, side), moe: clone((st.moe || {})[side] || []),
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
    buildings: allBuildings(st).filter(function (b) { return b.side === side || vis.cells[key(b.x, b.y)]; }).map(clone)
      .concat(Object.keys((st.seenB || {})[side] || {}).map(function (id) { return st.seenB[side][id]; }).filter(function (b) { return !vis.cells[key(b.x, b.y)]; }).map(clone)),
    effects: (st.effects || []).map(clone),
    injects: (st.injects || []).filter(function (i) { return i.to === "both" || i.to === side; }).map(clone),
    islands: clone(st.islands), cyber: clone(st.cyber || null), heard: clone((st.heard || {})[side] || null), ally: clone(alliesOf(st, side)), track: clone(trackOf(st, side)), warn: warnOf(st, side, draft, theirs)
  };
}

/* Where an aircraft would end its turn, against its reach: {near, reach, ok}. Tankers aren't counted. */
function fuelCheck(st, u, at, orders) {
  var d = def(u); if (!isAir(u) || !d.reach || endlessFuel(st, u)) return null;
  var reach = Math.max(0, d.reach + (cruises(st, u) ? 1 : 0) + farmBoost(st, u) + (orders && orders.mainEffort === "burn" ? 1 : 0) + windFuel(st));
  if (fieldAt(st, u.side, at[0], at[1])) return {near: 0, reach: reach, ok: true, landing: true};
  var near = nearField(st, u.side, at[0], at[1]);
  return {near: near, reach: reach, ok: near <= reach};
}

/* ---------- seats (week 2): who may order what ---------- */
/* The six seats, the same titles on both sides (Captain Russell, 12 Dec 2026; the A5/A9 added 18 Dec 2026: it builds
   the COAs in planning, then sets the main effort each day and leads the debrief, and orders no units of its own; on
   24 Dec 2026 the A6 joined the A2, which aims the satellite, and cyber left the game; it read A2/A6 until 25 Dec 2026). */
/* The staff always reads JFACC, DIRMOBFOR, A2, A3, A4/A7, A5/A9 (Captain Russell, 25 Dec 2026). */
var SEATS = [
  {id: "JFACC", name: "JFACC", long: "Joint Force Air Component Commander", team: ["approve", "buyJ", "ally", "cyber"]},
  {id: "DIRMOBFOR", name: "DIRMOBFOR", long: "Director of Mobility Forces", team: ["buyMob"]},
  {id: "A2", name: "A2 / ISR", long: "Intelligence, surveillance and reconnaissance", team: ["mark", "sat", "sat2", "buyA2"]},
  {id: "A3", name: "A3 / Combat Ops", long: "Combat operations", team: ["buyA3"]},
  {id: "A4/A7", name: "A4/A7 / Logistics and Mission Support", long: "Logistics, installations and base defense", team: ["buy", "approve", "reload"]},
  {id: "A5", name: "A5/A9 / Plans and Assessment", long: "Strategy, plans, assessment and analysis", team: ["mainEffort", "meLock", "learn"]}
];
function seatOfType(type) { var d = UNITS[type]; return d ? d.seat : null; }
/* A seat orders the units of its own seat (the DIRMOBFOR moves infantry, 1 cell a day on their island; Captain Russell, 21 Dec 2026); satellites take no unit orders. */
function seatOrders(seat, u) { var d = UNITS[u.type]; return d && seatOf(u) === seat && d.kind !== "space"; }
/* The seat a unit answers to (every engineer team is the A4/A7's; Captain Russell, 27 Dec 2026) */
function seatOf(u) { return seatOfType(u.type); }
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
    /* a tracked decoy moves under the name it goes by */
    var fk = c.unit && unitById(st, c.unit); if (fk && fk.side === them && fk.type === "decoy" && !exposed(st, side, fk)) c.text = c.text.split(fk.label).join(noCount(fk.fake));
    c.text = c.text.replace(re, function (m, a, l) { return a + noCount(l); });
    /* named without its side ("fires at J-20 2"): the types differ by side; both sides have infantry, so only a target there */
    var alt = function (ls) { return ls.map(function (l) { return l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"); };
    var gar = labs.filter(function (l) { return /^(Infantry|Garrison) /.test(l); }), own = labs.filter(function (l) { return gar.indexOf(l) < 0; });
    if (own.length) c.text = c.text.replace(new RegExp("(^|[^\\w-])(" + alt(own) + ")(?!\\d)", "g"), function (m, a, l) { return a + noCount(l); });
    if (gar.length && e.side === them && e.carrier) c.text = c.text.replace(new RegExp("(lands )(" + alt(gar) + ")(?!\\d)", "g"), function (m, a, l) { return a + noCount(l); });
    if (gar.length && e.side === side) c.text = c.text.replace(new RegExp("((?:strikes|hits at|fires at) )(" + alt(gar) + ")(?!\\d)", "g"), function (m, a, l) { return a + noCount(l); });
  }
  if (c.seen) c.seen.forEach(function (q) { if (q.side === them) q.label = noCount(q.label); });
  return c;
}
var TRACKED = {move: 1, drop: 1, shot: 1, sam: 1, sead: 1, strike: 1, launch: 1, salvo: 1, lost: 1};
function eventsFor(st, events, side) {
  var tk = trackOf(st, side).map(function (t) { return t.id; });
  function tracked(id) { return tk.indexOf(id) >= 0; }
  return events.filter(function (e) {
    /* what the units it tracked did that day; who rides an airlifter stays unknown until it lands */
    if (TRACKED[e.k] && (e.carrier ? tracked(e.carrier) && (e.land || e.k === "drop") : tracked(e.unit))) return true;
    if (e.k === "inject") return !e.to || e.to === "both" || e.to === side;
    if (e.k === "end" || e.both) return true;
    if (e.side === side) return true;
    if (e.k === "move") return !!(e.seen && !e.carrier);
    if (e.target) { var t = unitById(st, e.target); if (t && t.side === side) return true; }
    if (e.k === "crater" && e.of) return e.of === side;
    if (e.k === "crater" && e.at) { var b = baseAt(st, e.at[0], e.at[1]); if (b && b.side === side) return true; }
    if (e.k === "kill" && e.unit) { var u = unitById(st, e.unit); if (u && u.side === side) return true; }
    if (e.k === "intercept" || e.k === "salvo") { return e.at && visibility(st, side, null).cells[key(e.at[0], e.at[1])]; }
    return false;
  }).map(function (e) {
    if (e.k !== "move") return hideCounts(st, side, e);
    if (e.seen && e.side !== side && !tracked(e.unit)) return glimpsed(st, side, e);
    var c = hideCounts(st, side, clone(e)); delete c.seen; delete c.course; return c;   /* nobody is told who saw their own unit */
  });
}

/* A stand-in game state built from one side's view, so a seat's screen can check moves and orders
   with the same rules as the host (the host checks everything again when the turn resolves). */
function stateFromView(v) {
  var bases = {};
  v.bases.forEach(function (b) { bases[b.id] = {id: b.id, side: b.side, kind: b.kind, name: b.name, x: b.x, y: b.y, hp: b.hp == null ? BASE_HP[b.kind] : b.hp, out: !!b.out,
    runway: b.runway === "unknown" ? "open" : b.runway, posture: b.posture || "ready", stock: b.stock || 0}; });
  var ups = {usa: {done: {}}, china: {done: {}}}; ups[v.side] = clone(v.upgrades || ups[v.side]);
  return {map: v.map || null, perks: v.perks || null, turn: v.turn, turns: v.turns, over: v.over, bases: bases, islands: v.islands,
    units: v.units.concat(v.enemies.map(function (e) { var c = clone(e); c.alive = true; return c; })),
    upgrades: ups, buildings: clone(v.buildings || []), effects: clone(v.effects || []), injects: clone(v.injects || []),
    supply: {usa: v.side === "usa" ? v.supply : 0, china: v.side === "china" ? v.supply : 0},
    research: {usa: v.side === "usa" ? v.research || 0 : 0, china: v.side === "china" ? v.research || 0 : 0}, xp: {usa: v.side === "usa" ? v.xp || 0 : 0, china: v.side === "china" ? v.xp || 0 : 0}, vp: v.vp, known: {usa: {}, china: {}},
    standIn: v.side, track: (function () { var c = {}; if (v.track) c[v.side] = clone(v.track);
      ((v.warn || {}).track || []).forEach(function (q) { if (q.old) (c[OTHER[v.side]] = c[OTHER[v.side]] || []).push({turn: v.turn, id: q.id}); }); return c; })(),
    ally: v.ally ? (function () { var a = {turn: v.ally.turn, opts: {}, pick: {}}; a.opts[v.side] = v.ally.opts.slice(); a.pick[v.side] = v.ally.pick; return a; })() : null,
    cyber: clone(v.cyber || null), heard: (function () { var c = {}; if (v.heard) c[v.side] = clone(v.heard); return c; })(),
    mePaid: (function () { var c = {usa: 0, china: 0}; if (v.mePaid) c[v.side] = v.turn; return c; })(),
    satNow: (function () { var n = {}; if (v.sat) n[v.side] = clone(v.sat); return n; })(), satBlind: (function () { var n = {}; if (v.satTurn === false) n[v.side] = v.turn; return n; })(), coa: (function () { var c = {usa: null, china: null}; c[v.side] = v.coa || null; return c; })(),
    sidePerk: (function () { var c = {usa: null, china: null}; c[v.side] = v.sidePerk || null; return c; })()};
}

var Engine = {
  DAYS: DAYS, cleanDays: cleanDays, setDays: setDays, useMap: useMap, mapKey: mapKey, dealPerks: dealPerks, holdsBonus: holdsBonus, ISL_BONUS: ISL_BONUS, CLASSIC: CLASSIC, islandByBonus: islandByBonus, islandPerk: islandPerk, islandVp: islandVp, islandBonus: islandBonus,
  SIDES: SIDES, OTHER: OTHER, SIDE_NAME: SIDE_NAME, UNITS: UNITS, SCENARIO: SC,
  newGame: newGame, mapFits: mapFits, resolve: resolve, validate: validate, view: view, visibility: visibility,
  busyToday: busyToday, odds: odds, pctFor: pctFor, rollFor: rollFor, SEAD_RANGE: SEAD_RANGE, tankerReach: tankerReach, endlessFuel: endlessFuel, salvoCap: salvoCap, airArmed: airArmed, bigsAboard: bigsAboard, cruises: cruises, spaceOf: spaceOf, spacesOf: spacesOf, loadList: loadList, liftOrder: liftOrder, tankCap: tankCap, markIds: markIds, marksOk: marksOk, trackEach: trackEach, trackCap: trackCap, trackPlan: trackPlan, trackAdd: trackAdd, trackFits: trackFits, TRACK_R: TRACK_R, trackOf: trackOf, markOk: markOk, trackRadar: trackRadar, TASKS: TASKS, taskOf: taskOf, taskable: taskable, visNow: visNow, sightOf: sightOf, moveCells: moveCells, moveRoute: moveRoute, airTaken: airTaken, moveAllowance: moveAllowance,
  coord: coord, dist: dist, hexMid: hexMid, hexPts: hexPts, hexLeft: hexLeft, hexTop: hexTop, hexNeighbors: hexNeighbors, HEX_H: HEX_H, ROW_H: ROW_H, mapW: mapW, mapH: mapH, placeOf: placeOf, unitById: unitById, baseAt: baseAt, islandAt: islandAt,
  sensorOf: sensorOf, fuelCheck: fuelCheck, farmBoost: farmBoost, SEATS: SEATS, hasB: hasB, needsOf: needsOf, alsoOf: alsoOf, missingOf: missingOf, unlocked: unlocked, talentOf: talentOf, arrivalsFor: arrivalsFor, BUY_FIELD: BUY_FIELD, buyField: buyField, approverOf: approverOf, itemSeat: itemSeat, allBuys: allBuys, buildKey: buildKey, spendKey: spendKey, actKeys: actKeys, spendsOf: spendsOf, approvedSpend: approvedSpend, budgetLeft: budgetLeft, approveBlock: approveBlock, trimApprovals: trimApprovals, researchOf: researchOf, inZone: inZone, zoneCells: zoneCells, satUsed: satUsed, satShot: satShot, seatOfType: seatOfType, seatOrders: seatOrders, seatTeam: seatTeam, eventsFor: eventsFor, stateFromView: stateFromView, satTurn: satTurn, satBox: satBox, shootsAir: shootsAir, airborne: airborne, friendlyLand: friendlyLand,
  /* week 3 */
  QUAKE: QUAKE, FOCUS: FOCUS, focusOf: focusOf, COAS: COAS, coaOf: coaOf, setCoa: setCoa, PERKS: PERKS, PERK_SLOTS: PERK_SLOTS, perksFor: perksFor, perkInfo: perkInfo, perkArt: perkArt, perkOf: perkOf, setPerk: setPerk, garrisonCost: garrisonCost, moeOf: moeOf,
  APPROVE: APPROVE, BUILDINGS: BLD, UPGRADES: UPG, ITEMS: ITEMS, INJECTS: INJ, DECOY_LOOKS: SF.DECOY_LOOKS,
  unitCost: unitCost, has: has, active: active, buyInfo: buyInfo, catalog: catalog,
  BASE_SLOTS: BASE_SLOTS, baseIdOf: baseIdOf, baseSpotOk: baseSpotOk, basesOk: basesOk, setBases: setBases, defaultBases: defaultBases, homeCell: homeCell,
  placeName: placeName, placeAt: placeAt, incomeFor: incomeFor, xpFor: xpFor, xpOf: xpOf, gainXp: gainXp, XP: XP, learnWhy: learnWhy, learn: learn, BRANCHES: SF.BRANCHES, projected: projected, fieldAt: fieldAt, padAt: padAt, makerOf: makerOf, fieldCells: fieldCells, islandOwner: islandOwner, an: an, isCoast: isCoast,
  inStorm: inStorm, solarStorm: solarStorm, seaFog: seaFog, seaCell: seaCell, windMove: windMove, windFuel: windFuel, spotOf: spotOf, middleIsland: middleIsland, islandSupply: islandSupply, islandXp: islandXp, alliesOf: alliesOf, allyPick: allyPick, ALLIES: ALLIES, aaRangeOf: aaRangeOf, samRangeOf: samRangeOf, flakOf: flakOf, pointDefense: pointDefense, POINT_DEF: POINT_DEF, buildings: buildings, SAM_MODES: SAM_MODES, SAM_MODE_KEYS: SAM_MODE_KEYS, samMode: samMode, rapidFire: rapidFire, postureLocked: postureLocked, sensing: sensing, lockPosture: lockPosture, plainDecoy: plainDecoy, lockLooks: lockLooks, payFocus: payFocus, focusPaid: focusPaid, addUnit: addUnit, cargoOf: cargoOf, setDownWhy: setDownWhy, unloadNow: unloadNow, cargoUnits: cargoUnits, loadable: loadable, sameLoad: sameLoad, garrisonUnitsAboard: garrisonUnitsAboard, cargoCap: cargoCap, garrisonsAboard: garrisonsAboard, aboardSam: aboardSam, cargoEmpty: cargoEmpty, cargoRoom: cargoRoom, loadWhy: loadWhy, lockCargo: lockCargo, magOf: magOf, reloadsFor: reloadsFor,
  releaseInject: releaseInject, endNow: endNow, resultOf: resultOf, isAir: isAir,
  /* bases, perks and percent (22 Dec 2026) */
  BLD_HP: BLD_HP, REACH: REACH, MAKE: MAKE, makeLeft: makeLeft, makes: makes, allBuildings: allBuildings, buildingAt: buildingAt, siteWhy: siteWhy, siteBase: siteBase, siteCells: siteCells, queuedSites: queuedSites, openSite: openSite, joinsSite: joinsSite, crewOf: crewOf, atOutpost: atOutpost, addBuilding: addBuilding, bldHp: bldHp, seatOf: seatOf, hurtAt: hurtAt, INJECT_FROM: INJECT_FROM,
  BASE_HP: BASE_HP, perBase: perBase, OUTPOST_MAX: OUTPOST_MAX, islandBase: islandBase, groundFoe: groundFoe, ashore: ashore, onIsland: onIsland, enemyAlone: enemyAlone, addOutpost: addOutpost, addBase: addBase, outpostWhy: outpostWhy, outpostCells: outpostCells, queuedOutposts: queuedOutposts, outpostCost: outpostCost, bigLoad: bigLoad,
  hasPerk: hasPerk, CYBER_DAYS: CYBER_DAYS, cyberReady: cyberReady, useCyber: useCyber, samsDown: samsDown, samDown: samDown, raidCell: raidCell, attackerFoe: attackerFoe, stepsOf: stepsOf, satTaken: satTaken, satShots: satShots, satLeft: satLeft, satAreas: satAreas, satCap: satCap, satAims: satAims, satTake: satTake,
  /* gameplay review (21 Dec 2026) */
  damaged: damaged, rtbCell: rtbCell, fixCost: fixCost, fixDone: fixDone, FIX_HP: FIX_HP, baseHurt: baseHurt, fixTeam: fixTeam, fixWhy: fixWhy, SCORE: SCORE, killPts: killPts, casOk: casOk,
  /* week 5: ground types */
  TILES: SF.TILES, tileAt: tileAt, cityAt: cityAt, effectArea: effectArea, inEffect: inEffect
};
/* every call that gets a state or a view plays on that match's map */
Object.keys(Engine).forEach(function (k) {
  var f = Engine[k];
  if (typeof f !== "function" || k === "useMap" || k === "mapKey" || k === "newGame") return;
  Engine[k] = function (a) { if (a && typeof a === "object" && Array.isArray(a.units)) useMap(a.map || null, a.perks || null, a.turns); return f.apply(this, arguments); };
});
root.SFEngine = Engine;
if (typeof module !== "undefined" && module.exports) module.exports = Engine;
})(typeof window !== "undefined" ? window : globalThis);
