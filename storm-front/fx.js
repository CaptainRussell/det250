/* Storm Front: effects and animations (week 7, Captain Russell, 13 Dec 2026: make every action easier to
   follow and more fun to watch, not just the moves between rounds).

   SFFX.play(mapEl, events, opts) -> Promise   plays a resolved turn on the map, one event at a time:
     moves glide with contrails, air-to-air tracers (Hunt fighters tagged), SAM launches (fly-by shots drawn where the
     aircraft passed), SEAD anti-radiation missiles that silence a SAM, bomb runs, missile arcs and intercepts,
     the odds and the roll on every shot, explosions and the points a kill is worth, fuel losses,
     bases hit, destroyed and new Outposts (22 Dec 2026),
     cratered and repaired runways, infantry by parachute, satellite passes,
     island points and inject cards. A bar across the top of the map reads the log line as it plays, with the
     side's color, an icon for the kind of event, a step counter, and the 2x and Skip buttons; each event first rings
     the cells where it happens, every roll shows HIT or MISS beside its target, and the day ends on a short summary
     card (playback clarity pass, Captain Russell, 21 Dec 2026).
     opts.state   the game state to read units from (whole game or E.stateFromView)
     opts.onStep(e) called as each event plays (to light up its log line); opts.done() at the end
   SFFX.hold()                    keeps the score still until the next playback ends
   SFFX.stop()                    ends a playback at once (Skip)
   SFFX.playing()                 true while a playback runs
   SFFX.banner(title, sub, kind)  a short banner across the top of the screen (kind: usa, china, go, gold)
   SFFX.stamp(text, side)         a stamp over the map (Orders committed)
   SFFX.score(el, vp, extra, sides) the score strip (only the sides given): counts up and floats the change; waits for a playback
   SFFX.supply(el, sup, sides)    the big supply box with a $ coin; waits for a playback
   SFFX.gameOver(game, vp)      the end of match banner with a burst in the winner's color
   Nothing here changes the game: it only draws. With reduced motion every call returns at once. */
