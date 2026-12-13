/* Storm Front: the shared map and order panels, used by the one-screen test mode (test/), the White
   Cell console (host/) and every seat's screen (play/), so all three draw the game the same way.

   SFUI.make(cfg) -> {drawMap(), drawPanel(), sel, pick, hl, clearPick()}
   cfg.els        {map, panel}
   cfg.state()    a game state: the whole game (test mode, host) or E.stateFromView(view) on a seat
   cfg.view()     that side's view (fog), or null for the White Cell's whole truth
   cfg.side()     "usa" | "china" | null
   cfg.orders()   the side's orders being edited (the same shape as SFEngine.validate takes)
   cfg.can(u)     may this screen order unit u
   cfg.team       team order fields this screen may set: mainEffort, approve, cyber, sat, decoys, posture, repair, buy
   cfg.requests() purchase requests from the staff (seat screens), cfg.request(entry) to ask for one,
   cfg.requestDone(id) once A4/A7 has bought or dismissed one (week 3)
   cfg.locked()   true when orders can't change (committed, replay, game over)
   cfg.changed(p) called after an edit with what changed: {units:{id:order|null}} or {team:{field:value}}
   cfg.panelTop() / cfg.panelEnd() extra panel html; cfg.onPanel(act, el) for its buttons
   cfg.panelOnly() html that replaces the whole panel (the planning screens), or null; cfg.mapClick(x, y) true when it took the tap
   (drawing COAs); cfg.overlayExtra(cell) an extra svg over the map (COA arrows) (week 4)
   cfg.events()   events to mark on the map (destroyed units)
   cfg.picked     a unit id to start selected */
(function (root) {
"use strict";
var E = root.SFEngine, U = E.UNITS, SC = E.SCENARIO, NAME = E.SIDE_NAME;
var SEAT_NAME = {}; E.SEATS.forEach(function (s) { SEAT_NAME[s.id] = s.name; });

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function sec(p) { return E.sectorOf(p[0], p[1]); }
/* Pictures (art/, beside this file). */
var ART = (root.SF_DATA && root.SF_DATA.ART) || {}, ART_BASE = (function () {
  var c = root.document && root.document.currentScript; return c && c.src ? c.src.replace(/ui\.js(\?.*)?$/, "art/") : "../art/"; })();
function pick(v, side) { return v && typeof v === "object" ? v[side] : v; }
function unitArt(type, side) { if (type === "decoy") return null; return pick((ART.unitArt || {})[type], side) || type; }
function img(name, cls, alt) {
  return name ? '<img class="' + (cls || "") + '" src="' + ART_BASE + name + '.webp" alt="' + esc(alt || "") + '" loading="lazy" decoding="async">' : "";
}
function banner(type, side, tag) {
  var n = unitArt(type, side); if (!n) return "";
  return '<figure class="uart' + ((ART.emblem || {})[type] ? " emblem" : "") + '">' + img(n, "", U[type] ? U[type].name : "") + (tag ? "<figcaption>" + esc(tag) + "</figcaption>" : "") + "</figure>";
}
function buyArt(info, side) {
  if (!info) return null;
  if (info.kind === "unit") return unitArt(info.k, side);
  if (info.kind === "bld") return (ART.buildings || {})[info.k];
  if (info.kind === "item") return pick((ART.items || {})[info.k], side);
  return null;
}
function seatArt(id) { return (ART.seats || {})[id]; }
var CELL = 44;

/* Map clip art: simple silhouettes (nose up; aircraft turn to face the enemy), drawn in the chip's text color. */
var HEAVY = "M11 1.5h2l.4 7 10 3.5v2l-10-1.5-.4 6 3.5 2.5v1.5l-4.5-1-4.5 1v-1.5l3.5-2.5-.4-6-10 1.5v-2l10-3.5z";
var ICON = {
  fighter: '<path d="M12 1l1.5 6 7.5 7v2l-7-1.5-.5 3.5 2.5 3v1l-4-1-4 1v-1l2.5-3-.5-3.5-7 1.5v-2l7.5-7z"/>',
  wing: '<path d="M12 4l11 11-3 2-2-2-2 2-2-2-2 2-2-2-2 2-2-2-2 2-3-2z"/>',
  bomber: '<path d="M11 1h2v6l9 6v2l-9-2v6l3 2.5V23l-4-1-4 1v-1.5l3-2.5v-6l-9 2v-2l9-6z"/>',
  heavy: '<path d="' + HEAVY + '"/>',
  tanker: '<path d="' + HEAVY + '"/><path d="M12 20v4" stroke="currentColor" stroke-width="2.4"/>',
  awacs: '<path d="' + HEAVY + '"/><circle cx="12" cy="13" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/>',
  drone: '<path d="M11.2 2h1.6l.4 8 10 1.5V13l-10 .5-.3 6 3 3-.5.8-3.4-1.8-3.4 1.8-.5-.8 3-3-.3-6-10-.5v-1.5l10-1.5z"/>',
  cca: '<path d="M12 2l7 16-7-3-7 3z"/>',
  sam: '<path d="M2 16h20v3H2zM6 15l9-10 4 3-9 7z"/><circle cx="6" cy="20.5" r="2"/><circle cx="18" cy="20.5" r="2"/>',
  missile: '<path d="M1 15h22v3H1zM3 13.5L20 7l1.2 2.3L4 14.5z"/><circle cx="5" cy="19.5" r="2"/><circle cx="12" cy="19.5" r="2"/><circle cx="19" cy="19.5" r="2"/>',
  sat: '<path d="M10 8h4v8h-4zM1 10h8v4H1zM15 10h8v4h-8z"/>',
  cyber: '<path d="M13 1L4 14h6l-2 9 10-13h-6z"/>',
  flag: '<path d="M5 2h2v20H5zM7 3h12l-3 4 3 4H7z"/>'
};
var ICON_OF = {f22: "fighter", j20: "fighter", f35: "fighter", j35: "fighter", b2: "wing", h6k: "bomber", kc46: "tanker", yy20: "tanker",
  c17: "heavy", y20: "heavy", e3: "awacs", kj500: "awacs", rq4: "drone", wz7: "drone", cca: "cca", patriot: "sam", hq9: "sam",
  df26: "missile", kh11: "sat", yaogan: "sat", cmt: "cyber", csf: "cyber", garrison: "flag"};
function icon(type, side) {
  var k = ICON_OF[type]; if (!k) return "";
  var turn = U[type] && U[type].kind === "air" ? (side === "usa" ? -90 : 90) : 0;
  return '<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"' + (turn ? ' style="transform:rotate(' + turn + 'deg)"' : "") + ">" + ICON[k] + "</svg>";
}
function chip(u, side, ghost, picked) {
  var d = U[u.type], s = u.side || side;
  var hp = !ghost && u.hp < d.hp ? '<i class="hp">' + u.hp + "</i>" : "";
  var t = (ghost ? "Last seen turn " + u.turn + ": " : "") + NAME[s] + " " + (u.label || d.short) + (u.parked ? ", on the ramp" : "") + (d.sam ? ", " + (u.mode === "silent" ? "silent" : "active") : "");
  return '<span' + (u.id ? ' data-u="' + esc(u.id) + '"' : "") + ' class="chip ' + s + (ghost ? " ghost" : "") + (picked ? " picked" : "") + (u.parked ? " parked" : "") +
    '" title="' + esc(t) + '">' + icon(u.type, s) + esc(d.tag || d.short) + hp + (ghost ? '<i class="age">T' + u.turn + "</i>" : "") + "</span>";
}
function oddsLine(o, label) {
  return "<li><b>" + o.pct + "%</b> " + esc(label) + " <small>" + o.parts.map(function (p) { return esc(p[0]) + " " + (p[1] > 0 ? "+" : "") + p[1]; }).join(", ") + "</small></li>";
}
function stats(d) {
  var s = [];
  if (d.move != null && d.kind !== "space" && d.kind !== "cyber") s.push(["Move", d.move]);
  if (d.reach) s.push(["Reach", d.reach]);
  if (d.see) s.push(["Sees", d.see + (d.seeStealth > 1 ? " (stealth " + d.seeStealth + ")" : "")]);
  if (d.stealth) s.push(["Stealth", d.stealth === 2 ? "very low" : "yes"]);
  if (d.aa) s.push(["Air-to-air", d.aa + (d.aaRange > 1 ? ", " + d.aaRange + " cells" : "")]);
  if (d.strike) s.push(["Strike", d.strike]);
  if (d.salvos) s.push(["Salvo range", d.salvoRange]);
  if (d.refuel) s.push(["Refuels", d.refuel]);
  if (d.missile) s.push(["Missile", d.missile.range + " cells, every " + d.missile.every + " turns"]);
  if (d.sam) s.push(["SAM", d.sam + ", " + d.samRange + " cells" + (d.vsMissile ? ", +1 vs missiles" : "")]);
  return '<div class="stats">' + s.map(function (q) { return "<span><small>" + q[0] + "</small>" + q[1] + "</span>"; }).join("") + "</div>";
}
function segRow(label, act, opts, cur, dis) {
  return '<div class="fld"><span>' + label + '</span><div class="seg sm">' + opts.map(function (q) {
    return '<button type="button" data-act="' + act + '" data-val="' + q[0] + '" aria-pressed="' + String(String(cur) === String(q[0])) + '"' + (dis ? " disabled" : "") + ">" + q[1] + "</button>"; }).join("") + "</div></div>";
}
function groundName(x, y) {
  var t = E.tileAt(x, y), c = E.cityAt(x, y);
  return c ? "City: " + c : E.TILES[t].name;
}
function isLand(st, x, y) {
  return !!(E.baseAt(st, x, y) || E.islandAt(x, y) || SC.coast.usa.concat(SC.coast.china).some(function (r) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; }));
}
/* The drawn map under the grid (SCENARIO.terrain): smooth coastlines through the outline points
   (closed Catmull-Rom curves), a shallow shelf around every coast, rivers, roads, hills, reefs and sea names. */
function curve(pts, closed) {
  var n = pts.length, P = function (i) { return closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]; };
  var f = function (v) { return Math.round(v * 1000) / 1000; };
  var d = "M" + f(pts[0][0]) + " " + f(pts[0][1]);
  for (var i = 0; i < (closed ? n : n - 1); i++) {
    var p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += "C" + f(p1[0] + (p2[0] - p0[0]) / 6) + " " + f(p1[1] + (p2[1] - p0[1]) / 6) + " " + f(p2[0] - (p3[0] - p1[0]) / 6) + " " + f(p2[1] - (p3[1] - p1[1]) / 6) + " " + f(p2[0]) + " " + f(p2[1]);
  }
  return d + (closed ? "Z" : "");
}
/* A little seeded roughness so coasts read as real shorelines, not smooth blobs: every edge is split in three
   and the new points nudged sideways (the same every time, so every screen draws the same map). */
