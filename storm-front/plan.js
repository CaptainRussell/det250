/* Storm Front: planning and the debrief (week 4; reworked 13 Dec 2026, Captain Russell: no OPORD; COA development
   phase 18 Dec 2026, Captain Russell: the A5/A9 leads it).
   SFPlan holds one side's plan:
   · Mission analysis: the mission and the A2's picture of the enemy (most likely and most dangerous enemy COA).
   · COA development: the A5/A9 builds up to three COAs from building blocks (a line of effort, the island order,
     the main effort for each phase, the first buildings, the risk) plus arrows drawn on the map.
   · War-game: the game plays each COA about 20 times against a computer enemy with the same dice for every COA
     (bot.js follows the COA's island order, main effort by phase and build order), and the staff can watch one.
   · Decision: one comparison matrix of the game's numbers and the A5/A9's recommendation. The JFACC locks in a
     main COA, a backup and a branch trigger.
   Only the locked COA changes play, through its line of effort (SFEngine.EDGE: a small edge all match plus the
   matching extra unit on day 1). During play the game checks the trigger, and the JFACC may switch the edge to the
   backup's line of effort once; the A5/A9 tracks the measures of effectiveness and recommends each day's main
   effort; after the match it leads the debrief as the A9. Nothing typed here is scored (his rule: nothing
   subjective affects play). Who writes what: each field names the seats that may edit it; the JFACC may edit every
   plan field. The White Cell laptop checks every edit again (applyPatch) and runs the war-game itself.
   Loaded after engine.js and ui.js (bot.js too where the war-game runs or replays); runs in the browser and in Node. */
