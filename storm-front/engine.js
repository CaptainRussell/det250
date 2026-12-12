/* Storm Front (Storm HQ, Det 250): the rules engine.
   One file with no page code in it, so the White Cell host (week 2), the one-screen test mode and
   the Node tests (tools/storm-front-test.mjs) all run the same rules. Every turn resolves from the
   two sides' orders and a seeded random number generator, so the same orders on the same seed
   always give the same turn (replays and the debrief depend on it). Nothing a person thinks or
   writes changes an outcome (Captain Russell, 12 Dec 2026): the engine reads orders only.
   The math is written up in storm-front/COMBAT.md; change both together. */
(function (root) {
"use strict";

var SF = root.SF_DATA || (typeof require === "function" ? require("./data.js") : null);
var UNITS = SF.UNITS, SC = SF.SCENARIO;
var SIDES = ["usa", "china"];
var OTHER = {usa: "china", china: "usa"};
var SIDE_NAME = {usa: "USA", china: "China"};

/* ---------- small helpers ---------- */
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function dist(ax, ay, bx, by) { return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); }
function inBoard(x, y) { return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < SC.w && y < SC.h; }
function sectorOf(x, y) { return "ABCD".charAt(Math.floor(x / 4)) + (Math.floor(y / 4) + 1); }
function sectors() { var out = []; for (var r = 1; r <= 3; r++) for (var c = 0; c < 4; c++) out.push("ABCD".charAt(c) + r); return out; }
function def(u) { return UNITS[u.type]; }
function key(x, y) { return x + "," + y; }

/* Seeded random numbers (mulberry32), one stream per turn. */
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

/* ---------- a new game ---------- */
function newGame(opts) {
  opts = opts || {};
  var st = {
    v: 1, scenario: SC.id, turn: 1, turns: SC.turns, over: false, winner: null,
    seed: opts.seed != null ? String(opts.seed) : String(Date.now()),
    supply: clone(SC.startSupply), vp: {usa: 0, china: 0},
    roe: {homeStrikes: false}, shipping: [],
    bases: {}, islands: {}, units: [], known: {usa: {}, china: {}},
    history: [], nextId: 1
  };
  SC.bases.forEach(function (b) {
    st.bases[b.id] = {id: b.id, side: b.side, kind: b.kind, name: b.name, x: b.x, y: b.y,
      runway: "open", repair: 0, posture: "ready", stock: (SC.salvoStock && SC.salvoStock[b.id]) || 0};
  });
  SC.islands.forEach(function (i) { st.islands[i.id] = {id: i.id, holder: null}; });
  SIDES.forEach(function (side) {
    var count = {};
    SC.start[side].forEach(function (row) {
      var type = row[0], base = row[1] ? st.bases[row[1]] : null, d = UNITS[type];
      count[type] = (count[type] || 0) + 1;
      var u = {id: "u" + (st.nextId++), type: type, side: side, label: d.short + " " + count[type], hp: d.hp,
        x: base ? base.x : null, y: base ? base.y : null, parked: d.kind === "air", alive: true};
      if (d.salvos) u.salvos = d.salvos;
      if (d.sam) u.mode = "active";
      if (d.multirole) u.loadout = "aa";
      st.units.push(u);
    });
  });
  SIDES.forEach(function (s) { remember(st, s, visibility(st, s, null)); });
  return st;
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
/* Land a side's SAMs may stand on: its own coast and bases, and islands it holds. */
function friendlyLand(st, side, x, y) {
  if (isCoast(side, x, y)) return true;
  var b = baseAt(st, x, y); if (b) return b.side === side;
  var isl = islandAt(x, y); return !!(isl && st.islands[isl.id].holder === side);
}
function satTurn(st, side) { return st.turn % 2 === SC.satPass[side]; }
function isAir(u) { return def(u).kind === "air"; }
function airborne(u) { return u.alive && isAir(u) && !u.parked; }
function shootsAir(u) {
  var d = def(u); if (!d.aa || !airborne(u)) return false;
  return !d.multirole || u.loadout !== "strike";
}
/* An enemy base cell (struck only once an ROE inject allows home-base strikes). */
function enemyBaseCell(st, side, x, y) { var b = baseAt(st, x, y); return !!(b && b.side !== side); }

/* ---------- what each side can see ---------- */
function sensors(st, side) {
  var out = [];
  living(st, side).forEach(function (u) {
    var d = def(u); if (u.x == null || !d.see) return;
    out.push({x: u.x, y: u.y, see: d.see, seeStealth: d.seeStealth || 1});
  });
  for (var k in st.bases) { var b = st.bases[k]; if (b.side === side) out.push({x: b.x, y: b.y, see: 2, seeStealth: 1}); }
  SC.islands.forEach(function (i) {
    if (i.bonus === "radar" && st.islands[i.id].holder === side)
      i.cells.forEach(function (c) { out.push({x: c[0], y: c[1], see: 3, seeStealth: 1}); });
  });
  return out;
}
/* How hard a unit is to see where it stands now: 0 plain, 1 stealthy, 2 very low observable.
   A parked aircraft is on the ramp and an active SAM radiates, so stealth stops counting. */
function stealthNow(u) {
  var d = def(u);
  if (d.sam) return u.mode === "silent" ? 1 : 0;
  if (!isAir(u) || u.parked) return 0;
  return d.stealth || 0;
}
function sees(s, u) {
  var dd = dist(s.x, s.y, u.x, u.y), d = def(u), st = stealthNow(u);
  if (d.sam && u.mode !== "silent") return dd <= s.see + 2;
  if (st === 0) return dd <= s.see;
  var r = Math.min(s.see, s.seeStealth);
  if (st === 2) r -= 1;
  return dd <= r;
}
function inSat(area, u) {
  if (!area || u.x == null) return false;
  if (u.x < area[0] || u.x > area[0] + 3 || u.y < area[1] || u.y > area[1] + 3) return false;
  return !(isAir(u) && !u.parked && (def(u).stealth || 0) > 0);
}
/* Returns {units: {id: true}, cells: {"x,y": true}} for one side. satArea is that side's photo this turn. */
function visibility(st, side, satArea) {
  var ss = sensors(st, side), vis = {}, cells = {};
  ss.forEach(function (s) {
    for (var x = s.x - s.see; x <= s.x + s.see; x++) for (var y = s.y - s.see; y <= s.y + s.see; y++)
      if (inBoard(x, y)) cells[key(x, y)] = true;
  });
  if (satArea) for (var x = satArea[0]; x < satArea[0] + 4; x++) for (var y = satArea[1]; y < satArea[1] + 4; y++)
    if (inBoard(x, y)) cells[key(x, y)] = true;
  living(st, OTHER[side]).forEach(function (u) {
    if (u.x == null) return;
    if (inSat(satArea, u) || ss.some(function (s) { return sees(s, u); })) vis[u.id] = true;
  });
  return {units: vis, cells: cells};
}
function remember(st, side, vis) {
  var mem = st.known[side];
  Object.keys(vis.units).forEach(function (id) {
    var u = unitById(st, id);
    mem[id] = {type: u.type, label: u.label, x: u.x, y: u.y, hp: u.hp, parked: !!u.parked, turn: st.turn};
  });
  Object.keys(mem).forEach(function (id) { var u = unitById(st, id); if (!u || !u.alive) delete mem[id]; });
}

/* ---------- moves ---------- */
function moveAllowance(st, u) {
  var d = def(u); if (!d.move) return 0;
  if (isAir(u) && u.parked) {
    var b = baseAt(st, u.x, u.y);
    if (b && b.runway !== "open") return 0;          /* can't launch off a cratered runway */
    if (b && b.posture === "dispersed") return Math.max(0, d.move - 1);
  }
  return d.move;
}
/* Cells a unit may end its move on this turn (its own cell included). */
function moveCells(st, u) {
  var out = [], m = moveAllowance(st, u), d = def(u);
  if (u.x == null) return out;
  for (var x = u.x - m; x <= u.x + m; x++) for (var y = u.y - m; y <= u.y + m; y++) {
    if (!inBoard(x, y)) continue;
    if (d.kind === "ground" && !(x === u.x && y === u.y) && !friendlyLand(st, u.side, x, y)) continue;
    out.push([x, y]);
  }
  return out;
}
function stepToward(x, y, tx, ty, n) {
  for (var i = 0; i < n && (x !== tx || y !== ty); i++) { x += Math.sign(tx - x); y += Math.sign(ty - y); }
  return [x, y];
}

/* ---------- odds (shown before a cadet commits, and used to resolve) ---------- */
/* kind: "aa" (air-to-air), "sam" (SAM at an aircraft), "strike" (an aircraft hits a ground target),
   "salvo" (a cruise missile hits its target), "intercept" (a SAM at a cruise missile).
   ctx: {mainEffort: sector or null, jammed: sector or null, from: [x,y] for a salvo's bomber}. */
function odds(st, a, t, kind, ctx) {
  ctx = ctx || {};
  var da = def(a), parts = [], net = 0;
  function add(label, n) { if (n) { parts.push([label, n]); net += n; } }
  var at = kind === "salvo" ? null : [a.x, a.y];
  if (kind === "aa") { add(da.short + " air-to-air", da.aa); add(def(t).short + " evades", -(def(t).evade || 0)); }
  if (kind === "sam") { add(da.short, da.sam); add(def(t).short + " evades", -(def(t).evade || 0)); }
  if (kind === "intercept") {
    add(da.short, da.sam); add("Against missiles", da.vsMissile || 0);
    if (ctx.salvoStealth) add("Stealthy missile", -1);
  }
  if (kind === "strike" || kind === "salvo") {
    add(kind === "salvo" ? "Cruise missile" : da.short + " strike", kind === "salvo" ? 4 : da.strike);
    var tx = ctx.target ? ctx.target[0] : t.x, ty = ctx.target ? ctx.target[1] : t.y;
    if (ctx.jammed && ctx.jammed === sectorOf(tx, ty)) add("Target sector jammed", -1);
    if (t && t.parked) { var b = baseAt(st, t.x, t.y); if (b && b.posture === "dispersed") add("Dispersed base", -1); }
  }
  if (ctx.mainEffort && at && ctx.mainEffort === sectorOf(at[0], at[1])) add("Main effort", 1);
  if (kind === "salvo" && ctx.mainEffort && ctx.from && ctx.mainEffort === sectorOf(ctx.from[0], ctx.from[1])) add("Main effort", 1);
  return {pct: pctFor(net), net: net, parts: parts};
}

/* ---------- checking orders ---------- */
/* orders = {units: {id: {to:[x,y], escort:id, loadout:"aa"|"strike", strike:{x,y,target}, salvo:{x,y,target,n},
   mode:"active"|"silent", drop:true}}, cyber:{mode:"jam"|"shield"|"blind", sector}, sat:[x,y],
   mainEffort:sector, posture:{baseId:"ready"|"dispersed"}, repair:[baseId]}
   Returns {orders (only what is legal), errors: [text]}. */
function validate(st, side, orders) {
  orders = orders || {};
  var out = {units: {}, cyber: null, sat: null, mainEffort: null, posture: {}, repair: []}, errors = [];
  var secs = sectors();
  Object.keys(orders.units || {}).forEach(function (id) {
    var o = orders.units[id] || {}, u = unitById(st, id);
    if (!u || !u.alive || u.side !== side) { errors.push("No unit " + id + " to order."); return; }
    var d = def(u), c = {}, name = u.label;
    if (o.escort) {
      var ally = unitById(st, o.escort);
      if (!ally || !ally.alive || ally.side !== side || !isAir(ally) || ally.id === u.id || !isAir(u)) errors.push(name + ": can't escort that.");
      else c.escort = ally.id;
    }
    if (o.to && !c.escort) {
      var ok = moveCells(st, u).some(function (p) { return p[0] === o.to[0] && p[1] === o.to[1]; });
      if (ok) c.to = [o.to[0], o.to[1]]; else errors.push(name + ": can't reach " + o.to + ".");
    }
    if (o.loadout) { if (d.multirole && (o.loadout === "aa" || o.loadout === "strike")) c.loadout = o.loadout; else errors.push(name + ": no loadout choice."); }
    var end = c.to || [u.x, u.y];
    if (o.strike) {
      var lo = c.loadout || u.loadout;
      if (!d.strike || !isAir(u)) errors.push(name + ": can't strike.");
      else if (d.multirole && lo !== "strike") errors.push(name + ": needs the strike loadout to strike.");
      else if (!inBoard(o.strike.x, o.strike.y) || (!c.escort && dist(end[0], end[1], o.strike.x, o.strike.y) > 1)) errors.push(name + ": the target must be next to where it ends its move.");
      else if (enemyBaseCell(st, side, o.strike.x, o.strike.y) && !st.roe.homeStrikes) errors.push(name + ": strikes on enemy bases are off limits until an ROE inject allows them.");
      else c.strike = {x: o.strike.x, y: o.strike.y, target: o.strike.target || null};
    }
    if (o.salvo) {
      if (!u.salvos) errors.push(name + ": no salvos aboard.");
      else if (!inBoard(o.salvo.x, o.salvo.y) || dist(end[0], end[1], o.salvo.x, o.salvo.y) > d.salvoRange) errors.push(name + ": that target is beyond " + d.salvoRange + " cells.");
      else if (enemyBaseCell(st, side, o.salvo.x, o.salvo.y) && !st.roe.homeStrikes) errors.push(name + ": strikes on enemy bases are off limits until an ROE inject allows them.");
      else c.salvo = {x: o.salvo.x, y: o.salvo.y, target: o.salvo.target || null, n: Math.max(1, Math.min(u.salvos, o.salvo.n || 1))};
    }
    if (o.mode) { if (d.sam && (o.mode === "active" || o.mode === "silent")) c.mode = o.mode; else errors.push(name + ": no mode to set."); }
    if (o.drop) {
      if (!d.carry) errors.push(name + ": can't carry a garrison.");
      else if (!islandAt(end[0], end[1])) errors.push(name + ": a garrison drops only on an island.");
      else c.drop = true;
    }
    out.units[id] = c;
  });
  if (orders.cyber) {
    var cy = orders.cyber;
    if (cy.mode === "jam" && secs.indexOf(cy.sector) >= 0) out.cyber = {mode: "jam", sector: cy.sector};
    else if (cy.mode === "shield" || cy.mode === "blind") out.cyber = {mode: cy.mode};
    else errors.push("Cyber team: pick jam (with a sector), shield or blind.");
  }
  if (orders.sat) {
    if (!satTurn(st, side)) errors.push("Satellite: not overhead this turn.");
    else if (inBoard(orders.sat[0], orders.sat[1]) && orders.sat[0] <= SC.w - 4 && orders.sat[1] <= SC.h - 4) out.sat = [orders.sat[0], orders.sat[1]];
    else errors.push("Satellite: the 4 x 4 photo must fit on the map.");
  }
  if (orders.mainEffort) { if (secs.indexOf(orders.mainEffort) >= 0) out.mainEffort = orders.mainEffort; else errors.push("Main effort: no sector " + orders.mainEffort + "."); }
  Object.keys(orders.posture || {}).forEach(function (bid) {
    var b = st.bases[bid], p = orders.posture[bid];
    if (b && b.side === side && (p === "ready" || p === "dispersed")) out.posture[bid] = p; else errors.push("Posture: not your base.");
  });
  (orders.repair || []).forEach(function (bid) {
    var b = st.bases[bid];
    if (b && b.side === side && b.runway === "cratered" && !b.repair) out.repair.push(bid); else errors.push("Repair: no cratered runway at " + bid + ".");
  });
  return {orders: out, errors: errors};
}

/* ---------- resolving a turn ---------- */
var AIR_PRIORITY = ["Bomber", "Early warning", "Tanker", "Stealth multirole", "Airlift", "Air superiority", "Drone wingman", "ISR drone"];
var SAM_PRIORITY = ["Bomber", "Stealth multirole", "Early warning", "Tanker", "Airlift", "Air superiority", "Drone wingman", "ISR drone"];
function rank(list, u) { var i = list.indexOf(def(u).role); return i < 0 ? 99 : i; }

function resolve(prev, rawOrders) {
  if (prev.over) throw new Error("The game is over.");
  var st = clone(prev), rnd = rngFor(st.seed, st.turn), ev = [];
  var O = {}, errors = {};
  SIDES.forEach(function (s) { var v = validate(prev, s, (rawOrders || {})[s]); O[s] = v.orders; errors[s] = v.errors; });
  function log(e) { e.turn = st.turn; ev.push(e); }
  function roll(pct) { var r = Math.floor(rnd() * 100) + 1; return {roll: r, hit: r <= pct}; }
  var dmg = {};   /* damage taken this step, applied together */
  function kill(u, by, how) {
    if (!u.alive) return;
    u.alive = false; u.hp = 0;
    var d = def(u);
    if (by) { var pts = Math.ceil(d.cost / 2); st.vp[by] += pts;
      log({k: "kill", side: by, at: [u.x, u.y], unit: u.id, text: SIDE_NAME[u.side] + " " + u.label + " destroyed" + (how ? " (" + how + ")" : "") + ". " + SIDE_NAME[by] + " +" + pts + " VP.", vp: pts}); }
  }
  function hurt(u, n, by, how) { if (!u.alive) return; u.hp -= n; if (u.hp <= 0) kill(u, by, how); }

  /* 1. Posture, SAM modes and loadouts take effect; cyber */
  SIDES.forEach(function (s) {
    Object.keys(O[s].posture).forEach(function (bid) { st.bases[bid].posture = O[s].posture[bid]; });
    Object.keys(O[s].units).forEach(function (id) {
      var u = unitById(st, id), o = O[s].units[id];
      if (o.mode) u.mode = o.mode;
      if (o.loadout) u.loadout = o.loadout;
    });
  });
  var jam = {usa: null, china: null}, blinded = {usa: false, china: false};
  SIDES.forEach(function (s) {
    var cy = O[s].cyber, them = OTHER[s];
    if (!cy || !living(st, s).some(function (u) { return def(u).kind === "cyber"; })) return;
    var shielded = O[them].cyber && O[them].cyber.mode === "shield";
    if (cy.mode === "jam") {
      if (shielded) log({k: "cyber", side: s, text: SIDE_NAME[s] + " jamming of " + cy.sector + " was blocked by " + SIDE_NAME[them] + "'s shield."});
      else { jam[them] = cy.sector; log({k: "cyber", side: s, sector: cy.sector, text: SIDE_NAME[s] + " jams sector " + cy.sector + ": " + SIDE_NAME[them] + " strikes there are at -1."}); }
    }
    if (cy.mode === "blind") {
      if (!satTurn(st, them)) log({k: "cyber", side: s, text: SIDE_NAME[s] + " tried to blind a satellite that wasn't overhead."});
      else if (shielded) log({k: "cyber", side: s, text: SIDE_NAME[s] + "'s try to blind the satellite was blocked by a shield."});
      else { var r = roll(40); blinded[them] = r.hit;
        log({k: "cyber", side: s, pct: 40, roll: r.roll, hit: r.hit, text: SIDE_NAME[s] + " tries to blind " + SIDE_NAME[them] + "'s satellite (40%): " + (r.hit ? "blinded this turn." : "failed.")}); }
    }
  });

  /* 2. Movement, all at once */
  var dest = {};
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) { var o = O[s].units[id]; if (o.to) dest[id] = o.to; });
  });
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id]; if (!o.escort) return;
      var u = unitById(st, id), ally = unitById(st, o.escort), t = dest[ally.id] || [ally.x, ally.y];
      dest[id] = stepToward(u.x, u.y, t[0], t[1], moveAllowance(st, u));
    });
  });
  st.units.forEach(function (u) {
    var to = dest[u.id]; if (!to || !u.alive) return;
    var from = [u.x, u.y];
    if (to[0] === u.x && to[1] === u.y) return;
    u.x = to[0]; u.y = to[1];
    if (isAir(u)) { var b = baseAt(st, u.x, u.y); u.parked = !!(b && b.side === u.side); }
    log({k: "move", side: u.side, unit: u.id, from: from, at: [u.x, u.y], quiet: true, text: SIDE_NAME[u.side] + " " + u.label + " moves to " + sectorOf(u.x, u.y) + "."});
  });

  /* 3. Sensors after the move (each side's satellite photo counts this turn) */
  var vis = {};
  SIDES.forEach(function (s) {
    var area = O[s].sat && satTurn(st, s) && !blinded[s] && living(st, s).some(function (u) { return def(u).kind === "space"; }) ? O[s].sat : null;
    if (area) log({k: "sat", side: s, area: area, text: SIDE_NAME[s] + " satellite photographs " + sectorOf(area[0], area[1]) + " to " + sectorOf(area[0] + 3, area[1] + 3) + "."});
    vis[s] = visibility(st, s, area);
  });
  var ME = {usa: O.usa.mainEffort, china: O.china.mainEffort};

  /* 4. Air combat: every armed fighter shoots once, at the same moment */
  var shots = [];
  st.units.forEach(function (a) {
    if (!shootsAir(a)) return;
    var d = def(a), them = OTHER[a.side];
    var inRange = st.units.filter(function (t) {
      return t.side === them && airborne(t) && vis[a.side].units[t.id] && dist(a.x, a.y, t.x, t.y) <= (d.aaRange || 1);
    });
    if (!inRange.length) return;
    var fighters = inRange.filter(shootsAir);
    var pool = fighters.length ? fighters : inRange;   /* escorts screen: fight the fighters first */
    pool.sort(function (p, q) {
      return fighters.length ? (p.hp - q.hp) || (def(q).aa - def(p).aa) || (p.id < q.id ? -1 : 1)
                             : (rank(AIR_PRIORITY, p) - rank(AIR_PRIORITY, q)) || (p.hp - q.hp) || (p.id < q.id ? -1 : 1);
    });
    shots.push([a, pool[0]]);
  });
  shots.forEach(function (sh) {
    var a = sh[0], t = sh[1], o = odds(st, a, t, "aa", {mainEffort: ME[a.side]}), r = roll(o.pct);
    log({k: "shot", side: a.side, from: [a.x, a.y], at: [t.x, t.y], unit: a.id, target: t.id, pct: o.pct, roll: r.roll, hit: r.hit,
      text: SIDE_NAME[a.side] + " " + a.label + " fires at " + t.label + " (" + o.pct + "%): " + (r.hit ? "hit." : "miss.")});
    if (r.hit) dmg[t.id] = (dmg[t.id] || 0) + 1;
  });
  Object.keys(dmg).forEach(function (id) { var t = unitById(st, id); hurt(t, dmg[id], OTHER[t.side], "air-to-air"); });
  dmg = {};

  /* 5. SAMs fire at aircraft */
  st.units.forEach(function (s) {
    var d = def(s);
    if (!s.alive || !d.sam || s.mode === "silent") return;
    var them = OTHER[s.side];
    var tgts = st.units.filter(function (t) {
      return t.side === them && airborne(t) && vis[s.side].units[t.id] && dist(s.x, s.y, t.x, t.y) <= d.samRange;
    }).sort(function (p, q) { return (rank(SAM_PRIORITY, p) - rank(SAM_PRIORITY, q)) || (p.id < q.id ? -1 : 1); });
    var fired = 0;
    for (var pass = 0; pass < 2 && fired < d.samShots; pass++)
      for (var i = 0; i < tgts.length && fired < d.samShots; i++) {
        var t = tgts[i]; if (!t.alive) continue;
        var o = odds(st, s, t, "sam", {mainEffort: ME[s.side]}), r = roll(o.pct); fired++;
        log({k: "sam", side: s.side, from: [s.x, s.y], at: [t.x, t.y], unit: s.id, target: t.id, pct: o.pct, roll: r.roll, hit: r.hit,
          text: SIDE_NAME[s.side] + " " + s.label + " fires at " + t.label + " (" + o.pct + "%): " + (r.hit ? "hit." : "miss.")});
        if (r.hit) hurt(t, 1, s.side, "SAM");
      }
  });

  /* 6. Strikes by aircraft, then cruise missile salvos */
  function pickGround(side, x, y, want) {
    var them = OTHER[side];
    var here = st.units.filter(function (t) { return t.alive && t.side === them && t.x === x && t.y === y && (!isAir(t) || t.parked); });
    if (want) { var w = here.filter(function (t) { return t.id === want && vis[side].units[t.id]; })[0]; if (w) return w; }
    var seen = here.filter(function (t) { return vis[side].units[t.id]; });
    seen.sort(function (p, q) { return (def(q).cost - def(p).cost) || (p.id < q.id ? -1 : 1); });
    return seen[0] || null;
  }
  function shipping(side, x, y) {
    if (st.shipping.some(function (c) { return c[0] === x && c[1] === y; })) {
      st.vp[side] -= 5; log({k: "vp", side: side, at: [x, y], vp: -5, text: SIDE_NAME[side] + " struck in a civilian shipping lane: -5 VP."});
    }
  }
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.strike || !a.alive || !airborne(a)) return;
      if (dist(a.x, a.y, o.strike.x, o.strike.y) > 1) { log({k: "info", side: s, text: SIDE_NAME[s] + " " + a.label + " ended too far from its target to strike."}); return; }
      var t = pickGround(s, o.strike.x, o.strike.y, o.strike.target), b = baseAt(st, o.strike.x, o.strike.y);
      if (!t && !(b && b.side !== s)) { log({k: "info", side: s, at: [o.strike.x, o.strike.y], text: SIDE_NAME[s] + " " + a.label + " found nothing it could see to strike."}); return; }
      var od = odds(st, a, t || {x: o.strike.x, y: o.strike.y, type: "garrison"}, "strike", {mainEffort: ME[s], jammed: jam[s], target: [o.strike.x, o.strike.y]});
      var r = roll(od.pct);
      log({k: "strike", side: s, from: [a.x, a.y], at: [o.strike.x, o.strike.y], unit: a.id, target: t ? t.id : null, pct: od.pct, roll: r.roll, hit: r.hit,
        text: SIDE_NAME[s] + " " + a.label + " strikes " + (t ? t.label : b.name + " runway") + " (" + od.pct + "%): " + (r.hit ? "hit." : "miss.")});
      shipping(s, o.strike.x, o.strike.y);
      if (r.hit) { if (t) hurt(t, def(a).dmg || 1, s, "strike"); else { b.runway = "cratered"; b.repair = 0; log({k: "crater", side: s, at: [b.x, b.y], text: b.name + " runway cratered."}); } }
    });
  });
  var intercepts = {};
  SIDES.forEach(function (s) {
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.salvo || !a.alive || !a.salvos) return;
      var d = def(a);
      if (dist(a.x, a.y, o.salvo.x, o.salvo.y) > d.salvoRange) { log({k: "info", side: s, text: SIDE_NAME[s] + " " + a.label + " ended out of range of its salvo target."}); return; }
      var n = Math.min(o.salvo.n, a.salvos);
      for (var i = 0; i < n; i++) {
        a.salvos--;
        var tx = o.salvo.x, ty = o.salvo.y, downed = false;
        log({k: "launch", side: s, from: [a.x, a.y], at: [tx, ty], unit: a.id, text: SIDE_NAME[s] + " " + a.label + " launches a " + (s === "usa" ? "JASSM-ER" : "CJ-20") + " salvo at " + sectorOf(tx, ty) + "."});
        var defenders = st.units.filter(function (q) {
          var qd = def(q); return q.alive && q.side !== s && qd.sam && q.mode !== "silent" && dist(q.x, q.y, tx, ty) <= qd.samRange;
        }).sort(function (p, q) { return p.id < q.id ? -1 : 1; });
        for (var j = 0; j < defenders.length && !downed; j++) {
          var q = defenders[j], used = intercepts[q.id] || 0; if (used >= def(q).intercepts) continue;
          intercepts[q.id] = used + 1;
          var io = odds(st, q, a, "intercept", {salvoStealth: d.salvoStealth, mainEffort: ME[q.side]}), ir = roll(io.pct);
          log({k: "intercept", side: q.side, from: [q.x, q.y], at: [tx, ty], unit: q.id, pct: io.pct, roll: ir.roll, hit: ir.hit,
            text: SIDE_NAME[q.side] + " " + q.label + " tries to intercept (" + io.pct + "%): " + (ir.hit ? "shot down." : "missed.")});
          downed = ir.hit;
        }
        if (downed) continue;
        var t = pickGround(s, tx, ty, o.salvo.target), b = baseAt(st, tx, ty);
        if (!t && !(b && b.side !== s)) { log({k: "info", side: s, at: [tx, ty], text: "The salvo found nothing it could see at " + sectorOf(tx, ty) + "."}); continue; }
        var so = odds(st, a, t || {x: tx, y: ty, type: "garrison"}, "salvo", {mainEffort: ME[s], jammed: jam[s], target: [tx, ty], from: [a.x, a.y]}), sr = roll(so.pct);
        log({k: "salvo", side: s, at: [tx, ty], unit: a.id, target: t ? t.id : null, pct: so.pct, roll: sr.roll, hit: sr.hit,
          text: "Salvo hits at " + (t ? t.label : b.name + " runway") + " (" + so.pct + "%): " + (sr.hit ? "hit." : "miss.")});
        shipping(s, tx, ty);
        if (sr.hit) { if (t) hurt(t, 2, s, "cruise missile"); else { b.runway = "cratered"; b.repair = 0; log({k: "crater", side: s, at: [b.x, b.y], text: b.name + " runway cratered."}); } }
      }
    });
  });

  /* 7. Logistics: fuel, landing, reloads, garrisons, repairs */
  var garrisonsBefore = st.units.filter(function (g) { return g.type === "garrison"; }), landed = {};
  SIDES.forEach(function (s) {
    var tankers = living(st, s).filter(function (u) { return def(u).refuel && isAir(u); });
    var left = {}; tankers.forEach(function (t) { left[t.id] = def(t).refuel; });
    var bases = Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === s; });
    function nearBase(u) { return bases.reduce(function (m, b) { return Math.min(m, dist(u.x, u.y, b.x, b.y)); }, 99); }
    var flying = living(st, s).filter(airborne).sort(function (p, q) { return (nearBase(q) - def(q).reach) - (nearBase(p) - def(p).reach) || (p.id < q.id ? -1 : 1); });
    flying.forEach(function (u) {
      if (def(u).refuel) return;                       /* tankers checked last, on their own reach */
      if (nearBase(u) <= def(u).reach) return;
      var tk = tankers.filter(function (t) { return t.alive && left[t.id] > 0 && dist(t.x, t.y, u.x, u.y) <= 2; })
        .sort(function (p, q) { return dist(p.x, p.y, u.x, u.y) - dist(q.x, q.y, u.x, u.y) || (p.id < q.id ? -1 : 1); })[0];
      if (tk) { left[tk.id]--; log({k: "refuel", side: s, from: [tk.x, tk.y], at: [u.x, u.y], quiet: true, text: SIDE_NAME[s] + " " + tk.label + " refuels " + u.label + "."}); return; }
      log({k: "lost", side: s, at: [u.x, u.y], text: SIDE_NAME[s] + " " + u.label + " ran out of fuel and was lost (no base within " + def(u).reach + " cells, no tanker within 2)."});
      kill(u, null);
    });
    tankers.forEach(function (t) {
      if (t.alive && airborne(t) && nearBase(t) > def(t).reach) { log({k: "lost", side: s, at: [t.x, t.y], text: SIDE_NAME[s] + " " + t.label + " ran out of fuel and was lost."}); kill(t, null); }
    });
    /* bombers on the ramp take spare salvos from the base */
    living(st, s).forEach(function (u) {
      var d = def(u); if (!d.salvos || !u.parked) return;
      var b = baseAt(st, u.x, u.y); if (!b) return;
      while (u.salvos < d.salvos && b.stock > 0) { u.salvos++; b.stock--; }
    });
    /* garrisons: drops are checked against the islands as they stood before anyone landed this
       turn, so if both sides land on one island in the same turn, both get ashore and it is contested */
    Object.keys(O[s].units).forEach(function (id) {
      var o = O[s].units[id], a = unitById(st, id); if (!o.drop || !a.alive) return;
      var isl = islandAt(a.x, a.y); if (!isl) return;
      var onIsl = function (side) { return garrisonsBefore.some(function (g) { return g.side === side && g.alive && islandAt(g.x, g.y) === isl; }); };
      if (onIsl(s) || landed[s + isl.id]) { log({k: "info", side: s, text: SIDE_NAME[s] + " already has a garrison on " + isl.name + "."}); return; }
      if (onIsl(OTHER[s])) { log({k: "info", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " couldn't land a garrison: " + SIDE_NAME[OTHER[s]] + " troops are on " + isl.name + "."}); return; }
      if (st.supply[s] < UNITS.garrison.cost) { log({k: "info", side: s, text: SIDE_NAME[s] + " couldn't pay " + UNITS.garrison.cost + " supply for a garrison."}); return; }
      st.supply[s] -= UNITS.garrison.cost; landed[s + isl.id] = true;
      var n = st.units.filter(function (g) { return g.side === s && g.type === "garrison"; }).length + 1;
      st.units.push({id: "u" + (st.nextId++), type: "garrison", side: s, label: "Garrison " + n, hp: UNITS.garrison.hp, x: a.x, y: a.y, parked: false, alive: true});
      log({k: "drop", side: s, at: [a.x, a.y], text: SIDE_NAME[s] + " " + a.label + " lands a garrison on " + isl.name + " (-" + UNITS.garrison.cost + " supply)."});
    });
    /* runway repairs: paid now, open at the end of the next turn */
    bases.forEach(function (b) { if (b.runway === "cratered" && b.repair && st.turn >= b.repair) { b.runway = "open"; b.repair = 0; log({k: "repair", side: s, at: [b.x, b.y], text: b.name + " runway repaired."}); } });
    O[s].repair.forEach(function (bid) {
      var b = st.bases[bid];
      if (b.runway !== "cratered" || b.repair) return;
      if (st.supply[s] < 2) { log({k: "info", side: s, text: SIDE_NAME[s] + " couldn't pay 2 supply to repair " + b.name + "."}); return; }
      st.supply[s] -= 2; b.repair = st.turn + 1;
      log({k: "repair", side: s, at: [b.x, b.y], text: SIDE_NAME[s] + " starts repairing " + b.name + " (-2 supply, open at the end of next turn)."});
    });
  });

  /* 8. Islands, points and income */
  SC.islands.forEach(function (isl) {
    var on = {};
    SIDES.forEach(function (s) { on[s] = living(st, s).some(function (g) { return g.type === "garrison" && islandAt(g.x, g.y) === isl; }); });
    var holder = null;
    SIDES.forEach(function (s) {
      var them = OTHER[s];
      var threatened = living(st, them).some(function (f) {
        return shootsAir(f) && isl.cells.some(function (c) { return dist(c[0], c[1], f.x, f.y) <= 1; });
      });
      if (on[s] && !on[them] && !threatened) holder = s;
    });
    st.islands[isl.id].holder = holder;
    if (holder) { st.vp[holder] += 1; log({k: "vp", side: holder, vp: 1, text: SIDE_NAME[holder] + " holds " + isl.name + ": +1 VP."}); }
  });
  SIDES.forEach(function (s) {
    var them = OTHER[s];
    Object.keys(st.bases).forEach(function (k) {
      var b = st.bases[k];
      if (b.side === them && b.kind === "main" && b.runway === "cratered") { st.vp[s] += 2; log({k: "vp", side: s, vp: 2, text: b.name + " is out of action: " + SIDE_NAME[s] + " +2 VP."}); }
    });
  });
  SIDES.forEach(function (s) {
    var inc = 0, parts = [];
    Object.keys(st.bases).forEach(function (k) {
      var b = st.bases[k]; if (b.side !== s) return;
      if (b.kind === "main") { inc += SC.income.main; }
      else if (b.runway === "open") { inc += SC.income.forward; }
    });
    SC.islands.forEach(function (isl) {
      if (st.islands[isl.id].holder === s) { inc += SC.income.island + (isl.income || 0); parts.push(isl.name); }
    });
    st.supply[s] += inc;
    log({k: "income", side: s, quiet: true, text: SIDE_NAME[s] + " income +" + inc + " supply" + (parts.length ? " (holds " + parts.join(", ") + ")" : "") + "."});
  });

  /* 9. Remember what each side saw; next turn or the end */
  SIDES.forEach(function (s) { remember(st, s, vis[s]); });
  st.history.push({turn: st.turn, orders: O, errors: errors, events: ev});
  if (st.turn >= st.turns) {
    SC.islands.forEach(function (isl) {
      var h = st.islands[isl.id].holder;
      if (h) { st.vp[h] += 5; log({k: "vp", side: h, vp: 5, text: SIDE_NAME[h] + " holds " + isl.name + " at the end: +5 VP."}); }
    });
    st.over = true;
    st.winner = st.vp.usa === st.vp.china ? "draw" : (st.vp.usa > st.vp.china ? "usa" : "china");
    log({k: "end", text: "Game over: " + (st.winner === "draw" ? "a draw" : SIDE_NAME[st.winner] + " wins") + ", " + st.vp.usa + " to " + st.vp.china + "."});
  } else {
    st.turn++;
  }
  return {state: st, events: ev, errors: errors};
}

