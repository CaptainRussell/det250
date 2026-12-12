/* Storm Front: the one-screen test mode (week 1).
   Both sides' orders are given on this one screen, then Resolve turn runs the engine. Switch
   between the USA and China views to see each side's fog of war; the White Cell view shows the
   whole truth. From week 2 the same engine runs on the White Cell laptop and each seat gets only
   its own side's view over a room code. Saved in localStorage d250-storm-front-test-v1. */
(function () {
"use strict";
var E = window.SFEngine, U = E.UNITS, SC = E.SCENARIO;
var KEY = "d250-storm-front-test-v1";
var SEATS = [["A2", "A2 / ISR"], ["A3", "A3 / Combat Ops"], ["DIRMOBFOR", "DIRMOBFOR"], ["A4/A7", "A4/A7 / Logistics and Mission Support"], ["A6", "A6 / Cyber and Space"]];
var NAME = E.SIDE_NAME;

var S = load() || fresh();
function fresh() {
  return {game: E.newGame({seed: Math.floor(Math.random() * 1e9)}), orders: {usa: blank(), china: blank()},
    view: "usa", sel: null, pick: null, events: [], showMoves: false, hl: null};
}
function blank() { return {units: {}, cyber: null, sat: null, mainEffort: null, posture: {}, repair: []}; }
function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); return s && s.game && s.game.v === 1 ? s : null; } catch (e) { return null; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify({game: S.game, orders: S.orders, view: S.view, events: S.events, showMoves: S.showMoves})); } catch (e) {} }

var $ = function (id) { return document.getElementById(id); };
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function unit(id) { return E.unitById(S.game, id); }
function side() { return S.view === "white" ? null : S.view; }
function ord(id) { var o = S.orders[side()].units; return o[id] || (o[id] = {}); }
function endOf(u) { var o = S.orders[u.side].units[u.id]; return o && o.to ? o.to : [u.x, u.y]; }
function sec(p) { return E.sectorOf(p[0], p[1]); }

/* ---------- top bar ---------- */
function drawTop() {
  var g = S.game;
  $("turnTxt").textContent = g.over ? "Game over: " + (g.winner === "draw" ? "a draw" : NAME[g.winner] + " wins") : "Turn " + g.turn + " of " + g.turns;
  [].forEach.call(document.querySelectorAll("#viewSeg button"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === S.view)); });
  $("score").innerHTML = E.SIDES.map(function (s) {
    return '<span class="sc ' + s + '"><b>' + NAME[s] + "</b> " + g.vp[s] + " VP <small>" + g.supply[s] + " supply</small></span>";
  }).join("");
  $("resolveBtn").disabled = g.over;
}

