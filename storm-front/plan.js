/* Storm Front: planning, decision points and the debrief (week 4, Captain Russell, 13 Dec 2026).
   SFPlan holds one side's plan: the A2's intel estimate, two COAs drawn on the map, the JFACC's pick,
   a short five-paragraph OPORD, up to three decision points, and after the match the team's debrief notes.
   Nothing here changes the game or the score (his rule: nothing subjective affects play); the plan is the
   staff's own record, briefed to the White Cell and laid over what really happened in the debrief.
   Who writes what: each field names the seats that may edit it (OWN); the JFACC may edit every plan field.
   The White Cell laptop checks every edit again (applyPatch) before it keeps it.
   Loaded after engine.js and ui.js; runs in the browser and in Node. */
(function (root) {
"use strict";
var E = root.SFEngine || (typeof require !== "undefined" ? require("./engine.js") : null);
var SC = E.SCENARIO, NAME = E.SIDE_NAME, U = E.UNITS;
var SEATS = E.SEATS.map(function (s) { return s.id; });
var STAFF = SEATS.filter(function (s) { return s !== "JFACC"; });
var SEAT_NAME = {}; E.SEATS.forEach(function (s) { SEAT_NAME[s.id] = s.name; });
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

var AAR_AREAS = [["plan", "The plan"], ["team", "Teamwork"], ["comms", "Communication"], ["intel", "Use of intel"], ["injects", "Reaction to injects"]];
var COA_LETTER = ["A", "B"];

function blank() {
  var task = {}; STAFF.forEach(function (s) { task[s] = ""; });
  var aar = {}; AAR_AREAS.forEach(function (a) { aar[a[0]] = {good: "", bad: ""}; });
  return {
    intel: {likely: "", dangerous: ""},
    coas: [0, 1].map(function () { return {name: "", concept: "", risk: "", arrows: [], obj: null}; }),
    pick: {coa: null, why: ""}, active: null,
    opord: {situation: "", mission: "", purpose: "", tasks: "", endstate: "", phases: "", task: task, sustain: "", successor: null},
    dps: [0, 1, 2].map(function () { return {trig: null, then: "", fired: null, resp: null, note: ""}; }),
    aar: aar
  };
}

/* ---------- decision point triggers: things the game can see happen ---------- */
var CLASS = {tanker: ["kc46", "yy20"], awacs: ["e3", "kj500"], bomber: ["b2", "h6k"]};
var TRIGS = [
  {k: "island-lost", label: "The enemy takes an island", needs: "island"},
  {k: "island-won", label: "We take an island", needs: "island"},
  {k: "behind", label: "We fall behind on points", needs: "n"},
  {k: "turn", label: "A turn starts", needs: "turn"},
  {k: "runway", label: "One of our runways is cratered"},
  {k: "lost-tanker", label: "We lose a tanker"},
  {k: "lost-awacs", label: "We lose our radar plane"},
  {k: "lost-bomber", label: "We lose our bomber"},
  {k: "roe", label: "Strikes on home bases unlock"},
  {k: "inject", label: "The first inject comes in"}
];
var TRIG = {}; TRIGS.forEach(function (t) { TRIG[t.k] = t; });
function islandName(id) { var i = SC.islands.filter(function (q) { return q.id === id; })[0]; return i ? i.name : id; }
function trigText(t) {
  if (!t || !TRIG[t.k]) return "";
  if (t.k === "island-lost") return "The enemy takes " + islandName(t.id);
  if (t.k === "island-won") return "We take " + islandName(t.id);
  if (t.k === "behind") return "We fall " + t.n + " or more points behind";
  if (t.k === "turn") return "Turn " + t.n + " starts";
  return TRIG[t.k].label;
}
function startCount(side, types) { return SC.start[side].filter(function (r) { return types.indexOf(r[0]) >= 0; }).length; }
/* Is this trigger true in this game, for this side? (checked on the White Cell laptop after every turn) */
function trigOn(g, side, t) {
  if (!t) return false;
  var other = E.OTHER[side];
  if (t.k === "island-lost") return g.islands[t.id] && g.islands[t.id].holder === other;
  if (t.k === "island-won") return g.islands[t.id] && g.islands[t.id].holder === side;
  if (t.k === "behind") return g.vp[other] - g.vp[side] >= t.n;
  if (t.k === "turn") return g.turn >= t.n;
  if (t.k === "runway") return Object.keys(g.bases).some(function (k) { var b = g.bases[k]; return b.side === side && b.runway === "cratered"; });
  if (t.k === "roe") return !!g.roe.homeStrikes;
  if (t.k === "inject") return (g.injects || []).length > 0;
  var cls = CLASS[t.k.replace("lost-", "")];
  if (cls) return g.units.filter(function (u) { return u.side === side && u.alive && cls.indexOf(u.type) >= 0; }).length < startCount(side, cls);
  return false;
}
/* Mark decision points that just came true. Returns the ones that fired now. */
function checkDps(plan, g, side) {
  var now = [];
  (plan.dps || []).forEach(function (d, i) { if (d.trig && d.fired == null && trigOn(g, side, d.trig)) { d.fired = g.turn; now.push(i); } });
  return now;
}

/* ---------- who may edit what, and the limits ---------- */
function field(path) {
  var p = path.split("."), all = SEATS.slice();
  if (p[0] === "intel" && (p[1] === "likely" || p[1] === "dangerous")) return {own: ["A2"], max: 240, when: "plan"};
  if (p[0] === "coas" && (p[1] === "0" || p[1] === "1")) {
    if (p[2] === "name") return {own: all, max: 40, when: "plan"};
    if (p[2] === "concept") return {own: all, max: 240, when: "plan"};
    if (p[2] === "risk") return {own: all, max: 160, when: "plan"};
    if (p[2] === "arrows") return {own: all, kind: "arrows", when: "plan"};
    if (p[2] === "obj") return {own: all, kind: "cell", when: "plan"};
  }
  if (p[0] === "pick" && p[1] === "coa") return {own: ["JFACC"], kind: "coa", when: "plan"};
  if (p[0] === "pick" && p[1] === "why") return {own: ["JFACC"], max: 300, when: "plan"};
  if (p[0] === "opord") {
    if (p[1] === "task" && STAFF.indexOf(p.slice(2).join(".")) >= 0) return {own: [p.slice(2).join(".")], max: 240, when: "plan"};
    if (p[1] === "situation") return {own: ["A2"], max: 500, when: "plan"};
    if (p[1] === "phases") return {own: ["A3"], max: 600, when: "plan"};
    if (p[1] === "sustain") return {own: ["A4/A7", "DIRMOBFOR"], max: 500, when: "plan"};
    if (p[1] === "successor") return {own: ["JFACC"], kind: "seat", when: "plan"};
    if (["mission", "purpose", "tasks", "endstate"].indexOf(p[1]) >= 0) return {own: ["JFACC"], max: p[1] === "mission" ? 240 : 300, when: "plan"};
  }
  if (p[0] === "dps" && /^[012]$/.test(p[1]) && p.length === 3) {
    if (p[2] === "trig") return {own: ["JFACC"], kind: "trig", when: "plan"};
    if (p[2] === "then") return {own: ["JFACC"], max: 200, when: "plan"};
    if (p[2] === "resp") return {own: ["JFACC"], kind: "resp", when: "play"};
    if (p[2] === "note") return {own: ["JFACC"], max: 200, when: "play"};
  }
  if (p[0] === "aar" && AAR_AREAS.some(function (a) { return a[0] === p[1]; }) && (p[2] === "good" || p[2] === "bad")) return {own: all, max: 400, when: "over"};
  return null;
}
/* Planning happens in the lobby and the planning phase; decision point answers during play; the debrief at the end. */
function stage(phase) { return phase === "lobby" || phase === "plan" ? "plan" : phase === "over" ? "over" : "play"; }
function canEdit(path, seats, phase) {
  var f = field(path); if (!f || f.when !== stage(phase)) return false;
  return seats.indexOf("JFACC") >= 0 && f.when !== "over" ? true : seats.some(function (s) { return f.own.indexOf(s) >= 0; });
}
function inMap(x, y) { return x === (x | 0) && y === (y | 0) && x >= 0 && y >= 0 && x < SC.w && y < SC.h; }
function clean(f, v) {
  if (f.max) return v == null ? "" : String(v).slice(0, f.max);
  if (f.kind === "arrows") return (Array.isArray(v) ? v : []).filter(function (a) { return Array.isArray(a) && a.length === 4 && inMap(a[0], a[1]) && inMap(a[2], a[3]) && (a[0] !== a[2] || a[1] !== a[3]); }).slice(0, 8).map(function (a) { return a.slice(0, 4); });
  if (f.kind === "cell") return Array.isArray(v) && inMap(v[0], v[1]) ? [v[0], v[1]] : null;
  if (f.kind === "coa") return v === 0 || v === 1 ? v : null;
  if (f.kind === "seat") return SEATS.indexOf(v) >= 0 ? v : null;
  if (f.kind === "resp") return v === "stay" || v === "switch" ? v : null;
  if (f.kind === "trig") {
    if (!v || !TRIG[v.k]) return null;
    var t = {k: v.k};
    if (TRIG[v.k].needs === "island") t.id = SC.islands.some(function (i) { return i.id === v.id; }) ? v.id : SC.islands[1].id;
    if (TRIG[v.k].needs === "n") t.n = Math.max(1, Math.min(20, v.n | 0 || 3));
    if (TRIG[v.k].needs === "turn") t.n = Math.max(2, Math.min(SC.turns, v.n | 0 || 5));
    return t;
  }
  return undefined;
}
function setPath(plan, path, v) {
  var p = path.split("."), o = plan;
  if (p[0] === "opord" && p[1] === "task") p = ["opord", "task", p.slice(2).join(".")];
  for (var i = 0; i < p.length - 1; i++) { if (o[p[i]] == null) return false; o = o[p[i]]; }
  o[p[p.length - 1]] = v; return true;
}
function getPath(plan, path) {
  var p = path.split("."), o = plan;
  if (p[0] === "opord" && p[1] === "task") p = ["opord", "task", p.slice(2).join(".")];
  for (var i = 0; i < p.length; i++) { if (o == null) return undefined; o = o[p[i]]; }
  return o;
}
/* The White Cell laptop's check on every edit. Returns true if it kept the change. */
function applyPatch(plan, seats, phase, path, value) {
  if (typeof path !== "string" || !canEdit(path, seats, phase)) return false;
  var f = field(path), v = clean(f, value);
  if (v === undefined) return false;
  if (f.kind === "resp") {
    var d = plan.dps[+path.split(".")[1]]; if (!d || d.fired == null) return false;
    var cur = plan.active != null ? plan.active : plan.pick.coa;
    if (v === "switch" && cur != null) plan.active = 1 - cur;
    if (v === "stay" && d.resp === "switch" && cur != null) plan.active = 1 - cur;
  }
  if (f.kind === "trig") { var dd = plan.dps[+path.split(".")[1]]; if (dd) dd.fired = null; }
  return setPath(plan, path, v);
}

/* ---------- progress ---------- */
function filled(s) { return !!(s && String(s).trim()); }
function progress(plan) {
  var c = plan.coas, o = plan.opord;
  return [
    {k: "intel", label: "Intel estimate", done: filled(plan.intel.likely) && filled(plan.intel.dangerous)},
    {k: "coas", label: "Two COAs", done: c.every(function (x) { return filled(x.name) && filled(x.concept) && (x.arrows.length || x.obj); })},
    {k: "pick", label: "JFACC's pick", done: plan.pick.coa != null && filled(plan.pick.why)},
    {k: "opord", label: "OPORD", done: filled(o.mission) && filled(o.purpose) && filled(o.endstate) && filled(o.sustain) && o.successor != null},
    {k: "dps", label: "Decision points", done: plan.dps.some(function (d) { return d.trig && filled(d.then); })}
  ];
}
function coaName(plan, i) { var c = plan.coas[i]; return "COA " + COA_LETTER[i] + (c && filled(c.name) ? ": " + c.name : ""); }
function activeCoa(plan) { return plan.active != null ? plan.active : plan.pick.coa; }

/* ---------- the situation paragraph the game fills in (packet facts plus the A2's estimate) ---------- */
function autoSituation(plan, side) {
  var other = E.OTHER[side];
  return "Enemy: " + NAME[other] + " holds three air bases on its own coast. Most likely COA: " + (filled(plan.intel.likely) ? plan.intel.likely.trim() : "(A2 to write)") +
    " Most dangerous COA: " + (filled(plan.intel.dangerous) ? plan.intel.dangerous.trim() : "(A2 to write)") +
    " Friendly: " + NAME[side] + " holds three air bases on its own coast, with the forces listed in the packet. Terrain: three contested islands, " +
    SC.islands.map(function (i) { return i.name + " (" + i.bonus + ")"; }).join(", ") + ". ROE: no strikes on enemy home bases unless an ROE inject allows them.";
}

/* ---------- drawing on the map ---------- */
function arrowsSvg(plan, side, cell, which, opts) {
  opts = opts || {};
  var c = cell, mid = function (x, y) { return [(x + .5) * c, (y + .5) * c]; }, h = "";
  (which == null ? [] : [].concat(which)).forEach(function (i) {
    var coa = plan.coas[i]; if (!coa) return;
    var cls = "coa coa" + i + (opts.dim ? " dim" : "");
    coa.arrows.forEach(function (a) {
      var p = mid(a[0], a[1]), q = mid(a[2], a[3]), mx = (p[0] + q[0]) / 2 - (q[1] - p[1]) * .15, my = (p[1] + q[1]) / 2 + (q[0] - p[0]) * .15;
      h += '<path class="' + cls + '" d="M' + p[0] + " " + p[1] + "Q" + mx + " " + my + " " + q[0] + " " + q[1] + '" marker-end="url(#coaHead' + i + ')"/>';
    });
    if (coa.obj) { var o = mid(coa.obj[0], coa.obj[1]); h += '<g class="' + cls + ' obj"><circle cx="' + o[0] + '" cy="' + o[1] + '" r="' + c * .42 + '"/><text x="' + o[0] + '" y="' + (o[1] + 4) + '" text-anchor="middle">OBJ</text></g>'; }
    if (opts.label && coa.arrows.length) { var f = mid(coa.arrows[0][0], coa.arrows[0][1]); h += '<text class="coalbl coa' + i + '" x="' + f[0] + '" y="' + (f[1] - c * .55) + '" text-anchor="middle">' + COA_LETTER[i] + "</text>"; }
  });
  if (opts.start) { var s = mid(opts.start[0], opts.start[1]); h += '<circle class="coastart" cx="' + s[0] + '" cy="' + s[1] + '" r="' + c * .3 + '"/>'; }
  if (!h) return "";
  return '<svg class="ov coaov" viewBox="0 0 ' + SC.w * c + " " + SC.h * c + '" aria-hidden="true"><defs>' + [0, 1].map(function (i) {
    return '<marker id="coaHead' + i + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0L10 5L0 10z" class="coahead coa' + i + '"/></marker>';
  }).join("") + "</defs>" + h + "</svg>";
}

/* ---------- the planning panel (a seat's screen, and both sides in test mode) ---------- */
var TABS = [["intel", "Intel"], ["coas", "COAs"], ["opord", "OPORD"], ["brief", "Brief"]];
function ta(plan, path, seats, phase, label, rows, ph) {
  var f = field(path), v = getPath(plan, path) || "", ok = canEdit(path, seats, phase);
  var who = f.own.length === SEATS.length ? "" : f.own.map(function (s) { return SEAT_NAME[s].split(" /")[0]; }).join(" or ") + (f.own.indexOf("JFACC") < 0 && f.when !== "over" ? " (or JFACC)" : "");
  return '<label class="fld pf"><span>' + esc(label) + (who ? ' <small class="own">' + esc(who) + "</small>" : "") + "</span>" +
    (rows > 1 ? '<textarea class="textin" rows="' + rows + '" maxlength="' + f.max + '" data-pf="' + esc(path) + '"' + (ok ? "" : " readonly") + ' placeholder="' + esc(ph || "") + '">' + esc(v) + "</textarea>"
      : '<input class="textin" maxlength="' + f.max + '" data-pf="' + esc(path) + '"' + (ok ? "" : " readonly") + ' placeholder="' + esc(ph || "") + '" value="' + esc(v) + '">') + "</label>";
}
function sel(path, ok, opts, cur) {
  return '<select data-pf="' + esc(path) + '"' + (ok ? "" : " disabled") + ">" + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(cur) === String(o[0]) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
}
function planPanel(plan, o) {
  /* o: {side, seats, phase, tab, drawing:{coa, from}, clock} */
  var seats = o.seats, ph = o.phase, tab = o.tab || "intel", h = "";
  var prog = progress(plan);
  h += '<section class="card plan"><h3>Plan ' + (ph === "plan" ? "(planning time)" : "(before turn 1)") + '</h3><div class="pprog">' + prog.map(function (p) {
    return '<span class="tag' + (p.done ? " go" : "") + '">' + (p.done ? "✓ " : "") + esc(p.label) + "</span>"; }).join("") + "</div>";
  h += '<div class="seg ptabs" role="tablist">' + TABS.map(function (t) { return '<button type="button" role="tab" data-act="p-tab" data-tab="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + "</button>"; }).join("") + "</div>";
  if (tab === "intel") {
    h += '<p class="note">The A2 writes what the enemy will most likely do, and the most dangerous thing it could do, in two lines each.</p>' +
      ta(plan, "intel.likely", seats, ph, "Enemy most likely COA", 3, "e.g. Masses fighters on Port Selang by turn 2, bombers hold back.") +
      ta(plan, "intel.dangerous", seats, ph, "Enemy most dangerous COA", 3, "e.g. Takes Banoka's radar early and blinds our north.");
  }
  if (tab === "coas") {
    h += '<p class="note">Draw each COA on the map: tap Draw arrows, then tap a start cell and an end cell for each arrow (up to 8), or tap Objective and one cell. The JFACC picks one.</p>';
    [0, 1].forEach(function (i) {
      var c = plan.coas[i], d = o.drawing && o.drawing.coa === i, ok = canEdit("coas." + i + ".arrows", seats, ph);
      h += '<div class="coabox coa' + i + '"><p class="ph"><span class="coadot coa' + i + '"></span>COA ' + COA_LETTER[i] + (plan.pick.coa === i ? ' <span class="tag go">Picked</span>' : "") + "</p>" +
        ta(plan, "coas." + i + ".name", seats, ph, "Name", 1, i ? "e.g. Southern Hook" : "e.g. Center Punch") +
        ta(plan, "coas." + i + ".concept", seats, ph, "Concept (one line)", 2, "What we do, where, and in what order.") +
        ta(plan, "coas." + i + ".risk", seats, ph, "Main risk", 2, "What could make it fail.") +
        '<div class="row">' + (ok ? '<button type="button" class="btn sm' + (d && o.drawing.mode === "arrow" ? " on" : "") + '" data-act="p-draw" data-coa="' + i + '" data-mode="arrow">' + (d && o.drawing.mode === "arrow" ? "Drawing: tap the map" : "Draw arrows") + "</button>" +
          '<button type="button" class="btn sm' + (d && o.drawing.mode === "obj" ? " on" : "") + '" data-act="p-draw" data-coa="' + i + '" data-mode="obj">Objective</button>' +
          (c.arrows.length || c.obj ? '<button type="button" class="lnk" data-act="p-undo" data-coa="' + i + '">Undo last</button>' : "") : "") +
        '<span class="note">' + c.arrows.length + " arrow" + (c.arrows.length === 1 ? "" : "s") + (c.obj ? ", objective set" : "") + "</span></div></div>";
    });
    var jf = canEdit("pick.coa", seats, ph);
    h += '<div class="coabox"><p class="ph">JFACC\'s pick</p><div class="seg">' + [0, 1].map(function (i) {
      return '<button type="button" data-act="p-pick" data-coa="' + i + '" aria-pressed="' + (plan.pick.coa === i) + '"' + (jf ? "" : " disabled") + ">" + esc(coaName(plan, i)) + "</button>"; }).join("") + "</div>" +
      ta(plan, "pick.why", seats, ph, "Why this COA", 2, "One or two lines.") + "</div>";
  }
  if (tab === "opord") {
    var op = plan.opord;
    h += '<p class="note">A short five-paragraph OPORD. Each paragraph names who writes it; the JFACC can write any of it.</p>';
    h += '<h4 class="para">1. Situation</h4><p class="auto">' + esc(autoSituation(plan, o.side)) + "</p>" + ta(plan, "opord.situation", seats, ph, "Anything to add", 2, "Optional.");
    h += '<h4 class="para">2. Mission</h4>' + ta(plan, "opord.mission", seats, ph, "One sentence: who, what, when, where, why", 2, "");
    h += '<h4 class="para">3. Execution</h4>' + ta(plan, "opord.purpose", seats, ph, "Commander's intent: purpose", 2, "") + ta(plan, "opord.tasks", seats, ph, "Key tasks", 2, "") +
      ta(plan, "opord.endstate", seats, ph, "End state", 2, "") + ta(plan, "opord.phases", seats, ph, "The plan by phase", 3, "Phase 1 (turns 1 to 3) ... Phase 2 ...") +
      STAFF.map(function (s) { return ta(plan, "opord.task." + s, seats, ph, "Tasks: " + SEAT_NAME[s], 1, ""); }).join("");
    h += '<h4 class="para">4. Sustainment</h4>' + ta(plan, "opord.sustain", seats, ph, "Supply, buys, tankers, airlift and repair", 3, "");
    var okS = canEdit("opord.successor", seats, ph);
    h += '<h4 class="para">5. Command and signal</h4><label class="fld pf">If the JFACC is cut off, who takes over <small class="own">JFACC</small>' +
      sel("opord.successor", okS, [["", "Pick a seat"]].concat(STAFF.map(function (s) { return [s, SEAT_NAME[s]]; })), op.successor || "") + "</label>";
    h += '<p class="note">Decision points: if this happens, then that. The game flags each one when its trigger comes true, so the staff decides whether to stay on the plan or switch COAs.</p>';
    plan.dps.forEach(function (d, i) {
      var okT = canEdit("dps." + i + ".trig", seats, ph), t = d.trig || {};
      h += '<div class="dpbox"><p class="ph">Decision point ' + (i + 1) + "</p><label class=\"fld pf\">If " + sel("dps." + i + ".trig.k", okT, [["", "Pick a trigger"]].concat(TRIGS.map(function (q) { return [q.k, q.label]; })), t.k || "") + "</label>";
      if (t.k && TRIG[t.k].needs === "island") h += '<label class="fld pf">Island ' + sel("dps." + i + ".trig.id", okT, SC.islands.map(function (q) { return [q.id, q.name]; }), t.id) + "</label>";
      if (t.k && TRIG[t.k].needs === "n") h += '<label class="fld pf">Points behind ' + sel("dps." + i + ".trig.n", okT, [2, 3, 4, 5, 6, 8, 10].map(function (n) { return [n, n + " or more"]; }), t.n) + "</label>";
      if (t.k && TRIG[t.k].needs === "turn") h += '<label class="fld pf">Turn ' + sel("dps." + i + ".trig.n", okT, [2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return [n, "Turn " + n]; }), t.n) + "</label>";
      h += ta(plan, "dps." + i + ".then", seats, ph, "Then", 2, "e.g. Switch to COA B and pull the tankers back.") + "</div>";
    });
  }
  if (tab === "brief") h += '<p class="note">Brief this to the White Cell and the room. It is the same OPORD the White Cell can put on the projector.</p>' + opordDoc(plan, o.side);
  return h + "</section>";
}
/* The read view of the whole plan, for the brief and the debrief. */
function para(t) { return filled(t) ? esc(String(t).trim()) : '<span class="blank">Not written</span>'; }
function opordDoc(plan, side) {
  var op = plan.opord, a = activeCoa(plan);
  var h = '<article class="opord"><p class="kick"><span class="dot ' + side + '"></span>' + NAME[side] + " OPORD</p>";
  h += "<h4>1. Situation</h4><p>" + esc(autoSituation(plan, side)) + (filled(op.situation) ? " " + esc(op.situation.trim()) : "") + "</p>";
  h += "<h4>2. Mission</h4><p>" + para(op.mission) + "</p>";
  h += "<h4>3. Execution</h4><p><b>Purpose.</b> " + para(op.purpose) + "</p><p><b>Key tasks.</b> " + para(op.tasks) + "</p><p><b>End state.</b> " + para(op.endstate) + "</p>";
  h += "<p><b>Concept: " + (plan.pick.coa == null ? "no COA picked" : esc(coaName(plan, plan.pick.coa))) + ".</b> " + (plan.pick.coa == null ? "" : para(plan.coas[plan.pick.coa].concept)) + (filled(plan.pick.why) ? " <i>Why: " + esc(plan.pick.why.trim()) + "</i>" : "") + "</p>";
  if (a != null && a !== plan.pick.coa) h += "<p><b>Switched to " + esc(coaName(plan, a)) + "</b> at a decision point.</p>";
  h += "<p><b>By phase.</b> " + para(op.phases) + "</p><ul>" + STAFF.map(function (s) { return "<li><b>" + esc(SEAT_NAME[s]) + ":</b> " + para(op.task[s]) + "</li>"; }).join("") + "</ul>";
  h += "<h4>4. Sustainment</h4><p>" + para(op.sustain) + "</p>";
  h += "<h4>5. Command and signal</h4><p>If the JFACC is cut off: " + (op.successor ? esc(SEAT_NAME[op.successor]) : '<span class="blank">Not set</span>') + ".</p>";
  var dps = plan.dps.filter(function (d) { return d.trig; });
  h += dps.length ? "<ul>" + dps.map(function (d) { return "<li><b>If</b> " + esc(trigText(d.trig)) + ", <b>then</b> " + para(d.then) + "</li>"; }).join("") + "</ul>" : '<p><span class="blank">No decision points.</span></p>';
  return h + "</article>";
}

/* During play: the plan in one card, with any decision point that has fired. */
function playCard(plan, o) {
  var a = activeCoa(plan), fired = plan.dps.filter(function (d) { return d.fired != null; });
  var h = '<section class="card plan"><h3>Plan: ' + (a == null ? "no COA picked" : esc(coaName(plan, a))) + "</h3>";
  plan.dps.forEach(function (d, i) {
    if (d.fired == null) return;
    var ok = canEdit("dps." + i + ".resp", o.seats, o.phase), cur = activeCoa(plan);
    h += '<div class="dpflag' + (d.resp ? " done" : "") + '"><p><b>Decision point ' + (i + 1) + ", turn " + d.fired + ":</b> " + esc(trigText(d.trig)) + ". <b>Plan:</b> " + para(d.then) + "</p>" +
      (d.resp ? '<p class="note">JFACC: ' + (d.resp === "switch" ? "switched COAs" : "stayed on the plan") + (filled(d.note) ? ", " + esc(d.note) : "") + ".</p>" : "") +
      (ok && !d.resp ? '<div class="row"><button type="button" class="btn sm" data-act="p-resp" data-i="' + i + '" data-val="stay">Stay on ' + esc(cur == null ? "the plan" : "COA " + COA_LETTER[cur]) + '</button>' +
        (cur == null ? "" : '<button type="button" class="btn sm" data-act="p-resp" data-i="' + i + '" data-val="switch">Switch to COA ' + COA_LETTER[1 - cur] + "</button>") + "</div>" +
        '<label class="fld pf">Note (optional)<input class="textin" maxlength="200" data-pf="dps.' + i + '.note" value="' + esc(d.note) + '"></label>' :
        d.resp ? "" : '<p class="note">The JFACC decides.</p>') + "</div>";
  });
  if (!fired.length) h += '<p class="note">' + (plan.dps.some(function (d) { return d.trig; }) ? "No decision point has fired yet. The game flags one here when its trigger comes true." : "No decision points were set.") + "</p>";
  h += '<div class="row"><label class="chk"><input type="checkbox" data-act="p-show"' + (o.show ? " checked" : "") + '> Show the COA on the map</label><button type="button" class="lnk" data-act="p-opord">Read the OPORD</button></div>';
  return h + "</section>";
}

/* ---------- the debrief (after action review) ---------- */
/* A small record of the game after each turn, kept on the White Cell laptop for the replay. */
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
  if (bits) for (var i = 0; i < bits.length; i++) if (bits[i] === "0") h += '<rect class="mfog" x="' + (i % SC.w) * c + '" y="' + Math.floor(i / SC.w) * c + '" width="' + c + '" height="' + c + '"/>';
  var at = {};
  sn.u.forEach(function (u) {
    if (bits && u[2] !== mode && bits[u[4] * SC.w + u[3]] !== "1") return;
    if (U[u[1]] && U[u[1]].kind === "space") return;
    var k = u[3] + "," + u[4], n = at[k] = (at[k] || 0) + 1; if (n > 3) return;
    h += '<circle class="mu ' + u[2] + '" cx="' + ((u[3] + .5) * c + (n - 2) * 2.6) + '" cy="' + ((u[4] + .5) * c) + '" r="2.4"><title>' + esc(NAME[u[2]] + " " + short(u[1])) + "</title></circle>";
  });
  if (bits) (sn.gh[mode] || []).forEach(function (q) { h += '<circle class="mu ghost ' + E.OTHER[mode] + '" cx="' + (q[1] + .5) * c + '" cy="' + (q[2] + .5) * c + '" r="2.4"><title>Last seen: ' + esc(short(q[0])) + "</title></circle>"; });
  return '<div class="mini">' + terrain + '<svg class="mov" viewBox="0 0 ' + SC.w * c + " " + SC.h * c + '" aria-hidden="true">' + h + (extra || "") + "</svg></div>";
}
function vpChart(snaps) {
  var W = 560, Hh = 170, pad = 26, max = Math.max(4, Math.max.apply(null, snaps.map(function (s) { return Math.max(s.vp.usa, s.vp.china); })));
  var n = Math.max(1, snaps.length - 1), X = function (i) { return pad + i * (W - pad - 18) / n; }, Y = function (v) { return Hh - pad + 4 - v * (Hh - pad - 10) / max; };
  var h = '<svg class="vpchart" viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="Points after each turn">';
  [0, max].forEach(function (v) { h += '<line class="grid" x1="' + pad + '" x2="' + (W - 8) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="ax" x="' + (pad - 4) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + v + "</text>"; });
  snaps.forEach(function (s, i) { if (i === 0 || i === snaps.length - 1 || i % 2 === 0) h += '<text class="ax" x="' + X(i) + '" y="' + (Hh - 4) + '" text-anchor="middle">' + (i === 0 ? "Start" : "T" + i) + "</text>"; });
  E.SIDES.forEach(function (sd) {
    h += '<polyline class="vpl ' + sd + '" points="' + snaps.map(function (s, i) { return X(i) + "," + Y(s.vp[sd]); }).join(" ") + '"/>';
    var l = snaps[snaps.length - 1]; h += '<circle class="vpd ' + sd + '" cx="' + X(snaps.length - 1) + '" cy="' + Y(l.vp[sd]) + '" r="3.5"/>';
  });
  return h + "</svg>";
}
function tracks(snaps, side, c) {
  var by = {};
  snaps.forEach(function (s) { s.u.forEach(function (u) { if (u[2] === side && U[u[1]] && U[u[1]].kind !== "space") (by[u[0]] = by[u[0]] || []).push([(u[3] + .5) * c, (u[4] + .5) * c]); }); });
  return Object.keys(by).map(function (id) {
    var p = by[id].filter(function (q, i, a) { return !i || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]; });
    return p.length > 1 ? '<polyline class="trk ' + side + '" points="' + p.map(function (q) { return q.join(","); }).join(" ") + '"/>' : "";
  }).join("");
}
/* d: {game (the final state), snaps, plans {usa, china}, side (null = White Cell), turn (replay turn index), edit (seats may type the team notes)} */
function aarHtml(d) {
  var g = d.game, snaps = d.snaps || [], terrain = d.terrain || "", sides = d.side ? [d.side] : E.SIDES;
  var h = '<div class="aarhead"><h2>After action review</h2><div class="row"><button type="button" class="btn go" data-act="p-print">Print or save as PDF</button></div></div>';
  h += '<div class="aargrid">';
  h += '<section class="card"><h3>Result</h3><p class="big">' + esc(g.winner === "draw" ? "A draw" : NAME[g.winner] + " wins") + "</p><p>" + E.SIDES.map(function (s) { return '<span class="sc ' + s + '"><b>' + NAME[s] + "</b> " + g.vp[s] + " VP</span>"; }).join(" ") +
    '</p><p class="note">Decided by the game, by the rules: points for islands held each turn and at the end, for kills, and for a cratered enemy Main Base runway. ' + SC.islands.map(function (i) { var hd = g.islands[i.id].holder; return esc(i.name) + ": " + (hd ? NAME[hd] : "not held"); }).join(". ") + ".</p></section>";
  h += '<section class="card"><h3>Points over time</h3>' + (snaps.length > 1 ? vpChart(snaps) : '<p class="note">No turns played.</p>') + "</section>";
  h += "</div>";
  if (snaps.length > 1) {
    var last = snaps[snaps.length - 1];
    h += '<section class="card"><h3>The plan against what happened</h3><p class="note">Each staff\'s picked COA (bold arrows) over the paths its units really took (thin lines).</p><div class="aarmaps">' + sides.map(function (s) {
      var p = d.plans[s], pk = p.pick.coa, a = activeCoa(p);
      var arrows = pk == null ? "" : arrowsSvg(p, s, 10, a !== pk && a != null ? [pk, a] : pk, {label: true}).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
      return '<figure><figcaption><span class="dot ' + s + '"></span>' + NAME[s] + ": " + (pk == null ? "no COA picked" : esc(coaName(p, pk)) + (a !== pk && a != null ? ", then " + esc(coaName(p, a)) : "")) + "</figcaption>" +
        miniMap({u: [], see: last.see, gh: {}}, "truth", terrain, tracks(snaps, s, 10) + arrows) + "</figure>";
    }).join("") + "</div></section>";
    var ti = Math.max(1, Math.min(snaps.length - 1, d.turn || snaps.length - 1)), sn = snaps[ti];
    h += '<section class="card"><h3>Replay: what each side saw next to the truth</h3><div class="row"><label class="fld inline">After turn <input type="range" min="1" max="' + (snaps.length - 1) + '" value="' + ti + '" data-act="p-turn" aria-label="Turn"></label><b class="tnum">' + ("Turn " + ti) + "</b></div>" +
      '<div class="aarmaps three">' + (d.side ? [d.side, "truth"] : ["usa", "truth", "china"]).map(function (m) {
        return "<figure><figcaption>" + (m === "truth" ? "The truth" : '<span class="dot ' + m + '"></span>What ' + NAME[m] + " saw") + "</figcaption>" + miniMap(sn, m, terrain) + "</figure>";
      }).join("") + "</div>" + (d.events && d.events[ti] && root.SFUI ? '<ol class="log aarlog">' + root.SFUI.logHtml(d.events[ti], false, "Nothing seen this turn.") + "</ol>" : "") + "</section>";
  }
  var inj = g.injects || [];
  h += '<section class="card"><h3>Injects and decision points</h3>' + (inj.length ? '<ul class="injlist">' + inj.map(function (i) { return "<li><b>Turn " + i.turn + ":</b> " + esc(i.name) + (i.to && i.to !== "both" ? " (" + NAME[i.to] + ")" : "") + "</li>"; }).join("") + "</ul>" : '<p class="note">No injects this match.</p>');
  sides.forEach(function (s) {
    var dps = d.plans[s].dps.filter(function (x) { return x.trig; });
    h += '<p class="ph"><span class="dot ' + s + '"></span>' + NAME[s] + " decision points</p>" + (dps.length ? "<ul>" + dps.map(function (x) {
      return "<li>If " + esc(trigText(x.trig)) + ": " + (x.fired == null ? "never fired" : "fired turn " + x.fired + ", JFACC " + (x.resp === "switch" ? "switched COAs" : x.resp === "stay" ? "stayed on the plan" : "did not answer") + (filled(x.note) ? " (" + esc(x.note) + ")" : "")) + "</li>";
    }).join("") + "</ul>" : '<p class="note">None set.</p>');
  });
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
  h += '<section class="card aaropord"><h3>The plans</h3><div class="aarmaps">' + sides.map(function (s) { return opordDoc(d.plans[s], s); }).join("") + "</div></section>";
  return h;
}

/* ---------- the screen glue shared by the seat screen, the White Cell console and test mode ----------
   o: {plan(side), seats(side), phase(), side(), send(side, path, value), redraw(), aarEl, aarData(turn)} */
function screen(o) {
  var st = {tab: "intel", draw: null, show: true, turn: null}, pending = {}, timers = {};
  function sd(el) { return (el && el.dataset && el.dataset.side) || o.side(); }
  function put(side, path, v, now) {
    var plan = o.plan(side); if (!plan) return;
    var f = field(path); if (f && f.max == null) { applyPatch(plan, o.seats(side), o.phase(), path, v); }
    else setPath(plan, path, v);
    pending[side + "|" + path] = {v: v, at: Date.now()};
    clearTimeout(timers[side + path]);
    if (now) o.send(side, path, v); else timers[side + path] = setTimeout(function () { o.send(side, path, v); }, 350);
  }
  /* Keep what this screen just typed when an older copy comes back from the White Cell laptop. */
  function merge(side, plan) {
    Object.keys(pending).forEach(function (k) {
      var p = k.split("|"); if (p[0] !== side) return;
      var e = pending[k]; if (Date.now() - e.at > 4000 || JSON.stringify(getPath(plan, p[1])) === JSON.stringify(e.v)) { delete pending[k]; return; }
      setPath(plan, p[1], e.v);
    });
    return plan;
  }
  function onField(t, fin) {
    var path = t.dataset.pf, side = sd(t), m = /^dps\.(\d)\.trig\.(k|id|n)$/.exec(path);
    if (m) {
      var cur = clone(o.plan(side).dps[+m[1]].trig || {});
      if (m[2] === "k") cur = t.value ? {k: t.value} : null; else cur[m[2]] = m[2] === "n" ? +t.value : t.value;
      if (cur) cur = clean(field("dps.0.trig"), cur);
      put(side, "dps." + m[1] + ".trig", cur, true); return o.redraw();
    }
    if (t.tagName === "SELECT") { put(side, path, t.value || null, true); return o.redraw(); }
    put(side, path, t.value, fin);
  }
  function listen(el) {
    el.addEventListener("input", function (e) { var t = e.target; if (t.dataset && t.dataset.pf && t.tagName !== "SELECT") onField(t, false); if (t.dataset && t.dataset.act === "p-turn") { st.turn = +t.value; drawAar(); } });
    el.addEventListener("change", function (e) { var t = e.target; if (t.dataset && t.dataset.pf) onField(t, true); });
  }
  function act(a, t) {
    var side = o.side(), plan = side && o.plan(side);
    if (a === "p-tab") { st.tab = t.dataset.tab; st.draw = null; o.redraw(); return true; }
    if (a === "p-draw") { var i = +t.dataset.coa, md = t.dataset.mode; st.draw = st.draw && st.draw.coa === i && st.draw.mode === md ? null : {coa: i, mode: md, from: null}; o.redraw(); return true; }
    if (a === "p-undo") { var c = plan.coas[+t.dataset.coa]; if (c.arrows.length) put(side, "coas." + t.dataset.coa + ".arrows", c.arrows.slice(0, -1), true); else put(side, "coas." + t.dataset.coa + ".obj", null, true); o.redraw(); return true; }
    if (a === "p-pick") { put(side, "pick.coa", +t.dataset.coa, true); o.redraw(); return true; }
    if (a === "p-resp") { put(side, "dps." + t.dataset.i + ".resp", t.dataset.val, true); o.redraw(); return true; }
    if (a === "p-show") { st.show = t.checked; o.redraw(); return true; }
    if (a === "p-opord") { showDoc(opordDoc(plan, side)); return true; }
    return false;
  }
  function mapClick(x, y) {
    var side = o.side(); if (!st.draw || !side || stage(o.phase()) !== "plan") return false;
    var d = st.draw, c = o.plan(side).coas[d.coa];
    if (d.mode === "obj") { put(side, "coas." + d.coa + ".obj", [x, y], true); st.draw = null; }
    else if (!d.from) d.from = [x, y];
    else if (d.from[0] === x && d.from[1] === y) d.from = null;
    else { if (c.arrows.length < 8) put(side, "coas." + d.coa + ".arrows", c.arrows.concat([[d.from[0], d.from[1], x, y]]), true); d.from = [x, y]; }
    o.redraw(); return true;
  }
  function overlay(cell) {
    var side = o.side(), plan = side && o.plan(side); if (!plan) return "";
    if (stage(o.phase()) === "plan") return arrowsSvg(plan, side, cell, [0, 1], {label: true, start: st.draw && st.draw.from});
    var a = activeCoa(plan); return st.show && a != null ? arrowsSvg(plan, side, cell, a, {label: true}) : "";
  }
  function showDoc(html) {
    var dl = document.getElementById("sfDoc");
    if (!dl) { dl = document.createElement("dialog"); dl.id = "sfDoc"; dl.className = "sfdoc"; document.body.appendChild(dl); dl.addEventListener("click", function (e) { if (e.target === dl || e.target.dataset.close != null) dl.close(); }); }
    dl.innerHTML = '<div class="sfdoc-in">' + html + '<div class="row"><button type="button" class="btn go" data-close>Close</button></div></div>';
    if (dl.showModal) dl.showModal(); else dl.setAttribute("open", "");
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
  return {st: st, panel: function () { var side = o.side(); return planPanel(o.plan(side), {side: side, seats: o.seats(side), phase: o.phase(), tab: st.tab, drawing: st.draw}); },
    card: function () { var side = o.side(); return playCard(o.plan(side), {side: side, seats: o.seats(side), phase: o.phase(), show: st.show}); },
    listen: listen, act: act, mapClick: mapClick, overlay: overlay, merge: merge, showDoc: showDoc, drawAar: drawAar};
}

var api = {blank: blank, TRIGS: TRIGS, trigText: trigText, trigOn: trigOn, checkDps: checkDps, field: field, canEdit: canEdit, applyPatch: applyPatch, getPath: getPath,
  progress: progress, autoSituation: autoSituation, arrowsSvg: arrowsSvg, planPanel: planPanel, opordDoc: opordDoc, playCard: playCard, snap: snap, aarHtml: aarHtml,
  activeCoa: activeCoa, coaName: coaName, stage: stage, AAR_AREAS: AAR_AREAS, screen: screen};
root.SFPlan = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