/* ---------- one side's picture of the game (all a seat is ever sent from week 2 on) ---------- */
function view(st, side) {
  var vis = visibility(st, side, null), them = OTHER[side];
  return {
    turn: st.turn, turns: st.turns, over: st.over, winner: st.winner, side: side,
    supply: st.supply[side], vp: clone(st.vp), roe: clone(st.roe), shipping: clone(st.shipping),
    satTurn: satTurn(st, side),
    units: living(st, side).map(clone),
    enemies: living(st, them).filter(function (u) { return vis.units[u.id]; })
      .map(function (u) { return {id: u.id, type: u.type, side: u.side, label: u.label, x: u.x, y: u.y, hp: u.hp, parked: !!u.parked, mode: u.mode}; }),
    ghosts: Object.keys(st.known[side]).filter(function (id) { return !vis.units[id]; })
      .map(function (id) { var g = st.known[side][id]; return {id: id, type: g.type, label: g.label, x: g.x, y: g.y, turn: g.turn}; }),
    cells: vis.cells,
    bases: Object.keys(st.bases).map(function (k) {
      var b = st.bases[k], seen = b.side === side || vis.cells[key(b.x, b.y)];
      return {id: b.id, side: b.side, kind: b.kind, name: b.name, x: b.x, y: b.y, posture: b.side === side ? b.posture : null,
        runway: seen ? b.runway : "unknown", stock: b.side === side ? b.stock : null, repair: b.side === side ? b.repair : 0};
    }),
    islands: clone(st.islands)
  };
}

