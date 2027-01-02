/* Storm Front: planning and the debrief. The A5/A9 leads COA development (Captain Russell, 18 Dec 2026); since
   23 Dec 2026 (Captain Russell) a COA is what used to be called a scheme of maneuver, the same five plans the staff
   reads the enemy by, and the abilities are perks, picked in their own step.
   SFPlan holds one side's plan:
   The A5/A9 leads the planning; the Perk and the Decision are the JFACC's (Captain Russell, 23 and 28 Dec 2026).
   · Mission analysis and Modernization.
   · Perk: the JFACC picks one perk (SFEngine.PERKS) and locks it in, right after Modernization (Captain Russell,
     25 and 28 Dec 2026).
   · Main Base.
   · Build COAs: the A5/A9 picks three of the five COAs (SFEngine.COAS; SCH here has each one's art and targets), gives
     each a target and recommends one. The island order, the build order and the arrows on the map come from the COA and
     its target (expand).
   · Enemy COAs: the enemy's most likely and most dangerous, from the same five.
   · Decision: one card for each COA and the A5/A9's recommendation. The JFACC locks in one COA; planning is done.
   Only the perk changes play. Nothing typed here is scored (his rule: nothing subjective affects play). Only a field's
   own seat may edit it (21 Dec 2026). The White Cell laptop checks every edit again (applyPatch).
   In the data a COA is {sch: its key in SFEngine.COAS, opt: its target}, for us and for the enemy.
   Loaded after engine.js and ui.js; runs in the browser and in Node. */