(function (root) {
"use strict";
var E = root.SFEngine, U = E.UNITS, SC = E.SCENARIO, NAME = E.SIDE_NAME, OTHER = E.OTHER;
var C = 44, W = E.mapW() * C, H = E.mapH() * C, NS = "http://www.w3.org/2000/svg";
var ART = (root.SF_DATA && root.SF_DATA.ART) || {};
var BASE = (function () { var c = root.document && root.document.currentScript; return c && c.src ? c.src.replace(/fx\.js(\?.*)?$/, "art/") : "../art/"; })();

function calm() { return !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function mk(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
/* p is a cell [x, y], or {px: [x, y]} for a spot already in map units */
function mid(p) { if (p.px) return p.px; var m = E.hexMid(p[0], p[1]); return [m[0] * C, m[1] * C]; }
function same(a, b) { return a && b && a[0] === b[0] && a[1] === b[1]; }
var EASE = {
  out: function (t) { return 1 - Math.pow(1 - t, 3); },
  io: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  lin: function (t) { return t; },
  inq: function (t) { return t * t; },
  /* a steady speed with a short start and stop */
  fly: function (t) { var a = .12, v = 1 / (1 - a); return t < a ? v * t * t / (2 * a) : t > 1 - a ? 1 - v * (1 - t) * (1 - t) / (2 * a) : v * (t - a / 2); }
};

/* ---------- one run at a time ---------- */
var run = null;   /* {id, speed, skip, layer, cap, ctl, hidden, tokens, pending} */
var pendingScore = [], holding = false;
var idle = [];
var lived = [];
function flush() { holding = false; lived = []; var p = pendingScore; pendingScore = []; p.forEach(function (f) { f(); }); idle.forEach(function (f) { try { f(); } catch (e) {} }); }
/* Screens that keep something back during a playback (an island's new holder) redraw when it ends. */
function onIdle(f) { if (idle.indexOf(f) < 0) idle.push(f); }
function busy() { return !!run || holding; }
/* No spoilers at the end either (1 Jan 2027): the results arrive before the last day plays, so the match is over on a
   screen only once that playback has ended. Until then the page looks like any other day's; a replay later doesn't undo it. */
var endSeen = false, carding = false;   /* carding: the Day N done card is still up, so the result waits for it too */
function ended(over) { if (!over) endSeen = false; else if (!busy() && !carding) endSeen = true; return !!over && endSeen; }
/* What a new building or upgrade changes on the map waits for its own moment in the playback (Captain Russell,
   23 Dec 2026): a map registers {map, start, open}; start puts the day's new sight back under the fog, open(e) shows
   what event e added and returns {cells, origins, label, r} for the reveal, or null when e changes nothing on the map. An island
   changes hands the same way, on its "holds" line. */
var openers = [];
function onOpen(o) { openers.push(o); }
function openers_(map) { return openers.filter(function (o) { return o.map === map; }); }
function openUp(map, e) {
  var r = null; openers_(map).forEach(function (o) { r = o.open(e) || r; });
  return r && !calm() ? intelReveal(map, r.cells, r.origins, r) : Promise.resolve();
}
/* A Victory Points change counts on the score strip the moment its +VP shows on the map (Captain Russell, 20 Dec 2026:
   the total moves with the animation, not after it). The held score then has nothing left to count. */
function liveVp(side, d, e) {
  /* only while the score waits for this playback, and once per event: Back and Replay never count it again (22 Dec 2026) */
  if (!holding || (e && lived.indexOf(e) >= 0)) return;
  if (e) lived.push(e);
  [].forEach.call(document.querySelectorAll('.vpn[data-s="' + side + '"]'), function (n) {
    var sc = n.closest(".sc"), box = sc && sc.parentNode; if (!sc) return;
    var from = +n.textContent || 0, to = from + d;
    if (box && box._vp) box._vp[side] = to;
    var t0 = performance.now();
    (function f(now) { var k = Math.min(1, Math.max(0, now - t0) / 1000); n.textContent = Math.round(from + d * EASE.out(k)); if (k < 1) requestAnimationFrame(f); })(t0);
    sc.classList.remove("bump"); void sc.offsetWidth; sc.classList.add("bump"); setTimeout(function () { sc.classList.remove("bump"); }, 1800);
    var fl = document.createElement("i"); fl.className = "vpfloat"; fl.textContent = (d > 0 ? "+" : "") + d; sc.appendChild(fl);
    setTimeout(function () { fl.remove(); }, 2800);
  });
}
function countFloat(n, box, from, d) {
  var t0 = performance.now();
  (function f(now) { var k = Math.min(1, Math.max(0, now - t0) / 1400); n.textContent = Math.round(from + d * EASE.out(k)); if (k < 1) requestAnimationFrame(f); })(t0);
  box.classList.remove("bump"); void box.offsetWidth; box.classList.add("bump"); setTimeout(function () { box.classList.remove("bump"); }, 1800);
  var fl = document.createElement("i"); fl.className = "vpfloat numfloat"; fl.textContent = (d > 0 ? "+" : "") + d; box.appendChild(fl);
  setTimeout(function () { fl.remove(); }, 2800);
}
/* XP coming in fills the bar one segment at a time while the research box glows and the gain floats off it; a full bar
   flashes, adds its research point and starts over (Captain Russell, 25 Dec 2026: like Victory Points and supply). */
function fillXp(box, from, d) {
  var bar = box.querySelector(".xpb"), num = box.querySelector(".rpn"), max = E.XP.bar; if (!bar || !num) return;
  var seg = bar.querySelectorAll(".xps i"), txt = bar.querySelector("b"), x = from.xp, rp = from.rp, left = d;
  var show = function () { [].forEach.call(seg, function (n, i) { n.classList.toggle("on", i < x); if (i >= x) n.classList.remove("fill"); }); txt.textContent = x + "/" + max + " XP"; num.textContent = rp; };
  var glow = function () { box.classList.remove("bump"); void box.offsetWidth; box.classList.add("bump"); setTimeout(function () { box.classList.remove("bump"); }, 1800); };
  var rise = function (t, cls) { var fl = document.createElement("i"); fl.className = "vpfloat numfloat" + cls; fl.textContent = t; box.appendChild(fl); setTimeout(function () { fl.remove(); }, 2800); };
  show(); glow(); rise("+" + d + " XP", "");
  (function step() {
    if (!box.isConnected) return;   /* the box was drawn again with the final numbers */
    if (x >= max) {
      bar.classList.add("full");
      return setTimeout(function () { bar.classList.remove("full"); x = 0; rp++; show(); glow(); rise("+1", " rpup"); setTimeout(step, 250); }, 450);
    }
    if (!left) return;
    left--; x++; show(); seg[x - 1].classList.add("fill"); setTimeout(step, 130);
  })();
}
/* Call before drawing a just-resolved day, so the score waits for its playback. */
function hold() { if (!calm()) holding = true; }
function wait(ms) { return new Promise(function (res) { if (!run || run.skip || run.ff) return res(); setTimeout(res, ms / run.speed); }); }
function tween(ms, fn, ease) {
  return new Promise(function (res) {
    var r = run; if (!r || r.skip || r.ff) { fn(1, 1); return res(); }
    var t0 = performance.now(), ez = ease || EASE.out;
    (function f(now) {
      var t = r.skip ? 1 : Math.max(0, Math.min(1, (now - t0) / (ms / r.speed)));
      fn(ez(t), t);
      if (t < 1) requestAnimationFrame(f); else res();
    })(t0);
  });
}
function fade(node, ms, delay) {
  return wait(delay || 0).then(function () { return tween(ms || 400, function (k) { node.setAttribute("opacity", String(1 - k)); }); })
    .then(function () { if (node.parentNode) node.parentNode.removeChild(node); });
}

/* The layer: an svg over the map (same coordinates as the map's own overlay), a caption bar under it
   and the Skip / speed controls. It sits beside the map, so a redraw of the map never wipes it. */
function layerFor(map) {
  var host = map.parentNode, svg = host.querySelector(":scope > svg.fxl");
  if (!svg) {
    svg = mk("svg", {"class": "fxl", viewBox: "0 0 " + W + " " + H, "aria-hidden": "true"});
    host.appendChild(svg);
  }
  svg.style.left = map.offsetLeft + "px"; svg.style.top = map.offsetTop + "px";
  svg.style.width = map.offsetWidth + "px"; svg.style.height = map.offsetHeight + "px";
  return svg;
}
function hideStyle() {
  var s = document.getElementById("fx-hide");
  if (!s) { s = document.createElement("style"); s.id = "fx-hide"; document.head.appendChild(s); }
  return s;
}
function setHidden(ids, all) {
  /* all: an enemy on the move also hides its last known marker until it is out of sight */
  var css = function (id, end) { return '.map .chip[data-u="' + String(id).replace(/"/g, "") + '"]' + end; };
  var list = ids.map(function (id) { return css(id, ":not(.ghost)"); }).concat((all || []).map(function (id) { return css(id, ""); }));
  hideStyle().textContent = list.length ? list.join(",") + "{visibility:hidden}" : "";
  hidNow = ids; restack();
}
/* a stack's +N counts only what is there so far: a unit still on its way isn't in it yet (26 Dec 2026) */
var hidNow = [];
function restack() {
  document.querySelectorAll(".map .more[data-us]").forEach(function (m) {
    var ids = m.dataset.us.split(" "), n = ids.slice(1).filter(function (id) { return hidNow.indexOf(id) < 0; }).length;
    m.textContent = "+" + n; m.style.visibility = n ? "" : "hidden";
  });
}
/* A SAM silenced by an anti-radiation missile stays greyed out on the map for the rest of the playback (21 Dec 2026). */
function setDim(ids) {
  var s = document.getElementById("fx-dim");
  if (!s) { s = document.createElement("style"); s.id = "fx-dim"; document.head.appendChild(s); }
  s.textContent = ids.length ? ids.map(function (id) { return '.map .chip[data-u="' + String(id).replace(/"/g, "") + '"]:not(.ghost)'; }).join(",") + "{opacity:.45;filter:grayscale(1)}" : "";
}

/* ---------- drawing pieces ---------- */
function token(layer, info, at) {
  var g = mk("g", {"class": "tok " + info.side}, layer), p = mid(at);
  var shp = root.SFShape && SFShape.known(info.type) ? info.type : null, air = info.kind === "air";
  var sg = mk("g", {transform: air ? "translate(-17 -20) scale(.34)" : "translate(-13 -17) scale(.26)"}, g);
  /* an aircraft points the way it flies (Captain Russell, 23 Dec 2026), and faces the enemy until it moves */
  g._head = function (h) { g._h = h || 0; sg.innerHTML = root.SFShape ? SFShape.art(shp || (air ? "f35" : info.type === "garrison" ? "garrison" : "patriot"), air && h != null ? h : 0) : ""; };
  g._head(root.SFUI && SFUI.faceAngle ? SFUI.faceAngle(info.side) : 0);
  mk("rect", {x: -14, y: 9, width: 28, height: 9, rx: info.side === "china" ? 0 : 4.5}, g);   /* shape as well as colour */
  var tx = mk("text", {x: 0, y: 16, "text-anchor": "middle"}, g); tx.textContent = (info.tag || "").slice(0, 5);
  g.setAttribute("transform", "translate(" + p[0] + " " + p[1] + ")");
  return g;
}
/* the cells a straight flight passes over: [[share of the way, [x, y]], ...] */
function cellsOn(from, to) {
  var a = mid(from), b = mid(to), out = [], N = 40, S = E.SCENARIO;
  for (var i = 0; i <= N; i++) {
    var x = a[0] + (b[0] - a[0]) * i / N, y = a[1] + (b[1] - a[1]) * i / N, best = null, bd = 1e9;
    for (var cy = 0; cy < S.h; cy++) for (var cx = 0; cx < S.w; cx++) { var m = mid([cx, cy]), d = Math.hypot(m[0] - x, m[1] - y); if (d < bd) { bd = d; best = [cx, cy]; } }
    if (!out.length || !same(out[out.length - 1][1], best)) out.push([i / N, best]);
  }
  return out;
}
/* over(cell) is called as the token enters each cell on its way. path: the cells a ground unit or boat goes through, one by one.
   steps: the same for a unit that flies straight past them; bare: no trail behind it */
function moveTok(g, from, to, ms, over, path, steps, bare) {
  var pts = (path && path.length > 1 ? path : [from, to]).map(mid), legs = pts.length - 1, layer = g.parentNode, h = root.SFUI && SFUI.headAngle ? SFUI.headAngle(from, to) : null;
  if (h != null && g._head) g._head(h);
  var trail = mk("polyline", {"class": "trail " + (g.getAttribute("class") || "").split(" ")[1], points: pts[0].join()}, layer);
  layer.insertBefore(trail, g); if (bare) trail.style.display = "none";
  if (steps) path = steps;
  var way = !over ? [] : path && path.length > 1 ? path.map(function (c, i) { return [i ? (i - .5) / (path.length - 1) : 0, c]; }) : cellsOn(from, to), at = 0;
  return tween(ms, function (k) {
    if (over) { var was = at; while (at + 1 < way.length && way[at + 1][0] <= k + 1e-6) at++; if (at !== was) over(way[at][1]); }
    var i = Math.min(legs - 1, Math.floor(k * legs)), f = k * legs - i, a = pts[i], b = pts[i + 1];
    var x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
    g.setAttribute("transform", "translate(" + x + " " + y + ")");
    trail.setAttribute("points", pts.slice(0, i + 1).concat([[x, y]]).join(" "));
  }, EASE.fly).then(function () { fade(trail, 500); });
}
/* Every unit leaves together and travels at its own speed (Captain Russell, 26 Dec 2026): a full day's move takes DAY ms
   whatever the unit, so a jet that can move 5 cells covers each one five times as fast as an infantry unit that moves 1, and a
   fast unit on a short hop is there first. An enemy that comes out of the fog partway (e.late steps into its move) shows
   up when it gets there. */
var DAY = 3600;
function pace(info, e) {
  var n = e.way && e.way.length > 1 ? e.way.length - 1 : E.dist(e.from[0], e.from[1], e.at[0], e.at[1]);
  var per = DAY / Math.max((U[info.type] || {}).move || 4, n + (e.late || 0));
  return {wait: per * (e.late || 0), ms: Math.max(300, per * n)};
}
/* Turning to a target (Captain Russell, 24 Dec 2026: an aircraft that shoots or refuels turns toward its target first).
   The way from one point to another in degrees from straight up, and the short way round to it. */
function degTo(p, q) { return Math.atan2(q[0] - p[0], -(q[1] - p[1])) * 180 / Math.PI; }
function shortWay(d) { d %= 360; return d > 180 ? d - 360 : d < -180 ? d + 360 : d; }
/* A projectile along a curve: lift > 0 arcs it (missiles), a short trail follows the head. */
function shoot(layer, from, to, cls, ms, lift) {
  var a = mid(from), b = mid(to), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
  var cx = (a[0] + b[0]) / 2 - dy / len * (lift || 0), cy = (a[1] + b[1]) / 2 + dx / len * (lift || 0) - (lift || 0) * .6;
  var d = "M" + a[0] + " " + a[1] + "Q" + cx + " " + cy + " " + b[0] + " " + b[1];
  var path = mk("path", {"class": "shot " + cls, d: d, fill: "none"}, layer), L = path.getTotalLength(), head = mk("circle", {"class": "head " + cls, r: 3.2}, layer);
  path.setAttribute("stroke-dasharray", L + " " + L); path.setAttribute("stroke-dashoffset", L);
  return tween(ms, function (k) {
    path.setAttribute("stroke-dashoffset", String(L * (1 - k)));
    var p = path.getPointAtLength(L * k); head.setAttribute("cx", p.x); head.setAttribute("cy", p.y);
  }, EASE.inq).then(function () { head.remove(); fade(path, 450); });
}
/* Air refueling (Captain Russell, 20 Dec 2026: make it clear): the tanker lights up, a boom reaches out to the
   receiver, fuel pulses down it, and the receiver fills with a gauge and REFUELED. */
function refuel(layer, from, to, side) {
  if (!from || !to) return Promise.resolve();
  cue("refuel", to, real(1280));
  var a = mid(from), b = mid(to), same = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 2;
  if (same) b = [a[0] + 14, a[1] + 10];
  var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
  var cx = (a[0] + b[0]) / 2 - dy / len * 8, cy = (a[1] + b[1]) / 2 + dx / len * 8;
  var g = mk("g", {"class": "refuel " + (side || "")}, layer);
  var halo = mk("circle", {"class": "rf-tk", cx: a[0], cy: a[1], r: 6}, g);
  var hose = mk("path", {"class": "rf-hose", d: "M" + a[0] + " " + a[1] + "Q" + cx + " " + cy + " " + b[0] + " " + b[1], fill: "none"}, g);
  var L = hose.getTotalLength(); hose.setAttribute("stroke-dasharray", L + " " + L); hose.setAttribute("stroke-dashoffset", L);
  var tl = mk("text", {"class": "fltxt rf-lab", x: Math.max(20, Math.min(W - 20, a[0])), y: Math.max(a[1] - 12, clearTop() + 12), "text-anchor": "middle"}, g); tl.textContent = "TANKER";
  var drops = [0, 1, 2, 3].map(function () { return mk("circle", {"class": "rf-drop", r: 2.6, cx: a[0], cy: a[1], opacity: 0}, g); });
  /* a small fuel gauge beside the receiver that fills (on its left at the map's right edge, clarity pass 21 Dec 2026) */
  var gx = b[0] + 15 > W ? b[0] - 15 : b[0] + 10, gy = Math.max(b[1] - 9, clearTop() + 2);
  mk("rect", {"class": "rf-gauge", x: gx, y: gy, width: 5, height: 18, rx: 1.5}, g);
  var fill = mk("rect", {"class": "rf-fill", x: gx + 1, y: gy + 17, width: 3, height: 0}, g);
  return tween(380, function (k) { hose.setAttribute("stroke-dashoffset", String(L * (1 - k))); halo.setAttribute("r", String(6 + 6 * k)); }, EASE.out)
    .then(function () {
      return tween(900, function (k) {
        drops.forEach(function (d, i) { var t = (k * 1.6 - i * .2); if (t < 0 || t > 1) { d.setAttribute("opacity", 0); return; }
          var p = hose.getPointAtLength(L * t); d.setAttribute("cx", p.x); d.setAttribute("cy", p.y); d.setAttribute("opacity", 1); });
        var h = 16 * Math.min(1, k * 1.1); fill.setAttribute("y", String(gy + 17 - h)); fill.setAttribute("height", String(h));
      }, EASE.lin);
    })
    .then(function () { drops.forEach(function (d) { d.remove(); }); return Promise.all([ring(layer, to, "rf", 18, 500), floatText(layer, to, "REFUELED", "rf", 900)]); })
    .then(function () { fade(g, 300); });
}
/* a sound where something happens on the map (sound.js); none while a day races to a later step */
function cue(name, at, ms) { if (root.SFSound && !(run && (run.ff || run.skip))) SFSound.play(name, {x: at ? mid(at)[0] / W : .5, k: run ? run.speed * 2 : 1, d: ms}); }
/* how long a tween of ms takes at this playback's speed */
function real(ms) { return ms / (run ? run.speed : 1); }
function burst(layer, at, big, cls) {
  cue(cls === "fizz" ? "miss" : big ? "bigboom" : "boom", at);
  var p = mid(at), g = mk("g", {"class": "burst " + (cls || "")}, layer), n = big ? 9 : 5;
  var flash = mk("circle", {"class": "flash", cx: p[0], cy: p[1], r: 2}, g);
  var ring = mk("circle", {"class": "ring", cx: p[0], cy: p[1], r: 2}, g);
  var bits = [];
  for (var i = 0; i < n; i++) { var ang = i / n * Math.PI * 2 + .3; bits.push([ang, mk("line", {"class": "bit", x1: p[0], y1: p[1], x2: p[0], y2: p[1]}, g)]); }
  var R = big ? 30 : 16;
  return tween(big ? 650 : 450, function (k) {
    flash.setAttribute("r", String(R * .7 * Math.sin(Math.min(1, k * 1.6) * Math.PI) + 1));
    ring.setAttribute("r", String(R * k)); ring.setAttribute("opacity", String(1 - k));
    bits.forEach(function (b) { var r1 = R * .3 * k, r2 = R * 1.1 * k;
      b[1].setAttribute("x1", p[0] + Math.cos(b[0]) * r1); b[1].setAttribute("y1", p[1] + Math.sin(b[0]) * r1);
      b[1].setAttribute("x2", p[0] + Math.cos(b[0]) * r2); b[1].setAttribute("y2", p[1] + Math.sin(b[0]) * r2); b[1].setAttribute("opacity", String(1 - k)); });
  }).then(function () { fade(g, 250); });
}
/* Out of fuel (Captain Russell, 24 Dec 2026): the aircraft circles down over its own cell, shrinking slowly as it loses
   height and pointing along its turn, with smoke behind it and its shadow closing in, until it hits the ground or the sea. */
function spiralDown(layer, g, at) {
  var p = mid(at), h0 = g._h || 0, turns = 3, R = 15, last = -1;
  var sh = mk("ellipse", {"class": "fallsh", cx: p[0], cy: p[1] + 4, rx: 15, ry: 6, opacity: "0"}, layer); layer.insertBefore(sh, g);
  g.querySelectorAll("rect,text").forEach(function (n) { n.style.transition = "opacity .4s"; n.style.opacity = "0"; });
  cue("fall", at, real(1700));
  return tween(1700, function (k) {
    var a = turns * 2 * Math.PI * (k + k * k) / 2, r = R * Math.min(1, k * 6) * (1 - k), x = p[0] + Math.sin(a) * r, y = p[1] + (1 - Math.cos(a)) * r * .6 + 2 * k;   /* below its own label */
    if (g._head) g._head(h0 + a * 180 / Math.PI + 20 * k);
    g.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + (1 - .78 * k).toFixed(3) + ")");
    sh.setAttribute("opacity", String(.15 + .45 * k)); sh.setAttribute("rx", String(15 - 10 * k)); sh.setAttribute("ry", String(6 - 4 * k));
    var n = Math.floor(k * 22);
    if (n > last && k < .97 && run && !run.skip && !run.ff) { last = n; smoke(layer, g, x, y, 2 + 2.4 * (1 - k)); }
  }, EASE.lin).then(function () { sh.remove(); });
}
function smoke(layer, before, x, y, r) {
  var c = mk("circle", {"class": "fallsmoke", cx: x, cy: y, r: r}, layer); if (before && before.parentNode === layer) layer.insertBefore(c, before);
  tween(600, function (k) { c.setAttribute("r", String(r + 5 * k)); c.setAttribute("opacity", String(.6 * (1 - k))); }).then(function () { c.remove(); });
}
/* the end of the fall: a splash on water, an explosion and rising smoke on land */
function crash(layer, at, st) {
  var land = !root.SFUI || !SFUI.isLand || SFUI.isLand(st, at[0], at[1]), p = mid(at);
  if (land) { [0, 1, 2].forEach(function (i) { wait(120 + i * 110).then(function () { smoke(layer, null, p[0] + (i - 1) * 5, p[1] - 4 - i * 4, 5); }); }); return burst(layer, at, true, "ground"); }
  cue("splash", at);
  var g = mk("g", {"class": "splash"}, layer), drops = [], rings = [];
  for (var i = 0; i < 9; i++) drops.push({a: -Math.PI * (.12 + .76 * i / 8), v: 20 + (i % 3) * 8, c: mk("circle", {"class": "drop", cx: p[0], cy: p[1], r: 2.2}, g)});
  for (i = 0; i < 3; i++) rings.push(mk("ellipse", {"class": "wave", cx: p[0], cy: p[1] + 2, rx: 0, ry: 0}, g));
  return tween(900, function (k) {
    drops.forEach(function (d) { d.c.setAttribute("cx", String(p[0] + Math.cos(d.a) * d.v * k)); d.c.setAttribute("cy", String(p[1] + Math.sin(d.a) * d.v * 1.7 * k + 44 * k * k)); d.c.setAttribute("opacity", String(1 - k)); });
    rings.forEach(function (w, j) { var q = Math.max(0, Math.min(1, (k - j * .16) / .68)); w.setAttribute("rx", String(26 * q)); w.setAttribute("ry", String(12 * q)); w.setAttribute("opacity", String(q ? 1 - q : 0)); });
  }, EASE.lin).then(function () { g.remove(); });
}
function puff(layer, at) {
  cue("miss", at);
  var p = mid(at), c = mk("circle", {"class": "puff", cx: p[0] + 6, cy: p[1] - 4, r: 3}, layer);
  return tween(450, function (k) { c.setAttribute("r", String(3 + 9 * k)); c.setAttribute("opacity", String(.8 * (1 - k))); }).then(function () { c.remove(); });
}
function ring(layer, at, cls, R, ms) {
  var p = mid(at), c = mk("circle", {"class": "ringfx " + (cls || ""), cx: p[0], cy: p[1], r: 4}, layer);
  return tween(ms || 700, function (k) { c.setAttribute("r", String(4 + (R || 26) * k)); c.setAttribute("opacity", String(1 - k)); }).then(function () { c.remove(); });
}
/* A word that floats up off a cell. Playback clarity pass (21 Dec 2026): at least 15 px on screen whatever the map's
   size, kept clear of the caption bar at the top and inside the left and right edges of the map. */
function floatText(layer, at, text, cls, ms, vpBy) {
  var p = mid(at), k = (run && run.k) || 1, rise = 24 * Math.max(1, k), top = clearTop() + 15 * k + rise;
  var y0 = Math.max(p[1] - 10, top);
  var t = mk("text", {"class": "fltxt " + (cls || ""), x: p[0], y: y0, "text-anchor": "middle"}, layer);
  /* a score floats as its number with the Victory Points mark beside it (Captain Russell, 22 Dec 2026) */
  var vm = /^([+\-]?\d+) VP$/.exec(text), ic = null;
  t.textContent = vm ? vm[1] : text;
  if (run && run.k) t.style.fontSize = Math.max(15, 16 * k).toFixed(1) + "px";
  var w = 0; try { w = t.getComputedTextLength(); } catch (e) {}
  var x = w ? Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, p[0])) : p[0], f = Math.max(15, 16 * k);
  if (w) t.setAttribute("x", String(x));
  if (vm && w) {
    ic = mk("svg", {"class": "vpfx " + (vpBy || (/usa|china/.test(cls) ? cls : "")), viewBox: "0 0 24 24", width: 1.2 * f, height: 1.2 * f, x: x + w / 2 + 6 * k}, layer);
    ic.innerHTML = (root.SFUI && root.SFUI.VP_PATHS) || "";
  }
  var icy = function (y) { if (ic) ic.setAttribute("y", String(y - .95 * f)); };
  /* a word that would rise through an island's name starts below the name instead (or above it at the map's foot) */
  var nm = w ? hitRect(x - w / 2, y0 - rise - .8 * f, x + w / 2, y0 + .25 * f, nameUnits()) : null;
  if (nm) {
    var dn = nm.b + .8 * f + 2 * k + rise;
    y0 = dn + .25 * f < H - 4 && !hitRect(x - w / 2, dn - .8 * f, x + w / 2, dn + .25 * f, cornerUnits()) ? dn : Math.max(top, nm.t - .25 * f - 4 * k);
  }
  /* a word that would start under the Map key or Drop pin starts just above it instead */
  var ob = w ? hitRect(x - w / 2, y0 - .8 * f, x + w / 2, y0 + .25 * f, cornerUnits()) : null;
  if (ob) y0 = ob.t - .25 * f - 4 * k;
  t.setAttribute("y", String(y0)); icy(y0);
  return tween(ms || 1100, function (q) { var o = String(q < .7 ? 1 : (1 - q) / .3); t.setAttribute("y", String(y0 - rise * q)); t.setAttribute("opacity", o); icy(y0 - rise * q); if (ic) ic.setAttribute("opacity", o); }, EASE.lin).then(function () { t.remove(); if (ic) ic.remove(); });
}
/* The bottom of the caption bar in map units (0 when no playback runs). */
function clearTop() { return (run && run.padTop) || 0; }
/* The buttons over the map's corners (Map key, Drop pin): words and the odds tag keep clear of them (clarity pass,
   21 Dec 2026). Rects are in the map frame's own pixels, {l, t, r, b}. */
function cornerRects(host, map) {
  var hr = host.getBoundingClientRect(), ml = map.offsetLeft, mt = map.offsetTop, mr = ml + map.offsetWidth, mb = mt + map.offsetHeight, out = [];
  [].forEach.call(host.querySelectorAll(".mapkey > summary, .pinbtn, .mapbtns"), function (el) {
    if (el.closest(".fxcap")) return;
    var r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
    var o = {l: r.left - hr.left - host.clientLeft + host.scrollLeft, t: r.top - hr.top - host.clientTop + host.scrollTop};
    o.r = o.l + r.width; o.b = o.t + r.height;
    if (o.r > ml && o.l < mr && o.b > mt && o.t < mb) out.push(o);
  });
  return out;
}
function hitRect(l, t, r, b, list) { return (list || []).filter(function (o) { return r > o.l - 4 && l < o.r + 4 && b > o.t - 4 && t < o.b + 4; })[0] || null; }
/* the same rects in map units, for the words drawn in the svg */
function toUnits(list) {
  if (!run || !list || !run.map) return [];
  var k = run.k || 1, ml = run.map.offsetLeft, mt = run.map.offsetTop;
  return list.map(function (o) { return {l: (o.l - ml) * k, t: (o.t - mt) * k, r: (o.r - ml) * k, b: (o.b - mt) * k}; });
}
function cornerUnits() { return toUnits(run && run.corners); }
/* The island names on the map (read as the word is drawn, since the map may redraw during a playback). */
function nameUnits() {
  if (!run || !run.map) return [];
  var map = run.map, mr = map.getBoundingClientRect(), out = [];
  [].forEach.call(map.querySelectorAll(".iname"), function (el) {
    var r = el.getBoundingClientRect(); if (!r.width) return;
    out.push({l: r.left - mr.left + map.offsetLeft, t: r.top - mr.top + map.offsetTop, r: r.right - mr.left + map.offsetLeft, b: r.bottom - mr.top + map.offsetTop});
  });
  return toUnits(out);
}
/* The odds and the roll: "62% to hit" then the d100 spins and lands, HIT or MISS. Every number comes
   from the event the engine logged, so the picture always matches the log. */
/* Playback clarity pass (Captain Russell, 21 Dec 2026): the tag is a readable pill beside the target cell (right of
   it, or left near the right edge), never under the caption bar: a ROLL badge while the d100 spins, then a green HIT
   or a grey MISS, with the target and the roll. High rolls win (Captain Russell, 25 Dec 2026): a 10% shot reads
   Target: 91+. The number spins fast, slows down and settles, and only then does the hit or miss show: land() plays
   the explosion or the puff and finishes the caption, so nothing gives the roll away early. */
function dice(layer, at, pct, roll, hit, land) {
  if (pct == null || roll == null || !run || !run.map) return Promise.resolve(land && land());
  var r = run, map = r.map, m = mid(at), k = r.k || 1, half = C / 2 / k + 6;
  var cx = map.offsetLeft + m[0] / k, cy = map.offsetTop + m[1] / k;
  var d = document.createElement("div"); d.className = "fxodds"; d.setAttribute("aria-hidden", "true");
  d.innerHTML = '<b class="ob">Roll</b><span class="op">Target: ' + E.rollFor(pct) + '+</span><span class="or"><i>' + esc(roll) + "</i></span>";
  r.host.appendChild(d);
  var w = d.offsetWidth, h = d.offsetHeight, vis = r.vis || [map.offsetLeft, map.offsetLeft + map.offsetWidth];
  var x = cx + half;
  if (x + w > vis[1] - 4) x = cx - half - w;
  x = Math.max(vis[0] + 4, Math.min(vis[1] - w - 4, x));
  var y = Math.max(map.offsetTop + r.padTop / k + 4, Math.min(map.offsetTop + map.offsetHeight - h - 4, cy - h / 2));
  /* clear of the Map key and Drop pin: the other side of the cell first, else just above the button */
  var ob = hitRect(x, y, x + w, y + h, r.corners);
  if (ob) {
    var x2 = x > cx ? Math.max(vis[0] + 4, cx - half - w) : Math.min(vis[1] - w - 4, cx + half);
    if (!hitRect(x2, y, x2 + w, y + h, r.corners)) x = x2; else y = Math.max(map.offsetTop + r.padTop / k + 4, ob.t - h - 6);
  }
  d.style.left = x + "px"; d.style.top = y + "px";
  var ri = d.querySelector(".or i"), ob = d.querySelector(".ob"), last = -1;
  ri.textContent = "";
  return tween(900, function (q, t) {
    /* 26 numbers, each on screen a little longer than the one before */
    var n = Math.floor((1 - Math.pow(1 - t, 2.4)) * 26);
    if (n !== last) { last = n; cue("count", at); ri.textContent = 1 + Math.floor(Math.random() * 100); }
  }, EASE.lin).then(function () {
    ri.textContent = roll; ob.textContent = hit ? "Hit" : "Miss";
    d.classList.add("done", hit ? "hit" : "miss");
    return Promise.all([wait(750), land && land()]);
  }).then(function () { return tween(350, function (q) { d.style.opacity = String(1 - q); }); })
    .then(function () { d.remove(); });
}
/* A hit shows on the unit the moment it lands (Captain Russell, 27 Dec 2026): the damaged mark pops onto its token, or
   onto its picture on the map, which the next redraw then keeps. A unit one hit destroys never wears it. */
function crackTok(g) {
  if (!g || g.querySelector(".crkb") || !root.SFUI) return;
  var b = mk("g", {"class": "crkb", transform: "translate(-17 3)"}, g), sv = mk("svg", {viewBox: "0 0 24 24", x: -9, y: -9, width: 18, height: 18, "class": "crk pop"}, b);
  sv.innerHTML = SFUI.CRACK_G;
}
function crackIn(el) { if (el && root.SFUI && !el.querySelector(".crk")) { el.insertAdjacentHTML("beforeend", SFUI.CRACK); el.lastElementChild.classList.add("pop"); } }
var WOUND = {shot: 1, sam: 1, strike: 1, salvo: 1, ground: 1};
function crack(e) {
  var id = WOUND[e.k] && e.target; if (!id || !run || !run.st) return;
  /* on a seat's screen an enemy isn't in the side's own units, and one lost that day isn't in its view at all */
  var u = E.unitById(run.st, id) || openers_(run.map).map(function (o) { return o.unit && o.unit(id); }).filter(Boolean)[0] || (run.tokens[id] || {}).info; if (!u || !((U[u.type] || {}).hp > 1)) return;
  if (run.tokens[id]) return crackTok(run.tokens[id].g);
  crackIn(run.map.querySelector('.chip[data-u="' + String(id).replace(/"/g, "") + '"]:not(.ghost)'));
}
/* one attack's roll, then its explosion or puff and the end of the caption */
function rollOut(layer, at, e, big, kind) {
  return dice(layer, at, e.pct, e.roll, e.hit, function () { captionEnd(e); if (e.hit) crack(e); return e.hit ? burst(layer, at, big, kind) : puff(layer, at); });
}
/* a SAM's missile, or the pair a Rapid Deployment one fires: both fly side by side, then each shows its own roll */
function samShot(layer, from, at, e, ms, lift) {
  if (!e.roll2) return shoot(layer, from, at, "sam " + e.side, ms, lift);
  return Promise.all([shoot(layer, from, at, "sam " + e.side, ms, lift), wait(110).then(function () { return shoot(layer, from, at, "sam " + e.side, ms, -lift); })]);
}
function samDice(layer, at, e, kind) {
  var first = e.roll2 ? e.hit1 : e.hit;
  function one(roll, hit, end) { return dice(layer, at, e.pct, roll, hit, function () { if (end) captionEnd(e); if (hit) crack(e); return hit ? burst(layer, at, false, kind) : puff(layer, at); }); }
  return one(e.roll, first, !e.roll2).then(function () { return e.roll2 ? one(e.roll2, e.hit2, true) : null; });
}
function box(layer, area, cls, ms, sweep) {
  var g = mk("g", {"class": "boxfx " + cls}, layer), d = "", x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  E.zoneCells(area, 4).forEach(function (c) {
    var pts = E.hexPts(c[0], c[1]);
    pts.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    d += "M" + pts.map(function (q) { return (q[0] * C).toFixed(1) + " " + (q[1] * C).toFixed(1); }).join("L") + "Z";
  });
  mk("path", {d: d}, g);
  var x = x0 * C, y = y0 * C, bw = (x1 - x0) * C, bh = (y1 - y0) * C;
  var line = sweep ? mk("line", {x1: x, y1: y, x2: x + bw, y2: y}, g) : null;
  return tween(ms || 900, function (k, raw) {
    if (line) { var yy = y + bh * raw; line.setAttribute("y1", yy); line.setAttribute("y2", yy); }
    else g.setAttribute("opacity", String(raw < .9 ? (Math.floor(raw * 14) % 2 ? .35 : 1) : 1 - (raw - .9) * 10));
  }, EASE.lin).then(function () { return fade(g, 300); });
}
function chute(layer, at) {
  cue("chute", at, real(800));
  var p = mid(at), g = mk("g", {"class": "chute"}, layer);
  mk("path", {d: "M-11 0Q0 -14 11 0Z"}, g);
  mk("path", {"class": "cord", d: "M-11 0L0 13M11 0L0 13M0 -1L0 13", fill: "none"}, g);
  mk("rect", {x: -4, y: 12, width: 8, height: 7, rx: 1.5}, g);
  return tween(800, function (k) { g.setAttribute("transform", "translate(" + (p[0] + Math.sin(k * 6) * 3) + " " + (p[1] - 40 + 36 * k) + ")"); }, EASE.out)
    .then(function () { return fade(g, 300); }).then(function () { return ring(layer, at, "go", 18, 450); });
}
/* SEAD (21 Dec 2026, gameplay review): a small radar-off badge that stays on a silenced SAM until the playback ends.
   Drawn in grey and white, not red. */
function silencedBadge(layer, at) {
  var p = mid(at), g = mk("g", {transform: "translate(" + (p[0] + 14) + " " + (p[1] + 12) + ")", opacity: "0"}, layer);
  mk("circle", {r: 8.5, fill: "rgba(15,23,42,.92)", stroke: "#e5e7eb", "stroke-width": 1.6}, g);
  mk("path", {d: "M-4 2A4.5 4.5 0 0 1 4 2M-2 2A2 2 0 0 1 2 2", fill: "none", stroke: "#e5e7eb", "stroke-width": 1.3, "stroke-linecap": "round"}, g);
  mk("path", {d: "M-5.5 -5.5L5.5 5.5", stroke: "#e5e7eb", "stroke-width": 1.8, "stroke-linecap": "round"}, g);
  return tween(300, function (k) { g.setAttribute("opacity", String(k)); });
}
/* A ghost of an aircraft where a SAM engaged it on its way past (Run the gauntlet): the real token has already
   flown on to where it ended the day, so the shot is drawn at the cell of its path. */
function ghostAt(layer, st, id, at) {
  var u = id && st ? E.unitById(st, id) : null; if (!u) return null;
  var g = token(layer, unitInfo(st, id), at); g.setAttribute("opacity", ".55");
  return g;
}
/* ---------- bases, stockpiles and aces (Captain Russell, 22 Dec 2026) ---------- */
/* Hit points left as a row of pips over the base, in the owner's color: the ones just lost flash, then empty. */
function hpPips(layer, at, left, max, side) {
  var p = mid(at), w = 7, gap = 2, tw = max * (w + gap) - gap, g = mk("g", {"class": "hpp " + side}, layer), last = [];
  var x = Math.max(6, Math.min(W - tw - 6, p[0] - tw / 2)), y = p[1] + 24 > H - 6 ? p[1] - 34 : p[1] + 18;
  mk("rect", {"class": "bg", x: x - 4, y: y - 4, width: tw + 8, height: 16, rx: 4}, g);
  for (var i = 0; i < max; i++) { var r = mk("rect", {"class": i < left ? "on" : "", x: x + i * (w + gap), y: y, width: w, height: 8, rx: 1.5}, g); if (i === left) last.push(r); }
  return tween(700, function (k) { last.forEach(function (r) { r.setAttribute("class", k < 1 && Math.floor(k * 6) % 2 === 0 ? "hit" : ""); }); }, EASE.lin)
    .then(function () { return wait(500); }).then(function () { return fade(g, 300); });
}
/* A base falls: its plate shakes under a chain of explosions, then breaks up (an Outpost) or stays, greyed out, until the
   playback moves on (a Main Base, which fights on). */
function baseFall(layer, at, side, main, label) {
  var p = mid(at), g = mk("g", {"class": "bfall " + side}, layer), pw = main ? 46 : 30;
  mk("rect", {x: -pw / 2, y: -8, width: pw, height: 16, rx: 3}, g);
  var t = mk("text", {x: 0, y: 4, "text-anchor": "middle"}, g); t.textContent = main ? "MAIN" : "OP";
  function put(dx, dy, rot, s) { g.setAttribute("transform", "translate(" + (p[0] + dx) + " " + (p[1] + dy) + ") rotate(" + rot + ") scale(" + s + ")"); }
  put(0, 0, 0, 1);
  var booms = (main ? [[0, 0], [-15, 7], [14, -8], [3, 13]] : [[0, 0], [-10, 6], [11, -5]]).map(function (d, i) {
    return wait(i * 170).then(function () { return burst(layer, {px: [p[0] + d[0], p[1] + d[1]]}, true, "ground kill"); }); });
  return Promise.all(booms.concat([tween(700, function (k) { put(Math.sin(k * 40) * 3 * (1 - k), 0, Math.sin(k * 33) * 5 * (1 - k), 1); }, EASE.lin)
    .then(function () { if (main) g.setAttribute("class", "bfall out"); return tween(450, function (k) { if (main) put(0, 0, 0, 1); else { put(0, 14 * k, 24 * k, 1 - .7 * k); g.setAttribute("opacity", String(1 - k)); } }, EASE.inq); }),
    ring(layer, at, "blast", main ? 62 : 44, 900)]))
    .then(function () { return floatText(layer, at, label, "gold", 1300); }).then(function () { fade(g, 300); });
}
/* An Outpost opens: the runway rolls out and the side's flag goes up. */
function outpostOpen(layer, at, side) {
  cue("build", at);
  var p = mid(at), g = mk("g", {"class": "opopen " + side}, layer);
  var rw = mk("rect", {"class": "rw", x: p[0] - 17, y: p[1] + 5, width: 0, height: 7, rx: 1.5}, g), cl = mk("line", {"class": "cl", x1: p[0] - 14, x2: p[0] - 14, y1: p[1] + 8.5, y2: p[1] + 8.5}, g);
  mk("line", {"class": "pole", x1: p[0] - 5, x2: p[0] - 5, y1: p[1] + 5, y2: p[1] - 18}, g);
  var fg = mk("path", {"class": "fg", d: "M0 0h15l-4 4.5 4 4.5h-15z"}, g);
  return Promise.all([ring(layer, at, side, 30, 900), tween(800, function (k) { rw.setAttribute("width", String(34 * k)); cl.setAttribute("x2", String(p[0] - 14 + 28 * k)); fg.setAttribute("transform", "translate(" + (p[0] - 5) + " " + (p[1] - 4 - 14 * k) + ")"); })])
    .then(function () { return floatText(layer, at, "OUTPOST OPEN", side, 1100); }).then(function () { return fade(g, 300); });
}
/* ---------- the caption bar (playback clarity pass, Captain Russell, 21 Dec 2026) ----------
   One icon per kind of event, white line art on a disc in the side's color (24 x 24). */
var KIND_ICON = {
  move: "M4 12h14M13 6l6 6-6 6",
  air: "M12 5a7 7 0 1 0 .01 0zM12 1.5v6M12 16.5v6M1.5 12h6M16.5 12h6",
  sam: "M12 2.5c2.6 2.4 3 7.5 1.6 12.5h-3.2C9 10 9.4 4.9 12 2.5zM10.4 15l-2.6 3.5 3.2-.6M13.6 15l2.6 3.5-3.2-.6M12 17v4.5",
  strike: "M12 2.5c2.4 0 3.8 3 3.8 6.8s-1.4 6.7-3.8 6.7-3.8-2.9-3.8-6.7S9.6 2.5 12 2.5zM9.5 15.3l-1.3 3.2h7.6l-1.3-3.2M5 21.5h14",
  missile: "M3 12h12.5M15.5 9l5.5 3-5.5 3zM3 8.5l3.5 3.5L3 15.5M9.5 12l-2-4M9.5 12l-2 4",
  sead: "M4.5 18a10 10 0 0 1 15 0M8 18a5.5 5.5 0 0 1 8 0M12 18v3.5M3.5 3.5l17 17",
  vp: "M5.5 21.5v-19M5.5 3.5h12l-2.5 4.2 2.5 4.3h-12",
  kill: "M12 2l2 6.2 6.3-2-4.2 5 5.4 3.1-6.3.8.8 6.4L12 16.8 8 21.5l.8-6.4-6.3-.8 5.4-3.1-4.2-5 6.3 2z",
  fuel: "M12 2.5c3.4 4.4 6.2 8.2 6.2 11.6a6.2 6.2 0 0 1-12.4 0C5.8 10.7 8.6 6.9 12 2.5z",
  damaged: "M12 3l10 18H2zM12 10v5M12 18v.4",
  garrison: "M2.5 10.5a9.5 7.5 0 0 1 19 0zM3.5 10.5l8.5 9 8.5-9M12 10.5v9",
  repair: "M15.5 3.5a5 5 0 0 0-5.3 6.6L3.5 16.8l3.7 3.7 6.7-6.7a5 5 0 0 0 6.6-5.3l-3 3-3.4-.6-.6-3.4z",
  listen: "M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5zM20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5z",
  inject: "M5.5 2.5h13v19h-13zM12 7v7M12 17.2v.3",
  sat: "M9.5 9.5l5 5M3.5 8l4.5-4.5 4 4L7.5 12zM12 16.5l4.5-4.5 4 4-4.5 4.5zM15.5 2.5a6 6 0 0 1 6 6",
  income: "M12 2.5a9.5 9.5 0 1 0 .01 0zM15.2 8.6c-1-1.6-6.4-1.8-6.4.6 0 2.8 6.6 1.2 6.6 4.2 0 2.3-5.4 2.4-6.6.6M12 5.5v13",
  build: "M3.5 21.5V9.5l8.5-6 8.5 6v12zM9 21.5V15h6v6.5",
  arrive: "M12 4.5v15M4.5 12h15",
  research: "M9 2.5h6M10 2.5v6.5L4.6 19.4A1.4 1.4 0 0 0 5.8 21.5h12.4a1.4 1.4 0 0 0 1.2-2.1L14 9V2.5M7.5 15h9",
  base: "M3.5 21.5h17M5.5 21.5v-9h6v9M14.5 21.5V9.5M14.5 9.5h4v12M12.5 6l2-3 1.5 2.2 2.8-1.7-.6 3M8.5 12.5V8",
  end: "M5 21.5v-19M5 3.5h14v9H5M5 8h14M9.7 3.5v9M14.3 3.5v9",
  info: "M12 2.5a9.5 9.5 0 1 0 .01 0zM12 10.5v6.5M12 7v.3"
};
var KIND_OF = {move: "move", shot: "air", sam: "sam", intercept: "sam", strike: "strike", crater: "strike", basehit: "base", basefall: "base", launch: "missile", salvo: "missile",
  sead: "sead", vp: "vp", kill: "kill", lost: "fuel", refuel: "fuel", damaged: "damaged", drop: "garrison", ground: "garrison",
  repair: "repair", inject: "inject", sat: "sat", income: "income", buy: "income", build: "build", arrive: "arrive", listen: "listen", upgrade: "research", end: "end"};
function vpx(html, s) { return root.SFUI && root.SFUI.vpx ? root.SFUI.vpx(html, s) : html; }
function vpi(s, q) { return root.SFUI && root.SFUI.vpi ? root.SFUI.vpi(s, q) : ""; }
function kindOf(e) { return KIND_OF[e && e.k] || "info"; }
/* an attack's line stops before its result until the roll lands */
function captionStart(e) { return e.roll == null ? e.text : String(e.text || "").replace(/%( each)?\): .*$/, "%$1)"); }
function captionEnd(e) { var tx = e.roll != null && run && run.cap && run.cap.querySelector(".fxtxt"); if (tx) tx.innerHTML = vpx(esc(e.text || ""), e.side); }
function captionSet(text, side, kind) {
  if (!run || !run.cap) return;
  var c = run.cap, ic = c.querySelector(".fxk"), k = KIND_ICON[kind] ? kind : "info";
  if (ic) {
    ic.className = "fxk " + (side === "usa" || side === "china" ? side : kind === "inject" ? "inj" : "none");
    ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + KIND_ICON[k] + '"/></svg>';
  }
  var tx = c.querySelector(".fxtxt"); if (tx) tx.innerHTML = vpx(esc(text || ""), side);
  var n = c.querySelector(".fxn"); if (n) n.textContent = run.total ? run.n + " of " + run.total : "";
  run.padTop = (c.offsetHeight || 36) * (run.k || 1);   /* a two-line caption pushes the labels below it */
}
/* The bar sits over the top rows of the map: while an event plays there, its background thins so the effect shows through. */
function capUnder(cells) {
  if (!run || !run.cap) return;
  var lim = clearTop() + C * .35, under = (cells || []).some(function (c) { return c && mid(c)[1] - C * .5 < lim; });
  run.cap.classList.toggle("under", under);
}

/* Before each event plays, the cells where it happens are ringed so the eye goes there (clarity pass, 21 Dec 2026):
   the target cell's hexagon closes in from wide and glows, the cell it comes from is outlined in the side's color,
   then both fade out on their own while the effect plays. */
function hexD(c) { return "M" + E.hexPts(c[0], c[1]).map(function (q) { return (q[0] * C).toFixed(1) + " " + (q[1] * C).toFixed(1); }).join("L") + "Z"; }
function focusOn(layer, cells, from, side) {
  cells = (cells || []).filter(Boolean); if (!cells.length && !from) return null;
  var g = mk("g", {"class": "fxfocus", opacity: "0"}); layer.insertBefore(g, layer.firstChild);
  if (from && !cells.some(function (c) { return same(c, from); })) mk("path", {d: hexD(from), "class": "src " + (side || "")}, g);
  var parts = cells.map(function (c) { return [mk("path", {d: hexD(c), "class": "tgt"}, g), mid(c)]; });
  tween(300, function (q) {
    g.setAttribute("opacity", String(Math.min(1, q * 1.6)));
    parts.forEach(function (p) { var s = 1.9 - .9 * q, m = p[1]; p[0].setAttribute("transform", "translate(" + m[0] + " " + m[1] + ") scale(" + s.toFixed(3) + ") translate(" + (-m[0]) + " " + (-m[1]) + ")"); });
  }, EASE.out).then(function () { return fade(g, 450, 520); });
  return g;
}
/* Every cell of the island a line names (an island's points), for the ring. */
function islandCells(text) {
  var isl = SC.islands.filter(function (i) { return (text || "").indexOf(i.name) >= 0; })[0];
  return isl ? isl.cells.map(function (c) { return [c[0], c[1]]; }) : null;
}

/* ---------- reading the events ---------- */
function unitInfo(st, id, e) {
  var u = id && st ? E.unitById(st, id) : null;
  if (u) { var d = U[u.type] || {}; if (u.type === "decoy" && U[u.looks]) d = U[u.looks];   /* a decoy plays as the unit it imitates */
    return {side: u.side, type: u.type === "decoy" && u.looks || u.type, kind: d.kind, tag: d.tag || d.short, alive: u.alive !== false}; }
  if (e && e.looks && U[e.looks]) return {side: e.side, type: e.looks, kind: U[e.looks].kind, tag: U[e.looks].tag || U[e.looks].short, alive: true};
  var m = /^(USA|China) (.+?)(?: (?:destroyed|was a decoy|ran out|moves|arrives))/.exec(e && e.text || "");
  var side = m ? (m[1] === "USA" ? "usa" : "china") : e && e.k === "kill" ? OTHER[e.side] : e && e.side;
  var tag = m ? m[2].replace(/ #\d+$/, "").replace(/\s+\d+$/, "") : "";
  var hit = Object.keys(U).filter(function (k) { return U[k].short === tag || U[k].name === tag; })[0];
  return {side: side || "usa", type: hit, kind: hit ? U[hit].kind : "air", tag: hit ? U[hit].tag || U[hit].short : tag, alive: false};
}
/* The moment an Outpost claims an island: its photo and whose flag is on it now (Captain Russell, 27 Dec 2026) */
function claimCard(host, e) {
  var isl = e.what === "outpost" && / and claims /.test(e.text || "") && SC.islands.filter(function (i) { return e.text.indexOf(" and claims " + i.name) >= 0; })[0];
  if (!isl || !root.SFUI) return null;
  return popCard(host, SFUI.islandPic(isl) + "<div><small>Island claimed</small><b>" + esc(isl.name) + '</b><p class="fxclm">' + SFUI.img(e.side === "usa" ? "flag-usa.webp" : "flag-china.webp", "", "") + (e.side === "usa" ? "USA" : "China") + "</p></div>", "claim " + e.side, 1700);
}
function placeOf(text) {
  var isl = SC.islands.filter(function (i) { return text.indexOf(i.name) >= 0; })[0];
  if (isl) { var c = isl.cells[Math.floor(isl.cells.length / 2)]; return [c[0], c[1]]; }
  /* bases move in planning (19 Dec 2026) and the enemy's are hidden, so a base name gives no spot */
  return null;
}
function injectCard(host, e, side) {
  var a = (ART.injects || {})[e.inject]; if (a && typeof a === "object") a = a[e.to && e.to !== "both" ? e.to : side || "usa"];
  var body = (e.text || "").replace(/^Inject for day \d+, [^:]+: /, "");
  return popCard(host, (a ? '<img src="' + BASE + a + '.webp" alt="">' : "") + "<div><small>Inject</small><b>" + esc(e.name || "") + "</b><p>" + vpx(esc(body), side) + "</p></div>", "", 2600);
}
/* a card that turns up over the map, stays ms and leaves */
function popCard(host, html, cls, ms) {
  var d = document.createElement("div"); d.className = "fxcard" + (cls ? " " + cls : ""); d.setAttribute("role", "status");
  d.innerHTML = html;
  host.appendChild(d);
  requestAnimationFrame(function () { d.classList.add("in"); });
  return wait(ms).then(function () { d.classList.remove("in"); d.classList.add("out"); return wait(380); }).then(function () { d.remove(); });
}

/* ---------- the day playback ---------- */
var cardEnd = null;   /* closes the end-of-day card while one is up */
function stop() { if (run) run.skip = true; if (cardEnd) cardEnd(); }
function playing() { return !!run; }
function play(map, events, opts) {
  try { document.dispatchEvent(new Event("sf-playback")); } catch (e) {}
  opts = opts || {};
  if (run) { run.skip = true; if (opts.from != null) run.restart = true; }
  if (cardEnd) cardEnd();
  if (calm() || !map || !events || !events.length) { flush(); if (opts.done) opts.done(); return Promise.resolve(); }
  W = E.mapW() * C; H = E.mapH() * C;
  var layer = layerFor(map), host = map.parentNode, st = opts.state, side = opts.side || null;
  layer.setAttribute("viewBox", "0 0 " + W + " " + H);
  while (layer.firstChild) layer.removeChild(layer.firstChild);
  host.querySelectorAll(":scope > .fxctl, :scope > .fxodds, :scope > .fxday").forEach(function (d) { d.remove(); });
  /* Playback clarity pass (Captain Russell, 21 Dec 2026): the caption is a slim bar across the top of the map, with the
     side's color and an icon for the kind of event, the log line, a step counter, and 2x and Skip at its right end. */
  var cap = host.querySelector(":scope > .fxcap") || host.appendChild(Object.assign(document.createElement("div"), {className: "fxcap"}));
  cap.className = "fxcap";
  cap.innerHTML = '<span class="fxk none" aria-hidden="true"></span><span class="fxtxt"></span><span class="fxn"></span>' +
    '<span class="fxctl"><button type="button" data-fx="back">&#9664; Back</button><button type="button" data-fx="fast" title="Playback speed">1x</button><button type="button" data-fx="skip">Skip</button><button type="button" data-fx="again" hidden>Replay</button></span>';
  var ctl = cap.querySelector(".fxctl");
  cap.hidden = false;
  /* Normal speed is half the old pace (Captain Russell, 13 Dec 2026: slow enough to follow what happens); 2x is about the old pace. */
  /* playback speed (21 Dec 2026): 1x, 2x or 4x, remembered on this computer (localStorage d250-storm-front-speed) */
  var SLOW = .5, SPEEDS = [1, 2, 4], sp = 0;
  try { sp = Math.max(0, SPEEDS.indexOf(+localStorage.getItem("d250-storm-front-speed"))); } catch (e) {}
  var me = run = {from: Math.max(0, opts.from || 0), ff: (opts.from || 0) > 1, speed: SLOW * SPEEDS[sp], skip: false, layer: layer, cap: cap, ctl: ctl, tokens: {}, dim: [], st: st, map: map, host: host, k: 1, padTop: 0, vis: null, n: 0, total: 0};
  /* The bar spans the part of the map in view (a phone can scroll the map sideways) and follows a scroll or resize. */
  function place() {
    if (!map.isConnected) return;
    layerFor(map);
    var l = Math.max(map.offsetLeft, host.scrollLeft), r = Math.min(map.offsetLeft + map.offsetWidth, host.scrollLeft + host.clientWidth);
    if (r - l < 200) { l = map.offsetLeft; r = map.offsetLeft + map.offsetWidth; }
    cap.style.left = l + "px"; cap.style.width = (r - l) + "px"; cap.style.top = map.offsetTop + "px";
    me.vis = [l, r]; me.k = W / (map.offsetWidth || W); me.padTop = (cap.offsetHeight || 36) * me.k;
    me.corners = cornerRects(host, map);
  }
  place();
  host.addEventListener("scroll", place, {passive: true}); root.addEventListener("resize", place);
  /* On a narrow screen the map scrolls sideways: an event off the visible part slides into view first (clarity pass). */
  function into(cells) {
    if (!cells.length || host.scrollWidth <= host.clientWidth + 2) return false;
    var k = me.k || 1, xs = cells.map(function (c) { return map.offsetLeft + mid(c)[0] / k; }), pad = C / k;
    var lo = Math.min.apply(null, xs) - pad, hi = Math.max.apply(null, xs) + pad, l = host.scrollLeft, w = host.clientWidth;
    if (lo >= l && hi <= l + w) return false;
    host.scrollTo({left: Math.max(0, Math.min(host.scrollWidth - w, (lo + hi) / 2 - w / 2)), behavior: "smooth"});
    return true;
  }
  setDim([]);
  openers_(map).forEach(function (o) { o.start(events); });
  function showSpeed() { var fb = ctl.querySelector('[data-fx="fast"]'); if (fb) { fb.textContent = SPEEDS[sp] + "x"; fb.setAttribute("aria-pressed", String(sp > 0)); } }
  showSpeed();
  ctl.onclick = function (ev) {
    var b = ev.target.closest("[data-fx]"); if (!b) return;
    if (b.dataset.fx === "skip") { me.skip = true; if (cardEnd) cardEnd(); }
    /* Back and Replay (deep dive, 21 Dec 2026): the day plays again from the start, racing through to the step asked for */
    if (b.dataset.fx === "back") { if (run !== me || me.ff) return; var to = Math.max(1, me.n - 1); var o2 = {}; Object.keys(opts).forEach(function (k) { o2[k] = opts[k]; }); o2.from = to; return play(map, events, o2); }
    if (b.dataset.fx === "again") { if (cardEnd) cardEnd(); var o3 = {}; Object.keys(opts).forEach(function (k) { o3[k] = opts[k]; }); o3.from = 0; o3.again = true; return play(map, events, o3); }
    if (b.dataset.fx === "fast") { sp = (sp + 1) % SPEEDS.length; me.speed = SLOW * SPEEDS[sp]; showSpeed(); try { localStorage.setItem("d250-storm-front-speed", String(SPEEDS[sp])); } catch (e) {} }
  };

  /* What to show: everything placed on the map, plus the few unplaced lines worth reading. */
  /* cargo rides inside its airlifter: no token of its own, a badge on the airlifter, and it appears where it lands (22 Dec 2026) */
  var carried = {}, landing = {};
  events.forEach(function (e) { if (e.carrier && e.k === "move" && !e.land) carried[e.unit] = e.carrier; if (e.carrier && (e.k === "drop" || e.land)) { landing[e.unit] = 1; carried[e.unit] = e.carrier; } });
  var list = events.filter(function (e) {
    if (e.land) return true;
    if (e.k === "move" && e.carrier) return false;
    if (e.k === "move") return e.from && e.at && !same(e.from, e.at);
    if (e.k === "income" || e.k === "buy") return false;
    /* The satellite photo was taken during the day, when the A2 aimed it, so the playback skips it (Captain Russell, 14 Dec 2026). */
    if (e.k === "sat" || e.k === "cyber") return false;
    if (e.k === "build" && e.quiet) return false;
    return true;
  });
  var long = list.filter(function (e) { return e.k !== "move" && e.k !== "refuel"; }).length;
  if (long > 40) me.speed = Math.max(me.speed, Math.min(1, SLOW * long / 40));   /* only a very busy day speeds up, and never past the old pace */

  /* Tokens for everything that moves or dies; their real chips hide until they land. */
  var hidden = [], foes = [], tok = me.tokens;
  function need(id, e, at) {
    if (!id || tok[id]) return;
    var info = unitInfo(st, id, e); if (!info) return;
    if (e.foe) { info.alive = !events.some(function (q) { return (q.k === "kill" || q.k === "lost") && q.unit === id; }); foes.push(id); }
    tok[id] = {g: token(layer, info, at), info: info, at: at, flies: e.k === "move" && !e.foe, foe: e.foe ? e.seen.map(function (i) { return e.way[i].join(); }) : null};
    if (openers_(map).some(function (o) { return o.hurt && o.hurt(id); })) crackTok(tok[id].g);
    if (info.alive) hidden.push(id);
    /* what the A2 tracks wears its lock-on brackets as it flies: its own side sees them, the White Cell,
       and the side being tracked, in the enemy's color (25 Dec 2026) */
    if (e.k === "move" && root.SFUI && SFUI.lockOn) ["usa", "china"].forEach(function (s) { if (E.trackOf(st, s).some(function (t) { return t.id === id; })) mk("path", {"class": "trk " + s, d: SFUI.lockOn(23, 9), style: !side || side === s ? "" : "--st:var(--" + s + ")"}, tok[id].g); });
  }
  list.forEach(function (e) {
    if (e.k === "move" && !e.land) { need(e.unit, e, e.from); var hd = root.SFUI && SFUI.headAngle ? SFUI.headAngle(e.from, e.at) : null; if (hd != null && tok[e.unit]) tok[e.unit].g._head(hd); }
    if (!carried[e.unit] && !/lost aboard/.test(e.text || "") && (e.k === "kill" || e.k === "lost") && e.unit) need(e.unit, e, e.at);
    if (e.k === "arrive" && e.unit) { /* arrivals pop in when their day comes */ }
  });
  Object.keys(landing).forEach(function (id) { if (hidden.indexOf(id) < 0) hidden.push(id); });
  Object.keys(carried).forEach(function (id) {
    var t = tok[carried[id]], ci = unitInfo(st, id, null); if (!t || (side && ci.side !== side)) return;   /* the enemy never sees what it carries */
    /* one badge for each kind aboard, with a count */
    var ck = ci.type === "garrison" ? "garrison" : (E.UNITS[ci.type] || {}).eng ? "eng" : "sam"; t.cg = t.cg || {};
    if (t.cg[ck]) { t.cg[ck].textContent = (+t.cg[ck].textContent || 1) + 1; return; }
    var b = mk("g", {"class": "cgob", transform: "translate(" + (14 + 20 * Object.keys(t.cg).length) + " -14)"}, t.g);
    mk("circle", {r: 9.5}, b);
    var sv = mk("svg", {viewBox: "0 0 24 24", x: -6.5, y: -6.5, width: 13, height: 13}, b); sv.innerHTML = ((root.SFUI && root.SFUI.CARGO_G) || {})[ck] || "";
    t.cg[ck] = mk("text", {"class": "cgn", x: 11, y: 3}, b);
  });
  setHidden(hidden, foes);
  /* The fog of war moves with the units (Captain Russell, 24 Dec 2026): each cell a token enters is told to the map, and
     an enemy about to be shot down stays out of sight until one of this side's units can see its cell. */
  function lurk(all) {
    if (!side) return;
    Object.keys(tok).forEach(function (id) {
      var t = tok[id]; if (t.info.side === side || t.flies) return;
      /* an enemy on the move shows only while a sensor has it, and vanishes as it crosses into the fog (25 Dec 2026) */
      var lit = all || (!t.foe || t.foe.indexOf(String(t.at)) >= 0) && openers_(map).every(function (o) { return !o.lit || o.lit(t.at); });
      t.g.style.visibility = lit ? "" : "hidden";
    });
  }
  function flown(id, c) { if (tok[id]) tok[id].at = c; openers_(map).forEach(function (o) { if (o.flown) o.flown(id, c); }); lurk(); }
  lurk();
  /* the label over a landing names what came off the airlifter (Captain Russell, 27 Dec 2026) */
  function landed(e) {
    var t = String(e.text);
    return (/RED HORSE|engineers/i.test(t) ? "ENGINEERS" : /infantry/i.test(t) ? "INFANTRY" : "SAM") + " ASHORE";
  }
  function ashore(id) { hidden = hidden.filter(function (h) { return h !== id; }); setHidden(hidden, foes); }

  function release(id) { var t = tok[id]; if (!t) return; if (t.g.parentNode) t.g.remove(); delete tok[id]; hidden = hidden.filter(function (h) { return h !== id; }); foes = foes.filter(function (h) { return h !== id; }); setHidden(hidden, foes); }
  /* Aircraft turn toward what they shoot at, and a tanker and its receiver toward each other; the airframe swings back
     to the way it flew once it is done. Ground units never turn. A unit's picture is its map chip, or its token when it
     is about to be shot down. */
  function picOf(id) { return map.querySelector('.chip[data-u="' + String(id).replace(/"/g, "") + '"]:not(.ghost) svg.ushape'); }
  function spotOf(id, cell) {
    var pic = id && !tok[id] && picOf(id), m = map.getBoundingClientRect(); if (!pic || !m.width) return mid(cell);
    var b = pic.getBoundingClientRect(), k = W / m.width; return [(b.left + b.width / 2 - m.left) * k, (b.top + b.height / 2 - m.top) * k];
  }
  function swing(pic, to, ms) {
    var a = pic.animate([{transform: "rotate(" + (pic._tw || 0) + "deg)"}, {transform: "rotate(" + to + "deg)"}], {duration: ms, easing: "ease-in-out", fill: "forwards"});
    if (pic._an) pic._an.cancel(); pic._an = a; pic._tw = to; return a;
  }
  function aim(id, cell, p) {
    var t = id && tok[id], info = id && (t ? t.info : unitInfo(st, id, null)); if (!info || info.kind !== "air" || !p) return 0;
    var o = spotOf(id, cell); if (Math.hypot(p[0] - o[0], p[1] - o[1]) < 4) return 0;
    var want = degTo(o, p), d, ms;
    if (t) {
      var h = t.g._h || 0; d = shortWay(want - h); if (Math.abs(d) < 3) return 0; ms = 160 + 1.6 * Math.abs(d);
      tween(ms, function (k) { t.g._head(h + d * k); }, EASE.io); return ms;
    }
    var pic = picOf(id); if (!pic || !pic.animate) return 0;
    var g = pic.querySelector("g[transform]"), base = g ? parseFloat((/rotate\((-?[\d.]+)/.exec(g.getAttribute("transform")) || [0, 0])[1]) : 0;
    clearTimeout(pic._back);
    d = shortWay(want - base - (pic._tw || 0)); ms = Math.abs(d) < 3 ? 0 : 160 + 1.6 * Math.abs(d);
    if (ms) swing(pic, (pic._tw || 0) + d, ms / me.speed);
    if (aimed.indexOf(pic) < 0) aimed.push(pic);
    return ms;
  }
  var aimed = [];
  function faceBack(pics, soon) {
    pics.forEach(function (pic) {
      clearTimeout(pic._back);
      pic._back = setTimeout(function () { aimed = aimed.filter(function (q) { return q !== pic; });
        var a = swing(pic, 360 * Math.round((pic._tw || 0) / 360), soon ? 250 : 450); a.onfinish = function () { a.cancel(); pic._tw = 0; pic._an = null; }; }, soon ? 0 : 700 / me.speed);
    });
  }
  var TURNS = {shot: 1, sead: 1, strike: 1, launch: 1};
  function turnTo(e) {
    if (me.skip || me.ff || !e.from || !e.at) return Promise.resolve();
    var ms = e.k === "refuel" ? Math.max(aim(e.tanker, e.from, spotOf(e.unit, e.at)), aim(e.unit, e.at, spotOf(e.tanker, e.from)))
      : TURNS[e.k] ? aim(e.unit, e.from, mid(e.at)) : 0;
    return ms ? wait(ms) : Promise.resolve();
  }
  function effect(e) {
    return turnTo(e).then(function () { return effectOf(e); }).then(function (r) { if (aimed.length) faceBack(aimed); return r; });
  }
  /* one step for several: each cell names what is new there, all at once, then anything that widens the view opens in turn */
  function newHere(e) {
    cue(e.k, e.all[0].at);
    return Promise.all(spotsOf(e.all).map(function (c) {
      var here = e.all.filter(function (q) { return same(q.at, c); }), m = mid(c), lines = tally(here, newName);
      if (lines.length > 5) lines = lines.slice(0, 4).concat("+" + (lines.length - 4) + " more");
      return Promise.all([ring(layer, c, here[0].side, 24, 700)].concat(lines.map(function (tx, i) {
        return floatText(layer, {px: [m[0], m[1] + (i - (lines.length - 1) / 2) * 22 * me.k]}, tx.toUpperCase(), here[0].side, 1500); })));
    })).then(function () { return e.all.reduce(function (p, q) { return p.then(function () { return openUp(map, q); }); }, Promise.resolve()); });
  }
  function effectOf(e) {
    if (e.all) return newHere(e);
    var at = e.at, from = e.from, hitOne;
    switch (e.k) {
      case "shot":
        cue("missile", from);
        /* a fighter on Hunt (21 Dec 2026) is tagged where it fires from */
        return Promise.all([shoot(layer, from, at, "aa " + e.side, 420, 8), e.hunt ? floatText(layer, from, "HUNT", e.side, 800) : null]).then(function () {
          return rollOut(layer, at, e, false); });
      case "sam":
        cue("sam", from);
        if (e.gauntlet) {
          /* Run the gauntlet (21 Dec 2026): the SAM fires at the cell where the aircraft flew past, not where it ended */
          var gh = ghostAt(layer, st, e.target, at);
          return Promise.all([samShot(layer, from, at, e, 480, 26), floatText(layer, at, "FLY-BY SHOT", e.side, 900)]).then(function () {
            return samDice(layer, at, e); })
            .then(function () { return gh ? fade(gh, 300) : null; });
        }
        return samShot(layer, from, at, e, 480, 26).then(function () { return samDice(layer, at, e); });
      case "sead":
        cue("missile", from);
        /* SEAD (21 Dec 2026): a fast anti-radiation missile from the jet to the SAM; a hit silences its radar for the
           day, so the SAM stays greyed out for the rest of the playback. A hit on a decoy is followed by its kill line. */
        return shoot(layer, from, at, "msl " + e.side, 460, 14).then(function () {
          /* the roll first, then the result, so the label never sits on the odds box */
          return rollOut(layer, at, e, false);
        }).then(function () {
          if (!e.hit) return floatText(layer, at, "MISS", "loss", 800);
          if (!/silenced/.test(e.text || "")) return null;
          cue("silence", at);
          if (e.target && me.dim.indexOf(e.target) < 0) { me.dim.push(e.target); setDim(me.dim); }
          return Promise.all([ring(layer, at, e.side, 22, 650), floatText(layer, at, "SILENCED", "", 1100), silencedBadge(layer, at)]);
        });
      case "strike":
        cue("bombs", from);
        hitOne = [];
        for (var i = 0; i < 3; i++) hitOne.push(wait(i * 90).then(function () { return shoot(layer, from, at, "bomb " + e.side, 380, -6); }));
        return Promise.all(hitOne).then(function () { return rollOut(layer, at, e, true, "ground"); });
      case "launch":
        cue("cruise", from);
        return shoot(layer, from, at, "msl " + e.side, 700, 60).then(function () { return ring(layer, at, "warn", 20, 400); });
      case "intercept":
        cue("sam", from);
        return samShot(layer, from, at, e, 420, 30).then(function () { return samDice(layer, at, e, "air"); });
      case "salvo":
        return rollOut(layer, at, e, true, "ground");
      case "kill": {
        var t = tok[e.unit], decoy = /decoy/.test(e.text);
        if (t) { var g = t.g; tween(300, function (k) { g.setAttribute("opacity", String(1 - k)); }).then(function () { release(e.unit); }); }
        var ps = [burst(layer, at, !decoy, decoy ? "fizz" : "kill")];
        if (decoy) ps.push(floatText(layer, at, "DECOY", "gold"));
        else if (e.vp) ps.push(floatText(layer, at, "+" + e.vp + " VP", e.side));
        else ps.push(floatText(layer, at, "DESTROYED", e.side));
        return Promise.all(ps);
      }
      case "lost": {
        var tl = tok[e.unit], lostTx = e.storm ? "LOST IN THE TYPHOON" : "OUT OF FUEL";
        if (tl) {
          return Promise.all([floatText(layer, at, lostTx, "gold", 1000), spiralDown(layer, tl.g, at)])
            .then(function () { release(e.unit); return Promise.all([crash(layer, at, st), floatText(layer, at, "CRASHED", "loss", 900)]); });
        }
        return floatText(layer, at, lostTx, "gold", 900);
      }
      case "crater": return Promise.all([burst(layer, at, true, "ground"), floatText(layer, at, "RUNWAY CRATERED", "gold", 1000)]);
      case "basehit": {
        var hp = /(\d+) of (\d+) hit points/.exec(e.text || "");
        crackIn(map.querySelector('.cl[data-k="' + at.join() + '"] .bldg:not(.site)'));
        return Promise.all([burst(layer, at, true, "ground"), ring(layer, at, e.side, 30, 700), hp ? hpPips(layer, at, +hp[1], +hp[2], OTHER[e.side]) : null,
          floatText(layer, at, hp ? "HIT: " + hp[1] + " OF " + hp[2] + " LEFT" : "HIT", "gold", 1300)]);
      }
      case "basefall":
        return baseFall(layer, at, OTHER[e.side], e.main, e.main ? "MAIN BASE DESTROYED" : "OUTPOST DESTROYED").then(function () {
          if (!e.vp) return null;
          liveVp(e.side, e.vp, e); return Promise.all([floatText(layer, at, "+" + e.vp + " VP", e.side, 1100), ring(layer, at, e.side, 24, 700)]); });
      case "repair": cue("build", at); return Promise.all([ring(layer, at, "go", 20, 600), floatText(layer, at, e.start ? "REPAIRS STARTED" : "REPAIRED", "go", 900)]);
      case "move": return e.land ? chute(layer, at).then(function () { ashore(e.unit); return floatText(layer, at, landed(e), e.side, 900); }) : wait(300);
      case "drop": return chute(layer, at).then(function () { ashore(e.unit); return floatText(layer, at, landed(e), e.side, 900); });
      case "build":
        if (/Outpost \d+ is open/.test(e.text || "")) return outpostOpen(layer, at, e.side).then(function () { return claimCard(host, e); }).then(function () { return openUp(map, e); });
        cue("build", at);
        return Promise.all([ring(layer, at, "go", 22, 600), floatText(layer, at, e.what === "opwork" ? "OUTPOST STARTED" : e.what === "sitework" ? ((/ starts an? (.+?)\. It is/.exec(e.text || "") || ["", "Building"])[1] + " started").toUpperCase() : (E.BUILDINGS[e.what] ? E.BUILDINGS[e.what].name.toUpperCase() + " " : "") + (e.what === "opwork" ? "" : "BUILT"), e.side, 1100)])
          .then(function () { return openUp(map, e); });
      case "listen": cue("radar", at); return ring(layer, at, "go", 26, 700).then(function () { return openUp(map, e); });
      case "arrive": cue("arrive", at); return Promise.all([ring(layer, at, e.side, 18, 550), floatText(layer, at, "NEW", e.side, 800)]);
      case "refuel": return refuel(layer, from, at, e.side);
      case "sat": cue("shutter", at); return e.area ? box(layer, e.area, "sat", 900, true) : wait(500);
      case "ground":
        /* an infantry unit attacks what is on its island, or next to it on the mainland (26 and 28 Dec 2026) */
        cue("guns", at);
        return shoot(layer, from, at, "aa " + e.side, 360, 4).then(function () {
          return rollOut(layer, at, e, true, "ground"); });
      case "damaged": cue("hurt", at); return Promise.all([ring(layer, at, "warn", 18, 600), floatText(layer, at, "DAMAGED", "gold", 900)]);
      case "vp": {
        var where = at || placeOf(e.text);
        if (e.vp && e.side) liveVp(e.side, e.vp, e);
        cue(e.vp < 0 ? "hurt" : "points", where);
        if (!where) return wait(700);
        return Promise.all([floatText(layer, where, (e.vp > 0 ? "+" : "") + e.vp + " VP", e.vp > 0 ? e.side : "loss", null, e.side), e.vp > 0 ? ring(layer, where, e.side, 22, 700) : Promise.resolve()]).then(function () { return openUp(map, e); });
      }
      case "inject": {
        /* the card, and the place it lands flashing on the map (side-neutral injects, 20 Dec 2026) */
        cue("inject");
        var spots = [];
        if (e.area) spots.push(box(layer, e.area, "inj", 2400));
        if (e.cells) e.cells.forEach(function (c) { spots.push(box(layer, [c[0], c[1], 0, "hex"], "inj", 2400)); });
        return Promise.all([injectCard(host, e, side)].concat(spots));
      }
      case "upgrade": return wait(700).then(function () { return openUp(map, e); });
      case "end": return wait(400);
      default: return wait(at ? 600 : 700);
    }
  }
  /* One event: the caption bar reads it, its cells are ringed, then the effect plays (clarity pass, 21 Dec 2026). The
     short wait before the effect comes out of the gap after it, so a day takes about as long as before. */
  function ffAt(n) {
    if (!me.ff || n < me.from) return;
    me.ff = false;
    /* back at normal speed: clear what the race left over, keeping the tokens */
    Array.prototype.slice.call(layer.childNodes).forEach(function (c) { if (!(c.classList && c.classList.contains("tok"))) c.remove(); });
    host.querySelectorAll(":scope > .fxcard, :scope > .fxodds").forEach(function (d) { d.remove(); });
  }
  function step(e) {
    if (opts.onStep) opts.onStep(e.all ? e.all[0] : e);
    me.n++; ffAt(me.n);
    captionSet(captionStart(e), e.side, kindOf(e));
    var cells = e.all ? spotsOf(e.all) : e.at ? [e.at] : e.k === "vp" ? islandCells(e.text) : null;
    if (e.k === "inject") cells = null;   /* these draw their own area */
    capUnder((cells || []).concat(e.from ? [e.from] : []));
    var slid = into(cells || (e.at ? [e.at] : e.area ? [[e.area[0], e.area[1]]] : []));
    var ring1 = cells ? focusOn(layer, cells, e.from, e.side) : null;
    return (slid ? wait(300) : ring1 ? wait(110) : Promise.resolve()).then(function () { return effect(e); }).then(function () {
      /* its result shows on the map and in the panels only now (Captain Russell, 24 Dec 2026: no spoilers) */
      openers_(map).forEach(function (o) { if (o.played) (e.all || [e]).forEach(function (q) { o.played(q); }); });
      return !!ring1;
    });
  }

  var moves = list.filter(function (e) { return e.k === "move" && !e.land; });
  var rest = list.filter(function (e) { return e.k !== "move" || e.land; });
  /* every building bought that day finishes in one step, and every unit arrives in one (Captain Russell, 27 Dec 2026) */
  rest = together(rest);
  me.total = (moves.length ? 1 : 0) + rest.length;
  var chain = Promise.resolve();
  if (moves.length) chain = chain.then(function () {
    var ours = moves.filter(function (e) { return !e.foe; });
    var ms = moves.reduce(function (a, e) { if (a.indexOf(e.side) < 0) a.push(e.side); return a; }, []);
    me.n = 1; ffAt(1);
    captionSet(ours.length === 1 ? ours[0].text : ours.length ? (side ? "Your units" : "Units") + " move (" + ours.length + ")." : "Enemy units move in sight.", ms.length === 1 ? ms[0] : side, "move");
    capUnder([]);
    /* one jet sound a side, from where its longest flight starts */
    ["usa", "china"].map(function (s) {
      return moves.filter(function (e) { return e.side === s && ((tok[e.unit] || {}).info || {}).kind === "air"; }).map(function (e) { var p = pace(tok[e.unit].info, e); return {e: e, ms: p.wait + p.ms}; }).sort(function (a, b) { return b.ms - a.ms; })[0];
    }).filter(Boolean).forEach(function (j, i) { wait(i * 950).then(function () { if (run === me) cue("jet", j.e.from, j.ms / me.speed); }); });
    return Promise.all(moves.map(function (e) {
      var go = pace((tok[e.unit] || {}).info || {}, e);
      return wait(go.wait).then(function () { var t = tok[e.unit]; return t ? moveTok(t.g, e.from, e.at, go.ms, function (c) { flown(e.unit, c); }, e.foe && t.info.kind === "air" ? null : e.way, e.foe ? e.way : null, e.foe) : null; });
    })).then(function () {
      openers_(map).forEach(function (o) { if (o.landed) o.landed(); });
      /* one shot down that day waits where it was hit */
      events.forEach(function (e) { var t = (e.k === "kill" || e.k === "lost") && e.at && tok[e.unit]; if (t && t.foe && !same(t.at, e.at)) { t.at = e.at; var p = mid(e.at); t.g.setAttribute("transform", "translate(" + p[0] + " " + p[1] + ")"); } });
      lurk(true);
      Object.keys(tok).forEach(function (id) { if (tok[id].info.alive) release(id); });
    });
  });
  rest.forEach(function (e) {
    chain = chain.then(function () { if (me.skip) return; return step(e).then(function (rung) { return wait(rung ? (e.k === "refuel" ? 10 : 50) : (e.k === "refuel" ? 120 : 160)); }); });
  });
  function finish() {
    host.removeEventListener("scroll", place); root.removeEventListener("resize", place);
    if (run && run !== me) { if (opts.done && !me.restart) opts.done(); return; }
    run = null;
    faceBack(aimed, true);
    setHidden([]); setDim([]);
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    host.querySelectorAll(":scope > .fxcard, :scope > .fxodds").forEach(function (d) { d.remove(); });
    cap.classList.remove("under");
    var card = !me.skip && !!list.length && opts.card !== false; carding = card;
    flush();
    /* The day ends on a short summary card unless the playback was skipped (clarity pass, 21 Dec 2026). */
    if (!card) { cap.hidden = true; if (opts.done) opts.done(); return; }   /* an inject released during the day isn't a day done */
    return dayCard(me, events, side, st).then(function () { carding = false; if (!run) cap.hidden = true; if (opts.done) opts.done(); });
  }
  return chain.then(finish, function (err) { finish(); if (root.console) console.error(err); });
}

/* ---------- one step for all the new units, one for all the new buildings (Captain Russell, 27 Dec 2026) ----------
   Only what was bought: an engineer team's Outpost, repairs and allied reinforcements keep their own steps. A day with one
   new unit or building plays it as before. A joined step is {k, side, text, all: [its events]}. */
function newName(e) {
  if (e.k === "build") return (E.BUILDINGS[e.what] || {name: "Building"}).name;
  return ((/^(?:USA|China) (.+?) arrives at /.exec(e.text || "") || [])[1] || "New unit").replace(/ \d+$/, "");
}
function tally(evs, name) {
  var n = {}; evs.forEach(function (e) { var k = name(e); n[k] = (n[k] || 0) + 1; });
  return Object.keys(n).map(function (k) { return k + (n[k] > 1 ? " \u00d7" + n[k] : ""); });
}
function spotsOf(evs) { return evs.reduce(function (a, e) { if (e.at && !a.some(function (c) { return same(c, e.at); })) a.push(e.at); return a; }, []); }
function together(list) {
  var kinds = {
    arrive: function (e) { return !/allied reinforcements/.test(e.text || ""); },
    build: function (e) { return !!E.BUILDINGS[e.what]; }
  };
  Object.keys(kinds).forEach(function (k) {
    var all = list.filter(function (e) { return e.k === k && e.at && kinds[k](e); }); if (all.length < 2) return;
    var sides = E.SIDES.filter(function (s) { return all.some(function (e) { return e.side === s; }); });
    var one = {k: k, all: all, at: all[0].at, side: sides.length === 1 ? sides[0] : null,
      text: sides.map(function (s) { return NAME[s] + " new " + (k === "build" ? "buildings" : "units") + ": " + tally(all.filter(function (e) { return e.side === s; }), newName).join(", ") + "."; }).join(" ")};
    list = list.map(function (e) { return e === all[0] ? one : e; }).filter(function (e) { return all.indexOf(e) < 0; });
  });
  return list;
}

/* ---------- the end-of-day card (playback clarity pass, Captain Russell, 21 Dec 2026) ----------
   About 3 seconds over the map once a day has played: the Victory Points the day brought, enemy destroyed, losses and
   islands held, counted only from the events this screen just played (a seat's own side's events, or everything for the
   White Cell). A click, Skip or the next playback closes it. Drawing only. */
function ownerOf(t) { t = t || ""; return t.indexOf(NAME.usa + " ") === 0 ? "usa" : t.indexOf(NAME.china + " ") === 0 ? "china" : null; }
function dayStats(events, sides) {
  var out = {}, turns = {}, day = null;
  sides.forEach(function (s) { out[s] = {vp: 0, kills: 0, lost: 0, isl: {}}; });
  events.forEach(function (e) {
    if (e.turn) { turns[e.turn] = (turns[e.turn] || 0) + 1; if (day == null || turns[e.turn] > turns[day]) day = e.turn; }
    var owner = ownerOf(e.text), decoy = /was a decoy/.test(e.text || "");
    sides.forEach(function (s) {
      var o = out[s];
      if ((e.k === "vp" || e.k === "kill" || e.k === "basefall") && e.side === s && e.vp) o.vp += e.vp;
      if (e.k === "kill" && !decoy) { if (e.side === s && owner && owner !== s) o.kills++; if (owner === s) o.lost++; }
      if (e.k === "lost" && e.side === s) o.lost++;
      if (e.k === "vp" && e.side === s && e.vp > 0) { var m = / (?:holds|claims) (.+?)(?: at the end)?: \+/.exec(e.text || ""); if (m) o.isl[m[1]] = 1; }
    });
  });
  return {day: day, s: out};
}
function dayCard(r, events, side, st) {
  var host = r.host, map = r.map, cap = r.cap, sides = side ? [side] : E.SIDES;
  var d = dayStats(events, sides), day = d.day || (st && st.turn ? st.turn - 1 : null);
  /* a match ended mid-day scores what stands; it isn't a day that played (deep dive, 21 Dec 2026) */
  var title = events.some(function (e) { return e.k === "end"; }) && !events.some(function (e) { return e.k === "move"; }) ? "Final score" : day ? "Day " + day + " done" : "Day done";
  var sg = function (n) { return n > 0 ? "+" + n : String(n); };
  var stat = function (n, label, cls, i) { return '<div class="ds ' + (cls || "") + '" style="--i:' + i + '"><b>' + (/^vp/.test(cls || "") ? vpi(cls.slice(3) || side, true) : "") + esc(n) + "</b><span>" + esc(label) + "</span></div>"; };
  var html = '<b class="dt">' + esc(title) + "</b>";
  if (side) {
    var o = d.s[side];
    html += '<div class="dg">' + stat(sg(o.vp), "Victory Points", "vp", 0) + stat(o.kills, "Enemy destroyed", "", 1) +
      stat(o.lost, "Your losses", "", 2) + stat(Object.keys(o.isl).length, "Islands claimed", "", 3) + "</div>";
  } else {
    html += '<div class="dg two"><span></span><small>Points</small><small>Destroyed</small><small>Lost</small><small>Islands</small>' +
      sides.map(function (s, j) { var o = d.s[s];
        return '<span class="dn ' + s + '">' + (root.SFUI && SFUI.flag ? SFUI.flag(s) : "") + esc(NAME[s]) + "</span>" + stat(sg(o.vp), "", "vp " + s, j * 4) + stat(o.kills, "", "", j * 4 + 1) +
          stat(o.lost, "", "", j * 4 + 2) + stat(Object.keys(o.isl).length, "", "", j * 4 + 3);
      }).join("") + "</div>";
  }
  /* a seat sees only its own side's picture: say so, so a quiet day doesn't read as an idle enemy (deep dive) */
  if (side) html += '<small class="dnote">Only what your side saw. The enemy may have moved out of sight.</small>';
  var card = document.createElement("div");
  card.className = "fxday " + (side || "both"); card.setAttribute("role", "status"); card.title = "Click to close";
  card.innerHTML = html;
  host.appendChild(card);
  var vis = r.vis || [map.offsetLeft, map.offsetLeft + map.offsetWidth];
  card.style.left = ((vis[0] + vis[1]) / 2) + "px"; card.style.top = (map.offsetTop + map.offsetHeight / 2) + "px";
  card.style.maxWidth = Math.max(240, vis[1] - vis[0] - 24) + "px";
  /* the bar reads the card's title while it is up, with Skip to close it */
  var ic = cap.querySelector(".fxk"); if (ic) { ic.className = "fxk " + (side || "none"); ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + KIND_ICON.end + '"/></svg>'; }
  var tx = cap.querySelector(".fxtxt"); if (tx) tx.textContent = title;
  var nn = cap.querySelector(".fxn"); if (nn) nn.textContent = "";
  ["fast", "back"].forEach(function (k) { var fb = cap.querySelector('[data-fx="' + k + '"]'); if (fb) fb.hidden = true; });
  var ag = cap.querySelector('[data-fx="again"]'); if (ag) ag.hidden = false;
  requestAnimationFrame(function () { card.classList.add("in"); });
  return new Promise(function (res) {
    var t = setTimeout(end, 4500);
    function end() {
      if (cardEnd !== end) return;
      cardEnd = null; clearTimeout(t);
      card.classList.remove("in"); card.classList.add("out");
      setTimeout(function () { card.remove(); }, 320);
      res();
    }
    cardEnd = end;
    card.addEventListener("click", end);
  });
}

/* The satellite photo, the moment it is taken (Captain Russell, 20 Dec 2026: the old effect showed little): the
   photo's cells light up, a scan bar crosses them, a camera flash, a SATELLITE PHOTO label, and a target ring on
   every enemy it caught. Drawing only. */
function satPhoto(map, area, hits) {
  cue("shutter");
  if (calm() || !map || !area) return;
  W = E.mapW() * C; H = E.mapH() * C;
  var svg = layerFor(map); svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  var g = mk("g", {"class": "satfx"}, svg), d = "", x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  E.zoneCells(area).forEach(function (c) {
    var pts = E.hexPts(c[0], c[1]);
    pts.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    d += "M" + pts.map(function (q) { return (q[0] * C).toFixed(1) + " " + (q[1] * C).toFixed(1); }).join("L") + "Z";
  });
  var x = x0 * C, y = y0 * C, bw = (x1 - x0) * C, bh = (y1 - y0) * C, cid = "satclip" + Date.now();
  var cp = mk("clipPath", {id: cid}, mk("defs", {}, g)); mk("path", {d: d}, cp);
  mk("path", {d: d, "class": "satglow"}, g);
  var scan = mk("g", {"clip-path": "url(#" + cid + ")"}, g);
  var bar = mk("rect", {x: x, y: y - 14, width: bw, height: 14, "class": "satbar"}, scan);
  var flash = mk("path", {d: d, "class": "satflash", opacity: "0"}, g);
  var lbl = mk("text", {x: x + bw / 2, y: Math.max(16, y - 8), "class": "satlbl", "text-anchor": "middle"}, g); lbl.textContent = "SATELLITE PHOTO";
  var t0 = performance.now(), dur = 1500, rings = [];
  (hits || []).forEach(function (h, i) { var m = mid(h); rings.push({c: mk("circle", {cx: m[0], cy: m[1], r: 0, "class": "satring"}, g), at: .55 + i * .05}); });
  (function f(now) {
    var k = Math.min(1, Math.max(0, now - t0) / dur);
    bar.setAttribute("y", String(y - 14 + (bh + 14) * Math.min(1, k / .6)));
    flash.setAttribute("opacity", String(k > .6 && k < .8 ? 1 - Math.abs(k - .7) * 10 : 0));
    rings.forEach(function (r) { var q = Math.max(0, Math.min(1, (k - r.at) / .3)); r.c.setAttribute("r", String(6 + 16 * q)); r.c.setAttribute("opacity", String(q < 1 ? 1 : 1)); });
    if (k < 1) requestAnimationFrame(f);
    else setTimeout(function () { g.classList.add("out"); setTimeout(function () { g.remove(); }, 700); }, 900);
  })(t0);
}

/* The Offensive Cyber Team (Captain Russell, 28 Dec 2026), on both sides' screens the moment it is used: code rains down the
   whole map behind a scan line, then each SAM this screen can see glitches and goes offline. It never shows where the
   attack comes from. */
function cyberAttack(map, cells, label) {
  if (!map) return; cue("cyber");
  if (calm()) return;
  W = E.mapW() * C; H = E.mapH() * C;
  var svg = layerFor(map); svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  var g = mk("g", {"class": "cyfx"}, svg), cols = [], n = Math.round(W / 26), hits = [], dur = 2600, t0 = performance.now();
  mk("rect", {x: 0, y: 0, width: W, height: H, "class": "cydim"}, g);
  for (var i = 0; i < n; i++) {
    var c = mk("text", {x: (i + .5) * W / n, y: 0, "class": "cyrain"}, g), len = 6 + Math.floor(Math.random() * 6);
    for (var j = 0; j < len; j++) { var s = mk("tspan", {x: (i + .5) * W / n, dy: 13, opacity: String((j + 1) / len)}, c); s.textContent = Math.random() < .5 ? "0" : "1"; }
    cols.push({c: c, h: len * 13, at: Math.random() * .3, v: .5 + Math.random() * .4});
  }
  var bar = mk("rect", {x: 0, y: -8, width: W, height: 8, "class": "cybar"}, g);
  (cells || []).forEach(function (at) {
    var d = E.hexPts(at[0], at[1]).map(function (q) { return (q[0] * C).toFixed(1) + " " + (q[1] * C).toFixed(1); }).join("L"), m = mid(at);
    var h = mk("g", {"class": "cyhit", opacity: "0"}, g); mk("path", {d: "M" + d + "Z"}, h);
    var t = mk("text", {x: m[0], y: m[1] - C * .62, "text-anchor": "middle"}, h); t.textContent = "OFFLINE";
    hits.push({h: h, y: m[1], x: m[0], on: false});
  });
  var lb = mk("g", {"class": "cylbl", opacity: "0"}, g), a = mk("text", {x: W / 2, y: H * .45, "text-anchor": "middle"}, lb), b = mk("text", {x: W / 2, y: H * .45 + 26, "text-anchor": "middle", "class": "sub"}, lb);
  a.textContent = "CYBER ATTACK"; b.textContent = label || "";
  (function f(now) {
    var k = Math.min(1, Math.max(0, now - t0) / dur), y = H * Math.min(1, k / .55);
    bar.setAttribute("y", String(y - 8)); bar.setAttribute("opacity", k < .55 ? "1" : "0");
    cols.forEach(function (q) { var z = (k - q.at) / q.v; q.c.setAttribute("transform", "translate(0 " + (-q.h + (H + q.h) * z).toFixed(1) + ")"); });
    lb.setAttribute("opacity", String(Math.max(0, Math.min(1, k < .85 ? (k - .12) / .08 : 1))));
    hits.forEach(function (q) { if (y < q.y && k < .55) return; q.on = true;
      q.h.setAttribute("opacity", String(k > .75 || Math.random() > .35 ? 1 : .15));
      q.h.setAttribute("transform", k > .75 ? "" : "translate(" + ((Math.random() - .5) * 7).toFixed(1) + " 0)"); });
    if (k < 1) requestAnimationFrame(f);
    else setTimeout(function () { g.classList.add("out"); setTimeout(function () { g.remove(); }, 700); }, 1300);
  })(t0);
}

/* The Intelligence main effort locked in (Captain Russell, 21 Dec 2026: a cool intel animation that reveals the extra
   vision): a radar ping rolls out from each of your units, a sweep arm turns, and every cell it newly sees flashes
   green as the ping reaches it, under an INTELLIGENCE label. Drawing only. */
function intelReveal(map, cells, origins, o) {
  o = o || {};
  if (calm() || !map || !cells || (!cells.length && !(origins || []).length)) return Promise.resolve();
  W = E.mapW() * C; H = E.mapH() * C;
  cue("radar", (origins || [])[0]); if (!o.quick) setTimeout(function () { cue("radar", (origins || [])[0]); }, 650);
  var svg = layerFor(map); svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  var g = mk("g", {"class": "intfx"}, svg), t0 = performance.now(), me = run, pace = me ? Math.max(1, me.speed * 2) : 1, dur = (o.quick ? 1500 : 2200) / pace, R = ((o.r || 4) + .2) * C, pings = [], hx = [];
  (origins || []).slice(0, 12).forEach(function (o) {
    var m = mid(o), arm = mk("g", {"class": "intarm", transform: "translate(" + m[0] + " " + m[1] + ")"}, g);
    mk("path", {d: "M0 0L" + R + " 0A" + R + " " + R + " 0 0 1 " + (R * Math.cos(.55)).toFixed(1) + " " + (R * Math.sin(.55)).toFixed(1) + "Z", "class": "intwedge"}, arm);
    pings.push({m: m, arm: arm, c1: mk("circle", {cx: m[0], cy: m[1], r: 0, "class": "intping"}, g), c2: mk("circle", {cx: m[0], cy: m[1], r: 0, "class": "intping"}, g)});
  });
  cells.forEach(function (c) {
    var m = mid(c), d = 1e9;
    pings.forEach(function (p) { d = Math.min(d, Math.hypot(p.m[0] - m[0], p.m[1] - m[1])); });
    var pts = E.hexPts(c[0], c[1]).map(function (q) { return (q[0] * C).toFixed(1) + " " + (q[1] * C).toFixed(1); }).join("L");
    hx.push({p: mk("path", {d: "M" + pts + "Z", "class": "inthex", opacity: "0"}, g), at: Math.min(.85, (d === 1e9 ? .3 : d / R) * .75)});
  });
  var top = cells.reduce(function (a, c) { var m = mid(c); return m[1] < a[1] ? m : a; }, [W / 2, H]);
  var lbl = mk("text", {x: Math.min(W - 120, Math.max(120, top[0])), y: Math.max(18, top[1] - C * .6), "class": "intlbl", "text-anchor": "middle"}, g);
  lbl.textContent = o.label || "INTELLIGENCE: VISION 2 FARTHER";
  if (o.quick) {   /* one unit's own reveal: its label sits on a dark pill just over the unit, readable over an island name */
    var om = mid(origins[0]), lw = lbl.textContent.length * 9.4 + 18, lx = Math.min(W - lw / 2 - 4, Math.max(lw / 2 + 4, om[0])), ly = Math.max(20, om[1] - C * .62);
    lbl.setAttribute("x", lx); lbl.setAttribute("y", ly); g.insertBefore(mk("rect", {x: lx - lw / 2, y: ly - 14, width: lw, height: 20, rx: 10, "class": "intpill"}), lbl);
  }
  return new Promise(function (res) {
  (function f(now) {
    var k = me && (me.skip || me.ff) ? 1 : Math.min(1, Math.max(0, now - t0) / dur);
    pings.forEach(function (p) {
      p.c1.setAttribute("r", String(R * Math.min(1, k / .75))); p.c1.setAttribute("opacity", String(Math.max(0, 1 - k / .8)));
      var k2 = Math.max(0, k - .2); p.c2.setAttribute("r", String(R * Math.min(1, k2 / .75))); p.c2.setAttribute("opacity", String(k2 ? Math.max(0, 1 - k2 / .8) : 0));
      p.arm.setAttribute("transform", "translate(" + p.m[0] + " " + p.m[1] + ") rotate(" + (k * 540).toFixed(1) + ")");
      p.arm.setAttribute("opacity", String(k < .85 ? .9 : Math.max(0, (1 - k) / .15)));
    });
    hx.forEach(function (h) { var q = (k - h.at) / .25; h.p.setAttribute("opacity", String(q <= 0 ? 0 : q < 1 ? q : Math.max(.35, 1 - (q - 1) * .4))); });
    if (k < 1) requestAnimationFrame(f);
    else { setTimeout(res, me && !me.skip && !me.ff ? 1300 / pace : 0); setTimeout(function () { g.classList.add("out"); setTimeout(function () { g.remove(); }, me ? 400 : 700); }, me ? 900 / pace : o.quick ? 400 : 1200); }
  })(t0);
  });
}

/* ---------- screen effects ---------- */
var bannerT = 0;
function banner(title, sub, kind) {
  cue("day");
  if (calm()) return;
  var b = document.querySelector(".fxbanner") || document.body.appendChild(Object.assign(document.createElement("div"), {className: "fxbanner"}));
  b.setAttribute("role", "status");
  b.className = "fxbanner " + (kind || "");
  b.innerHTML = "<b>" + esc(title) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "");
  /* over the middle of the map, wherever the map sits on this screen */
  var m = document.getElementById("map"), r = m && m.parentNode.getBoundingClientRect();
  b.style.left = r && r.width ? (r.left + r.width / 2) + "px" : "";
  void b.offsetWidth; b.classList.add("in");
  clearTimeout(bannerT); bannerT = setTimeout(function () { b.classList.remove("in"); }, 2300);
}
function stamp(map, text, side) {
  if (calm() || !map) return;
  var host = map.parentNode, s = document.createElement("div");
  s.className = "fxstamp " + (side || ""); s.textContent = text;
  s.style.left = (map.offsetLeft + map.offsetWidth / 2) + "px"; s.style.top = (map.offsetTop + map.offsetHeight / 2) + "px";
  host.appendChild(s); setTimeout(function () { s.remove(); }, 1700);
}
/* The score strip: rebuilt only when it changes, the VP number counts up and the change floats off it. */
function score(el, vp, extra, sides) {
  if (!el) return;
  sides = sides || E.SIDES;
  var doIt = function () {
    var prev = el._vp, html = sides.map(function (s) {
      return '<span class="sc ' + s + '" role="button" tabindex="0" data-stat="vp:' + s + '" aria-label="' + NAME[s] + ", " + vp[s] + ' Victory Points">' + (root.SFUI && SFUI.flag ? SFUI.flag(s) : "<b>" + NAME[s] + "</b>") + " " + vpi(s, true) + '<span class="vpn" data-s="' + s + '">' + vp[s] + "</span>" + ((extra && extra[s]) || "") + "</span>";
    }).join("");
    if (html === el._html) return;
    el._html = html; el.innerHTML = html; el._vp = {usa: vp.usa, china: vp.china};
    /* two sides on screen: room for the longer score on both, so the shields and numbers line up (Captain Russell, 23 Dec 2026) */
    el.style.setProperty("--vpd", Math.max(2, String(vp.usa).length, String(vp.china).length) + "ch");
    if (!prev || calm()) return;
    sides.forEach(function (s) {
      var d = vp[s] - prev[s]; if (!d) return;
      var n = el.querySelector('.vpn[data-s="' + s + '"]'), sc = n && n.closest(".sc"); if (!n) return;
      var t0 = performance.now(), from = prev[s];
      (function f(now) { var k = Math.min(1, Math.max(0, now - t0) / 1400); n.textContent = Math.round(from + d * EASE.out(k)); if (k < 1) requestAnimationFrame(f); })(t0);
      sc.classList.add("bump"); setTimeout(function () { sc.classList.remove("bump"); }, 1800);
      var fl = document.createElement("i"); fl.className = "vpfloat"; fl.textContent = (d > 0 ? "+" : "") + d; sc.appendChild(fl);
      setTimeout(function () { fl.remove(); }, 2800);
    });
  };
  later(el, doIt);
}
function later(el, doIt) {
  if (run || holding) { pendingScore = pendingScore.filter(function (f) { return f._el !== el; }); doIt._el = el; pendingScore.push(doIt); }
  else doIt();
}
/* The supply box at the top right: big, with a $ coin; one side, or both for the White Cell. Waits for a playback too. */
/* pend[side]: supply the JFACC has approved for today; the big number shows what is left once it is spent
   (Captain Russell, 13 Dec 2026), with the start of the day and the approved amount under it. */
/* res[side] = {have, xp}: research points beside the XP bar that earns them (Captain Russell, 25 Dec 2026). */
function supply(el, sup, sides, pend, res, inc) {
  if (!el) return;
  var U = root.SFUI || {}, SI = U.SUP_I || "$", RI = U.RP_I || "RP";
  later(el, function () {
    var html = sides.map(function (s) {
      var p = (pend && pend[s]) || 0, left = Math.max(0, sup[s] - p), r = res && res[s], n = inc && inc[s];
      /* never shown below zero: approvals can't pass the budget (Captain Russell, 19 Dec 2026) */
      var rl = r ? r.have : 0;
      /* what the day's end will bring, from the bases and islands held and the main effort (Captain Russell, 20 Dec 2026) */
      var up = function (v) { return n ? '<i class="inc">+' + v + "</i>" : ""; };
      return '<span class="sup ' + s + (p ? " pend" : "") + '" role="button" tabindex="0" data-stat="sup:' + s + '">' + SI.replace('class="ico-sup"', 'class="ico-sup coin"') + "<b class=\"supn\" data-s=\"" + s + "\">" + left + "</b><span class=\"supl\"><small>" + (sides.length > 1 ? esc(NAME[s]) + " supply" : "Supply") + "</small>" +
        (p ? '<em>' + sup[s] + " \u2212 " + p + " approved</em>" : "") + (n ? up(n.sup) : "") + "</span></span>" +
        (r ? '<span class="rpt ' + s + '" role="button" tabindex="0" data-stat="rp:' + s + '"><span class="rtop">' + RI + "<b class=\"rpn\" data-s=\"" + s + "\">" + rl + "</b></span><span class=\"supl\">" + (U.xpBar ? U.xpBar(r.xp || 0) : "") + (n ? up(n.xp + " XP") : "") + "</span></span>" : "");
    }).join("");
    if (html === el._html) return;
    var prev = el._num, now = {};
    el._html = html; el.innerHTML = html;
    sides.forEach(function (s) { var p = (pend && pend[s]) || 0, r = res && res[s];
      now[s] = {sup: Math.max(0, sup[s] - p), rp: r ? r.have : null, xp: r ? r.xp || 0 : 0}; });
    el._num = now;
    /* supply and research points count and float their change like the Victory Points (Captain Russell, 20 Dec 2026) */
    if (!prev || calm()) return;
    sides.forEach(function (s) { if (!prev[s]) return;
      var got = now[s].rp == null || prev[s].rp == null ? 0 : (now[s].rp - prev[s].rp) * E.XP.bar + now[s].xp - prev[s].xp;
      if (got > 0) fillXp(el.querySelector('.rpn[data-s="' + s + '"]').closest(".rpt"), prev[s], got);
      [["supn", "sup"], ["rpn", "rp"]].forEach(function (q) {
        var a = prev[s][q[1]], b = now[s][q[1]]; if (a == null || b == null || a === b || (got > 0 && q[1] === "rp")) return;
        var n = el.querySelector("." + q[0] + '[data-s="' + s + '"]'), box = n && n.closest(".sup,.rpt"); if (!box) return;
        countFloat(n, box, a, b - a);
      });
    });
  });
}
/* res: the game or state it ended in (winner, wonBy) */
function gameOver(res, vp) {
  var winner = res.winner, mine = document.documentElement.getAttribute("data-side");
  /* a seat hears its own side's result; the White Cell always hears the win */
  cue(winner && winner !== "draw" && (!mine || mine === winner) ? "win" : "lose");
  if (calm()) return;
  var old = document.querySelector(".fxbanner"); if (old) old.classList.remove("in");
  var o = document.createElement("div");
  o.className = "fxover " + (winner || "draw"); o.setAttribute("role", "status");
  o.innerHTML = "<div><small>Game over</small><b>" + (winner === "draw" || !winner ? "A draw" : esc(NAME[winner]) + " wins") + "</b>" + (res.wonBy === "base" ? "<em>" + esc(NAME[E.OTHER[winner]]) + " Main Base destroyed</em>" : "") + "<span>" + esc(NAME.usa) + " " + vpi("usa", true) + " " + vp.usa + " · " + esc(NAME.china) + " " + vpi("china", true) + " " + vp.china + "</span></div>";
  for (var i = 0; i < 36; i++) {
    var p = document.createElement("i"); p.style.setProperty("--a", (i / 36 * 360) + "deg"); p.style.setProperty("--d", (120 + (i * 37) % 160) + "px"); p.style.animationDelay = ((i % 6) * 40) + "ms"; o.appendChild(p);
  }
  document.body.appendChild(o);
  o.addEventListener("click", function () { o.remove(); });
  setTimeout(function () { o.classList.add("out"); setTimeout(function () { o.remove(); }, 500); }, 3600);
}

root.SFFX = {restack: restack, hold: hold, onIdle: onIdle, onOpen: onOpen, busy: busy, ended: ended, satPhoto: satPhoto, cyberAttack: cyberAttack, intelReveal: intelReveal, play: play, stop: stop, playing: playing, banner: banner, stamp: stamp, score: score, supply: supply, gameOver: gameOver, calm: calm};
})(window);