/* Where an aircraft would end its turn, against its reach: {near, reach, ok}. Tankers aren't counted. */
function fuelCheck(st, u, at) {
  var d = def(u); if (!isAir(u) || !d.reach) return null;
  var b = baseAt(st, at[0], at[1]);
  if (b && b.side === u.side) return {near: 0, reach: d.reach, ok: true, landing: true};
  var near = 99; for (var k in st.bases) { var q = st.bases[k]; if (q.side === u.side) near = Math.min(near, dist(at[0], at[1], q.x, q.y)); }
  return {near: near, reach: d.reach, ok: near <= d.reach};
}

/* ---------- seats (week 2): who may order what ---------- */
/* The six seats, the same titles on both sides (Captain Russell, 12 Dec 2026). */
var SEATS = [
  {id: "JFACC", name: "JFACC", long: "Joint Force Air Component Commander", team: ["mainEffort"]},
  {id: "A2", name: "A2 / ISR", long: "Intelligence, surveillance and reconnaissance", team: []},
  {id: "A3", name: "A3 / Combat Ops", long: "Combat operations", team: []},
  {id: "DIRMOBFOR", name: "DIRMOBFOR", long: "Director of Mobility Forces", team: []},
  {id: "A4/A7", name: "A4/A7 / Logistics and Mission Support", long: "Logistics, installations and base defense", team: ["posture", "repair"]},
  {id: "A6", name: "A6 / Cyber and Space", long: "Communications, cyber and space", team: ["cyber", "sat"]}
];
function seatOfType(type) { var d = UNITS[type]; return d ? d.seat : null; }
/* A seat orders the units of its own seat; garrisons, satellites and cyber teams take no unit orders. */
function seatOrders(seat, u) { var d = UNITS[u.type]; return d && d.seat === seat && d.kind !== "space" && d.kind !== "cyber" && u.type !== "garrison"; }
function seatTeam(seat) { for (var i = 0; i < SEATS.length; i++) if (SEATS[i].id === seat) return SEATS[i].team; return []; }

