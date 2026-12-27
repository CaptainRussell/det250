/* Storm Front (Storm HQ, Det 250): random maps (Captain Russell, 19 Dec 2026).
   Every match can play on a new map made from one seed: a layout (the two sides east and west, north and
   south, or on a diagonal), 2 to 4 islands, a home coast for each side drawn on its own (never mirrored), ground
   (high ground, jungle, cities), island bonuses dealt at random and names from large pools. A loose fairness
   check rerolls only a map that badly favors one side; a small edge is allowed on purpose (Captain Russell:
   "you got to adapt to the map"). North / south maps get thinner home lands, so the sea between the two sides
   stays about as wide as on a landscape east / west map (Captain Russell, 19 Dec 2026).
   SFMap.generate(spec) returns a scenario shaped like SF_DATA.SCENARIO; the same spec always gives the same map,
   so the host, every seat, the packet and a saved match file all draw it the same way. Pure, no page code. */
(function (root) {
"use strict";

var SF = root.SF_DATA || (typeof require === "function" ? require("./data.js") : null);
var ISLAND_MIN = 3;    /* the fewest cells an island may have */
var W = 16, H = 14;   /* the same board size as SF_DATA.SCENARIO */
var HEX_H = 2 / Math.sqrt(3), ROW_H = 1.5 / Math.sqrt(3);
var LAYOUTS = ["ew", "ns", "nesw", "nwse"];
var LAYOUT_NAME = {ew: "East / West", ns: "North / South", nesw: "Northeast / Southwest", nwse: "Northwest / Southeast"};

/* ---------- names (made up, so no real place is named) ---------- */
var ISLAND_NAMES = ["Banoka", "Selang", "Tavu", "Marau", "Kelita", "Orun", "Pahala", "Sumang", "Ruvan", "Teluk", "Amaro", "Kirani",
  "Halun", "Nesa", "Paloma", "Vanu", "Iberu", "Koromi", "Lusan", "Matuk", "Rangi", "Sorel", "Tamar", "Ulani", "Wakaya", "Yeral",
  "Batari", "Doran", "Eskel", "Faro", "Gilan", "Hasu", "Inara", "Jorra", "Kesu", "Lahan", "Moana", "Nauro", "Opaki", "Pereg",
  "Quilan", "Rasso", "Sabu", "Tonga Rai", "Umbra", "Velas", "Wairu", "Xelan", "Yamba", "Zarit", "Akari", "Belun", "Caldra",
  "Delmar", "Enova", "Fenua", "Garo", "Hollin", "Ilua", "Juno", "Kaimu", "Loa", "Mirada", "Nalu", "Oseri", "Pukao", "Ravu",
  "Sinta", "Tirau", "Usaki", "Varo", "Wema", "Yolan", "Zephra", "Arun", "Bilang", "Corva", "Dunai", "Eru", "Fala", "Gemu"];
var ISLAND_KIND = ["Island", "Island", "Atoll", "Isle", "Key"];
var CITY = {
  china: ["Lianshan", "Haixing", "Qingmu", "Baoshan", "Longtan", "Jinhai", "Ruiyang", "Songpu", "Xialin", "Taiwu", "Fengcheng", "Yuhe",
    "Mingzhou", "Pinghai", "Shuilan", "Dongqiao", "Huaxi", "Kangle", "Nanmen", "Wuling"],
  usa: ["Port Halden", "Fairhaven", "Bridgewater", "Corbin Bay", "Eastfield", "Granton", "Harlow", "Kingsport", "Lakemont", "Marston",
    "Newbury", "Oakridge", "Port Ellis", "Redmond Cove", "Stanwick", "Thornbury", "Westlake", "Whitby Point", "Ashford", "Carver Bay"]
};
var SEA = ["Halvara Sea", "Marau Sea", "Kelita Sea", "Selang Sea", "Orun Sea", "Pahala Sea", "Tavu Sea", "Vanu Sea", "Iberu Sea", "Sorel Sea"];
var BONUS_NOTE = {
  radar: "Radar site: the holder sees every unit within 3 cells of it, stealth aircraft included.",
  port: "Deep-water port: 2 extra supply a day on top of the 1 every island gives.",
  fuel: "Fuel depot: an Outpost here also rearms bombers, 1 salvo a day.",
  none: "No extra bonus: +1 supply a day to the holder, like every island."
};

/* ---------- small helpers ---------- */
function hash(str) { var h = 2166136261 >>> 0; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) {
  var a = hash(String(seed));
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pick(list, r) { return list[Math.floor(r() * list.length)]; }
function shuffle(list, r) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function key(x, y) { return x + "," + y; }
function cube(x, y) { var q = x - (y - (y & 1)) / 2; return [q, y, -q - y]; }
function dist(ax, ay, bx, by) { var a = cube(ax, ay), b = cube(bx, by); return (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])) / 2; }
function mid(x, y) { return [x + ((y & 1) ? .5 : 0) + .5, y * ROW_H + HEX_H / 2]; }
function nbrs(x, y) { var o = y & 1; return [[x + o, y - 1], [x + 1, y], [x + o, y + 1], [x - 1 + o, y + 1], [x - 1, y], [x - 1 + o, y - 1]]; }
function pts(x, y) {
  var m = mid(x, y), h = HEX_H / 2, q = HEX_H / 4;
  return [[m[0], m[1] - h], [m[0] + .5, m[1] - q], [m[0] + .5, m[1] + q], [m[0], m[1] + h], [m[0] - .5, m[1] + q], [m[0] - .5, m[1] - q]];
}
function inBoard(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
function f3(v) { return Math.round(v * 1000) / 1000; }
var MW = W + .5, MH = (H - 1) * ROW_H + HEX_H, CX = MW / 2, CY = MH / 2;

/* A smooth 1D noise along a coast: knots every `step` units, eased between, plus a finer wiggle. */
function noise1(r, amp, step) {
  var k = [], k2 = [];
  for (var i = 0; i < 40; i++) { k.push(r() * 2 - 1); k2.push(r() * 2 - 1); }
  var at = function (arr, t, s) { var u = t / s + 20, i = Math.floor(u), f = u - i, e = (1 - Math.cos(f * Math.PI)) / 2; return arr[i] * (1 - e) + arr[i + 1] * e; };
  return function (t) { return amp * at(k, t, step) + amp * .35 * at(k2, t, step * .45); };
}

/* Which direction each side's home sits in, as a unit vector from the map's centre. */
function anchors(layout, flip) {
  var d = Math.hypot(MW, MH), a;
  if (layout === "ns") a = [[0, -1], [0, 1]];
  else if (layout === "nesw") a = [[MW / d, -MH / d], [-MW / d, MH / d]];
  else if (layout === "nwse") a = [[-MW / d, -MH / d], [MW / d, MH / d]];
  else a = [[1, 0], [-1, 0]];
  return flip ? {usa: a[1], china: a[0]} : {usa: a[0], china: a[1]};
}
/* how deep each layout's home land runs in from its edge (map units): north / south is thinner on purpose */
var DEPTH = {ew: [2.55, .8], ns: [1.7, .5], nesw: [4.6, 1.0], nwse: [4.6, 1.0]};

/* ---------- one attempt at a map ---------- */
function attempt(spec, tryNo) {
  var r = rng(spec.seed + ":" + tryNo), layout = spec.layout, n = spec.n;
  var A = anchors(layout, !!spec.flip), owner = {}, home = {usa: [], china: []};
  ["usa", "china"].forEach(function (s) {
    var a = A[s], perp = [-a[1], a[0]], D = DEPTH[layout], nz = noise1(r, D[1], 1.7 + r() * .6);
    var R = Math.abs(a[0]) * CX + Math.abs(a[1]) * CY;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var m = mid(x, y), px = m[0] - CX, py = m[1] - CY, sp = px * a[0] + py * a[1], tp = px * perp[0] + py * perp[1];
      var depth = Math.max(layout === "ns" ? .75 : 1.1, D[0] + nz(tp));
      if (sp > R - depth && !owner[key(x, y)]) { owner[key(x, y)] = s; home[s].push([x, y]); }
    }
  });
  /* keep each home land in one piece: a stray cell cut off by the noise goes back to sea */
  ["usa", "china"].forEach(function (s) {
    var seen = {}, best = [];
    home[s].forEach(function (c0) {
      if (seen[key(c0[0], c0[1])]) return;
      var comp = [], stack = [c0]; seen[key(c0[0], c0[1])] = 1;
      while (stack.length) { var c = stack.pop(); comp.push(c);
        nbrs(c[0], c[1]).forEach(function (q) { var k = key(q[0], q[1]); if (inBoard(q[0], q[1]) && owner[k] === s && !seen[k]) { seen[k] = 1; stack.push(q); } }); }
      if (comp.length > best.length) best = comp;
    });
    var keep = {}; best.forEach(function (c) { keep[key(c[0], c[1])] = 1; });
    home[s].forEach(function (c) { if (!keep[key(c[0], c[1])]) delete owner[key(c[0], c[1])]; });
    home[s] = best;
  });
  if (home.usa.length < 8 || home.china.length < 8) return null;
  var sideOf = function (x, y) { return owner[key(x, y)] || null; };
  var landNear = function (x, y) { var b = 99; ["usa", "china"].forEach(function (s) { home[s].forEach(function (c) { b = Math.min(b, dist(x, y, c[0], c[1])); }); }); return b; };
  var seaNext = function (x, y) { return nbrs(x, y).some(function (q) { return inBoard(q[0], q[1]) && !owner[key(q[0], q[1])]; }); };

  /* sites: the Main Base at the middle of the side's front, set back from the water when it can be; the two
     outposts out toward each end of the coast */
  var bases = [], taken = [], spots = {};
  var span = function (s, c) { var a = A[s], m = mid(c[0], c[1]); return (m[0] - CX) * -a[1] + (m[1] - CY) * a[0]; };
  ["usa", "china"].forEach(function (s) {
    if (!bases) return;
    var cells = home[s], ts = cells.map(function (c) { return span(s, c); }), lo = Math.min.apply(null, ts), hi = Math.max.apply(null, ts);
    var place = function (target, wantCoast, avoid) {
      var best = null, bs = 1e9;
      cells.forEach(function (c, i) {
        if (avoid.some(function (p) { return dist(p[0], p[1], c[0], c[1]) < 3; })) return;
        var sc = Math.abs(ts[i] - target) + (wantCoast ? (seaNext(c[0], c[1]) ? 0 : 1.2) : (seaNext(c[0], c[1]) ? .9 : 0)) + r() * .3;
        if (sc < bs) { bs = sc; best = c; }
      });
      return best;
    };
    var midT = (lo + hi) / 2, M = place(midT, false, []), mine = [M];
    var o1 = M && place(lo + (hi - lo) * .16, true, mine); if (o1) mine.push(o1);
    var o2 = o1 && place(hi - (hi - lo) * .16, true, mine);
    if (!M || !o1 || !o2) { bases = null; return; }
    var pre = s === "usa" ? "usa-" : "cn-", nm = s === "usa" ? "USA" : "China";
    /* Outpost 1 is the one further north (or west on a north / south map) */
    var flipO = layout === "ns" ? o1[0] > o2[0] : o1[1] > o2[1]; if (flipO) { var t = o1; o1 = o2; o2 = t; }
    bases.push({id: pre + "main", side: s, kind: "main", name: nm + " Main Base", x: M[0], y: M[1]});
    spots[s] = [o1, o2];   /* good Outpost sites, for the computer staff (a side starts with its Main Base only) */
    taken.push(M, o1, o2);
  });
  if (!bases) return null;
  var mainOf = function (s) { return bases.filter(function (b) { return b.side === s && b.kind === "main"; })[0]; };

  /* islands: one in each slice across the gap between the two coasts, in the contested middle */
  var axis = [A.usa[0] - A.china[0], A.usa[1] - A.china[1]], al = Math.hypot(axis[0], axis[1]); axis = [axis[0] / al, axis[1] / al];
  var perp = [-axis[1], axis[0]], cand = [];
  for (var y = 1; y < H - 1; y++) for (var x = 1; x < W - 1; x++) {
    if (owner[key(x, y)] || landNear(x, y) < 3) continue;
    var m = mid(x, y), px = m[0] - CX, py = m[1] - CY;
    cand.push({c: [x, y], s: px * axis[0] + py * axis[1], t: px * perp[0] + py * perp[1]});
  }
  if (cand.length < n * 3) return null;
  var tLo = Math.min.apply(null, cand.map(function (q) { return q.t; })), tHi = Math.max.apply(null, cand.map(function (q) { return q.t; }));
  var sLim = Math.max.apply(null, cand.map(function (q) { return Math.abs(q.s); }));
  var centres = [];
  for (var b = 0; b < n; b++) {
    var a0 = tLo + (tHi - tLo) * b / n, a1 = tLo + (tHi - tLo) * (b + 1) / n;
    var pool = cand.filter(function (q) { return q.t >= a0 - .2 && q.t <= a1 + .2 && Math.abs(q.s) <= sLim * .62 &&
      centres.every(function (c) { return dist(c[0], c[1], q.c[0], q.c[1]) >= (n >= 4 ? 3 : 4) &&
        /* names sit above each island: two islands side by side need room for both names */
        (Math.abs(c[1] - q.c[1]) > 2 || Math.abs(c[0] - q.c[0]) >= 6); }); });
    if (!pool.length) return null;
    centres.push(pick(pool, r).c);
  }
  var bonus = shuffle(n >= 4 ? ["port", "radar", "fuel", "none"] : ["port", "radar", "fuel"], r).slice(0, n);
  var names = shuffle(ISLAND_NAMES, r), islands = [], used = {}, small = false;
  centres.forEach(function (c, i) {
    /* 3 to 6 cells (Captain Russell, 27 Dec 2026), grown one at a time from the cells around it; a cell that touches more
       of the island is likelier, so it stays an island and not a long chain */
    var size = 3 + Math.floor(r() * 4), cells = [c]; used[key(c[0], c[1])] = 1;
    while (cells.length < size) {
      var edge = [];
      cells.forEach(function (from) { nbrs(from[0], from[1]).forEach(function (q) {
        if (!inBoard(q[0], q[1]) || q[0] < 1 || q[0] > W - 2 || q[1] < 1 || q[1] > H - 2 || used[key(q[0], q[1])] || owner[key(q[0], q[1])] || landNear(q[0], q[1]) < 2) return;
        if (islands.concat({cells: centres.slice(i + 1)}).some(function (o) { return o.cells.some(function (z) { return dist(z[0], z[1], q[0], q[1]) < 2; }); })) return;
        edge.push(q); }); });
      if (!edge.length) break;
      var q = pick(edge, r); cells.push(q); used[key(q[0], q[1])] = 1;
    }
    if (cells.length < ISLAND_MIN) small = true;
    /* bonuses are dealt again at random each game (engine dealPerks), so a name never promises one: no "Port X" */
    var base = names[i], kind = pick(ISLAND_KIND, r);
    var isl = {id: "i" + (i + 1), name: kind ? base + " " + kind : "Port " + base, short: base, bonus: bonus[i] === "none" ? null : bonus[i], cells: cells, note: BONUS_NOTE[bonus[i]]};
    if (bonus[i] === "port") isl.income = 2;
    if (kind === "Atoll") isl.atoll = true;
    islands.push(isl);
  });
  if (small) return null;
  /* list them in reading order along the gap, so names and slices read the same way on every screen */

  /* ground: cities on each coast and in the port, high ground inland, jungle on the bigger islands */
  var isBase = function (c) { return taken.some(function (q) { return q[0] === c[0] && q[1] === c[1]; }); };
  var cityNames = {usa: shuffle(CITY.usa, r), china: shuffle(CITY.china, r)}, tiles = {hills: [], city: [], jungle: []}, busy = {};
  taken.forEach(function (q) { busy[key(q[0], q[1])] = 1; });
  ["usa", "china"].forEach(function (s) {
    var coastC = shuffle(home[s].filter(function (c) { return seaNext(c[0], c[1]) && !isBase(c) && taken.every(function (q) { return dist(q[0], q[1], c[0], c[1]) >= 2; }); }), r);
    var nCity = home[s].length >= 34 ? 2 : 1, ci = 0;
    coastC.forEach(function (c) { if (ci >= nCity || busy[key(c[0], c[1])]) return;
      if (tiles.city.some(function (q) { return dist(q[0], q[1], c[0], c[1]) < 3; })) return;
      tiles.city.push([c[0], c[1], cityNames[s][ci]]); busy[key(c[0], c[1])] = 1; ci++; });
    var inland = shuffle(home[s].filter(function (c) { return !busy[key(c[0], c[1])]; }), r), nh = 2 + (r() < .5 ? 1 : 0), hi = 0;
    inland.forEach(function (c) { if (hi >= nh) return; if (tiles.hills.some(function (q) { return dist(q[0], q[1], c[0], c[1]) < 2; })) return;
      tiles.hills.push([c[0], c[1]]); busy[key(c[0], c[1])] = 1; hi++; });
  });
  islands.forEach(function (isl) {
    var cs = shuffle(isl.cells, r);
    if (isl.bonus === "port") { tiles.city.push([cs[0][0], cs[0][1], isl.short + " town"]); busy[key(cs[0][0], cs[0][1])] = 1; }
    if (isl.cells.length >= 3 || r() < .3) { var j = cs.filter(function (c) { return !busy[key(c[0], c[1])]; })[0]; if (j && isl.cells.length >= 2) tiles.jungle.push([j[0], j[1]]); }
  });

  /* the fairness check (loose on purpose) */
  var mu = mainOf("usa"), mc = mainOf("china"), dU = [], dC = [];
  islands.forEach(function (isl) {
    dU.push(Math.min.apply(null, isl.cells.map(function (c) { return dist(mu.x, mu.y, c[0], c[1]); })));
    dC.push(Math.min.apply(null, isl.cells.map(function (c) { return dist(mc.x, mc.y, c[0], c[1]); })));
  });
  var sumU = dU.reduce(function (a, b) { return a + b; }, 0), sumC = dC.reduce(function (a, b) { return a + b; }, 0);
  var fair = {usa: dU, china: dC, gap: sumU - sumC, land: {usa: home.usa.length, china: home.china.length}};
  if (dU.concat(dC).some(function (d) { return d < 3 || d > 12; })) return null;
  if (Math.abs(sumU - sumC) > n + 1) return null;
  var closerU = dU.filter(function (d, i) { return d + 2 <= dC[i]; }).length, closerC = dC.filter(function (d, i) { return d + 2 <= dU[i]; }).length;
  if (closerU === n || closerC === n) return null;
  var ratio = home.usa.length / home.china.length; if (ratio < .7 || ratio > 1.43) return null;

  return {owner: owner, home: home, bases: bases, spots: spots, islands: islands, tiles: tiles, fair: fair, r: r, A: A, sea: pick(SEA, r)};
}

/* ---------- drawing: smooth coastlines traced around the hexes ---------- */
/* The edges of a set of hexes that face outside it, chained into closed loops (map units). */
function loops(cells) {
  /* hex corners sit on a fixed lattice (x in halves, y in quarters of a hex height), so key them exactly */
  var inSet = {}, edges = {}, vk = function (p) { return Math.round(p[0] * 2) + "," + Math.round(p[1] / (HEX_H / 4)); };
  cells.forEach(function (c) { inSet[key(c[0], c[1])] = 1; });
  cells.forEach(function (c) {
    var P = pts(c[0], c[1]), N = nbrs(c[0], c[1]);
    for (var i = 0; i < 6; i++) if (!inSet[key(N[i][0], N[i][1])]) edges[vk(P[i])] = {a: P[i], b: P[(i + 1) % 6]};
  });
  var out = [], seen = {};
  Object.keys(edges).forEach(function (k0) {
    if (seen[k0]) return;
    var loop = [], k = k0, guard = 0;
    while (edges[k] && !seen[k] && guard++ < 5000) { seen[k] = 1; loop.push(edges[k].a); k = vk(edges[k].b); }
    if (loop.length > 2) out.push(loop);
  });
  return out;
}
function chaikin(p, times) {
  for (var t = 0; t < times; t++) {
    var q = [], n = p.length;
    for (var i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
    p = q;
  }
  return p;
}
function outline(cells, r, amp) {
  return loops(cells).map(function (L) {
    var j = L.map(function (p) { return [p[0] + (r() - .5) * amp, p[1] + (r() - .5) * amp]; });
    return chaikin(j, 2).map(function (p) { return [f3(p[0]), f3(p[1])]; });
  });
}
function terrainFor(g) {
  var r = g.r, land = [];
  /* a home land runs off the map: pad it past the edges so its outline closes out of sight */
  ["china", "usa"].forEach(function (s) {
    var cells = [];
    for (var y = -3; y < H + 3; y++) for (var x = -3; x < W + 3; x++) {
      var cx = Math.max(0, Math.min(W - 1, x)), cy = Math.max(0, Math.min(H - 1, y));
      if (g.owner[key(cx, cy)] === s) cells.push([x, y]);
    }
    outline(cells, r, .1).forEach(function (p) { land.push({id: s, hex: true, pts: p}); });
  });
  g.islands.forEach(function (i) { outline(i.cells, r, .12).forEach(function (p) { land.push({id: i.id, isle: true, hex: true, atoll: !!i.atoll, pts: p}); }); });
  /* one river on each bigger home land: from the map edge down to the coast */
  var rivers = [];
  ["china", "usa"].forEach(function (s) {
    var H0 = g.home[s]; if (H0.length < 20) return;
    var edge = H0.filter(function (c) { return (c[0] === 0 || c[1] === 0 || c[0] === W - 1 || c[1] === H - 1) &&
      !g.bases.some(function (b) { return b.x === c[0] && b.y === c[1]; }) && !g.tiles.city.some(function (q) { return q[0] === c[0] && q[1] === c[1]; }); });
    if (!edge.length) return;
    var seaD = function (x, y) { var b = 99; for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) if (!g.owner[key(xx, yy)]) b = Math.min(b, dist(x, y, xx, yy)); return b; };
    var c = pick(edge, r), path = [c], guard = 0;
    while (seaD(c[0], c[1]) > 1 && guard++ < 20) {
      var nx = nbrs(c[0], c[1]).filter(function (q) { return g.owner[key(q[0], q[1])] === s; })
        .sort(function (p, q) { return seaD(p[0], p[1]) - seaD(q[0], q[1]) + (r() - .5) * .6; })[0];
      if (!nx) break; c = nx; path.push(c);
    }
    var sea = nbrs(c[0], c[1]).filter(function (q) { return inBoard(q[0], q[1]) && !g.owner[key(q[0], q[1])]; })[0];
    if (path.length < 2 || !sea) return;
    var P = path.map(function (q) { var m = mid(q[0], q[1]); return [f3(m[0] + (r() - .5) * .3), f3(m[1] + (r() - .5) * .25)]; });
    var a = mid(path[0][0], path[0][1]), o = mid(c[0], c[1]), z = mid(sea[0], sea[1]);
    P.unshift([f3(a[0] + (a[0] - CX) * .12), f3(a[1] + (a[1] - CY) * .12)]);
    P.push([f3((o[0] + z[0]) / 2), f3((o[1] + z[1]) / 2)]);
    rivers.push(P);
  });
  /* the compass rose sits in open water near a corner */
  var corners = [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2]], rose = null;
  corners.forEach(function (c) {
    if (rose) return;
    var ok = !g.owner[key(c[0], c[1])] && nbrs(c[0], c[1]).every(function (q) { return !g.owner[key(q[0], q[1])]; }) &&
      g.islands.every(function (i) { return i.cells.every(function (z) { return dist(z[0], z[1], c[0], c[1]) >= 2; }); });
    if (ok) rose = mid(c[0], c[1]);
  });
  return {hex: true, land: land, rivers: rivers, roads: [], shoals: [], labels: [], rose: rose};
}