(function (root) {
"use strict";
var E = root.SFEngine || (typeof require !== "undefined" ? require("./engine.js") : null);
var SC = E.SCENARIO, NAME = E.SIDE_NAME, U = E.UNITS, BLD = E.BUILDINGS || {};
var SEATS = E.SEATS.map(function (s) { return s.id; });
var SEAT_NAME = {}; E.SEATS.forEach(function (s) { SEAT_NAME[s.id] = s.name; });
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

/* the three stretches of a match, whatever its length */
function phaseOf(day) { return day <= 3 ? 0 : day <= 7 ? 1 : 2; }
var AAR_AREAS = [["plan", "The plan"], ["team", "Teamwork"], ["comms", "Communication"], ["intel", "Use of intel"], ["injects", "Reaction to injects"]];
var NCOA = 3;
var FOCUS_KEYS = E.FOCUS.map(function (f) { return f.k; });
/* ---------- the five COAs and the perks ---------- */
/* The COAs (names, text and risk from SFEngine.COAS), each with its targets. build: the buildings to stand up first.
   art: its own 3D render (23 Dec 2026), never a main effort's photo. None is recommended by the
   game: the A5/A9 picks (Captain Russell, 22 Dec 2026). */
var SCH = {
  hop: {art: "coa-hop.webp", opt: ["First island", [["near", "Nearest first"], ["port", "The port island first"], ["far", "Farthest first"]]],
    build: ["amh", "sqops", "depot"]},
  sweep: {art: "coa-sweep.webp", opt: ["Clear the sky over", [["port", "The port island"], ["near", "The nearest island"], ["far", "The farthest island"]]],
    build: ["sqops", "amh", "depot"]},
  base: {art: "coa-base.webp", opt: ["Hit first", [["gar", "Their Outposts"], ["sam", "Their SAMs"], ["main", "Their Main Base"]]],
    build: ["sqops", "wsa", "isr"]},
  turtle: {art: "coa-turtle.webp", opt: ["Hold", [["home", "Home coast only"], ["near", "Home and the nearest island"]]],
    build: ["adsite", "depot", "isr"]},
  feint: {art: "coa-feint.webp", opt: ["Land on", [["far", "The farthest island"], ["port", "The port island"], ["near", "The nearest island"]]],
    build: ["isr", "amh", "sqops"]}
};
var SCH_KEYS = Object.keys(E.COAS).filter(function (k) { return SCH[k]; });
function schName(k) { return E.COAS[k] ? E.COAS[k].name : "None"; }
/* COAs whose target is an island: every island on the map is a choice, nearest first (Captain Russell, 20 Dec 2026:
   list them all, 4 when there are 4). Kept as "i:<island id>"; the older near / port / far keys still read. */
var ISL_SCH = {hop: 1, sweep: 1, feint: 1};
function islOpt(o) { var id = typeof o === "string" && o.slice(0, 2) === "i:" ? o.slice(2) : null; return id && SC.islands.filter(function (q) { return q.id === id; })[0] || null; }
function optOf(k, o) { var s = SCH[k]; if (!s) return null; var i = ISL_SCH[k] && islOpt(o); if (i) return [o, i.name];
  return s.opt[1].filter(function (q) { return q[0] === o; })[0] || s.opt[1][0]; }
function optsFor(side, B, k) { var s = SCH[k]; if (!s) return [];
  return ISL_SCH[k] ? islByDist(side, B || E.defaultBases(side)).map(function (id) { return ["i:" + id, SC.islands.filter(function (q) { return q.id === id; })[0].name]; }) : s.opt[1]; }

/* The mission objective at the top of planning (Captain Russell, 13 Dec 2026): what every COA is for. */
/* Named from the match's own map (random maps, 19 Dec 2026): its sea and its islands. */
function seaName() { return SC.seaName || "Halvara Sea"; }
function islandsLine() { return root.SFMap ? root.SFMap.islandList(SC) : SC.islands.map(function (i) { return i.name; }).join(", "); }
/* the two ways to win sit on their own lines (Captain Russell, 25 Dec 2026) */
function missionHtml(side) { return esc(MISSION[side] || MISSION.usa).replace(/\n/g, "<br>"); }
var MISSION = {};
["usa", "china"].forEach(function (side) {
  Object.defineProperty(MISSION, side, {enumerable: true, get: function () {
    return side === "usa"
      ? "Restore control of the " + seaName() + " islands. Claim " + islandsLine() + " with Outposts and protect them through day " + SC.turns + ", and keep the US air force in the fight.\nAlternatively, you may destroy the enemy Main Base to instantly win the wargame."
      : "Secure China's claim to the " + seaName() + " islands. Claim " + islandsLine() + " with Outposts and protect them through day " + SC.turns + ", and keep the PLA air force in the fight.\nAlternatively, you may destroy the enemy Main Base to instantly win the wargame.";
  }});
});
/* The islands on Mission analysis (Captain Russell, 27 Dec 2026): a photo card each, what it gives in the detail pane at
   the left, and the one selected or pointed at lights up on the map */
function basePic(side) { return S2() ? S2().img("base-main-" + side + ".webp", "", "") : ""; }
function islPic(i) { return S2() ? S2().islandPic(i) : ""; }
function islandCards(tip) {
  return '<div class="ptiles perks isles">' + SC.islands.map(function (i) { var k = "isl:" + i.id, on = tip === k, d = E.ISL_BONUS[i.bonus];
    return '<button type="button" class="ptile' + (on ? " on" : "") + '" data-act="p-tip" data-tip="' + esc(k) + '" aria-pressed="' + on + '">' + islPic(i) +
      "<b>" + esc(i.name) + (d ? "<small>" + S2().prizeIcon(i) + esc(d.name) + "</small>" : "") + "</b></button>"; }).join("") + "</div>";
}
/* an island's cells as one shape: only the edges no two cells share */
function islEdge(cells) {
  var seen = {}, k = function (p) { return p[0].toFixed(2) + "," + p[1].toFixed(2); };
  cells.forEach(function (c) { var P = E.hexPts(c[0], c[1]); P.forEach(function (a, n) { var b = P[(n + 1) % P.length], id = [k(a), k(b)].sort().join("|"); (seen[id] = seen[id] || []).push([a, b]); }); });
  return Object.keys(seen).filter(function (id) { return seen[id].length === 1; }).map(function (id) { return "M" + seen[id][0].map(function (p) { return (p[0] * MC).toFixed(1) + " " + (p[1] * MC).toFixed(1); }).join("L"); }).join("");
}
function islGlow(tip) {
  return SC.islands.map(function (i) { var k = "isl:" + i.id;
    return '<g class="islhl' + (tip === k ? " on" : "") + '" data-isl="' + esc(k) + '"><path class="f" d="' + i.cells.map(function (c) { return hexPath(c[0], c[1]); }).join("") + '"/><path class="e" d="' + islEdge(i.cells) + '"/></g>'; }).join("");
}
function prize(i, named) { return root.SFUI && root.SFUI.prizeHtml ? root.SFUI.prizeHtml(i, named) : ""; }
function islName(id) { var i = SC.islands.filter(function (q) { return q.id === id; })[0]; return i ? i.name : id; }
function islCell(id) { return SC.islands.filter(function (q) { return q.id === id; })[0].cells[0]; }
function focusName(k) { var f = E.focusOf(k); return f ? f.name : "None"; }
/* The staff picks its Main Base on its own step (Captain Russell, 22 Dec 2026: Outposts are built during the match, so a
   side starts with the Main Base alone). B = {main: [x, y]}; not picked yet, it stands where the scenario puts it. */
var SLOTS = [["main", "Main Base"]];
function basesOf(plan, side) {
  var d = E.defaultBases(side), b = plan && plan.bases || {}, o = {};
  SLOTS.forEach(function (q) { o[q[0]] = b[q[0]] || d[q[0]]; }); return o;
}
function spots(B) { return SLOTS.map(function (q) { return B[q[0]]; }).filter(Boolean); }
/* islands nearest the side's own bases first (as the computer staff orders them) */
function islByDist(side, B) {
  var fields = spots(B || E.defaultBases(side));
  var d = function (i) { return Math.min.apply(null, i.cells.map(function (c) { return Math.min.apply(null, fields.map(function (f) { return E.dist(f[0], f[1], c[0], c[1]); })); })); };
  return SC.islands.slice().sort(function (a, b) { return d(a) - d(b) || (b.income || 0) - (a.income || 0); }).map(function (i) { return i.id; });
}
/* Two good places for an Outpost on the side's own coast, away from its Main Base: the scenario's own sites when they
   still fit, else the home cells farthest from the Main Base. The turtle defense's arrows point at them. */
function outpostSites(side, M) {
  var out = [], ok = function (c) { return E.dist(c[0], c[1], M[0], M[1]) >= 3 && !E.baseSpotOk(side, c[0], c[1], [M].concat(out)); };
  ((SC.spots || {})[side] || []).concat(homeCells(side).slice().sort(function (a, b) { return E.dist(b[0], b[1], M[0], M[1]) - E.dist(a[0], a[1], M[0], M[1]); })).forEach(function (c) { if (out.length < 2 && ok(c)) out.push(c); });
  return out;
}
/* the enemy's home land, whose bases a staff can't see while planning: its middle, and its cell nearest a point */
var HOME = {}, HOME_KEY = null;
function homeCells(side) {
  var mk = E.mapKey ? E.mapKey() : "classic"; if (mk !== HOME_KEY) { HOME = {}; HOME_KEY = mk; }
  if (HOME[side]) return HOME[side];
  var out = []; for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) if (E.homeCell(side, x, y)) out.push([x, y]);
  return (HOME[side] = out);
}
function homeMid(side) { var c = homeCells(side), sx = 0, sy = 0; c.forEach(function (q) { sx += q[0]; sy += q[1]; }); var m = [sx / c.length, sy / c.length];
  return c.slice().sort(function (a, b) { return E.dist(a[0], a[1], Math.round(m[0]), Math.round(m[1])) - E.dist(b[0], b[1], Math.round(m[0]), Math.round(m[1])); })[0]; }
function homeNear(side, p) { return homeCells(side).slice().sort(function (a, b) { return E.dist(a[0], a[1], p[0], p[1]) - E.dist(b[0], b[1], p[0], p[1]); })[0]; }

/* ---------- a COA: one of the five and its target ---------- */
/* expand(side, c) gives everything {sch, opt} means:
   {isl: island ids in order, me: main effort for each phase, build: buildings first, arrows: [[x1, y1, x2, y2]]}. */
/* Which island an option means for this side and bases: the nearest, the port or the farthest. */
function islPick(side, B, k) {
  var io = islOpt(k); if (io) return io.id;
  var d = islByDist(side, B || E.defaultBases(side)), port = ((E.islandByBonus && E.islandByBonus("port")) || {}).id || d[Math.floor(d.length / 2)];
  return k === "port" ? port : k === "far" ? d[d.length - 1] : k === "near" ? d[0] : null;
}
/* An island option's label: the island's real name, where it sits and what holding it gives (Captain Russell,
   20 Dec 2026: the benefits of each island were not apparent from Nearest / Port / Farthest). */
function optIsl(side, B, k) {
  var id = islPick(side, B, k); if (!id) return null;
  var isl = SC.islands.filter(function (q) { return q.id === id; })[0]; if (!isl) return null;
  var d = islByDist(side, B || E.defaultBases(side)), where = [];
  if (id === d[0]) where.push("Nearest"); if (id === d[d.length - 1] && d.length > 1) where.push("Farthest");
  return {name: isl.name, where: where.join(", "), perk: E.islandPerk(isl)};
}
function optText(side, B, sch, o) {
  var p = optOf(sch, o); if (!p) return "";
  var t = optIsl(side, B, p[0]); return t ? t.name : p[1];
}
/* ---------- the enemy's expected COAs (Captain Russell, 20 Dec 2026): more than two text boxes. The A5/A9 picks the
   enemy's most likely and most dangerous COA from the same five, drawn on the map from where the
   enemy's bases probably are: a staff can't see them yet, so their Main Base is an estimate, marked ?. ---------- */
var EW = [["ml", "Most likely enemy COA", "likely"], ["md", "Most dangerous enemy COA", "dangerous"]];
function estBases(en) { return {main: homeMid(en)}; }
function enemyX(side, e) { var en = E.OTHER[side]; return e && SCH[e.sch] ? expand(en, {sch: e.sch, opt: e.opt}, estBases(en)) : null; }
var EOPT = {gar: "Our Outposts", sam: "Our SAMs", main: "Our Main Base", home: "Their home coast only", near: "Home and their nearest island"};
/* seen from our side, their "Strike their base" is a strike on ours */
function eSchName(k) { return k === "base" ? "Strike our base" : schName(k); }
function eOptLabel(side, sch, k) { var en = E.OTHER[side], i = ISL_SCH[sch] && (islOpt(k) || islOpt("i:" + islPick(en, estBases(en), k))); if (i) return i.name; var p = optOf(sch, k); return EOPT[k] || (p ? p[1] : ""); }
function eLine(side, e) { return e && SCH[e.sch] ? eSchName(e.sch) + ": " + eOptLabel(side, e.sch, e.opt) : ""; }
/* the arrows for the map: [{x, w}] */
function enemyArrows(plan, side, w) { return EW.filter(function (q) { return !w || q[0] === w; }).map(function (q) { var x = enemyX(side, plan.intel[q[0]]); return x ? {x: x, w: q[0]} : null; }).filter(Boolean); }
function expand(side, c, B) {
  if (!c) return null;
  B = B || E.defaultBases(side);
  var d = islByDist(side, B), port = ((E.islandByBonus && E.islandByBonus("port")) || {}).id || d[Math.floor(d.length / 2)], o = (optOf(c.sch, c.opt) || [""])[0], en = E.OTHER[side];
  var pick = function (k) { return islPick(side, B, k); };
  var first = function (id) { return [id].concat(d.filter(function (q) { return q !== id; })); };
  if (!SCH[c.sch]) return {isl: d.slice(), me: [], build: [], arrows: []};   /* nothing picked: nothing to draw */
  var isl = d.slice(), arrows = [], at = function (id) { return islCell(id); }, A = function (p, q) { arrows.push([p[0], p[1], q[0], q[1]]); };
  var M = B.main, s = SCH[c.sch];
  /* every arrow starts at the Main Base, where the air assets start (Captain Russell, 19 Dec 2026) */
  if (c.sch === "hop") { isl = first(pick(o)); isl.forEach(function (id) { A(M, at(id)); }); }
  else if (c.sch === "sweep") { var t = pick(o); isl = first(t); A(M, at(t)); A(M, at(isl[1])); }
  else if (c.sch === "base") {
    /* their bases are hidden while planning, so the arrows point at their coast, marked ? (Captain Russell, 19 Dec 2026) */
    var theirs = islByDist(en)[0], q = function (p) { arrows.push([M[0], M[1], p[0], p[1], 1]); };
    if (o === "gar") { A(M, at(theirs)); isl = first(theirs); }
    else if (o === "sam") q(homeNear(en, M));
    q(homeMid(en));
  }
  else if (c.sch === "turtle") { outpostSites(side, M).forEach(function (p) { A(M, p); }); if (o === "near") A(M, at(d[0])); }
  else if (c.sch === "feint") { var land = pick(o), show = d.filter(function (q) { return q !== land; })[0]; isl = first(land); A(M, at(show)); A(M, at(land)); }
  return {isl: isl, me: [], build: s.build.slice(), arrows: arrows};
}
function newCoa(side, k, B) { return SCH[k] ? {sch: k, opt: optsFor(side, B, k)[0][0]} : null; }
function cleanCoa(side, v) {
  if (v === null) return null;
  if (!v || typeof v !== "object" || !SCH[v.sch]) return undefined;
  return {sch: v.sch, opt: optOf(v.sch, v.opt)[0]};
}

/* The COAs and the perks in a new random order each match, so the first one listed isn't always the same (Captain Russell,
   19 Dec 2026). The White Cell's copy of the plan carries it, so the whole staff sees one order. */
function shuffled() { var a = [0, 1, 2, 3, 4, 5]; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function ordOk(o) { return Array.isArray(o) && o.length === 6 && o.slice().sort().join() === "0,1,2,3,4,5"; }
function inOrder(plan, list) { var o = ordOk(plan.ord) ? plan.ord : [0, 1, 2, 3, 4, 5]; return o.map(function (i) { return list[i]; }).filter(Boolean); }
function blank() {
  var aar = {}; AAR_AREAS.forEach(function (a) { aar[a[0]] = {good: "", bad: ""}; });
  return {v: 5, step: 0, ord: shuffled(), bases: {main: null}, intel: {likely: "", dangerous: "", ml: null, md: null}, coas: [null, null, null], pick: {coa: null, rec: null, perk: null, first: null}, calls: {}, aar: aar};
}
/* Older plans (the pre-baked COA cards, the OPORD, the block-built COAs with a war-game) become the new shape;
   the intel and debrief notes stay. */
function fix(plan) {
  if (!plan) return blank();
  var b = blank();
  if (!plan.intel) plan.intel = b.intel;
  ["ml", "md"].forEach(function (w) { var v = plan.intel[w]; if (!(v && SCH[v.sch])) plan.intel[w] = null; });
  if (!ordOk(plan.ord)) plan.ord = b.ord;
  if (!Array.isArray(plan.coas) || plan.coas.length !== NCOA) plan.coas = b.coas;
  plan.coas = plan.coas.map(function (c) { return c && typeof c === "object" && SCH[c.sch] ? {sch: c.sch, opt: optOf(c.sch, c.opt)[0]} : null; });
  plan.coas.forEach(function (c, i) { if (c && plan.coas.some(function (d, j) { return d && j < i && d.sch === c.sch; })) plan.coas[i] = null; });
  if (!plan.pick || typeof plan.pick !== "object") plan.pick = b.pick;
  ["coa", "rec"].forEach(function (k) { var v = plan.pick[k]; if (typeof v !== "number" || !plan.coas[v]) plan.pick[k] = null; });
  if (!E.perkInfo(plan.pick.perk)) plan.pick.perk = null;
  /* the talent the A5/A9 starts with (Captain Russell, 25 Dec 2026) */
  if (!(E.UPGRADES[plan.pick.first] && !E.UPGRADES[plan.pick.first].req)) plan.pick.first = null;
  delete plan.pick.backup; delete plan.pick.trigger;
  if (!plan.calls || typeof plan.calls !== "object") plan.calls = {};
  if (!plan.aar) plan.aar = b.aar;
  delete plan.order;
  if (!plan.bases || typeof plan.bases !== "object") plan.bases = b.bases;
  SLOTS.forEach(function (q) { var v = plan.bases[q[0]]; if (!(Array.isArray(v) && v.length === 2 && v.every(function (n) { return n === (n | 0); }))) plan.bases[q[0]] = null; });
  /* Traits became step 2 on 21 Dec 2026 (Captain Russell): an older plan past Mission analysis moves up one */
  if (!(plan.v >= 2) && typeof plan.step === "number" && plan.step >= 1) plan.step++;
  /* the Perk moved up to right after Modernization on 25 Dec 2026 (Captain Russell): an older plan with its perk picked
     was at the Decision; one past Modernization without it picks its perk now (below) */
  if (!(plan.v >= 5) && plan.step >= SI.perk) plan.step = plan.pick.perk ? SI.decide : SI.perk;
  plan.v = 5;
  if (typeof plan.step !== "number" || plan.step < 0 || plan.step > LAST) plan.step = 0;
  /* nothing past the Perk step opens until the perk is locked in */
  if (plan.step < SI.perk) plan.pick.perk = null;
  else if (!plan.pick.perk) { plan.step = SI.perk; plan.pick.coa = null; }
  else if (plan.step === SI.perk) plan.step++;
  ["opord", "dps", "active", "wg", "wgRun"].forEach(function (k) { delete plan[k]; });
  return plan;
}

/* ---------- who may edit what, and the limits ---------- */
function field(path, side) {
  var p = path.split(".");
  if (path === "step") return {own: ["A5"], kind: "step", when: "plan"};   /* stepWho decides which step */
  if (p[0] === "bases" && p.length === 2 && SLOTS.some(function (q) { return q[0] === p[1]; })) return {own: ["A5"], kind: "spot", when: "plan"};
  if (p[0] === "intel" && (p[1] === "likely" || p[1] === "dangerous") && p.length === 2) return {own: ["A5"], max: 240, when: "plan"};
  if (p[0] === "intel" && (p[1] === "ml" || p[1] === "md") && p.length === 2) return {own: ["A5"], kind: "esch", when: "plan"};
  if (p[0] === "coas" && p.length === 2 && /^[0-2]$/.test(p[1])) return {own: ["A5"], kind: "coa", when: "plan", side: side};
  if (path === "pick.rec") return {own: ["A5"], kind: "idxn", when: "plan"};
  if (path === "pick.coa") return {own: ["JFACC"], kind: "idx", when: "plan"};
  if (path === "pick.perk") return {own: ["JFACC"], kind: "perk", when: "plan"};
  if (path === "pick.first") return {own: ["A5"], kind: "first", when: "plan"};
  if (p[0] === "calls" && p.length === 2 && /^\d{1,2}$/.test(p[1])) return {own: ["A5"], kind: "focus", when: "play"};
  if (p[0] === "aar" && AAR_AREAS.some(function (a) { return a[0] === p[1]; }) && (p[2] === "good" || p[2] === "bad")) return {own: SEATS.slice(), max: 400, when: "over"};
  return null;
}
/* Planning happens in the lobby and the planning phase; the debrief at the end. */
function stage(phase) { return phase === "lobby" || phase === "plan" ? "plan" : phase === "over" ? "over" : "play"; }
function canEdit(path, seats, phase) {
  var f = field(path); if (!f || f.when !== stage(phase)) return false;
  /* only the seat that owns a field changes it (Captain Russell, 21 Dec 2026: bases, COAs and the enemy picture are
     the A5/A9's alone; the rest of the staff gives input out loud) */
  return seats.some(function (s) { return f.own.indexOf(s) >= 0; });
}
function clean(f, v, side) {
  if (f.max) return v == null ? "" : String(v).slice(0, f.max);
  if (f.kind === "coa") return cleanCoa(side || "usa", v);
  if (f.kind === "esch") return v == null ? null : v && typeof v === "object" && SCH[v.sch] ? {sch: v.sch, opt: optOf(v.sch, v.opt)[0]} : undefined;
  if (f.kind === "idx") return typeof v === "number" && v >= 0 && v < NCOA && v === (v | 0) ? v : undefined;
  if (f.kind === "idxn") return v == null ? null : typeof v === "number" && v >= 0 && v < NCOA && v === (v | 0) ? v : undefined;
  if (f.kind === "perk") return E.perkInfo(v, side) ? v : undefined;
  if (f.kind === "first") return E.UPGRADES[v] && E.UPGRADES[v].side === side && !E.UPGRADES[v].req ? v : undefined;
  if (f.kind === "focus") return v == null ? null : FOCUS_KEYS.indexOf(v) >= 0 ? v : undefined;
  if (f.kind === "step") return typeof v === "number" && v === (v | 0) && v >= 1 && v <= LAST ? v : undefined;
  if (f.kind === "spot") return v == null ? null : Array.isArray(v) && v.length === 2 && v.every(function (n) { return typeof n === "number" && n === (n | 0); }) ? [v[0], v[1]] : undefined;
  return undefined;
}
function setPath(plan, path, v) {
  var p = path.split("."), o = plan;
  for (var i = 0; i < p.length - 1; i++) { if (o[p[i]] == null) return false; o = o[p[i]]; }
  o[p[p.length - 1]] = v; return true;
}
function getPath(plan, path) {
  var p = path.split("."), o = plan;
  for (var i = 0; i < p.length; i++) { if (o == null) return undefined; o = o[p[i]]; }
  return o;
}
/* ---------- the planning steps, in order ---------- */
var STEPS = [
  {k: "mission", name: "Mission analysis", who: ["A5"], go: "Next: Modernization"},
  /* both sides' talent trees, in place of the baseline traits; the A5/A9 locks in the side's first talent (Captain Russell, 25 Dec 2026) */
  {k: "mod", name: "Modernization", who: ["A5"], go: "Next: Perk"},
  /* one ability for the whole match, picked early so the COAs can be built around it (Captain Russell, 25 Dec 2026) */
  {k: "perk", name: "Perk", who: ["JFACC"], go: "Next: Main Base"},
  {k: "bases", name: "Main Base", who: ["A5"], go: "Next: Build COAs"},
  {k: "coas", name: "Build COAs", who: ["A5"], go: "Next: Enemy COAs"},
  {k: "enemy", name: "Enemy COAs", who: ["A5"], go: "Next: Decision"},
  {k: "decide", name: "Decision", who: ["JFACC"], go: ""}
];
/* What each step is and what to do there, across the top of every step (Captain Russell, 25 Dec 2026: some steps didn't
   explain what was happening): [what to do, in large text; what it means for the match]. */
var INTRO = {
  mod: ["Pick your first talent.", "Each one upgrades your forces for the whole match. XP earns you more every few days."],
  perk: ["The JFACC picks one perk.", "It's a special ability only your side gets, and it lasts the whole match."],
  bases: ["Right click your home land to place the Main Base.", "Closer to the islands means shorter flights. Lose it and you lose the match."],
  coas: ["Build three courses of action (COAs).", "Give each one a target, then recommend one to the JFACC."],
  enemy: ["Predict what the enemy will do.", "Pick the COA they are most likely to use, then the one that would hurt you most."],
  decide: ["The JFACC picks one COA.", "Compare each one with the enemy's COAs. Once it's locked in it can't change."]
};
function introHtml(k, plan, side) {
  var t = planDone(plan) && k === "decide" ? ["Your plan is set.", "Day 1 starts when planning time is up. Talk through who does what first."] : INTRO[k];
  if (k === "mission") t = ["Mission objective", MISSION[side] || MISSION.usa];   /* the mission itself (Captain Russell, 25 Dec 2026) */
  if (k === "phases") t = ["A match has three phases.", ""];
  return '<div class="pintro' + (k === "mission" ? " obj" : "") + '"><h2>' + esc(t[0]).replace(/^Right click/, '<span class="hint-mouse">Right click</span><span class="hint-touch">Tap</span>') + "</h2><p>" + (k === "mission" ? missionHtml(side) : esc(t[1])) + "</p></div>";
}
/* The first screen of planning (Captain Russell, 25 Dec 2026): the match's three phases, before step 1. It is only for
   reading, so it holds nobody up: each screen presses Start planning when it is ready. */
function phasesHtml(side) {
  var cn = side === "china" ? "-china" : "";   /* each side has its own photos */
  var cards = [
    ["Planning", STEPS.length + " steps", "br-coa" + cn, "Your staff builds its plan before the first day.", ["The A5/A9 leads the staff through it.", "The JFACC picks the perk and the course of action (COA)."]],
    ["Execution", SC.turns + " days", side === "china" ? "j20" : "f22", "Both sides' orders play out at the same time.", ["Every seat has its own units and jobs.", "The JFACC approves units and spending.", "Victory Condition #1 - Have the Most Victory Points after " + SC.turns + " Days.", "Victory Condition #2 - Destroy the enemy's Main Base."]],
    ["Debrief", "After the last day", "br-debrief" + cn, "Both sides look back at the whole match together.", ["Replay any day and see what each side saw.", "The A5/A9 compares the plan to what happened."]]
  ];
  return '<div class="phases">' + cards.map(function (c, i) {
    return '<section class="phase' + (i ? "" : " now") + '">' + art(c[2]) + "<div><h3><i>" + (i + 1) + "</i>" + c[0] + "<small>" + c[1] + '</small></h3><p>' + esc(c[3]) + "</p><ul>" + c[4].map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div></section>"; }).join("") + "</div>";
}
var LAST = STEPS.length - 1;
/* each step's number, by key */
var SI = {}; STEPS.forEach(function (q, i) { SI[q.k] = i; });
/* the step a field may change on (null: any time) */
function pathStep(path) {
  if (path === "step") return null;
  if (path.indexOf("bases.") === 0) return [SI.bases];
  if (path.indexOf("coas.") === 0) return [SI.coas];
  if (path.indexOf("intel.") === 0) return [SI.enemy];
  if (path === "pick.rec") return [SI.coas];
  if (path === "pick.coa") return [SI.decide];
  if (path === "pick.perk") return [SI.perk];
  if (path === "pick.first") return [SI.mod];
  return null;
}
/* the seat leading the step the staff is on, or "" once planning is done: it glows in Your staff
   (Captain Russell, 23 Dec 2026: make it clear who runs each step) */
function stepSeat(plan) { var p = plan && plan.step != null ? plan : null; return p && p.pick && !planDone(p) && STEPS[p.step] ? STEPS[p.step].who[0] : ""; }
function stepWho(n, seats) { var s = STEPS[n]; return !!s && seats.some(function (q) { return s.who.indexOf(q) >= 0; }); }
/* why the step can't be finished yet, or null */
function stepBlock(plan, side) {
  if (plan.step === SI.mod) return plan.pick.first ? null : "Lock in your first talent.";
  if (plan.step === SI.perk) return plan.pick.perk ? null : "Lock in a perk.";
  if (plan.step === SI.bases) { var B = {}; SLOTS.forEach(function (q) { B[q[0]] = plan.bases[q[0]]; }); return E.basesOk(side || "usa", B); }
  if (plan.step === SI.coas) return built(plan).length < NCOA ? "Build all three COAs." : recOf(plan) == null ? "Recommend one COA to the JFACC." : null;
  if (plan.step === SI.enemy) return !plan.intel.ml || !plan.intel.md ? "Pick the enemy's most likely and most dangerous COA." : null;
  if (plan.step === SI.decide) return plan.pick.coa == null ? "Lock in a COA." : null;
  return null;
}
/* can these seats change this field now (role, phase and step)? */
function canNow(plan, path, seats, phase) { var n = pathStep(path); return canEdit(path, seats, phase) && (n == null || n.indexOf(plan.step) >= 0); }

/* The White Cell laptop's check on every edit. Returns true if it kept the change. side is the plan's side. */
function applyPatch(plan, seats, phase, path, value, side) {
  if (typeof path !== "string" || !canEdit(path, seats, phase)) return false;
  fix(plan);
  var f = field(path), v = clean(f, value, side);
  if (v === undefined) return false;
  var locked = plan.pick.coa != null;
  /* Planning runs one step after another, and a finished step locks (Captain Russell, 19 Dec 2026). */
  var need = pathStep(path);
  if (need != null && need.indexOf(plan.step) < 0) return false;
  if (path === "step") {
    if (v === plan.step) return true;
    if (v !== plan.step + 1 || !stepWho(plan.step, seats)) return false;
    if (stepBlock(plan, side)) return false;
    plan.step = v; return true;
  }
  if (f.kind === "spot") {
    var slot = path.split(".")[1];
    if (v) { var others = SLOTS.filter(function (q) { return q[0] !== slot; }).map(function (q) { return plan.bases[q[0]]; });
      if (E.baseSpotOk(side || "usa", v[0], v[1], others)) return false; }
    plan.bases[slot] = v; return true;
  }
  /* the perk and the COA lock once picked; locking the perk opens Main Base, and locking the COA ends planning */
  if (path === "pick.first") { plan.pick.first = v; plan.step = SI.perk; return true; }
  if (path === "pick.perk") { plan.pick.perk = v; plan.step = SI.bases; return true; }
  if (path === "pick.coa") { if (locked) return plan.pick.coa === v; if (!plan.coas[v]) return false; plan.pick.coa = v; return true; }
  if (locked && f.when === "plan" && path.indexOf("intel.") !== 0) return false;
  /* the enemy's two COAs are different ones (Captain Russell, 27 Dec 2026) */
  if (f.kind === "esch" && v) { var oth = plan.intel[path === "intel.ml" ? "md" : "ml"]; if (oth && oth.sch === v.sch) return false; }
  if (path === "pick.rec" && v != null && !plan.coas[v]) return false;
  if (f.kind === "coa") {
    var n = +path.split(".")[1];
    /* the same COA can't be proposed twice */
    if (v && plan.coas.some(function (c, i) { return c && i !== n && c.sch === v.sch; })) return false;
    plan.coas[n] = v;
    if (!v && plan.pick.rec === n) plan.pick.rec = null;
    return true;
  }
  return setPath(plan, path, v);
}

/* ---------- progress ---------- */
function filled(s) { return !!(s && String(s).trim()); }
function built(plan) { return plan.coas.map(function (c, i) { return c ? i : -1; }).filter(function (i) { return i >= 0; }); }
function progress(plan) {
  fix(plan);
  var b = built(plan);
  return [
    {k: "first", label: "A5/A9's first talent", done: !!plan.pick.first},
    {k: "perk", label: "JFACC's perk", done: !!plan.pick.perk},
    {k: "bases", label: "Main Base locked", done: plan.step > SI.bases},
    {k: "coas", label: "A5/A9 COAs (" + b.length + ")", done: plan.step > SI.coas},
    {k: "intel", label: "A5/A9 enemy COAs", done: plan.step > SI.enemy},
    {k: "pick", label: "JFACC's COA", done: planDone(plan)}
  ];
}
/* the A5/A9 recommends one COA on Build COAs; nothing is recommended until they do (Captain Russell, 19 Dec 2026) */
function recOf(plan) { var b = built(plan); return plan.pick && plan.pick.rec != null && b.indexOf(plan.pick.rec) >= 0 ? plan.pick.rec : null; }
function pickedCoa(plan) { return plan && plan.pick && plan.pick.coa != null && plan.coas ? plan.coas[plan.pick.coa] || null : null; }
/* The COA and the perk the engine gets at day 1 (setCoa, setPerk), or null. */
function activeCoa(plan) { var c = pickedCoa(plan); return c ? c.sch : null; }
function activePerk(plan) { return (plan && plan.pick && plan.pick.perk) || null; }
/* planning is finished once both are locked in */
function planDone(plan) { return !!(pickedCoa(plan) && activePerk(plan)); }
function coaTitle(c, n) { return "COA " + (n + 1) + (c ? ": " + schName(c.sch) : ""); }
function coaName(plan) { var c = pickedCoa(plan); return c ? coaTitle(c, plan.pick.coa) : "No COA locked in"; }

/* ---------- the planning room (full screen on every seat; tabs for each step) ---------- */
function art(name, cls) { return root.SFUI && root.SFUI.img ? root.SFUI.img(name, cls || "", "") : ""; }
/* The planning map: the terrain, both Main Bases, the islands and a COA's arrows (from expand). */
var MC = 10;
function arrowSvg(x, side, cls) {
  return (x && x.arrows || []).map(function (a, i) {
    var p = E.hexMid(a[0], a[1]), q = E.hexMid(a[2], a[3]);
    return '<line class="carrow ' + side + (cls ? " " + cls : "") + (a[4] ? " unk" : "") + '" x1="' + (p[0] * MC).toFixed(1) + '" y1="' + (p[1] * MC).toFixed(1) + '" x2="' + (q[0] * MC).toFixed(1) + '" y2="' + (q[1] * MC).toFixed(1) + '" marker-end="url(#ah-' + side + ')"/>' +
      '<text class="cnum" x="' + ((p[0] * 0.55 + q[0] * 0.45) * MC).toFixed(1) + '" y="' + ((p[1] * 0.55 + q[1] * 0.45) * MC - 1.5).toFixed(1) + '">' + (i + 1) + "</text>" +
      (a[4] ? '<text class="cunk" x="' + (q[0] * MC).toFixed(1) + '" y="' + (q[1] * MC + 2).toFixed(1) + '">?</text>' : "");
  }).join("");
}
function enemySvg(side, list) {
  if (!list || !list.length) return "";
  var en = E.OTHER[side], m = E.hexMid.apply(null, estBases(en).main), r = 3.4, h = "";
  list.forEach(function (it) {
    (it.x.arrows || []).forEach(function (a, i) {
      var p = E.hexMid(a[0], a[1]), q = E.hexMid(a[2], a[3]), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.sqrt(dx * dx + dy * dy) || 1, off = it.w === "md" ? .22 : -.22;
      /* the two pictures sit side by side, not on top of each other */
      p = [p[0] - dy / L * off, p[1] + dx / L * off]; q = [q[0] - dy / L * off, q[1] + dx / L * off];
      h += '<line class="carrow ' + en + " ecoa " + it.w + '" x1="' + (p[0] * MC).toFixed(1) + '" y1="' + (p[1] * MC).toFixed(1) + '" x2="' + (q[0] * MC).toFixed(1) + '" y2="' + (q[1] * MC).toFixed(1) + '" marker-end="url(#ah-' + en + ')"/>';
      if (!i) h += '<text class="etag ' + it.w + '" x="' + ((p[0] * 0.6 + q[0] * 0.4) * MC).toFixed(1) + '" y="' + ((p[1] * 0.6 + q[1] * 0.4) * MC + (it.w === "ml" ? -1.8 : 4.2)).toFixed(1) + '">' + (it.w === "ml" ? "ML" : "MD") + "</text>";
    });
  });
  return h + '<g class="pbase est ' + en + '"><rect x="' + (m[0] * MC - r) + '" y="' + (m[1] * MC - r) + '" width="' + 2 * r + '" height="' + 2 * r + '" rx="1"/><text x="' + (m[0] * MC).toFixed(1) + '" y="' + (m[1] * MC + 1.4).toFixed(1) + '">?</text><title>Their Main Base: an estimate</title></g>';
}
/* Most likely or most dangerous on the map, one at a time (Captain Russell, 20 Dec 2026: the two overlapped in
   color and direction): a switch on the map, or above the enemy lines on the Decision step */
function ewToggle(cur) {
  return '<div class="seg sm ewtog" role="group" aria-label="Enemy COA on the map">' + EW.map(function (q) {
    return '<button type="button" data-act="p-ew" data-w="' + q[0] + '" aria-pressed="' + (cur === q[0]) + '"><span class="etag2 ' + q[0] + '">' + (q[0] === "ml" ? "ML" : "MD") + "</span>" + (q[0] === "ml" ? "Most likely" : "Most dangerous") + "</button>"; }).join("") + "</div>";
}
/* the same switch for our own COAs, on Build COAs and Perk (Captain Russell, 24 Dec 2026: every step like Enemy COAs) */
function coaToggle(plan, cur) {
  var b = built(plan), rec = recOf(plan); if (!b.length) return "";
  return '<div class="seg sm ewtog" role="group" aria-label="COA on the map">' + b.map(function (n) {
    return '<button type="button" data-act="p-show" data-n="' + n + '" aria-pressed="' + (cur === n) + '"' + ">COA " + (n + 1) + (rec === n ? " ★" : "") + "</button>"; }).join("") + "</div>";
}
/* the COA on the map: the one picked on the switch, else the recommended one, else the first built */
function shownCoa(plan, show) { var b = built(plan), r = recOf(plan); return b.indexOf(show) >= 0 ? show : r != null ? r : b.length ? b[0] : null; }
/* the Main Base wears the same icon and flag as on the game map (Captain Russell, 27 Dec 2026); on: the step that places it */
function baseMark(side, p, on) {
  var m = E.hexMid(p[0], p[1]), x = m[0] * MC, y = m[1] * MC, w = MC * .8, f = MC * .36, src = (/src="([^"]+)"/.exec(art("flag-" + side + ".webp")) || [])[1];
  return '<g class="pbase ' + side + (on ? " on" : "") + '">' + (on ? '<path class="pbhex" d="' + hexPath(p[0], p[1]) + '"/>' : "") +
    '<svg class="pbi bldg ' + side + '" x="' + (x - w / 2).toFixed(2) + '" y="' + (y + MC * .08 - w / 2).toFixed(2) + '" width="' + w + '" height="' + w + '" viewBox="0 0 100 100">' + (root.SFShape ? root.SFShape.art("main") : "") + "</svg>" +
    (src ? '<image href="' + src + '" x="' + (x - f / 2).toFixed(2) + '" y="' + (y - MC * .53).toFixed(2) + '" width="' + f + '" height="' + (f * .66).toFixed(2) + '" preserveAspectRatio="xMidYMid meet"/>' : "") + "</g>";
}
function hexPath(x, y) { return "M" + E.hexPts(x, y).map(function (p) { return (p[0] * MC).toFixed(1) + " " + (p[1] * MC).toFixed(1); }).join("L") + "Z"; }
/* o: {terrain, B (own base spots), shade (both sides' home land), pick (slot being placed: home cells clickable), big} */
/* While the Main Base is being placed, Drop pin moves to a corner with none of your home land under it. */
function pinCorner(side) {
  var W = SC.w - 1, H = SC.h - 1, free = function (x0, y0) {
    for (var y = y0; y < y0 + 2; y++) for (var x = x0; x < x0 + 5; x++) if (E.homeCell(side, x, y)) return false;
    return true; };
  return free(W - 4, H - 1) ? "" : free(0, H - 1) ? " bl" : free(0, 0) ? " tl" : " tr";
}
function planMap(side, x, o) {
  o = o || {};
  var h = planDefs(), B = o.B || E.defaultBases(side);
  /* each side's home land shaded along its drawn coast, not cell by cell (Captain Russell, 19 Dec 2026) */
  var lp = root.SFUI && root.SFUI.landPath;
  if (o.shade) E.SIDES.forEach(function (sd) { var d = lp && lp(sd);
    h += d ? '<path class="hland ' + sd + '" transform="scale(' + MC + ')" d="' + d + '"/>' : '<path class="hland ' + sd + '" d="' + homeCells(sd).map(function (c) { return hexPath(c[0], c[1]); }).join("") + '"/>'; });
  /* a queued base lightly glows every cell it may go (Captain Russell, 19 Dec 2026); the glow sits above the fog */
  var okGlow = "";
  if (o.pick) homeCells(side).forEach(function (c) {
    var bad = E.baseSpotOk(side, c[0], c[1], SLOTS.filter(function (q) { return q[0] !== o.pick; }).map(function (q) { return B[q[0]]; }));
    h += '<path class="hpick' + (bad ? " bad" : "") + '" d="' + hexPath(c[0], c[1]) + '" data-act="p-spot" data-x="' + c[0] + '" data-y="' + c[1] + '">' + (bad ? "<title>" + esc(bad) + "</title>" : "") + "</path>";
    if (!bad) okGlow += hexPath(c[0], c[1]);
  });
  /* Terrain you can read (Captain Russell, 19 Dec 2026: terrain matters, so make it interactive on Mission analysis
     and Bases): every cell can be pointed at or tapped, and the ground key lights up every cell of one kind. */
  if (o.inspect) {
    var home = o.pick ? {} : null; if (home) homeCells(side).forEach(function (c) { home[c[0] + "," + c[1]] = 1; });
    for (var yy = 0; yy < SC.h; yy++) for (var xx = 0; xx < SC.w; xx++) {
      var kk = E.tileAt(xx, yy);
      if (o.tkey && (kk === o.tkey || (o.tkey === "base" && isBaseCell(xx, yy)))) h += '<path class="tkhl" d="' + hexPath(xx, yy) + '"/>';
      if (!(home && home[xx + "," + yy])) h += '<path class="hcell" d="' + hexPath(xx, yy) + '" data-act="p-cell" data-x="' + xx + '" data-y="' + yy + '"/>';
    }
  }
  /* Bases: the estimated fog on day 1 from the placed bases and the units that start there (Captain Russell, 19 Dec 2026) */
  if (o.fog) for (var fy = 0; fy < SC.h; fy++) for (var fx = 0; fx < SC.w; fx++)
    if (!o.fog.some(function (q) { return E.dist(q.x, q.y, fx, fy) <= q.see; })) h += '<path class="pfog" d="' + hexPath(fx, fy) + '"/>';
  if (okGlow) h += '<path class="hok" d="' + okGlow + '"/>';
  /* the ground the engineers can build on around the Main Base (Captain Russell, 27 Dec 2026) */
  if (o.build) h += '<path class="hbuild ' + side + '" d="' + homeCells(side).filter(function (c) { return E.dist(c[0], c[1], o.build[0], o.build[1]) <= E.REACH.main && !E.cityAt(c[0], c[1]) && !(c[0] === o.build[0] && c[1] === o.build[1]); }).map(function (c) { return hexPath(c[0], c[1]); }).join("") + '"/>';
  if (o.isles) h += islGlow(o.isles.tip);
  if (o.cell) h += '<path class="hcsel" d="' + hexPath(o.cell[0], o.cell[1]) + '"/>';
  /* island names and bonus icons drawn the same way as on the game map (Captain Russell, 20 Dec 2026): the name with its
     icon to the right; the side card and the ground card explain the bonus */
  var nm = SC.islands.map(function (i) {
    var ys = i.cells.map(function (c) { return c[1]; }), top = Math.min.apply(null, ys);
    var xs = i.cells.filter(function (c) { return c[1] === top; }).map(function (c) { return c[0]; });
    return '<span class="iname" style="--ix:' + ((E.hexMid(Math.min.apply(null, xs), top)[0] + E.hexMid(Math.max.apply(null, xs), top)[0]) / 2) + ";--iy:" + (E.hexTop(0, top) + E.HEX_H * .12) + '">' + esc(i.name) +
      (root.SFUI && root.SFUI.prizeIcon ? '<small class="iperk b-' + esc(i.bonus || "none") + '">' + root.SFUI.prizeIcon(i) + "</small>" : "") + "</span>";
  }).join("");
  h += enemySvg(side, o.enemy) + arrowSvg(x, side);
  /* only your own bases: the enemy's stay hidden until found */
  SLOTS.forEach(function (q) { var p = B[q[0]]; if (p) h += baseMark(side, p, o.pick === q[0]); });
  /* Mission analysis: each side's flag over its home land */
  var fl = o.flags ? E.SIDES.map(function (sd) { var m = root.SFUI && root.SFUI.flagSpot ? root.SFUI.flagSpot(sd) : E.hexMid.apply(null, homeMid(sd));
    return '<span class="pflag ' + sd + '" style="left:' + (m[0] / E.mapW() * 100).toFixed(2) + "%;top:" + (m[1] / E.mapH() * 100).toFixed(2) + '%">' + art("flag-" + sd + ".webp") + "<b>" + esc(NAME[sd]) + "</b></span>"; }).join("") : "";
  return '<div class="mini pmap' + (o.big ? " big" : "") + (o.pick || o.inspect ? " draw" : "") + (o.inspect ? " insp" : "") + '">' + (o.terrain || "") + (o.inspect || o.pick ? root.SFUI.coordFrame() : "") + '<svg class="mov" viewBox="0 0 ' + E.mapW() * MC + " " + E.mapH() * MC + '">' + h + "</svg>" + '<div class="inames" style="--mw:' + E.mapW() + '">' + (root.SFUI && root.SFUI.seaLabel ? root.SFUI.seaLabel() : "") + nm + "</div>" + fl + (o.pins ? '<button type="button" class="btn sm pinbtn pmpin' + (o.pick ? pinCorner(side) : "") + '" data-act="p-pin" aria-pressed="false" aria-label="Drop pin" title="P, or Alt + right click a tile">&#128205;<span> Drop pin</span></button>' : "") + (o.ewTog ? ewToggle(o.ewTog) : "") + (o.tog || "") + "</div>";
}
/* Day 1 forces (Captain Russell, 21 Dec 2026): what the staff starts with, by seat, so the COA pick is made knowing
   the force. A tile opens Force Development (view only in planning) on that unit. */
var SPOT_NAME = {main: "Main Base"};
/* first: the talent picked on Modernization; a unit it brings joins the row at once, dashed until it is locked in
   (Captain Russell, 25 Dec 2026) */
var D1FX = {};
function forcesHtml(side, fd, plan, tent) {
  tent = tent || {};
  var by = {}, first = plan && plan.pick.first, t = E.UPGRADES[first || tent.first], extra = t && t.side === side && t.unit;
  /* a perk can bring a unit too (Captain Russell, 25 Dec 2026: the fishing boat) */
  var perk = plan && plan.pick.perk, pk = E.perkInfo(perk || tent.perk, side), boat = pk && pk.unit;
  /* the satellite joins once a Data-link stands (Captain Russell, 27 Dec 2026) */
  (SC.start[side] || []).filter(function (q) { return U[q[0]].kind !== "space"; }).concat(extra ? Array(t.count || 1).fill([extra, side + "-main"]) : [], boat ? [[boat, null]] : []).forEach(function (q) {
    var seat = E.seatOfType(q[0]) || "A4/A7", key = q[0], w = q[1] ? SPOT_NAME[q[1].split("-").pop()] || q[1] : "At sea";
    var m = (by[seat] = by[seat] || {}); m[key] = m[key] || {n: 0, at: []}; m[key].n++; if (m[key].at.indexOf(w) < 0) m[key].at.push(w);
  });
  var cols = E.SEATS.filter(function (st) { return by[st.id]; }).map(function (st) {
    return {name: st.name.split(" /")[0], tiles: Object.keys(by[st.id]).map(function (k) {
      var u = by[st.id][k], nm = U[k] ? U[k].name : k;
      return {k: k, h: '<button type="button" class="d1u' + ((k === extra && !first) || (k === boat && !perk) ? " maybe" : "") + '"' + (fd ? ' data-act="p-unit" data-k="' + esc(k) + '"' : "") + (fd && fd === k ? ' aria-pressed="true"' : "") + ' data-tip="unit:' + esc(k) + '" aria-label="' + esc(nm) + '">' +
        '<span class="d1p">' + awPic(k, side) + (u.n > 1 ? "<i>×" + u.n + "</i>" : "") + "</span><b>" + esc(U[k] && U[k].short || nm) + "</b><small>" + esc(u.at.join(", ")) + "</small></button>"}; })};
  });
  if (root.SFUI && root.SFUI.tileFx) cols = root.SFUI.tileFx(D1FX[side] = D1FX[side] || {}, cols);
  cols = cols.map(function (g) { return '<div class="d1seat"><p class="d1s">' + esc(g.name) + '</p><div class="d1row">' + g.tiles.map(function (q) { return q.h; }).join("") + "</div></div>"; }).join("");
  var sup = (SC.startSupply || {})[side] || 0, rp = Math.max(0, ((SC.startResearch || {})[side] || 0) - (first ? 1 : 0));
  return '<section class="d1force"><div class="d1head"><b>Your day 1 forces</b><span>' + sup + " supply · " + rp + ' research points</span></div><div class="d1cols">' + cols + "</div></section>";
}
/* A day 1 unit, in the detail pane */
function unitBody(side, k) {
  var S = root.SFUI, d = U[k]; if (!d || !S) return "";
  var n = 0, at = []; (SC.start[side] || []).forEach(function (q) { if (q[0] !== k) return; n++; var w = q[1] ? SPOT_NAME[q[1].split("-").pop()] || q[1] : "In orbit"; if (at.indexOf(w) < 0) at.push(w); });
  if (!n) at.push("Main Base"); /* the one a first talent brings */
  return '<span class="upic">' + awPic(k, side) + "</span>" +
    '<h4 class="ujob">' + esc(d.name) + (n > 1 ? " <small>×" + n + "</small>" : "") + (S.jobTag ? S.jobTag(k) : "") + "</h4>" +
    '<p class="uat">' + (d.kind === "space" ? "In orbit" : d.kind === "sea" ? "Starts at sea, next to your home coast" : "Starts at " + esc(at.join(", "))) + ". " + "Belongs to the " + esc(SEAT_NAME[E.seatOfType(k) || "A4/A7"].split(" /")[0]) + ".</p>" +
    '<p class="utx">' + esc(S.unitText ? S.unitText(k) : d.role) + "</p>" + (S.stats ? S.stats(d) : "");
}
/* One layout for every step (Captain Russell, 24 Dec 2026): the detail pane at the left, the big map with your day 1
   forces under it in the middle, and the step's own cards at the right. */
function stdView(sideHtml, mapHtml, panel) { return '<div class="pstd"><div class="pside">' + sideHtml + '</div><div class="pmapc">' + mapHtml + "</div>" + panel + "</div>"; }
/* the interactive map every step shares: shaded home lands, cells to point at, the ground key */
function imap(side, x, o, B, more) {
  var m = {terrain: o.terrain, B: B, shade: true, inspect: true, cell: o.cell, tkey: o.tkey, enemy: o.enemy};
  for (var k in more || {}) m[k] = more[k];
  return planMap(side, x, m);
}
function isBaseCell(x, y) { return SC.bases.some(function (b) { return b.x === x && b.y === y; }); }
/* The ground card beside the planning map: what a cell is, what its ground does, and (on Bases) what a base there
   would get. mode "bases" adds the base advice. */
var TKEY = [["hills", "High ground"], ["jungle", "Jungle"], ["city", "City"], ["beach", "Beach"], ["coast", "Coast"]];
function steps(side, x, y, main) {
  var isl = SC.islands.map(function (i) { return [i.short || i.name, Math.min.apply(null, i.cells.map(function (q) { return E.dist(x, y, q[0], q[1]); }))]; });
  var en = homeCells(E.OTHER[side]).reduce(function (m, q) { return Math.min(m, E.dist(x, y, q[0], q[1])); }, 99);
  /* once the Main Base is placed, the card also gives the steps to it (Captain Russell, 19 Dec 2026) */
  var mb = main && !(main[0] === x && main[1] === y) ? '<span class="mb ' + side + '"><b>' + E.dist(x, y, main[0], main[1]) + "</b>Main Base</span>" : "";
  return '<div class="tsteps' + (mb ? " five" : "") + '">' + mb + isl.map(function (q) { return "<span><b>" + q[1] + "</b>" + esc(q[0]) + "</span>"; }).join("") +
    '<span class="en"><b>' + en + "</b>Enemy coast</span></div>";
}
/* With no cell picked and a key on, the card explains that kind of ground (Captain Russell, 19 Dec 2026). */
function keyBody(k, mode) {
  var info = E.TILES[k] || {}, n = 0, isl = {};
  for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) if (E.tileAt(x, y) === k) { n++; var i = E.islandAt(x, y); if (i) isl[i.name] = 1; }
  var where = Object.keys(isl);
  return '<div class="tihead"><i class="lg t-' + k + '"></i><b>' + esc(info.name || k) + "</b><small>" + n + " tile" + (n === 1 ? "" : "s") + "</small></div><p>" + esc(info.text) + "</p>" +
    (where.length ? '<p class="tinote">On ' + esc(where.join(", ")) + ".</p>" : "") +
    (mode === "bases" && k === "hills" ? '<p class="tiadv yes">A base on high ground: its SAM reaches and sees 1 tile farther.</p>' : "") +
    '<p class="tihint">Lit up on the map. Tap the key again to clear it, or point at a tile to read it.</p>';
}
function tinfoBody(side, c, mode, k, main) {
  if (!c && k) return keyBody(k, mode);
  if (!c) return '<p class="tihint">' + (mode === "bases" ? "Point at a tile to see what a base there would get." : mode === "enemy" ? "The ? is a guess at their Main Base." : "Point at anything to read it here.") + "</p>";
  var x = c[0], y = c[1], t = E.tileAt(x, y), info = E.TILES[t] || {}, isl = E.islandAt(x, y), city = E.cityAt(x, y);
  var nm = city ? city + " (city)" : isl ? isl.name + ", " + (info.name || t).toLowerCase() : info.name || t;
  var h = '<div class="tihead"><i class="lg t-' + t + '"></i><b>' + esc(nm) + "</b><small class=\"tcx\">" + E.coord(x, y) + "</small></div><p>" + esc(info.text) + "</p>";
  if (isl) h = '<span class="upic">' + islPic(isl) + "</span>" + h + prize(isl, true);
  if (mode === "bases") {
    var bad = E.homeCell(side, x, y) ? E.baseSpotOk(side, x, y, []) : null, own = E.homeCell(side, x, y);
    var adv = !own ? "Not your home land: no base here." : bad ? bad
      : t === "hills" ? "Good base ground: a SAM here reaches 1 tile farther and sees 1 farther."
      : "Flat coast: a base works here, with no ground bonus.";
    h += '<p class="tiadv' + (!own || bad ? " no" : t === "hills" ? " yes" : "") + '">' + esc(adv) + "</p>";
  }
  return h + '<p class="tisub">Steps from here</p>' + steps(side, x, y, main);
}
/* What the placed bases see on day 1: each base's own radar (2 cells) or the best sensor among the units that start
   there (a ground unit on high ground sees 1 farther). An estimate: aircraft see more once they fly. */
function fogSeen(side, B) {
  return SLOTS.map(function (q) {
    var p = B[q[0]]; if (!p) return null;
    var see = 2;
    (SC.start[side] || []).forEach(function (r) { var d = U[r[0]]; if (r[1] && /-main$/.test(r[1]) && d && d.see)
      see = Math.max(see, d.see + (d.kind === "ground" && E.tileAt(p[0], p[1]) === "hills" ? 1 : 0)); });
    return {x: p[0], y: p[1], see: see};
  }).filter(Boolean);
}
/* The detail pane (Captain Russell, 23 Dec 2026: the screen shows a picture and a name; what a thing does is read here,
   in full, by pointing at it). A tile names itself in data-tip; pointing at it fills the pane, a click keeps it there. */
function tipCard(kind, name, pic, body) {
  return '<span class="upic">' + pic + '</span><h4 class="ujob">' + esc(name) + (kind ? '<span class="jobt">' + esc(kind) + "</span>" : "") + "</h4>" + body;
}
function tipHtml(side, key) {
  var p = String(key || "").split(":"), k = p[1], q;
  if (p[0] === "coa" && SCH[k]) return tipCard("COA", schName(k), art(SCH[k].art), '<p class="utx">' + esc(E.COAS[k].text) + '</p><p class="tisub">Risk Consideration</p><p class="utx">' + esc(E.COAS[k].risk) + "</p>");
  if (p[0] === "perk" && (q = E.perkInfo(k))) return tipCard(q.side === side ? "Perk" : "Enemy perk", q.name, art(E.perkArt(k, q.side)), '<p class="utx">' + esc(q.side === side ? q.effect : q.foe) + "</p>");
  if (p[0] === "esch" && SCH[k]) return tipCard("Enemy COA", eSchName(k), art(SCH[k].art), '<p class="utx">' + esc(k === "base" ? "They hit our Outposts, our SAMs or our Main Base." : k === "turtle" ? "They hold close to home and let us come to them." : E.COAS[k].text) + "</p>");
  if (p[0] === "unit" && U[k]) return unitBody(side, k);
  if (p[0] === "bld" && BLD[k]) return tipCard(BLD[k].one ? "Unique building" : "Building", BLD[k].name, S2().img(S2().itemArt("bld:" + k, side), "", ""), '<p class="utx">' + esc(BLD[k].text) + '</p><p class="utx">' + esc((BLD[k].needs ? "Needs " + BLD[BLD[k].needs].name + " first. " : "") + "Costs " + BLD[k].cost + " supply and takes " + BLD[k].days + (BLD[k].days > 1 ? " days." : " day.")) + "</p>");
  if (p[0] === "base") return tipCard("Base", "Main Base", basePic(side), '<p class="utx">Makes infantry and engineer teams.</p><div class="stiles">' +
    [["Hit points", E.BASE_HP.main], ["Supply a day", SC.income.main], ["Build range", E.REACH.main]].map(function (n) { return '<span class="stile"><span class="sk">' + n[0] + "</span><b>" + n[1] + "</b></span>"; }).join("") + "</div>");
  if (p[0] === "isl") { q = SC.islands.filter(function (i) { return i.id === k; })[0]; return q ? tipCard("", q.name, islPic(q), prize(q, "it")) : ""; }
  if (p[0] === "tal" && (q = E.UPGRADES[k])) return S2().talentCard(treeState(null), q.side, k, q.side !== side, true) + "</div>";
  return "";
}
function terrainPanel(side, mode, cell, tkey, main, tip) {
  var th = tip ? tipHtml(side, tip) : "";
  return '<aside class="tpanel' + (th ? " tip" : "") + (mode === "tip" ? " nokey" : "") + '" data-side="' + side + '"' + (th ? ' data-pin="' + esc(tip) + '"' : "") + '><div class="tipbox ' + side + '">' + th + '</div><div class="tinfo" data-side="' + side + '" data-mode="' + mode + '"' + (main ? ' data-main="' + main[0] + "," + main[1] + '"' : "") + (tkey ? ' data-k="' + tkey + '"' : "") + (cell ? ' data-x="' + cell[0] + '" data-y="' + cell[1] + '"' : "") + ">" + tinfoBody(side, cell, mode, tkey, main) + "</div>" +
    '<p class="tisub">Ground key</p><div class="tkey">' + TKEY.map(function (q) {
      return '<button type="button" class="tkb' + (tkey === q[0] ? " on" : "") + '" data-act="p-tkey" data-k="' + q[0] + '" aria-pressed="' + (tkey === q[0]) + '"><i class="lg t-' + q[0] + '"></i>' + esc(q[1]) + "</button>"; }).join("") + "</div></aside>";
}
function sel(attrs, opts, v, ok) {
  return "<select " + attrs + (ok ? "" : " disabled") + ">" + opts.map(function (q) { return '<option value="' + esc(q[0]) + '"' + (q[0] === (v || "") ? " selected" : "") + ">" + esc(q[1]) + "</option>"; }).join("") + "</select>";
}
function sgn(v) { return (v > 0 ? "+" : "") + v; }
function unitName(t) { return U[t] ? U[t].name : t; }
/* Build COAs, at the right: the five COAs to pick three from, then one card per proposed COA with its target and the
   A5/A9's recommendation. The card on the map is outlined. */
function coaBuild(plan, side, ok, show, canRec) {
  var b = built(plan), full = b.length >= NCOA;
  return '<div class="ecard"><p class="blk">Pick three COAs</p><div class="eschs">' + inOrder(plan, SCH_KEYS).map(function (k) {
    var n = plan.coas.map(function (c) { return c && c.sch; }).indexOf(k), on = n >= 0;
    return '<button type="button" class="esch' + (on ? " on" : "") + '" data-act="p-coa" data-tip="coa:' + k + '" data-k="' + k + '" aria-pressed="' + on + '"' + (ok && (on || !full) ? "" : ' aria-disabled="true"') + ">" +
      '<span class="ecp">' + art(SCH[k].art) + (on ? '<i class="ecn">' + (n + 1) + "</i>" : "") + "</span><b>" + esc(schName(k)) + "</b>" + "</button>"; }).join("") + "</div></div>" +
    b.map(function (n) { return coaCard(plan, side, n, ok, show === n, canRec); }).join("");
}
function coaTargets(plan, side, n, ok, only) {
  var c = plan.coas[n], B = basesOf(plan, side), s = SCH[c.sch];
  /* island name only (Captain Russell, 20 Dec 2026): two options that mean the same island show once */
  var seen = {}, cur = islPick(side, B, c.opt), opts = optsFor(side, B, c.sch).filter(function (p) { var id = islPick(side, B, p[0]); if (!id) return true; if (seen[id]) return false; seen[id] = 1; return true; });
  var isOn = function (p) { return p[0] === c.opt || (!!cur && islPick(side, B, p[0]) === cur); };
  return '<p class="ctgt">' + esc(s.opt[0]) + '</p><div class="seg sm schopt">' + opts.filter(function (p) { return !only || isOn(p); }).map(function (p) {
    var t = optIsl(side, B, p[0]);
    return '<button type="button" aria-pressed="' + isOn(p) + '" data-act="p-opt" data-n="' + n + '" data-k="' + p[0] + '"' + (ok ? "" : " disabled") + ">" + esc(t ? t.name : p[1]) + "</button>"; }).join("") + "</div>";
}
function coaCard(plan, side, n, ok, on, canRec) {
  var c = plan.coas[n], rec = recOf(plan) === n;
  return '<article class="ecard ccard ' + side + (on ? " on" : "") + '" data-act="p-show" data-n="' + n + '"><div class="cchead"><button type="button" class="ccname" data-act="p-show" data-n="' + n + '" data-tip="coa:' + c.sch + '" aria-pressed="' + on + '"><span class="cnum2">COA ' + (n + 1) + "</span><b>" + esc(schName(c.sch)) + "</b></button>" +
    "</div>" + coaTargets(plan, side, n, ok) +
    /* one wide button along the foot of the card (Captain Russell, 1 Jan 2027), the same size once it is the recommended one */
    (rec ? '<span class="recb on">★ Recommended</span>' : canRec ? '<button type="button" class="recb" data-act="p-rec" data-n="' + n + '">☆ Recommend</button>' : "") + "</article>";
}
function perkLine(k, side, label) { var q = E.perkInfo(k); return q ? '<div class="pkline pkcoa" data-tip="perk:' + q.k + '">' + art(E.perkArt(q.k, side)) + "<span><small>" + esc(label) + "</small><b>" + esc(q.name) + "</b></span></div>" : ""; }
/* the enemy's most likely and most dangerous COA, in words, beside the map that draws them */
function enemyLines(plan, side) {
  return '<div class="enemyline">' + EW.map(function (q) { var e = plan.intel[q[0]], t = plan.intel[q[2]];
    return '<p><span class="etag2 ' + q[0] + '">' + (q[0] === "ml" ? "ML" : "MD") + "</span><b>" + esc(q[1]) + ":</b> " + (e ? esc(eLine(side, e)) : '<span class="blank">Not picked</span>') + (filled(t) ? "<small>" + esc(String(t).trim()) + "</small>" : "") + "</p>"; }).join("") + "</div>";
}
/* The locked-in COA: the other COAs go away (Captain Russell, 19 Dec 2026) */
function lockedCoa(plan, side) {
  var n = plan.pick.coa, c = plan.coas[n];
  return '<article class="ecard ccard lockd ' + side + '" data-tip="coa:' + c.sch + '"><div class="cchead"><span class="ccname"><span class="cnum2">COA ' + (n + 1) + "</span><b>" + esc(schName(c.sch)) + '</b></span><span class="tag go">✓ Locked in</span></div>' +
    '<span class="csart">' + art(SCH[c.sch].art) + "</span>" + coaTargets(plan, side, n, false, true) + "</article>";
}
/* The Decision, at the right: one card per COA. A tap picks it, draws it on the map and reads it in the detail pane.
   The JFACC starts with nothing selected (Captain Russell, 19 Dec 2026). */
function decideCards(plan, side, cur) {
  var b = built(plan), rec = recOf(plan), B = basesOf(plan, side);
  if (!b.length) return '<p class="note">No COAs yet. The A5/A9 builds them on step ' + (SI.coas + 1) + '.</p>';
  return '<div class="dcards">' + b.map(function (n) { var c = plan.coas[n];
    return '<button type="button" class="dcard ' + side + (cur === n ? " on" : "") + '" data-act="p-pick" data-tip="coa:' + c.sch + '" data-n="' + n + '" aria-pressed="' + (cur === n) + '"><span class="dcpic">' + art(SCH[c.sch].art) + '</span><span class="dctx"><small>COA ' + (n + 1) + "</small><b>" + esc(schName(c.sch)) + "</b><span>" + esc(optText(side, B, c.sch, c.opt)) + "</span>" +
      (rec === n ? '<span class="tag rec">★ A5/A9 recommends</span>' : "") + "</span></button>"; }).join("") + "</div>";
}
/* The Perk step, at the right: the perks, read in the pane at the left, and the JFACC locks one in (Captain Russell, 23 and 28 Dec 2026). */
function perkCards(plan, side, cur, can, o) {
  var done = plan.pick.perk;
  /* the enemy's list, to read only, behind the same two flags as Modernization (Captain Russell, 25 Dec 2026) */
  if (o.trs === "enemy") {
    var en = E.OTHER[side];
    return modHtml(plan, side, o, "Whose perks") + '<div class="ptiles perks">' + E.perksFor(en).map(function (q) { var k = "perk:" + q.k;
      return '<button type="button" class="ptile ' + en + (o.tip === k ? " on" : "") + '" data-act="p-foeperk" data-tip="' + k + '">' + art(E.perkArt(q.k, en)) + "<b>" + esc(q.name) + "</b></button>"; }).join("") + perkTbd(en) + "</div>";
  }
  return modHtml(plan, side, o, "Whose perks") + '<div class="ptiles perks">' + E.perksFor(side).map(function (q) {
    return '<button type="button" class="ptile ' + side + (cur === q.k ? " on" : done ? " dimc" : "") + '" data-act="p-perk" data-tip="perk:' + q.k + '" data-k="' + q.k + '" aria-pressed="' + (cur === q.k) + '"' + (can ? "" : ' aria-disabled="true"') + ">" + art(E.perkArt(q.k, side)) + "<b>" + esc(q.name) + "</b></button>"; }).join("") +
    perkTbd(side) + "</div>";
}
/* the perks still to come (Captain Russell, 25 Dec 2026) */
function perkTbd(side) { return new Array(Math.max(0, E.PERK_SLOTS - E.perksFor(side).length) + 1).join('<div class="ptile tbd">TBD</div>'); }
/* Who does what, behind a help button so the map gets the room (Captain Russell, 19 Dec 2026). */
function helpPop() {
  return '<details class="prhelp"><summary>Who does what?</summary><div class="prhelp-in"><ul>' +
    "<li><b>Step 1, A5/A9:</b> reads the mission and the map with the staff. Your home land is shaded.</li>" +
    "<li><b>Step 2, A5/A9:</b> read both sides' talents with the staff, then lock in your first one. The rest open during the match as the XP bar fills.</li>" +
    "<li><b>Step 3, JFACC:</b> pick one perk. It lasts the whole match, whichever COA you pick later.</li>" +
    "<li><b>Step 4, A5/A9:</b> place your Main Base on your home land and lock it in. Every unit starts there. You build Outposts during the match.</li>" +
    "<li><b>Step 5, A5/A9:</b> pick three of the five COAs, give each a target and recommend one.</li>" +
    "<li><b>Step 6, A5/A9:</b> pick the enemy\'s most likely and most dangerous COA (ask the A2); it is drawn on the map.</li>" +
    "<li><b>Step 7, JFACC:</b> compare the COAs, with the A5/A9\'s recommendation marked, and lock one in. The DIRMOBFOR, A2, A3 and A4/A7 check each COA works for their units.</li>" +
    "<li>The A5/A9 leads planning, and the JFACC decides the perk and the COA. Each step locks when it is done. Only the step's own seat can work it; the rest of the staff gives input out loud.</li>" +
    "</ul>" +
    '<button type="button" class="btn sm" data-act="p-tab" data-tab="phases">The three phases of a match</button>' +
    '<p class="note">Short a player? One cadet can hold more than one seat (dual hatted).</p></div></details>';
}
/* Enemy COAs, at the right, the same way as Build COAs (Captain Russell, 27 Dec 2026): one list of the five COAs, the first one
   picked is the most likely and the second the most dangerous, then a card for each with its target. The one on the map is outlined. */
function enemyBuild(plan, side, can, show) {
  var en = E.OTHER[side], full = EW.every(function (q) { return plan.intel[q[0]]; }), tag = function (w) { return w === "ml" ? "ML" : "MD"; };
  return '<div class="ecard"><p class="blk">Pick the most likely, then the most dangerous</p><div class="eschs">' + SCH_KEYS.map(function (k) {
    var q = EW.filter(function (r) { var e = plan.intel[r[0]]; return e && e.sch === k; })[0];
    return '<button type="button" class="esch' + (q ? " on" : "") + '" data-act="p-esch" data-tip="esch:' + k + '" data-k="' + k + '" aria-pressed="' + !!q + '"' + (can && (q || !full) ? "" : ' aria-disabled="true"') + ">" +
      '<span class="ecp">' + art(SCH[k].art) + (q ? '<i class="ecn">' + tag(q[0]) + "</i>" : "") + "</span><b>" + esc(eSchName(k)) + "</b></button>"; }).join("") + "</div></div>" +
    EW.map(function (q) {
      var w = q[0], e = plan.intel[w], on = show === w; if (!e) return "";
      return '<article class="ecard ccard ' + en + (on ? " on" : "") + '" data-act="p-ew" data-w="' + w + '"><div class="cchead"><button type="button" class="ccname" data-act="p-ew" data-w="' + w + '" data-tip="esch:' + e.sch + '" aria-pressed="' + on + '"><span class="etag2 ' + w + '">' + (w === "ml" ? "Most likely" : "Most dangerous") + "</span><b>" + esc(eSchName(e.sch)) + "</b></button></div>" +
        '<p class="ctgt">' + esc(SCH[e.sch].opt[0]) + '</p><div class="seg sm schopt">' + optsFor(en, estBases(en), e.sch).map(function (p) {
          return '<button type="button" aria-pressed="' + (e.opt === p[0]) + '" data-act="p-eopt" data-w="' + w + '" data-k="' + p[0] + '"' + (can ? "" : " disabled") + ">" + esc(eOptLabel(side, e.sch, p[0])) + "</button>"; }).join("") + "</div></article>"; }).join("");
}
/* The bar along the bottom of the planning room (Captain Russell, 23 Dec 2026: the way on was in a different place on
   every step): one button, always in the bottom right corner, with what is still missing beside it. */
function stepBar(plan, side, n, seats, ph, tent) {
  var live = stage(ph) === "plan", names = function (i) { return STEPS[i].who.map(function (q) { return SEAT_NAME[q].split(" /")[0]; }).join(" or "); };
  var hint = "", btn = "", done = planDone(plan), t = null, can = false;
  var go = function (act, txt, ok, more) { return '<button type="button" class="btn go prgo" data-act="' + act + '"' + (more || "") + (ok ? "" : " disabled") + ">" + esc(txt) + "</button>"; };
  if (done) hint = "✓ COA " + (plan.pick.coa + 1) + " and your perk are locked in.";
  else if (n < plan.step) { hint = "✓ " + STEPS[n].name + " is locked in."; btn = go("p-tab", "Back to " + STEPS[plan.step].name, true, ' data-tab="' + STEPS[plan.step].k + '"'); }
  else if (n === SI.decide) {
    t = tent.coa; can = canNow(plan, "pick.coa", seats, ph);
    hint = !can ? "The " + names(n) + " locks in a COA." : t == null ? "Select a COA." : "";
    btn = go("p-lock", t == null || !can ? "Lock in a COA" : "Lock in COA " + (t + 1), can && t != null);
  } else if (n === SI.mod) {
    t = E.UPGRADES[tent.first]; can = canNow(plan, "pick.first", seats, ph);
    hint = !can ? "The " + names(n) + " locks in the first talent." : !t ? "Select your first talent." : "";
    btn = go("p-lockfirst", t && can ? "Lock in " + t.name : "Lock in a talent", can && !!t);
  } else if (n !== SI.perk) {
    var who = stepWho(n, seats) && live, why = stepBlock(plan, side);
    hint = !who ? "The " + names(n) + " finishes this step." : why || ""; btn = go("p-step", STEPS[n].go, who && !why);
  } else {
    t = E.perkInfo(tent.perk, side); can = canNow(plan, "pick.perk", seats, ph);
    hint = !can ? "The " + names(n) + " locks in a perk." : !t ? "Select a perk." : "";
    btn = go("p-lockperk", t && can ? "Lock in " + t.name : "Lock in a perk", can && !!t);
  }
  return '<div class="prbar"><span class="prhint" role="status">' + esc(hint) + "</span>" + btn + "</div>";
}
/* The Modernization step is the game's own Modernization window, where the map sits (Captain Russell, 27 Dec 2026), with
   its You / Enemy switch; the first talent is picked on the tree itself. */
function flagArt(sd) { return art("flag-" + sd + ".webp"); }
/* the side's flag stands for its name in a heading (Captain Russell, 26 Dec 2026) */
/* beside a side's written name: the flag alone, since the name already says whose it is */
function flagPic(sd) { return root.SFUI && root.SFUI.flag ? root.SFUI.flag(sd) : ""; }
function flagTag(sd) { return root.SFUI && root.SFUI.img ? root.SFUI.img("flag-" + sd + ".webp", "kflag", NAME[sd]) : NAME[sd] + " "; }
function S2() { return root.SFUI; }
/* a match that hasn't begun, for the tree: one research point, or the first talent locked in */
function treeState(plan, side) {
  var up = {usa: {done: {}}, china: {done: {}}}, rp = {usa: 1, china: 1}, f = plan && plan.pick.first, us = [];
  if (f) { up[side].done[f] = 1; rp[side] = 0; }
  E.SIDES.forEach(function (s) { (SC.start[s] || []).forEach(function (r) { us.push({side: s, type: r[0], alive: true}); }); });
  return {turn: 1, upgrades: up, research: rp, xp: {usa: 0, china: 0}, units: us};
}
/* whose perks the Perk step shows: two flag cards */
function modHtml(plan, side, o, label) {
  var en = E.OTHER[side], cur = o.trs === "enemy" ? en : side;
  return '<div class="ptiles trtiles" role="group" aria-label="' + label + '">' + [[side, "own", "you"], [en, "enemy", "enemy"]].map(function (q) {
    return '<button type="button" class="ptile ' + q[0] + (cur === q[0] ? " on" : "") + '" data-act="p-trs" data-w="' + q[1] + '" aria-pressed="' + (cur === q[0]) + '">' + flagArt(q[0]) + "<b>" + esc(NAME[q[0]]) + " (" + q[2] + ")</b></button>"; }).join("") + "</div>";
}
function modTree(plan, side, o) {
  var en = E.OTHER[side], foe = o.trs === "enemy", tip = String(o.tip || "");
  var g = treeState(plan, side), U = S2();
  return '<div class="modtree"><div class="ttpop modwin">' + U.modHead('<span class="seg ttsw" role="group" aria-label="Whose talents">' + [["own", "You"], ["enemy", "Enemy"]].map(function (q) {
    var on = foe === (q[0] === "enemy"); return '<button type="button" class="' + (on ? "on" : "") + '" data-act="p-trs" data-w="' + q[0] + '" aria-pressed="' + on + '">' + q[1] + "</button>"; }).join("") + "</span>" +
    (foe ? "" : U.modXp(g, side))) + '<div class="ttmain"><div class="ttbody tree">' +
    U.talentTree(g, foe ? en : side, {foe: foe, act: "p-first", pick: tip.indexOf("tal:") === 0 ? tip.slice(4) : foe ? null : (o.tent || {}).first}) + "</div></div></div></div>";
}
/* The whole planning room. o: {seats, phase, tab, tent, terrain, slot, trs} */
function planHtml(plan, side, o) {
  fix(plan); o = o || {};
  var seats = o.seats || [], ph = o.phase, tab = o.tab;
  var ti = STEPS.map(function (q) { return q.k; }).indexOf(tab);
  var ph0 = tab === "phases";
  if (ti < 0 || ti > plan.step) ti = plan.step;
  if (!ph0) tab = STEPS[ti].k;
  /* two rows (Captain Russell, 21 Dec 2026: one row wrapped Who does what? to the left, where its pop-out ran off
     the screen): the side and the tools on top, the steps under them */
  var h = '<div class="planroom"><div class="prhead"><div class="prtop"><p class="kick">' + flagTag(side) + "Planning" + (o.clock ? '<span class="' + o.clock.cls + ' prclock" data-planclock>' + esc(o.clock.txt) + "</span>" : "") + "</p>" +
    '<div class="prtools">' + (o.hat || "") + (o.fd ? '<span class="fdpair"><button type="button" class="btn sm fdplan" data-act="p-fd">' + (root.SFUI ? root.SFUI.TREE_SVG : "") + "Force Development</button>" +
      '<button type="button" class="btn sm fdplan mod" data-act="p-md">' + (root.SFUI ? root.SFUI.MOD_SVG : "") + "Modernization</button></span>" : "") + helpPop() + "</div></div>" +
    '<div class="prtabs" role="tablist">' + STEPS.map(function (t, i) {
      var st = i < plan.step ? " done" : i > plan.step ? " later" : "";
      return '<button type="button" role="tab" class="prtab' + (ti === i && !ph0 ? " on" : "") + st + '" data-act="p-tab" data-tab="' + t.k + '" aria-selected="' + (ti === i && !ph0) + '"' + (i > plan.step ? " disabled" : "") + (ti === i && !ph0 ? " autofocus" : "") + ">" + (i < plan.step ? "✓ " : "") + (i + 1) + ". " + esc(t.name) +
        "<small>" + t.who.map(function (q) { return SEAT_NAME[q].split(" /")[0]; }).join(", ") + "</small></button>"; }).join("") + "</div></div>" + introHtml(tab, plan, side);
  if (ph0) return h + phasesHtml(side) + '<div class="prbar"><button type="button" class="btn go prgo" data-act="p-tab" data-tab="" autofocus>' + (plan.step ? "Back to planning" : "Start planning") + "</button></div></div>";
  /* every step: the same map, with your day 1 forces under it (Captain Russell, 24 Dec 2026) */
  var B = basesOf(plan, side), known = plan.step > SI.bases ? B : {}, FH = forcesHtml(side, o.tip && o.tip.indexOf("unit:") === 0 ? o.tip.slice(5) : true, plan, o.tent);
  var mapOf = function (x, more, bases) { more.big = true; more.pins = o.pins; return imap(side, x, {terrain: o.terrain, cell: o.cell, tkey: o.tkey}, bases || known, more) + FH; };
  var pane = function (mode, tip) { return terrainPanel(side, mode, o.cell, o.tkey, known.main || null, o.tip || (o.cell || o.tkey ? null : tip)); };
  var ew = o.ew || "ml", tent = o.tent || {};
  if (tab === "mission") h += stdView(islandCards(o.tip), mapOf(null, {flags: true, isles: {tip: o.tip}}), pane("mission"));
  if (tab === "mod") h += stdView("", modTree(plan, side, o) + FH, pane("tip", "tal:" + (o.trs === "enemy" ? (side === "usa" ? "tel" : "cruise") : plan.pick.first || tent.first || (side === "usa" ? "cruise" : "tel"))));
  if (tab === "bases") {
    var can = canNow(plan, "bases.main", seats, ph), slot = o.slot || "main", picked = {};
    SLOTS.forEach(function (q) { picked[q[0]] = plan.bases[q[0]]; });
    var bcell = o.cell || (o.tkey ? null : picked[slot]) || null;
    h += stdView('<div class="bpside ptiles perks isles">' +
      SLOTS.map(function (q) { var p = picked[q[0]];
        var bk = "base:" + q[0], bon = o.tip === bk;
        return '<button type="button" class="ptile bcard' + (bon ? " on" : "") + '" data-act="p-tip" data-tip="' + bk + '" aria-pressed="' + bon + '">' + basePic(side) +
          "<b>" + esc(q[1]) + '<small><i class="bmk bldg ' + side + '">' + (root.SFShape ? root.SFShape.svg("main") : "") + "</i>" + (p ? esc(E.placeOf(p[0], p[1]).replace(/^./, function (c) { return c.toUpperCase(); })) : "Not placed") + "</small></b></button>"; }).join("") +
      (q0(o.msg) ? '<p class="bperr">' + esc(o.msg) + "</p>" : "") +
      (picked.main ? '<div class="fogkey"><i class="lg buildsw ' + side + '"></i><small>Where your engineers can build</small></div>' : "") +
      '<div class="fogkey"><i class="lg fogsw"></i><small>Fog of war on day 1</small></div></div>',
      mapOf(null, {cell: bcell, pick: can && plan.step === SI.bases ? slot : null, build: picked.main, fog: fogSeen(side, picked)}, picked),
      terrainPanel(side, "bases", bcell, o.tkey, picked.main, o.tip));
  }
  if (tab === "perk") {
    var pc = plan.pick.perk || (E.perkInfo(tent.perk, side) ? tent.perk : null);
    h += stdView(perkCards(plan, side, pc, !plan.pick.perk && canNow(plan, "pick.perk", seats, ph), o), mapOf(null, {flags: true}), pane("mission", o.trs === "enemy" ? "perk:" + E.perksFor(E.OTHER[side])[0].k : pc ? "perk:" + pc : null));
  }
  if (tab === "coas" || tab === "decide") {
    var lock = plan.pick.coa, sh = lock != null ? lock : tab === "decide" ? tent.coa : shownCoa(plan, o.show);
    var cc = sh != null ? plan.coas[sh] : null, x = cc ? expand(side, cc, B) : null, ct = cc ? "coa:" + cc.sch : null;
    if (tab === "coas") {
      var canCoa = canNow(plan, "coas.0", seats, ph) && lock == null;
      h += stdView(coaBuild(plan, side, canCoa, sh, canCoa && canNow(plan, "pick.rec", seats, ph)), mapOf(x, {tog: coaToggle(plan, sh)}), pane("mission"));
    } else h += stdView((lock != null ? lockedCoa(plan, side) : decideCards(plan, side, sh)) + perkLine(plan.pick.perk, side, "Our perk") + enemyLines(plan, side),
      mapOf(x, {enemy: enemyArrows(plan, side, ew), ewTog: ew}), pane("enemy", ct));
  }
  if (tab === "enemy") {
    var canE = canNow(plan, "intel.ml", seats, ph);
    h += stdView(enemyBuild(plan, side, canE, ew), mapOf(null, {enemy: enemyArrows(plan, side, ew), ewTog: ew}), pane("enemy"));
  }
  return h + stepBar(plan, side, ti, seats, ph, o.tent || {}) + "</div>";
}
function q0(v) { return !!v; }
/* The read view of a side's plan (the White Cell's projector and the debrief). */
function para(t) { return filled(t) ? esc(String(t).trim()) : '<span class="blank">Not written</span>'; }
function briefDoc(plan, side) {
  fix(plan);
  var c = pickedCoa(plan), pk = E.perkInfo(plan.pick.perk), x = c && expand(side, c, basesOf(plan, side));
  return '<article class="opord"><p class="kick">' + flagTag(side) + "Plan</p>" +
    "<h4>Mission objective</h4><p>" + missionHtml(side) + "</p>" +
    "<h4>Enemy COAs (A5/A9)</h4><p><b>Most likely:</b> " + (plan.intel.ml ? esc(eLine(side, plan.intel.ml)) + ". " : para("")) + esc(String(plan.intel.likely || "").trim()) + "</p><p><b>Most dangerous:</b> " + (plan.intel.md ? esc(eLine(side, plan.intel.md)) + ". " : para("")) + esc(String(plan.intel.dangerous || "").trim()) + "</p>" +
    "<h4>Course of action</h4>" + (c ? "<p><b>" + esc(coaTitle(c, plan.pick.coa)) + ".</b> " + esc(E.COAS[c.sch].text) + " <b>" + esc(SCH[c.sch].opt[0]) + ":</b> " + esc(optText(side, basesOf(plan, side), c.sch, c.opt)) + ". <b>Islands:</b> " + x.isl.map(islName).map(esc).join(" → ") + ".</p>" +
      "<p><b>Risk Consideration:</b> " + esc(E.COAS[c.sch].risk) + "</p><h4>Perk</h4><p>" + (pk ? "<b>" + esc(pk.name) + ".</b> " + esc(pk.effect) : '<span class="blank">No perk locked in</span>') + "</p>"
      : '<p><span class="blank">No COA locked in</span></p>') + "</article>";
}
function planNow(plan, side) { var c = pickedCoa(plan); return c ? expand(side, c, basesOf(plan, side)) : null; }

/* ---------- the locked-in COA over the live game map (Captain Russell, 22 Dec 2026: the planning map gets the team its
   bearings; once the COA is locked in, its button draws the plan on the map the game is played on). Each step is numbered
   and reads the side's own view: an island you hold is done, the next one is bright, and their Main Base moves from a
   guess (?) to its real cell once your sensors find it. ---------- */
function mainOf(v, sd) { return ((v && v.bases) || []).filter(function (b) { return b.side === sd && b.kind === "main"; })[0] || null; }
function liveSteps(plan, side, v) {
  var c = pickedCoa(plan), x = c && planNow(plan, side); if (!x) return [];
  var sch = c.sch, B = basesOf(plan, side), en = E.OTHER[side], found = mainOf(v, en), next = false, L = x.arrows.length;
  return x.arrows.map(function (a, i) {
    var to = [a[2], a[3]], q = {from: [a[0], a[1]], to: to}, isl = SC.islands.filter(function (s) { return s.cells.some(function (k) { return k[0] === to[0] && k[1] === to[1]; }); })[0];
    if (isl) {
      q.isl = isl;
      var h = v && v.islands && v.islands[isl.id] ? v.islands[isl.id].holder : null, hit = sch === "base", show = sch === "feint" && !i;
      q.name = (hit ? "Strike the Outpost: " : show ? "Feint: " : sch === "feint" ? "Land: " : "") + isl.name;
      q.state = h === side ? "Our Outpost claims it" : h === en ? NAME[en] + " claims it" : hit ? "No Outpost" : "Unclaimed"; q.by = h; q.done = !show && h === side;
    } else if (a[4]) {
      var last = i === L - 1; q.name = last ? "Strike their Main Base" : "Strike their SAMs";
      if (last && found) { q.to = [found.x, found.y]; q.state = "Found"; } else { q.unk = true; q.state = last ? "Not found yet" : "Along their coast"; }
    } else {
      /* turtle: an Outpost on our own coast, done once one stands near the spot */
      q.done = ((v && v.bases) || []).some(function (b) { return b.side === side && b.kind === "forward" && E.dist(b.x, b.y, to[0], to[1]) <= 2; });
      q.name = "Outpost " + (i + 1) + " on our coast"; q.state = q.done ? "Standing: defend it" : "Not built yet";
    }
    if (!q.done && !next) q.next = next = true;
    return q;
  });
}
/* off: how far the line sits to one side, so an enemy arrow on the same path never covers ours */
function liveLine(p, q, cls, sd, off) {
  var a = E.hexMid(p[0], p[1]), b = E.hexMid(q[0], q[1]), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1; off = off || 0;
  a = [a[0] - dy / L * off, a[1] + dx / L * off]; b = [b[0] - dy / L * off, b[1] + dx / L * off];
  var f = Math.min(.45, L * .2), g = Math.min(.6, L * .25);
  var P = [a[0] + dx / L * f, a[1] + dy / L * f], Q = [b[0] - dx / L * g, b[1] - dy / L * g], n = function (k) { return (k * MC).toFixed(1); };
  var at = 'x1="' + n(P[0]) + '" y1="' + n(P[1]) + '" x2="' + n(Q[0]) + '" y2="' + n(Q[1]) + '"';
  return {svg: '<line class="lcase" ' + at + '/><line class="carrow ' + sd + " " + cls + '" ' + at + ' marker-end="url(#ah-' + sd + ')"/>', mid: [(P[0] * .45 + Q[0] * .55) * MC, (P[1] * .45 + Q[1] * .55) * MC], end: [b[0] * MC, b[1] * MC]};
}
/* w: null, "ml" or "md", the enemy COA drawn with ours */
function liveOverlay(plan, side, v, w) {
  var h = planDefs(), en = E.OTHER[side], ours = mainOf(v, side), theirs = mainOf(v, en), t1 = function (k) { return k.toFixed(1); };
  if (w) enemyArrows(plan, side, w).forEach(function (it) {
    it.x.arrows.forEach(function (a, i) {
      var p = theirs ? [theirs.x, theirs.y] : [a[0], a[1]], q = a[4] && i === it.x.arrows.length - 1 && ours ? [ours.x, ours.y] : [a[2], a[3]], l = liveLine(p, q, "ecoa " + w, en, .45);
      h += '<g class="lstep">' + l.svg + '<text class="etag" x="' + t1(l.mid[0]) + '" y="' + t1(l.mid[1] + 1.8) + '">' + w.toUpperCase() + "</text></g>";
    });
    if (!theirs) { var m = E.hexMid.apply(null, estBases(en).main); h += '<text class="cunk" x="' + t1(m[0] * MC) + '" y="' + t1(m[1] * MC + 2.6) + '">?</text>'; }
  });
  /* the next step is drawn last, on top */
  liveSteps(plan, side, v).map(function (q, i) { q.i = i; return q; }).sort(function (a, b) { return (a.next ? 1 : 0) - (b.next ? 1 : 0); }).forEach(function (q) {
    var l = liveLine(q.from, q.to, q.unk ? "unk" : "", side);
    h += '<g class="lstep ' + side + (q.done ? " done" : q.next ? " next" : "") + '">' + l.svg + '<circle class="lnum" cx="' + t1(l.mid[0]) + '" cy="' + t1(l.mid[1]) + '" r="3"/><text class="lnt" x="' + t1(l.mid[0]) + '" y="' + t1(l.mid[1] + 1.5) + '">' + (q.done ? "✓" : q.i + 1) + "</text>" +
      (q.unk ? '<text class="cunk" x="' + t1(l.end[0]) + '" y="' + t1(l.end[1] + 2.6) + '">?</text>' : "") + "</g>";
  });
  return '<svg class="mov coaov" viewBox="0 0 ' + E.mapW() * MC + " " + E.mapH() * MC + '" aria-hidden="true">' + h + "</svg>";
}
/* the same steps in the selection box at the left, with a switch for the enemy COA */
function liveCard(plan, side, v, w) {
  var c = pickedCoa(plan), pk = E.perkInfo(plan.pick.perk); if (!c) return "";
  var h = '<section class="card ucard sel bdet coacard"><div class="uhead"><span class="uthumb">' + art(SCH[c.sch].art) + '</span><div class="uht"><b>' + esc(coaTitle(c, plan.pick.coa)) + "</b><small>" + esc(SCH[c.sch].opt[0]) + ": " + esc(optText(side, basesOf(plan, side), c.sch, c.opt)) + "</small></div></div>";
  if (pk) h += '<div class="cobene pk">' + art(E.perkArt(pk.k, side)) + "<span><small>Your perk: " + esc(pk.name) + "</small>" + esc(pk.effect) + "</span></div>";
  h += '<ol class="lsteps">' + liveSteps(plan, side, v).map(function (q, i) {
    return '<li class="' + (q.done ? "done" : q.next ? "next" : "") + '"><i class="' + side + '">' + (q.done ? "✓" : i + 1) + "</i>" + (q.isl ? islPic(q.isl) : "") + "<b>" + esc(q.name) + "</b><small" + (q.by ? ' class="' + q.by + '"' : "") + ">" + esc(q.state) + "</small></li>"; }).join("") + "</ol>";
  var has = EW.filter(function (q) { return enemyX(side, plan.intel[q[0]]); });
  if (has.length) h += '<p class="bgh">Enemy COA on the map</p><div class="seg sm lew" role="group" aria-label="Enemy COA on the map">' + [["", "Off"]].concat(has.map(function (q) { return [q[0], q[0] === "ml" ? "Most likely" : "Most dangerous"]; })).map(function (q) {
    return '<button type="button" data-act="p-lew" data-side="' + side + '" data-w="' + q[0] + '" aria-pressed="' + ((w || "") === q[0]) + '">' + q[1] + "</button>"; }).join("") + "</div>" + (w ? '<p class="note">' + esc(eLine(side, plan.intel[w])) + "</p>" : "");
  return h + "</section>";
}

/* ---------- during play: the COA and the A5/A9's assessment ---------- */
/* o: {side, seats, phase, view (the side's engine view), orders (the side's draft)} */
function acard(o) {
  return '<div class="acard coaplay' + (o.done ? " done" : "") + (o.todo ? " todo" : "") + (o.urgent ? " urgent" : "") + '"><button type="button" class="ahead" data-act="' + o.act + '" data-side="' + o.side + '">' +
    '<span class="aart">' + (o.art || "") + '</span><span class="atxt"><b>' + o.title + "</b><small" + (o.todo ? ' class="todo"' : "") + ">" + o.status + '</small></span><i class="ago" aria-hidden="true">›</i></button></div>';
}
function playCard(plan, o) {
  fix(plan);
  var c = pickedCoa(plan), planning = stage(o.phase) === "plan", sd = o.side, seats = o.seats || [], out = [];
  var img = function (n) { return root.SFUI ? root.SFUI.img(n, "", "") : ""; };
  var pic = c ? SCH[c.sch].art : null, pk = E.perkInfo(plan.pick.perk);
  /* the locked-in COA sits at the top, left of the Victory Points (Captain Russell, 20 Dec 2026: off the right panel);
     the planning card stays on the panel only until a COA is locked in */
  var top = typeof document !== "undefined" ? document.getElementById("coaTop") : null;
  if (top) {
    /* the badge reads COA beside the COA's picture (Captain Russell, 23 Dec 2026: no text over the art); a click draws it over the live map (22 Dec 2026) */
    var cn = c ? esc(coaTitle(c, plan.pick.coa)) : "";
    var th = c ? '<button type="button" class="mebadge coabadge ' + sd + (o.cov ? " on" : "") + '" data-act="p-read" data-side="' + sd + '" aria-pressed="' + !!o.cov + '" aria-label="Show our COA on the map: ' + cn + '"><b>COA</b>' + img(pic || "") +
      "</button>" : "";
    if (top.innerHTML !== th) top.innerHTML = th;
  }
  if (!c || !top) out.push(acard({side: sd, act: planning ? "p-brief" : "p-read", art: img(pic || (root.SFUI ? root.SFUI.seatArt("A5") : "")), done: planDone(plan), todo: planning && !planDone(plan),
    title: c ? esc(coaTitle(c, plan.pick.coa)) : "Planning", status: pk ? "Perk: " + esc(pk.name) : c ? "No perk locked in" : planning ? "Open planning: the A5/A9 builds the COAs, the JFACC decides" : "No COA or perk locked in"}));
  /* the Analysis Window is the A5/A9's alone during the operation (the White Cell, with no seat, sees it too) */
  if (!planning && (!seats.length || seats.indexOf("A5") >= 0)) {
    out.push(acard({side: sd, act: "p-a5", art: img("br-debrief" + (sd === "china" ? "-china" : "")), title: "Analysis Window", status: "Measures of effectiveness"}));
  }
  return out.join("");
}
/* The A5/A9's Analysis Window (Captain Russell, 19 Dec 2026: only the A5/A9 sees the measures of effectiveness during
   the operation, in detail, since setting the main effort is its one other job). Wave 18 (20 Dec 2026): a full
   analysis desk with tabs (Overview, Forces, Economy, Islands, Combat, Intel, Trends, Table), a day range, seat and
   unit kind filters, charts with series toggles, sortable tables and a since yesterday list. Fog of war holds: it
   reads only the side's own view and its own measures (SFEngine.moeOf), never hidden enemy truth.
   o.aw is the screen's local state (st.aw), changed by the p-aw* acts, so it survives every redraw. */
var AW_TABS = [["over", "Overview"], ["forces", "Forces"], ["econ", "Economy"], ["isl", "Islands"], ["combat", "Combat"], ["intel", "Intel"], ["inj", "Injects"], ["trend", "Trends"], ["table", "Table"]];
var AW_SEATS = [["all", "All seats"], ["DIRMOBFOR", "DIRMOBFOR"], ["A2", "A2"], ["A3", "A3"], ["A4/A7", "A4/A7"]];
var AW_KINDS = [["all", "All kinds"], ["air", "Aircraft"], ["ground", "Ground"], ["other", "Space, sea and decoys"]];
var AW_SEAT_C = {A2: "#14b8a6", A3: "#ec4899", DIRMOBFOR: "#84cc16", "A4/A7": "#a855f7"};
/* every measure a chart or the table can show; own / enemy take the side colors */
var AW_SER = [
  {k: "vp", l: "Victory Points", c: "own"}, {k: "evp", l: "Enemy VP", c: "enemy"}, {k: "isl", l: "Islands claimed", c: "#14b8a6"},
  {k: "air", l: "Aircraft left", c: "#22d3ee"}, {k: "force", l: "Own units", c: "#94a3b8"}, {k: "kills", l: "Enemy destroyed", c: "#a855f7"},
  {k: "airKills", l: "Enemy aircraft destroyed", c: "#818cf8"}, {k: "lost", l: "Own units lost", c: "#ec4899"}, {k: "airLost", l: "Own aircraft lost", c: "#fda4af"},
  {k: "sup", l: "Supply on hand", c: "#84cc16"}, {k: "inc", l: "Supply income", c: "#d9f99d"}, {k: "rp", l: "Research points", c: "#e879f9"},
  {k: "rinc", l: "XP a day", c: "#f5d0fe"}, {k: "seen", l: "Enemy in sight", c: "#a7f3d0"}, {k: "bld", l: "Buildings", c: "#a8a29e"}, {k: "upg", l: "Talents picked", c: "#7dd3fc"}
];
function awSer(k) { for (var i = 0; i < AW_SER.length; i++) if (AW_SER[i].k === k) return AW_SER[i]; return null; }
function awVal(q, k) {
  if (!q) return 0;
  if (k === "force") { var t = q.units || {}, n = 0; Object.keys(t).forEach(function (x) { n += t[x]; }); return n; }
  return q[k] != null ? q[k] : 0;
}
function awColor(s, sd) { return s.c === "own" ? "var(--" + sd + ")" : s.c === "enemy" ? "var(--" + E.OTHER[sd] + ")" : s.c; }
function awState(aw, m) {
  aw = aw || {};
  if (!aw.tab) aw.tab = "over";
  if (!aw.seat) aw.seat = "all";
  if (!aw.kind) aw.kind = "all";
  if (!aw.on) aw.on = {vp: 1, evp: 1, isl: 1};
  if (!aw.off) aw.off = {};
  if (!aw.sort) aw.sort = {table: {k: "d", dir: 1}, forces: {k: "alive", dir: -1}};
  var lo = m.length ? m[0].d : 1, hi = m.length ? m[m.length - 1].d : 1;
  var from = aw.from == null ? lo : Math.max(lo, Math.min(hi, aw.from)), to = aw.to == null ? hi : Math.max(lo, Math.min(hi, aw.to));
  if (from > to) { var x = from; from = to; to = x; }
  return {aw: aw, lo: lo, hi: hi, from: from, to: to};
}
/* does a unit type pass the seat and kind filters */
function awPass(type, aw) {
  var d = U[type]; if (!d) return false;
  if (aw.seat !== "all" && d.seat !== aw.seat) return false;
  if (aw.kind === "air") return d.kind === "air";
  if (aw.kind === "ground") return d.kind === "ground";
  if (aw.kind === "other") return d.kind === "space" || d.kind === "sea" || d.kind === "decoy";
  return true;
}
function awName(type) { var d = U[type]; return d ? d.short || d.name : type; }
function awPic(type, side) { var S = root.SFUI; if (!S) return ""; var n = S.unitArt(type, side); return n ? S.img(n, "", "") : S.icon ? S.icon(type, side) : ""; }
function awSeg(act, list, cur, extra) {
  return '<div class="seg sm awseg">' + list.map(function (q) { return '<button type="button" data-act="' + act + '" data-k="' + esc(q[0]) + '"' + (extra || "") + ' aria-pressed="' + (q[0] === cur) + '">' + esc(q[1]) + "</button>"; }).join("") + "</div>";
}
/* A line chart: series [{k, l, color, vals}] over the days in mr. */
function awChart(mr, series, o) {
  o = o || {};
  var W = o.w || 760, Hh = o.h || 230, L = 40, R = 14, T = 12, B = 26;
  var vals = []; series.forEach(function (s) { vals = vals.concat(s.vals); });
  var max = Math.max(1, Math.max.apply(null, vals.length ? vals : [1])), min = Math.min(0, Math.min.apply(null, vals.length ? vals : [0]));
  var span = max - min || 1, n = mr.length;
  var X = function (i) { return n < 2 ? (L + W - R) / 2 : L + i * (W - L - R) / (n - 1); }, Y = function (v) { return T + (max - v) * (Hh - T - B) / span; };
  var h = '<svg class="awchart" viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="' + esc(o.label || "Chart") + '">';
  [min, min + span / 2, max].forEach(function (v) { var r = Math.round(v * 10) / 10; h += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + r + "</text>"; });
  var step = Math.max(1, Math.ceil(n / 12));
  mr.forEach(function (q, i) { if (i % step === 0 || i === n - 1) h += '<text class="ax" x="' + X(i) + '" y="' + (Hh - 6) + '" text-anchor="middle">D' + q.d + "</text>"; });
  if (!series.length) h += '<text class="ax big" x="' + W / 2 + '" y="' + Hh / 2 + '" text-anchor="middle">Pick a measure to draw</text>';
  series.forEach(function (s) {
    if (n > 1) h += '<polyline class="awl" style="stroke:' + s.color + '" points="' + s.vals.map(function (v, i) { return X(i) + "," + Y(v); }).join(" ") + '"/>';
    s.vals.forEach(function (v, i) { h += '<circle class="awd" style="fill:' + s.color + '" cx="' + X(i) + '" cy="' + Y(v) + '" r="' + (i === n - 1 ? 4.5 : 3) + '"><title>' + esc(s.l + ", day " + mr[i].d + ": " + v) + "</title></circle>"; });
  });
  return h + "</svg>";
}
/* chart with its own toggle chips (a hidden series stays in the legend, greyed out) */
function awToggleChart(mr, keys, sd, aw, label, map, act, half) {
  map = map || aw.off; act = act || "p-awser";
  var isOn = function (k) { return act === "p-awtr" ? !!map[k] : !map[k]; };
  var shown = keys.map(awSer).filter(function (s) { return s && isOn(s.k); }).map(function (s) { return {k: s.k, l: s.l, color: awColor(s, sd), vals: mr.map(function (q) { return awVal(q, s.k); })}; });
  var chips = '<div class="awleg">' + keys.map(awSer).filter(Boolean).map(function (s) {
    return '<button type="button" class="awchip" data-act="' + act + '" data-k="' + s.k + '" aria-pressed="' + isOn(s.k) + '" style="--sc:' + awColor(s, sd) + '"><i></i>' + vpLabel(s.k, s.l, sd) + "</button>"; }).join("") + "</div>";
  return '<figure class="awfig">' + (label ? "<figcaption>" + esc(label) + "</figcaption>" : "") + chips + awChart(mr, shown, {label: label, w: half ? 520 : 760, h: half ? 250 : 230}) + "</figure>";
}
/* horizontal bars: rows [{l, v, b (second value, drawn hatched), pic, tone}] */
function awBars(rows, o) {
  o = o || {};
  if (!rows.length) return '<p class="note">' + esc(o.empty || "Nothing to show.") + "</p>";
  var max = Math.max(1, Math.max.apply(null, rows.map(function (r) { return (r.v || 0) + (r.b || 0); })));
  return '<ul class="awbars">' + rows.map(function (r) {
    return '<li><span class="awbl">' + (r.pic ? '<span class="awpic">' + r.pic + "</span>" : "") + "<span>" + esc(r.l) + '</span></span><span class="awbt"><i class="awbv" style="width:' + (100 * (r.v || 0) / max) + "%;background:" + (r.tone || "var(--d250-soft)") + '"></i>' +
      (r.b ? '<i class="awbb" style="width:' + (100 * r.b / max) + '%"></i>' : "") + '</span><b class="awbn">' + (r.v || 0) + (r.b != null && o.bl ? "<small> " + esc(o.bl) + " " + r.b + "</small>" : "") + "</b></li>"; }).join("") + "</ul>";
}
/* the Victory Points mark (ui.js) in planning, the Analysis Window and the debrief */
function vpx(html, s) { return root.SFUI && root.SFUI.vpx ? root.SFUI.vpx(html, s) : html; }
function ecx(html) { return root.SFUI && root.SFUI.ecx ? root.SFUI.ecx(html) : html; }
function vpi(s, q) { return root.SFUI && root.SFUI.vpi ? root.SFUI.vpi(s, q) : ""; }
/* a measure's label with the mark: own points in the side's color, the enemy's in theirs */
function vpLabel(k, l, sd) { return k === "vp" || k === "evp" ? '<span class="vplab">' + vpi(k === "vp" ? sd : E.OTHER[sd], true) + esc(k === "vp" ? "Victory Points" : "Enemy points") + "</span>" :
  /^(sup|inc|rp|rinc)$/.test(k) && root.SFUI ? '<span class="vplab">' + (/^r/.test(k) ? root.SFUI.RP_I : root.SFUI.SUP_I) + esc(l) + "</span>" : esc(l); }
function awTile(label, val, sub, cls, raw) { return '<div class="mtile' + (cls ? " " + cls : "") + '"><small>' + (raw || esc(label)) + "</small><b>" + val + "</b><span>" + (sub || "") + "</span></div>"; }
function awDiffTile(last, prev, k, label, good, of) {   /* awDiffTile.sd: the side whose window is being drawn */
  var a = awVal(last, k), d = prev ? a - awVal(prev, k) : null, cls = d == null || d === 0 ? "" : (d > 0) === good ? "up" : "down";
  return awTile(label, a + (of ? "<i>/" + of + "</i>" : ""), d == null ? "day " + last.d : d === 0 ? "no change" : sgn(d) + " since day " + prev.d, cls, vpLabel(k, label, awDiffTile.sd));
}
/* a map value of a moe row (units, lostBy, killsBy, bldBy, seenBy, hold) */
function awMap(q, k) { return (q && q[k]) || {}; }
function awMapDiff(a, b) { var out = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { var d = (a[k] || 0) - (b[k] || 0); if (d) out[k] = d; }); return out; }
/* what changed from one day to the next, in plain lines: [{t, good}] */
function awSince(last, prev, sd) {
  var out = [], them = E.OTHER[sd];
  if (!prev) return out;
  var dv = awVal(last, "vp") - awVal(prev, "vp"), de = awVal(last, "evp") - awVal(prev, "evp");
  if (dv) out.push({t: sgn(dv) + " Victory Points for us", good: dv > 0});
  if (de) out.push({t: sgn(de) + " Victory Points for the enemy", good: false});
  var ha = awMap(last, "hold"), hb = awMap(prev, "hold");
  SC.islands.forEach(function (i) {
    var a = ha[i.id] || null, b = hb[i.id] || null; if (a === b) return;
    if (a === sd) out.push({t: "We claimed " + i.name, good: true});
    else if (b === sd) out.push({t: "We lost " + i.name + (a ? " to the enemy" : ""), good: false});
    else if (a === them) out.push({t: "The enemy claimed " + i.name, good: false});
    else out.push({t: i.name + " is unclaimed now", good: true});
  });
  var ud = awMapDiff(awMap(last, "units"), awMap(prev, "units")), ld = awMapDiff(awMap(last, "lostBy"), awMap(prev, "lostBy")), kd = awMapDiff(awMap(last, "killsBy"), awMap(prev, "killsBy"));
  Object.keys(ud).forEach(function (k) { var arrived = ud[k] + (ld[k] || 0); if (arrived > 0) out.push({t: arrived + " " + awName(k) + " joined the force", good: true}); });
  Object.keys(ld).forEach(function (k) { out.push({t: "Lost " + ld[k] + " " + awName(k), good: false}); });
  Object.keys(kd).forEach(function (k) { out.push({t: "Destroyed " + kd[k] + " enemy " + awName(k), good: true}); });
  var bd = awMapDiff(awMap(last, "bldBy"), awMap(prev, "bldBy"));
  Object.keys(bd).forEach(function (k) { var nm = BLD[k] ? BLD[k].name : k; out.push({t: (bd[k] > 0 ? "Built " : "Lost ") + Math.abs(bd[k]) + " " + nm, good: bd[k] > 0}); });
  var bk = awVal(last, "bldKills") - awVal(prev, "bldKills"); if (bk > 0) out.push({t: "Destroyed " + bk + " enemy building" + (bk > 1 ? "s" : ""), good: true});
  var ug = awVal(last, "upg") - awVal(prev, "upg"); if (ug > 0) out.push({t: ug + " new talent" + (ug > 1 ? "s" : ""), good: true});
  var ds = awVal(last, "sup") - awVal(prev, "sup"); if (ds) out.push({t: sgn(ds) + " supply (now " + awVal(last, "sup") + ")", good: ds > 0});
  var di = awVal(last, "inc") - awVal(prev, "inc"); if (di && last.inc != null && prev.inc != null) out.push({t: "Income " + sgn(di) + " supply a day", good: di > 0});
  var dn = awVal(last, "seen") - awVal(prev, "seen"); if (dn && last.seen != null && prev.seen != null) out.push({t: "Enemy units in sight " + sgn(dn) + " (now " + awVal(last, "seen") + ")", good: dn > 0});
  return out;
}
function awPlace(v, place) {
  if (!place) return "";
  var b = (v.bases || []).filter(function (q) { return q.id === place; })[0]; if (b) return b.name;
  if (String(place).indexOf("isl:") === 0) { var i = SC.islands.filter(function (q) { return q.id === place.slice(4); })[0]; return i ? i.name : place; }
  return "the coast";
}
function onIsl(isl, x, y) { return isl.cells.some(function (c) { return c[0] === x && c[1] === y; }); }

function assessHtml(plan, o) {
  fix(plan);
  var v = o.view || {}, m = v.moe || [], sd = o.side, them = E.OTHER[sd], last = m[m.length - 1] || null, prev = m[m.length - 2] || null; awDiffTile.sd = sd;
  var h = '<div class="assess aw"><div class="awhead"><div><p class="kick">' + flagTag(sd) + "A5/A9</p><h2>Analysis Window</h2></div>";
  if (!last) return h + '</div><p class="note">The first numbers come in after day 1.</p></div>';
  var R = awState(o.aw, m), aw = R.aw, mr = m.filter(function (q) { return q.d >= R.from && q.d <= R.to; });
  var rl = mr[mr.length - 1] || last, rb = null;   /* last day in range, and the day before the range (for range totals) */
  m.forEach(function (q) { if (q.d < R.from) rb = q; });
  /* the toolbar: day range (two sliders) */
  h += '<div class="awrange">' + (R.hi > R.lo ?
    '<label><small>From</small><input type="range" data-act="p-awfrom" min="' + R.lo + '" max="' + R.hi + '" value="' + R.from + '" aria-label="First day"></label>' +
    '<output class="awrout">Day ' + R.from + " to " + R.to + "</output>" +
    '<label><small>To</small><input type="range" data-act="p-awto" min="' + R.lo + '" max="' + R.hi + '" value="' + R.to + '" aria-label="Last day"></label>' +
    '<button type="button" class="btn sm" data-act="p-awall">All days</button>' : '<output class="awrout">Day ' + R.lo + "</output>") + "</div></div>";
  h += '<nav class="awtabs" role="tablist">' + AW_TABS.map(function (t) { return '<button type="button" role="tab" data-act="p-awtab" data-k="' + t[0] + '" aria-selected="' + (aw.tab === t[0]) + '">' + t[1] + "</button>"; }).join("") + "</nav>";
  var filt = '<div class="awfilt">' + awSeg("p-awseat", AW_SEATS, aw.seat) + awSeg("p-awkind", AW_KINDS, aw.kind) + "</div>";
  var body = "", tab = aw.tab;
  var units = (v.units || []).filter(function (u) { return u.type !== "decoy"; }), enemies = v.enemies || [];
  /* days left counts today. Each day pays at its end, so the last day's supply and XP come too late to spend: one payday fewer */
  var daysLeft = v.over ? 0 : Math.max(0, (v.turns || SC.turns) - (v.turn || last.d) + 1), paydays = Math.max(0, daysLeft - 1);
  var myIsl = SC.islands.filter(function (i) { return v.islands && v.islands[i.id] && v.islands[i.id].holder === sd; });
  var theirIsl = SC.islands.filter(function (i) { return v.islands && v.islands[i.id] && v.islands[i.id].holder === them; });
  var myMain = (v.bases || []).filter(function (b) { return b.side === sd && b.kind === "main"; })[0];

  if (tab === "over") {
    var ratio = last.lost ? (last.kills / last.lost) : null;
    body += '<div class="mtiles">' + awDiffTile(last, prev, "vp", "Victory Points", true) + awDiffTile(last, prev, "evp", "Enemy VP", false) +
      awDiffTile(last, prev, "isl", "Islands claimed", true, SC.islands.length) + awDiffTile(last, prev, "air", "Aircraft left", true) +
      awDiffTile(last, prev, "sup", "Supply", true) + awDiffTile(last, prev, "rp", "Research", true) +
      awDiffTile(last, prev, "seen", "Enemy in sight", true) +
      awTile("Exchange ratio", ratio == null ? (last.kills ? last.kills + ":0" : "0:0") : ratio.toFixed(1) + ":1", "destroyed for each loss") + "</div>";
    /* sustainment check: what supports continued operations */
    var chk = [];
    var supEnd = (v.supply || 0) + (v.income ? v.income.total : awVal(last, "inc")) * paydays, rpEnd = (v.research || 0) + Math.floor(((v.xp || 0) + (v.xpInc || awVal(last, "rinc")) * paydays) / E.XP.bar);
    chk.push({ok: supEnd >= 10, h: "Supply", t: (v.supply || 0) + " on hand, +" + (v.income ? v.income.total : awVal(last, "inc")) + " a day: about " + supEnd + " to spend through day " + (v.turns || SC.turns) + "."});
    chk.push({ok: rpEnd >= 2, h: "Talents", t: (v.research || 0) + " to pick now, +" + (v.xpInc || 0) + " XP a day: about " + rpEnd + " more by the last day."});
    var airLoss = m.length ? awVal(last, "airLost") / m.length : 0, airEnd = Math.max(0, Math.round(awVal(last, "air") - airLoss * daysLeft));
    chk.push({ok: airEnd >= 3, h: "Aircraft", t: awVal(last, "air") + " aircraft, losing " + airLoss.toFixed(1) + " a day: about " + airEnd + " left at the end at this rate."});
    var pd = myIsl.reduce(function (a, i) { return a + E.islandVp(i, v); }, 0) - theirIsl.reduce(function (a, i) { return a + E.islandVp(i, v); }, 0);
    var endM = (v.vp ? v.vp[sd] - v.vp[them] : 0) + pd * Math.max(0, daysLeft) + E.SCORE.end * (myIsl.length - theirIsl.length);
    chk.push({ok: endM > 0, h: "Islands", t: "We have " + myIsl.length + ", the enemy " + theirIsl.length + ". If nothing changes the final margin is about " + sgn(endM) + " VP."});
    /* the same count as the tile above it: as the last day ended (full game review, 2 Jan 2027; the Intel tab has the count right now) */
    var sn0 = awVal(last, "seen");
    chk.push({ok: sn0 > 0, h: "Eyes on the enemy", t: sn0 ? sn0 + " enemy unit" + (sn0 === 1 ? "" : "s") + " in sight as day " + last.d + " ended." : "Nothing in sight as day " + last.d + " ended. Ask the A2 for a drone or a satellite photo."});
    var have = {}; (v.buildings || []).forEach(function (b) { if (b.side === sd) have[b.kind] = (have[b.kind] || 0) + 1; });
    /* only the buildings that make units: an Outpost is a base, and a radar site or a fuel farm is a choice */
    var miss = Object.keys(BLD).filter(function (k) { return E.makes(sd, k).length && !have[k]; });
    chk.push({ok: !miss.length, h: "Production", t: miss.length ? "Not built yet: " + miss.map(function (k) { return BLD[k].name; }).join(", ") + "." : "Every building that makes units stands."});
    var bad = (v.bases || []).filter(function (b) { return b.side === sd && b.runway && b.runway !== "open"; });
    chk.push({ok: !bad.length, h: "Runways", t: bad.length ? bad.map(function (b) { return b.name + " " + b.runway; }).join(", ") + "." : "Every runway is open."});
    var since = awSince(last, prev, sd);
    body += '<div class="awgrid2"><section class="awcard"><h3>Sustainment check</h3><ul class="awchk">' + chk.map(function (c) { return '<li class="' + (c.ok ? "ok" : "watch") + '"><i aria-hidden="true">' + (c.ok ? "✓" : "!") + "</i><b>" + esc(c.h) + "</b><span>" + vpx(esc(c.t), sd) + "</span></li>"; }).join("") + "</ul></section>" +
      '<section class="awcard"><h3>Since yesterday' + (prev ? " <small>day " + prev.d + " to day " + last.d + "</small>" : "") + '</h3>' +
      (prev ? (since.length ? '<ul class="awsince">' + since.map(function (q) { return '<li class="' + (q.good ? "good" : "bad") + '">' + vpx(esc(q.t), / for the enemy$/.test(q.t) ? them : sd) + "</li>"; }).join("") + "</ul>" : '<p class="note">No change.</p>') : '<p class="note">Day ' + last.d + " is the first day of numbers.</p>") + "</section></div>";
    body += '<section class="awcard"><h3>Main effort by day</h3><div class="awme">' + mr.map(function (q) { return '<span' + (q.me ? "" : ' class="none"') + "><small>D" + q.d + "</small>" + esc(q.me ? focusName(q.me) : "None") + "</span>"; }).join("") + "</div></section>";
  }

  if (tab === "forces") {
    body += filt;
    var by = {};
    units.forEach(function (u) { if (!awPass(u.type, aw)) return; var d = U[u.type], r = by[u.type] = by[u.type] || {type: u.type, alive: 0, dmg: 0, air: 0, park: 0, salvos: 0, lost: 0};
      r.alive++; if (u.hp < d.hp) r.dmg++; if (d.kind === "air") { if (u.parked) r.park++; else r.air++; } if (u.salvos) r.salvos += u.salvos; });
    var lb = awMap(rl, "lostBy"); Object.keys(lb).forEach(function (k) { if (!awPass(k, aw)) return; (by[k] = by[k] || {type: k, alive: 0, dmg: 0, air: 0, park: 0, salvos: 0, lost: 0}).lost = lb[k]; });
    var rows = Object.keys(by).map(function (k) { return by[k]; }), so = aw.sort.forces;
    rows.sort(function (a, b) { var x = so.k === "name" ? awName(a.type).localeCompare(awName(b.type)) : so.k === "seat" ? String(U[a.type].seat).localeCompare(String(U[b.type].seat)) : (a[so.k] || 0) - (b[so.k] || 0); return x * so.dir || awName(a.type).localeCompare(awName(b.type)); });
    var th = function (k, l) { return '<th><button type="button" class="awsort" data-act="p-awsort" data-t="forces" data-k="' + k + '"' + (so.k === k ? ' aria-sort="' + (so.dir > 0 ? "ascending" : "descending") + '"' : "") + ">" + l + (so.k === k ? (so.dir > 0 ? " ▲" : " ▼") : "") + "</button></th>"; };
    body += '<div class="awgrid2 wide"><section class="awcard"><h3>Your force now <small>' + rows.reduce(function (a, r) { return a + r.alive; }, 0) + " units</small></h3>" +
      (rows.length ? '<div class="mxwrap"><table class="matrix awt"><thead><tr>' + th("name", "Unit") + th("seat", "Seat") + th("alive", "Alive") + th("dmg", "Damaged") + th("air", "Airborne") + th("park", "Parked") + th("salvos", "Salvos") + th("lost", "Lost") + "</tr></thead><tbody>" +
        rows.map(function (r) { return '<tr><th><span class="awpic">' + awPic(r.type, sd) + "</span>" + esc(awName(r.type)) + "</th><td>" + esc(SEAT_NAME[U[r.type].seat] ? U[r.type].seat : "") + "</td><td><b>" + r.alive + "</b></td><td>" + (r.dmg || "") + "</td><td>" + (r.air || "") + "</td><td>" + (r.park || "") + "</td><td>" + (r.salvos || "") + "</td><td>" + (r.lost || "") + "</td></tr>"; }).join("") + "</tbody></table></div>"
        : '<p class="note">No units match these filters.</p>') + "</section>" +
      '<section class="awcard"><h3>Alive and lost</h3>' + awBars(rows.map(function (r) { return {l: awName(r.type), v: r.alive, b: r.lost, pic: awPic(r.type, sd), tone: "var(--" + sd + ")"}; }), {bl: "lost", empty: "No units match these filters."}) + "</section></div>";
    /* force size by seat over the days, with the kind filter */
    var seatSer = AW_SEATS.slice(1).filter(function (s) { return aw.seat === "all" || aw.seat === s[0]; }).map(function (s, i) {
      return {k: s[0], l: s[1], color: AW_SEAT_C[s[0]], vals: mr.map(function (q) { var t = awMap(q, "units"), n = 0; Object.keys(t).forEach(function (k) { if (U[k] && U[k].seat === s[0] && awPass(k, aw)) n += t[k]; }); return n; })};
    }).filter(function (s) { return !aw.off["seat:" + s.k]; });
    var allSeats = AW_SEATS.slice(1).filter(function (s) { return aw.seat === "all" || aw.seat === s[0]; });
    body += '<figure class="awfig"><figcaption>Units by seat, each day</figcaption><div class="awleg">' + allSeats.map(function (s, i) {
      return '<button type="button" class="awchip" data-act="p-awser" data-k="seat:' + esc(s[0]) + '" aria-pressed="' + !aw.off["seat:" + s[0]] + '" style="--sc:' + AW_SEAT_C[s[0]] + '"><i></i>' + esc(s[1]) + "</button>"; }).join("") + "</div>" +
      awChart(mr, seatSer, {label: "Units by seat"}) + "</figure>";
  }

  if (tab === "econ") {
    var inc = v.income || {total: awVal(last, "inc"), parts: []};
    var upDone = Object.keys((v.upgrades && v.upgrades.done) || {});
    var supEnd2 = (v.supply || 0) + inc.total * paydays;
    body += '<div class="mtiles">' + awTile("", v.supply || 0, "on hand", "", vpLabel("sup", "Supply now", sd)) + awTile("", "+" + inc.total, "a day", "", vpLabel("inc", "Supply income", sd)) + awTile("", v.research || 0, "points", "", vpLabel("rp", "Research now", sd)) + awTile("", "+" + (v.xpInc || 0) + " XP", "a day", "", vpLabel("rinc", "Research income", sd)) +
      awTile("", supEnd2, "if income holds", "", vpLabel("sup", "Supply to the end", sd)) + awTile("Days left", daysLeft, "of " + (v.turns || SC.turns)) + awTile("Talents", upDone.length, "picked") + awTile("Buildings", (v.buildings || []).filter(function (b) { return b.side === sd; }).length, "standing") + "</div>";
    body += '<div class="awgrid2"><section class="awcard"><h3>Where tomorrow\'s supply comes from</h3>' + awBars((inc.parts || []).map(function (p) { var mm = /^(.*) (\d+)(?: \((.*)\))?$/.exec(p) || [p, p, 0];
      return {l: mm[1].charAt(0).toUpperCase() + mm[1].slice(1) + (mm[3] ? " (" + mm[3] + ")" : ""), v: +mm[2], tone: "var(--d250-gold,#f1be48)"}; }).filter(function (r) { return r.v || /fire/.test(r.l); }), {empty: "No income."}) + "</section>" +
      awToggleChart(mr, ["sup", "inc", "rp", "rinc"], sd, aw, "Supply and research, each day", null, null, true) + "</div>";
    var bk = {}; (v.buildings || []).forEach(function (b) { if (b.side !== sd) return; (bk[b.kind] = bk[b.kind] || []).push(awPlace(v, b.place)); });
    body += '<div class="awgrid2"><section class="awcard"><h3>Buildings</h3>' + (Object.keys(bk).length ? '<ul class="awlist">' + Object.keys(bk).sort().map(function (k) {
        var S = root.SFUI, pic = S ? S.img(S.itemArt("bld:" + k, sd) || "b-" + k, "", "") : "";
        return '<li><span class="awpic">' + pic + "</span><b>" + esc(BLD[k] ? BLD[k].name : k) + (bk[k].length > 1 ? " x" + bk[k].length : "") + "</b><small>" + esc(bk[k].join(", ")) + "</small></li>"; }).join("") + "</ul>" : '<p class="note">No buildings yet.</p>') + "</section>" +
      '<section class="awcard"><h3>Talents</h3>' + (upDone.length ? '<ul class="awlist">' + upDone.map(function (k) { var u = (E.UPGRADES || {})[k]; return "<li><b>" + esc(u ? u.name : k) + "</b><small>" + (u ? esc(u.text) : "") + "</small></li>"; }).join("") +
        "</ul>" : '<p class="note">No talents yet. The A5/A9 picks them in Modernization.</p>') + "</section></div>";
  }

  if (tab === "isl") {
    var pdx = myIsl.reduce(function (a, i) { return a + E.islandVp(i, v); }, 0), pdt = theirIsl.reduce(function (a, i) { return a + E.islandVp(i, v); }, 0);
    body += '<div class="mtiles">' + awTile("Islands claimed", myIsl.length + "<i>/" + SC.islands.length + "</i>", "ours") + awTile("Enemy islands", theirIsl.length, "islands") +
      awTile("", "+" + pdx, "enemy +" + pdt, "", "Island " + vpi(sd) + " a day") + awTile("", "+" + E.SCORE.end * myIsl.length, "enemy +" + E.SCORE.end * theirIsl.length, "", "End bonus " + vpi(sd)) + "</div>";
    body += '<div class="awisls">' + SC.islands.map(function (i) {
      var hd = v.islands && v.islands[i.id] ? v.islands[i.id].holder : null;
      var gar = units.filter(function (u) { return u.type === "garrison" && !u.aboard && onIsl(i, u.x, u.y); }).length;
      var eh = enemies.filter(function (u) { return onIsl(i, u.x, u.y); });
      var far = myMain ? Math.min.apply(null, i.cells.map(function (c) { return E.dist(myMain.x, myMain.y, c[0], c[1]); })) : null;
      var tl = mr.map(function (q) { var x = awMap(q, "hold")[i.id]; return '<i class="' + (x || "none") + '" title="Day ' + q.d + ": " + (x === sd ? "ours" : x ? "enemy" : "nobody") + '"></i>'; }).join("");
      return '<section class="awcard awisl ' + (hd || "none") + '">' + islPic(i) + "<h3>" + (root.SFUI && root.SFUI.prizeIcon ? root.SFUI.prizeIcon(i) : "") + esc(i.name) + '<span class="awhold">' + (hd === sd ? "Ours" : hd ? "Enemy" : ((v.islands || {})[i.id] || {}).contested === sd ? "Contested" : "Nobody") + "</span></h3>" +
        '<p class="awperk">' + vpx(esc(E.islandPerk(i, v)), sd) + "</p>" +
        '<dl class="awdl"><div><dt>Steps from our Main Base</dt><dd>' + (far == null ? "?" : far) + "</dd></div><div><dt>Our infantry there</dt><dd>" + gar + "</dd></div><div><dt>Enemy in sight there</dt><dd>" + eh.length + "</dd></div></dl>" +
        (mr.some(function (q) { return q.hold; }) ? '<div class="awtl"><small>Who claimed it, day by day</small><div>' + tl + "</div></div>" : "") + "</section>"; }).join("") + "</div>";
    body += awToggleChart(mr, ["isl", "vp", "evp"], sd, aw, "Islands and points, each day");
  }

  if (tab === "combat") {
    var rk = function (k) { return awVal(rl, k) - (rb ? awVal(rb, k) : 0); };
    var ratio2 = rk("lost") ? rk("kills") / rk("lost") : null;
    body += '<div class="mtiles">' + awTile("Enemy destroyed", rk("kills"), "day " + R.from + " to " + R.to) + awTile("Own units lost", rk("lost"), "day " + R.from + " to " + R.to) +
      awTile("Enemy aircraft", rk("airKills"), "destroyed") + awTile("Own aircraft", rk("airLost"), "lost") +
      awTile("Exchange ratio", ratio2 == null ? (rk("kills") ? rk("kills") + ":0" : "0:0") : ratio2.toFixed(1) + ":1", "in these days") +
      awTile("Enemy buildings", rk("bldKills"), "destroyed") + awTile("Own buildings", rk("bldLost"), "lost") +
      awTile("Loss rate", (rk("lost") / Math.max(1, mr.length)).toFixed(1), "own units a day") + "</div>";
    var kb = awMapDiff(awMap(rl, "killsBy"), awMap(rb, "killsBy")), lb2 = awMapDiff(awMap(rl, "lostBy"), awMap(rb, "lostBy"));
    var brs = function (t, side) { return Object.keys(t).filter(function (k) { return awPass(k, aw); }).sort(function (a, b) { return t[b] - t[a]; }).map(function (k) { return {l: awName(k), v: t[k], pic: awPic(k, side), tone: "var(--" + side + ")"}; }); };
    body += filt + '<div class="awgrid2"><section class="awcard"><h3>We destroyed</h3>' + awBars(brs(kb, them), {empty: "No enemy units destroyed in these days."}) + "</section>" +
      '<section class="awcard"><h3>We lost</h3>' + awBars(brs(lb2, sd), {empty: "No losses in these days."}) + "</section></div>";
    body += awToggleChart(mr, ["kills", "lost", "airKills", "airLost"], sd, aw, "Running totals, each day");
  }

  if (tab === "intel") {
    body += filt;
    var sn = {}; enemies.forEach(function (u) { if (!awPass(u.type, aw)) return; sn[u.type] = (sn[u.type] || 0) + 1; });
    var gh = {}; (v.ghosts || []).forEach(function (g) { if (!awPass(g.type, aw)) return; var r = gh[g.type] = gh[g.type] || {n: 0, t: 0}; r.n++; r.t = Math.max(r.t, g.turn || 0); });
    var ebases = (v.bases || []).filter(function (b) { return b.side === them; }), eblds = (v.buildings || []).filter(function (b) { return b.side === them; });
    body += '<div class="mtiles">' + awTile("In sight now", enemies.length, "enemy units") + awTile("Last seen", (v.ghosts || []).length, "out of sight now") +
      awTile("Enemy bases known", ebases.length, "Main Base and Outposts") + awTile("Enemy buildings seen", eblds.length, "") + awDiffTile(last, prev, "evp", "Enemy VP", false) +
      awTile("Enemy islands", theirIsl.length, "claimed now") + awTile("Enemy destroyed", awVal(last, "kills"), "units so far") + awTile("Photos left today", v.satLeft != null ? v.satLeft : v.sat ? 0 : 1, "satellite") + "</div>";
    body += '<div class="awgrid2"><section class="awcard"><h3>Enemy in sight now</h3>' + awBars(Object.keys(sn).sort(function (a, b) { return sn[b] - sn[a]; }).map(function (k) { return {l: awName(k), v: sn[k], pic: awPic(k, them), tone: "var(--" + them + ")"}; }), {empty: "Nothing in sight that matches. Ask the A2 for a drone or a satellite photo."}) + "</section>" +
      '<section class="awcard"><h3>Last seen, out of sight now</h3>' + (Object.keys(gh).length ? '<ul class="awlist">' + Object.keys(gh).sort(function (a, b) { return gh[b].n - gh[a].n; }).map(function (k) { return '<li><span class="awpic">' + awPic(k, them) + "</span><b>" + gh[k].n + " " + esc(awName(k)) + "</b><small>last seen day " + gh[k].t + "</small></li>"; }).join("") + "</ul>" : '<p class="note">No old sightings.</p>') + "</section></div>";
    body += '<div class="awgrid2"><section class="awcard"><h3>Enemy bases and buildings</h3>' + (ebases.length || eblds.length ? '<ul class="awlist">' + ebases.map(function (b) { return "<li><b>" + esc(b.name) + "</b><small>" + esc(b.out ? "Destroyed" : "Runway " + (b.runway === "unknown" ? "not seen today" : b.runway)) + "</small></li>"; }).join("") +
        eblds.map(function (b) { return "<li><b>" + esc(BLD[b.kind] ? BLD[b.kind].name : b.kind) + "</b><small>" + esc(E.placeOf ? E.placeOf(b.x, b.y) : "") + "</small></li>"; }).join("") + "</ul>" : '<p class="note">No enemy base or building found yet.</p>') + "</section>" +
      awToggleChart(mr, ["seen", "evp", "kills"], sd, aw, "What we see, each day", null, null, true) + "</div>";
  }

  if (tab === "inj") {
    /* every inject so far, the newest first (Captain Russell, 25 Dec 2026: they left the Actions list) */
    var inj = (v.injects || []).slice().sort(function (a, b) { return b.turn - a.turn; });
    body += inj.length ? '<div class="awinj">' + inj.map(function (i) {
      var on = (v.effects || []).filter(function (q) { return q.k === i.k && q.to >= v.turn && q.from <= v.turn; })[0];
      return '<article class="awcard">' + root.SFUI.img(root.SFUI.injectArt(i, sd), "", "") + '<div><small>Day ' + i.turn + (on ? ' <b class="awon">In effect through day ' + Math.min(on.to, v.turns || SC.turns) + "</b>" : "") + "</small><h3>" + esc(i.name) + "</h3><p>" + esc(i.text) + "</p></div></article>"; }).join("") + "</div>"
      : '<p class="note">No injects yet.</p>';
  }

  if (tab === "trend") {
    body += '' + awToggleChart(mr, AW_SER.map(function (s) { return s.k; }), sd, aw, "", aw.on, "p-awtr");
    var on = AW_SER.filter(function (s) { return aw.on[s.k]; }), first = mr[0];
    if (on.length) body += '<div class="mxwrap"><table class="matrix awt"><thead><tr><th>Measure</th><th>Day ' + first.d + "</th><th>Day " + rl.d + "</th><th>Change</th><th>Highest</th><th>Lowest</th></tr></thead><tbody>" + on.map(function (s) {
      var vs = mr.map(function (q) { return awVal(q, s.k); }), a = vs[0], z = vs[vs.length - 1], mx = Math.max.apply(null, vs), mn = Math.min.apply(null, vs);
      var dmx = mr[vs.indexOf(mx)].d, dmn = mr[vs.indexOf(mn)].d;
      return '<tr><th><i class="awsw" style="background:' + awColor(s, sd) + '"></i>' + vpLabel(s.k, s.l, sd) + "</th><td>" + a + "</td><td>" + z + "</td><td>" + sgn(z - a) + "</td><td>" + mx + " <small>day " + dmx + "</small></td><td>" + mn + " <small>day " + dmn + "</small></td></tr>"; }).join("") + "</tbody></table></div>";
  }

  if (tab === "table") {
    var cols = [["d", "Day"], ["me", "Main effort"], ["vp", "VP"], ["evp", "Enemy VP"], ["isl", "Islands"], ["air", "Aircraft"], ["force", "Units"], ["airLost", "Aircraft lost"], ["lost", "Units lost"], ["kills", "Destroyed"],
      ["sup", "Supply"], ["inc", "Income"], ["rp", "Research"], ["seen", "In sight"], ["bld", "Buildings"], ["upg", "Talents"]];
    var ts = aw.sort.table, rows2 = mr.slice();
    rows2.sort(function (a, b) { var x = ts.k === "me" ? focusName(a.me).localeCompare(focusName(b.me)) : awVal(a, ts.k) - awVal(b, ts.k); return x * ts.dir || a.d - b.d; });
    body += '<div class="mxwrap"><table class="matrix moet awt"><thead><tr>' + cols.map(function (c) {
      return '<th><button type="button" class="awsort" data-act="p-awsort" data-t="table" data-k="' + c[0] + '"' + (ts.k === c[0] ? ' aria-sort="' + (ts.dir > 0 ? "ascending" : "descending") + '"' : "") + ">" + (c[0] === "vp" ? vpi(sd) : c[0] === "evp" ? "Enemy " + vpi(E.OTHER[sd]) : c[0] === "sup" ? '<span role="img" aria-label="Supply" title="Supply">' + root.SFUI.SUP_I + "</span>" : c[0] === "inc" ? root.SFUI.SUP_I + " income" : c[0] === "rp" ? '<span role="img" aria-label="Research points" title="Research points">' + root.SFUI.RP_I + "</span>" : c[1]) + (ts.k === c[0] ? (ts.dir > 0 ? " ▲" : " ▼") : "") + "</button></th>"; }).join("") + "</tr></thead><tbody>" +
      rows2.map(function (q) { return "<tr><th>" + q.d + "</th><td>" + esc(q.me ? focusName(q.me) : "") + "</td>" + cols.slice(2).map(function (c) { return "<td>" + (c[0] in q || c[0] === "force" && q.units ? awVal(q, c[0]) : "") + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  return h + '<div class="awbody">' + body + "</div></div>";
}
/* A line on the main effort: what the plan says for today. */
function callNote(plan, o) {
  fix(plan);
  return "";
}
/* ---------- the debrief (after action review) ---------- */
/* A small record of the game after each day, kept on the White Cell laptop for the replay. */
/* events: the day that led here, for the way each ground unit and boat went */
function snap(g, events) {
  var see = {}, gh = {}, way = {};
  (events || []).forEach(function (e) { if (e.k === "move" && e.way && e.way.length > 2) way[e.unit] = e.way; });
  E.SIDES.forEach(function (s) {
    var v = E.view(g, s), bits = "";
    for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) bits += v.cells[x + "," + y] ? "1" : "0";
    see[s] = bits; gh[s] = v.ghosts.map(function (q) { return [q.type, q.x, q.y]; });
  });
  return {t: g.turn, vp: clone(g.vp), u: g.units.filter(function (u) { return u.alive && u.x != null && !u.aboard; }).map(function (u) { return [u.id, u.type, u.side, u.x, u.y]; }),
    isl: SC.islands.map(function (i) { return g.islands[i.id].holder; }), see: see, gh: gh, way: way};
}
function short(type) { var d = U[type]; return d ? d.eng ? "ENG" : d.tag || d.short : type; }
function miniMap(sn, mode, terrain, extra) {
  /* mode: "truth", "usa" or "china" (what that side saw) */
  var c = 10, h = "", bits = mode === "truth" ? null : sn.see[mode];
  var P = function (x, y) { var m = E.hexMid(x, y); return [m[0] * c, m[1] * c]; };
  if (bits) { var fd = ""; for (var i = 0; i < bits.length; i++) if (bits[i] === "0") fd += "M" + E.hexPts(i % SC.w, Math.floor(i / SC.w)).map(function (q) { return (q[0] * c).toFixed(1) + " " + (q[1] * c).toFixed(1); }).join("L") + "Z"; if (fd) h += '<path class="mfog" d="' + fd + '"/>'; }
  var at = {};
  sn.u.forEach(function (u) {
    if (bits && u[2] !== mode && bits[u[4] * SC.w + u[3]] !== "1") return;
    if (U[u[1]] && U[u[1]].kind === "space") return;
    var k = u[3] + "," + u[4], n = at[k] = (at[k] || 0) + 1; if (n > 3) return;
    h += '<circle class="mu ' + u[2] + '" cx="' + (P(u[3], u[4])[0] + (n - 2) * 2.6) + '" cy="' + P(u[3], u[4])[1] + '" r="2.4"><title>' + esc(NAME[u[2]] + " " + short(u[1])) + "</title></circle>";
  });
  if (bits) (sn.gh[mode] || []).forEach(function (q) { h += '<circle class="mu ghost ' + E.OTHER[mode] + '" cx="' + P(q[1], q[2])[0] + '" cy="' + P(q[1], q[2])[1] + '" r="2.4"><title>Last seen: ' + esc(short(q[0])) + "</title></circle>"; });
  return '<div class="mini">' + terrain + '<svg class="mov" viewBox="0 0 ' + E.mapW() * c + " " + E.mapH() * c + '" aria-hidden="true">' + h + (extra || "") + "</svg></div>";
}
function vpChart(snaps) {
  var W = 560, Hh = 170, pad = 26, max = Math.max(4, Math.max.apply(null, snaps.map(function (s) { return Math.max(s.vp.usa, s.vp.china); })));
  var n = Math.max(1, snaps.length - 1), X = function (i) { return pad + i * (W - pad - 18) / n; }, Y = function (v) { return Hh - pad + 4 - v * (Hh - pad - 10) / max; };
  var h = '<svg class="vpchart" viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="Points after each day">';
  [0, max].forEach(function (v) { h += '<line class="grid" x1="' + pad + '" x2="' + (W - 8) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="ax" x="' + (pad - 4) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + v + "</text>"; });
  snaps.forEach(function (s, i) { if (snaps.length <= 12 || i === 0 || i === snaps.length - 1 || i % 2 === 0) h += '<text class="ax" x="' + X(i) + '" y="' + (Hh - 4) + '" text-anchor="middle">' + (i === 0 ? "Start" : "D" + i) + "</text>"; });
  E.SIDES.forEach(function (sd) {
    h += '<polyline class="vpl ' + sd + '" points="' + snaps.map(function (s, i) { return X(i) + "," + Y(s.vp[sd]); }).join(" ") + '"/>';
    var l = snaps[snaps.length - 1]; h += '<circle class="vpd ' + sd + '" cx="' + X(snaps.length - 1) + '" cy="' + Y(l.vp[sd]) + '" r="3.5"/>';
  });
  return h + "</svg>";
}
/* Where a side's units went, for the debrief map. Each unit's end-of-day spots joined day to day, but drawn so ten days
   stay readable (Captain Russell, 21 Dec 2026: every unit's own line made a tangle): a leg used more than once is one
   line, thicker the more it was used; older days are fainter; ground units are dashed; a dot marks where each unit
   ended the match. The data is the same snapshots as before. */
function tracks(snaps, side, c) {
  var T = Math.max(1, snaps.length - 1), by = {}, legs = {}, ends = [];
  var P = function (x, y) { var m = E.hexMid(x, y); return [(m[0] * c).toFixed(1), (m[1] * c).toFixed(1)]; };
  snaps.forEach(function (s, d) { s.u.forEach(function (u) {
    if (u[2] !== side || !U[u[1]] || U[u[1]].kind === "space") return;
    (by[u[0]] = by[u[0]] || {type: u[1], p: []}).p.push([u[3], u[4], d, s.way && s.way[u[0]]]); }); });
  Object.keys(by).forEach(function (id) {
    var p = by[id].p, air = U[by[id].type].kind === "air";
    for (var i = 1; i < p.length; i++) {
      var a = p[i - 1], b = p[i]; if (a[0] === b[0] && a[1] === b[1]) continue;
      var fw = a[1] * 100 + a[0] <= b[1] * 100 + b[0], k = (fw ? [a[0], a[1], b[0], b[1]] : [b[0], b[1], a[0], a[1]]).join(",") + (air ? "" : "g");
      var g = legs[k] = legs[k] || {way: b[3] || [a, b], n: 0, d: 0, air: air}; g.n++; g.d = Math.max(g.d, b[2]);
    }
    var e = p[p.length - 1]; if (e[2] === T) ends.push(e);
  });
  /* oldest first, so the latest legs sit on top */
  var h = Object.keys(legs).map(function (k) { return legs[k]; }).sort(function (x, y) { return x.d - y.d || x.n - y.n; }).map(function (g) {
    return '<polyline class="trk2 ' + side + (g.air ? "" : " gnd") + '" points="' + g.way.map(function (c) { return P(c[0], c[1]); }).join(" ") + '" style="stroke-width:' + (.3 + .16 * (Math.min(g.n, 6) - 1)).toFixed(2) + ";stroke-opacity:" + (.12 + .88 * g.d / T).toFixed(2) + '"/>';
  }).join("");
  var seen = {};
  ends.forEach(function (e) { var k = e[0] + "," + e[1]; if (seen[k]) return; seen[k] = 1; var m = P(e[0], e[1]);
    h += '<circle class="trkend ' + side + '" cx="' + m[0] + '" cy="' + m[1] + '" r="1.15"/>'; });
  return '<g class="trks">' + h + "</g>";
}
/* the key under the debrief maps */
function trackKey() {
  return '<p class="trkkey"><span><i class="tk tk-old"></i><i class="tk tk-new"></i>Earlier days fainter, later days brighter</span><span><i class="tk tk-thick"></i>Thicker: used more often</span>' +
    '<span><i class="tk tk-gnd"></i>Dashed: ground units</span><span><i class="tk tk-end"></i>Where each unit ended</span><span><i class="tk tk-coa"></i>The COA\'s planned arrows</span></p>';
}
/* Small line charts of the measures of effectiveness. */
function moeChart(m, k, label) {
  var W = 180, Hh = 74, pad = 14, vals = m.map(function (q) { return q[k] || 0; }), max = Math.max(1, Math.max.apply(null, vals));
  var X = function (i) { return pad + i * (W - pad - 8) / Math.max(1, m.length - 1); }, Y = function (v) { return Hh - 14 - v * (Hh - 26) / max; };
  return '<figure class="moec"><figcaption>' + esc(label) + "</figcaption><svg viewBox=\"0 0 " + W + " " + Hh + '" role="img" aria-label="' + esc(label) + '">' +
    '<line class="grid" x1="' + pad + '" x2="' + (W - 6) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/><text class="ax" x="' + (pad - 3) + '" y="' + (Y(max) + 3) + '" text-anchor="end">' + max + "</text>" +
    '<polyline class="vpl moel" points="' + vals.map(function (v, i) { return X(i) + "," + Y(v); }).join(" ") + '"/>' +
    '<text class="ax" x="' + pad + '" y="' + (Hh - 2) + '">D' + (m[0] ? m[0].d : 1) + '</text><text class="ax" x="' + (W - 6) + '" y="' + (Hh - 2) + '" text-anchor="end">D' + (m.length ? m[m.length - 1].d : 1) + "</text></svg></figure>";
}
/* The A9's part of the debrief: the plan against what happened. g is the final game (full on the White Cell laptop;
   a seat gets its own side's moe, and mainEffort list). */
function a9Html(g, plan, s) {
  var c = pickedCoa(plan), pk = plan.pick, m = (g.moe && g.moe[s]) || [], last = m[m.length - 1] || {};
  var me = g.me && g.me[s] ? g.me[s] : (g.history || []).map(function (h) { return h.orders && h.orders[s] ? h.orders[s].mainEffort : null; });
  var won = g.winner === s ? "Won" : g.winner === "draw" ? "Draw" : "Lost", margin = g.vp[s] - g.vp[E.OTHER[s]];
  var h = '<div class="a9side"><p class="ph">' + flagTag(s) + (c ? esc(coaTitle(c, pk.coa)) + " <small>(" + esc(optText(s, basesOf(plan, s), c.sch, c.opt)) + (pk.perk ? "; perk: " + esc(E.perkInfo(pk.perk).name) : "") + ")</small>" : "No COA locked in") + "</p>";
  var dash = function (v) { return v != null ? v : "–"; };
  h += '<div class="mxwrap"><table class="matrix a9t"><thead><tr><th>Result</th><th>' + vpi(s) + ' margin</th><th>Islands at the end</th><th>Own units lost</th><th>Enemy destroyed</th></tr></thead><tbody>' +
    "<tr><td><b>" + won + "</b></td><td>" + sgn(margin) + "</td><td>" + dash(last.isl) + "</td><td>" + dash(last.lost) + "</td><td>" + dash(last.kills) + "</td></tr></tbody></table></div>";
  if (m.length > 1) h += '<div class="moecs">' + moeChart(m, "isl", "Islands claimed") + moeChart(m, "air", "Aircraft left") + moeChart(m, "kills", "Enemy destroyed") + moeChart(m, "lost", "Own units lost") + "</div>";
  /* the same chips as the Analysis Window: they wrap, so a 15 day match fits a phone and the printed page */
  if (m.length) h += '<p class="melab">Main effort by day</p><div class="awme">' + m.map(function (q, i) { return "<span" + (me[i] ? "" : ' class="none"') + "><small>D" + q.d + "</small>" + esc(me[i] ? focusName(me[i]) : "None") + "</span>"; }).join("") + "</div>";
  return h + "</div>";
}
/* d: {game (the final state), snaps, plans {usa, china}, side (null = White Cell), turn (replay turn index), edit (seats may type the team notes)} */
function aarHtml(d) {
  var g = d.game, snaps = d.snaps || [], terrain = d.terrain || "", sides = d.side ? [d.side] : E.SIDES;
  sides.forEach(function (s) { fix(d.plans[s]); });
  var h = '<div class="aarhead"><h2>After action review</h2><div class="row"><button type="button" class="btn go" data-act="p-print">Print or save as PDF</button></div></div>';
  h += '<div class="aargrid">';
  h += '<section class="card"><h3>Result</h3><p class="big">' + esc(E.resultOf(g)) + "</p><p>" + E.SIDES.map(function (s) { return '<span class="sc ' + s + '"><b>' + NAME[s] + "</b> " + vpi(s) + " " + g.vp[s] + "</span>"; }).join(" ") +
    '</p><div class="aarisl">' + SC.islands.map(function (i) { var hd = g.islands[i.id].holder; return '<p class="ist ' + (hd || "none") + '">' + islPic(i) + "<span><b>" + esc(i.name) + "</b><small>" + (hd ? NAME[hd] : g.islands[i.id].contested ? NAME[g.islands[i.id].contested] + " Outpost, contested" : "Unclaimed") + "</small></span></p>"; }).join("") + "</div></section>";
  h += '<section class="card"><h3>Points over time</h3>' + (snaps.length > 1 ? vpChart(snaps) : '<p class="note">No days played.</p>') + "</section>";
  h += "</div>";
  h += '<section class="card a9"><h3>A9 assessment: the plan against what happened</h3>' +
    sides.map(function (s) { return a9Html(g, d.plans[s], s); }).join("") + "</section>";
  if (snaps.length > 1) {
    var last = snaps[snaps.length - 1];
    h += '<section class="card aartrk"><h3>The COA against what happened</h3><p class="note">Did the play follow the plan?</p>' + trackKey() + '<div class="aarmaps">' + sides.map(function (s) {
      var c = pickedCoa(d.plans[s]);
      return '<figure><figcaption>' + flagTag(s) + (c ? esc(coaTitle(c, d.plans[s].pick.coa)) : "No COA locked in") + "</figcaption>" +
        miniMap({u: [], see: last.see, gh: {}}, "truth", terrain, tracks(snaps, s, 10) + planDefs() + arrowSvg(c && expand(s, c, basesOf(d.plans[s], s)), s, "ghost")) + "</figure>";
    }).join("") + "</div></section>";
    var ti = Math.max(1, Math.min(snaps.length - 1, d.turn || snaps.length - 1)), sn = snaps[ti];
    h += '<section class="card aarrep"><h3>Replay: what each side saw next to the truth</h3><div class="row"><label class="fld inline">After day <input type="range" min="1" max="' + (snaps.length - 1) + '" value="' + ti + '" data-act="p-turn" aria-label="Turn"></label><b class="tnum">' + ("Day " + ti) + "</b></div>" +
      '<div class="aarmaps three">' + (d.side ? [d.side, "truth"] : ["usa", "truth", "china"]).map(function (m) {
        return "<figure><figcaption>" + (m === "truth" ? "The truth" : flagPic(m) + "What " + (m === "usa" ? "the USA" : NAME[m]) + " saw") + "</figcaption>" + miniMap(sn, m, terrain) + "</figure>";
      }).join("") + "</div>" + (d.events && d.events[ti] && root.SFUI ? '<ol class="log aarlog">' + root.SFUI.logHtml(d.events[ti], false, "Nothing seen today.") + "</ol>" : "") + "</section>";
  }
  var inj = g.injects || [];
  h += '<section class="card"><h3>Injects</h3>' + (inj.length ? '<ul class="injlist">' + inj.map(function (i) { return "<li><b>Day " + i.turn + ":</b> " + esc(i.name) + (i.to && i.to !== "both" ? " (" + NAME[i.to] + ")" : "") + "</li>"; }).join("") + "</ul>" : '<p class="note">No injects this match.</p>');
  h += '<p class="note">How did your play change after each inject?</p></section>';
  h += '<section class="card"><h3>Team discussion</h3><p class="note">What went well, what didn\'t, and why. Not scored.</p>';
  sides.forEach(function (s) {
    var p = d.plans[s];
    h += '<div class="aardisc"><p class="ph">' + flagTag(s) + "</p>" + AAR_AREAS.map(function (a) {
      var ok = d.edit && d.edit[s];
      return '<div class="aarrow"><b>' + a[1] + "</b>" + ["good", "bad"].map(function (k) {
        var path = "aar." + a[0] + "." + k, v = p.aar[a[0]][k];
        return ok ? '<textarea class="textin" rows="2" maxlength="400" data-pf="' + path + '" data-side="' + s + '" placeholder="' + (k === "good" ? "Went well" : "Didn't go well") + '">' + esc(v) + "</textarea>"
          : '<p class="' + k + '"><small>' + (k === "good" ? "Went well" : "Didn't go well") + "</small> " + para(v) + "</p>";
      }).join("") + "</div>";
    }).join("") + "</div>";
  });
  h += "</section>";
  h += '<section class="card aaropord"><h3>The plans</h3><div class="aarmaps">' + sides.map(function (s) { return briefDoc(d.plans[s], s); }).join("") + "</div></section>";
  return h;
}
function planDefs() { return "<defs>" + E.SIDES.map(function (s) { return '<marker id="ah-' + s + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path class="ahd ' + s + '" d="M0 0L10 5L0 10z"/></marker>'; }).join("") + "</defs>"; }

/* ---------- the screen glue shared by the seat screen, the White Cell console and test mode ----------
   o: {plan(side), seats(side), phase(), side(), send(side, path, value), redraw(), aarEl, aarData(turn),
       view(side) (the side's engine view), orders(side) (its draft), setOrder(side, field, value) (a team order), noGate(), onBriefClose(), toMap() (true when closing the planning room leads to the map before day 1), hold() (text for the planning room's disabled button while it may not close)} */
function screen(o) {
  var st = {turn: null, tab: null, slot: "main", msg: "", cell: null, tkey: null, ew: "ml", show: null, tent: {coa: null, perk: null, first: null}}, pending = {}, timers = {}, TER = null;
  /* own ids for the planning maps' fills: the browser drops a fill whose twin sits in the hidden game map */
  function ter() { return root.SFUI && root.SFUI.terrainSvg ? root.SFUI.terrainSvg().replace(/(id="|url\(#)(t[A-Z]\w+)/g, "$1$2-p") : ""; }
  function sd(el) { return (el && el.dataset && el.dataset.side) || (briefAt && briefAt.side) || o.side(); }
  function put(side, path, v, now) {
    var plan = o.plan(side); if (!plan) return;
    var f = field(path); if (f && f.max == null) { applyPatch(plan, o.seats(side), o.phase(), path, v, side); }
    else setPath(plan, path, v);
    pending[side + "|" + path] = {v: v, at: Date.now()};
    clearTimeout(timers[side + path]);
    if (now) o.send(side, path, v); else timers[side + path] = setTimeout(function () { o.send(side, path, v); }, 350);
  }
  /* Keep what this screen just typed when an older copy comes back from the White Cell laptop. */
  function merge(side, plan) {
    fix(plan);
    Object.keys(pending).forEach(function (k) {
      var p = k.split("|"); if (p[0] !== side) return;
      var e = pending[k]; if (Date.now() - e.at > 4000 || JSON.stringify(getPath(plan, p[1])) === JSON.stringify(e.v)) { delete pending[k]; return; }
      setPath(plan, p[1], e.v);
    });
    return plan;
  }
  /* A change to one block of a COA sends the whole COA. */
  function coaEdit(side, n, fn, now) {
    var plan = o.plan(side); if (!plan) return; fix(plan);
    var c = plan.coas[n]; if (!c) return;
    c = clone(c); fn(c); put(side, "coas." + n, c, now);
  }
  function onField(t, fin) {
    if (t.dataset.pf) return put(sd(t), t.dataset.pf, t.value, fin);
    if (t.dataset.coa != null) {
      var n = +t.dataset.coa, k = t.dataset.k, i = +t.dataset.i;
      coaEdit(sd(t), n, function (c) { c[k] = t.value; }, fin);
    }
  }
  function listen(el) {
    el.addEventListener("input", function (e) { var t = e.target; if (!t.dataset) return;
      if ((t.dataset.pf || t.dataset.coa != null) && t.tagName !== "SELECT") onField(t, false);
      if (t.dataset.act === "p-turn") { st.turn = +t.value; drawAar(); }
      if (t.dataset.act === "p-awfrom" || t.dataset.act === "p-awto") { var ro = t.closest(".awrange"), oth = ro && ro.querySelector('[data-act="' + (t.dataset.act === "p-awfrom" ? "p-awto" : "p-awfrom") + '"]'), out = ro && ro.querySelector(".awrout");
        if (out && oth) { var f = t.dataset.act === "p-awfrom" ? +t.value : +oth.value, z = t.dataset.act === "p-awto" ? +t.value : +oth.value; out.textContent = "Day " + Math.min(f, z) + " to " + Math.max(f, z); } }
    });
    el.addEventListener("change", function (e) { var t = e.target; if (!t.dataset) return;
      if (t.dataset.pf || t.dataset.coa != null) onField(t, true);
      if (t.dataset.act === "p-awfrom" || t.dataset.act === "p-awto") awAct(t.dataset.act, t); });
  }
  /* Planning: the planning room fills the screen on every seat. */
  var briefAt = null;
  function briefBody(side, only) {
    var plan = o.plan(side);
    return planHtml(plan, side, {seats: only ? [] : o.seats(side), phase: o.phase(), tab: st.tab || (only ? "decide" : null), tent: st.tent, terrain: ter(), slot: st.slot, msg: st.msg, cell: st.cell, tkey: st.tkey, ew: st.ew, show: st.show, trs: st.trs, tip: st.tip, hat: !only && o.hatBar ? o.hatBar() : "", fd: !only && !!o.forceDev, pins: !!o.pin, clock: o.clock ? o.clock() : null});
  }
  function phasesSeen(now) { try { if (now) sessionStorage.setItem("d250-storm-front-phases", "1"); return !!sessionStorage.getItem("d250-storm-front-phases") || !!st.met; } catch (e) { return !!st.met; } }
  function brief(side, only) {
    var plan = o.plan(side); if (!plan) return;
    /* Once the COA and the perk are locked in, the planning room only opens to read them. */
    if (!only && planDone(plan)) only = true;
    briefAt = {side: side, only: !!only, kind: "plan"};
    if (only) st.tab = "decide";
    /* the three phases come up first, once per tab */
    else if (!st.tab && !phasesSeen()) st.tab = "phases";
    showDoc(briefBody(side, only), "coabrief full", only ? (o.toMap && o.toMap() ? "Go to the map" : "Close") : "Start planning");
    briefAt = {side: side, only: !!only, kind: "plan"};
    gate();
  }
  /* close the planning room (day 1 began): the held room only, a read view opened from the map stays */
  function closeRoom() { var dl = document.getElementById("sfDoc"); if (dl && dl.open && briefAt && briefAt.kind === "plan") dl.close(); }
  function assess(side) {
    var plan = o.plan(side); if (!plan) return;
    showDoc(assessHtml(plan, {side: side, seats: o.seats(side), phase: o.phase(), view: o.view ? o.view(side) : null, aw: st.aw || (st.aw = {})}), "assessdoc", "Close");
    briefAt = {side: side, only: true, kind: "assess"};
  }
  /* A new copy of the plan arrived: redraw the open planning room (or assessment) in place, keeping the caret. */
  function refresh() {
    var dl = document.getElementById("sfDoc"); if (!dl || !dl.open || !briefAt) return;
    if (!o.plan(briefAt.side)) return;
    if (briefAt.kind === "plan") {
      /* The COA is locked in: the planning room stays open on the locked COA, zoomed in with its perk and map,
         until the seat goes to the map (Captain Russell, 20 Dec 2026: it closed at once before). */
      var ap = o.plan(briefAt.side);
      if (planDone(ap) && !briefAt.only) {
        var ls = briefAt.side;
        briefAt.only = true; st.tab = "decide";
        var cb = dl.querySelector("[data-close]"); if (cb) { cb.disabled = false; cb.title = ""; cb.textContent = "Go to the map"; }
        if (root.SFFX) root.SFFX.banner("Planning done", schName(activeCoa(ap)) + " with " + E.perkInfo(activePerk(ap)).name, ls);
      }
    }
    var a = document.activeElement, keep = a && dl.contains(a) && a.dataset && (a.dataset.pf || a.dataset.coa != null) && a.tagName !== "SELECT" ? {sel: a.dataset.pf ? '[data-pf="' + a.dataset.pf + '"]' : '[data-coa="' + a.dataset.coa + '"][data-k="' + a.dataset.k + '"]', s: a.selectionStart, v: a.value} : null;
    var box = dl.querySelector(".sfdoc-in"), scr = dl.scrollTop;
    var html = briefAt.kind === "plan" ? briefBody(briefAt.side, briefAt.only) : assessHtml(o.plan(briefAt.side), {side: briefAt.side, seats: o.seats(briefAt.side), phase: o.phase(), view: o.view ? o.view(briefAt.side) : null, aw: st.aw || (st.aw = {})});
    var inner = box && box.firstElementChild; if (!inner) return;
    var tmp = document.createElement("div"); tmp.innerHTML = ecx(html);
    inner.replaceWith(tmp.firstElementChild);
    dl.scrollTop = scr;
    if (keep) { var el = dl.querySelector(keep.sel); if (el) { el.value = keep.v; el.focus(); try { el.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
    dl.classList.add("still");
    replant();
    gate();
    if (o.fdRoom) o.fdRoom();
  }
  /* The way to the map opens once a COA and a perk are locked in (the planning room closes by itself then). While it
     can't be used, the button is gone and a short status line says when the map opens (Captain Russell, 21 Dec 2026:
     a greyed out Start planning floating over the steps did nothing and confused). */
  /* Every step fits the window, so nobody scrolls in the planning room (full game review, 1 Jan 2027): a side column that is
     taller than the room over the bottom bar is drawn a little smaller, and what still runs under the bar (the band across
     the top wraps to another line in some windows) comes off the map's size. Measured again after every change. */
  function fitSide(r, sel, foot, top) {
    var e = r.querySelector(sel); if (!e) return; e.style.zoom = "";
    if (root.innerWidth <= 1000) return;
    for (var z = 1, n = 0; n < 3; n++) {
      var q = e.getBoundingClientRect(), space = foot - 4 - (q.top + top);
      if (space < 120 || q.height <= space || z <= .72) return;
      z = Math.max(.72, Math.floor(1000 * z * space / q.height) / 1000); e.style.zoom = z;
    }
  }
  function fitRoom() {
    var dl = document.getElementById("sfDoc"), r = dl && dl.open && dl.querySelector(".planroom"), b = r && r.querySelector(".prbar"); if (!b) return;
    var c = r.querySelector(".pmapc"), foot = b.getBoundingClientRect().top;
    r.style.removeProperty("--pfx");
    if (c && root.innerWidth > 1000) { var over = Math.ceil(c.getBoundingClientRect().bottom + dl.scrollTop + 4 - foot); if (over > 0) r.style.setProperty("--pfx", Math.min(over, 160) + "px"); }
    fitSide(r, ".pside", foot, dl.scrollTop); fitSide(r, ".tpanel", foot, dl.scrollTop);
  }
  function fitPane() { var dl = document.getElementById("sfDoc"), r = dl && dl.open && dl.querySelector(".planroom"), b = r && r.querySelector(".prbar"); if (b) fitSide(r, ".tpanel", b.getBoundingClientRect().top, dl.scrollTop); }
  root.addEventListener && root.addEventListener("resize", fitRoom);
  function gate() {
    fitRoom();
    var dl = document.getElementById("sfDoc"), b = dl && dl.querySelector("[data-close]"), w = dl && dl.querySelector(".prhint");
    var wait = function (txt) {
      if (!b) return;
      b.hidden = !!txt; if (txt) b.disabled = true;
      /* said once, in the bottom bar, when planning is done and nothing else is left to do */
      if (w && txt && planDone(o.plan(briefAt.side))) w.textContent = txt;
      if (b.parentNode && b.parentNode.classList) b.parentNode.classList.toggle("waiting", !!txt);
    };
    /* o.hold(): while the White Cell's planning clock runs, the planning room stays open on every seat and has no way
       to the map (Captain Russell, 20 Dec 2026: no map until day 1) */
    var hd = b && briefAt && briefAt.kind === "plan" && o.hold ? o.hold() : "";
    if (hd) return wait(hd);
    if (!b || !briefAt || briefAt.only || briefAt.kind !== "plan") { if (b && b.hidden) { wait(""); b.disabled = false; } return; }
    var pk = planDone(o.plan(briefAt.side));
    /* test mode, one staff seat alone: nobody here can lock in a COA or a perk, so the way to the map stays open */
    if (pk || (o.noGate && o.noGate())) { wait(""); b.disabled = false; b.title = ""; b.textContent = "Go to the map"; return; }
    wait("The map opens once a COA and a perk are locked in.");
  }
  /* Pins on the planning maps (Captain Russell, 24 Dec 2026), as on the game map: Drop pin or the P key and then a
     right click, or Alt + right click, drops one in the seat's color, the whole staff sees it whatever step they are on, and it fades by itself. A redraw
     of the room puts the live pins back where they were in their fade. */
  var pins = [];
  function planRoom() { var dl = document.getElementById("sfDoc"); return dl && dl.open && briefAt && briefAt.kind === "plan" ? dl : null; }
  function pinMode(on) {
    st.pinning = !!on; var dl = planRoom(); if (!dl) return;
    dl.classList.toggle("pinning", st.pinning);
    dl.querySelectorAll(".pmpin").forEach(function (b) { b.setAttribute("aria-pressed", String(st.pinning)); b.classList.toggle("on", st.pinning); });
  }
  function plant(p) {
    var dl = planRoom(), c = dl && dl.querySelector('.pmap.insp [data-x="' + p.x + '"][data-y="' + p.y + '"]'), host = c && c.closest(".pmapc");
    if (!host) return false;
    var age = Date.now() - p.at, out = age >= root.SFUI.PIN_MS;
    p.el.style.setProperty("--age", (out ? age - root.SFUI.PIN_MS : age) / 1000 + "s");
    p.el.classList.toggle("out", out);
    root.SFUI.placePin(p.el, host, c); return true;
  }
  function replant() { pins.forEach(plant); if (st.pinning) pinMode(true); }
  /* true when the planning room is open and took the pin; the page shows it on the game map otherwise */
  function showPin(x, y, seat, name) {
    if (!planRoom()) return false;
    var p = {x: x, y: y, at: Date.now(), el: root.SFUI.makePin(x, y, seat, name)};
    if (!plant(p)) return false;
    pins.push(p);
    setTimeout(function () { p.el.style.setProperty("--age", "0s"); p.el.classList.add("out"); }, root.SFUI.PIN_MS);
    setTimeout(function () { pins.splice(pins.indexOf(p), 1); p.el.remove(); }, root.SFUI.PIN_MS + 1200);
    return true;
  }
  if (o.pin) document.addEventListener("keydown", function (e) {
    var t = e.target, typing = t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable);
    if (!planRoom() || typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === "p") { e.preventDefault(); e.stopImmediatePropagation(); pinMode(!st.pinning); }
    else if (e.key === "Escape" && st.pinning) { e.preventDefault(); e.stopImmediatePropagation(); pinMode(false); }
  }, true);
  /* Analysis Window controls: tabs, filters, series toggles, sorting and the day range; kept in st.aw */
  function awAct(a, t) {
    var aw = st.aw || (st.aw = {}), k = t.dataset.k;
    if (a === "p-awtab") aw.tab = k;
    else if (a === "p-awseat") aw.seat = k;
    else if (a === "p-awkind") aw.kind = k;
    else if (a === "p-awser") { aw.off = aw.off || {}; aw.off[k] = !aw.off[k]; }
    else if (a === "p-awtr") { aw.on = aw.on || {}; aw.on[k] = !aw.on[k]; }
    else if (a === "p-awall") { aw.from = null; aw.to = null; }
    else if (a === "p-awfrom" || a === "p-awto") {
      var lo = +t.min, hi = +t.max, val = +t.value;
      if (a === "p-awfrom") { aw.from = val <= lo ? null : val; if (aw.to != null && val > aw.to) aw.to = val; }
      else { aw.to = val >= hi ? null : val; if (aw.from != null && val < aw.from) aw.from = val; }
    } else if (a === "p-awsort") {
      var tb = t.dataset.t; aw.sort = aw.sort || {}; var cur = aw.sort[tb] || {};
      aw.sort[tb] = {k: k, dir: cur.k === k ? -cur.dir : (k === "d" || k === "name" || k === "seat" || k === "me" ? 1 : -1)};
    }
    var sel = '[data-act="' + a + '"]' + (k != null ? '[data-k="' + k + '"]' : "") + (t.dataset.t ? '[data-t="' + t.dataset.t + '"]' : "");
    refresh();
    var dl = document.getElementById("sfDoc"), el = dl && dl.querySelector(sel); if (el && el.focus) el.focus();
  }
  function act(a, t) {
    var side = sd(t), plan = side && o.plan(side), n = t.dataset && t.dataset.n !== undefined && t.dataset.n !== "" ? +t.dataset.n : null;
    if (a === "p-brief") { brief(side); return true; }
    /* the locked-in COA over the live map, on and off (Captain Russell, 22 Dec 2026); the page redraws */
    if (a === "p-read") { st.cov = !st.cov; return true; }
    if (a === "p-lew") { st.lew = t.dataset.w || null; o.redraw(); return true; }
    if (a === "p-a5") { assess(side); return true; }
    /* anything else picked in the room puts Force Development away, as on the game screen */
    if (o.fdClose && a !== "p-fd" && a !== "p-md" && a.indexOf("p-") === 0) o.fdClose();
    if (a === "p-pin") { pinMode(!st.pinning); return true; }
    /* two buttons, one for each window (Captain Russell, 25 Dec 2026) */
    if (a === "p-fd") { if (o.forceDev) o.forceDev(t.dataset.item || null, "buy"); return true; }
    if (a === "p-md") { if (o.forceDev) o.forceDev(null, "tree"); return true; }
    /* the Analysis Window's own controls (wave 18): screen state only, never sent */
    if (/^p-aw/.test(a)) { awAct(a, t); return true; }
    if (!plan) return false;
    fix(plan);
    /* a tile this seat can't change still explains itself */
    if (t.getAttribute && t.getAttribute("aria-disabled")) { if (t.dataset.tip) st.tip = t.dataset.tip; refresh(); return true; }
    if (a === "p-tab") { if (st.tab === "phases") { st.met = true; phasesSeen(true); } st.tab = t.dataset.tab; st.trs = null; st.msg = ""; st.cell = null; st.tip = null; refresh(); return true; }
    if (a === "p-tip" || a === "p-unit") { var tk = t.dataset.tip; st.tip = st.tip === tk ? null : tk; st.cell = null; refresh(); return true; }
    if (a === "p-cell") { st.tip = null; var cx = +t.dataset.x, cy = +t.dataset.y; st.cell = (st.cell && st.cell[0] === cx && st.cell[1] === cy) ? null : [cx, cy]; refresh(); return true; }
    if (a === "p-show") { var shc = (o.plan(side) || {coas: []}).coas[n]; st.show = n; st.cell = null; st.tkey = null; st.tip = shc && shc.sch ? "coa:" + shc.sch : null; refresh(); return true; }
    if (a === "p-ew") { st.ew = t.dataset.w; refresh(); return true; }
    /* the Modernization step's own side switch: screen state only, never sent */
    if (a === "p-trs") { st.trs = t.dataset.w === "enemy" ? "enemy" : null; st.tip = null; refresh(); return true; }
    if (a === "p-tkey") { st.tkey = st.tkey === t.dataset.k ? null : t.dataset.k; st.cell = null; st.tip = null; refresh(); return true; }
    /* the planning steps (Captain Russell, 19 Dec 2026): one after another, each locked when done */
    if (a === "p-step") { var nx = plan.step + 1; put(side, "step", nx, true); st.tab = null; st.tip = null; st.cell = null; st.msg = ""; refresh(); return true; }
    if (a === "p-spot") {
      st.tip = null;
      var x = +t.dataset.x, y = +t.dataset.y, slot = st.slot || "main";
      var others = SLOTS.filter(function (q) { return q[0] !== slot; }).map(function (q) { return plan.bases[q[0]]; });
      var bad = E.baseSpotOk(side, x, y, others);
      if (bad) { st.msg = bad; st.cell = [x, y]; refresh(); return true; }
      st.msg = ""; st.cell = null; put(side, "bases." + slot, [x, y], true);
      var nxt = SLOTS.filter(function (q) { return !plan.bases[q[0]]; })[0]; if (nxt) st.slot = nxt[0];
      refresh(); return true;
    }
    /* A tap on one of the COAs adds it to the first open slot, or takes it off again. */
    if (a === "p-coa") {
      st.tip = t.dataset.tip;
      var at = plan.coas.map(function (c) { return c && c.sch; }).indexOf(t.dataset.k);
      if (at >= 0) put(side, "coas." + at, null, true);
      else { var free = plan.coas.indexOf(null); if (free >= 0) st.show = free; if (free >= 0) put(side, "coas." + free, newCoa(side, t.dataset.k, basesOf(plan, side)), true); }
      refresh(); return true;
    }
    if (a === "p-opt") { st.show = n; coaEdit(side, n, function (c) { c.opt = t.dataset.k; }, true); refresh(); return true; }
    /* a tap on one of the enemy COAs fills the first open slot, most likely before most dangerous, or takes it off again */
    if (a === "p-esch") {
      st.tip = t.dataset.tip;
      var en = E.OTHER[side], slotOf = function (f) { return EW.map(function (q) { return q[0]; }).filter(f)[0]; }, was = slotOf(function (w) { var e = plan.intel[w]; return e && e.sch === t.dataset.k; }), open = was || slotOf(function (w) { return !plan.intel[w]; });
      if (open) { put(side, "intel." + open, was ? null : {sch: t.dataset.k, opt: optsFor(en, estBases(en), t.dataset.k)[0][0]}, true); st.ew = was ? slotOf(function (w) { return w !== was; }) : open; }
      refresh(); return true;
    }
    if (a === "p-eopt") {
      var w = t.dataset.w, cur = plan.intel[w];
      if (cur) put(side, "intel." + w, {sch: cur.sch, opt: t.dataset.k}, true); st.ew = w; refresh(); return true;
    }
    if (a === "p-rec") { st.show = n; put(side, "pick.rec", n, true); refresh(); return true; }
    if (a === "p-pick") { st.tent.coa = n; st.tip = null; st.cell = null; st.tkey = null; refresh(); return true; }
    if (a === "p-first") {
      var fk = t.dataset.val || t.dataset.k, fu = E.UPGRADES[fk]; st.tip = "tal:" + fk;
      if (fu && fu.side === side && !fu.req && !plan.pick.first && canNow(plan, "pick.first", o.seats(side), o.phase())) st.tent.first = fk;
      refresh(); return true; }
    if (a === "p-lockfirst") {
      if (!st.tent.first || !canEdit("pick.first", o.seats(side), o.phase())) return true;
      put(side, "pick.first", st.tent.first, true); st.tab = null; st.tip = null; st.trs = null;
      o.redraw(); refresh(); return true;
    }
    if (a === "p-foeperk") { st.tip = t.dataset.tip; refresh(); return true; }
    if (a === "p-perk" && t.dataset.k) { st.tent.perk = t.dataset.k; st.tip = t.dataset.tip; refresh(); return true; }
    if (a === "p-lock") {
      if (st.tent.coa == null || !canEdit("pick.coa", o.seats(side), o.phase())) return true;
      put(side, "pick.coa", st.tent.coa, true); st.tab = null; st.tip = null;
      o.redraw(); refresh(); return true;
    }
    if (a === "p-lockperk") {
      if (!st.tent.perk || !canEdit("pick.perk", o.seats(side), o.phase())) return true;
      put(side, "pick.perk", st.tent.perk, true); st.tab = null; st.tip = null;
      o.redraw(); refresh(); return true;
    }
    return false;
  }
  function showDoc(html, cls, closeTxt) {
    var dl = document.getElementById("sfDoc");
    if (!dl) {
      dl = document.createElement("dialog"); dl.id = "sfDoc"; document.body.appendChild(dl);
      /* a right click drops the pin and a left click cancels it (Captain Russell, 25 Dec 2026), and neither does
         anything else on the map; a tap or the keyboard, with no right click, still drops it */
      var ptouch = false, pinAt = function (c) { pinMode(false); showPin(+c.dataset.x, +c.dataset.y, o.pinSeat(), o.pinName ? o.pinName() : ""); o.pin(+c.dataset.x, +c.dataset.y); };
      dl.addEventListener("pointerdown", function (e) { ptouch = e.pointerType === "touch" || e.pointerType === "pen"; }, true);
      dl.addEventListener("click", function (e) {
        if (!o.pin || !st.pinning || !e.target.closest(".pmap.insp") || e.target.closest("button")) return;
        var c = e.target.closest(".pmap.insp [data-x]");
        e.preventDefault(); e.stopPropagation();
        if (c && (ptouch || e.detail === 0)) pinAt(c); else pinMode(false);
      }, true);
      dl.addEventListener("contextmenu", function (e) {
        var m = e.target.closest(".pmap.insp"); if (!m) return;
        e.preventDefault(); var c = e.target.closest("[data-x]"); if (!c || !m.contains(c)) return;
        if (o.pin && (st.pinning || e.altKey)) return pinAt(c);
        /* a right click places the Main Base, as it places everything else on the map (Captain Russell, 25 Dec 2026) */
        if (c.dataset.act === "p-spot") act("p-spot", c);
      });
      dl.addEventListener("click", function (e) {
        if ((e.target === dl && !dl.classList.contains("full")) || e.target.dataset.close != null) return dl.close();
        var b = e.target.closest("[data-act]"); if (b && b.tagName !== "SELECT" && b.tagName !== "INPUT" && /^p-/.test(b.dataset.act))
          act(b.dataset.act === "p-spot" && !ptouch && e.detail !== 0 ? "p-cell" : b.dataset.act, b);   /* a left click only reads the cell */
      });
      /* pointing at a planning map cell reads its ground in the card beside it; leaving the map puts back the tapped one */
      var tshow = function (c) { var b = dl.querySelector(".tinfo"); if (!b) return;
        var pin = b.dataset.x != null ? [+b.dataset.x, +b.dataset.y] : null; var tp = b.closest(".tpanel"); if (tp) tp.classList.toggle("tip", !c && !!tp.dataset.pin);
        b.innerHTML = tinfoBody(b.dataset.side, c || pin, b.dataset.mode, b.dataset.k, b.dataset.main ? b.dataset.main.split(",").map(Number) : null); fitPane();
        var at = c || pin; root.SFUI.coordAt(dl.querySelector(".pmap.insp"), at ? at[0] : null, at ? at[1] : null); };
      dl.addEventListener("mouseover", function (e) { var c = e.target.closest && e.target.closest(".pmap.insp [data-x]"); if (c) tshow([+c.dataset.x, +c.dataset.y]); });
      dl.addEventListener("mouseout", function (e) { var m = e.target.closest && e.target.closest(".pmap.insp"); if (m && !(e.relatedTarget && m.contains(e.relatedTarget))) tshow(null); });
      /* pointing at a tile reads it in the detail pane; leaving puts back what a click kept there */
      var tipAt = null, tipShow = function (key) { var p = dl.querySelector(".tpanel"), b = p && p.querySelector(".tipbox"); if (!b) return;
        var k = key || p.dataset.pin || "", html = k ? tipHtml(p.dataset.side, k) : ""; b.innerHTML = ecx(html); p.classList.toggle("tip", !!html); fitPane();
        dl.querySelectorAll(".islhl").forEach(function (g) { g.classList.toggle("on", g.dataset.isl === k); }); };
      dl.addEventListener("mouseover", function (e) { var t = e.target.closest && !e.target.closest(".ttpop") && e.target.closest("[data-tip]"), k = t ? t.dataset.tip : null; if (k === tipAt) return; tipAt = k; if (k) tipShow(k); });
      dl.addEventListener("mouseout", function (e) { var t = e.target.closest && e.target.closest("[data-tip]"); if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return; tipAt = null; tipShow(null); });
      dl.addEventListener("close", function () { briefAt = null; if (o.onBriefClose) o.onBriefClose(); });
      dl.addEventListener("cancel", function (e) { if (briefAt && briefAt.kind === "plan" && o.hold && o.hold()) e.preventDefault(); });
      listen(dl);
    }
    briefAt = null;
    var reopen = dl.open && dl.className.replace(/ still/, "") === "sfdoc " + (cls || "");
    dl.className = "sfdoc " + (cls || "") + (reopen ? " still" : "");
    dl.innerHTML = '<div class="sfdoc-in' + (cls === "assessdoc" ? ' topx' : '') + '">' + ecx(html) + '<div class="row"><button type="button" class="btn go" data-close>' + esc(closeTxt || "Close") + '</button></div></div>';
    if (!dl.open) { if (dl.showModal) dl.showModal(); else dl.setAttribute("open", ""); }
  }
  function drawAar() {
    if (!o.aarEl) return;
    var d = o.aarData && o.aarData(st.turn);
    /* the review waits for the last day's playback (Captain Russell, 24 Dec 2026: no spoilers) */
    if (d && o.aarEl.hidden && window.SFFX && !SFFX.ended(true)) return;
    o.aarEl.hidden = !d; if (!d) { aarSeen = false; return; }
    var a = document.activeElement, keep = a && o.aarEl.contains(a) && a.dataset.pf ? {pf: a.dataset.pf, side: a.dataset.side, s: a.selectionStart} : null;
    o.aarEl.innerHTML = ecx(aarHtml(d));
    if (keep) { var el = o.aarEl.querySelector('[data-pf="' + keep.pf + '"][data-side="' + keep.side + '"]'); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
  }
  /* At the end of the match the after action review comes to the top of the screen once, so the result is the first
     thing seen (Captain Russell, 21 Dec 2026). The page calls it after the last day's playback and the game over burst. */
  var aarSeen = false;
  function aarFocus(delay) {
    if (!o.aarEl || aarSeen) return;
    setTimeout(function () {
      if (aarSeen || !o.aarEl || o.aarEl.hidden || !o.aarEl.firstElementChild) return;
      aarSeen = true;
      var calm = root.SFFX && root.SFFX.calm && root.SFFX.calm();
      o.aarEl.scrollIntoView({behavior: calm ? "auto" : "smooth", block: "start"});
      var hd = o.aarEl.querySelector(".aarhead h2"); if (hd) { hd.setAttribute("tabindex", "-1"); try { hd.focus({preventScroll: true}); } catch (e) {} }
    }, delay || 0);
  }
  if (o.aarEl) {
    listen(o.aarEl);
    o.aarEl.addEventListener("click", function (e) { var t = e.target.closest("[data-act]"); if (!t || t.dataset.act !== "p-print") return;
      /* the class stays until the print window closes: some browsers return from print() while the preview is still being drawn */
      var off = function () { document.body.classList.remove("print-aar"); window.removeEventListener("afterprint", off); };
      document.body.classList.add("print-aar"); window.addEventListener("afterprint", off); window.print(); });
  }
  function popts(side) { return {side: side, seats: o.seats(side), phase: o.phase(), view: o.view ? o.view(side) : null, orders: o.orders ? o.orders(side) : null, cov: st.cov}; }
  return {st: st, panel: function () { var side = o.side(); return playCard(o.plan(side), popts(side)); },
    card: function () { var side = o.side(); return playCard(o.plan(side), popts(side)); },
    callNote: function () { var side = o.side(); return side && o.plan(side) ? callNote(o.plan(side), popts(side)) : ""; },
    listen: listen, act: act, brief: brief, showPin: showPin, refresh: refresh, closeRoom: closeRoom, briefOpen: function () { return briefAt && briefAt.kind === "plan" ? briefAt : null; }, mapClick: function () { return false; }, coaOn: function () { return !!st.cov; }, coaOff: function () { st.cov = false; },
    overlay: function () { var s = st.cov && o.side(), p = s && o.plan(s); return p && pickedCoa(p) ? liveOverlay(p, s, o.view ? o.view(s) : null, st.lew) : ""; },
    coaCard: function () { var s = st.cov && o.side(), p = s && o.plan(s); return p ? liveCard(p, s, o.view ? o.view(s) : null, st.lew) : ""; }, merge: merge, showDoc: showDoc, drawAar: drawAar, aarFocus: aarFocus};
}

var api = {blank: blank, fix: fix, checkDps: function () { return []; }, field: field, canEdit: canEdit, applyPatch: applyPatch, getPath: getPath,
  progress: progress, briefDoc: briefDoc, planHtml: planHtml, playCard: playCard, assessHtml: assessHtml, callNote: callNote, snap: snap, aarHtml: aarHtml,
  activeCoa: activeCoa, pickedCoa: pickedCoa, coaName: coaName, coaTitle: coaTitle, MISSION: MISSION, missionHtml: missionHtml, stage: stage, AAR_AREAS: AAR_AREAS, screen: screen,
  activePerk: activePerk, planDone: planDone, optText: optText, basesOf: basesOf, enemyArrows: enemyArrows, optsFor: optsFor, STEPS: STEPS, SI: SI, treeState: treeState, SLOTS: SLOTS, stepBlock: stepBlock, stepSeat: stepSeat, canNow: canNow, newCoa: newCoa, cleanCoa: cleanCoa, expand: expand, SCH: SCH, schName: schName, planNow: planNow, liveSteps: liveSteps, phaseOf: phaseOf};
root.SFPlan = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