/* ---------- the map ---------- */
var CELL = 44;
function isLandCell(x, y) {
  return !!(E.baseAt(S.game, x, y) || E.islandAt(x, y) || SC.coast.usa.concat(SC.coast.china).some(function (r) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; }));
}
function drawMap() {
  var g = S.game, sd = side(), v = sd ? E.view(g, sd) : null, sel = S.sel ? unit(S.sel) : null;
  var reach = {}, pickable = {}, satArea = sd && S.orders[sd].sat;
  if (sel && sel.alive && sd && sel.side === sd && !S.pick) E.moveCells(g, sel).forEach(function (c) { reach[c[0] + "," + c[1]] = true; });
  if (S.pick && sel) {
    var e = endOf(sel), r = S.pick === "strike" ? 1 : (U[sel.type].salvoRange || 0);
    for (var x = 0; x < SC.w; x++) for (var y = 0; y < SC.h; y++) if (E.dist(e[0], e[1], x, y) <= r) pickable[x + "," + y] = true;
  }
  if (S.pick === "sat") for (var px = 0; px <= SC.w - 4; px++) for (var py = 0; py <= SC.h - 4; py++) pickable[px + "," + py] = true;
  /* what to draw in each cell */
  var at = {};
  function put(x, y, h) { (at[x + "," + y] = at[x + "," + y] || []).push(h); }
  var shown = sd ? v.units.concat(v.enemies) : g.units.filter(function (u) { return u.alive && u.x != null; });
  shown.forEach(function (u) { if (u.x != null) put(u.x, u.y, chip(u, false, sel && sel.id === u.id)); });
  if (sd) v.ghosts.forEach(function (gh) { put(gh.x, gh.y, chip(gh, true)); });
  var hit = {};
  S.events.forEach(function (ev) { if ((ev.k === "kill" || ev.k === "lost" || ev.k === "crater") && ev.at) hit[ev.at[0] + "," + ev.at[1]] = ev.k; });
  var html = "";
  for (var yy = 0; yy < SC.h; yy++) for (var xx = 0; xx < SC.w; xx++) {
    var k = xx + "," + yy, cls = ["cell"], b = E.baseAt(g, xx, yy), isl = E.islandAt(xx, yy), inner = "";
    if (isLandCell(xx, yy)) cls.push("land");
    if (isl) cls.push("island");
    if (xx % 4 === 0) cls.push("sx"); if (yy % 4 === 0) cls.push("sy");
    if (sd && !v.cells[k]) cls.push("fog");
    if (reach[k]) cls.push("reach");
    if (pickable[k]) cls.push("pickable");
    if (S.hl && S.hl[0] === xx && S.hl[1] === yy) cls.push("hl");
    if (satArea && xx >= satArea[0] && xx < satArea[0] + 4 && yy >= satArea[1] && yy < satArea[1] + 4) cls.push("sat");
    if (xx % 4 === 0 && yy % 4 === 0) inner += '<span class="stag">' + E.sectorOf(xx, yy) + "</span>";
    if (b) {
      var bv = sd ? v.bases.filter(function (q) { return q.id === b.id; })[0] : b;
      cls.push("base", b.side);
      inner += '<span class="btag ' + (bv.runway === "cratered" ? "crater" : "") + '">' + (b.kind === "main" ? "MAIN" : b.name.indexOf("North") >= 0 ? "N" : "S") + "</span>";
    }
    if (isl && isl.cells[0][0] === xx && isl.cells[0][1] === yy) {
      var hold = g.islands[isl.id].holder;
      inner += '<span class="itag' + (hold ? " " + hold : "") + '">' + esc(isl.short || isl.name) + "</span>";
    }
    if (hit[k]) inner += '<span class="boom" title="Something was destroyed here last turn">✕</span>';
    var list = at[k] || [];
    inner += '<span class="chips">' + list.slice(0, list.length > 2 ? 1 : 2).join("") + (list.length > 2 ? '<span class="more" title="Tap to step through them">+' + (list.length - 1) + "</span>" : "") + "</span>";
    html += '<button type="button" class="' + cls.join(" ") + '" data-x="' + xx + '" data-y="' + yy + '" aria-label="' + cellLabel(xx, yy, b, isl, list.length) + '">' + inner + "</button>";
  }
  $("map").innerHTML = html + overlay();
}
function cellLabel(x, y, b, isl, n) {
  return "Cell " + E.sectorOf(x, y) + " (" + x + ", " + y + ")" + (b ? ", " + b.name : "") + (isl ? ", " + isl.name : "") + (n ? ", " + n + " units" : "");
}
function chip(u, ghost, picked) {
  var d = U[u.type], s = u.side || (S.view === "usa" ? "china" : "usa");
  var hp = !ghost && u.hp < d.hp ? '<i class="hp">' + u.hp + "</i>" : "";
  var t = (ghost ? "Last seen turn " + u.turn + ": " : "") + NAME[s] + " " + (u.label || d.short) + (u.parked ? ", on the ramp" : "") + (d.sam ? ", " + (u.mode === "silent" ? "silent" : "active") : "");
  return '<span class="chip ' + s + (ghost ? " ghost" : "") + (picked ? " picked" : "") + (u.parked ? " parked" : "") +
    '" title="' + esc(t) + '">' + esc(d.short) + hp + (ghost ? '<i class="age">T' + u.turn + "</i>" : "") + "</span>";
}
/* planned moves and targets for the side on screen */
function overlay() {
  var sd = side(); if (!sd) return "";
  var lines = "", c = CELL, mid = function (p) { return [(p[0] + .5) * c, (p[1] + .5) * c]; };
  Object.keys(S.orders[sd].units).forEach(function (id) {
    var u = unit(id), o = S.orders[sd].units[id]; if (!u || !u.alive) return;
    var a = mid([u.x, u.y]), e = endOf(u), b = mid(e);
    if (o.to && (e[0] !== u.x || e[1] !== u.y)) lines += '<line class="mv" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" marker-end="url(#arr)"/>';
    if (o.strike) { var t = mid([o.strike.x, o.strike.y]); lines += '<line class="st" x1="' + b[0] + '" y1="' + b[1] + '" x2="' + t[0] + '" y2="' + t[1] + '"/><circle class="st" cx="' + t[0] + '" cy="' + t[1] + '" r="13"/>'; }
    if (o.salvo) { var s = mid([o.salvo.x, o.salvo.y]); lines += '<line class="sv" x1="' + b[0] + '" y1="' + b[1] + '" x2="' + s[0] + '" y2="' + s[1] + '"/><circle class="sv" cx="' + s[0] + '" cy="' + s[1] + '" r="15"/>'; }
  });
  return '<svg class="ov" width="' + SC.w * c + '" height="' + SC.h * c + '" aria-hidden="true"><defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#f1be48"/></marker></defs>' + lines + "</svg>";
}