function rough(pts, amp, seed) {
  var r = seed, rnd = function () { r = (r * 16807) % 2147483647; return r / 2147483647 - .5; }, out = [], n = pts.length;
  for (var i = 0; i < n; i++) {
    var a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    out.push(a);
    if (Math.abs(a[0]) > 16 || Math.abs(b[0]) > 16 || a[0] < 0 || b[0] < 0 || a[1] > 12 || b[1] > 12 || a[1] < 0 || b[1] < 0) continue;
    [1 / 3, 2 / 3].forEach(function (t) { var k = rnd() * amp * Math.min(1, len); out.push([a[0] + dx * t - dy / len * k, a[1] + dy * t + dx / len * k]); });
  }
  return out;
}
var TERRAIN = null;
function terrainSvg() {
  if (TERRAIN != null) return TERRAIN;
  var T = SC.terrain; if (!T) return (TERRAIN = "");
  var lands = T.land.map(function (l, i) { return {l: l, d: curve(rough(l.pts, l.isle ? .22 : .3, 977 + i * 131), true) + (l.lagoon ? curve(l.lagoon, true) : "")}; });
  var h = '<svg class="terrain" viewBox="0 0 ' + SC.w + " " + SC.h + '" preserveAspectRatio="none" aria-hidden="true"><defs>' +
    '<radialGradient id="tDeep" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#0b1d3a"/><stop offset="1" stop-color="#14305a"/></radialGradient>' +
    '<linearGradient id="tChina" x1="0" x2="1"><stop offset="0" stop-color="#2c4430"/><stop offset="1" stop-color="#3d5b3d"/></linearGradient>' +
    '<linearGradient id="tUsa" x1="1" x2="0"><stop offset="0" stop-color="#2e4632"/><stop offset="1" stop-color="#405f40"/></linearGradient>' +
    '<radialGradient id="tIsle"><stop offset="0" stop-color="#5d7f4c"/><stop offset=".8" stop-color="#4e6f42"/><stop offset="1" stop-color="#8a8a5c"/></radialGradient>' +
    "</defs>" + '<rect width="' + SC.w + '" height="' + SC.h + '" fill="url(#tDeep)"/>';
  (T.shoals || []).forEach(function (s) {
    h += '<ellipse class="t-shoal" cx="' + s[0] + '" cy="' + s[1] + '" rx="' + s[2] + '" ry="' + s[3] + '" transform="rotate(' + s[4] + " " + s[0] + " " + s[1] + ')"/>';
  });
  [[1.05, .05], [.65, .08], [.34, .12], [.14, .2]].forEach(function (w) {
    lands.forEach(function (x) { h += '<path d="' + x.d + '" fill="none" stroke="#6fb4d8" stroke-opacity="' + w[1] + '" stroke-width="' + w[0] + '" stroke-linejoin="round"/>'; });
  });
  lands.forEach(function (x) {
    var fill = x.l.id === "china" ? "url(#tChina)" : x.l.id === "usa" ? "url(#tUsa)" : "url(#tIsle)";
    h += '<path class="t-land" d="' + x.d + '" fill="' + fill + '" fill-rule="evenodd" data-land="' + x.l.id + '"/>';
    if (x.l.lagoon) h += '<path d="' + curve(x.l.lagoon, true) + '" fill="#2f8fa6" fill-opacity=".7"/>';
  });
  (T.rivers || []).forEach(function (r) { h += '<path class="t-river" d="' + curve(r, false) + '"/>'; });
  (T.roads || []).forEach(function (r) { h += '<path class="t-road" d="' + curve(r, false) + '"/>'; });
  var G = SC.tiles || {};
  function hill(x, y, s) { return '<path class="t-hill" d="M' + (x - .28 * s) + " " + (y + .1 * s) + "Q" + (x - .12 * s) + " " + (y - .22 * s) + " " + x + " " + (y - .2 * s) + "Q" + (x + .14 * s) + " " + (y - .2 * s) + " " + (x + .3 * s) + " " + (y + .1 * s) + '"/>'; }
  /* ground types (data.js TILES): drawn inside their own cells so a cadet can tell which cell is which */
  (G.hills || []).forEach(function (c) { h += hill(c[0] + .38, c[1] + .52, 1) + hill(c[0] + .68, c[1] + .4, .8) + hill(c[0] + .6, c[1] + .78, .7); });
  (G.jungle || []).forEach(function (c) {
    [[.25, .3, .17], [.55, .22, .2], [.78, .42, .16], [.35, .62, .2], [.66, .7, .18], [.2, .82, .13]].forEach(function (t) {
      h += '<circle class="t-tree" cx="' + (c[0] + t[0]) + '" cy="' + (c[1] + t[1]) + '" r="' + t[2] + '"/>'; });
  });
  (G.city || []).forEach(function (c) {
    [[.22, .3, .18, .26], [.44, .22, .16, .34], [.62, .36, .2, .2], [.3, .6, .22, .18], [.56, .6, .16, .22]].forEach(function (b) {
      h += '<rect class="t-city" x="' + (c[0] + b[0]) + '" y="' + (c[1] + b[1]) + '" width="' + b[2] + '" height="' + b[3] + '" rx=".03"/>'; });
  });
  SC.islands.forEach(function (i) { i.cells.forEach(function (c) {
    if (E.tileAt(c[0], c[1]) !== "beach") return;
    [[.2, .25], [.7, .2], [.45, .5], [.15, .75], [.8, .7], [.55, .85]].forEach(function (d) { h += '<circle class="t-sand" cx="' + (c[0] + d[0]) + '" cy="' + (c[1] + d[1]) + '" r=".035"/>'; });
  }); });
  (T.labels || []).forEach(function (l) { h += '<text class="t-label" x="' + l[1] + '" y="' + l[2] + '" text-anchor="middle">' + esc(l[0]) + "</text>"; });
  h += '<g class="t-rose" transform="translate(11.35 1.0) scale(.42)"><circle r="1" /><path d="M0 -1.25L.22 0L0 1.25L-.22 0Z"/><path class="n" d="M0 -1.25L.22 0L-.22 0Z"/><text y="-1.45" text-anchor="middle">N</text></g>';
  return (TERRAIN = h + "</svg>");
}
var B = E.BUILDINGS, UPG = E.UPGRADES;
function newId() { return "b" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
function bldTag(list) {
  var t = list.map(function (b) { return NAME[b.side] + " " + B[b.kind].name; }).join(", ");
  return '<span class="bld ' + list[0].side + '" title="' + esc(t) + '">' + esc(B[list[0].kind].short) + (list.length > 1 ? "+" + (list.length - 1) : "") + "</span>";
}
/* The turn log: quiet events (moves, refuels, income) only when asked for. */
function logHtml(events, showMoves, empty) {
  var shown = events.filter(function (e) { return showMoves || !e.quiet; });
  var idx = function (e) { return events.indexOf(e); };
  if (!shown.length) return '<li class="none">' + esc(events.length ? "Nothing your side would notice happened. Tick Show moves, refuels and income to see the quiet events." : empty) + "</li>";
  return shown.map(function (e) {
    var cls = (e.side || "") + (e.hit === true ? " hit" : "") + (e.k === "kill" || e.k === "lost" ? " kill" : "");
    return '<li data-i="' + idx(e) + '" class="' + cls + '"' + (e.at ? ' data-at="' + e.at.join(",") + '" tabindex="0"' : "") + ">" + (e.roll ? '<span class="roll">' + e.roll + "</span>" : "") + esc(e.text) + "</li>";
  }).join("");
}

function make(cfg) {
  var ui = {sel: cfg.picked || null, pick: null, hl: null};
  var els = cfg.els;
  function st() { return cfg.state(); }
  function unit(id) { return E.unitById(st(), id); }
  function O() { return cfg.orders(); }
  function endOf(u) { var o = O() && O().units[u.id]; return o && o.to ? o.to : [u.x, u.y]; }
  function ord(id) { var o = O().units; return o[id] || (o[id] = {}); }
  function locked() { return cfg.locked ? cfg.locked() : false; }
  function canTeam(f) { return !locked() && (cfg.team || []).indexOf(f) >= 0; }
  function mine(u) { return !locked() && u && u.alive && cfg.side() === u.side && cfg.can(u); }
  function changedUnit(id) { var o = O().units[id]; if (o && !Object.keys(o).length) { delete O().units[id]; o = null; } var p = {units: {}}; p.units[id] = o || null; cfg.changed(p); }
  function changedTeam(f) { var p = {team: {}}; p.team[f] = O()[f]; cfg.changed(p); }

  /* ---------- map ---------- */
  function drawMap() {
    var g = st(), sd = cfg.side(), v = cfg.view(), sel = ui.sel ? unit(ui.sel) : null;
    var reach = {}, pickable = {}, satArea = sd && O() && O().sat;
    if (sel && mine(sel) && !ui.pick) E.moveCells(g, sel, O()).forEach(function (c) { reach[c[0] + "," + c[1]] = true; });
    if ((ui.pick === "strike" || ui.pick === "salvo" || ui.pick === "fire") && sel) {
      var e = ui.pick === "fire" ? [sel.x, sel.y] : endOf(sel), r = ui.pick === "strike" ? 1 : ui.pick === "fire" ? U[sel.type].missile.range : (U[sel.type].salvoRange || 0);
      for (var x = 0; x < SC.w; x++) for (var y = 0; y < SC.h; y++) if (E.dist(e[0], e[1], x, y) <= r) pickable[x + "," + y] = true;
    }
    if (ui.pick === "decoy" && sd) for (var dx = 0; dx < SC.w; dx++) for (var dy = 0; dy < SC.h; dy++) if (E.friendlyLand(g, sd, dx, dy)) pickable[dx + "," + dy] = true;
    var fx = {}, effs = (v ? v.effects : g.effects || []).filter(function (q) { return g.turn >= q.from && g.turn <= q.to; });
    function fxAdd(x, y, c, t) { var k = x + "," + y; (fx[k] = fx[k] || {c: [], t: []}); if (fx[k].c.indexOf(c) < 0) { fx[k].c.push(c); fx[k].t.push(t); } }
    effs.forEach(function (q) {
      var xx, yy;
      if (q.k === "typhoon") for (xx = q.area[0]; xx < q.area[0] + 3; xx++) for (yy = q.area[1]; yy < q.area[1] + 3; yy++) fxAdd(xx, yy, "storm", "Typhoon: closed to aircraft");
      if (q.k === "windfall") for (xx = q.area[0]; xx < q.area[0] + 4; xx++) for (yy = q.area[1]; yy < q.area[1] + 4; yy++) fxAdd(xx, yy, "wind", "Intel windfall");
      if (q.k === "shipping") q.cells.forEach(function (c) { fxAdd(c[0], c[1], "ship", "Civilian shipping: a strike here costs 5 points"); });
      if (q.k === "gps" || q.k === "nostrike") for (xx = 0; xx < SC.w; xx++) for (yy = 0; yy < SC.h; yy++) if (E.sectorOf(xx, yy) === q.sector)
        fxAdd(xx, yy, q.k === "gps" ? "gps" : "nostrike", q.k === "gps" ? "GPS jamming: strikes -1" : "No-strike sector (ROE)");
    });
    var bat = {};
    (v ? v.buildings : (g.buildings || []).filter(function (b) { return b.alive; })).forEach(function (b) { (bat[b.x + "," + b.y] = bat[b.x + "," + b.y] || []).push(b); });
    if (ui.pick === "sat") for (var px = 0; px <= SC.w - 4; px++) for (var py = 0; py <= SC.h - 4; py++) pickable[px + "," + py] = true;
    var at = {};
    function put(x, y, h) { (at[x + "," + y] = at[x + "," + y] || []).push(h); }
    var shown = v ? v.units.concat(v.enemies) : g.units.filter(function (u) { return u.alive; });
    shown.forEach(function (u) { if (u.x != null) put(u.x, u.y, chip(u, sd, false, sel && sel.id === u.id)); });
    if (v) v.ghosts.forEach(function (gh) { put(gh.x, gh.y, chip(gh, E.OTHER[sd], true)); });
    var hit = {};
    (cfg.events ? cfg.events() : []).forEach(function (ev) { if ((ev.k === "kill" || ev.k === "lost" || ev.k === "crater") && ev.at) hit[ev.at[0] + "," + ev.at[1]] = ev.k; });
    /* Week 7 effects: what changed since the last draw (selection, newly seen cells, island holders). */
    var fogNow = {}, mem = ui.mem || (ui.mem = {}), fogKey = (sd || "white") + ":" + g.turn;
    var unfog = mem.fog && mem.fogSide === (sd || "white") && mem.fogKey !== fogKey ? mem.fog : null;
    var fresh = mem.sel !== ui.sel; mem.sel = ui.sel;
    var holdPrev = mem.hold || null; mem.hold = {};
    var html = "";
    for (var yy = 0; yy < SC.h; yy++) for (var xx = 0; xx < SC.w; xx++) {
      var k = xx + "," + yy, cls = ["cell"], b = E.baseAt(g, xx, yy), isl = E.islandAt(xx, yy), inner = "";
      var tile = E.tileAt(xx, yy);
      if (isLand(g, xx, yy)) cls.push("land");
      if (tile === "shallow") cls.push("shallow");
      if (isl) cls.push("island");
      if (xx % 4 === 0) cls.push("sx"); if (yy % 4 === 0) cls.push("sy");
      if (v && !v.cells[k]) { cls.push("fog"); fogNow[k] = 1; } else if (unfog && unfog[k]) cls.push("unfog");
      if (reach[k]) cls.push("reach");
      if (pickable[k]) cls.push("pickable");
      if (ui.hl && ui.hl[0] === xx && ui.hl[1] === yy) cls.push("hl");
      if (fx[k]) cls = cls.concat(fx[k].c);
      if (satArea && xx >= satArea[0] && xx < satArea[0] + 4 && yy >= satArea[1] && yy < satArea[1] + 4) cls.push("sat");
      if (xx % 4 === 0 && yy % 4 === 0) inner += '<span class="stag">' + E.sectorOf(xx, yy) + "</span>";
      if (b) {
        var bv = v ? v.bases.filter(function (q) { return q.id === b.id; })[0] : b;
        cls.push("base", b.side);
        inner += '<span class="btag ' + (bv.runway === "cratered" ? "crater" : "") + '">' + (b.kind === "main" ? "MAIN" : b.name.indexOf("North") >= 0 ? "N" : "S") + "</span>";
      }
      if (isl && isl.cells[0][0] === xx && isl.cells[0][1] === yy) {
        var hold = g.islands[isl.id].holder; mem.hold[isl.id] = hold || "";
        var cap = holdPrev && holdPrev[isl.id] != null && holdPrev[isl.id] !== (hold || "") && hold;
        inner += '<span class="itag' + (hold ? " " + hold : "") + (cap ? " cap" : "") + '">' + esc(isl.short || isl.name) + "</span>";
      }
      if (bat[k]) inner += bldTag(bat[k]);
      if (hit[k]) inner += '<span class="boom" title="Something was destroyed here last turn">✕</span>';
      var list = at[k] || [];
      inner += '<span class="chips">' + list.slice(0, list.length > 2 ? 1 : 2).join("") + (list.length > 2 ? '<span class="more" title="Tap to step through them">+' + (list.length - 1) + "</span>" : "") + "</span>";
      var tips = [groundName(xx, yy)].concat(fx[k] ? fx[k].t : []);
      html += '<button type="button" class="' + cls.join(" ") + '" data-x="' + xx + '" data-y="' + yy + '" aria-label="' + cellLabel(xx, yy, b, isl, list.length) + ", " + esc(tips.join(", ")) + '" title="' + esc(tips.join(". ")) + '">' + inner + "</button>";
    }
    if (v) { mem.fog = fogNow; mem.fogSide = sd || "white"; mem.fogKey = fogKey; }
    els.map.classList.toggle("fresh", fresh);
    els.map.innerHTML = terrainSvg() + html + overlay() + (cfg.overlayExtra ? cfg.overlayExtra(CELL) : "");
  }
  function cellLabel(x, y, b, isl, n) {
    return "Cell " + E.sectorOf(x, y) + " (" + x + ", " + y + ")" + (b ? ", " + b.name : "") + (isl ? ", " + isl.name : "") + (n ? ", " + n + " units" : "");
  }
  function overlay() {
    var sd = cfg.side(); if (!sd || !O()) return "";
    var lines = "", c = CELL, mid = function (p) { return [(p[0] + .5) * c, (p[1] + .5) * c]; };
    /* Lines and reticles that weren't there last draw get class "new" and draw in (week 7). */
    var prev = ui.ovPrev || {}, now = {};
    function nw(key) { now[key] = 1; return prev[key] ? "" : " new"; }
    Object.keys(O().units).forEach(function (id) {
      var u = unit(id), o = O().units[id]; if (!u || !u.alive || u.x == null) return;
      var a = mid([u.x, u.y]), e = endOf(u), b = mid(e);
      if (o.to && (e[0] !== u.x || e[1] !== u.y)) lines += '<line pathLength="1" class="mv' + nw(id + ":mv:" + e) + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" marker-end="url(#arr)"/>';
      if (o.strike) { var t = mid([o.strike.x, o.strike.y]); var ks = nw(id + ":st:" + o.strike.x + "," + o.strike.y + ":" + e); lines += '<line class="st' + ks + '" x1="' + b[0] + '" y1="' + b[1] + '" x2="' + t[0] + '" y2="' + t[1] + '"/><circle class="st' + ks + '" cx="' + t[0] + '" cy="' + t[1] + '" r="13"/>'; }
      if (o.fire) { var f = mid([o.fire.x, o.fire.y]); var kf = nw(id + ":fi:" + o.fire.x + "," + o.fire.y); lines += '<line class="sv' + kf + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + f[0] + '" y2="' + f[1] + '"/><circle class="sv' + kf + '" cx="' + f[0] + '" cy="' + f[1] + '" r="15"/>'; }
      if (o.salvo) { var s = mid([o.salvo.x, o.salvo.y]); var kv = nw(id + ":sv:" + o.salvo.x + "," + o.salvo.y + ":" + e); lines += '<line class="sv' + kv + '" x1="' + b[0] + '" y1="' + b[1] + '" x2="' + s[0] + '" y2="' + s[1] + '"/><circle class="sv' + kv + '" cx="' + s[0] + '" cy="' + s[1] + '" r="15"/>'; }
    });
    ui.ovPrev = now;
    return '<svg class="ov" viewBox="0 0 ' + SC.w * c + " " + SC.h * c + '" aria-hidden="true"><defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#f1be48"/></marker></defs>' + lines + "</svg>";
  }
  function firstTarget(x, y) {
    var v = cfg.view(); if (!v) return null;
    var t = v.enemies.filter(function (u) { return u.x === x && u.y === y && (U[u.type].kind !== "air" || u.parked); })
      .sort(function (a, b) { return U[b.type].cost - U[a.type].cost; })[0];
    if (t) return t.id;
    var bl = (v.buildings || []).filter(function (b) { return b.side !== v.side && b.x === x && b.y === y; })[0];
    return bl ? bl.id : null;
  }
  function onCell(x, y) {
    if (cfg.mapClick && cfg.mapClick(x, y)) return;
    var g = st(), sd = cfg.side(), sel = ui.sel ? unit(ui.sel) : null;
    ui.hl = null;
    if (ui.pick && sd) {
      if (ui.pick === "sat") { O().sat = [Math.min(x, SC.w - 4), Math.min(y, SC.h - 4)]; ui.pick = null; changedTeam("sat"); return redraw(); }
      if (ui.pick === "decoy") {
        if (E.friendlyLand(g, sd, x, y)) { O().decoys = (O().decoys || []).concat([{at: [x, y], looks: E.DECOY_LOOKS[sd][0]}]); changedTeam("decoys"); }
        ui.pick = null; return redraw();
      }
      if (ui.pick === "fire") { if (E.dist(sel.x, sel.y, x, y) <= U[sel.type].missile.range) ord(sel.id).fire = {x: x, y: y, target: firstTarget(x, y)}; ui.pick = null; changedUnit(sel.id); return redraw(); }
      var e = endOf(sel), o = ord(sel.id);
      if (ui.pick === "strike" && E.dist(e[0], e[1], x, y) <= 1) o.strike = {x: x, y: y, target: firstTarget(x, y)};
      if (ui.pick === "salvo" && E.dist(e[0], e[1], x, y) <= U[sel.type].salvoRange) o.salvo = {x: x, y: y, target: firstTarget(x, y), n: (o.salvo && o.salvo.n) || 1};
      ui.pick = null; changedUnit(sel.id); return redraw();
    }
    if (mine(sel) && !(x === sel.x && y === sel.y) && E.moveCells(g, sel, O()).some(function (c) { return c[0] === x && c[1] === y; })) {
      var oo = ord(sel.id); delete oo.escort; oo.to = [x, y];
      if (oo.drop && !(E.islandAt(x, y) && E.landingOk(x, y))) delete oo.drop;
      if (oo.ace && !aceOk(sd, [x, y])) delete oo.ace;
      changedUnit(sel.id); return redraw();
    }
    var here = (cfg.view() ? cfg.view().units.concat(cfg.view().enemies) : g.units.filter(function (u) { return u.alive; }))
      .filter(function (u) { return u.x === x && u.y === y; }).map(function (u) { return unit(u.id) || u; })
      .sort(function (a, b) { return (mine(b) ? 1 : 0) - (mine(a) ? 1 : 0); });
    if (!here.length) {
      if (mine(sel) && x === sel.x && y === sel.y && O().units[sel.id] && O().units[sel.id].to) { delete O().units[sel.id].to; changedUnit(sel.id); }
      else { ui.sel = null; ui.ground = [x, y]; }
      return redraw();
    }
    ui.ground = null;
    var i = sel ? here.map(function (u) { return u.id; }).indexOf(sel.id) : -1;
    ui.sel = here[(i + 1) % here.length].id;
    redraw();
  }

  /* ---------- panel ---------- */
  function drawPanel() {
    if (cfg.panelOnly) { var only = cfg.panelOnly(); if (only != null) { els.panel.innerHTML = only; return; } }
    var sd = cfg.side(), g = st(), sel = ui.sel ? unit(ui.sel) : null, h = cfg.panelTop ? cfg.panelTop() : "";
    if (sd && O() && !locked()) {
      var V = E.validate(g, sd, O());
      var errs = V.errors.filter(function (e) { return !/^No unit/.test(e); });
      if (errs.length) h += '<ul class="errs">' + errs.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul>";
    }
    h += injectCard(sd);
    if (!sel && ui.ground) h += groundCard(ui.ground);
    if (sel && sel.alive && sd && sel.side === sd) h += unitCard(sel, sd);
    else if (sel && sel.alive) h += enemyCard(sel);
    if (sd && O()) h += supplyCard(sd);
    if (sd && O()) h += teamCard(sd);
    if (sd) h += unitList(sd);
    h += cfg.panelEnd ? cfg.panelEnd() : "";
    els.panel.innerHTML = h;
  }
  function groundCard(c) {
    var t = E.tileAt(c[0], c[1]), info = E.TILES[t], isl = E.islandAt(c[0], c[1]), b = E.baseAt(st(), c[0], c[1]);
    return '<section class="card ground"><h3><i class="lg t-' + t + '"></i> ' + esc(groundName(c[0], c[1])) + ' <small>' + sec(c) + "</small></h3><p>" + esc(info.text) + "</p>" +
      (isl ? '<p class="note">' + esc(isl.name) + ": " + esc(isl.note) + "</p>" : b ? '<p class="note">' + esc(b.name) + "</p>" : "") + "</section>";
  }
  function unitCard(u, sd) {
    var d = U[u.type], o = O().units[u.id] || {}, e = endOf(u), g = st(), can = mine(u), h = '<section class="card ucard">';
    h += d.kind === "decoy" ? banner(u.looks, sd, "Decoy") : banner(u.type, sd);
    h += '<div class="uh"><span class="chip ' + sd + '">' + esc(d.short) + "</span><div><b>" + esc(u.label) + "</b> <small>" + esc(d.name) + "</small><br><small>" +
      esc(d.role) + " · " + esc(SEAT_NAME[d.seat] || d.seat) + " · " + u.hp + "/" + d.hp + " hp" + (u.x != null ? " · " + sec([u.x, u.y]) + (u.parked ? ", on the ramp" : d.kind === "air" ? ", airborne" : "") : "") +
      (u.salvos != null ? " · " + u.salvos + " salvo" + (u.salvos === 1 ? "" : "s") : "") + "</small></div></div>";
    h += stats(d);
    if (u.x != null && d.kind !== "air") h += '<p class="note">On ' + esc(groundName(u.x, u.y)) + (E.tileAt(u.x, u.y) === "hills" ? ": sees 1 farther" + (d.sam ? ", SAM reaches 1 farther" : "") + "." : E.tileAt(u.x, u.y) === "jungle" ? ": hidden except from the next cell" + (d.sam ? " while its radar is silent" : "") + "." : ".") + "</p>";
    else if (u.x != null && !u.parked && E.tileAt(e[0], e[1]) === "shallow") h += '<p class="note">Ends over the shallows: enemy sensors see it from 1 cell closer.</p>';
    if (d.kind === "space") h += '<p class="note">A6 aims it under Team orders. It is overhead on ' + (SC.satPass[sd] === 1 ? "odd" : "even") + " turns.</p>";
    if (d.kind === "cyber") h += '<p class="note">A6 gives its task under Team orders.</p>';
    if (d.kind === "decoy") h += '<p class="note">Looks like a ' + esc(U[u.looks].short) + " to the enemy until an enemy unit comes next to it, or they have Pattern analysis." + (u.exposed ? " <b>The enemy knows it's a decoy.</b>" : "") + "</p>";
    if (d.wingman) h += '<p class="note">Escort a fighter and end in its cell: the fighter gets +1 on its odds and the CCA takes the first hit meant for it.</p>';
    if (u.rest === g.turn) h += '<p class="warn">Sitting out this turn after a surge sortie.</p>';
    if (u.type === "garrison") h += '<p class="note">Holds the island while it stands and no enemy fighter is within 1 cell.</p>';
    if (!can) {
      if (d.seat && d.kind !== "space" && d.kind !== "cyber" && u.type !== "garrison") h += '<p class="note">' + esc(SEAT_NAME[d.seat]) + " orders this unit." + (o.to ? " Planned: to " + sec(o.to) + "." : "") + "</p>";
      return h + "</section>";
    }
    if (u.x != null && d.move) {
      var al = E.moveAllowance(g, u, O());
      h += '<p class="note">' + (al ? "Tap a dotted cell to move (up to " + al + "). " : u.rest === g.turn ? "" : "Can't move this turn (cratered runway or grounded). ") +
        (o.to ? "Moving to " + sec(o.to) + '. <button type="button" class="lnk" data-act="hold">Stay put</button>' : "") + "</p>";
      var fc = E.fuelCheck(g, u, e);
      if (fc && !fc.ok) h += '<p class="warn">Fuel: it would end ' + fc.near + " cells from your nearest base (reach " + fc.reach + "). It needs a tanker within 2 cells at the end of the turn, or it is lost.</p>";
      if (d.kind === "air") {
        var allies = g.units.filter(function (a) { return a.alive && a.side === sd && a.id !== u.id && U[a.type].kind === "air"; });
        h += '<label class="fld">Escort <select data-act="escort"><option value="">No one</option>' + allies.map(function (a) {
          return '<option value="' + a.id + '"' + (o.escort === a.id ? " selected" : "") + ">" + esc(a.label) + "</option>"; }).join("") + "</select></label>";
      }
    }
    if (d.multirole) h += segRow("Loadout", "loadout", [["aa", "Air-to-air"], ["strike", "Strike"]], o.loadout || u.loadout);
    if (d.sam) h += segRow("Radar", "mode", [["active", "Active (shoots, can be seen)"], ["silent", "Silent (hidden)"]], o.mode || u.mode);
    if (d.carry) {
      var onIsl = E.islandAt(e[0], e[1]), flat = E.landingOk(e[0], e[1]), canDrop = onIsl && flat;
      h += '<label class="chk"><input type="checkbox" data-act="drop"' + (o.drop ? " checked" : "") + (canDrop ? "" : " disabled") + "> Land a garrison here (2 supply)" + (!onIsl ? ", move to an island first" : !flat ? ", not in jungle: pick a beach" : "") + "</label>";
      if (sd === "usa") { var aok = aceOk(sd, e);
        h += '<label class="chk"><input type="checkbox" data-act="ace"' + (o.ace ? " checked" : "") + (aok ? "" : " disabled") + "> Set up an ACE strip here (3 supply)" + (aok ? "" : ", on flat ground of your coast or an island you hold") + "</label>"; }
      if (E.has(g, sd, "lift")) h += '<p class="note">Strategic airlift: 2 loads a turn.</p>';
    }
    if (d.missile) {
      var rd = !u.ready || u.ready <= g.turn;
      h += '<div class="row"><button type="button" class="btn sm' + (ui.pick === "fire" ? " on" : "") + '" data-act="pick-fire"' + (rd ? "" : " disabled") + ">" + (!rd ? "Reloading, ready turn " + u.ready : ui.pick === "fire" ? "Tap a target cell" : o.fire ? "DF-26: " + sec([o.fire.x, o.fire.y]) : "Fire the DF-26 (8 cells)") + "</button>" +
        (o.fire ? '<button type="button" class="lnk" data-act="clear-fire">Cancel</button>' : "") + "</div>";
      if (o.fire) h += targetOdds(u, sd, [o.fire.x, o.fire.y], "salvo", true);
    }
    var lo = o.loadout || u.loadout;
    if (d.strike && d.kind === "air" && (!d.multirole || lo === "strike")) {
      h += '<div class="row"><button type="button" class="btn sm' + (ui.pick === "strike" ? " on" : "") + '" data-act="pick-strike">' + (ui.pick === "strike" ? "Tap a target cell" : o.strike ? "Strike: " + sec([o.strike.x, o.strike.y]) : "Pick strike target") + "</button>" +
        (o.strike ? '<button type="button" class="lnk" data-act="clear-strike">Cancel strike</button>' : "") + "</div>";
      if (o.strike) h += targetOdds(u, sd, [o.strike.x, o.strike.y], "strike");
    }
    if (u.salvos) {
      h += '<div class="row"><button type="button" class="btn sm' + (ui.pick === "salvo" ? " on" : "") + '" data-act="pick-salvo">' + (ui.pick === "salvo" ? "Tap a target cell" : o.salvo ? "Salvo: " + sec([o.salvo.x, o.salvo.y]) : "Fire a cruise missile salvo") + "</button>" +
        (o.salvo ? '<button type="button" class="lnk" data-act="clear-salvo">Cancel salvo</button>' : "") + "</div>";
      if (o.salvo && u.salvos > 1) h += segRow("Salvos", "n", [[1, "1"], [2, "2"]], o.salvo.n || 1);
      if (o.salvo) h += targetOdds(u, sd, [o.salvo.x, o.salvo.y], "salvo");
    }
    if (d.aa && (!d.multirole || lo !== "strike")) h += airOdds(u, sd, e);
    if (d.sam && (o.mode || u.mode) !== "silent") h += samOdds(u, sd);
    if (Object.keys(o).length) h += '<button type="button" class="lnk" data-act="clear">Clear this unit\'s orders</button>';
    return h + "</section>";
  }
  function targetOdds(u, sd, cell, kind, df) {
    var v = cfg.view(), e = df ? [u.x, u.y] : endOf(u), g = st();
    var tg = v.enemies.filter(function (t) { return t.x === cell[0] && t.y === cell[1] && (U[t.type].kind !== "air" || t.parked); });
    var ctx = {mainEffort: O().mainEffort, target: cell, from: e, missile: df ? "DF-26 missile" : null};
    var me = {type: u.type, side: u.side, x: e[0], y: e[1]};
    var rows = tg.map(function (t) { return oddsLine(E.odds(g, me, t, kind, ctx), "to hit " + t.label); });
    (v.buildings || []).filter(function (q) { return q.side !== sd && q.x === cell[0] && q.y === cell[1]; })
      .forEach(function (q) { rows.push(oddsLine(E.odds(g, me, {x: cell[0], y: cell[1], type: "garrison"}, kind, ctx), "to destroy the " + B[q.kind].name)); });
    var b = E.baseAt(g, cell[0], cell[1]);
    if (!tg.length && b && b.side !== sd) rows.push(oddsLine(E.odds(g, me, {x: cell[0], y: cell[1], type: "garrison"}, kind, ctx), "to crater " + b.name));
    if (kind === "salvo") v.enemies.filter(function (q) { return U[q.type].sam && q.mode !== "silent" && E.dist(q.x, q.y, cell[0], cell[1]) <= E.samRangeOf(g, q); })
      .forEach(function (q) { var io = E.odds(g, q, me, "intercept", {salvoStealth: U[u.type].salvoStealth}); rows.push('<li class="them"><b>' + io.pct + "%</b> " + esc(q.label) + " intercepts each missile</li>"); });
    if (E.noStrikeAt(g, cell[0], cell[1])) rows.unshift('<li class="none">No-strike sector this turn (ROE inject).</li>');
    var city = E.cityAt(cell[0], cell[1]);
    if (city) rows.unshift('<li class="them">' + esc(city) + " is a city: firing here costs your side 2 points, hit or miss.</li>");
    if (!rows.length) rows.push('<li class="none">Nothing your side can see there yet. Strikes need a target your side can see (an enemy base runway counts, once the ROE allows it).</li>');
    return '<ul class="odds">' + rows.join("") + "</ul>";
  }
  function airOdds(u, sd, e) {
    var v = cfg.view(), d = U[u.type], g = st(), me = {type: u.type, side: u.side, x: e[0], y: e[1], parked: false};
    var near = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && E.dist(e[0], e[1], t.x, t.y) <= E.aaRangeOf(g, me) + 1; });
    if (!near.length) return "";
    return '<p class="sub">Air-to-air against what you can see near where it ends (they may move too):</p><ul class="odds">' + near.map(function (t) {
      var a = E.odds(g, me, t, "aa", {mainEffort: O().mainEffort}), r = U[t.type].aa ? E.odds(g, t, me, "aa", {}) : null;
      return oddsLine(a, "you hit " + t.label) + (r ? '<li class="them"><b>' + r.pct + "%</b> " + esc(t.label) + " hits you, if it can see you</li>" : "");
    }).join("") + "</ul>";
  }
  function samOdds(u, sd) {
    var v = cfg.view(), d = U[u.type], g = st();
    var near = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && E.dist(u.x, u.y, t.x, t.y) <= E.samRangeOf(g, u) + 1; });
    if (!near.length) return "";
    return '<p class="sub">If they stay in range:</p><ul class="odds">' + near.map(function (t) { return oddsLine(E.odds(g, u, t, "sam", {mainEffort: O().mainEffort}), "to hit " + t.label); }).join("") + "</ul>";
  }
  function enemyCard(u) {
    var d = U[u.type];
    return '<section class="card ucard">' + banner(u.type === "decoy" ? u.looks : u.type, u.side, u.type === "decoy" ? "Decoy" : "") + '<div class="uh"><span class="chip ' + u.side + '">' + esc(d.short) + "</span><div><b>" + NAME[u.side] + " " + esc(u.label) + "</b><br><small>" +
      esc(d.name) + " · " + esc(d.role) + " · " + u.hp + "/" + d.hp + " hp</small></div></div>" + stats(d) + "</section>";
  }
  function teamCard(sd) {
    var g = st(), o = O(), any = ["mainEffort", "cyber", "sat", "decoys", "posture", "repair"].some(function (f) { return (cfg.team || []).indexOf(f) >= 0; });
    if (!any) return "";
    var h = '<section class="card"><h3>Team orders</h3>';
    if ((cfg.team || []).indexOf("mainEffort") >= 0)
      h += '<label class="fld">Main effort <small>(JFACC: +1 to your units\' odds in one sector)</small><select data-act="me"' + (canTeam("mainEffort") ? "" : " disabled") + '><option value="">None</option>' +
        E.sectors().map(function (s) { return "<option" + (o.mainEffort === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>";
    if ((cfg.team || []).indexOf("cyber") >= 0) {
      var cy = o.cyber || {};
      h += segRow("Cyber team", "cyber", [["", "None"], ["jam", "Jam"], ["shield", "Shield"], ["blind", "Blind sat"]], cy.mode || "", !canTeam("cyber"));
      if (cy.mode === "jam") h += '<label class="fld">Jam sector <select data-act="jamsec"' + (canTeam("cyber") ? "" : " disabled") + ">" + E.sectors().map(function (s) { return "<option" + (cy.sector === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>";
    }
    if ((cfg.team || []).indexOf("sat") >= 0) {
      if (E.satTurn(g, sd)) h += '<div class="row"><button type="button" class="btn sm' + (ui.pick === "sat" ? " on" : "") + '" data-act="pick-sat"' + (canTeam("sat") ? "" : " disabled") + ">" + (ui.pick === "sat" ? "Tap the photo's top left cell" : o.sat ? "Satellite photo: " + E.sectorOf(o.sat[0], o.sat[1]) + " to " + E.sectorOf(o.sat[0] + 3, o.sat[1] + 3) : "Aim the satellite (overhead now)") + "</button></div>";
      else h += '<p class="note">Satellite: not overhead this turn' + (E.active(g, "satout", sd).length ? " (satellite outage)." : "; next pass on turn " + (g.turn + 1) + ".") + "</p>";
    }
    if ((cfg.team || []).indexOf("decoys") >= 0) {
      var dl = o.decoys || [], cd = canTeam("decoys");
      h += '<p class="sub">Decoys <small>(2 supply each, up to 3 a turn, on your own land)</small></p>' + dl.map(function (q, i) {
        return '<div class="brow"><span>' + sec(q.at) + '</span><select data-act="dlooks" data-i="' + i + '"' + (cd ? "" : " disabled") + ">" + E.DECOY_LOOKS[sd].map(function (t) {
          return '<option value="' + t + '"' + (q.looks === t ? " selected" : "") + ">Looks like a " + esc(U[t].short) + "</option>"; }).join("") + "</select>" +
          (cd ? '<button type="button" class="lnk" data-act="ddel" data-i="' + i + '">Remove</button>' : "") + "</div>";
      }).join("") + (cd && dl.length < 3 ? '<div class="row"><button type="button" class="btn sm' + (ui.pick === "decoy" ? " on" : "") + '" data-act="pick-decoy">' + (ui.pick === "decoy" ? "Tap your own land" : "Place a decoy") + "</button></div>" : "");
    }
    if ((cfg.team || []).indexOf("posture") >= 0) {
      h += '<div class="bases">';
      Object.keys(g.bases).forEach(function (k) {
        var b = g.bases[k]; if (b.side !== sd) return;
        var rep = (o.repair || []).indexOf(b.id) >= 0, cur = (o.posture || {})[b.id] || b.posture;
        h += '<div class="brow"><span><b>' + esc(b.name.replace(NAME[sd] + " ", "")) + "</b> <small>" + (b.runway === "open" ? "runway open" : b.repair ? "repairing" : "cratered") + (b.stock ? ", " + b.stock + " spare salvo" : "") + "</small></span>" +
          '<div class="seg sm">' + ["ready", "dispersed"].map(function (p) {
            return '<button type="button" data-act="posture" data-base="' + b.id + '" data-val="' + p + '" aria-pressed="' + (cur === p) + '"' + (canTeam("posture") ? "" : " disabled") + ">" + (p === "ready" ? "Ready" : "Dispersed") + "</button>"; }).join("") + "</div>" +
          (b.runway === "cratered" && !b.repair ? '<label class="chk"><input type="checkbox" data-act="repair" data-base="' + b.id + '"' + (rep ? " checked" : "") + (canTeam("repair") ? "" : " disabled") + "> Repair (" + (E.has(g, sd, "rrr") ? 1 : 2) + ")</label>" : "") + "</div>";
      });
      h += "</div>";
    }
    return h + "</section>";
  }
  function aceOk(sd, at) {
    var g = st(), isl = E.islandAt(at[0], at[1]);
    if (sd !== "usa" || E.baseAt(g, at[0], at[1]) || !E.landingOk(at[0], at[1])) return false;
    return isl ? E.islandOwner(g, isl) === sd : E.isCoast(sd, at[0], at[1]);
  }
  function injectCard(sd) {
    var g = st(), v = cfg.view(), list = (v ? v.injects : g.injects) || [];
    if (!list.length) return "";
    var now = list.filter(function (i) { return i.turn === g.turn; }), old = list.filter(function (i) { return i.turn !== g.turn; }).slice(-2).reverse();
    return '<section class="card injects"><h3>Injects</h3><ul class="inj">' + now.map(function (i) { return '<li class="now">' + img(pick((ART.injects || {})[i.k], i.to === "both" ? sd || "usa" : i.to), "ith", "") + "<div><b>" + esc(i.name) + "</b> " + esc(i.text) + (sd ? "" : ' <small>(told to ' + (i.to === "both" ? "both sides" : NAME[i.to]) + ")</small>") + "</div></li>"; }).join("") +
      old.map(function (i) { return '<li><small>Turn ' + i.turn + ":</small> " + esc(i.name) + "</li>"; }).join("") + "</ul></section>";
  }
  function supplyCard(sd) {
    var g = st(), o = O(), v = cfg.view(), team = cfg.team || [], canBuy = canTeam("buy"), canOk = canTeam("approve");
    var have = g.supply[sd] || 0, V = E.validate(g, sd, o), inc = v ? v.income : E.incomeFor(g, sd), up = g.upgrades ? g.upgrades[sd] : {done: {}, doing: null};
    var h = '<section class="card supply"><h3>Supply <span class="big">' + have + "</span></h3>";
    h += '<p class="note">These orders spend <b>' + V.spend + "</b>, leaving " + (have - V.spend) + ". Next turn brings about +" + inc.total + " (" + esc(inc.parts.join(", ")) + ").</p>";
    var done = Object.keys(up.done || {});
    h += '<p class="sub">Upgrades</p><p class="upgs">' + (done.length ? done.map(function (k) { return '<span class="tag go">' + esc(UPG[k].name) + "</span>"; }).join("") : "") +
      (up.doing ? '<span class="tag">' + esc(UPG[up.doing.k].name) + ", ready turn " + up.doing.ready + "</span>" : "") + (!done.length && !up.doing ? "<small>None yet.</small>" : "") + "</p>";
    var buy = o.buy || [];
    h += '<p class="sub">Buy list <small>(A4/A7 adds; the JFACC approves anything over ' + E.APPROVE + ")</small></p>";
    if (!buy.length) h += '<p class="note">Nothing to buy this turn.</p>';
    else h += '<div class="buylist">' + buy.map(function (b) {
      var info = E.buyInfo(g, sd, b), need = info && info.cost > E.APPROVE, okd = (o.approve || {})[b.id];
      var where = b.at ? E.placeName(g, b.at) : b.unit && E.unitById(g, b.unit) ? E.unitById(g, b.unit).label : "";
      return '<div class="brow">' + (img(buyArt(info, sd), "bth", "") || '<span class="bth none"></span>') + '<span><b>' + esc(info ? info.name : b.item) + "</b> <small>" + esc(where) + "</small></span><b>" + (info ? info.cost : "?") + "</b>" +
        (need ? (canOk ? '<button type="button" class="btn sm' + (okd ? " on" : "") + '" data-act="approve" data-id="' + esc(b.id) + '" aria-pressed="' + !!okd + '">' + (okd ? "Approved" : "Approve") + "</button>"
                       : '<span class="tag' + (okd ? " go" : "") + '">' + (okd ? "Approved" : "Needs JFACC") + "</span>") : "") +
        (canBuy ? '<button type="button" class="lnk" data-act="unbuy" data-id="' + esc(b.id) + '">Remove</button>' : "") + "</div>";
    }).join("") + "</div>";
    var asking = !canBuy && cfg.request && !locked();
    if (canBuy || asking) h += buyForm(sd, canBuy);
    var reqs = cfg.requests ? cfg.requests() || [] : [];
    if (reqs.length) {
      h += '<p class="sub">Requests from the staff</p>' + reqs.map(function (q) {
        var info = E.buyInfo(g, sd, q);
        return '<div class="brow"><span><b>' + esc(info ? info.name : q.item) + "</b> <small>" + esc((q.seat ? q.seat + ", " : "") + q.who) + (q.at ? ", " + esc(E.placeName(g, q.at)) : "") + "</small></span>" +
          (canBuy ? '<button type="button" class="btn sm" data-act="reqbuy" data-id="' + esc(q.id) + '">Add</button><button type="button" class="lnk" data-act="reqdrop" data-id="' + esc(q.id) + '">Dismiss</button>' : '<small>Waiting on A4/A7</small>') + "</div>";
      }).join("");
    }
    return h + "</section>";
  }
  function buyForm(sd, canBuy) {
    var g = st(), up = g.upgrades ? g.upgrades[sd] : {done: {}}, cat = E.catalog(g, sd).filter(function (c) { return !(c.item.indexOf("upg:") === 0 && up.done[c.item.slice(4)]); });
    var p = ui.buy = ui.buy || {item: "", at: "", unit: ""}, groups = {};
    if (p.item && !cat.some(function (c) { return c.item === p.item; })) p.item = "";
    cat.forEach(function (c) { (groups[c.group] = groups[c.group] || []).push(c); });
    var h = '<div class="buyform"><select data-act="bitem" aria-label="What to buy"><option value="">' + (canBuy ? "Add to the buy list..." : "Request a purchase...") + "</option>" + Object.keys(groups).map(function (gname) {
      return '<optgroup label="' + esc(gname) + '">' + groups[gname].map(function (c) {
        var extra = c.group === "Upgrades" ? " (" + (SEAT_NAME[c.seat] || c.seat).split(" /")[0] + ")" : "";
        return '<option value="' + c.item + '"' + (p.item === c.item ? " selected" : "") + ">" + esc(c.name + extra) + ", " + c.cost + (c.approve ? " · JFACC" : "") + "</option>"; }).join("") + "</optgroup>";
    }).join("") + "</select>";
    var kind = p.item.split(":")[0], k = p.item.split(":")[1], places = [];
    if (kind === "unit") places = Object.keys(g.bases).filter(function (q) { return g.bases[q].side === sd; }).map(function (q) { return {place: q, name: g.bases[q].name}; });
    if (kind === "bld") places = E.placesFor(g, sd, k);
    if (places.length) { if (!places.some(function (q) { return q.place === p.at; })) p.at = places[0].place;
      h += '<select data-act="bat" aria-label="Where">' + places.map(function (q) { return '<option value="' + q.place + '"' + (p.at === q.place ? " selected" : "") + ">" + esc(q.name) + "</option>"; }).join("") + "</select>"; }
    else if (kind === "bld") h += '<small class="warn">No place for it yet' + (B[k].where === "island" ? ": hold an island first." : ".") + "</small>";
    if (p.item === "item:surge") {
      var air = g.units.filter(function (u) { return u.alive && u.side === sd && U[u.type].kind === "air" && u.rest !== g.turn; });
      if (!air.some(function (u) { return u.id === p.unit; })) p.unit = air.length ? air[0].id : "";
      h += '<select data-act="bunit" aria-label="Which aircraft">' + air.map(function (u) { return '<option value="' + u.id + '"' + (p.unit === u.id ? " selected" : "") + ">" + esc(u.label) + "</option>"; }).join("") + "</select>";
    }
    var ready = p.item && (kind !== "bld" || places.length);
    h += '<button type="button" class="btn sm go" data-act="' + (canBuy ? "addbuy" : "askbuy") + '"' + (ready ? "" : " disabled") + ">" + (canBuy ? "Add" : "Request") + "</button></div>";
    if (p.item) { var tx = kind === "bld" ? B[k].text : kind === "upg" ? UPG[k].text : kind === "item" ? E.ITEMS[k].text : U[k] ? U[k].role + ", arrives at the end of the turn." : "";
      h += '<p class="note">' + esc(tx) + "</p>"; }
    return h;
  }
  function buyEntry() {
    var p = ui.buy || {}, kind = (p.item || "").split(":")[0], b = {id: newId(), item: p.item};
    if (kind === "unit" || kind === "bld") b.at = p.at;
    if (p.item === "item:surge") b.unit = p.unit;
    return b;
  }
  function unitList(sd) {
    var g = st(), h = '<section class="card"><h3>' + (cfg.listTitle || "Units") + "</h3>";
    E.SEATS.forEach(function (s) {
      if (s.id === "JFACC") return;
      var us = g.units.filter(function (u) { return u.alive && u.side === sd && (U[u.type].seat === s.id || (s.id === "DIRMOBFOR" && u.type === "garrison")); });
      if (!us.length) return;
      h += '<p class="seat">' + esc(s.name) + (cfg.seatNote ? cfg.seatNote(s.id) : "") + '</p><div class="ulist">' + us.map(function (u) {
        var o = (O() && O().units[u.id]) || {}, d = U[u.type], bits = [];
        if (o.to) bits.push("to " + sec(o.to)); if (o.escort && unit(o.escort)) bits.push("escorts " + unit(o.escort).label);
        if (o.strike) bits.push("strike " + sec([o.strike.x, o.strike.y])); if (o.salvo) bits.push("salvo " + sec([o.salvo.x, o.salvo.y]));
        if (o.drop) bits.push("garrison"); if (o.ace) bits.push("ACE strip"); if (o.fire) bits.push("DF-26 " + sec([o.fire.x, o.fire.y])); if (d.kind === "decoy") bits.push("looks like " + U[u.looks].short); if (d.sam) bits.push((o.mode || u.mode) === "silent" ? "silent" : "active");
        return '<button type="button" class="urow' + (ui.sel === u.id ? " on" : "") + (cfg.can(u) ? "" : " theirs") + '" data-sel="' + u.id + '"><span class="chip ' + sd + '">' + esc(d.short) + "</span><span>" + esc(u.label) +
          (u.x != null ? " <small>" + sec([u.x, u.y]) + "</small>" : "") + "</span><small>" + esc(bits.join(", ")) + "</small></button>";
      }).join("") + "</div>";
    });
    return h + "</section>";
  }

  function redraw() { drawMap(); drawPanel(); if (cfg.after) cfg.after(); }

  els.map.addEventListener("click", function (e) { var c = e.target.closest(".cell"); if (c) onCell(+c.dataset.x, +c.dataset.y); });
  els.panel.addEventListener("click", function (e) {
    var t = e.target.closest("[data-act],[data-sel]"); if (!t || t.tagName === "SELECT" || t.type === "checkbox" || t.disabled) return;
    if (t.dataset.sel) { ui.sel = t.dataset.sel; ui.pick = null; return redraw(); }
    var act = t.dataset.act, val = t.dataset.val, u = ui.sel ? unit(ui.sel) : null;
    var unitActs = ["hold", "loadout", "mode", "n", "clear-strike", "clear-salvo", "clear-fire", "clear"];
    if (unitActs.indexOf(act) >= 0 && mine(u)) {
      var o = ord(u.id);
      if (act === "hold") delete o.to;
      if (act === "loadout") { o.loadout = val; if (val === "aa") delete o.strike; }
      if (act === "mode") o.mode = val;
      if (act === "n") o.salvo.n = +val;
      if (act === "clear-strike") delete o.strike;
      if (act === "clear-salvo") delete o.salvo;
      if (act === "clear-fire") delete o.fire;
      if (act === "clear") delete O().units[u.id];
      changedUnit(u.id); return redraw();
    }
    if (act === "pick-strike" || act === "pick-salvo" || act === "pick-fire") { if (mine(u)) ui.pick = ui.pick === act.slice(5) ? null : act.slice(5); return redraw(); }
    if (act === "pick-decoy" && canTeam("decoys")) { ui.pick = ui.pick === "decoy" ? null : "decoy"; return redraw(); }
    if (act === "ddel" && canTeam("decoys")) { O().decoys.splice(+t.dataset.i, 1); changedTeam("decoys"); return redraw(); }
    if (act === "addbuy" && canTeam("buy")) { O().buy = (O().buy || []).concat([buyEntry()]); ui.buy = {item: "", at: "", unit: ""}; changedTeam("buy"); return redraw(); }
    if (act === "unbuy" && canTeam("buy")) { O().buy = (O().buy || []).filter(function (b) { return b.id !== t.dataset.id; }); changedTeam("buy"); return redraw(); }
    if (act === "approve" && canTeam("approve")) { var ap = O().approve = O().approve || {}; if (ap[t.dataset.id]) delete ap[t.dataset.id]; else ap[t.dataset.id] = true; changedTeam("approve"); return redraw(); }
    if (act === "askbuy" && cfg.request) { cfg.request(buyEntry()); ui.buy = {item: "", at: "", unit: ""}; return redraw(); }
    if ((act === "reqbuy" || act === "reqdrop") && canTeam("buy") && cfg.requestDone) {
      var q = (cfg.requests() || []).filter(function (r) { return r.id === t.dataset.id; })[0];
      if (q && act === "reqbuy") { var e2 = {id: newId(), item: q.item}; if (q.at) e2.at = q.at; if (q.unit) e2.unit = q.unit; O().buy = (O().buy || []).concat([e2]); changedTeam("buy"); }
      cfg.requestDone(t.dataset.id); return redraw();
    }
    if (act === "pick-sat" && canTeam("sat")) { ui.pick = ui.pick === "sat" ? null : "sat"; return redraw(); }
    if (act === "cyber" && canTeam("cyber")) { O().cyber = val ? {mode: val, sector: val === "jam" ? (O().cyber && O().cyber.sector) || "B2" : undefined} : null; changedTeam("cyber"); return redraw(); }
    if (act === "posture" && canTeam("posture")) { O().posture = O().posture || {}; O().posture[t.dataset.base] = val; changedTeam("posture"); return redraw(); }
    if (cfg.onPanel) cfg.onPanel(act, t);
  });
  els.panel.addEventListener("change", function (e) {
    var t = e.target, act = t.dataset.act, u = ui.sel ? unit(ui.sel) : null;
    if (act === "escort" && mine(u)) { var o = ord(u.id); if (t.value) { o.escort = t.value; delete o.to; } else delete o.escort; changedUnit(u.id); }
    else if (act === "drop" && mine(u)) { if (t.checked) ord(u.id).drop = true; else delete ord(u.id).drop; changedUnit(u.id); }
    else if (act === "ace" && mine(u)) { if (t.checked) ord(u.id).ace = true; else delete ord(u.id).ace; changedUnit(u.id); }
    else if (act === "dlooks" && canTeam("decoys")) { O().decoys[+t.dataset.i].looks = t.value; changedTeam("decoys"); }
    else if (act === "bitem") { ui.buy = {item: t.value, at: "", unit: ""}; }
    else if (act === "bat") { ui.buy.at = t.value; }
    else if (act === "bunit") { ui.buy.unit = t.value; }
    else if (act === "me" && canTeam("mainEffort")) { O().mainEffort = t.value || null; changedTeam("mainEffort"); }
    else if (act === "jamsec" && canTeam("cyber")) { O().cyber.sector = t.value; changedTeam("cyber"); }
    else if (act === "repair" && canTeam("repair")) { var r = O().repair = O().repair || [], i = r.indexOf(t.dataset.base); if (t.checked && i < 0) r.push(t.dataset.base); if (!t.checked && i >= 0) r.splice(i, 1); changedTeam("repair"); }
    else if (cfg.onPanel) { cfg.onPanel(act, t); return; }
    redraw();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && (ui.pick || ui.sel)) { if (ui.pick) ui.pick = null; else ui.sel = null; redraw(); } });

  ui.drawMap = drawMap; ui.drawPanel = drawPanel; ui.redraw = redraw;
  ui.highlight = function (at) { ui.hl = at; drawMap(); };
  return ui;
}

function legendHtml() {
  return '<span><span class="chip usa">F-22</span> USA</span><span><span class="chip china">J-20</span> China</span>' +
    '<span><span class="chip china ghost">J-20<i class="age">T2</i></span> Last seen (turn)</span><span><span class="chip usa parked">B-2</span> On the ramp</span>' +
    '<span><i class="lg fog"></i> Your side can\'t see it</span><span><i class="lg reach"></i> Can move here</span><span><i class="lg land"></i> Land</span><span><i class="lg island"></i> Island</span>' +
    '<span><i class="lg t-shallow"></i> Shallows: aircraft seen 1 closer</span><span><i class="lg t-hills"></i> High ground: +1 sight and SAM reach</span>' +
    '<span><i class="lg t-jungle"></i> Jungle: hidden, no landing</span><span><i class="lg t-beach"></i> Beach: airlift lands</span><span><i class="lg t-city"></i> City: firing here costs 2 points</span>' +
    '<span><span class="bld usa">DEP</span> Building</span><span><i class="lg storm"></i> Typhoon</span><span><i class="lg ship"></i> Shipping lane</span><span><i class="lg nostrike"></i> No-strike or GPS jamming</span>';
}

root.SFUI = {make: make, logHtml: logHtml, legendHtml: legendHtml, esc: esc, chip: chip, SEAT_NAME: SEAT_NAME, img: img, seatArt: seatArt, unitArt: unitArt, icon: icon, terrainSvg: terrainSvg, CELL: CELL};
})(window);