(function (root) {
"use strict";
var E = root.SFEngine || (typeof require !== "undefined" ? require("./engine.js") : null);
function bot() { return root.SFBot || (typeof require !== "undefined" ? require("./bot.js") : null); }
var SC = E.SCENARIO, NAME = E.SIDE_NAME, U = E.UNITS, BLD = E.BUILDINGS || {};
var SEATS = E.SEATS.map(function (s) { return s.id; });
var SEAT_NAME = {}; E.SEATS.forEach(function (s) { SEAT_NAME[s.id] = s.name; });
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

var AAR_AREAS = [["plan", "The plan"], ["team", "Teamwork"], ["comms", "Communication"], ["intel", "Use of intel"], ["injects", "Reaction to injects"]];
var LOE = Object.keys(E.EDGE);                       /* air, seize, strike */
var NCOA = 3, MAXARROWS = 4, WG_N = 21;
var PHASES = [["Days 1 to 3", 1, 3], ["Days 4 to 7", 4, 7], ["Days 8 to " + SC.turns, 8, SC.turns]];
function phaseOf(day) { for (var i = 0; i < PHASES.length; i++) if (day <= PHASES[i][2]) return i; return PHASES.length - 1; }
var FOCUS_KEYS = E.FOCUS.map(function (f) { return f.k; });
/* The branch triggers the game checks from the side's own measures of effectiveness. */
var TRIG = [
  {k: "islandLost", name: "We lose an island we held"},
  {k: "air3", name: "We lose 3 aircraft"},
  {k: "noIsl4", name: "We hold no island after day 4"}
];
function trigInfo(k) { return TRIG.filter(function (t) { return t.k === k; })[0] || null; }
function trigFired(k, moe) {
  moe = moe || []; var last = moe[moe.length - 1];
  if (k === "islandLost") { var hi = 0; for (var i = 0; i < moe.length; i++) { if (moe[i].isl < hi) return true; hi = Math.max(hi, moe[i].isl); } return false; }
  if (k === "air3") return !!last && (last.airLost || 0) >= 3;
  if (k === "noIsl4") return moe.some(function (m) { return m.d >= 4 && m.isl === 0; });
  return false;
}

function blank() {
  var aar = {}; AAR_AREAS.forEach(function (a) { aar[a[0]] = {good: "", bad: ""}; });
  return {intel: {likely: "", dangerous: ""}, coas: [null, null, null], wg: [null, null, null], wgRun: null,
    pick: {coa: null, backup: null, trigger: null, rec: null}, calls: {}, aar: aar};
}
/* Older plans (the pre-baked COA cards, the OPORD) become the new shape; the intel and debrief notes stay. */
function fix(plan) {
  if (!plan) return blank();
  var b = blank();
  if (!plan.intel) plan.intel = b.intel;
  if (!Array.isArray(plan.coas) || plan.coas.length !== NCOA || plan.coas.some(function (c) { return c && typeof c !== "object"; })) plan.coas = b.coas;
  if (!Array.isArray(plan.wg) || plan.wg.length !== NCOA) plan.wg = b.wg;
  if (plan.wgRun === undefined) plan.wgRun = null;
  if (!plan.pick || typeof plan.pick !== "object") plan.pick = b.pick;
  ["coa", "backup", "rec"].forEach(function (k) { var v = plan.pick[k]; if (typeof v !== "number" || !plan.coas[v]) plan.pick[k] = null; });
  if (!trigInfo(plan.pick.trigger)) plan.pick.trigger = null;
  if (!plan.calls || typeof plan.calls !== "object") plan.calls = {};
  if (!plan.aar) plan.aar = b.aar;
  ["opord", "dps", "active"].forEach(function (k) { delete plan[k]; });
  return plan;
}
/* The mission objective at the top of planning (Captain Russell, 13 Dec 2026): what every COA is for. */
var MISSION = {
  usa: "Restore control of the Halvara Sea islands. Seize and hold Banoka Island, Port Selang and Tavu Atoll through day " + SC.turns + ", keep the US air force in the fight, and avoid harm to civilian cities and shipping.",
  china: "Secure China's claim to the Halvara Sea islands. Seize and hold Banoka Island, Port Selang and Tavu Atoll through day " + SC.turns + ", keep the PLA air force in the fight, and avoid harm to civilian cities and shipping."
};
function missionHtml(side) { return '<div class="mission ' + side + '"><b>Mission objective</b><p>' + esc(MISSION[side] || MISSION.usa) + "</p></div>"; }
function loeList(side) { return E.COAS[side] || E.COAS.usa; }
function loeInfo(side, k) { return loeList(side).filter(function (c) { return c.k === k; })[0] || null; }
function islName(id) { var i = SC.islands.filter(function (q) { return q.id === id; })[0]; return i ? i.name : id; }
function bldOk(side, k) { var b = BLD[k]; return !!b && (!b.side || b.side === side); }
function bldList(side) { return Object.keys(BLD).filter(function (k) { return bldOk(side, k); }); }
function focusName(k) { var f = E.focusOf(k); return f ? f.name : "None"; }
function mainBaseOf(side) { return (SC.bases || []).filter(function (b) { return b.side === side && b.kind === "main"; })[0] || null; }
/* islands nearest the side's own fields first (as the computer staff orders them) */
function islByDist(side) {
  var fields = (SC.bases || []).filter(function (b) { return b.side === side; });
  var d = function (i) { return Math.min.apply(null, i.cells.map(function (c) { return Math.min.apply(null, fields.map(function (f) { return E.dist(f.x, f.y, c[0], c[1]); })); })); };
  return SC.islands.slice().sort(function (a, b) { return d(a) - d(b) || (b.income || 0) - (a.income || 0); }).map(function (i) { return i.id; });
}

/* ---------- a COA built from blocks ---------- */
/* {name, loe, isl: [island ids in order], me: [main effort for each phase], build: [up to 3 buildings first],
   risk, arrows: [[x1, y1, x2, y2], ...], from: the template it started from} */
var ME_T = {air: ["air", "air", "air"], seize: ["air", "logistics", "air"], strike: ["air", "strike", "strike"]};
var BUILD_T = {air: ["sqops", "depot", "cyops"], seize: ["sqops", "amh", "depot"], strike: ["sqops", "wsa", "depot"]};
function template(side, k) {
  var c = loeInfo(side, k) || loeList(side)[0], isl = islByDist(side), m = mainBaseOf(side);
  var cell = function (id) { return SC.islands.filter(function (q) { return q.id === id; })[0].cells[0]; };
  var arrows = (k === "seize" ? isl.slice(0, 2) : isl.slice(0, 1)).map(function (id) { var t = cell(id); return [m.x, m.y, t[0], t[1]]; });
  return {name: c.name, loe: c.k, isl: isl, me: ME_T[c.k].slice(), build: BUILD_T[c.k].filter(function (b) { return bldOk(side, b); }), risk: c.risk, arrows: arrows, from: c.k};
}
function inBoard(x, y) { return x === (x | 0) && y === (y | 0) && x >= 0 && y >= 0 && x < SC.w && y < SC.h; }
function cleanCoa(side, v) {
  if (v === null) return null;
  if (!v || typeof v !== "object") return undefined;
  var ids = SC.islands.map(function (i) { return i.id; }), isl = [];
  (Array.isArray(v.isl) ? v.isl : []).forEach(function (i) { if (ids.indexOf(i) >= 0 && isl.indexOf(i) < 0) isl.push(i); });
  islByDist(side).forEach(function (i) { if (isl.indexOf(i) < 0) isl.push(i); });
  var me = [0, 1, 2].map(function (i) { var k = Array.isArray(v.me) ? v.me[i] : null; return FOCUS_KEYS.indexOf(k) >= 0 ? k : null; });
  var build = [];
  (Array.isArray(v.build) ? v.build : []).forEach(function (k) { if (build.length < 3 && bldOk(side, k) && build.indexOf(k) < 0) build.push(k); });
  var arrows = (Array.isArray(v.arrows) ? v.arrows : []).filter(function (a) { return Array.isArray(a) && a.length === 4 && inBoard(a[0], a[1]) && inBoard(a[2], a[3]) && (a[0] !== a[2] || a[1] !== a[3]); })
    .slice(0, MAXARROWS).map(function (a) { return a.slice(); });
  return {name: String(v.name == null ? "" : v.name).slice(0, 40), loe: LOE.indexOf(v.loe) >= 0 ? v.loe : LOE[0], isl: isl, me: me, build: build,
    risk: String(v.risk == null ? "" : v.risk).slice(0, 200), arrows: arrows, from: LOE.indexOf(v.from) >= 0 ? v.from : ""};
}
/* What the war-game depends on: a change here makes an old result stale. */
function sig(c) { return c ? JSON.stringify([c.loe, c.isl, c.me, c.build]) : ""; }
function wgOf(plan, n) { var r = plan.wg && plan.wg[n], c = plan.coas[n]; return r && c && r.sig === sig(c) ? r : null; }

/* ---------- who may edit what, and the limits ---------- */
function field(path, side) {
  var p = path.split(".");
  if (p[0] === "intel" && (p[1] === "likely" || p[1] === "dangerous") && p.length === 2) return {own: ["A2"], max: 240, when: "plan"};
  if (p[0] === "coas" && p.length === 2 && /^[0-2]$/.test(p[1])) return {own: ["A5"], kind: "coa", when: "plan", side: side};
  if (path === "wgReq") return {own: ["A5"], kind: "idx", when: "plan"};
  if (path === "pick.rec") return {own: ["A5"], kind: "idxn", when: "plan"};
  if (path === "pick.coa" || path === "pick.backup") return {own: ["JFACC"], kind: path === "pick.coa" ? "idx" : "idxn", when: "plan"};
  if (path === "pick.trigger") return {own: ["JFACC"], kind: "trig", when: "plan"};
  if (p[0] === "calls" && p.length === 2 && /^\d{1,2}$/.test(p[1])) return {own: ["A5"], kind: "focus", when: "play"};
  if (p[0] === "aar" && AAR_AREAS.some(function (a) { return a[0] === p[1]; }) && (p[2] === "good" || p[2] === "bad")) return {own: SEATS.slice(), max: 400, when: "over"};
  return null;
}
/* Planning happens in the lobby and the planning phase; the debrief at the end. */
function stage(phase) { return phase === "lobby" || phase === "plan" ? "plan" : phase === "over" ? "over" : "play"; }
function canEdit(path, seats, phase) {
  var f = field(path); if (!f || f.when !== stage(phase)) return false;
  return seats.indexOf("JFACC") >= 0 && f.when !== "over" ? true : seats.some(function (s) { return f.own.indexOf(s) >= 0; });
}
function clean(f, v, side) {
  if (f.max) return v == null ? "" : String(v).slice(0, f.max);
  if (f.kind === "coa") return cleanCoa(side || "usa", v);
  if (f.kind === "idx") return typeof v === "number" && v >= 0 && v < NCOA && v === (v | 0) ? v : undefined;
  if (f.kind === "idxn") return v == null ? null : typeof v === "number" && v >= 0 && v < NCOA && v === (v | 0) ? v : undefined;
  if (f.kind === "trig") return v == null ? null : trigInfo(v) ? v : undefined;
  if (f.kind === "focus") return v == null ? null : FOCUS_KEYS.indexOf(v) >= 0 ? v : undefined;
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
/* The White Cell laptop's check on every edit. Returns true if it kept the change (wgReq is kept by the caller, who
   runs the war-game). side is the plan's side (it picks the side's buildings and islands for a COA). */
function applyPatch(plan, seats, phase, path, value, side) {
  if (typeof path !== "string" || !canEdit(path, seats, phase)) return false;
  fix(plan);
  var f = field(path), v = clean(f, value, side);
  if (v === undefined) return false;
  var locked = plan.pick.coa != null;
  /* the COA locks once picked: it puts its extra unit on the map on day 1 (Captain Russell, 13 Dec 2026) */
  if (path === "pick.coa") { if (locked) return plan.pick.coa === v; if (!plan.coas[v]) return false; plan.pick.coa = v; if (plan.pick.backup === v) plan.pick.backup = null; return true; }
  if (locked && f.when === "plan" && path.indexOf("intel.") !== 0) return false;
  if (path === "wgReq") return !!plan.coas[v] && !plan.wgRun;
  if ((path === "pick.backup" || path === "pick.rec") && v != null && !plan.coas[v]) return false;
  if (f.kind === "coa") {
    var n = +path.split(".")[1];
    if (sig(plan.coas[n]) !== sig(v)) plan.wg[n] = null;
    plan.coas[n] = v;
    if (!v) ["rec", "backup"].forEach(function (k) { if (plan.pick[k] === n) plan.pick[k] = null; });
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
    {k: "intel", label: "A2 enemy picture", done: filled(plan.intel.likely) || filled(plan.intel.dangerous)},
    {k: "coas", label: "A5 COAs (" + b.length + ")", done: b.length >= 2},
    {k: "wg", label: "War-game", done: b.length > 0 && b.every(function (i) { return wgOf(plan, i); })},
    {k: "pick", label: "JFACC's decision", done: plan.pick.coa != null}
  ];
}
function pickedCoa(plan) { return plan && plan.pick && plan.pick.coa != null && plan.coas ? plan.coas[plan.pick.coa] || null : null; }
/* The line of effort the engine gets at turn 1 (setCoa), or null. */
function activeCoa(plan) { var c = pickedCoa(plan); return c ? c.loe : null; }
function coaTitle(c, n) { return "COA " + (n + 1) + (c && filled(c.name) ? ": " + c.name : ""); }
function coaName(plan, side) { var c = pickedCoa(plan); return c ? coaTitle(c, plan.pick.coa) : "No COA locked in"; }
function coaInfo(side, k) { return loeInfo(side, k); }

/* ---------- the war-game ---------- */
/* Game i of a COA's war-game: the same seed (and so the same dice and enemy) for every COA, so the numbers compare
   fairly. The enemy computer staff plays balanced, aggressive and defensive in turn, each with its own COA. o.snaps
   keeps a snapshot after every day (watch one). Returns {game, snaps}. */
function wgGame(side, coa, i, o) {
  var B = bot(), other = E.OTHER[side], sty = B.STYLES[i % B.STYLES.length];
  var g = E.newGame({seed: "wg-" + side + "-" + i}), snaps = o && o.snaps ? [snap(g)] : null;
  E.setCoa(g, side, coa.loe); E.setCoa(g, other, B.pickCoa(sty));
  if (snaps) snaps[0] = snap(g);
  while (!g.over) {
    var ord = {};
    ord[side] = B.orders(g, side, {seed: i + 1, style: "balanced", plan: coa});
    ord[other] = B.orders(g, other, {seed: i + 1, style: sty});
    g = E.resolve(g, ord).state;
    if (snaps) snaps.push(snap(g));
  }
  return {game: g, snaps: snaps, enemy: sty};
}
/* Runs a COA's war-game a few games at a time (so a laptop stays responsive). tick(k, n) after each chunk;
   done(result). Without setTimeout (Node tests) it runs straight through. */
function runWg(side, coa, done, tick, n) {
  n = n || WG_N;
  var rows = [], i = 0, later = typeof setTimeout === "function" && typeof window !== "undefined" ? function (f) { setTimeout(f, 0); } : function (f) { f(); };
  function step() {
    var t0 = Date.now();
    while (i < n && Date.now() - t0 < 120) {
      var r = wgGame(side, coa, i), g = r.game, m = (g.moe && g.moe[side]) || [], last = m[m.length - 1] || {};
      rows.push({w: g.winner === side ? 1 : g.winner === "draw" ? 0 : -1, margin: g.vp[side] - g.vp[E.OTHER[side]], isl: last.isl || 0, lost: last.lost || 0, kills: last.kills || 0});
      i++;
    }
    if (tick) tick(i, n);
    if (i < n) return later(step);
    var avg = function (k) { return Math.round(rows.reduce(function (s, q) { return s + q[k]; }, 0) / rows.length * 10) / 10; };
    var res = {sig: sig(coa), n: n, win: rows.filter(function (q) { return q.w > 0; }).length, draw: rows.filter(function (q) { return !q.w; }).length,
      loss: rows.filter(function (q) { return q.w < 0; }).length, margin: avg("margin"), isl: avg("isl"), lost: avg("lost"), kills: avg("kills")};
    /* the sample to watch: the game closest to the average result */
    var best = 0; rows.forEach(function (q, j) { if (Math.abs(q.margin - res.margin) < Math.abs(rows[best].margin - res.margin)) best = j; });
    res.sample = best;
    done(res);
  }
  later(step);
}
/* The screen glue's helper: run COA n of a plan, keeping progress in plan.wgRun. after(changed) after each chunk. */
function wargame(plan, side, n, after) {
  fix(plan);
  var c = plan.coas[n]; if (!c || plan.wgRun) return false;
  plan.wgRun = {i: n, k: 0, of: WG_N};
  runWg(side, clone(c), function (res) { plan.wg[n] = res; plan.wgRun = null; if (after) after(true); },
    function (k, of) { if (plan.wgRun) { plan.wgRun.k = k; plan.wgRun.of = of; } if (after) after(false); });
  return true;
}

/* ---------- the planning room (full screen on every seat; tabs for each step) ---------- */
function art(name, cls) { return root.SFUI && root.SFUI.img ? root.SFUI.img(name, cls || "", "") : ""; }
var TABS = [["mission", "1. Mission analysis", "A2"], ["coas", "2. Build COAs", "A5/A9"], ["wg", "3. War-game", "A5/A9"], ["decide", "4. Decision", "JFACC"]];
/* The planning map: the terrain, both Main Bases, the islands and a COA's arrows. With n set, every cell is a
   button (data-act p-arrow) for drawing arrows. */
var MC = 10;
function arrowSvg(c, side, cls) {
  return (c && c.arrows || []).map(function (a, i) {
    var p = E.hexMid(a[0], a[1]), q = E.hexMid(a[2], a[3]);
    return '<line class="carrow ' + side + (cls ? " " + cls : "") + '" x1="' + (p[0] * MC).toFixed(1) + '" y1="' + (p[1] * MC).toFixed(1) + '" x2="' + (q[0] * MC).toFixed(1) + '" y2="' + (q[1] * MC).toFixed(1) + '" marker-end="url(#ah-' + side + ')"/>' +
      '<text class="cnum" x="' + ((p[0] + q[0]) / 2 * MC).toFixed(1) + '" y="' + ((p[1] + q[1]) / 2 * MC - 1.5).toFixed(1) + '">' + (i + 1) + "</text>";
  }).join("");
}
function planMap(side, c, o) {
  o = o || {};
  var defs = '<defs>' + E.SIDES.map(function (s) { return '<marker id="ah-' + s + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path class="ahd ' + s + '" d="M0 0L10 5L0 10z"/></marker>'; }).join("") + "</defs>";
  var h = defs;
  (SC.bases || []).forEach(function (b) { if (b.kind !== "main") return; var m = E.hexMid(b.x, b.y); h += '<rect class="mbase ' + b.side + '" x="' + (m[0] * MC - 3) + '" y="' + (m[1] * MC - 3) + '" width="6" height="6" rx="1"/>'; });
  SC.islands.forEach(function (i) { var m = E.hexMid(i.cells[0][0], i.cells[0][1]); h += '<text class="mname" x="' + (m[0] * MC).toFixed(1) + '" y="' + (m[1] * MC - 6).toFixed(1) + '">' + esc(i.name) + "</text>"; });
  h += o.extra || "";
  h += arrowSvg(c, side);
  if (o.n != null) {
    for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) {
      var from = o.from && o.from[0] === x && o.from[1] === y;
      h += '<polygon class="hx' + (from ? " from" : "") + '" data-act="p-arrow" data-n="' + o.n + '" data-x="' + x + '" data-y="' + y + '" points="' + E.hexPts(x, y).map(function (q) { return (q[0] * MC).toFixed(1) + "," + (q[1] * MC).toFixed(1); }).join(" ") + '"/>';
    }
  }
  return '<div class="mini pmap' + (o.n != null ? " draw" : "") + '">' + (o.terrain || "") + '<svg class="mov" viewBox="0 0 ' + E.mapW() * MC + " " + E.mapH() * MC + '">' + h + "</svg></div>";
}
function sel(attrs, opts, v, ok) {
  return "<select " + attrs + (ok ? "" : " disabled") + ">" + opts.map(function (q) { return '<option value="' + esc(q[0]) + '"' + (q[0] === (v || "") ? " selected" : "") + ">" + esc(q[1]) + "</option>"; }).join("") + "</select>";
}
/* One COA slot on the Build COAs tab. */
function coaSlot(plan, side, n, ok, o) {
  var c = plan.coas[n];
  if (!c) {
    return '<article class="coaslot empty ' + side + '"><p class="cnum2">COA ' + (n + 1) + "</p>" + (ok ?
      '<p class="note">Start from a template, then change any block.</p><div class="tpls">' + loeList(side).map(function (q) {
        return '<button type="button" class="tile tpl" data-act="p-tpl" data-n="' + n + '" data-k="' + q.k + '">' + art(q.art) + '<span class="tn">' + esc(q.name) + "</span></button>"; }).join("") +
      '</div><button type="button" class="btn sm" data-act="p-tpl" data-n="' + n + '" data-k="">Blank COA</button>'
      : '<p class="note">Not built yet. The A5/A9 builds the COAs.</p>') + "</article>";
  }
  var li = loeInfo(side, c.loe), ed = E.EDGE[c.loe], dis = ok ? "" : " disabled", ro = ok ? "" : " readonly";
  var h = '<article class="coaslot ' + side + '"><div class="cshead"><span class="cnum2">COA ' + (n + 1) + "</span>" +
    '<input class="textin cname" maxlength="40" data-coa="' + n + '" data-k="name" value="' + esc(c.name) + '" placeholder="Name this COA"' + ro + ">" +
    (ok ? '<button type="button" class="lnk" data-act="p-del" data-n="' + n + '" title="Delete this COA">Delete</button>' : "") + "</div>";
  h += '<p class="blk">Line of effort</p><div class="loes">' + loeList(side).map(function (q) {
    return '<button type="button" class="tile loe' + (c.loe === q.k ? " on" : "") + '" data-act="p-loe" data-n="' + n + '" data-k="' + q.k + '"' + dis + ">" + art(q.art) + '<span class="tn">' + esc(E.EDGE[q.k].name) + "</span>" + (c.loe === q.k ? '<b class="tc">✓</b>' : "") + "</button>"; }).join("") + "</div>" +
    '<p class="edge"><b>All match:</b> ' + esc(ed.text) + " <b>Day 1:</b> " + esc(li ? li.effect : "") + "</p>";
  h += '<p class="blk">Islands, in order</p><ol class="islord">' + c.isl.map(function (id, i) {
    return "<li><span>" + esc(islName(id)) + "</span>" + (ok && i ? '<button type="button" class="lnk" data-act="p-isl" data-n="' + n + '" data-i="' + i + '" title="Move up">▲</button>' : "") + "</li>"; }).join("") + "</ol>";
  h += '<p class="blk">Main effort by phase</p><div class="mes">' + PHASES.map(function (ph, i) {
    return '<label class="mer"><span>' + ph[0] + "</span>" + sel('data-coa="' + n + '" data-k="me" data-i="' + i + '"', [["", "None"]].concat(E.FOCUS.map(function (f) { return [f.k, f.name]; })), c.me[i], ok) + "</label>"; }).join("") + "</div>";
  h += '<p class="blk">Build first</p><div class="mes">' + [0, 1, 2].map(function (i) {
    return '<label class="mer"><span>' + (i + 1) + ".</span>" + sel('data-coa="' + n + '" data-k="build" data-i="' + i + '"', [["", "None"]].concat(bldList(side).map(function (k) { return [k, BLD[k].name]; })), c.build[i], ok) + "</label>"; }).join("") + "</div>";
  h += '<p class="blk">Risk</p><textarea class="textin" rows="2" maxlength="200" data-coa="' + n + '" data-k="risk" placeholder="What could go wrong, and how you would handle it"' + ro + ">" + esc(c.risk) + "</textarea>";
  var drawing = o.arrow && o.arrow.n === n;
  h += '<p class="blk">Scheme of maneuver <small>' + (ok ? (drawing ? "now click where it goes" : c.arrows.length >= MAXARROWS ? "4 arrows at most" : "click a start cell, then where it goes") : "") + "</small>" +
    (ok && c.arrows.length ? '<button type="button" class="lnk" data-act="p-clr" data-n="' + n + '">Clear arrows</button>' : "") + "</p>" +
    planMap(side, c, {n: ok ? n : null, from: drawing ? o.arrow.at : null, terrain: o.terrain});
  return h + "</article>";
}
function stat(label, v, cls) { return '<div class="wst' + (cls ? " " + cls : "") + '"><b>' + v + "</b><small>" + label + "</small></div>"; }
function pct(r) { return Math.round(r.win / r.n * 100) + "%"; }
function sgn(v) { return (v > 0 ? "+" : "") + v; }
/* One COA on the War-game tab. */
function wgCard(plan, side, n, ok, o) {
  var c = plan.coas[n], r = wgOf(plan, n), run = plan.wgRun && plan.wgRun.i === n ? plan.wgRun : null, busy = !!plan.wgRun;
  var h = '<article class="wgcard ' + side + '"><div class="cshead"><span class="cnum2">COA ' + (n + 1) + "</span><b>" + esc(c.name || "Unnamed") + '</b><span class="tag">' + esc(E.EDGE[c.loe].name) + "</span></div>";
  if (run) h += '<div class="wgbar"><i style="width:' + Math.round(run.k / run.of * 100) + '%"></i></div><p class="note">Playing game ' + Math.min(run.k + 1, run.of) + " of " + run.of + "…</p>";
  else if (r) h += '<div class="wstats">' + stat("wins", pct(r), "big") + stat("VP margin", sgn(r.margin)) + stat("islands held at the end", r.isl) + stat("own units lost", r.lost) + stat("enemy destroyed", r.kills) + "</div>" +
    '<p class="note">' + r.win + " wins, " + r.draw + " draws, " + r.loss + " losses in " + r.n + " games.</p>";
  else h += '<p class="note">' + (plan.wg[n] ? "The COA changed since its war-game. Run it again." : "Not war-gamed yet.") + "</p>";
  h += '<div class="row">' + (ok ? '<button type="button" class="btn ' + (r ? "sm" : "go") + '" data-act="p-wg" data-n="' + n + '"' + (busy ? " disabled" : "") + ">" + (r ? "Run again" : "Run the war-game") + "</button>" : "") +
    (r ? '<button type="button" class="btn sm" data-act="p-watch" data-n="' + n + '">' + (o.watch && o.watch.n === n ? "Hide the replay" : "Watch one") + "</button>" : "") + "</div>";
  return h + "</article>";
}
function watchHtml(plan, side, o) {
  var w = o.watch, c = w && plan.coas[w.n]; if (!c || !w.snaps) return "";
  var d = Math.max(0, Math.min(w.snaps.length - 1, w.day)), sn = w.snaps[d], ox = E.OTHER[side];
  var trk = tracks(w.snaps.slice(0, d + 1), side, MC) + tracks(w.snaps.slice(0, d + 1), ox, MC);
  return '<section class="card watch"><h3>Watch one: COA ' + (w.n + 1) + " against a " + esc(w.enemy || "") + " enemy</h3>" +
    '<div class="row"><label class="fld inline">' + (d ? "After day " + d : "Start") + ' <input type="range" min="0" max="' + (w.snaps.length - 1) + '" value="' + d + '" data-act="p-wday" aria-label="Day"></label>' +
    '<b class="tnum">' + NAME[side] + " " + sn.vp[side] + " VP · " + NAME[ox] + " " + sn.vp[ox] + " VP</b></div>" +
    '<div class="wgwatch">' + miniMap(sn, "truth", o.terrain || "", trk + planDefs() + arrowSvg(c, side, "ghost")) + "</div>" +
    '<p class="note">The truth, with no fog: your COA\'s arrows, then the paths the computer really flew. ' + SC.islands.map(function (i, j) { var hd = sn.isl[j]; return esc(i.name) + ": " + (hd ? NAME[hd] : "not held"); }).join(". ") + ".</p></section>";
}
/* The comparison matrix (the Decision tab). */
function matrix(plan, side, o) {
  var b = built(plan), pk = plan.pick, locked = pk.coa != null, tent = o.tent || {}, canRec = o.canRec && !locked, canPick = o.canPick && !locked;
  if (!b.length) return '<p class="note">No COAs yet. The A5/A9 builds them on step 2.</p>';
  var col = function (fn) { return b.map(function (n) { return "<td>" + fn(plan.coas[n], n, wgOf(plan, n)) + "</td>"; }).join(""); };
  var main = locked ? pk.coa : tent.coa;
  var h = '<div class="mxwrap"><table class="matrix ' + side + '"><thead><tr><th></th>' + b.map(function (n) {
    return '<th class="' + (main === n ? "main" : "") + '">COA ' + (n + 1) + "<b>" + esc(plan.coas[n].name || "Unnamed") + "</b>" +
      (locked && pk.coa === n ? '<span class="tag go">✓ Locked in</span>' : locked && pk.backup === n ? '<span class="tag">Backup</span>' : "") + "</th>"; }).join("") + "</tr></thead><tbody>";
  h += "<tr><th>Line of effort</th>" + col(function (c) { return "<b>" + esc(E.EDGE[c.loe].name) + "</b><small>" + esc(E.EDGE[c.loe].text) + "</small>"; }) + "</tr>";
  h += "<tr><th>Day 1</th>" + col(function (c) { var li = loeInfo(side, c.loe); return esc(li ? li.effect : ""); }) + "</tr>";
  h += "<tr><th>Islands</th>" + col(function (c) { return c.isl.map(islName).map(esc).join(" → "); }) + "</tr>";
  h += "<tr><th>Main effort</th>" + col(function (c) { return c.me.map(function (k, i) { return '<span class="ph3">D' + PHASES[i][1] + "-" + PHASES[i][2] + "</span> " + esc(focusName(k)); }).join("<br>"); }) + "</tr>";
  h += "<tr><th>Build first</th>" + col(function (c) { return c.build.length ? c.build.map(function (k) { return esc(BLD[k].name); }).join(", ") : "None"; }) + "</tr>";
  h += '<tr class="wg"><th>War-game wins</th>' + col(function (c, n, r) { return r ? "<b>" + pct(r) + "</b>" : '<span class="blank">Not run</span>'; }) + "</tr>";
  h += '<tr class="wg"><th>VP margin</th>' + col(function (c, n, r) { return r ? sgn(r.margin) : "–"; }) + "</tr>";
  h += '<tr class="wg"><th>Islands at the end</th>' + col(function (c, n, r) { return r ? r.isl : "–"; }) + "</tr>";
  h += '<tr class="wg"><th>Own units lost</th>' + col(function (c, n, r) { return r ? r.lost : "–"; }) + "</tr>";
  h += "<tr><th>Risk</th>" + col(function (c) { return filled(c.risk) ? esc(c.risk) : '<span class="blank">Not written</span>'; }) + "</tr>";
  h += '<tr class="rec"><th>A5/A9 recommends</th>' + col(function (c, n) {
    return pk.rec === n ? '<span class="tag go">✓ Recommended</span>' + (canRec ? ' <button type="button" class="lnk" data-act="p-rec" data-n="">Clear</button>' : "")
      : canRec ? '<button type="button" class="btn sm" data-act="p-rec" data-n="' + n + '">Recommend</button>' : ""; }) + "</tr>";
  if (canPick) h += '<tr class="pickrow"><th>JFACC</th>' + col(function (c, n) {
    return '<button type="button" class="btn ' + (tent.coa === n ? "sm on" : "go sm") + '" data-act="p-pick" data-n="' + n + '">' + (tent.coa === n ? "✓ Selected" : "Select") + "</button>"; }) + "</tr>";
  h += "</tbody></table></div>";
  /* the branch: a backup COA and the trigger the game checks */
  var bk = locked ? pk.backup : tent.backup, tg = locked ? pk.trigger : tent.trigger;
  var others = b.filter(function (n) { return n !== main; });
  h += '<div class="branch"><p class="blk">Planned branch <small>optional: the JFACC may switch to the backup\'s line of effort once, after the trigger</small></p>';
  if (canPick) {
    h += '<div class="row brow2"><label class="mer"><span>Backup</span>' + sel('data-act="p-bk"', [["", "None"]].concat(others.map(function (n) { return [String(n), coaTitle(plan.coas[n], n)]; })), bk == null ? "" : String(bk), true) + "</label>" +
      '<label class="mer"><span>Trigger</span>' + sel('data-act="p-tg"', [["", "None"]].concat(TRIG.map(function (t) { return [t.k, t.name]; })), tg || "", true) + "</label></div>";
    h += '<div class="row lockrow"><button type="button" class="btn go" data-act="p-lock"' + (tent.coa == null ? " disabled" : "") + ">Lock in " + (tent.coa == null ? "the COA" : "COA " + (tent.coa + 1)) + "</button>" +
      '<small>' + (tent.coa == null ? "Select a COA first." : "Locks it for the whole match: its extra unit lands on day 1.") + "</small></div>";
  } else h += '<p>' + (bk != null && tg ? "Backup " + esc(coaTitle(plan.coas[bk], bk)) + ", if: " + esc(trigInfo(tg).name) + "." : '<span class="blank">No branch planned.</span>') + "</p>";
  return h + "</div>";
}
/* The whole planning room. o: {seats, phase, tab, tent, arrow, watch, terrain, only (read view)} */
function planHtml(plan, side, o) {
  fix(plan); o = o || {};
  var seats = o.seats || [], ph = o.phase, tab = o.tab || (pickedCoa(plan) ? "decide" : "mission");
  var canCoa = canEdit("coas.0", seats, ph) && plan.pick.coa == null, canWg = canEdit("wgReq", seats, ph) && plan.pick.coa == null;
  var h = '<div class="planroom"><div class="prhead"><p class="kick"><span class="dot ' + side + '"></span>' + NAME[side] + " planning</p>" +
    '<div class="prtabs" role="tablist">' + TABS.map(function (t) {
      return '<button type="button" role="tab" class="prtab' + (tab === t[0] ? " on" : "") + '" data-act="p-tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + "<small>" + t[2] + "</small></button>"; }).join("") + "</div>" +
    '<div class="pprog">' + progress(plan).map(function (p) { return '<span class="tag' + (p.done ? " go" : "") + '">' + (p.done ? "✓ " : "") + esc(p.label) + "</span>"; }).join("") + "</div></div>";
  if (tab === "mission") {
    h += missionHtml(side) + '<div class="mgrid"><div>' + ta(plan, "intel.likely", seats, ph, "Most likely enemy COA", 4, "What the enemy will most likely do, and where") +
      ta(plan, "intel.dangerous", seats, ph, "Most dangerous enemy COA", 4, "What would hurt you most") + "</div>" +
      '<div class="roles"><p class="blk">Who does what in planning</p><ul>' +
      "<li><b>A2</b> writes the enemy picture here.</li><li><b>A5/A9</b> builds up to three COAs, war-games them and recommends one.</li>" +
      "<li><b>A3, DIRMOBFOR, A4/A7, A6</b> check that each COA works for their units and buys.</li><li><b>JFACC</b> picks one on the Decision step, with a backup.</li></ul>" +
      '<p class="note">Short a player? One cadet can hold more than one seat (dual hatted).</p></div></div>';
  }
  if (tab === "coas") h += '<p class="note">' + (canCoa ? "Build two or three different ways to win. Each block changes how the war-game plays the COA; arrows are for the brief." : plan.pick.coa != null ? "The COA is locked in." : "The A5/A9 builds the COAs. Check that each one works for your seat.") + "</p>" +
    '<div class="coaslots">' + [0, 1, 2].map(function (n) { return coaSlot(plan, side, n, canCoa, o); }).join("") + "</div>";
  if (tab === "wg") {
    var b = built(plan);
    h += '<p class="note">The game plays each COA ' + WG_N + " times against a computer enemy (7 balanced, 7 aggressive, 7 defensive), with the same dice for every COA, so the numbers compare fairly. The computer follows the island order, the main effort for each phase and the build order.</p>" +
      (b.length ? '<div class="wgcards">' + b.map(function (n) { return wgCard(plan, side, n, canWg, o); }).join("") + "</div>" + watchHtml(plan, side, o) : '<p class="note">No COAs yet. Build them on step 2.</p>');
  }
  if (tab === "decide") h += matrix(plan, side, {tent: o.tent, canRec: canEdit("pick.rec", seats, ph), canPick: canEdit("pick.coa", seats, ph)});
  return h + "</div>";
}
function ta(plan, path, seats, phase, label, rows, ph) {
  var f = field(path), v = getPath(plan, path) || "", ok = canEdit(path, seats, phase);
  var who = f.own.length === SEATS.length ? "" : f.own.map(function (s) { return SEAT_NAME[s].split(" /")[0]; }).join(" or ") + (f.own.indexOf("JFACC") < 0 && f.when !== "over" ? " (or JFACC)" : "");
  return '<label class="fld pf"><span>' + esc(label) + (who ? ' <small class="own">' + esc(who) + "</small>" : "") + "</span>" +
    '<textarea class="textin" rows="' + rows + '" maxlength="' + f.max + '" data-pf="' + esc(path) + '"' + (ok ? "" : " readonly") + ' placeholder="' + esc(ph || "") + '">' + esc(v) + "</textarea></label>";
}
/* The read view of a side's plan (the White Cell's projector and the debrief). */
function para(t) { return filled(t) ? esc(String(t).trim()) : '<span class="blank">Not written</span>'; }
function briefDoc(plan, side) {
  fix(plan);
  var c = pickedCoa(plan), pk = plan.pick;
  return '<article class="opord"><p class="kick"><span class="dot ' + side + '"></span>' + NAME[side] + " plan</p>" +
    "<h4>Mission objective</h4><p>" + esc(MISSION[side] || "") + "</p>" +
    "<h4>Enemy picture (A2)</h4><p><b>Most likely:</b> " + para(plan.intel.likely) + "</p><p><b>Most dangerous:</b> " + para(plan.intel.dangerous) + "</p>" +
    "<h4>Course of action</h4>" + (c ? "<p><b>" + esc(coaTitle(c, pk.coa)) + ".</b> Line of effort: " + esc(E.EDGE[c.loe].name) + " (" + esc(E.EDGE[c.loe].text) + ")</p>" +
      "<p><b>Islands:</b> " + c.isl.map(islName).map(esc).join(" → ") + ". <b>Main effort:</b> " + c.me.map(function (k, i) { return PHASES[i][0] + " " + esc(focusName(k)); }).join(", ") + ".</p>" +
      "<p><b>Risk:</b> " + para(c.risk) + "</p>" +
      (pk.backup != null && pk.trigger ? "<p><b>Branch:</b> if " + esc(trigInfo(pk.trigger).name.toLowerCase()) + ", switch to " + esc(coaTitle(plan.coas[pk.backup], pk.backup)) + " (" + esc(E.EDGE[plan.coas[pk.backup].loe].name) + ").</p>" : "")
      : '<p><span class="blank">No COA locked in</span></p>') + "</article>";
}

/* ---------- during play: the COA, the planned branch and the A5/A9's assessment ---------- */
/* o: {side, seats, phase, view (the side's engine view), orders (the side's draft)} */
function branchState(plan, o) {
  var pk = plan.pick, v = o.view || {}, bk = pk.backup != null ? plan.coas[pk.backup] : null;
  if (!pickedCoa(plan) || !bk || !pk.trigger) return null;
  return {bk: bk, n: pk.backup, trig: trigInfo(pk.trigger), fired: trigFired(pk.trigger, v.moe), taken: !!v.branched, ordered: !!(o.orders && o.orders.branch)};
}
function acard(o) {
  return '<div class="acard coaplay' + (o.done ? " done" : "") + (o.todo ? " todo" : "") + (o.urgent ? " urgent" : "") + '"><button type="button" class="ahead" data-act="' + o.act + '" data-side="' + o.side + '">' +
    '<span class="aart">' + (o.art || "") + '</span><span class="atxt"><b>' + o.title + "</b><small" + (o.todo ? ' class="todo"' : "") + ">" + o.status + '</small></span><i class="ago" aria-hidden="true">›</i></button></div>';
}
function playCard(plan, o) {
  fix(plan);
  var c = pickedCoa(plan), planning = stage(o.phase) === "plan", sd = o.side, seats = o.seats || [], out = [];
  var img = function (n) { return root.SFUI ? root.SFUI.img(n, "", "") : ""; };
  var li = c ? loeInfo(sd, c.loe) : null;
  out.push(acard({side: sd, act: planning ? "p-brief" : "p-read", art: img(li ? li.art : root.SFUI ? root.SFUI.seatArt("A5") : ""), done: !!c, todo: !c && planning,
    title: c ? esc(coaTitle(c, plan.pick.coa)) : "Planning", status: c ? "Line of effort: " + esc(E.EDGE[(o.view && o.view.edge) || c.loe].name) : planning ? "Open planning: the A5/A9 builds the COAs, the JFACC decides" : "No COA locked in: no COA edge this match"}));
  if (!planning && c) {
    var b = branchState(plan, o), jf = seats.indexOf("JFACC") >= 0 && stage(o.phase) === "play";
    if (b) {
      var bn = esc(E.EDGE[b.bk.loe].name);
      if (b.taken) out.push(acard({side: sd, act: "p-read", art: img("branch.svg"), done: true, title: "Branch taken", status: "Now on " + bn}));
      else if (b.ordered) out.push(acard({side: sd, act: jf ? "p-unbranch" : "p-read", art: img("branch.svg"), done: true, title: "Branch ordered", status: "Switches to " + bn + " when the day resolves" + (jf ? " · tap to cancel" : "")}));
      else if (b.fired) out.push(acard({side: sd, act: jf ? "p-branch" : "p-read", art: img("branch.svg"), urgent: jf, title: "Branch point: " + esc(b.trig.name), status: jf ? "Tap to switch to COA " + (b.n + 1) + ": " + bn : "The JFACC may switch to " + bn}));
      else out.push(acard({side: sd, act: "p-read", art: img("branch.svg"), title: "Branch", status: "If " + esc(b.trig.name.toLowerCase()) + ": " + bn}));
    }
    var day = o.view ? o.view.turn : null, call = day != null ? plan.calls[day] : null, a5 = canEdit("calls." + day, seats, o.phase) && seats.indexOf("A5") >= 0;
    out.push(acard({side: sd, act: "p-a5", art: img(root.SFUI ? root.SFUI.seatArt("A5") : ""), done: !!call, urgent: a5 && !call && !(o.view && o.view.over),
      title: "Assessment (A5/A9)", status: call ? "Today's call: " + esc(focusName(call)) : "Measures of effectiveness" + (a5 ? " · make today's call" : "")}));
  }
  return out.join("");
}
/* The A5/A9's assessment: the measures of effectiveness each day, and today's main effort call. */
function assessHtml(plan, o) {
  fix(plan);
  var v = o.view || {}, m = v.moe || [], day = v.turn, c = pickedCoa(plan), seats = o.seats || [], ok = canEdit("calls." + day, seats, o.phase), call = plan.calls[day];
  var h = '<div class="assess"><p class="kick"><span class="dot ' + o.side + '"></span>' + NAME[o.side] + " assessment (A5/A9)</p><h2>Measures of effectiveness</h2>";
  h += m.length ? '<div class="mxwrap"><table class="matrix moet"><thead><tr><th>Day</th><th>VP</th><th>Islands held</th><th>Aircraft left</th><th>Own units lost</th><th>Enemy destroyed</th><th>Supply</th><th>Call</th></tr></thead><tbody>' +
    m.map(function (q) { return "<tr><th>" + q.d + "</th><td>" + q.vp + "</td><td>" + q.isl + "</td><td>" + q.air + "</td><td>" + q.lost + "</td><td>" + q.kills + "</td><td>" + q.sup + "</td><td>" + esc(focusName(plan.calls[q.d])) + "</td></tr>"; }).join("") + "</tbody></table></div>"
    : '<p class="note">The first numbers come in after day 1.</p>';
  if (c && day != null && !v.over) {
    var want = c.me[phaseOf(day)];
    h += '<h3>Today\'s call: main effort for day ' + day + "</h3><p class=\"note\">The plan says <b>" + esc(focusName(want)) + "</b> (" + PHASES[phaseOf(day)][0] + "). Recommend it, or change it if the numbers say so. The JFACC sees your call on the Main effort.</p>" +
      '<div class="tiles focus">' + E.FOCUS.map(function (f) {
        return '<button type="button" class="tile' + (call === f.k ? " on" : "") + '" data-act="p-call" data-k="' + f.k + '"' + (ok ? "" : " disabled") + ">" + (root.SFUI && root.SFUI.focusArt ? art(root.SFUI.focusArt(f)) : "") + '<span class="tn">' + esc(f.name) + "</span>" + (call === f.k ? '<b class="tc">✓</b>' : "") + "</button>"; }).join("") + "</div>";
  }
  return h + "</div>";
}
/* A line for the JFACC's main effort: the A5/A9's call and what the plan says for today. */
function callNote(plan, o) {
  fix(plan);
  var v = o.view || {}, day = v.turn, c = pickedCoa(plan); if (!c || day == null) return "";
  var call = plan.calls[day], want = c.me[phaseOf(day)];
  return '<p class="callnote"><b>A5/A9 call:</b> ' + (call ? esc(focusName(call)) : "none yet") + " · <b>The plan:</b> " + esc(focusName(want)) + "</p>";
}
/* ---------- the debrief (after action review) ---------- */
/* A small record of the game after each day, kept on the White Cell laptop for the replay. */
function snap(g) {
  var see = {}, gh = {};
  E.SIDES.forEach(function (s) {
    var v = E.view(g, s), bits = "";
    for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) bits += v.cells[x + "," + y] ? "1" : "0";
    see[s] = bits; gh[s] = v.ghosts.map(function (q) { return [q.type, q.x, q.y]; });
  });
  return {t: g.turn, vp: clone(g.vp), u: g.units.filter(function (u) { return u.alive && u.x != null; }).map(function (u) { return [u.id, u.type, u.side, u.x, u.y]; }),
    isl: SC.islands.map(function (i) { return g.islands[i.id].holder; }), see: see, gh: gh};
}
function short(type) { var d = U[type]; return d ? d.tag || d.short : type; }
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
  snaps.forEach(function (s, i) { if (i === 0 || i === snaps.length - 1 || i % 2 === 0) h += '<text class="ax" x="' + X(i) + '" y="' + (Hh - 4) + '" text-anchor="middle">' + (i === 0 ? "Start" : "D" + i) + "</text>"; });
  E.SIDES.forEach(function (sd) {
    h += '<polyline class="vpl ' + sd + '" points="' + snaps.map(function (s, i) { return X(i) + "," + Y(s.vp[sd]); }).join(" ") + '"/>';
    var l = snaps[snaps.length - 1]; h += '<circle class="vpd ' + sd + '" cx="' + X(snaps.length - 1) + '" cy="' + Y(l.vp[sd]) + '" r="3.5"/>';
  });
  return h + "</svg>";
}
function tracks(snaps, side, c) {
  var by = {};
  snaps.forEach(function (s) { s.u.forEach(function (u) { if (u[2] === side && U[u[1]] && U[u[1]].kind !== "space") (by[u[0]] = by[u[0]] || []).push([E.hexMid(u[3], u[4])[0] * c, E.hexMid(u[3], u[4])[1] * c]); }); });
  return Object.keys(by).map(function (id) {
    var p = by[id].filter(function (q, i, a) { return !i || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]; });
    return p.length > 1 ? '<polyline class="trk ' + side + '" points="' + p.map(function (q) { return q.join(","); }).join(" ") + '"/>' : "";
  }).join("");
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
   a seat gets its own side's moe, mainEffort list and branch). */
function a9Html(g, plan, s) {
  var c = pickedCoa(plan), pk = plan.pick, m = (g.moe && g.moe[s]) || [], last = m[m.length - 1] || {}, r = c ? wgOf(plan, pk.coa) : null;
  var me = g.me && g.me[s] ? g.me[s] : (g.history || []).map(function (h) { return h.orders && h.orders[s] ? h.orders[s].mainEffort : null; });
  var won = g.winner === s ? "Won" : g.winner === "draw" ? "Draw" : "Lost", margin = g.vp[s] - g.vp[E.OTHER[s]];
  var h = '<div class="a9side"><p class="ph"><span class="dot ' + s + '"></span>' + NAME[s] + ": " + (c ? esc(coaTitle(c, pk.coa)) + " <small>(" + esc(E.EDGE[c.loe].name) + ")</small>" : "no COA locked in") + "</p>";
  if (c && pk.backup != null && pk.trigger) h += '<p class="note">Branch: if ' + esc(trigInfo(pk.trigger).name.toLowerCase()) + ", COA " + (pk.backup + 1) + ". " + ((g.branched && g.branched[s]) ? "<b>Taken.</b>" : trigFired(pk.trigger, m) ? "The trigger happened; the JFACC stayed." : "The trigger never happened.") + "</p>";
  h += '<div class="mxwrap"><table class="matrix a9t"><thead><tr><th></th><th>War-game said</th><th>What happened</th></tr></thead><tbody>' +
    "<tr><th>Result</th><td>" + (r ? pct(r) + " wins" : "–") + "</td><td><b>" + won + "</b></td></tr>" +
    "<tr><th>VP margin</th><td>" + (r ? sgn(r.margin) : "–") + "</td><td>" + sgn(margin) + "</td></tr>" +
    "<tr><th>Islands at the end</th><td>" + (r ? r.isl : "–") + "</td><td>" + (last.isl != null ? last.isl : "–") + "</td></tr>" +
    "<tr><th>Own units lost</th><td>" + (r ? r.lost : "–") + "</td><td>" + (last.lost != null ? last.lost : "–") + "</td></tr>" +
    "<tr><th>Enemy destroyed</th><td>" + (r ? r.kills : "–") + "</td><td>" + (last.kills != null ? last.kills : "–") + "</td></tr></tbody></table></div>";
  if (m.length > 1) h += '<div class="moecs">' + moeChart(m, "isl", "Islands held") + moeChart(m, "air", "Aircraft left") + moeChart(m, "kills", "Enemy destroyed") + moeChart(m, "lost", "Own units lost") + "</div>";
  if (m.length) h += '<div class="mxwrap"><table class="matrix a9t calls"><thead><tr><th>Day</th>' + m.map(function (q) { return "<th>" + q.d + "</th>"; }).join("") + "</tr></thead><tbody>" +
    "<tr><th>The plan</th>" + m.map(function (q) { return "<td>" + (c ? esc(focusName(c.me[phaseOf(q.d)])) : "–") + "</td>"; }).join("") + "</tr>" +
    "<tr><th>A5/A9 call</th>" + m.map(function (q) { return "<td>" + esc(focusName(plan.calls[q.d])) + "</td>"; }).join("") + "</tr>" +
    "<tr><th>JFACC picked</th>" + m.map(function (q, i) { var k = me[i]; var same = plan.calls[q.d] && k === plan.calls[q.d]; return '<td class="' + (same ? "same" : "") + '">' + esc(focusName(k)) + "</td>"; }).join("") + "</tr></tbody></table></div>";
  return h + "</div>";
}
/* d: {game (the final state), snaps, plans {usa, china}, side (null = White Cell), turn (replay turn index), edit (seats may type the team notes)} */
function aarHtml(d) {
  var g = d.game, snaps = d.snaps || [], terrain = d.terrain || "", sides = d.side ? [d.side] : E.SIDES;
  sides.forEach(function (s) { fix(d.plans[s]); });
  var h = '<div class="aarhead"><h2>After action review</h2><div class="row"><button type="button" class="btn go" data-act="p-print">Print or save as PDF</button></div></div>';
  h += '<div class="aargrid">';
  h += '<section class="card"><h3>Result</h3><p class="big">' + esc(g.winner === "draw" ? "A draw" : NAME[g.winner] + " wins") + "</p><p>" + E.SIDES.map(function (s) { return '<span class="sc ' + s + '"><b>' + NAME[s] + "</b> " + g.vp[s] + " Victory Points (VP)</span>"; }).join(" ") +
    '</p><p class="note">Decided by the game, by the rules: points for islands held each day and at the end, for kills, and for a cratered enemy Main Base runway. ' + SC.islands.map(function (i) { var hd = g.islands[i.id].holder; return esc(i.name) + ": " + (hd ? NAME[hd] : "not held"); }).join(". ") + ".</p></section>";
  h += '<section class="card"><h3>Points over time</h3>' + (snaps.length > 1 ? vpChart(snaps) : '<p class="note">No days played.</p>') + "</section>";
  h += "</div>";
  h += '<section class="card a9"><h3>A9 assessment: the plan against what happened</h3><p class="note">The A5/A9 leads this part: what the war-game said, what really happened, the measures of effectiveness and the daily calls.</p>' +
    sides.map(function (s) { return a9Html(g, d.plans[s], s); }).join("") + "</section>";
  if (snaps.length > 1) {
    var last = snaps[snaps.length - 1];
    h += '<section class="card"><h3>The scheme of maneuver against what happened</h3><p class="note">Each staff\'s COA arrows, and the paths its units really took. Did the play follow the plan?</p><div class="aarmaps">' + sides.map(function (s) {
      var c = pickedCoa(d.plans[s]);
      return '<figure><figcaption><span class="dot ' + s + '"></span>' + NAME[s] + ": " + (c ? esc(coaTitle(c, d.plans[s].pick.coa)) : "no COA locked in") + "</figcaption>" +
        miniMap({u: [], see: last.see, gh: {}}, "truth", terrain, tracks(snaps, s, 10) + planDefs() + arrowSvg(c, s, "ghost")) + "</figure>";
    }).join("") + "</div></section>";
    var ti = Math.max(1, Math.min(snaps.length - 1, d.turn || snaps.length - 1)), sn = snaps[ti];
    h += '<section class="card"><h3>Replay: what each side saw next to the truth</h3><div class="row"><label class="fld inline">After day <input type="range" min="1" max="' + (snaps.length - 1) + '" value="' + ti + '" data-act="p-turn" aria-label="Turn"></label><b class="tnum">' + ("Day " + ti) + "</b></div>" +
      '<div class="aarmaps three">' + (d.side ? [d.side, "truth"] : ["usa", "truth", "china"]).map(function (m) {
        return "<figure><figcaption>" + (m === "truth" ? "The truth" : '<span class="dot ' + m + '"></span>What ' + NAME[m] + " saw") + "</figcaption>" + miniMap(sn, m, terrain) + "</figure>";
      }).join("") + "</div>" + (d.events && d.events[ti] && root.SFUI ? '<ol class="log aarlog">' + root.SFUI.logHtml(d.events[ti], false, "Nothing seen today.") + "</ol>" : "") + "</section>";
  }
  var inj = g.injects || [];
  h += '<section class="card"><h3>Injects</h3>' + (inj.length ? '<ul class="injlist">' + inj.map(function (i) { return "<li><b>Day " + i.turn + ":</b> " + esc(i.name) + (i.to && i.to !== "both" ? " (" + NAME[i.to] + ")" : "") + "</li>"; }).join("") + "</ul>" : '<p class="note">No injects this match.</p>');
  h += '<p class="note">Talk it through: how did your play change after each inject?</p></section>';
  h += '<section class="card"><h3>Team discussion</h3><p class="note">High level and not scored: what went well, what didn\'t, and why. Any seat can type; it saves with the AAR.</p>';
  sides.forEach(function (s) {
    var p = d.plans[s];
    h += '<div class="aardisc"><p class="ph"><span class="dot ' + s + '"></span>' + NAME[s] + "</p>" + AAR_AREAS.map(function (a) {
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
       view(side) (the side's engine view), orders(side) (its draft), setOrder(side, field, value) (a team order, for the
       branch), runWg(side, n) (run the war-game here instead of asking the White Cell laptop), noGate(), onBriefClose()} */
function screen(o) {
  var st = {turn: null, tab: null, tent: {coa: null, backup: null, trigger: null}, arrow: null, watch: null}, pending = {}, timers = {}, TER = null;
  function ter() { if (TER == null) TER = root.SFUI && root.SFUI.terrainSvg ? root.SFUI.terrainSvg() : ""; return TER; }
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
      coaEdit(sd(t), n, function (c) { if (k === "me" || k === "build") { c[k][i] = t.value || null; if (k === "build") c.build = c.build.filter(Boolean); } else c[k] = t.value; }, fin);
      if (fin && (k === "me" || k === "build")) refresh();
    }
  }
  function listen(el) {
    el.addEventListener("input", function (e) { var t = e.target; if (!t.dataset) return;
      if ((t.dataset.pf || t.dataset.coa != null) && t.tagName !== "SELECT") onField(t, false);
      if (t.dataset.act === "p-turn") { st.turn = +t.value; drawAar(); }
      if (t.dataset.act === "p-wday" && st.watch) { st.watch.day = +t.value; refresh(); } });
    el.addEventListener("change", function (e) { var t = e.target; if (!t.dataset) return;
      if (t.dataset.pf || t.dataset.coa != null) onField(t, true);
      if (t.dataset.act === "p-bk") { st.tent.backup = t.value === "" ? null : +t.value; refresh(); }
      if (t.dataset.act === "p-tg") { st.tent.trigger = t.value || null; refresh(); } });
  }
  /* Planning: the planning room fills the screen on every seat. */
  var briefAt = null;
  function briefBody(side, only) {
    var plan = o.plan(side);
    return planHtml(plan, side, {seats: only ? [] : o.seats(side), phase: o.phase(), tab: st.tab || (only ? "decide" : null), tent: st.tent, arrow: st.arrow, watch: st.watch, terrain: ter()});
  }
  function brief(side, only) {
    var plan = o.plan(side); if (!plan) return;
    /* Once the JFACC has locked in a COA, the planning room only opens to read it. */
    if (!only && activeCoa(plan)) only = true;
    briefAt = {side: side, only: !!only, kind: "plan"};
    if (only) st.tab = "decide";
    showDoc(briefBody(side, only), "coabrief full", only ? "Close" : "Start planning");
    briefAt = {side: side, only: !!only, kind: "plan"};
    gate();
  }
  function assess(side) {
    var plan = o.plan(side); if (!plan) return;
    showDoc(assessHtml(plan, {side: side, seats: o.seats(side), phase: o.phase(), view: o.view ? o.view(side) : null}), "assessdoc", "Close");
    briefAt = {side: side, only: true, kind: "assess"};
  }
  /* A new copy of the plan arrived: redraw the open planning room (or assessment) in place, keeping the caret. */
  function refresh() {
    var dl = document.getElementById("sfDoc"); if (!dl || !dl.open || !briefAt) return;
    if (!o.plan(briefAt.side)) return;
    if (briefAt.kind === "plan") {
      /* The JFACC locked in the COA (Captain Russell, 14 Dec 2026): every staff screen goes straight to the game map,
         with a banner naming the COA. */
      var lk = pickedCoa(o.plan(briefAt.side));
      if (lk && !briefAt.only) {
        var ls = briefAt.side, pn = o.plan(ls).pick.coa;
        dl.close(); o.redraw();
        if (root.SFFX) root.SFFX.banner("COA locked in", coaTitle(lk, pn), ls);
        return;
      }
    }
    var a = document.activeElement, keep = a && dl.contains(a) && a.dataset && (a.dataset.pf || a.dataset.coa != null) && a.tagName !== "SELECT" ? {sel: a.dataset.pf ? '[data-pf="' + a.dataset.pf + '"]' : '[data-coa="' + a.dataset.coa + '"][data-k="' + a.dataset.k + '"]', s: a.selectionStart, v: a.value} : null;
    var box = dl.querySelector(".sfdoc-in"), scr = dl.scrollTop;
    var html = briefAt.kind === "plan" ? briefBody(briefAt.side, briefAt.only) : assessHtml(o.plan(briefAt.side), {side: briefAt.side, seats: o.seats(briefAt.side), phase: o.phase(), view: o.view ? o.view(briefAt.side) : null});
    var inner = box && box.firstElementChild; if (!inner) return;
    var tmp = document.createElement("div"); tmp.innerHTML = html;
    inner.replaceWith(tmp.firstElementChild);
    dl.scrollTop = scr;
    if (keep) { var el = dl.querySelector(keep.sel); if (el) { el.value = keep.v; el.focus(); try { el.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
    dl.classList.add("still");
    gate();
  }
  /* Start planning opens once the JFACC has locked in a COA (the planning room closes by itself then). */
  function gate() {
    var dl = document.getElementById("sfDoc"), b = dl && dl.querySelector("[data-close]");
    if (!b || !briefAt || briefAt.only || briefAt.kind !== "plan") return;
    b.textContent = "Start planning";
    if (o.noGate && o.noGate()) { b.disabled = false; b.title = ""; return; }
    var pk = activeCoa(o.plan(briefAt.side));
    b.disabled = !pk; b.title = pk ? "" : "The JFACC locks in a COA first";
  }
  function newCoa(side, k) { return k ? template(side, k) : cleanCoa(side, {name: "", loe: LOE[0], isl: islByDist(side), me: [null, null, null], build: [], risk: "", arrows: []}); }
  function act(a, t) {
    var side = sd(t), plan = side && o.plan(side), n = t.dataset && t.dataset.n !== undefined && t.dataset.n !== "" ? +t.dataset.n : null;
    if (a === "p-brief") { brief(side); return true; }
    if (a === "p-read") { brief(side, true); return true; }
    if (a === "p-a5") { assess(side); return true; }
    if (!plan) return false;
    fix(plan);
    if (a === "p-tab") { st.tab = t.dataset.tab; st.arrow = null; refresh(); return true; }
    if (a === "p-tpl") { put(side, "coas." + n, newCoa(side, t.dataset.k), true); refresh(); return true; }
    if (a === "p-del") { put(side, "coas." + n, null, true); if (st.watch && st.watch.n === n) st.watch = null; refresh(); return true; }
    if (a === "p-loe") { coaEdit(side, n, function (c) { c.loe = t.dataset.k; }, true); refresh(); return true; }
    if (a === "p-isl") { var i = +t.dataset.i; coaEdit(side, n, function (c) { var q = c.isl[i]; c.isl[i] = c.isl[i - 1]; c.isl[i - 1] = q; }, true); refresh(); return true; }
    if (a === "p-clr") { coaEdit(side, n, function (c) { c.arrows = []; }, true); st.arrow = null; refresh(); return true; }
    if (a === "p-arrow") {
      if (!canEdit("coas." + n, o.seats(side), o.phase()) || plan.pick.coa != null) return true;
      var x = +t.dataset.x, y = +t.dataset.y, c = plan.coas[n]; if (!c) return true;
      if (!st.arrow || st.arrow.n !== n) { if (c.arrows.length < MAXARROWS) st.arrow = {n: n, at: [x, y]}; }
      else if (st.arrow.at[0] === x && st.arrow.at[1] === y) st.arrow = null;
      else { var f = st.arrow.at; st.arrow = null; coaEdit(side, n, function (q) { q.arrows.push([f[0], f[1], x, y]); }, true); }
      refresh(); return true;
    }
    if (a === "p-wg") {
      if (!canEdit("wgReq", o.seats(side), o.phase()) || plan.wgRun || !plan.coas[n]) return true;
      if (o.runWg) o.runWg(side, n); else { plan.wgRun = {i: n, k: 0, of: WG_N}; o.send(side, "wgReq", n); }
      refresh(); return true;
    }
    if (a === "p-watch") {
      if (st.watch && st.watch.n === n) { st.watch = null; return refresh(), true; }
      var r = wgOf(plan, n); if (!r || !bot()) return true;
      var w = wgGame(side, plan.coas[n], r.sample, {snaps: true});
      st.watch = {n: n, day: w.snaps.length - 1, snaps: w.snaps, enemy: w.enemy}; refresh(); return true;
    }
    if (a === "p-rec") { put(side, "pick.rec", n, true); refresh(); return true; }
    if (a === "p-pick") { st.tent.coa = n; if (st.tent.backup === n) st.tent.backup = null; refresh(); return true; }
    if (a === "p-lock") {
      if (st.tent.coa == null || !canEdit("pick.coa", o.seats(side), o.phase())) return true;
      var bk = st.tent.backup != null && st.tent.backup !== st.tent.coa ? st.tent.backup : null, tg = bk != null ? st.tent.trigger : null;
      put(side, "pick.backup", bk, true); put(side, "pick.trigger", tg, true); put(side, "pick.coa", st.tent.coa, true);
      o.redraw(); refresh(); return true;
    }
    if (a === "p-call") { var v = o.view ? o.view(side) : null; if (v) put(side, "calls." + v.turn, t.dataset.k, true); refresh(); o.redraw(); return true; }
    if (a === "p-branch" || a === "p-unbranch") {
      var bc = plan.pick.backup != null ? plan.coas[plan.pick.backup] : null;
      if (o.setOrder && bc) o.setOrder(side, "branch", a === "p-branch" ? bc.loe : null);
      o.redraw(); return true;
    }
    return false;
  }
  function showDoc(html, cls, closeTxt) {
    var dl = document.getElementById("sfDoc");
    if (!dl) {
      dl = document.createElement("dialog"); dl.id = "sfDoc"; document.body.appendChild(dl);
      dl.addEventListener("click", function (e) {
        if ((e.target === dl && !dl.classList.contains("full")) || e.target.dataset.close != null) return dl.close();
        var b = e.target.closest("[data-act]"); if (b && b.tagName !== "SELECT" && b.tagName !== "INPUT" && /^p-/.test(b.dataset.act)) act(b.dataset.act, b);
      });
      dl.addEventListener("close", function () { briefAt = null; st.arrow = null; if (o.onBriefClose) o.onBriefClose(); });
      listen(dl);
    }
    briefAt = null;
    var reopen = dl.open && dl.className.replace(/ still/, "") === "sfdoc " + (cls || "");
    dl.className = "sfdoc " + (cls || "") + (reopen ? " still" : "");
    dl.innerHTML = '<div class="sfdoc-in">' + html + '<div class="row"><button type="button" class="btn go" data-close>' + esc(closeTxt || "Close") + "</button></div></div>";
    if (!dl.open) { if (dl.showModal) dl.showModal(); else dl.setAttribute("open", ""); }
  }
  function drawAar() {
    if (!o.aarEl) return;
    var d = o.aarData && o.aarData(st.turn);
    o.aarEl.hidden = !d; if (!d) return;
    var a = document.activeElement, keep = a && o.aarEl.contains(a) && a.dataset.pf ? {pf: a.dataset.pf, side: a.dataset.side, s: a.selectionStart} : null;
    o.aarEl.innerHTML = aarHtml(d);
    if (keep) { var el = o.aarEl.querySelector('[data-pf="' + keep.pf + '"][data-side="' + keep.side + '"]'); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
  }
  if (o.aarEl) {
    listen(o.aarEl);
    o.aarEl.addEventListener("click", function (e) { var t = e.target.closest("[data-act]"); if (t && t.dataset.act === "p-print") { document.body.classList.add("print-aar"); window.print(); setTimeout(function () { document.body.classList.remove("print-aar"); }, 500); } });
  }
  function popts(side) { return {side: side, seats: o.seats(side), phase: o.phase(), view: o.view ? o.view(side) : null, orders: o.orders ? o.orders(side) : null}; }
  return {st: st, panel: function () { var side = o.side(); return playCard(o.plan(side), popts(side)); },
    card: function () { var side = o.side(); return playCard(o.plan(side), popts(side)); },
    callNote: function () { var side = o.side(); return side && o.plan(side) ? callNote(o.plan(side), popts(side)) : ""; },
    listen: listen, act: act, brief: brief, refresh: refresh, briefOpen: function () { return briefAt && briefAt.kind === "plan" ? briefAt : null; }, mapClick: function () { return false; }, overlay: function () { return ""; }, merge: merge, showDoc: showDoc, drawAar: drawAar};
}

var api = {blank: blank, fix: fix, checkDps: function () { return []; }, field: field, canEdit: canEdit, applyPatch: applyPatch, getPath: getPath,
  progress: progress, briefDoc: briefDoc, planHtml: planHtml, playCard: playCard, assessHtml: assessHtml, callNote: callNote, snap: snap, aarHtml: aarHtml,
  activeCoa: activeCoa, pickedCoa: pickedCoa, coaName: coaName, coaTitle: coaTitle, MISSION: MISSION, coaInfo: coaInfo, stage: stage, AAR_AREAS: AAR_AREAS, screen: screen,
  template: template, cleanCoa: cleanCoa, sig: sig, wgOf: wgOf, wgGame: wgGame, runWg: runWg, wargame: wargame, TRIG: TRIG, trigFired: trigFired, PHASES: PHASES, phaseOf: phaseOf, WG_N: WG_N};
root.SFPlan = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