/* Which of a turn's events a side would know about: its own actions, anything done to its units or
   bases, cyber effects (jamming is noticed), and the end of the game. */
function eventsFor(st, events, side) {
  return events.filter(function (e) {
    if (e.k === "end" || e.k === "cyber") return true;
    if (e.side === side) return true;
    if (e.target) { var t = unitById(st, e.target); if (t && t.side === side) return true; }
    if (e.k === "crater" && e.at) { var b = baseAt(st, e.at[0], e.at[1]); if (b && b.side === side) return true; }
    if (e.k === "kill" && e.unit) { var u = unitById(st, e.unit); if (u && u.side === side) return true; }
    if (e.k === "intercept" || e.k === "salvo") { return e.at && visibility(st, side, null).cells[key(e.at[0], e.at[1])]; }
    return false;
  });
}

/* A stand-in game state built from one side's view, so a seat's screen can check moves and orders
   with the same rules as the host (the host checks everything again when the turn resolves). */
function stateFromView(v) {
  var bases = {};
  v.bases.forEach(function (b) { bases[b.id] = {id: b.id, side: b.side, kind: b.kind, name: b.name, x: b.x, y: b.y,
    runway: b.runway === "unknown" ? "open" : b.runway, posture: b.posture || "ready", stock: b.stock || 0, repair: b.repair || 0}; });
  return {turn: v.turn, turns: v.turns, over: v.over, roe: v.roe, shipping: v.shipping, bases: bases, islands: v.islands,
    units: v.units.concat(v.enemies.map(function (e) { var c = clone(e); c.alive = true; return c; })),
    supply: {usa: v.side === "usa" ? v.supply : 0, china: v.side === "china" ? v.supply : 0}, vp: v.vp, known: {usa: {}, china: {}}};
}

var Engine = {
  SIDES: SIDES, OTHER: OTHER, SIDE_NAME: SIDE_NAME, UNITS: UNITS, SCENARIO: SC,
  newGame: newGame, resolve: resolve, validate: validate, view: view, visibility: visibility,
  odds: odds, pctFor: pctFor, moveCells: moveCells, moveAllowance: moveAllowance,
  dist: dist, sectorOf: sectorOf, sectors: sectors, unitById: unitById, baseAt: baseAt, islandAt: islandAt,
  fuelCheck: fuelCheck, SEATS: SEATS, seatOfType: seatOfType, seatOrders: seatOrders, seatTeam: seatTeam, eventsFor: eventsFor, stateFromView: stateFromView, satTurn: satTurn, shootsAir: shootsAir, airborne: airborne, enemyBaseCell: enemyBaseCell, friendlyLand: friendlyLand
};
root.SFEngine = Engine;
if (typeof module !== "undefined" && module.exports) module.exports = Engine;
})(typeof window !== "undefined" ? window : globalThis);