function onCell(x, y) {
  var g = S.game, sd = side(), sel = S.sel ? unit(S.sel) : null;
  S.hl = null;
  if (S.pick && sd) {
    if (S.pick === "sat") { S.orders[sd].sat = [Math.min(x, SC.w - 4), Math.min(y, SC.h - 4)]; S.pick = null; return render(); }
    var e = endOf(sel), o = ord(sel.id);
    if (S.pick === "strike" && E.dist(e[0], e[1], x, y) <= 1) o.strike = {x: x, y: y, target: firstTarget(sd, x, y)};
    if (S.pick === "salvo" && E.dist(e[0], e[1], x, y) <= U[sel.type].salvoRange) o.salvo = {x: x, y: y, target: firstTarget(sd, x, y), n: (o.salvo && o.salvo.n) || 1};
    S.pick = null; return render();
  }
  if (sel && sd && sel.side === sd && sel.alive && !(x === sel.x && y === sel.y) &&
      E.moveCells(g, sel).some(function (c) { return c[0] === x && c[1] === y; }) && !ownAt(sd, x, y, true).length) {
    var oo = ord(sel.id); delete oo.escort; oo.to = [x, y];
    if (oo.drop && !E.islandAt(x, y)) delete oo.drop;
    return render();
  }
  /* select (cycling through) the units in the cell */
  var mine = sd ? ownAt(sd, x, y) : g.units.filter(function (u) { return u.alive && u.x === x && u.y === y; });
  if (!mine.length) { if (sel && sd && sel.side === sd && x === sel.x && y === sel.y) { delete ord(sel.id).to; } else S.sel = null; return render(); }
  var i = sel ? mine.indexOf(sel) : -1;
  S.sel = mine[(i + 1) % mine.length].id;
  render();
}
function ownAt(sd, x, y, onlyIfNoMove) {
  if (onlyIfNoMove) return [];
  return S.game.units.filter(function (u) { return u.alive && u.side === sd && u.x === x && u.y === y; });
}
function firstTarget(sd, x, y) {
  var v = E.view(S.game, sd);
  var t = v.enemies.filter(function (u) { return u.x === x && u.y === y && (!U[u.type].kind || U[u.type].kind !== "air" || u.parked); })
    .sort(function (a, b) { return U[b.type].cost - U[a.type].cost; })[0];
  return t ? t.id : null;
}