/* ---------- the public part ---------- */
/* Fill in a spec's open choices from its seed: {seed, layout?, n?} -> {seed, layout, n, flip}. */
function resolveSpec(spec) {
  spec = spec || {};
  var seed = spec.seed != null ? String(spec.seed) : String(Date.now()), r = rng(seed + ":spec");
  var layout = LAYOUTS.indexOf(spec.layout) >= 0 ? spec.layout : pick(LAYOUTS, r);
  var n = [2, 3, 4].indexOf(+spec.n) >= 0 ? +spec.n : 2 + Math.floor(r() * 3);
  var flip = spec.flip != null ? !!spec.flip : r() < .5;
  return {seed: seed, layout: layout, n: n, flip: flip};
}
var CACHE = {};
function specKey(spec) { return spec ? [spec.seed, spec.layout, spec.n, spec.flip ? 1 : 0].join("|") : "classic"; }
function generate(spec) {
  spec = resolveSpec(spec);
  var k = specKey(spec); if (CACHE[k]) return CACHE[k];
  var g = null, tries = 0;
  for (; tries < 400 && !g; tries++) g = attempt(spec, tries);
  if (!g) return null;
  var base = clone(SF.SCENARIO), coast = {usa: [], china: []};
  ["usa", "china"].forEach(function (s) { g.home[s].forEach(function (c) { coast[s].push([c[0], c[1], c[0], c[1]]); }); });
  var sc = base;
  sc.id = "random-" + k; sc.name = "Random map"; sc.random = true; sc.spec = spec; sc.tries = tries;
  sc.layout = spec.layout; sc.layoutName = LAYOUT_NAME[spec.layout]; sc.seaName = g.sea; sc.fair = g.fair;
  sc.bases = g.bases; sc.spots = g.spots; sc.coast = coast; sc.islands = g.islands; sc.tiles = g.tiles;
  /* each side's aircraft face the other side on the map tokens */
  var mu = g.bases.filter(function (b) { return b.id === "usa-main"; })[0], mc = g.bases.filter(function (b) { return b.id === "cn-main"; })[0];
  sc.face = {usa: mc.x < mu.x ? -1 : 1, china: mu.x < mc.x ? -1 : 1};
  sc.terrain = terrainFor(g);
  return (CACHE[k] = sc);
}
/* The name list a sentence uses: "A, B and C". */
function islandList(sc) {
  var a = (sc || SF.SCENARIO).islands.map(function (i) { return i.name; });
  return a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
}

var SFMap = {generate: generate, resolveSpec: resolveSpec, specKey: specKey, islandList: islandList, LAYOUTS: LAYOUTS, LAYOUT_NAME: LAYOUT_NAME,
  ISLAND_NAMES: ISLAND_NAMES, loops: loops};
root.SFMap = SFMap;
if (typeof module !== "undefined" && module.exports) module.exports = SFMap;
})(typeof window !== "undefined" ? window : globalThis);
