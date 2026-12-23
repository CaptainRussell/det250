/* Storm Front intro brief: animated mock game screens (Captain Russell, 20 Dec 2026: each role slide plays a short
   piece of gameplay on a simplified map, and the snapshot slides walk the main screens). Drawing only: nothing here
   reads or runs the game engine. A scene is a little timeline of steps that loops; reduced motion shows its end state.
   SFMock.html(key) gives the scene's box, SFMock.start(stage, onRender) plays every box on the slide, SFMock.stop() ends it. */
(function () {
  "use strict";
  var ART = "../art/";
  var TONE = {JFACC: "#f1be48", A2: "#3fc1ae", A3: "#a984f0", DIRMOBFOR: "#7bcf6a", "A4/A7": "#d9a15a", A6: "#e07ad0", "A5/A9": "#b9d45a"};
  var SEATICON = {JFACC: "seat-jfacc.svg", A2: "seat-a2.svg", A3: "seat-a3.svg", DIRMOBFOR: "seat-mob.svg", "A4/A7": "seat-a4.svg", A6: "seat-a6.svg", "A5/A9": "seat-a5.svg"};

  var AIR = {fighter: 1, wing: 1, bomber: 1, heavy: 1, tanker: 1, awacs: 1, drone: 1};
  var COIN = '<i class="coin">$</i>';
  var BEAKER = '<i class="beaker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/><path d="M7.5 15h9"/></svg></i>';

  /* the game's Victory Points mark (ui.js VP_PATHS): blue for the USA, red for China */
  var VPP = '<path class="vps" d="M12 1.2 21.6 4v8.2c0 5.4-4.2 8.8-9.6 10.8-5.4-2-9.6-5.4-9.6-10.8V4z"/><path class="vph" d="M8.2 6.6H5.8c0 2.5.9 3.9 2.7 4.2M15.8 6.6h2.4c0 2.5-.9 3.9-2.7 4.2"/><path class="vpt" d="M7.8 5.2h8.4v4.6a4.2 4.2 0 0 1-3.1 4v1.9h2.2v2.1H8.7v-2.1h2.2v-1.9a4.2 4.2 0 0 1-3.1-4z"/>';
  function vpi(s) { return '<i class="ico-vp ' + s + '" title="Victory Points"><svg viewBox="0 0 24 24" aria-hidden="true">' + VPP + "</svg></i>"; }

  /* a small hex map, pointy top, odd rows shifted right (like the game), 12 x 8 */
  var R0 = 40, W = Math.sqrt(3) * R0, COLS = 12, ROWS = 8, VW = Math.round(W * 12.5), VH = 500;
  function mid(c, r) { return [W * (c + 0.5 + (r & 1 ? 0.5 : 0)), R0 + 1.5 * R0 * r]; }
  function xy(at) { var m = mid(at[0], at[1]); return [Math.round(m[0] + (at[2] || 0)), Math.round(m[1] + (at[3] || 0))]; }
  function pts(c, r, s) {
    var m = mid(c, r), p = []; s = s || 1;
    for (var i = 0; i < 6; i++) { var a = Math.PI / 180 * (60 * i - 30); p.push((m[0] + R0 * s * Math.cos(a)).toFixed(1) + "," + (m[1] + R0 * s * Math.sin(a)).toFixed(1)); }
    return p.join(" ");
  }
  function cube(c, r) { var x = c - (r - (r & 1)) / 2; return [x, r, -x - r]; }
  function dist(a, b) { var p = cube(a[0], a[1]), q = cube(b[0], b[1]); return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])); }
  function near(c, k) { var o = []; for (var r = 0; r < ROWS; r++) for (var x = 0; x < COLS; x++) if (dist(c, [x, r]) <= k) o.push([x, r]); return o; }
  var ISL = {"6,2": "ban", "7,2": "ban", "4,5": "tav", "5,6": "tav"};
  function kind(c, r) {
    if (c === 0 || (c === 1 && r >= 1 && r <= 6) || (c === 2 && r === 3)) return "usa";
    if (c === 11 || (c === 10 && r !== 2 && r !== 3) || (c === 9 && r === 5)) return "china";
    return ISL[c + "," + r] ? "isle" : "sea";
  }
  var BASES = {
    umain: {at: [1, 3], s: "usa", name: "Main Base"}, uo1: {at: [1, 1], s: "usa", name: "Outpost 1"}, uo2: {at: [1, 6], s: "usa", name: "Outpost 2"},
    cmain: {at: [10, 5], s: "china", name: "Main Base"}
  };

  /* the game's own unit shapes (shapes.js), picked by the label under the token */
  var TYPE = {"F-22": "f22", "F-35A": "f35", "J-20": "j20", "J-35A": "j35", "B-2": "b2", "H-6K": "h6k", "C-17": "c17", "Y-20": "c17", "KC-46": "kc46", "YY-20": "kc46", "E-3G": "e3", "KJ-500": "e3", "RQ-4": "rq4", "WZ-7": "rq4", "Patriot": "patriot", "HQ-9": "hq9", "Garrison": "garrison"};
  function typeOf(u) { return TYPE[u.lb] || (AIR[u.t] ? "f22" : "patriot"); }
  function sightOf(u) { return u.see != null ? u.see : u.t === "awacs" || u.t === "drone" ? 3 : 2; }
  function tok(u) {
    var p = xy(u.at), air = AIR[u.t], ang = air ? (u.s === "usa" ? 90 : -90) : 0;
    return '<g class="u ' + u.s + (u.hid ? " hid" : "") + (u.dec ? " dec" : "") + (u.cls ? " " + u.cls : "") + '" data-u="' + u.id + '" data-c="' + u.at[0] + "," + u.at[1] + '"' +
      ' data-x="' + p[0] + '" data-y="' + p[1] + '"' + (air ? ' data-air="1"' : "") + ' data-see="' + sightOf(u) + '" style="transform:translate(' + p[0] + "px," + p[1] + 'px)">' +
      '<circle class="selr" r="25"/><g class="rot" style="transform:rotate(' + ang + 'deg)"><g class="bg" transform="translate(-25 -25) scale(.5)">' + SFShape.art(typeOf(u)) + "</g></g>" +
      '<text class="lb" y="35">' + u.lb + "</text>" + (u.tag ? '<text class="tg" y="-27">' + u.tag + "</text>" : "") +
      (u.fuel != null ? '<g class="fuel"><rect class="fb" x="-18" y="-31" width="36" height="6" rx="3"/><rect class="ff" x="-18" y="-31" width="36" height="6" rx="3" style="transform:scaleX(' + u.fuel + ')"/></g>' : "") + "</g>";
  }
  /* o: {units, fog(c,r) -> true, bases: [ids], hidBases: [ids], labels} */
  function mapSvg(o) {
    o = o || {};
    /* fog "auto" (Captain Russell, 21 Dec 2026: every staff slide shows the fog of war): your home land and 2 cells
       around each of your units are clear, plus the cell around each enemy unit shown (something of yours found it);
       the rest is fogged */
    /* the fog moves with the play (Captain Russell, 21 Dec 2026): only what your units see at the start is clear,
       every move clears what the unit sees where it lands (A.move), and enemy units stay hidden until something of
       yours sees their cell, unless marked seen (already found, e.g. by the A2) */
    var auto = o.fog === "auto";
    if (auto) {
      var clear = {}, mark = function (c, k) { near(c, k).forEach(function (x) { clear[x[0] + "," + x[1]] = 1; }); };
      (o.units || []).forEach(function (u) { if (u.s === "usa" && !u.hid) mark([u.at[0], u.at[1]], sightOf(u)); if (u.s !== "usa" && u.seen) mark([u.at[0], u.at[1]], 0); });
      (o.units || []).forEach(function (u) { if (u.s !== "usa" && !u.seen && !clear[u.at[0] + "," + u.at[1]]) u.hid = 1; });
      o.fog = function (c, r) { return c > 1 && !clear[c + "," + r]; };
    }
    var h = '<svg class="msvg' + (auto ? " autofog" : "") + '" viewBox="0 0 ' + VW + " " + VH + '" aria-hidden="true"><rect width="' + VW + '" height="' + VH + '" class="seabg"/>';
    var fog = "";
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      h += '<polygon class="hx k-' + kind(c, r) + '" data-c="' + c + "," + r + '" points="' + pts(c, r, 0.985) + '"/>';
      if (o.fog && o.fog(c, r)) fog += '<polygon class="fg" data-c="' + c + "," + r + '" points="' + pts(c, r, 1.02) + '"/>';
    }
    var top = '';
    top += '<text class="iname" x="' + Math.round(mid(6, 2)[0] + W / 2) + '" y="' + Math.round(mid(6, 2)[1] - 48) + '">Banoka Island</text>';
    top += '<text class="iname" x="' + Math.round(mid(4, 5)[0] + 20) + '" y="' + Math.round(mid(4, 5)[1] - 48) + '">Tavu Atoll</text>';
    (o.bases || ["umain", "cmain"]).forEach(function (id) {
      var b = BASES[id], m = xy(b.at), hid = (o.hidBases || []).indexOf(id) >= 0;
      top += '<g class="base ' + b.s + (/^.o/.test(id) ? " op" : "") + (hid ? " hid" : "") + '" data-b="' + id + '"><polygon class="bring" points="' + pts(b.at[0], b.at[1], 0.9) + '"/>' +
        (o.names ? '<g style="transform:translate(' + Math.round(m[0]) + "px," + Math.round(m[1] + 2) + 'px)"><rect x="-38" y="-11" width="76" height="20" rx="10"/><text y="4">' + b.name + "</text></g>" :
          '<g style="transform:translate(' + Math.round(m[0]) + "px," + Math.round(m[1] - 33) + 'px)">' + (/^.o/.test(id) ? '<rect x="-36" y="-11" width="72" height="20" rx="10"/><text y="4">Outpost</text>' : '<circle r="9"/><path class="star" d="M0 -6l1.8 3.7 4 .5-3 2.8.8 4L0 3l-3.6 2 .8-4-3-2.8 4-.5z"/>') + "</g>") + "</g>";
    });
    h += '<g class="fogl">' + fog + '</g>' + top + '<g class="fxl"></g><g class="ul">' + (o.units || []).map(tok).join("") + '</g><g class="fxt"></g></svg>';
    return h;
  }
  function bar(o) {
    o = o || {};
    return '<div class="mbar">' +
      (o.who ? '<div class="mwho" style="--st:' + (TONE[o.who] || "#f1be48") + '"><img src="' + ART + SEATICON[o.who] + '" alt=""><b>' + o.who + "</b>" + (o.face || "") + "</div>" : "<div class=\"mwho\"></div>") +
      '<div class="mvp">' + vpi("usa") + '<b data-vp>' + (o.vp == null ? 12 : o.vp) + "</b></div>" +
      '<div class="mres"><div class="msup">' + COIN + '<b data-sup>' + (o.sup == null ? 20 : o.sup) + '</b></div><div class="mrp">' + BEAKER + '<b data-rp>' + (o.rp == null ? 3 : o.rp) + "</b></div></div></div>";
  }

  /* ---------- the player for one scene box ---------- */
  function api(root, rm, tone) {
    var svg = root.querySelector("svg.msvg"), fxl = svg && svg.querySelector(".fxl"), fxt = svg && svg.querySelector(".fxt"), NS = "http://www.w3.org/2000/svg";
    var cur = root.querySelector(".mcur");
    var A = {rm: rm};
    function u(id) { return root.querySelector('[data-u="' + id + '"]'); }
    function el(tag, attrs, parent, html) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; (parent || fxl).appendChild(e); return e; }
    function later(e, ms) { setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, ms); }
    function upos(id) { var g = u(id); return [+g.getAttribute("data-x"), +g.getAttribute("data-y")]; }
    function cellXY(c) { return typeof c === "string" ? upos(c) : xy(c); }
    function rel(t) {
      var a = root.getBoundingClientRect(), k = a.width / root.offsetWidth || 1, b = t.getBoundingClientRect();
      return [(b.left - a.left) / k + b.width / k / 2, (b.top - a.top) / k + b.height / k / 2];
    }
    function target(t) {
      if (typeof t !== "string") return root.querySelector('.hx[data-c="' + t[0] + "," + t[1] + '"]');
      if (t.slice(0, 2) === "u:") return u(t.slice(2)).querySelector(".bg");
      return root.querySelector(t);
    }
    A.u = u; A.root = root;
    A.cur = function (t) { if (rm || !cur) return; var e = target(t); if (!e) return; var p = rel(e); cur.classList.add("on"); cur.style.transform = "translate(" + p[0] + "px," + p[1] + "px)"; cur._p = p; };
    A.curOff = function () { if (cur) cur.classList.remove("on"); };
    A.click = function (right) {
      if (rm || !cur || !cur._p) return;
      var r = document.createElement("i"); r.className = "rip" + (right ? " r" : ""); r.style.left = cur._p[0] + "px"; r.style.top = cur._p[1] + "px";
      if (right) r.innerHTML = "<b>Right click</b>";
      root.appendChild(r); later(r, 900);
    };
    A.act = function (i) {
      var s = root.closest(".slide"); if (!s) return;
      [].forEach.call(s.querySelectorAll(".acts li"), function (li, j) { li.classList.toggle("on", j === i); li.classList.toggle("done", i < 0 ? false : j < i); });
    };
    A.sel = function (id, on) { u(id).classList.toggle("sel", on); };
    A.face = function (id, to) {
      var g = u(id); if (!g.getAttribute("data-air")) return; var p = upos(id), q = cellXY(to);
      if (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) < 1) return;
      g.querySelector(".rot").style.transform = "rotate(" + Math.round(Math.atan2(q[0] - p[0], -(q[1] - p[1])) * 180 / Math.PI) + "deg)";
    };
    A.arrow = function (id, to, col, dash) {
      var p = upos(id), q = cellXY(to), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
      var a = [p[0] + ux * 24, p[1] + uy * 24], b = [q[0] - ux * 14, q[1] - uy * 14];
      var g = el("g", {"class": "ord" + (dash ? " dash" : ""), "data-for": id, style: "--tc:" + (col || tone)});
      el("path", {d: "M" + a[0].toFixed(1) + " " + a[1].toFixed(1) + "L" + b[0].toFixed(1) + " " + b[1].toFixed(1), pathLength: "100"}, g);
      var hx = b[0] + ux * 4, hy = b[1] + uy * 4;
      el("path", {"class": "hd", d: "M" + hx.toFixed(1) + " " + hy.toFixed(1) + "L" + (hx - ux * 16 - uy * 9).toFixed(1) + " " + (hy - uy * 16 + ux * 9).toFixed(1) + "L" + (hx - ux * 16 + uy * 9).toFixed(1) + " " + (hy - uy * 16 - ux * 9).toFixed(1) + "Z"}, g);
      return g;
    };
    A.ghost = function (id, to, col) { if (typeof to === "string") return; el("polygon", {"class": "ghost", "data-for": id, points: pts(to[0], to[1], 0.8), style: "--tc:" + (col || tone)}); };
    A.unorder = function (id) { [].forEach.call(svg.querySelectorAll('[data-for="' + id + '"]'), function (e) { e.parentNode.removeChild(e); }); };
    A.reticle = function (to, col) {
      var q = cellXY(to), g = el("g", {"class": "ret", style: "--tc:" + (col || tone) + ";transform:translate(" + q[0] + "px," + q[1] + "px)"});
      el("g", {"class": "rs"}, g, '<circle r="26"/><path d="M0 -36v14M0 36v-14M-36 0h14M36 0h-14"/>');
      return g;
    };
    A.move = function (id, to, ms) {
      var g = u(id), q = cellXY(to); A.unorder(id); A.face(id, to);
      g.style.transitionDuration = (ms || 1600) + "ms"; g.style.transform = "translate(" + q[0] + "px," + q[1] + "px)";
      g.setAttribute("data-x", q[0]); g.setAttribute("data-y", q[1]); if (typeof to !== "string") g.setAttribute("data-c", to[0] + "," + to[1]);
      if (svg.classList.contains("autofog")) setTimeout(A.sight, Math.round((ms || 1600) * 0.6));
    };
    /* auto fog: clear what every living unit of yours sees now and show the enemy units standing there */
    A.sight = function () {
      var cells = [];
      [].forEach.call(svg.querySelectorAll(".u.usa:not(.hid):not(.dead)"), function (g) {
        var c = g.getAttribute("data-c").split(",").map(Number); cells = cells.concat(near(c, +g.getAttribute("data-see") || 2));
      });
      A.clear(cells);
    };
    A.clear = function (cells) {
      var hit = {};
      cells.forEach(function (c) { var k = c[0] + "," + c[1]; hit[k] = 1; var f = svg.querySelector('.fg[data-c="' + k + '"]'); if (f) f.classList.add("clr"); });
      [].forEach.call(svg.querySelectorAll(".u.china.hid"), function (g) { if (hit[g.getAttribute("data-c")]) A.reveal(g.getAttribute("data-u")); });
    };
    A.reveal = function (id) { var g = u(id); g.classList.remove("hid"); g.classList.add("pop"); };
    A.show = function (id) { A.reveal(id); };
    A.kill = function (id) { u(id).classList.add("dead"); };
    A.boom = function (at, big) {
      if (rm) return; var q = cellXY(at), g = el("g", {"class": "boom" + (big ? " big" : ""), style: "transform:translate(" + q[0] + "px," + q[1] + "px)"}, fxt);
      el("circle", {r: 30, "class": "b1"}, g); el("circle", {r: 18, "class": "b2"}, g); el("circle", {r: 40, "class": "b3"}, g); later(g, 1300);
    };
    A.tracer = function (a, b, col) {
      if (rm) return; var p = cellXY(a), q = cellXY(b);
      var e = el("path", {"class": "trc", d: "M" + p[0] + " " + p[1] + "L" + q[0] + " " + q[1], pathLength: "100", style: "--tc:" + (col || "#fde68a")}, fxt); later(e, 900);
    };
    A.float = function (at, txt, col, dy, vp) {
      if (rm) return; var q = cellXY(at);
      var e = el("text", {"class": "flt", x: q[0], y: q[1] - 30 + (dy || 0), style: "--tc:" + (col || "#f1be48")}, fxt); e.textContent = txt; later(e, 2200);
      if (vp) { var w = 0; try { w = e.getComputedTextLength(); } catch (x) {} var g = el("svg", {"class": "flt vpfx " + vp, viewBox: "0 0 24 24", width: 26, height: 26, x: q[0] + w / 2 + 5, y: q[1] - 50 + (dy || 0)}, fxt); g.innerHTML = vp === "sup" ? '<circle cx="12" cy="12" r="10.5" fill="#f1be48"/><text x="12" y="17.5" text-anchor="middle" font-size="16" font-weight="900" fill="#1b1b1d" stroke="none">$</text>' : VPP; later(g, 2200); }
    };
    A.ring = function (at, k, col, cls) {
      var q = cellXY(at);
      return el("circle", {"class": "rng " + (cls || ""), cx: q[0], cy: q[1], r: (k * W + W * 0.45).toFixed(1), style: "--tc:" + (col || tone)});
    };
    A.patch = function (c, k, cls) {
      var g = el("g", {"class": "patch " + (cls || "")});
      near(c, k).forEach(function (x) { el("polygon", {points: pts(x[0], x[1], 0.97)}, g); });
      return g;
    };
    A.rm1 = function (sel) { [].forEach.call(svg.querySelectorAll(sel), function (e) { e.parentNode.removeChild(e); }); };
    A.tint = function (cells, cls) { cells.forEach(function (c) { var e = svg.querySelector('.hx[data-c="' + c[0] + "," + c[1] + '"]'); if (e) e.classList.add(cls); }); };
    A.line = function (a, b, cls) { var p = cellXY(a), q = cellXY(b); return el("path", {"class": cls || "boomln", d: "M" + p[0] + " " + p[1] + "L" + q[0] + " " + q[1], pathLength: "100"}); };
    A.fuel = function (id, v) { var f = u(id).querySelector(".ff"); if (f) f.style.transform = "scaleX(" + v + ")"; };
    A.drop = function (fromId, to, garId) {
      var p = upos(fromId), q = cellXY(to);
      if (rm) { A.reveal(garId); return; }
      var g = el("g", {"class": "chute", style: "transform:translate(" + p[0] + "px," + (p[1] - 10) + "px)"}, fxt,
        '<path class="cn" d="M-16 -18a16 12 0 0 1 32 0z"/><path class="cl" d="M-16 -18L0 0M16 -18L0 0M0 -18V0"/><rect x="-5" y="0" width="10" height="9" rx="2"/>');
      setTimeout(function () { g.style.transform = "translate(" + q[0] + "px," + (q[1] - 4) + "px)"; }, 40);
      setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); A.reveal(garId); }, 1300);
    };
    A.cls = function (sel, c, on) { [].forEach.call(root.querySelectorAll(sel), function (e) { e.classList.toggle(c, on !== false); }); };
    A.base = function (id) { var b = svg.querySelector('[data-b="' + id + '"]'); if (b) { b.classList.remove("hid"); b.classList.add("pop"); } };
    A.html = function (sel, h) { var e = root.querySelector(sel); if (e) e.innerHTML = h; };
    A.set = function (sel, txt) { var e = root.querySelector(sel); if (e) e.textContent = txt; };
    A.count = function (sel, to, ms) {
      var e = root.querySelector(sel); if (!e) return; var from = parseFloat(e.textContent) || 0;
      if (rm || !ms) { e.textContent = to; return; }
      var t0 = performance.now(); e.classList.add("bump");
      (function step(t) { var k = Math.min(1, (t - t0) / ms); e.textContent = Math.round(from + (to - from) * k); if (k < 1) requestAnimationFrame(step); else setTimeout(function () { e.classList.remove("bump"); }, 300); })(t0);
    };
    A.pop = function (sel, txt, col) {
      if (rm) return; var e = root.querySelector(sel); if (!e) return; var p = rel(e);
      var f = document.createElement("i"); f.className = "hflt"; f.style.left = p[0] + "px"; f.style.top = (p[1] + 44) + "px"; if (col) f.style.color = col; f.textContent = txt;
      root.appendChild(f); later(f, 2000);
    };
    return A;
  }

  /* a timeline: T.w(ms) waits, T.d(fn) adds a step */
  function TL() { var s = [], t = 0, o = {w: function (ms) { t += ms; return o; }, d: function (fn) { s.push([t, fn]); return o; }, steps: s, end: function () { return t; }}; return o; }
  /* the usual order: select the unit, right click the cell, the arrow and ghost draw */
  function order(T, id, to, o) {
    o = o || {};
    T.d(function (a) { a.cur("u:" + id); }).w(800).d(function (a) { a.click(); a.sel(id, true); }).w(550)
      .d(function (a) { a.cur(o.aim || to); }).w(850)
      .d(function (a) { a.click(1); a.arrow(id, to, o.col); a.ghost(id, to, o.col); if (o.aim) a.reticle(o.aim, o.col); }).w(800)
      .d(function (a) { a.sel(id, false); });
  }
  function overUsa(c, r) { return c >= 4; }

  /* ---------- the scenes ---------- */
  var FACE = {};
  function faceOf(seat) { return FACE[seat] ? FACE[seat]() : ""; }
  var S = {};

  /* A2: the ISR drone and the early warning jet push the fog back, the A2 designates the HQ-9 it found (strikes on it
     hit more often; 21 Dec 2026, gameplay review), then a decoy leaves the ISR Operations Center and drives over
     home land (a unit since 23 Dec 2026) */
  S.a2 = {
    html: function () {
      return bar({who: "A2", face: faceOf("A2")}) + '<div class="mmap">' + mapSvg({fog: overUsa, units: [
        {id: "rq4", t: "drone", s: "usa", at: [1, 4, 0, 6], lb: "RQ-4"}, {id: "e3", t: "awacs", s: "usa", at: [1, 2], lb: "E-3G"},
        {id: "hq9", t: "sam", s: "china", at: [7, 2], lb: "HQ-9", hid: 1}, {id: "j20", t: "fighter", s: "china", at: [5, 0], lb: "J-20", hid: 1},
        {id: "j20b", t: "fighter", s: "china", at: [8, 4], lb: "J-20", hid: 1},
        {id: "dec", t: "sam", s: "usa", at: [1, 3, 0, 6], lb: "Patriot", tag: "DECOY", dec: 1, hid: 1}]}) + "</div>";
    },
    tl: function (T) {
      T.d(function (a) { a.act(0); }).w(300);
      order(T, "rq4", [5, 3]);
      T.d(function (a) { a.move("rq4", [5, 3], 2200); }).w(1100).d(function (a) { a.clear(near([3, 3], 2)); }).w(1100)
        .d(function (a) { a.clear(near([5, 3], 2)); a.float("hq9", "Spotted", "#fb923c"); }).w(1200)
        .d(function (a) { a.act(1); });
      order(T, "e3", [3, 1]);
      T.d(function (a) { a.move("e3", [3, 1], 1800); }).w(1800).d(function (a) { a.ring("e3", 3, null, "grow"); a.clear(near([3, 1], 3)); a.float("j20", "Spotted", "#fb923c"); }).w(1700)
        .d(function (a) { a.act(2); a.cur("u:hq9"); }).w(900)
        .d(function (a) { a.click(); a.reticle("hq9", TONE.A2); }).w(500)
        .d(function (a) { a.float("hq9", "Designated: 70% becomes 85%", TONE.A2, 86); }).w(2000)
        .d(function (a) { a.act(3); a.reveal("dec"); }).w(900);
      order(T, "dec", [1, 6]);
      T.d(function (a) { a.move("dec", [1, 6], 1800); }).w(2000)
        .d(function (a) { a.float([1, 6], "China sees a Patriot", "#fb923c", -18); a.curOff(); }).w(1800);
    }
  };

  /* A3 (21 Dec 2026, gameplay review): the F-22 goes on Hunt (bombers and support first), the F-35A flies SEAD and
     silences the HQ-9, and the B-2 strikes it. Moves are real: F-22 and F-35A 4 cells, B-2 3, H-6K 3. The HQ-9 sits
     next to China's Main Base. */
  function pick(T, card, opt) {
    T.d(function (a) { a.cls(card, "on"); }).w(700)
      .d(function (a) { a.cur(card + ' [data-p="' + opt + '"]'); }).w(800)
      .d(function (a) { a.click(); a.cls(card + " .spc span", "pick", false); a.cls(card + ' [data-p="' + opt + '"]', "pick"); }).w(900)
      .d(function (a) { a.cls(card, "on", false); });
  }
  S.a3 = {
    html: function () {
      return bar({who: "A3", face: faceOf("A3"), vp: 12}) + '<div class="mmap">' + mapSvg({fog: "auto", units: [
        {id: "f22", t: "fighter", s: "usa", at: [1, 2], lb: "F-22"}, {id: "f35", t: "fighter", s: "usa", at: [4, 6], lb: "F-35A"},
        {id: "b2", t: "wing", s: "usa", at: [6, 7], lb: "B-2"},
        {id: "h6k", t: "bomber", s: "china", at: [4, 1], lb: "H-6K"}, {id: "j20", t: "fighter", s: "china", at: [6, 2], lb: "J-20"},
        {id: "hq9", t: "sam", s: "china", at: [10, 6], lb: "HQ-9", seen: 1}]}) + "</div>" +
        '<div class="mover sampos taskc" data-card="task"><p class="sph">F-22 task</p><div class="spc two">' +
          '<span data-p="s" class="pick"><b>Sweep</b><small>Enemy fighters first</small></span><span data-p="h"><b>Hunt</b><small>Bombers and support first</small></span></div></div>' +
        '<div class="mover sampos taskc" data-card="load"><p class="sph">F-35A loadout</p><div class="spc">' +
          '<span data-p="a" class="pick"><b>Air-to-air</b><small>Shoots aircraft</small></span><span data-p="k"><b>Strike</b><small>Hits the ground</small></span><span data-p="d"><b>SEAD</b><small>Silences a SAM</small></span></div></div>' +
        '<div class="mday">The day resolves</div>';
    },
    tl: function (T) {
      T.d(function (a) { a.act(0); a.cur("u:f22"); }).w(800).d(function (a) { a.click(); a.sel("f22", true); });
      pick(T, '[data-card="task"]', "h");
      T.d(function (a) { a.cur([5, 2]); }).w(850)
        .d(function (a) { a.click(1); a.arrow("f22", [5, 2]); a.ghost("f22", [5, 2]); }).w(800)
        .d(function (a) { a.sel("f22", false); a.act(1); a.cur("u:f35"); }).w(800).d(function (a) { a.click(); a.sel("f35", true); });
      pick(T, '[data-card="load"]', "d");
      T.d(function (a) { a.cur([8, 6]); }).w(850)
        .d(function (a) { a.click(1); a.arrow("f35", [8, 6]); a.ghost("f35", [8, 6]); a.ring([8, 6], 2, null, "grow sead"); }).w(1100)
        .d(function (a) { a.float([8, 6], "SEAD reach: 2 cells", TONE.A3, -40); }).w(1200)
        .d(function (a) { a.sel("f35", false); a.act(2); });
      order(T, "b2", [9, 7], {aim: [10, 6]});
      T.d(function (a) { a.act(3); a.curOff(); a.rm1(".rng.sead"); a.cls(".mday", "on"); }).w(1300)
        .d(function (a) { a.cls(".mday", "on", false); a.move("f22", [5, 2], 1700); a.move("f35", [8, 6], 1700); a.move("b2", [9, 7], 2000); }).w(1900)
        /* air-to-air first: on Hunt the F-22 goes for the bomber, and one hit damages it so it heads home */
        .d(function (a) { a.tracer("f22", "h6k"); }).w(300).d(function (a) { a.boom("h6k"); a.float("h6k", "Hunt: bomber first", TONE.A3); }).w(1700)
        .d(function (a) { a.move("h6k", [7, 0], 900); a.float([9, 1], "Damaged: heads home", "#fcd34d"); }).w(1700)
        /* SEAD: the anti-radiation missile silences the HQ-9's radar for the day */
        .d(function (a) { a.tracer("f35", "hq9", "#e2e8f0"); }).w(300).d(function (a) { a.cls('[data-u="hq9"]', "off"); a.float("hq9", "SILENCED", "#e5e7eb"); }).w(2300)
        /* the silenced SAM can't shoot at the B-2 on its way in */
        .d(function (a) { a.tracer("b2", "hq9", "#fde68a"); }).w(300).d(function (a) { a.boom("hq9", 1); a.rm1(".ret"); a.cls('[data-u="hq9"]', "off", false); a.kill("hq9"); }).w(500)
        .d(function (a) { a.float("hq9", "HQ-9 destroyed: +1", "#4ade80", 0, "usa"); a.count("[data-vp]", 13, 700); }).w(2200);
    }
  };

  /* DIRMOBFOR: the tanker refuels the fighter and the bomber, the airlifter lands a garrison on Tavu Atoll */
  S.mob = {
    html: function () {
      return bar({who: "DIRMOBFOR", face: faceOf("DIRMOBFOR")}) + '<div class="mmap">' + mapSvg({fog: "auto", units: [
        {id: "kc46", t: "tanker", s: "usa", at: [0, 3], lb: "KC-46"}, {id: "c17", t: "heavy", s: "usa", at: [1, 3], lb: "C-17"},
        {id: "f22", t: "fighter", s: "usa", at: [4, 2], lb: "F-22", fuel: 0.2}, {id: "b2", t: "wing", s: "usa", at: [3, 4], lb: "B-2", fuel: 0.3},
        {id: "gar", t: "flag", s: "usa", at: [4, 5, 18, 2], lb: "Garrison", hid: 1}]}) + "</div>" +
        '<div class="mpill" data-pill>C-17 cargo: <b>1 garrison</b></div>';
    },
    tl: function (T) {
      T.d(function (a) { a.act(0); }).w(300);
      order(T, "kc46", [3, 3]);
      T.d(function (a) { a.move("kc46", [3, 3], 1600); }).w(1800)
        .d(function (a) { a.act(1); a.curOff(); a.line("kc46", "f22"); a.line("kc46", "b2"); }).w(500)
        .d(function (a) { a.fuel("f22", 1); a.fuel("b2", 1); }).w(1300)
        .d(function (a) { a.float("f22", "REFUELED", "#4ade80"); a.float("b2", "REFUELED", "#4ade80"); a.rm1(".boomln"); }).w(1500)
        .d(function (a) { a.act(2); });
      order(T, "c17", [4, 5, -14, 0]);
      T.d(function (a) { a.cls("[data-pill]", "on"); }).w(1300).d(function (a) { a.cls("[data-pill]", "yes"); a.set("[data-pill] b", "locked in"); }).w(1000)
        .d(function (a) { a.cls("[data-pill]", "on", false); a.curOff(); a.move("c17", [4, 5, -14, 0], 1800); }).w(1900)
        .d(function (a) { a.drop("c17", [4, 5, 18, 2], "gar"); }).w(1400)
        .d(function (a) { a.float([4, 5], "Garrison landed", "#93c5fd"); }).w(2300)
        .d(function (a) { a.tint([[4, 5], [5, 6]], "held"); a.float([4, 5], "Next day: island held", "#60a5fa"); }).w(1200)
        .d(function (a) { a.float("c17", "Back to base tomorrow to load", "#93c5fd"); }).w(2000);
    }
  };

  /* a small Force Development window (rows A2, A3, DIRMOBFOR, A4/A7, A6; columns Buildings, Units, Research) */
  var FD = [
    ["A2", "b-isr", "ISR Ops Center", [["rq4", "RQ-4"], ["e3", "E-3G"], ["it-decoy", "Decoy"]], [["u-sensor", "Sensor fusion"], ["u-pattern", "Pattern analysis"]]],
    ["A3", "b-sqops", "Squadron Ops", [["f22", "F-22"], ["cca", "CCA"]], [["u-lraam", "Long-range missiles"], ["u-pods", "Targeting pods"]]],
    ["DIRMOBFOR", "b-amh", "Air Mobility Hangar", [["c17", "C-17"], ["garrison-usa", "Garrison"]], [["u-boom", "Tanker boom"], ["u-lift", "Strategic airlift"]]],
    ["A4/A7", "b-ces", "Civil Engineers", [["patriot", "Patriot"]], [["u-agile", "Agile logistics"], ["u-erint", "Longer-range SAMs"]]],
    ["A6", "b-cyops", "Cyber Ops Center", [], [["u-constellation", "Constellation"], ["u-hardnet", "Hardened networks"]]]
  ];
  var BUILT = {"b-isr": 1, "b-ces": 1};
  function fdTile(k, name, st, cls) {
    return '<div class="ft ' + (cls || "") + '" data-t="' + k + '"><img src="' + ART + (/^base-/.test(k) ? k + ".svg" : k + ".webp") + '" alt=""><span>' + name + "</span>" +
      (st === "lock" ? '<em class="lk">&#128274;</em>' : st === "built" ? '<em class="bt">&#10003; Built</em>' : "") + '<em class="ol">On list</em></div>';
  }
  function fdHtml(full) {
    var heads = '<div class="fdh"><span></span><b>Buildings<small>A4/A7 approves</small></b><b>Units<small>JFACC approves</small></b><b>Research<small>A5/A9 approves</small></b></div>';
    return '<div class="fdwin' + (full ? " full" : "") + '"><div class="fdtop"><b>Force Development</b><span class="msup">' + COIN + '<b data-sup>20</b></span><span class="mrp">' + BEAKER + "<b data-rp>3</b></span></div>" + heads +
      FD.map(function (r) {
        var built = BUILT[r[1]];
        return '<div class="fdr" data-row="' + r[0] + '" style="--st:' + TONE[r[0]] + '"><div class="fdband">' + (full ? faceOf(r[0]) : "") + "<b>" + r[0] + "</b></div>" +
          '<div class="fdc' + (r[0] === "A4/A7" ? " two" : "") + '">' + fdTile(r[1], r[2], built ? "built" : "", "bld") + (r[0] === "A4/A7" ? fdTile("base-op-usa", "Outpost", "", "bld") : "") + "</div>" +
          '<div class="fdc">' + r[3].map(function (t) { return fdTile(t[0], t[1], built ? "" : "lock"); }).join("") + "</div>" +
          '<div class="fdc">' + r[4].map(function (t) { return fdTile(t[0], t[1], built ? "" : "lock"); }).join("") + "</div></div>";
      }).join("") + "</div>";
  }

  /* A4/A7 (Captain Russell, 21 Dec 2026): lock in a SAM's posture (Hit and Run), it fires and slips to the next cell,
     the A4/A7 hands it a reload, approves the A3's building request, then places an Outpost (22 Dec 2026). Moves are real: a Patriot moves up to 2 cells. */
  S.a4 = {
    html: function () {
      return bar({who: "A4/A7", face: faceOf("A4/A7")}) + '<div class="mmap">' + mapSvg({fog: "auto", bases: ["umain", "uo1", "cmain"], hidBases: ["uo1"], units: [
        {id: "pat", t: "sam", s: "usa", at: [1, 4, 0, 6], lb: "Patriot"}, {id: "wz7", t: "drone", s: "china", at: [6, 1], lb: "WZ-7"}]}) + "</div>" +
        '<div class="mover sampos"><p class="sph">Patriot posture</p><div class="spc">' +
          '<span data-p="s"><b>Enhanced Sensors</b><small>Sees 1 cell farther</small></span><span data-p="t"><b>Stealth</b><small>Hidden until it shoots</small></span><span data-p="h"><b>Hit and Run</b><small>Moves after it fires</small></span></div>' +
          '<button type="button" class="lockp" tabindex="-1">Lock in Hit and Run</button>' +
          '<div class="mpips"><span>Missiles</span><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><em data-mis>4 of 4</em><button type="button" class="rl" tabindex="-1">Reload today</button></div></div>' +
        '<div class="mover fdpop">' + fdHtml(false) +
        '<div class="fdask"><div class="req"><img src="' + ART + 'seat-a3.svg" alt=""><span>The A3 asks for</span><b>Squadron Operations</b><em>' + COIN + ' 4</em></div>' +
        '<div class="btns"><button type="button" class="ok" tabindex="-1">Approve</button><button type="button" class="no" tabindex="-1">Deny</button></div></div></div>';
    },
    tl: function (T) {
      T.d(function (a) { a.act(0); a.cls(".sampos", "on"); }).w(700)
        .d(function (a) { a.cur('.sampos [data-p="h"]'); }).w(800).d(function (a) { a.click(); a.cls('.sampos [data-p="h"]', "pick"); }).w(600)
        .d(function (a) { a.cur(".sampos .lockp"); }).w(700).d(function (a) { a.click(); a.cls(".sampos .lockp", "done"); a.cls('.sampos [data-p="s"],.sampos [data-p="t"]', "dim"); a.curOff(); }).w(900)
        .d(function (a) { a.ring("pat", 2, null, "grow sam"); a.move("wz7", [3, 4], 1500); }).w(1500)
        .d(function (a) { a.tracer("pat", "wz7", "#93c5fd"); a.cls(".sampos .mpips i:nth-of-type(4)", "on", false); a.html("[data-mis]", "3 of 4"); }).w(300)
        .d(function (a) { a.boom("wz7"); a.kill("wz7"); a.float("wz7", "Shot down", "#4ade80"); }).w(1000)
        .d(function (a) { a.move("pat", [1, 5], 700); a.float("pat", "Hit and Run", "#f1be48"); }).w(1300)
        .d(function (a) { a.act(1); a.cur(".sampos .rl"); }).w(900).d(function (a) { a.click(); a.cls(".sampos .rl", "done"); }).w(600)
        .d(function (a) { a.cls(".sampos .mpips i", "on"); a.html("[data-mis]", "4 of 4"); a.float("pat", "Reloaded", "#4ade80"); }).w(1200)
        .d(function (a) { a.curOff(); a.cls(".sampos", "on", false); a.act(2); a.cls(".fdpop", "on"); }).w(900)
        .d(function (a) { a.cls('.fdpop .ft[data-t="b-sqops"]', "ask"); a.cls(".fdask", "on"); }).w(1300)
        .d(function (a) { a.cur(".fdask .ok"); }).w(900).d(function (a) { a.click(); a.cls(".fdask .ok", "pick"); }).w(500)
        .d(function (a) { a.cls('.fdpop .ft[data-t="b-sqops"]', "ask", false); a.cls('.fdpop .ft[data-t="b-sqops"]', "onl"); a.count("[data-sup]", 16, 700); a.pop(".mbar .msup", "-4", "#f1be48"); }).w(1100)
        .d(function (a) { a.cls('.fdpop .fdr[data-row="A3"] .fdc .ft', "unl"); }).w(1500)
        .d(function (a) { a.curOff(); a.cls(".fdpop", "on", false); a.act(3); a.tint([[0, 0], [0, 1], [1, 1], [0, 5], [0, 6], [1, 6], [0, 7]], "okc"); }).w(900)
        .d(function (a) { a.cur([1, 1]); }).w(900).d(function (a) { a.click(); a.cls(".hx.okc", "okc", false); a.base("uo1"); a.count("[data-sup]", 11, 700); a.pop(".mbar .msup", "-5", "#f1be48"); }).w(1200)
        .d(function (a) { a.curOff(); a.float([1, 1], "+2 a day", "#f1be48", -24, "sup"); }).w(2400);
    }
  };

  /* A6: the satellite photo of a hex patch shows the enemy there right now, then a Cyber Attack takes the HQ-9
     offline for the day (Captain Russell, 21 Dec 2026, gameplay review: cyber shuts networks down, it doesn't crash jets) */
  S.a6 = {
    html: function () {
      return bar({who: "A6", face: faceOf("A6")}) + '<div class="mmap">' + mapSvg({fog: function (c) { return c >= 5; }, units: [
        {id: "f22", t: "fighter", s: "usa", at: [2, 3], lb: "F-22"},
        {id: "kj", t: "awacs", s: "china", at: [8, 3], lb: "KJ-500", hid: 1}, {id: "hq9", t: "sam", s: "china", at: [9, 2], lb: "HQ-9", hid: 1},
        {id: "h6k", t: "bomber", s: "china", at: [9, 4], lb: "H-6K", hid: 1}]}) + "</div>" +
        '<div class="myu"><small>Your units</small><div class="yc" data-yc="sat"><img src="' + ART + 'kh11.webp" alt=""><b>Satellite</b></div><div class="yc" data-yc="cy"><img src="' + ART + 'cmt.webp" alt=""><b>Cyber team</b></div></div>' +
        '<div class="mpill" data-pill>Satellite photo: <b>sent to the JFACC</b></div>' + '<div class="mday">The day resolves</div>';
    },
    tl: function (T) {
      var prev;
      T.d(function (a) { a.act(0); a.cur('[data-yc="sat"]'); }).w(900).d(function (a) { a.click(); a.cls('[data-yc="sat"]', "on"); }).w(600)
        .d(function (a) { a.act(1); a.cur([6, 4]); prev = a.patch([6, 4], 1, "prev"); }).w(900)
        .d(function (a) { if (prev && prev.parentNode) prev.parentNode.removeChild(prev); a.cur([8, 3]); prev = a.patch([8, 3], 1, "prev"); }).w(1000)
        .d(function (a) { a.click(); a.cls("[data-pill]", "on"); }).w(1300)
        .d(function (a) { a.cls("[data-pill]", "yes"); a.set("[data-pill] b", "approved"); }).w(900)
        .d(function (a) { a.act(2); a.curOff(); a.cls("[data-pill]", "on", false); a.cls('[data-yc="sat"]', "on", false); a.rm1(".patch.prev"); a.patch([8, 3], 1, "shot"); }).w(900)
        .d(function (a) { a.clear(near([8, 3], 1)); }).w(700)
        .d(function (a) { a.float([8, 3], "3 enemy units, right now", "#e07ad0", -26); }).w(1800)
        .d(function (a) { a.act(3); a.cur('[data-yc="cy"]'); }).w(900).d(function (a) { a.click(); a.cls('[data-yc="cy"]', "on"); a.html("[data-pill]", 'Cyber Attack: <b>sent to the JFACC</b>'); a.cls("[data-pill]", "yes", false); }).w(600)
        .d(function (a) { a.cur("u:hq9"); }).w(900).d(function (a) { a.click(); a.tint(near([9, 2], 1), "cyhit"); a.cls("[data-pill]", "on"); }).w(1200)
        .d(function (a) { a.cls("[data-pill]", "yes"); a.set("[data-pill] b", "approved"); }).w(900)
        .d(function (a) { a.curOff(); a.cls("[data-pill]", "on", false); a.cls('[data-yc="cy"]', "on", false); a.cls(".mday", "on"); }).w(1300)
        .d(function (a) { a.cls(".mday", "on", false); a.float([9, 2], "CYBER ATTACK", "#ef4054", -30); }).w(700)
        .d(function (a) { a.cls('[data-u="hq9"]', "off"); a.float("hq9", "SAM offline today", "#e07ad0"); }).w(2600);
    }
  };

  /* a small Analysis Window: tabs, a VP trend (ours and theirs) and a forces table */
  function awHtml() {
    var us = [12, 14, 17, 18, 22], cn = [12, 15, 16, 19, 21];
    function line(v, col) { return '<polyline fill="none" stroke="' + col + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" points="' + v.map(function (y, i) { return (20 + i * 95) + "," + (150 - (y - 10) * 9); }).join(" ") + '"/>'; }
    return '<div class="mover awwin"><div class="awh"><b>Analysis Window</b><span>Days 1 to 5</span></div>' +
      '<div class="awt"><i data-aw="trends" class="t1">Trends</i><i data-aw="forces" class="t2">Forces</i><i>Economy</i><i>Islands</i><i>Intel</i></div>' +
      '<div class="awb t1"><svg viewBox="0 0 420 165"><line x1="10" y1="150" x2="410" y2="150" stroke="#3a3d48"/>' + line(cn, "#fb923c") + line(us, "#60a5fa") + "</svg>" +
      '<div class="awk"><span style="--c:#60a5fa">' + vpi("usa") + ' Ours 22</span><span style="--c:#fb923c">' + vpi("china") + ' Enemy 21</span></div></div>' +
      '<div class="awb t2"><table><tr><th>Type</th><th>Alive</th><th>Lost</th><th>Destroyed</th></tr><tr><td>Fighters</td><td>3</td><td>1</td><td>2</td></tr><tr><td>Bombers</td><td>1</td><td>0</td><td>0</td></tr><tr><td>ISR</td><td>2</td><td>0</td><td>1</td></tr><tr><td>SAMs</td><td>3</td><td>1</td><td>0</td></tr></table></div></div>';
  }

  /* the five main efforts (the game's tiles) */
  var ME = [["f-burn", "Afterburners"], ["f-research", "Research"], ["f-isr", "Intelligence"], ["f-logistics", "Logistics"], ["f-protect", "Force protection"]];
  /* A5/A9: picks and locks the main effort, then approves a research request */
  S.a5 = {
    html: function () {
      return bar({who: "A5/A9", face: faceOf("A5/A9"), rp: 5}) +
        '<div class="meb" data-meb><img src="' + ART + 'f-isr.webp" alt=""><span><small>Main effort</small><b>Intelligence</b></span></div>' +
        '<div class="mmap">' + mapSvg({fog: function (c, r) { return !near([2, 3], 3).concat(near([2, 5], 2)).some(function (x) { return x[0] === c && x[1] === r; }) && c > 1; }, units: [
          {id: "rq4", t: "drone", s: "usa", at: [3, 3], lb: "RQ-4"}, {id: "f22", t: "fighter", s: "usa", at: [2, 5], lb: "F-22"},
          {id: "h6k", t: "bomber", s: "china", at: [7, 3], lb: "H-6K", hid: 1}, {id: "hq9", t: "sam", s: "china", at: [7, 2], lb: "HQ-9", hid: 1}]}) + "</div>" +
        '<div class="mover metiles"><small>Main effort: pick one for today</small><div class="mer">' +
        ME.map(function (m) { return '<div class="met" data-me="' + m[0] + '"><img src="' + ART + m[0] + '.webp" alt=""><b>' + m[1] + "</b></div>"; }).join("") +
        '</div><button type="button" class="lockin" tabindex="-1">Lock in</button></div>' +
        '<div class="mover apcard sm"><div class="aph">Awaiting Approval/Denial</div>' +
        '<div class="apr" style="--st:' + TONE.A2 + '"><img src="' + ART + 'u-sensor.webp" alt=""><span><b>Sensor fusion</b><small>Research &middot; from A2</small></span><em class="rp">' + BEAKER + ' 4</em><button type="button" class="ok" tabindex="-1">Approve</button><button type="button" class="no" tabindex="-1">Deny</button></div>' +
        '<button type="button" class="confirm" tabindex="-1">Confirm 1 decision</button></div>' + awHtml();
    },
    tl: function (T) {
      T.d(function (a) { a.act(0); a.cls(".metiles", "on"); }).w(900)
        .d(function (a) { a.cur('[data-me="f-isr"]'); }).w(900).d(function (a) { a.click(); a.cls('[data-me="f-isr"]', "pick"); a.cls("[data-meb]", "on"); a.cls("[data-meb]", "pend"); }).w(900)
        .d(function (a) { a.cur(".metiles .lockin"); }).w(800).d(function (a) { a.click(); a.cls("[data-meb]", "pend", false); a.cls(".metiles", "on", false); a.curOff(); }).w(700)
        .d(function (a) { a.ring("rq4", 4, "#b9d45a", "grow"); a.clear(near([3, 3], 4)); a.float("rq4", "Sees 2 farther", "#b9d45a"); }).w(2000)
        .d(function (a) { a.act(1); a.cls(".apcard", "on"); }).w(900)
        .d(function (a) { a.cur(".apcard .ok"); }).w(800).d(function (a) { a.click(); a.cls(".apcard .ok", "pick"); }).w(600)
        .d(function (a) { a.cur(".apcard .confirm"); }).w(800).d(function (a) { a.click(); a.count("[data-rp]", 1, 600); a.pop(".mbar .mrp", "-4", "#c4b5fd"); a.cls(".apcard .apr", "done"); }).w(1300)
        .d(function (a) { a.curOff(); a.cls(".apcard", "on", false); }).w(700)
        .d(function (a) { a.act(2); a.cls(".awwin", "on"); }).w(1300)
        .d(function (a) { a.cur('.awwin [data-aw="forces"]'); }).w(800).d(function (a) { a.click(); a.cls(".awwin", "t2"); }).w(1500)
        .d(function (a) { a.cur('.awwin [data-aw="trends"]'); }).w(800).d(function (a) { a.click(); a.cls(".awwin", "t2", false); }).w(2000)
        .d(function (a) { a.curOff(); a.cls(".awwin", "on", false); }).w(900);
    }
  };

  /* JFACC: the Awaiting Approval/Denial card with the other seats' requests, after locking in the COA */
  var REQ = [["garrison-usa", "Island garrison at the USA Main Base", "DIRMOBFOR", 2, 1], ["it-decoy", "Decoy at the USA Main Base", "A2", 2, 1], ["kh11", "Satellite photo", "A6", 0, 1],
    ["f22", "F-22 Raptor", "A3", 7, 1], ["cca", "CCA wingman", "A3", 3, 0]];
  S.jf = {
    html: function () {
      return bar({who: "JFACC", face: faceOf("JFACC"), sup: 20}) + '<div class="mmap dim">' + mapSvg({fog: "auto", units: [
        {id: "c17", t: "heavy", s: "usa", at: [3, 5], lb: "C-17"}, {id: "f22", t: "fighter", s: "usa", at: [3, 2], lb: "F-22"}]}) + "</div>" +
        '<div class="mover apcard on wide"><div class="aph">Awaiting Approval/Denial</div>' +
        REQ.map(function (q, i) {
          return '<div class="apr" data-r="' + i + '" style="--st:' + TONE[q[2]] + '"><img src="' + ART + q[0] + '.webp" alt=""><span><b>' + q[1] + "</b><small><i></i>from " + q[2] + "</small></span>" +
            (q[3] ? '<em class="sp">' + COIN + " " + q[3] + "</em>" : '<em class="sp na">Action</em>') +
            '<button type="button" class="ok" tabindex="-1">Approve</button><button type="button" class="no" tabindex="-1">Deny</button></div>';
        }).join("") +
        '<div class="apf"><span class="left">' + COIN + ' <b data-left>20</b> left</span><button type="button" class="confirm" tabindex="-1">Confirm 5 decisions</button></div></div>' +
        '<div class="mover coapick on"><small>Decision: lock in one COA for the mission</small><div class="cpr">' +
        [["coa-sweep", "Sweep, then seize", "Port Selang"], ["coa-hop", "Island hop", "Tavu Atoll first"], ["coa-base", "Strike their base", "Their Main Base"]].map(function (c, i) { return '<div class="cpc" data-coa="' + i + '"><img src="' + ART + c[0] + '.svg" alt=""><b>COA ' + (i + 1) + ": " + c[1] + "</b><small>" + c[2] + "</small></div>"; }).join("") +
        '</div><button type="button" class="lockin" tabindex="-1">Lock in COA</button></div>' +
        '<div class="stamp">COA locked in</div>';
    },
    tl: function (T) {
      var left = 20;
      T.d(function (a) { a.act(0); a.cls(".apcard", "on", false); }).w(700)
        .d(function (a) { a.cur('.coapick [data-coa="1"]'); }).w(900).d(function (a) { a.click(); a.cls('.coapick [data-coa="1"]', "pick"); }).w(700)
        .d(function (a) { a.cur(".coapick .lockin"); }).w(800).d(function (a) { a.click(); a.cls(".coapick .cpc:not(.pick)", "dimc"); a.cls(".stamp", "on"); }).w(1500)
        .d(function (a) { a.curOff(); a.cls(".stamp", "on", false); a.cls(".coapick", "on", false); a.cls(".apcard", "on"); }).w(700);
      REQ.forEach(function (q, i) {
        var b = q[4] ? "ok" : "no";
        T.d(function (a) { a.cls('.apr[data-r="' + i + '"]', "look"); a.cur('.apr[data-r="' + i + '"] .' + b); if (i === 0) a.act(1); if (i === 1) a.act(2); }).w(750)
          .d(function (a) { a.click(); a.cls('.apr[data-r="' + i + '"] .' + b, "pick"); a.cls('.apr[data-r="' + i + '"]', "look", false); if (q[4] && q[3]) { left -= q[3]; a.count("[data-left]", left, 400); } }).w(500);
      });
      T.d(function (a) { a.cur(".apcard .confirm"); }).w(800)
        .d(function (a) { a.click(); a.cls(".apcard .apr", "done"); a.count("[data-sup]", 9, 700); a.pop(".mbar .msup", "-11", "#f1be48"); }).w(1300)
        .d(function (a) { a.curOff(); }).w(2400);
    }
  };

  /* ---------- snapshot playthrough ---------- */
  var STEPS = [["Mission analysis", "A5/A9"], ["Traits", "A5/A9"], ["Main Base", "A5/A9"], ["Build COAs", "A5/A9"], ["Enemy COAs", "A5/A9"], ["Decision", "JFACC"], ["Perk", "A5/A9"]];
  S.plan = {
    html: function () {
      return '<div class="ptabs">' + STEPS.map(function (s, i) { return '<div class="ptab" data-st="' + i + '"><i>' + (i + 1) + "</i><b>" + s[0] + "</b><small>" + s[1] + "</small></div>"; }).join("") + "</div>" +
        '<div class="mmap plan">' + mapSvg({bases: ["umain"], hidBases: ["umain"], names: 1}) + "</div>" +
        '<img class="pflag u" src="' + ART + 'flag-usa.webp" alt=""><img class="pflag c" src="' + ART + 'flag-china.webp" alt="">' +
        '<div class="mover pmis"><small>Mission</small><b>Hold the islands through day 10</b></div>' +
        '<div class="mover pcoas">' + [["Island hop", "#22d3ee", "coa-hop"], ["Strike their base", "#a78bfa", "coa-base"], ["Turtle defense", "#b9d45a", "coa-turtle"]].map(function (c, i) {
          return '<div class="pcoa" data-coa="' + i + '" style="--cc:' + c[1] + '"><img src="' + ART + c[2] + '.svg" alt=""><b>' + c[0] + "</b>" + (i === 0 ? "<em>Recommended</em>" : "") + "</div>";
        }).join("") + '<button type="button" class="lockin" tabindex="-1">Lock in COA</button></div>' +
        '<div class="mover ptr">' + [["t-decentral.webp", "Decentralized execution"], ["t-fastres.webp", "Rapid fielding"], ["patriot.webp", "Missile defense"]].map(function (c) { return '<div class="pcoa" style="--cc:#60a5fa"><img src="' + ART + c[0] + '" alt=""><b>' + c[1] + "</b></div>"; }).join("") + "</div>" +
        '<div class="mover ptr pperk">' + [["perk-seize-usa", "Hold on landing"], ["perk-air-usa", "Aces"], ["perk-isr-usa", "Second look"]].map(function (c, i) { return '<div class="pcoa" data-perk="' + i + '" style="--cc:#60a5fa"><img src="' + ART + c[0] + '.svg" alt=""><b>' + c[1] + "</b></div>"; }).join("") + "</div>" +
        '<div class="mover pew"><span class="ml">Most likely</span><span class="md">Most dangerous</span></div>';
    },
    tl: function (T) {
      function tab(i) { return function (a) { a.act(i); a.cls(".ptab", "on", false); a.cls('.ptab[data-st="' + i + '"]', "on"); for (var j = 0; j < i; j++) a.cls('.ptab[data-st="' + j + '"]', "done"); }; }
      T.d(tab(0)).w(300).d(function (a) { a.tint(near([0, 3], 1).concat([[0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [0, 4], [0, 5], [0, 6], [0, 7], [2, 3]]).filter(function (c) { return kind(c[0], c[1]) === "usa"; }), "home-u"); }).w(200)
        .d(function (a) { var cs = []; for (var r = 0; r < ROWS; r++) for (var c = 8; c < COLS; c++) if (kind(c, r) === "china") cs.push([c, r]); a.tint(cs, "home-c"); a.cls(".pflag", "on"); a.cls(".pmis", "on"); }).w(2200)
        .d(tab(1)).d(function (a) { a.cls(".pmis", "on", false); a.cls(".ptr:not(.pperk)", "on"); }).w(2000)
        .d(tab(2)).d(function (a) { a.cls(".ptr", "on", false); var cs = []; for (var r = 0; r < ROWS; r++) for (var c = 0; c < 3; c++) if (kind(c, r) === "usa") cs.push([c, r]); a.tint(cs, "okc"); }).w(900)
        .d(function (a) { a.cur([1, 3]); }).w(900).d(function (a) { a.click(); a.base("umain"); }).w(900).d(function (a) { a.curOff(); })
        .d(function (a) { a.cls(".hx.okc", "okc", false); }).w(600)
        .d(tab(3)).d(function (a) { a.cls(".pcoas", "on"); }).w(500)
        .d(function (a) { a.line([1, 3], [4, 5], "carr a"); }).w(400).d(function (a) { a.line([1, 3], [9, 4], "carr b"); }).w(400).d(function (a) { a.line([1, 3], [3, 2], "carr c"); }).w(1600)
        .d(tab(4)).d(function (a) { a.cls(".pcoas", "on", false); a.cls(".pew", "on"); a.float([10, 4], "?", "#fb923c", 34); a.line([10, 4], [7, 2], "earr ml"); }).w(600)
        .d(function (a) { a.line([10, 4], [5, 6], "earr md"); }).w(1900)
        .d(tab(5)).d(function (a) { a.cls(".pew", "on", false); a.cls(".pcoas", "on"); a.cls(".pcoas", "dec"); a.cur(".pcoas .lockin"); }).w(1100)
        .d(function (a) { a.click(); a.cls(".pcoas", "locked"); a.rm1(".carr.b"); a.rm1(".carr.c"); a.rm1(".earr"); a.curOff(); }).w(1800)
        .d(tab(6)).d(function (a) { a.cls(".pcoas", "on", false); a.cls(".pperk", "on"); }).w(700)
        .d(function (a) { a.cur('.pperk [data-perk="0"]'); }).w(900).d(function (a) { a.click(); a.cls(".pperk", "locked"); a.curOff(); }).w(2400);
    }
  };

  S.map = {
    html: function () {
      return '<div class="mover fdpop mapfd">' + fdHtml(false) + '</div><div class="gtop"><button type="button" class="fdbtn" tabindex="-1" data-h="fd">Force Development</button>' +
        '<div class="mvp" data-h="vp">' + vpi("usa") + '<b data-vp>12</b></div>' +
        '<div class="mres"><div class="msup" data-h="sup">' + COIN + '<b data-sup>20</b></div><div class="mrp" data-h="rp">' + BEAKER + '<b data-rp>3</b></div></div></div>' +
        '<div class="gbody"><div class="gsel" data-h="sel"><small>Selected</small><div class="gs0">Left click a unit</div><div class="gs1"><img src="' + ART + 'f22.webp" alt=""><b>F-22 Raptor</b><span>Move 4 &middot; Fuel range 5</span><span>Vision 2</span></div></div>' +
        '<div class="mmap">' + mapSvg({fog: function (c) { return c >= 7; }, units: [
          {id: "f22", t: "fighter", s: "usa", at: [2, 3], lb: "F-22"}, {id: "rq4", t: "drone", s: "usa", at: [3, 5], lb: "RQ-4"}, {id: "pat", t: "sam", s: "usa", at: [1, 1], lb: "Patriot"},
          {id: "gar", t: "flag", s: "usa", at: [4, 5, 16, 0], lb: "Garrison"}, {id: "j20", t: "fighter", s: "china", at: [6, 0], lb: "J-20"}]}) + "</div>" +
        '<div class="gact"><small>Actions available</small>' + [["f-isr", "Main effort"], ["kh11", "Satellite"], ["cmt", "Cyber"], ["a-mark", "Target designation"]].map(function (x) { return '<div class="ga"><img src="' + ART + x[0] + '.webp" alt=""><b>' + x[1] + "</b></div>"; }).join("") + "</div></div>";
    },
    tl: function (T) {
      function hl(k, i) { return function (a) { a.act(i); a.cls("[data-h]", "hl", false); if (k) a.cls('[data-h="' + k + '"]', "hl"); }; }
      T.d(hl("vp", 0)).w(900).d(function (a) { a.count("[data-vp]", 14, 500); a.pop('[data-h="vp"]', "+2 island held", "#4ade80"); }).w(1800)
        .d(hl("sup", 1)).w(800).d(function (a) { a.pop('[data-h="sup"]', "+9 at day end", "#f1be48"); }).w(1600)
        .d(hl("rp", 2)).w(800).d(function (a) { a.pop('[data-h="rp"]', "+2 at day end", "#c4b5fd"); }).w(1600)
        .d(hl("sel", 3)).d(function (a) { a.cur("u:f22"); }).w(800).d(function (a) { a.click(); a.sel("f22", true); a.cls(".gsel", "on"); }).w(700)
        .d(function (a) { a.cur([5, 2]); }).w(800).d(function (a) { a.click(1); a.arrow("f22", [5, 2], "#a984f0"); a.ghost("f22", [5, 2], "#a984f0"); }).w(1500)
        .d(hl("fd", 4)).d(function (a) { a.cur(".fdbtn"); a.sel("f22", false); }).w(1000).d(function (a) { a.click(); a.curOff(); a.cls(".mapfd", "on"); }).w(1800)
        .d(function (a) { a.cls('.mapfd .fdr[data-row="A2"] .fdc .ft', "unl"); }).w(2400).d(function (a) { a.cls(".mapfd", "on", false); }).w(600);
    }
  };

  S.fd = {
    html: function () {
      return '<div class="fdwrap">' + fdHtml(true) + '<div class="fddet"><div class="d0">Tap any tile</div><div class="d1"><img src="' + ART + 'b-sqops.webp" alt=""><small>Building</small><b>Squadron Operations</b>' +
        '<dl><dt>Cost</dt><dd>' + COIN + ' 4</dd><dt>Bought by</dt><dd>A3</dd><dt>Approved by</dt><dd>A4/A7</dd><dt>Unlocks</dt><dd>F-22, CCA, long-range missiles</dd></dl>' +
        '<button type="button" class="add" tabindex="-1">Add to the buy list</button></div></div></div>';
    },
    tl: function (T) {
      T.d(function (a) { a.act(0); }).w(200);
      FD.forEach(function (r) { T.d(function (a) { a.cls(".fdr", "hl", false); a.cls('.fdr[data-row="' + r[0] + '"]', "hl"); }).w(450); });
      T.d(function (a) { a.cls(".fdr", "hl", false); a.act(1); a.cur('.ft[data-t="b-sqops"]'); }).w(900)
        .d(function (a) { a.click(); a.cls('.ft[data-t="b-sqops"]', "pick"); a.cls('.fdr[data-row="A3"] .fdc .ft:not(.bld)', "rel"); a.cls(".fddet", "on"); }).w(1800)
        .d(function (a) { a.act(2); a.cur(".fddet .add"); }).w(900).d(function (a) { a.click(); a.cls('.ft[data-t="b-sqops"]', "onl"); a.cls(".fddet .add", "done"); a.set(".fddet .add", "On the buy list"); }).w(1500)
        .d(function (a) { a.act(3); a.curOff(); a.cls(".fdh b", "hl"); }).w(2600);
    }
  };

  /* fog of war: the day resolves, the jets fly, the fog clears where they see */
  var SEEN = near([2, 3], 2).concat(near([2, 5], 2));
  S.fog = {
    html: function () {
      return bar({vp: 14}) + '<div class="mmap">' + mapSvg({fog: function (c, r) { return c > 0 && !SEEN.some(function (x) { return x[0] === c && x[1] === r; }); }, units: [
        {id: "f22", t: "fighter", s: "usa", at: [2, 3], lb: "F-22"}, {id: "rq4", t: "drone", s: "usa", at: [2, 5], lb: "RQ-4"},
        {id: "yy20", t: "tanker", s: "china", at: [8, 3], lb: "YY-20", hid: 1}, {id: "hq9", t: "sam", s: "china", at: [7, 2], lb: "HQ-9", hid: 1},
        {id: "h6k", t: "bomber", s: "china", at: [8, 6], lb: "H-6K", hid: 1}, {id: "y20", t: "heavy", s: "china", at: [10, 1], lb: "Y-20", hid: 1}]}) + "</div>" +
        '<div class="mday">Day 3 resolves</div>';
    },
    tl: function (T) {
      var F = [[3, 3], [4, 3], [5, 3], [6, 3]], D = [[3, 5], [4, 5], [5, 5], [6, 5]];
      T.d(function (a) { a.act(0); a.cls(".mday", "on"); }).w(1500).d(function (a) { a.cls(".mday", "on", false); a.act(1); });
      F.forEach(function (c, i) {
        T.d(function (a) { a.move("f22", c, 650); a.move("rq4", D[i], 650); }).w(650).d(function (a) { a.clear(near(c, 2)); a.clear(near(D[i], 2)); }).w(250);
      });
      T.w(400).d(function (a) { a.act(2); ["yy20", "hq9", "h6k"].forEach(function (id) { a.ring(id, 0, "#fb923c", "spot"); }); a.float("yy20", "Spotted", "#fb923c"); }).w(2800);
    }
  };

  S.debrief = {
    html: function () {
      var us = [12, 14, 17, 18, 22, 24, 27, 31, 35, 41], cn = [12, 15, 16, 19, 21, 25, 27, 29, 33, 36];
      function line(v) { return v.map(function (y, i) { return (i ? "L" : "M") + (20 + i * 46) + " " + (190 - y * 4); }).join(""); }
      return '<div class="aar"><div class="aarh"><b>After action review</b><span>Led by the A9</span></div>' +
        '<div class="aarres" data-k="0"><span class="u">USA ' + vpi("usa") + ' 41</span><i>vs</i><span class="c">China ' + vpi("china") + ' 36</span><em>USA wins</em></div>' +
        '<div class="aarg"><div class="aarc" data-k="1"><small>Victory Points by day</small><svg viewBox="0 0 450 200"><path class="ax" d="M20 190H440"/>' +
        '<path class="lu" pathLength="100" d="' + line(us) + '"/><path class="lc" pathLength="100" d="' + line(cn) + '"/></svg></div>' +
        '<div class="aarm" data-k="2"><small>Plan vs what happened</small><div class="mmap">' + mapSvg({}) + "</div></div></div>" +
        '<div class="aarn" data-k="3"><div class="nw"><small>Went well</small>Took Tavu Atoll on day 2</div><div class="nb2"><small>Didn\'t go well</small>Lost two F-22s to SAMs on day 5</div></div></div>';
    },
    tl: function (T) {
      T.d(function (a) { a.act(0); a.cls('[data-k="0"]', "on"); }).w(1500)
        .d(function (a) { a.act(1); a.cls('[data-k="1"]', "on"); }).w(2200)
        .d(function (a) { a.act(2); a.cls('[data-k="2"]', "on"); }).w(400)
        .d(function (a) { a.line([1, 3], [6, 2], "carr plan"); }).w(900)
        .d(function (a) { a.line([1, 3], [4, 5], "carr real"); a.float([4, 5], "What happened", "#60a5fa", 70); a.float([6, 2], "Plan", "#f1be48", 70); }).w(1800)
        .d(function (a) { a.act(3); a.cls('[data-k="3"]', "on"); }).w(2600);
    }
  };

  /* ---------- running ---------- */
  var RUN = [];
  function rmq() { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function play(box, onRender) {
    var sc = S[box.getAttribute("data-mock")]; if (!sc) return;
    var tone = TONE[box.getAttribute("data-seat")] || "#f1be48", rm = rmq(), timers = [];
    var job = {stop: function () { timers.forEach(clearTimeout); timers = []; }};
    RUN.push(job);
    function draw() { box.innerHTML = sc.html() + '<div class="mcur"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2v18l4.6-4.2 3.1 6.6 3-1.4-3.1-6.5H18z"/></svg></div>'; box.classList.toggle("rm", rm); if (onRender) onRender(); }
    function cycle(first) {
      if (!first && document.documentElement.classList.contains("editing")) { timers.push(setTimeout(cycle, 1500)); return; }
      if (!first) draw();
      var T = TL(); sc.tl(T); var a = api(box, rm, tone);
      if (rm) { T.steps.forEach(function (s) { try { s[1](a); } catch (e) {} }); a.curOff(); return; }
      T.steps.forEach(function (s) { timers.push(setTimeout(function () { s[1](a); }, s[0])); });
      timers.push(setTimeout(cycle, T.end() + 1200));
    }
    draw(); if (rm) { cycle(true); return; }
    timers.push(setTimeout(function () { cycle(true); }, 1100));
  }
  window.SFMock = {
    html: function (key, seat, cls) { return '<div class="mock ' + (cls || "") + '" data-mock="' + key + '"' + (seat ? ' data-seat="' + seat + '"' : "") + "></div>"; },
    start: function (stage, onRender) { [].forEach.call(stage.querySelectorAll("[data-mock]"), function (b) { play(b, onRender); }); },
    stop: function () { RUN.forEach(function (j) { j.stop(); }); RUN = []; },
    face: function (seat, fn) { FACE[seat] = fn; },
    TONE: TONE, SEATICON: SEATICON
  };
})();
