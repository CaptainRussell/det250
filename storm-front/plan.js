/* Storm Front: planning and the debrief (week 4, reworked 13 Dec 2026, Captain Russell: no OPORD).
   SFPlan holds one side's plan: the course of action (COA) the JFACC picks from three that
   the staff briefs to them (SFEngine.COAS: three per side, each one extra airframe or system that fits its intent, a little different
   for the USA and China), and after the match the team's debrief notes. The COA is the only part that changes play:
   the White Cell laptop hands it to the engine when turn 1 starts. Nothing typed here is scored (his rule: nothing
   subjective affects play). Who writes what: each field names the seats that may edit it; the JFACC may edit every
   plan field. The White Cell laptop checks every edit again (applyPatch) before it keeps it.
   Loaded after engine.js and ui.js; runs in the browser and in Node. */
(function (root) {
"use strict";
var E = root.SFEngine || (typeof require !== "undefined" ? require("./engine.js") : null);
var SC = E.SCENARIO, NAME = E.SIDE_NAME, U = E.UNITS;
var SEATS = E.SEATS.map(function (s) { return s.id; });
var SEAT_NAME = {}; E.SEATS.forEach(function (s) { SEAT_NAME[s.id] = s.name; });
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

var AAR_AREAS = [["plan", "The plan"], ["team", "Teamwork"], ["comms", "Communication"], ["intel", "Use of intel"], ["injects", "Reaction to injects"]];
var COA_KEYS = E.COAS.usa.map(function (c) { return c.k; });

function blank() {
  var aar = {}; AAR_AREAS.forEach(function (a) { aar[a[0]] = {good: "", bad: ""}; });
  return {intel: {likely: "", dangerous: ""}, pick: {coa: null}, aar: aar};
}
/* Plans saved before the rework (two drawn COAs, an OPORD) become the new shape; the intel and debrief notes stay. */
function fix(plan) {
  if (!plan) return blank();
  var b = blank();
  if (!plan.intel) plan.intel = b.intel;
  if (!plan.pick || COA_KEYS.indexOf(plan.pick.coa) < 0) plan.pick = {coa: null};
  if (!plan.aar) plan.aar = b.aar;
  ["coas", "opord", "dps", "active"].forEach(function (k) { delete plan[k]; });
  return plan;
}
/* The mission objective at the top of the COA brief (Captain Russell, 13 Dec 2026): what every COA is for. */
var MISSION = {
  usa: "Restore control of the Halvara Sea islands. Seize and hold Banoka Island, Port Selang and Tavu Atoll through day " + SC.turns + ", keep the US air force in the fight, and avoid harm to civilian cities and shipping.",
  china: "Secure China's claim to the Halvara Sea islands. Seize and hold Banoka Island, Port Selang and Tavu Atoll through day " + SC.turns + ", keep the PLA air force in the fight, and avoid harm to civilian cities and shipping."
};
function missionHtml(side) { return '<div class="mission ' + side + '"><b>Mission objective</b><p>' + esc(MISSION[side] || MISSION.usa) + "</p></div>"; }
function coaList(side) { return E.COAS[side] || E.COAS.usa; }
function coaInfo(side, k) { return coaList(side).filter(function (c) { return c.k === k; })[0] || null; }

/* ---------- who may edit what, and the limits ---------- */
function field(path) {
  var p = path.split(".");
  if (p[0] === "intel" && (p[1] === "likely" || p[1] === "dangerous") && p.length === 2) return {own: ["A2"], max: 240, when: "plan"};
  if (path === "pick.coa") return {own: ["JFACC"], kind: "coa", when: "plan"};
  if (p[0] === "aar" && AAR_AREAS.some(function (a) { return a[0] === p[1]; }) && (p[2] === "good" || p[2] === "bad")) return {own: SEATS.slice(), max: 400, when: "over"};
  return null;
}
/* Planning happens in the lobby and the planning phase; the debrief at the end. */
function stage(phase) { return phase === "lobby" || phase === "plan" ? "plan" : phase === "over" ? "over" : "play"; }
function canEdit(path, seats, phase) {
  var f = field(path); if (!f || f.when !== stage(phase)) return false;
  return seats.indexOf("JFACC") >= 0 && f.when !== "over" ? true : seats.some(function (s) { return f.own.indexOf(s) >= 0; });
}
function clean(f, v) {
  if (f.max) return v == null ? "" : String(v).slice(0, f.max);
  if (f.kind === "coa") return v == null ? null : COA_KEYS.indexOf(v) >= 0 ? v : undefined;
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
/* The White Cell laptop's check on every edit. Returns true if it kept the change. */
function applyPatch(plan, seats, phase, path, value) {
  if (typeof path !== "string" || !canEdit(path, seats, phase)) return false;
  fix(plan);
  var f = field(path), v = clean(f, value);
  if (v === undefined) return false;
  /* the COA locks once picked: it already put its extra unit on the map (Captain Russell, 13 Dec 2026) */
  if (path === "pick.coa" && plan.pick.coa != null) return plan.pick.coa === v;
  return setPath(plan, path, v);
}

/* ---------- progress ---------- */
function filled(s) { return !!(s && String(s).trim()); }
function progress(plan) {
  fix(plan);
  return [
    {k: "pick", label: "JFACC's COA", done: plan.pick.coa != null}
  ];
}
function activeCoa(plan) { return plan && plan.pick ? plan.pick.coa : null; }
function coaName(plan, side) { var c = coaInfo(side, activeCoa(plan)); return c ? "COA: " + c.name : "No COA picked"; }

/* ---------- the COA cards ---------- */
function art(name) { return root.SFUI && root.SFUI.img ? root.SFUI.img(name, "coaart", "") : ""; }
/* One briefed COA. o: {n (1 to 3), picked, canPick, big} */
function coaCard(side, c, o) {
  var sel = o.picked || o.tent;
  return '<article class="coacard ' + side + (sel ? " picked" : "") + (o.big ? " big" : "") + '" style="--i:' + (o.n - 1) + '">' +
    '<div class="coapic">' + art(c.art) + '<span class="coanum">COA ' + o.n + "</span>" + (o.picked ? '<span class="tag">✓ Locked in</span>' : o.tent ? '<span class="tag">✓ Selected</span>' : "") + "</div>" +
    '<div class="coabody"><h4>' + esc(c.name) + "</h4>" +
    (o.big ? '<p class="coatac">' + esc(c.tactic) + "</p>" : "") +
    '<p class="coafx"><b>In the game:</b> ' + esc(c.effect) + "</p>" +
    (o.big ? '<p class="coarisk"><b>Risk:</b> ' + esc(c.risk) + "</p>" : "") +
    (o.canPick ? '<button type="button" class="btn ' + (o.tent ? "sm" : "go") + (o.big ? "" : " sm") + '" data-act="p-pick" data-coa="' + c.k + '" data-side="' + side + '">' + (o.tent ? "Selected" : "Select this COA") + "</button>" : "") +
    "</div></article>";
}
/* The COA brief (Captain Russell, 13 Dec 2026): full screen on every seat when the game starts; the staff talks
   it over and the JFACC picks. o: {seats, phase, only (read view of the picked COA)}. No intel estimate and no
   picked line under the cards since 13 Dec 2026 (Captain Russell): the Picked tag says it. The JFACC selects a card, then Lock in COA picks it for good. */
function briefHtml(plan, side, canPick, only, o) {
  o = o || {};
  var pk = activeCoa(plan); if (pk) canPick = false;
  var tent = pk ? null : o.tent, list = coaList(side).filter(function (c) { return !only || c.k === pk; }), c = coaInfo(side, pk);
  var h = '<div class="coabrief-in"><p class="kick"><span class="dot ' + side + '"></span>' + NAME[side] + " COA brief</p>" +
    missionHtml(side) + "<h2>" + (only ? "The plan: " + esc(c ? c.name : "no COA picked") : "Three courses of action: JFACC picks one") + "</h2>" +
    '<div class="coacards' + (only ? " one" : "") + '">' + list.map(function (q) { return coaCard(side, q, {n: coaList(side).indexOf(q) + 1, picked: pk === q.k, tent: tent === q.k, canPick: canPick, big: true}); }).join("") + "</div>";
  return h + "</div>";
}

/* ---------- the planning panel (a seat's screen, and both sides in test mode) ---------- */
function ta(plan, path, seats, phase, label, rows, ph) {
  var f = field(path), v = getPath(plan, path) || "", ok = canEdit(path, seats, phase);
  var who = f.own.length === SEATS.length ? "" : f.own.map(function (s) { return SEAT_NAME[s].split(" /")[0]; }).join(" or ") + (f.own.indexOf("JFACC") < 0 && f.when !== "over" ? " (or JFACC)" : "");
  return '<label class="fld pf"><span>' + esc(label) + (who ? ' <small class="own">' + esc(who) + "</small>" : "") + "</span>" +
    '<textarea class="textin" rows="' + rows + '" maxlength="' + f.max + '" data-pf="' + esc(path) + '"' + (ok ? "" : " readonly") + ' placeholder="' + esc(ph || "") + '">' + esc(v) + "</textarea></label>";
}
function planPanel(plan, o) {
  /* o: {side, seats, phase} */
  fix(plan);
  var seats = o.seats, ph = o.phase, side = o.side, pk = activeCoa(plan), jf = canEdit("pick.coa", seats, ph);
  var h = '<section class="card plan"><h3>Plan ' + (ph === "plan" ? "(planning time)" : "(before day 1)") + '</h3><div class="pprog">' + progress(plan).map(function (p) {
    return '<span class="tag' + (p.done ? " go" : "") + '">' + (p.done ? "✓ " : "") + esc(p.label) + "</span>"; }).join("") + "</div>";
  h += missionHtml(side);
  h += '<div class="coahead"><p class="ph">Course of action</p><button type="button" class="btn go" data-act="p-brief" data-side="' + side + '">Brief the JFACC</button></div>' +
    '<p class="note">Three COAs, each with one extra airframe or system on day 1. Brief them to the JFACC, talk it over, and the JFACC locks one in.' + (jf ? "" : " Only the JFACC picks.") + "</p>";
  h += '<div class="coacards mini">' + coaList(side).map(function (c, i) { return coaCard(side, c, {n: i + 1, picked: pk === c.k, canPick: jf}); }).join("") + "</div>";
  return h + "</section>";
}
/* The read view of a side's plan (the White Cell's projector, test mode and the debrief). */
function para(t) { return filled(t) ? esc(String(t).trim()) : '<span class="blank">Not written</span>'; }
function briefDoc(plan, side) {
  fix(plan);
  var c = coaInfo(side, activeCoa(plan));
  return '<article class="opord"><p class="kick"><span class="dot ' + side + '"></span>' + NAME[side] + " plan</p>" +
    "<h4>Mission objective</h4><p>" + esc(MISSION[side] || "") + "</p>" +
    "<h4>Course of action</h4>" + (c ? "<p><b>" + esc(c.name) + ".</b> " + esc(c.tactic) + "</p><p><b>In the game:</b> " + esc(c.effect) + "</p>" : '<p><span class="blank">No COA picked</span></p>') + "</article>";
}

/* The COA on the Actions available panel: during planning it opens the brief; during play it shows the pick. */
function playCard(plan, o) {
  fix(plan);
  var c = coaInfo(o.side, activeCoa(plan)), planning = stage(o.phase) === "plan";
  var art = c && root.SFUI ? root.SFUI.img(c.art, "", "") : root.SFUI ? root.SFUI.img(root.SFUI.seatArt("JFACC"), "", "") : "";
  return '<div class="acard coaplay' + (c ? " done" : planning ? " todo" : "") + '"><button type="button" class="ahead" data-act="' + (planning ? "p-brief" : "p-read") + '" data-side="' + o.side + '">' +
    '<span class="aart">' + art + '</span><span class="atxt"><b>' + (c ? "COA: " + esc(c.name) : "Course of action") + "</b><small" + (!c && planning ? ' class="todo"' : "") + ">" +
    (c ? esc(c.effect) : planning ? "Open the COA brief: the JFACC picks one" : "No COA picked: no COA bonus this match") + '</small></span><i class="ago" aria-hidden="true">›</i></button></div>';
}

/* ---------- checkDps: decision points went with the OPORD (13 Dec 2026); kept so older callers still work ---------- */
function checkDps() { return []; }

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
  if (snaps.length > 1) {
    var last = snaps[snaps.length - 1];
    h += '<section class="card"><h3>The COA against what happened</h3><p class="note">Each staff\'s COA, and the paths its units really took. Did the play follow the plan?</p><div class="aarmaps">' + sides.map(function (s) {
      var c = coaInfo(s, (g.coa && g.coa[s]) || activeCoa(d.plans[s]));
      return '<figure><figcaption><span class="dot ' + s + '"></span>' + NAME[s] + ": " + (c ? esc(c.name) + " <small>(" + esc(c.effect) + ")</small>" : "no COA picked") + "</figcaption>" +
        miniMap({u: [], see: last.see, gh: {}}, "truth", terrain, tracks(snaps, s, 10)) + "</figure>";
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

/* ---------- the screen glue shared by the seat screen, the White Cell console and test mode ----------
   o: {plan(side), seats(side), phase(), side(), send(side, path, value), redraw(), aarEl, aarData(turn)} */
function screen(o) {
  var st = {turn: null}, pending = {}, timers = {};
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
    fix(plan);
    Object.keys(pending).forEach(function (k) {
      var p = k.split("|"); if (p[0] !== side) return;
      var e = pending[k]; if (Date.now() - e.at > 4000 || JSON.stringify(getPath(plan, p[1])) === JSON.stringify(e.v)) { delete pending[k]; return; }
      setPath(plan, p[1], e.v);
    });
    return plan;
  }
  function onField(t, fin) { put(sd(t), t.dataset.pf, t.value, fin); }
  function listen(el) {
    el.addEventListener("input", function (e) { var t = e.target; if (t.dataset && t.dataset.pf) onField(t, false); if (t.dataset && t.dataset.act === "p-turn") { st.turn = +t.value; drawAar(); } });
    el.addEventListener("change", function (e) { var t = e.target; if (t.dataset && t.dataset.pf) onField(t, true); });
  }
  /* The brief: the three COA cards pop out over the screen. */
  var briefAt = null;
  function briefBody(side, only) {
    var plan = o.plan(side), seats = o.seats(side), ph = o.phase();
    var can = !only && canEdit("pick.coa", seats, ph);
    return briefHtml(plan, side, can, only, {seats: seats, phase: ph, tent: briefAt && briefAt.tent});
  }
  function brief(side, only) {
    var plan = o.plan(side); if (!plan) return;
    /* Once the JFACC has locked in a COA, nobody needs the planning screen again: the brief only opens to read it. */
    if (!only && activeCoa(plan)) only = true;
    briefAt = {side: side, only: !!only, tent: null};
    showDoc(briefBody(side, only), "coabrief full", only ? "Close" : "Start planning");
    gate();
  }
  /* A new copy of the plan arrived (the JFACC picked on another screen): redraw an open brief in place, keeping the caret. */
  function refresh() {
    var dl = document.getElementById("sfDoc"); if (!dl || !dl.open || !briefAt || !dl.classList.contains("coabrief")) return;
    if (!o.plan(briefAt.side)) return;
    /* The JFACC locked in the COA on another screen (Captain Russell, 14 Dec 2026): every other staff screen goes
       straight to the game map, with a banner naming the COA, instead of waiting on Start planning. */
    var lk = activeCoa(o.plan(briefAt.side));
    if (lk && !briefAt.only) {
      var lc = coaInfo(briefAt.side, lk), ls = briefAt.side;
      dl.close(); o.redraw();
      if (root.SFFX && lc) root.SFFX.banner("COA locked in", "COA " + (coaList(ls).indexOf(lc) + 1) + ": " + lc.name, ls);
      return;
    }
    var a = document.activeElement, keep = a && dl.contains(a) && a.dataset && a.dataset.pf ? {pf: a.dataset.pf, s: a.selectionStart, v: a.value} : null;
    var html = briefBody(briefAt.side, briefAt.only), box = dl.querySelector(".coabrief-in");
    if (!box) return;
    var tmp = document.createElement("div"); tmp.innerHTML = html;
    box.replaceWith(tmp.firstChild);
    if (keep) { var el = dl.querySelector('[data-pf="' + keep.pf + '"]'); if (el) { el.value = keep.v; el.focus(); try { el.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
    dl.classList.add("still");
    gate();
  }
  /* Start planning (it was Go to the map) opens once the JFACC has picked a COA (Captain Russell, 13 Dec 2026). */
  /* The JFACC selects a card, then Lock in COA picks it for good (Captain Russell, 13 Dec 2026); everyone else's
     Start planning opens once it is locked in. */
  function lockMode() {
    if (!briefAt || briefAt.only) return false;
    var side = briefAt.side; return !activeCoa(o.plan(side)) && canEdit("pick.coa", o.seats(side), o.phase());
  }
  function gate() {
    var dl = document.getElementById("sfDoc"), b = dl && dl.querySelector("[data-close]");
    if (!b || !briefAt || briefAt.only) return;
    if (lockMode()) {
      b.textContent = "Lock in COA"; b.disabled = !briefAt.tent;
      b.title = briefAt.tent ? "Locks it in for the whole match: it can't be changed" : "Select a COA first"; return;
    }
    b.textContent = "Start planning";
    if (o.noGate && o.noGate()) { b.disabled = false; b.title = ""; return; }
    var pk = activeCoa(o.plan(briefAt.side));
    b.disabled = !pk; b.title = pk ? "" : "The JFACC locks in a COA first";
  }
  function act(a, t) {
    var side = sd(t), plan = side && o.plan(side);
    if (a === "p-pick") {
      if (!plan || activeCoa(plan) || !canEdit("pick.coa", o.seats(side), o.phase()) || !briefAt) return true;
      briefAt.tent = t.dataset.coa;
      refresh(); return true;
    }
    if (a === "p-brief") { brief(side); return true; }
    if (a === "p-read") { brief(side, true); return true; }
    return false;
  }
  function showDoc(html, cls, closeTxt) {
    var dl = document.getElementById("sfDoc");
    if (!dl) {
      dl = document.createElement("dialog"); dl.id = "sfDoc"; document.body.appendChild(dl);
      dl.addEventListener("click", function (e) {
        if (e.target.dataset.close != null && lockMode()) {
          if (!briefAt.tent) return;
          put(briefAt.side, "pick.coa", briefAt.tent, true);
          o.redraw(); return dl.close();
        }
        if ((e.target === dl && !dl.classList.contains("full")) || e.target.dataset.close != null) return dl.close();
        var b = e.target.closest("[data-act]"); if (b && b.dataset.act === "p-pick") act("p-pick", b);
      });
      dl.addEventListener("close", function () { briefAt = null; if (o.onBriefClose) o.onBriefClose(); });
      listen(dl);
    }
    if (!/coabrief/.test(cls || "")) briefAt = null;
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
  return {st: st, panel: function () { var side = o.side(); return planPanel(o.plan(side), {side: side, seats: o.seats(side), phase: o.phase()}); },
    card: function () { var side = o.side(); return playCard(o.plan(side), {side: side, seats: o.seats(side), phase: o.phase()}); },
    listen: listen, act: act, brief: brief, refresh: refresh, briefOpen: function () { return briefAt; }, mapClick: function () { return false; }, overlay: function () { return ""; }, merge: merge, showDoc: showDoc, drawAar: drawAar};
}

var api = {blank: blank, fix: fix, checkDps: checkDps, field: field, canEdit: canEdit, applyPatch: applyPatch, getPath: getPath,
  progress: progress, planPanel: planPanel, briefDoc: briefDoc, briefHtml: briefHtml, playCard: playCard, snap: snap, aarHtml: aarHtml,
  activeCoa: activeCoa, coaName: coaName, MISSION: MISSION, coaInfo: coaInfo, stage: stage, AAR_AREAS: AAR_AREAS, screen: screen};
root.SFPlan = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