/* ---------- the orders panel ---------- */
function drawPanel() {
  var sd = side(), g = S.game, p = $("panel");
  if (!sd) return drawWhite(p);
  var V = E.validate(g, sd, S.orders[sd]), sel = S.sel ? unit(S.sel) : null, h = "";
  h += '<h2 class="ph"><span class="dot ' + sd + '"></span>' + NAME[sd] + " orders, turn " + g.turn + "</h2>";
  if (g.over) h += '<p class="note">The game is over. Reset Everything starts a new one.</p>';
  if (V.errors.length) h += '<ul class="errs">' + V.errors.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul>";
  if (sel && sel.side === sd && sel.alive) h += unitCard(sel, sd);
  else if (sel && sel.alive) h += enemyCard(sel);
  h += teamCard(sd);
  h += unitList(sd);
  p.innerHTML = h;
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
  if (d.sam) s.push(["SAM", d.sam + ", " + d.samRange + " cells" + (d.vsMissile ? ", +1 vs missiles" : "")]);
  return '<div class="stats">' + s.map(function (q) { return "<span><small>" + q[0] + "</small>" + q[1] + "</span>"; }).join("") + "</div>";
}
function unitCard(u, sd) {
  var d = U[u.type], o = S.orders[sd].units[u.id] || {}, e = endOf(u), g = S.game, h = '<section class="card ucard">';
  h += '<div class="uh"><span class="chip ' + sd + '">' + esc(d.short) + "</span><div><b>" + esc(u.label) + "</b> <small>" + esc(d.name) + "</small><br><small>" +
    esc(d.role) + " · " + esc(d.seat) + " · " + u.hp + "/" + d.hp + " hp" + (u.x != null ? " · " + sec([u.x, u.y]) + (u.parked ? ", on the ramp" : d.kind === "air" ? ", airborne" : "") : "") + (u.salvos != null ? " · " + u.salvos + " salvo" + (u.salvos === 1 ? "" : "s") : "") + "</small></div></div>";
  h += stats(d);
  if (d.kind === "space") h += '<p class="note">Set its photo area under Team orders. It is overhead on ' + (SC.satPass[sd] === 1 ? "odd" : "even") + " turns.</p>";
  if (d.kind === "cyber") h += '<p class="note">Give its task under Team orders.</p>';
  if (u.x != null && d.move) {
    var al = E.moveAllowance(g, u);
    h += '<p class="note">' + (al ? "Tap a dotted cell to move (up to " + al + "). " : "Can't launch this turn (cratered runway). ") +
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
    var onIsl = E.islandAt(e[0], e[1]);
    h += '<label class="chk"><input type="checkbox" data-act="drop"' + (o.drop ? " checked" : "") + (onIsl ? "" : " disabled") + "> Land a garrison here (2 supply)" + (onIsl ? "" : ", move to an island first") + "</label>";
  }
  var lo = o.loadout || u.loadout;
  if (d.strike && d.kind === "air" && (!d.multirole || lo === "strike")) {
    h += '<div class="row"><button type="button" class="btn sm' + (S.pick === "strike" ? " on" : "") + '" data-act="pick-strike">' + (S.pick === "strike" ? "Tap a target cell" : o.strike ? "Strike: " + sec([o.strike.x, o.strike.y]) : "Pick strike target") + "</button>" +
      (o.strike ? '<button type="button" class="lnk" data-act="clear-strike">Cancel strike</button>' : "") + "</div>";
    if (o.strike) h += targetOdds(u, sd, [o.strike.x, o.strike.y], "strike");
  }
  if (u.salvos) {
    h += '<div class="row"><button type="button" class="btn sm' + (S.pick === "salvo" ? " on" : "") + '" data-act="pick-salvo">' + (S.pick === "salvo" ? "Tap a target cell" : o.salvo ? "Salvo: " + sec([o.salvo.x, o.salvo.y]) : "Fire a cruise missile salvo") + "</button>" +
      (o.salvo ? '<button type="button" class="lnk" data-act="clear-salvo">Cancel salvo</button>' : "") + "</div>";
    if (o.salvo && u.salvos > 1) h += segRow("Salvos", "n", [[1, "1"], [2, "2"]], o.salvo.n || 1);
    if (o.salvo) h += targetOdds(u, sd, [o.salvo.x, o.salvo.y], "salvo");
  }
  if (E.shootsAir({type: u.type, alive: true, parked: false, loadout: lo}) || (d.aa && !d.multirole)) h += airOdds(u, sd, e);
  if (d.sam && (o.mode || u.mode) !== "silent") h += samOdds(u, sd);
  if (Object.keys(o).length) h += '<button type="button" class="lnk" data-act="clear">Clear this unit\'s orders</button>';
  return h + "</section>";
}
function segRow(label, act, opts, cur) {
  return '<div class="fld"><span>' + label + '</span><div class="seg sm">' + opts.map(function (q) {
    return '<button type="button" data-act="' + act + '" data-val="' + q[0] + '" aria-pressed="' + String(String(cur) === String(q[0])) + '">' + q[1] + "</button>"; }).join("") + "</div></div>";
}
function oddsLine(o, label) {
  return '<li><b>' + o.pct + "%</b> " + esc(label) + ' <small>' + o.parts.map(function (p) { return esc(p[0]) + " " + (p[1] > 0 ? "+" : "") + p[1]; }).join(", ") + "</small></li>";
}
function targetOdds(u, sd, cell, kind) {
  var v = E.view(S.game, sd), O = S.orders[sd], e = endOf(u);
  var tg = v.enemies.filter(function (t) { return t.x === cell[0] && t.y === cell[1] && (U[t.type].kind !== "air" || t.parked); });
  var ctx = {mainEffort: O.mainEffort, target: cell, from: e};
  var me = {type: u.type, side: u.side, x: e[0], y: e[1]};
  var rows = tg.map(function (t) { return oddsLine(E.odds(S.game, me, t, kind, ctx), "to hit " + t.label); });
  var b = E.baseAt(S.game, cell[0], cell[1]);
  if (!tg.length && b && b.side !== sd) rows.push(oddsLine(E.odds(S.game, me, {x: cell[0], y: cell[1], type: "garrison"}, kind, ctx), "to crater " + b.name));
  if (kind === "salvo") v.enemies.filter(function (q) { return U[q.type].sam && q.mode !== "silent" && E.dist(q.x, q.y, cell[0], cell[1]) <= U[q.type].samRange; })
    .forEach(function (q) { var io = E.odds(S.game, q, me, "intercept", {salvoStealth: U[u.type].salvoStealth}); rows.push('<li class="them"><b>' + io.pct + "%</b> " + esc(q.label) + " intercepts each salvo</li>"); });
  if (!rows.length) rows.push('<li class="none">Nothing your side can see there yet. Strikes need a target your side can see (an enemy base runway counts, once the ROE allows it).</li>');
  return '<ul class="odds">' + rows.join("") + "</ul>";
}
function airOdds(u, sd, e) {
  var v = E.view(S.game, sd), d = U[u.type], me = {type: u.type, side: u.side, x: e[0], y: e[1], parked: false};
  var near = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && E.dist(e[0], e[1], t.x, t.y) <= (d.aaRange || 1) + 1; });
  if (!near.length) return "";
  return '<p class="sub">Air-to-air against what you can see near where it ends (they may move too):</p><ul class="odds">' + near.map(function (t) {
    var a = E.odds(S.game, me, t, "aa", {mainEffort: S.orders[sd].mainEffort}), r = U[t.type].aa ? E.odds(S.game, t, me, "aa", {}) : null;
    return oddsLine(a, "you hit " + t.label) + (r ? '<li class="them"><b>' + r.pct + "%</b> " + esc(t.label) + " hits you, if it can see you</li>" : "");
  }).join("") + "</ul>";
}
function samOdds(u, sd) {
  var v = E.view(S.game, sd), d = U[u.type];
  var near = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && E.dist(u.x, u.y, t.x, t.y) <= d.samRange + 1; });
  if (!near.length) return "";
  return '<p class="sub">If they stay in range:</p><ul class="odds">' + near.map(function (t) { return oddsLine(E.odds(S.game, u, t, "sam", {mainEffort: S.orders[sd].mainEffort}), "to hit " + t.label); }).join("") + "</ul>";
}
function enemyCard(u) {
  var d = U[u.type];
  return '<section class="card ucard"><div class="uh"><span class="chip ' + u.side + '">' + esc(d.short) + "</span><div><b>" + NAME[u.side] + " " + esc(u.label) + "</b><br><small>" +
    esc(d.name) + " · " + esc(d.role) + " · " + u.hp + "/" + d.hp + " hp</small></div></div>" + stats(d) + "</section>";
}
function teamCard(sd) {
  var g = S.game, O = S.orders[sd], h = '<section class="card"><h3>Team orders</h3>';
  h += '<label class="fld">Main effort <small>(JFACC: +1 to your units\' odds in one sector)</small><select data-act="me"><option value="">None</option>' +
    E.sectors().map(function (s) { return "<option" + (O.mainEffort === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>";
  var cy = O.cyber || {};
  h += segRow("Cyber team", "cyber", [["", "None"], ["jam", "Jam"], ["shield", "Shield"], ["blind", "Blind sat"]], cy.mode || "");
  if (cy.mode === "jam") h += '<label class="fld">Jam sector <select data-act="jamsec">' + E.sectors().map(function (s) { return "<option" + (cy.sector === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>";
  if (E.satTurn(g, sd)) h += '<div class="row"><button type="button" class="btn sm' + (S.pick === "sat" ? " on" : "") + '" data-act="pick-sat">' + (S.pick === "sat" ? "Tap the photo's top left cell" : O.sat ? "Satellite photo: " + E.sectorOf(O.sat[0], O.sat[1]) + " to " + E.sectorOf(O.sat[0] + 3, O.sat[1] + 3) : "Aim the satellite (overhead now)") + "</button></div>";
  else h += '<p class="note">Satellite: not overhead this turn; next pass on turn ' + (g.turn + 1) + ".</p>";
  h += '<div class="bases">';
  Object.keys(g.bases).forEach(function (k) {
    var b = g.bases[k]; if (b.side !== sd) return;
    var rep = O.repair.indexOf(b.id) >= 0;
    h += '<div class="brow"><span><b>' + esc(b.name.replace(NAME[sd] + " ", "")) + "</b> <small>" + (b.runway === "open" ? "runway open" : b.repair ? "repairing" : "cratered") + (b.stock ? ", " + b.stock + " spare salvo" : "") + "</small></span>" +
      '<div class="seg sm">' + ["ready", "dispersed"].map(function (p) { var cur = O.posture[b.id] || b.posture;
        return '<button type="button" data-act="posture" data-base="' + b.id + '" data-val="' + p + '" aria-pressed="' + (cur === p) + '">' + (p === "ready" ? "Ready" : "Dispersed") + "</button>"; }).join("") + "</div>" +
      (b.runway === "cratered" && !b.repair ? '<label class="chk"><input type="checkbox" data-act="repair" data-base="' + b.id + '"' + (rep ? " checked" : "") + "> Repair (2)</label>" : "") + "</div>";
  });
  return h + "</div></section>";
}
function unitList(sd) {
  var g = S.game, h = '<section class="card"><h3>Units</h3>';
  SEATS.forEach(function (st) {
    var us = g.units.filter(function (u) { return u.alive && u.side === sd && (U[u.type].seat === st[0] || (st[0] === "DIRMOBFOR" && u.type === "garrison")); });
    if (!us.length) return;
    h += '<p class="seat">' + st[1] + '</p><div class="ulist">' + us.map(function (u) {
      var o = S.orders[sd].units[u.id] || {}, d = U[u.type], bits = [];
      if (o.to) bits.push("to " + sec(o.to)); if (o.escort) bits.push("escorts " + unit(o.escort).label);
      if (o.strike) bits.push("strike " + sec([o.strike.x, o.strike.y])); if (o.salvo) bits.push("salvo " + sec([o.salvo.x, o.salvo.y]));
      if (o.drop) bits.push("garrison"); if (d.sam) bits.push((o.mode || u.mode) === "silent" ? "silent" : "active");
      return '<button type="button" class="urow' + (S.sel === u.id ? " on" : "") + '" data-sel="' + u.id + '"><span class="chip ' + sd + '">' + esc(d.short) + "</span><span>" + esc(u.label) +
        (u.x != null ? " <small>" + sec([u.x, u.y]) + "</small>" : "") + "</span><small>" + esc(bits.join(", ")) + "</small></button>";
    }).join("") + "</div>";
  });
  return h + "</section>";
}
function drawWhite(p) {
  var g = S.game, h = '<h2 class="ph">White Cell view</h2><p class="note">Everything, with no fog. In a real match only the White Cell laptop shows this; each seat sees only its own side. Orders are given in the USA and China views.</p>';
  h += '<section class="card"><h3>Rules of engagement</h3><label class="chk"><input type="checkbox" data-act="roe"' + (g.roe.homeStrikes ? " checked" : "") +
    "> Strikes on home bases allowed</label><p class=\"note\">Off at the start. From week 3 a random ROE inject turns it on; this switch is for testing.</p></section>";
  h += '<section class="card"><h3>Islands</h3>' + SC.islands.map(function (i) { var hd = g.islands[i.id].holder;
    return '<p class="brow"><span><b>' + esc(i.name) + "</b> <small>" + esc(i.note) + "</small></span><span class=\"hold " + (hd || "") + '">' + (hd ? NAME[hd] : "Not held") + "</span></p>"; }).join("") + "</section>";
  h += '<section class="card"><h3>Match</h3><p class="note">Seed ' + esc(g.seed) + ". The same seed and the same orders always play out the same way.</p></section>";
  p.innerHTML = h;
}

/* ---------- the turn log ---------- */
function drawLog() {
  var shown = S.events.filter(function (e) { return S.showMoves || !e.quiet; });
  $("logTitle").textContent = S.events.length ? "Turn " + S.events[0].turn + " results" : "Last turn";
  $("showMoves").checked = S.showMoves;
  $("log").innerHTML = shown.length ? shown.map(function (e, i) {
    var cls = (e.side || "") + (e.hit === true ? " hit" : "") + (e.k === "kill" || e.k === "lost" ? " kill" : "");
    return '<li class="' + cls + '"' + (e.at ? ' data-at="' + e.at.join(",") + '" tabindex="0"' : "") + ">" + (e.roll ? '<span class="roll">' + e.roll + "</span>" : "") + esc(e.text) + "</li>";
  }).join("") : S.events.length ? '<li class="none">Nothing either side would notice happened. Tick Show moves, refuels and income to see the quiet events.</li>' : '<li class="none">Give orders on both sides, then Resolve turn. Test mode lists every event; in a real match each seat sees only what its side saw.</li>';
}

function render() { drawTop(); drawMap(); drawPanel(); drawLog(); save(); }

/* ---------- events ---------- */
$("viewSeg").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  S.view = b.dataset.v; S.pick = null; if (S.sel && side() && unit(S.sel).side !== side()) S.sel = null; render();
});
$("map").addEventListener("click", function (e) { var c = e.target.closest(".cell"); if (c) onCell(+c.dataset.x, +c.dataset.y); });
$("resolveBtn").addEventListener("click", function () {
  if (S.game.over) return;
  var r = E.resolve(S.game, S.orders);
  S.game = r.state; S.events = r.events; S.orders = {usa: blank(), china: blank()}; S.sel = null; S.pick = null; S.hl = null;
  render();
  document.querySelector(".logbox").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest"});
});
var resetArmed = 0;
$("resetBtn").addEventListener("click", function () {
  var b = this;
  if (Date.now() - resetArmed > 3000) { resetArmed = Date.now(); b.textContent = "Press again to reset"; setTimeout(function () { b.textContent = "Reset Everything"; }, 3000); return; }
  resetArmed = 0; b.textContent = "Reset Everything"; var v = S.view; S = fresh(); S.view = v; render();
});
$("showMoves").addEventListener("change", function () { S.showMoves = this.checked; render(); });
$("log").addEventListener("click", function (e) { var li = e.target.closest("li[data-at]"); if (!li) return; S.hl = li.dataset.at.split(",").map(Number); drawMap(); });
$("log").addEventListener("keydown", function (e) { if (e.key === "Enter") { var li = e.target.closest("li[data-at]"); if (li) { S.hl = li.dataset.at.split(",").map(Number); drawMap(); } } });
$("panel").addEventListener("click", function (e) {
  var t = e.target.closest("[data-act],[data-sel]"); if (!t || t.tagName === "SELECT" || t.type === "checkbox") return;
  if (t.dataset.sel) { S.sel = t.dataset.sel; S.pick = null; return render(); }
  var sd = side(), act = t.dataset.act, val = t.dataset.val, u = S.sel ? unit(S.sel) : null, o = u ? ord(u.id) : null;
  if (act === "hold") delete o.to;
  if (act === "loadout") { o.loadout = val; if (val === "aa") delete o.strike; }
  if (act === "mode") o.mode = val;
  if (act === "n") o.salvo.n = +val;
  if (act === "pick-strike") S.pick = S.pick === "strike" ? null : "strike";
  if (act === "pick-salvo") S.pick = S.pick === "salvo" ? null : "salvo";
  if (act === "pick-sat") S.pick = S.pick === "sat" ? null : "sat";
  if (act === "clear-strike") delete o.strike;
  if (act === "clear-salvo") delete o.salvo;
  if (act === "clear") delete S.orders[sd].units[u.id];
  if (act === "cyber") S.orders[sd].cyber = val ? {mode: val, sector: val === "jam" ? (S.orders[sd].cyber && S.orders[sd].cyber.sector) || "B2" : undefined} : null;
  if (act === "posture") S.orders[sd].posture[t.dataset.base] = val;
  render();
});
$("panel").addEventListener("change", function (e) {
  var t = e.target, sd = side(), act = t.dataset.act, u = S.sel ? unit(S.sel) : null;
  if (act === "escort") { var o = ord(u.id); if (t.value) { o.escort = t.value; delete o.to; } else delete o.escort; }
  if (act === "drop") { if (t.checked) ord(u.id).drop = true; else delete ord(u.id).drop; }
  if (act === "me") S.orders[sd].mainEffort = t.value || null;
  if (act === "jamsec") S.orders[sd].cyber.sector = t.value;
  if (act === "repair") { var r = S.orders[sd].repair, i = r.indexOf(t.dataset.base); if (t.checked && i < 0) r.push(t.dataset.base); if (!t.checked && i >= 0) r.splice(i, 1); }
  if (act === "roe") S.game.roe.homeStrikes = t.checked;
  render();
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && (S.pick || S.sel)) { S.pick ? (S.pick = null) : (S.sel = null); render(); } });

/* legend */
$("legend").innerHTML = '<span><span class="chip usa">F-22</span> USA</span><span><span class="chip china">J-20</span> China</span>' +
  '<span><span class="chip china ghost">J-20<i class="age">T2</i></span> Last seen (turn)</span><span><span class="chip usa parked">B-2</span> On the ramp</span>' +
  '<span><i class="lg fog"></i> Your side can\'t see it</span><span><i class="lg reach"></i> Can move here</span><span><i class="lg land"></i> Land</span><span><i class="lg island"></i> Island</span>';

render();
})();
