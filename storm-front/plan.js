/* Storm Front: planning and the debrief (week 4; reworked 13 Dec 2026, Captain Russell: no OPORD; COA development
   phase 18 Dec 2026, Captain Russell: the A5/A9 leads it; COA rework 18 Dec 2026, Captain Russell: no war-game,
   six COAs to pick from, then a pre-filled scheme of maneuver).
   SFPlan holds one side's plan:
   · Mission analysis: the mission and the A2's picture of the enemy (most likely and most dangerous enemy COA).
   · Build COAs: the A5/A9 proposes up to three COAs. Each starts from one of the side's six COAs (SFEngine.COAS:
     an extra starting unit and a building at the Main Base on day 1), then gets a scheme of maneuver from a list
     of pre-filled schemes (SCH: island hop, sweep then seize, strike their base, turtle defense, feint and land),
     each with a few options, and a risk note. The island order, the main effort for each phase, the build order
     and the arrows on the map all come from the scheme and its option (expand).
   · Decision: one comparison matrix and the A5/A9's recommendation. The JFACC locks in one COA and may plan a
     branch: a backup scheme of maneuver and the trigger the game checks.
   Only the locked COA changes play: its extra unit and building on day 1 (SFEngine.setCoa). During play the JFACC
   may switch to the backup scheme once after the trigger; the A5/A9 tracks the measures of effectiveness and
   recommends each day's main effort; after the match it leads the debrief as the A9. Nothing typed here is scored
   (his rule: nothing subjective affects play). Who writes what: each field names the seats that may edit it; the
   JFACC may edit every plan field. The White Cell laptop checks every edit again (applyPatch).
   Loaded after engine.js and ui.js; runs in the browser and in Node. */
(function (root) {
"use strict";
var E = root.SFEngine || (typeof require !== "undefined" ? require("./engine.js") : null);
var SC = E.SCENARIO, NAME = E.SIDE_NAME, U = E.UNITS, BLD = E.BUILDINGS || {};
var SEATS = E.SEATS.map(function (s) { return s.id; });
var SEAT_NAME = {}; E.SEATS.forEach(function (s) { SEAT_NAME[s.id] = s.name; });
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

var AAR_AREAS = [["plan", "The plan"], ["team", "Teamwork"], ["comms", "Communication"], ["intel", "Use of intel"], ["injects", "Reaction to injects"]];
var NCOA = 3;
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

/* ---------- the six COAs and the schemes of maneuver ---------- */
function coaList(side) { return E.COAS[side] || E.COAS.usa; }
function coaInfo(side, k) { return coaList(side).filter(function (c) { return c.k === k; })[0] || null; }
var COA_KEYS = coaList("usa").map(function (c) { return c.k; });
/* The pre-filled schemes of maneuver (names and one-line text from SFEngine.SCHEMES), each with a few options.
   me: the main effort for each phase; build: the buildings to stand up first; dflt: the scheme each COA starts with. */
var SCH = {
  hop: {art: "f-logistics.svg", opt: ["First island", [["near", "Nearest first"], ["port", "Port Selang first"], ["far", "Farthest first"]]],
    me: ["air", "logistics", "air"], build: ["amh", "depot"]},
  sweep: {art: "f-air.svg", opt: ["Clear the sky over", [["port", "Port Selang"], ["near", "The nearest island"], ["far", "The farthest island"]]],
    me: ["air", "air", "logistics"], build: ["sqops", "amh"]},
  base: {art: "f-strike.svg", opt: ["Hit first", [["gar", "Their garrisons"], ["sam", "Their SAMs"], ["main", "Their Main Base"]]],
    me: ["strike", "strike", "air"], build: ["wsa", "sqops"]},
  turtle: {art: "f-protect.svg", opt: ["Hold", [["home", "Home bases only"], ["near", "Home and the nearest island"]]],
    me: ["protect", "protect", "air"], build: ["ces", "depot"]},
  feint: {art: "f-isr.svg", opt: ["Land on", [["far", "The farthest island"], ["port", "Port Selang"], ["near", "The nearest island"]]],
    me: ["isr", "air", "logistics"], build: ["isr", "amh"]}
};
var SCH_KEYS = Object.keys(E.SCHEMES).filter(function (k) { return SCH[k]; });
var DFLT = {air: "sweep", seize: "hop", strike: "base", isr: "feint", defend: "turtle", sustain: "hop"};
function schName(k) { return E.SCHEMES[k] ? E.SCHEMES[k].name : "None"; }
function optOf(k, o) { var s = SCH[k]; if (!s) return null; return s.opt[1].filter(function (q) { return q[0] === o; })[0] || s.opt[1][0]; }
function schLine(k, o) { var p = optOf(k, o); return schName(k) + (p ? ": " + p[1].charAt(0).toLowerCase() + p[1].slice(1) : ""); }

/* The mission objective at the top of planning (Captain Russell, 13 Dec 2026): what every COA is for. */
var MISSION = {
  usa: "Restore control of the Halvara Sea islands. Seize and hold Banoka Island, Port Selang and Tavu Atoll through day " + SC.turns + ", keep the US air force in the fight, and avoid harm to civilian cities and shipping.",
  china: "Secure China's claim to the Halvara Sea islands. Seize and hold Banoka Island, Port Selang and Tavu Atoll through day " + SC.turns + ", keep the PLA air force in the fight, and avoid harm to civilian cities and shipping."
};
function missionHtml(side) { return '<div class="mission ' + side + '"><b>Mission objective</b><p>' + esc(MISSION[side] || MISSION.usa) + "</p></div>"; }
function islName(id) { var i = SC.islands.filter(function (q) { return q.id === id; })[0]; return i ? i.name : id; }
function islCell(id) { return SC.islands.filter(function (q) { return q.id === id; })[0].cells[0]; }
function bldOk(side, k) { var b = BLD[k]; return !!b && (!b.side || b.side === side); }
function focusName(k) { var f = E.focusOf(k); return f ? f.name : "None"; }
function baseOf(side, kind) { return (SC.bases || []).filter(function (b) { return b.side === side && b.kind === kind; }); }
function mainBaseOf(side) { return baseOf(side, "main")[0] || null; }
/* islands nearest the side's own fields first (as the computer staff orders them) */
function islByDist(side) {
  var fields = (SC.bases || []).filter(function (b) { return b.side === side; });
  var d = function (i) { return Math.min.apply(null, i.cells.map(function (c) { return Math.min.apply(null, fields.map(function (f) { return E.dist(f.x, f.y, c[0], c[1]); })); })); };
  return SC.islands.slice().sort(function (a, b) { return d(a) - d(b) || (b.income || 0) - (a.income || 0); }).map(function (i) { return i.id; });
}
function nearestBase(side, x, y) { return (SC.bases || []).filter(function (b) { return b.side === side; }).sort(function (a, b) { return E.dist(a.x, a.y, x, y) - E.dist(b.x, b.y, x, y); })[0]; }

/* ---------- a COA: one of the six, a scheme of maneuver and its option, and a risk note ---------- */
/* Stored as {k, sch, opt, risk}. expand(side, c) gives everything the scheme means:
   {isl: island ids in order, me: main effort for each phase, build: buildings first, arrows: [[x1, y1, x2, y2]]}. */
function expand(side, c) {
  if (!c) return null;
  var d = islByDist(side), port = "center", o = (optOf(c.sch, c.opt) || [""])[0], m = mainBaseOf(side), en = E.OTHER[side];
  var pick = function (k) { return k === "port" ? port : k === "far" ? d[d.length - 1] : d[0]; };
  var first = function (id) { return [id].concat(d.filter(function (q) { return q !== id; })); };
  var isl = d.slice(), arrows = [], at = function (id) { return islCell(id); }, A = function (p, q) { arrows.push([p[0], p[1], q[0], q[1]]); };
  var M = [m.x, m.y], s = SCH[c.sch] || SCH.hop;
  if (c.sch === "hop") { isl = first(pick(o)); A(M, at(isl[0])); A(at(isl[0]), at(isl[1])); A(at(isl[1]), at(isl[2])); }
  else if (c.sch === "sweep") { var t = pick(o), f = nearestBase(side, at(t)[0], at(t)[1]); isl = first(t); A(f ? [f.x, f.y] : M, at(t)); A(at(t), at(isl[1])); }
  else if (c.sch === "base") {
    var em = mainBaseOf(en), theirs = islByDist(en)[0], fwd = baseOf(en, "forward").sort(function (a, b) { return E.dist(m.x, m.y, a.x, a.y) - E.dist(m.x, m.y, b.x, b.y); })[0];
    if (o === "gar") { A(M, at(theirs)); isl = first(theirs); }
    else if (o === "sam") { A(M, [fwd.x, fwd.y]); }
    A(M, [em.x, em.y]);
  }
  else if (c.sch === "turtle") { baseOf(side, "forward").forEach(function (b) { A(M, [b.x, b.y]); }); if (o === "near") A(M, at(d[0])); }
  else if (c.sch === "feint") { var land = pick(o), show = d.filter(function (q) { return q !== land; })[0]; isl = first(land); A(M, at(show)); A(M, at(land)); }
  /* the COA's own building is already standing on day 1, so the scheme's build order skips it */
  var cb = coaInfo(side, c.k), build = s.build.filter(function (b) { return bldOk(side, b) && !(cb && cb.bld === b); });
  return {isl: isl, me: s.me.slice(), build: build, arrows: arrows};
}
function newCoa(side, k) { var c = coaInfo(side, k); if (!c) return null; var s = DFLT[k] || "hop"; return {k: k, sch: s, opt: SCH[s].opt[1][0][0], risk: c.risk}; }
function cleanCoa(side, v) {
  if (v === null) return null;
  if (!v || typeof v !== "object" || !coaInfo(side, v.k)) return undefined;
  var sch = SCH[v.sch] ? v.sch : DFLT[v.k] || "hop";
  return {k: v.k, sch: sch, opt: optOf(sch, v.opt)[0], risk: String(v.risk == null ? "" : v.risk).slice(0, 200)};
}

function blank() {
  var aar = {}; AAR_AREAS.forEach(function (a) { aar[a[0]] = {good: "", bad: ""}; });
  return {intel: {likely: "", dangerous: ""}, coas: [null, null, null], pick: {coa: null, backup: null, trigger: null, rec: null}, calls: {}, aar: aar};
}
/* Older plans (the pre-baked COA cards, the OPORD, the block-built COAs with a war-game) become the new shape;
   the intel and debrief notes stay. */
function fix(plan) {
  if (!plan) return blank();
  var b = blank();
  if (!plan.intel) plan.intel = b.intel;
  if (!Array.isArray(plan.coas) || plan.coas.length !== NCOA) plan.coas = b.coas;
  plan.coas = plan.coas.map(function (c) { return c && typeof c === "object" && COA_KEYS.indexOf(c.k) >= 0 && SCH[c.sch] ? c : null; });
  if (!plan.pick || typeof plan.pick !== "object") plan.pick = b.pick;
  ["coa", "rec"].forEach(function (k) { var v = plan.pick[k]; if (typeof v !== "number" || !plan.coas[v]) plan.pick[k] = null; });
  if (!SCH[plan.pick.backup]) plan.pick.backup = null;
  if (!trigInfo(plan.pick.trigger)) plan.pick.trigger = null;
  if (!plan.calls || typeof plan.calls !== "object") plan.calls = {};
  if (!plan.aar) plan.aar = b.aar;
  ["opord", "dps", "active", "wg", "wgRun"].forEach(function (k) { delete plan[k]; });
  return plan;
}

/* ---------- who may edit what, and the limits ---------- */
function field(path, side) {
  var p = path.split(".");
  if (p[0] === "intel" && (p[1] === "likely" || p[1] === "dangerous") && p.length === 2) return {own: ["A2"], max: 240, when: "plan"};
  if (p[0] === "coas" && p.length === 2 && /^[0-2]$/.test(p[1])) return {own: ["A5"], kind: "coa", when: "plan", side: side};
  if (path === "pick.rec") return {own: ["A5"], kind: "idxn", when: "plan"};
  if (path === "pick.coa") return {own: ["JFACC"], kind: "idx", when: "plan"};
  if (path === "pick.backup") return {own: ["JFACC"], kind: "sch", when: "plan"};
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
  if (f.kind === "sch") return v == null ? null : SCH[v] ? v : undefined;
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
/* The White Cell laptop's check on every edit. Returns true if it kept the change. side is the plan's side (it
   picks the side's six COAs). */
function applyPatch(plan, seats, phase, path, value, side) {
  if (typeof path !== "string" || !canEdit(path, seats, phase)) return false;
  fix(plan);
  var f = field(path), v = clean(f, value, side);
  if (v === undefined) return false;
  var locked = plan.pick.coa != null;
  /* the COA locks once picked: it puts its extra unit and building on the map on day 1 (Captain Russell, 13 Dec 2026) */
  if (path === "pick.coa") { if (locked) return plan.pick.coa === v; if (!plan.coas[v]) return false; plan.pick.coa = v; if (plan.pick.backup === plan.coas[v].sch) plan.pick.backup = null; return true; }
  if (locked && f.when === "plan" && path.indexOf("intel.") !== 0) return false;
  if (path === "pick.rec" && v != null && !plan.coas[v]) return false;
  if (f.kind === "coa") {
    var n = +path.split(".")[1];
    /* the same COA can't be proposed twice */
    if (v && plan.coas.some(function (c, i) { return c && i !== n && c.k === v.k; })) return false;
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
    {k: "intel", label: "A2 enemy picture", done: filled(plan.intel.likely) || filled(plan.intel.dangerous)},
    {k: "coas", label: "A5/A9 COAs (" + b.length + ")", done: b.length >= 2},
    {k: "rec", label: "A5/A9 recommends", done: plan.pick.rec != null},
    {k: "pick", label: "JFACC's decision", done: plan.pick.coa != null}
  ];
}
function pickedCoa(plan) { return plan && plan.pick && plan.pick.coa != null && plan.coas ? plan.coas[plan.pick.coa] || null : null; }
/* The COA and the scheme the engine gets at turn 1 (setCoa), or null. */
function activeCoa(plan) { var c = pickedCoa(plan); return c ? c.k : null; }
function activeScheme(plan) { var c = pickedCoa(plan); return c ? c.sch : null; }
function coaTitle(c, n, side) { var i = c && coaInfo(side || "usa", c.k); return "COA " + (n + 1) + (i ? ": " + i.name : ""); }
function coaName(plan, side) { var c = pickedCoa(plan); return c ? coaTitle(c, plan.pick.coa, side) : "No COA locked in"; }

/* ---------- the planning room (full screen on every seat; tabs for each step) ---------- */
function art(name, cls) { return root.SFUI && root.SFUI.img ? root.SFUI.img(name, cls || "", "") : ""; }
var TABS = [["mission", "1. Mission analysis", "A2"], ["coas", "2. Build COAs", "A5/A9"], ["decide", "3. Decision", "JFACC"]];
/* The planning map: the terrain, both Main Bases, the islands and a COA's arrows (drawn from its scheme). */
var MC = 10;
function arrowSvg(x, side, cls) {
  return (x && x.arrows || []).map(function (a, i) {
    var p = E.hexMid(a[0], a[1]), q = E.hexMid(a[2], a[3]);
    return '<line class="carrow ' + side + (cls ? " " + cls : "") + '" x1="' + (p[0] * MC).toFixed(1) + '" y1="' + (p[1] * MC).toFixed(1) + '" x2="' + (q[0] * MC).toFixed(1) + '" y2="' + (q[1] * MC).toFixed(1) + '" marker-end="url(#ah-' + side + ')"/>' +
      '<text class="cnum" x="' + ((p[0] + q[0]) / 2 * MC).toFixed(1) + '" y="' + ((p[1] + q[1]) / 2 * MC - 1.5).toFixed(1) + '">' + (i + 1) + "</text>";
  }).join("");
}
function planMap(side, x, o) {
  o = o || {};
  var h = planDefs();
  (SC.bases || []).forEach(function (b) { if (b.kind !== "main") return; var m = E.hexMid(b.x, b.y); h += '<rect class="mbase ' + b.side + '" x="' + (m[0] * MC - 3) + '" y="' + (m[1] * MC - 3) + '" width="6" height="6" rx="1"/>'; });
  SC.islands.forEach(function (i) { var m = E.hexMid(i.cells[0][0], i.cells[0][1]); h += '<text class="mname" x="' + (m[0] * MC).toFixed(1) + '" y="' + (m[1] * MC - 6).toFixed(1) + '">' + esc(i.name) + "</text>"; });
  h += arrowSvg(x, side);
  return '<div class="mini pmap">' + (o.terrain || "") + '<svg class="mov" viewBox="0 0 ' + E.mapW() * MC + " " + E.mapH() * MC + '">' + h + "</svg></div>";
}
function sel(attrs, opts, v, ok) {
  return "<select " + attrs + (ok ? "" : " disabled") + ">" + opts.map(function (q) { return '<option value="' + esc(q[0]) + '"' + (q[0] === (v || "") ? " selected" : "") + ">" + esc(q[1]) + "</option>"; }).join("") + "</select>";
}
function sgn(v) { return (v > 0 ? "+" : "") + v; }
function unitName(t) { return U[t] ? U[t].name : t; }
/* The six COAs at the top of Build COAs: the main choice (Captain Russell, 18 Dec 2026). */
function coaPicker(plan, side, ok) {
  var full = built(plan).length >= NCOA;
  return '<div class="coasix">' + coaList(side).map(function (q) {
    var n = plan.coas.map(function (c) { return c && c.k; }).indexOf(q.k), on = n >= 0;
    return '<button type="button" class="coa6 ' + side + (on ? " on" : "") + '" data-act="p-coa" data-k="' + q.k + '"' + (ok && (on || !full) ? "" : " disabled") + ">" +
      '<span class="c6art">' + art(q.art) + (on ? '<b class="c6n">COA ' + (n + 1) + "</b>" : "") + "</span>" +
      '<span class="c6name">' + esc(q.name) + "</span>" +
      '<span class="c6get"><span>' + esc(unitName(q.grant[0])) + "</span><span>" + esc(BLD[q.bld] ? BLD[q.bld].name : "") + "</span></span></button>";
  }).join("") + "</div>";
}
/* One proposed COA on the Build COAs tab: the COA, its scheme of maneuver and option, the map and the risk. */
function coaSlot(plan, side, n, ok, o) {
  var c = plan.coas[n]; if (!c) return "";
  var q = coaInfo(side, c.k), x = expand(side, c), dis = ok ? "" : " disabled", s = SCH[c.sch];
  var h = '<article class="coaslot ' + side + '"><div class="cshead"><span class="cnum2">COA ' + (n + 1) + "</span><b>" + esc(q.name) + "</b>" +
    (ok ? '<button type="button" class="lnk" data-act="p-del" data-n="' + n + '" title="Take this COA off">Remove</button>' : "") + "</div>" +
    '<p class="c6eff">' + esc(q.effect) + "</p>";
  h += '<p class="blk">Scheme of maneuver</p><div class="schs">' + SCH_KEYS.map(function (k) {
    return '<button type="button" class="sch' + (c.sch === k ? " on" : "") + '" data-act="p-sch" data-n="' + n + '" data-k="' + k + '"' + dis + ">" + art(SCH[k].art) +
      "<span><b>" + esc(schName(k)) + "</b><small>" + esc(E.SCHEMES[k].text) + "</small></span></button>"; }).join("") + "</div>";
  h += '<p class="blk">' + esc(s.opt[0]) + '</p><div class="seg sm schopt">' + s.opt[1].map(function (p) {
    return '<button type="button" aria-pressed="' + (c.opt === p[0]) + '" data-act="p-opt" data-n="' + n + '" data-k="' + p[0] + '"' + dis + ">" + esc(p[1]) + "</button>"; }).join("") + "</div>";
  h += planMap(side, x, {terrain: o.terrain}) +
    '<p class="note schsum"><b>Islands:</b> ' + x.isl.map(islName).map(esc).join(" → ") + ". <b>Main effort:</b> " + x.me.map(focusName).map(esc).join(", then ") + ".</p>";
  h += '<p class="blk">Risk</p><textarea class="textin" rows="2" maxlength="200" data-coa="' + n + '" data-k="risk" placeholder="What could go wrong, and how you would handle it"' + (ok ? "" : " readonly") + ">" + esc(c.risk) + "</textarea>";
  return h + "</article>";
}
/* The comparison matrix (the Decision tab). */
function matrix(plan, side, o) {
  var b = built(plan), pk = plan.pick, locked = pk.coa != null, tent = o.tent || {}, canRec = o.canRec && !locked, canPick = o.canPick && !locked;
  if (!b.length) return '<p class="note">No COAs yet. The A5/A9 builds them on step 2.</p>';
  var col = function (fn) { return b.map(function (n) { var c = plan.coas[n]; return "<td>" + fn(c, n, coaInfo(side, c.k), expand(side, c)) + "</td>"; }).join(""); };
  var main = locked ? pk.coa : tent.coa;
  var h = '<div class="mxwrap"><table class="matrix ' + side + '"><thead><tr><th></th>' + b.map(function (n) {
    var q = coaInfo(side, plan.coas[n].k);
    return '<th class="' + (main === n ? "main" : "") + '"><span class="mxart">' + art(q.art) + "</span>COA " + (n + 1) + "<b>" + esc(q.name) + "</b>" +
      (locked && pk.coa === n ? '<span class="tag go">✓ Locked in</span>' : "") + "</th>"; }).join("") + "</tr></thead><tbody>";
  h += "<tr><th>Extra unit</th>" + col(function (c, n, q) { return esc(unitName(q.grant[0])); }) + "</tr>";
  h += "<tr><th>Building on day 1</th>" + col(function (c, n, q) { return esc(BLD[q.bld] ? BLD[q.bld].name : ""); }) + "</tr>";
  h += "<tr><th>Scheme of maneuver</th>" + col(function (c) { return "<b>" + esc(schName(c.sch)) + "</b><small>" + esc(optOf(c.sch, c.opt)[1]) + "</small>"; }) + "</tr>";
  h += "<tr><th>Islands</th>" + col(function (c, n, q, x) { return x.isl.map(islName).map(esc).join(" → "); }) + "</tr>";
  h += "<tr><th>Main effort</th>" + col(function (c, n, q, x) { return x.me.map(function (k, i) { return '<span class="ph3">D' + PHASES[i][1] + "-" + PHASES[i][2] + "</span> " + esc(focusName(k)); }).join("<br>"); }) + "</tr>";
  h += "<tr><th>Risk</th>" + col(function (c) { return filled(c.risk) ? esc(c.risk) : '<span class="blank">Not written</span>'; }) + "</tr>";
  h += '<tr class="rec"><th>A5/A9 recommends</th>' + col(function (c, n) {
    return pk.rec === n ? '<span class="tag go">✓ Recommended</span>' + (canRec ? ' <button type="button" class="lnk" data-act="p-rec" data-n="">Clear</button>' : "")
      : canRec ? '<button type="button" class="btn sm" data-act="p-rec" data-n="' + n + '">Recommend</button>' : ""; }) + "</tr>";
  if (canPick) h += '<tr class="pickrow"><th>JFACC</th>' + col(function (c, n) {
    return '<button type="button" class="btn ' + (tent.coa === n ? "sm on" : "go sm") + '" data-act="p-pick" data-n="' + n + '">' + (tent.coa === n ? "✓ Selected" : "Select") + "</button>"; }) + "</tr>";
  h += "</tbody></table></div>";
  /* the branch: a backup scheme of maneuver and the trigger the game checks */
  var bk = locked ? pk.backup : tent.backup, tg = locked ? pk.trigger : tent.trigger, cur = main != null && plan.coas[main] ? plan.coas[main].sch : null;
  h += '<div class="branch"><p class="blk">Planned branch <small>optional: after the trigger, the JFACC may switch to the backup scheme of maneuver once</small></p>';
  if (canPick) {
    h += '<div class="row brow2"><label class="mer"><span>Backup scheme</span>' + sel('data-act="p-bk"', [["", "None"]].concat(SCH_KEYS.filter(function (k) { return k !== cur; }).map(function (k) { return [k, schName(k)]; })), bk || "", true) + "</label>" +
      '<label class="mer"><span>Trigger</span>' + sel('data-act="p-tg"', [["", "None"]].concat(TRIG.map(function (t) { return [t.k, t.name]; })), tg || "", true) + "</label></div>";
    h += '<div class="row lockrow"><button type="button" class="btn go" data-act="p-lock"' + (tent.coa == null ? " disabled" : "") + ">Lock in " + (tent.coa == null ? "the COA" : "COA " + (tent.coa + 1)) + "</button>" +
      '<small>' + (tent.coa == null ? "Select a COA first." : "Locks it for the whole match: its extra unit and building are there on day 1.") + "</small></div>";
  } else h += '<p>' + (bk && tg ? "Backup scheme " + esc(schName(bk)) + ", if: " + esc(trigInfo(tg).name) + "." : '<span class="blank">No branch planned.</span>') + "</p>";
  return h + "</div>";
}
/* The whole planning room. o: {seats, phase, tab, tent, terrain} */
function planHtml(plan, side, o) {
  fix(plan); o = o || {};
  var seats = o.seats || [], ph = o.phase, tab = o.tab || (pickedCoa(plan) ? "decide" : "mission");
  if (!TABS.some(function (t) { return t[0] === tab; })) tab = "mission";
  var canCoa = canEdit("coas.0", seats, ph) && plan.pick.coa == null;
  var h = '<div class="planroom"><div class="prhead"><p class="kick"><span class="dot ' + side + '"></span>' + NAME[side] + " planning</p>" +
    '<div class="prtabs" role="tablist">' + TABS.map(function (t) {
      return '<button type="button" role="tab" class="prtab' + (tab === t[0] ? " on" : "") + '" data-act="p-tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + "<small>" + t[2] + "</small></button>"; }).join("") + "</div>" +
    '<div class="pprog">' + progress(plan).map(function (p) { return '<span class="tag' + (p.done ? " go" : "") + '">' + (p.done ? "✓ " : "") + esc(p.label) + "</span>"; }).join("") + "</div></div>";
  if (tab === "mission") {
    h += missionHtml(side) + '<div class="mgrid"><div>' + ta(plan, "intel.likely", seats, ph, "Most likely enemy COA", 4, "What the enemy will most likely do, and where") +
      ta(plan, "intel.dangerous", seats, ph, "Most dangerous enemy COA", 4, "What would hurt you most") + "</div>" +
      '<div class="roles"><p class="blk">Who does what in planning</p><ul>' +
      "<li><b>A2</b> writes the enemy picture here.</li><li><b>A5/A9</b> picks up to three of the six COAs, gives each a scheme of maneuver and recommends one.</li>" +
      "<li><b>A3, DIRMOBFOR, A4/A7, A6</b> check that each COA works for their units and buys.</li><li><b>JFACC</b> locks one in on the Decision step, with a backup scheme.</li></ul>" +
      '<p class="note">Short a player? One cadet can hold more than one seat (dual hatted).</p></div></div>';
  }
  if (tab === "coas") {
    var b = built(plan);
    h += '<p class="note">' + (canCoa ? "Pick up to three COAs. Each one puts an extra unit and a building at your Main Base on day 1. Then give each a scheme of maneuver." : plan.pick.coa != null ? "The COA is locked in." : "The A5/A9 picks the COAs. Check that each one works for your seat.") + "</p>" +
      coaPicker(plan, side, canCoa) +
      (b.length ? '<div class="coaslots">' + b.map(function (n) { return coaSlot(plan, side, n, canCoa, o); }).join("") + "</div>" : "");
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
  var c = pickedCoa(plan), pk = plan.pick, q = c && coaInfo(side, c.k), x = c && expand(side, c);
  return '<article class="opord"><p class="kick"><span class="dot ' + side + '"></span>' + NAME[side] + " plan</p>" +
    "<h4>Mission objective</h4><p>" + esc(MISSION[side] || "") + "</p>" +
    "<h4>Enemy picture (A2)</h4><p><b>Most likely:</b> " + para(plan.intel.likely) + "</p><p><b>Most dangerous:</b> " + para(plan.intel.dangerous) + "</p>" +
    "<h4>Course of action</h4>" + (c ? "<p><b>" + esc(coaTitle(c, pk.coa, side)) + ".</b> " + esc(q.effect) + "</p>" +
      "<p><b>Scheme of maneuver:</b> " + esc(schLine(c.sch, c.opt)) + ". <b>Islands:</b> " + x.isl.map(islName).map(esc).join(" → ") + ". <b>Main effort:</b> " + x.me.map(function (k, i) { return PHASES[i][0] + " " + esc(focusName(k)); }).join(", ") + ".</p>" +
      "<p><b>Risk:</b> " + para(c.risk) + "</p>" +
      (pk.backup && pk.trigger ? "<p><b>Branch:</b> if " + esc(trigInfo(pk.trigger).name.toLowerCase()) + ", switch to " + esc(schName(pk.backup)) + ".</p>" : "")
      : '<p><span class="blank">No COA locked in</span></p>') + "</article>";
}
/* The scheme in effect: the backup's once the branch is taken. */
function schemeNow(plan, v) { var c = pickedCoa(plan); if (!c) return null; var k = v && v.scheme; return SCH[k] ? k : c.sch; }
function planNow(plan, side, v) { var c = pickedCoa(plan); if (!c) return null; var k = schemeNow(plan, v); return expand(side, k === c.sch ? c : {k: c.k, sch: k, opt: null}); }

/* ---------- during play: the COA, the planned branch and the A5/A9's assessment ---------- */
/* o: {side, seats, phase, view (the side's engine view), orders (the side's draft)} */
function branchState(plan, o) {
  var pk = plan.pick, v = o.view || {}, bk = pk.backup;
  if (!pickedCoa(plan) || !bk || !pk.trigger) return null;
  return {bk: bk, trig: trigInfo(pk.trigger), fired: trigFired(pk.trigger, v.moe), taken: !!v.branched, ordered: !!(o.orders && o.orders.branch)};
}
function acard(o) {
  return '<div class="acard coaplay' + (o.done ? " done" : "") + (o.todo ? " todo" : "") + (o.urgent ? " urgent" : "") + '"><button type="button" class="ahead" data-act="' + o.act + '" data-side="' + o.side + '">' +
    '<span class="aart">' + (o.art || "") + '</span><span class="atxt"><b>' + o.title + "</b><small" + (o.todo ? ' class="todo"' : "") + ">" + o.status + '</small></span><i class="ago" aria-hidden="true">›</i></button></div>';
}
function playCard(plan, o) {
  fix(plan);
  var c = pickedCoa(plan), planning = stage(o.phase) === "plan", sd = o.side, seats = o.seats || [], out = [];
  var img = function (n) { return root.SFUI ? root.SFUI.img(n, "", "") : ""; };
  var li = c ? coaInfo(sd, c.k) : null;
  out.push(acard({side: sd, act: planning ? "p-brief" : "p-read", art: img(li ? li.art : root.SFUI ? root.SFUI.seatArt("A5") : ""), done: !!c, todo: !c && planning,
    title: c ? esc(coaTitle(c, plan.pick.coa, sd)) : "Planning", status: c ? "Scheme: " + esc(schName(schemeNow(plan, o.view))) : planning ? "Open planning: the A5/A9 builds the COAs, the JFACC decides" : "No COA locked in: no extra unit this match"}));
  if (!planning && c) {
    var b = branchState(plan, o), jf = seats.indexOf("JFACC") >= 0 && stage(o.phase) === "play";
    if (b) {
      var bn = esc(schName(b.bk));
      if (b.taken) out.push(acard({side: sd, act: "p-read", art: img("branch.svg"), done: true, title: "Branch taken", status: "Now on " + bn}));
      else if (b.ordered) out.push(acard({side: sd, act: jf ? "p-unbranch" : "p-read", art: img("branch.svg"), done: true, title: "Branch ordered", status: "Switches to " + bn + " when the day resolves" + (jf ? " · tap to cancel" : "")}));
      else if (b.fired) out.push(acard({side: sd, act: jf ? "p-branch" : "p-read", art: img("branch.svg"), urgent: jf, title: "Branch point: " + esc(b.trig.name), status: jf ? "Tap to switch to " + bn : "The JFACC may switch to " + bn}));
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
    var want = planNow(plan, o.side, v).me[phaseOf(day)];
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
  var call = plan.calls[day], want = planNow(plan, o.side, v).me[phaseOf(day)];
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
  var c = pickedCoa(plan), pk = plan.pick, m = (g.moe && g.moe[s]) || [], last = m[m.length - 1] || {}, x = c ? expand(s, c) : null;
  var me = g.me && g.me[s] ? g.me[s] : (g.history || []).map(function (h) { return h.orders && h.orders[s] ? h.orders[s].mainEffort : null; });
  var won = g.winner === s ? "Won" : g.winner === "draw" ? "Draw" : "Lost", margin = g.vp[s] - g.vp[E.OTHER[s]];
  var h = '<div class="a9side"><p class="ph"><span class="dot ' + s + '"></span>' + NAME[s] + ": " + (c ? esc(coaTitle(c, pk.coa, s)) + " <small>(" + esc(schLine(c.sch, c.opt)) + ")</small>" : "no COA locked in") + "</p>";
  if (c && pk.backup != null && pk.trigger) h += '<p class="note">Branch: if ' + esc(trigInfo(pk.trigger).name.toLowerCase()) + ", " + esc(schName(pk.backup)) + ". " + ((g.branched && g.branched[s]) ? "<b>Taken.</b>" : trigFired(pk.trigger, m) ? "The trigger happened; the JFACC stayed." : "The trigger never happened.") + "</p>";
  var dash = function (v) { return v != null ? v : "–"; };
  h += '<div class="mxwrap"><table class="matrix a9t"><thead><tr><th>Result</th><th>VP margin</th><th>Islands at the end</th><th>Own units lost</th><th>Enemy destroyed</th></tr></thead><tbody>' +
    "<tr><td><b>" + won + "</b></td><td>" + sgn(margin) + "</td><td>" + dash(last.isl) + "</td><td>" + dash(last.lost) + "</td><td>" + dash(last.kills) + "</td></tr></tbody></table></div>";
  if (m.length > 1) h += '<div class="moecs">' + moeChart(m, "isl", "Islands held") + moeChart(m, "air", "Aircraft left") + moeChart(m, "kills", "Enemy destroyed") + moeChart(m, "lost", "Own units lost") + "</div>";
  if (m.length) h += '<div class="mxwrap"><table class="matrix a9t calls"><thead><tr><th>Day</th>' + m.map(function (q) { return "<th>" + q.d + "</th>"; }).join("") + "</tr></thead><tbody>" +
    "<tr><th>The plan</th>" + m.map(function (q) { return "<td>" + (x ? esc(focusName(x.me[phaseOf(q.d)])) : "–") + "</td>"; }).join("") + "</tr>" +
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
  h += '<section class="card a9"><h3>A9 assessment: the plan against what happened</h3><p class="note">The A5/A9 leads this part: the COA and scheme, what really happened, the measures of effectiveness and the daily calls.</p>' +
    sides.map(function (s) { return a9Html(g, d.plans[s], s); }).join("") + "</section>";
  if (snaps.length > 1) {
    var last = snaps[snaps.length - 1];
    h += '<section class="card"><h3>The scheme of maneuver against what happened</h3><p class="note">Each staff\'s COA arrows, and the paths its units really took. Did the play follow the plan?</p><div class="aarmaps">' + sides.map(function (s) {
      var c = pickedCoa(d.plans[s]);
      return '<figure><figcaption><span class="dot ' + s + '"></span>' + NAME[s] + ": " + (c ? esc(coaTitle(c, d.plans[s].pick.coa, s)) : "no COA locked in") + "</figcaption>" +
        miniMap({u: [], see: last.see, gh: {}}, "truth", terrain, tracks(snaps, s, 10) + planDefs() + arrowSvg(c && expand(s, c), s, "ghost")) + "</figure>";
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
       branch), noGate(), onBriefClose()} */
function screen(o) {
  var st = {turn: null, tab: null, tent: {coa: null, backup: null, trigger: null}}, pending = {}, timers = {}, TER = null;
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
      coaEdit(sd(t), n, function (c) { c[k] = t.value; }, fin);
    }
  }
  function listen(el) {
    el.addEventListener("input", function (e) { var t = e.target; if (!t.dataset) return;
      if ((t.dataset.pf || t.dataset.coa != null) && t.tagName !== "SELECT") onField(t, false);
      if (t.dataset.act === "p-turn") { st.turn = +t.value; drawAar(); }
    });
    el.addEventListener("change", function (e) { var t = e.target; if (!t.dataset) return;
      if (t.dataset.pf || t.dataset.coa != null) onField(t, true);
      if (t.dataset.act === "p-bk") { st.tent.backup = t.value || null; refresh(); }
      if (t.dataset.act === "p-tg") { st.tent.trigger = t.value || null; refresh(); } });
  }
  /* Planning: the planning room fills the screen on every seat. */
  var briefAt = null;
  function briefBody(side, only) {
    var plan = o.plan(side);
    return planHtml(plan, side, {seats: only ? [] : o.seats(side), phase: o.phase(), tab: st.tab || (only ? "decide" : null), tent: st.tent, terrain: ter()});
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
        if (root.SFFX) root.SFFX.banner("COA locked in", coaTitle(lk, pn, ls), ls);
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
  function act(a, t) {
    var side = sd(t), plan = side && o.plan(side), n = t.dataset && t.dataset.n !== undefined && t.dataset.n !== "" ? +t.dataset.n : null;
    if (a === "p-brief") { brief(side); return true; }
    if (a === "p-read") { brief(side, true); return true; }
    if (a === "p-a5") { assess(side); return true; }
    if (!plan) return false;
    fix(plan);
    if (a === "p-tab") { st.tab = t.dataset.tab; refresh(); return true; }
    /* A tap on one of the six COAs adds it to the first open slot, or takes it off again. */
    if (a === "p-coa") {
      var at = plan.coas.map(function (c) { return c && c.k; }).indexOf(t.dataset.k);
      if (at >= 0) put(side, "coas." + at, null, true);
      else { var free = plan.coas.indexOf(null); if (free >= 0) put(side, "coas." + free, newCoa(side, t.dataset.k), true); }
      refresh(); return true;
    }
    if (a === "p-del") { put(side, "coas." + n, null, true); refresh(); return true; }
    if (a === "p-sch") { coaEdit(side, n, function (c) { if (c.sch !== t.dataset.k) { c.sch = t.dataset.k; c.opt = SCH[c.sch].opt[1][0][0]; } }, true); refresh(); return true; }
    if (a === "p-opt") { coaEdit(side, n, function (c) { c.opt = t.dataset.k; }, true); refresh(); return true; }
    if (a === "p-rec") { put(side, "pick.rec", n, true); refresh(); return true; }
    if (a === "p-pick") { st.tent.coa = n; if (plan.coas[n] && st.tent.backup === plan.coas[n].sch) st.tent.backup = null; refresh(); return true; }
    if (a === "p-lock") {
      if (st.tent.coa == null || !canEdit("pick.coa", o.seats(side), o.phase())) return true;
      var mc = plan.coas[st.tent.coa], bk = st.tent.backup && mc && st.tent.backup !== mc.sch ? st.tent.backup : null, tg = bk ? st.tent.trigger : null;
      put(side, "pick.backup", bk, true); put(side, "pick.trigger", tg, true); put(side, "pick.coa", st.tent.coa, true);
      o.redraw(); refresh(); return true;
    }
    if (a === "p-call") { var v = o.view ? o.view(side) : null; if (v) put(side, "calls." + v.turn, t.dataset.k, true); refresh(); o.redraw(); return true; }
    if (a === "p-branch" || a === "p-unbranch") {
      var bc = plan.pick.backup;
      if (o.setOrder && bc) o.setOrder(side, "branch", a === "p-branch" ? bc : null);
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
      dl.addEventListener("close", function () { briefAt = null; if (o.onBriefClose) o.onBriefClose(); });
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
  activeScheme: activeScheme, newCoa: newCoa, cleanCoa: cleanCoa, expand: expand, SCH: SCH, schName: schName, schLine: schLine, planNow: planNow, coaList: coaList,
  TRIG: TRIG, trigFired: trigFired, PHASES: PHASES, phaseOf: phaseOf};
root.SFPlan = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
