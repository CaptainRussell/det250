/* Storm Front: the shared map and order panels, used by the one-screen test mode (test/), the White
   Cell console (host/) and every seat's screen (play/), so all three draw the game the same way.

   SFUI.make(cfg) -> {drawMap(), drawPanel(), sel, pick, hl, clearPick()}
   cfg.els        {map, panel}
   cfg.state()    a game state: the whole game (test mode, host) or E.stateFromView(view) on a seat
   cfg.view()     that side's view (fog), or null for the White Cell's whole truth
   cfg.side()     "usa" | "china" | null
   cfg.orders()   the side's orders being edited (the same shape as SFEngine.validate takes)
   cfg.can(u)     may this screen order unit u
   cfg.team       team order fields this screen may set: mainEffort, cyber, sat, posture, repair
   cfg.locked()   true when orders can't change (committed, replay, game over)
   cfg.changed(p) called after an edit with what changed: {units:{id:order|null}} or {team:{field:value}}
   cfg.panelTop() / cfg.panelEnd() extra panel html; cfg.onPanel(act, el) for its buttons
   cfg.events()   events to mark on the map (destroyed units)
   cfg.picked     a unit id to start selected */
(function (root) {
"use strict";
var E = root.SFEngine, U = E.UNITS, SC = E.SCENARIO, NAME = E.SIDE_NAME;
var SEAT_NAME = {}; E.SEATS.forEach(function (s) { SEAT_NAME[s.id] = s.name; });

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function sec(p) { return E.sectorOf(p[0], p[1]); }
var CELL = 44;

function chip(u, side, ghost, picked) {
  var d = U[u.type], s = u.side || side;
  var hp = !ghost && u.hp < d.hp ? '<i class="hp">' + u.hp + "</i>" : "";
  var t = (ghost ? "Last seen turn " + u.turn + ": " : "") + NAME[s] + " " + (u.label || d.short) + (u.parked ? ", on the ramp" : "") + (d.sam ? ", " + (u.mode === "silent" ? "silent" : "active") : "");
  return '<span class="chip ' + s + (ghost ? " ghost" : "") + (picked ? " picked" : "") + (u.parked ? " parked" : "") +
    '" title="' + esc(t) + '">' + esc(d.short) + hp + (ghost ? '<i class="age">T' + u.turn + "</i>" : "") + "</span>";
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
  if (d.sam) s.push(["SAM", d.sam + ", " + d.samRange + " cells" + (d.vsMissile ? ", +1 vs missiles" : "")]);
  return '<div class="stats">' + s.map(function (q) { return "<span><small>" + q[0] + "</small>" + q[1] + "</span>"; }).join("") + "</div>";
}
function segRow(label, act, opts, cur, dis) {
  return '<div class="fld"><span>' + label + '</span><div class="seg sm">' + opts.map(function (q) {
    return '<button type="button" data-act="' + act + '" data-val="' + q[0] + '" aria-pressed="' + String(String(cur) === String(q[0])) + '"' + (dis ? " disabled" : "") + ">" + q[1] + "</button>"; }).join("") + "</div></div>";
}
function isLand(st, x, y) {
  return !!(E.baseAt(st, x, y) || E.islandAt(x, y) || SC.coast.usa.concat(SC.coast.china).some(function (r) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; }));
}
/* The turn log: quiet events (moves, refuels, income) only when asked for. */
function logHtml(events, showMoves, empty) {
  var shown = events.filter(function (e) { return showMoves || !e.quiet; });
  if (!shown.length) return '<li class="none">' + esc(events.length ? "Nothing your side would notice happened. Tick Show moves, refuels and income to see the quiet events." : empty) + "</li>";
  return shown.map(function (e) {
    var cls = (e.side || "") + (e.hit === true ? " hit" : "") + (e.k === "kill" || e.k === "lost" ? " kill" : "");
    return '<li class="' + cls + '"' + (e.at ? ' data-at="' + e.at.join(",") + '" tabindex="0"' : "") + ">" + (e.roll ? '<span class="roll">' + e.roll + "</span>" : "") + esc(e.text) + "</li>";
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
    if (sel && mine(sel) && !ui.pick) E.moveCells(g, sel).forEach(function (c) { reach[c[0] + "," + c[1]] = true; });
    if (ui.pick && ui.pick !== "sat" && sel) {
      var e = endOf(sel), r = ui.pick === "strike" ? 1 : (U[sel.type].salvoRange || 0);
      for (var x = 0; x < SC.w; x++) for (var y = 0; y < SC.h; y++) if (E.dist(e[0], e[1], x, y) <= r) pickable[x + "," + y] = true;
    }
    if (ui.pick === "sat") for (var px = 0; px <= SC.w - 4; px++) for (var py = 0; py <= SC.h - 4; py++) pickable[px + "," + py] = true;
    var at = {};
    function put(x, y, h) { (at[x + "," + y] = at[x + "," + y] || []).push(h); }
    var shown = v ? v.units.concat(v.enemies) : g.units.filter(function (u) { return u.alive; });
    shown.forEach(function (u) { if (u.x != null) put(u.x, u.y, chip(u, sd, false, sel && sel.id === u.id)); });
    if (v) v.ghosts.forEach(function (gh) { put(gh.x, gh.y, chip(gh, E.OTHER[sd], true)); });
    var hit = {};
    (cfg.events ? cfg.events() : []).forEach(function (ev) { if ((ev.k === "kill" || ev.k === "lost" || ev.k === "crater") && ev.at) hit[ev.at[0] + "," + ev.at[1]] = ev.k; });
    var html = "";
    for (var yy = 0; yy < SC.h; yy++) for (var xx = 0; xx < SC.w; xx++) {
      var k = xx + "," + yy, cls = ["cell"], b = E.baseAt(g, xx, yy), isl = E.islandAt(xx, yy), inner = "";
      if (isLand(g, xx, yy)) cls.push("land");
      if (isl) cls.push("island");
      if (xx % 4 === 0) cls.push("sx"); if (yy % 4 === 0) cls.push("sy");
      if (v && !v.cells[k]) cls.push("fog");
      if (reach[k]) cls.push("reach");
      if (pickable[k]) cls.push("pickable");
      if (ui.hl && ui.hl[0] === xx && ui.hl[1] === yy) cls.push("hl");
      if (satArea && xx >= satArea[0] && xx < satArea[0] + 4 && yy >= satArea[1] && yy < satArea[1] + 4) cls.push("sat");
      if (xx % 4 === 0 && yy % 4 === 0) inner += '<span class="stag">' + E.sectorOf(xx, yy) + "</span>";
      if (b) {
        var bv = v ? v.bases.filter(function (q) { return q.id === b.id; })[0] : b;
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
    els.map.innerHTML = html + overlay();
  }
  function cellLabel(x, y, b, isl, n) {
    return "Cell " + E.sectorOf(x, y) + " (" + x + ", " + y + ")" + (b ? ", " + b.name : "") + (isl ? ", " + isl.name : "") + (n ? ", " + n + " units" : "");
  }
  function overlay() {
    var sd = cfg.side(); if (!sd || !O()) return "";
    var lines = "", c = CELL, mid = function (p) { return [(p[0] + .5) * c, (p[1] + .5) * c]; };
    Object.keys(O().units).forEach(function (id) {
      var u = unit(id), o = O().units[id]; if (!u || !u.alive || u.x == null) return;
      var a = mid([u.x, u.y]), e = endOf(u), b = mid(e);
      if (o.to && (e[0] !== u.x || e[1] !== u.y)) lines += '<line class="mv" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" marker-end="url(#arr)"/>';
      if (o.strike) { var t = mid([o.strike.x, o.strike.y]); lines += '<line class="st" x1="' + b[0] + '" y1="' + b[1] + '" x2="' + t[0] + '" y2="' + t[1] + '"/><circle class="st" cx="' + t[0] + '" cy="' + t[1] + '" r="13"/>'; }
      if (o.salvo) { var s = mid([o.salvo.x, o.salvo.y]); lines += '<line class="sv" x1="' + b[0] + '" y1="' + b[1] + '" x2="' + s[0] + '" y2="' + s[1] + '"/><circle class="sv" cx="' + s[0] + '" cy="' + s[1] + '" r="15"/>'; }
    });
    return '<svg class="ov" viewBox="0 0 ' + SC.w * c + " " + SC.h * c + '" aria-hidden="true"><defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#f1be48"/></marker></defs>' + lines + "</svg>";
  }
  function firstTarget(x, y) {
    var v = cfg.view(); if (!v) return null;
    var t = v.enemies.filter(function (u) { return u.x === x && u.y === y && (U[u.type].kind !== "air" || u.parked); })
      .sort(function (a, b) { return U[b.type].cost - U[a.type].cost; })[0];
    return t ? t.id : null;
  }
  function onCell(x, y) {
    var g = st(), sd = cfg.side(), sel = ui.sel ? unit(ui.sel) : null;
    ui.hl = null;
    if (ui.pick && sd) {
      if (ui.pick === "sat") { O().sat = [Math.min(x, SC.w - 4), Math.min(y, SC.h - 4)]; ui.pick = null; changedTeam("sat"); return redraw(); }
      var e = endOf(sel), o = ord(sel.id);
      if (ui.pick === "strike" && E.dist(e[0], e[1], x, y) <= 1) o.strike = {x: x, y: y, target: firstTarget(x, y)};
      if (ui.pick === "salvo" && E.dist(e[0], e[1], x, y) <= U[sel.type].salvoRange) o.salvo = {x: x, y: y, target: firstTarget(x, y), n: (o.salvo && o.salvo.n) || 1};
      ui.pick = null; changedUnit(sel.id); return redraw();
    }
    if (mine(sel) && !(x === sel.x && y === sel.y) && E.moveCells(g, sel).some(function (c) { return c[0] === x && c[1] === y; })) {
      var oo = ord(sel.id); delete oo.escort; oo.to = [x, y];
      if (oo.drop && !E.islandAt(x, y)) delete oo.drop;
      changedUnit(sel.id); return redraw();
    }
    var here = (cfg.view() ? cfg.view().units.concat(cfg.view().enemies) : g.units.filter(function (u) { return u.alive; }))
      .filter(function (u) { return u.x === x && u.y === y; }).map(function (u) { return unit(u.id) || u; })
      .sort(function (a, b) { return (mine(b) ? 1 : 0) - (mine(a) ? 1 : 0); });
    if (!here.length) {
      if (mine(sel) && x === sel.x && y === sel.y && O().units[sel.id] && O().units[sel.id].to) { delete O().units[sel.id].to; changedUnit(sel.id); }
      else ui.sel = null;
      return redraw();
    }
    var i = sel ? here.map(function (u) { return u.id; }).indexOf(sel.id) : -1;
    ui.sel = here[(i + 1) % here.length].id;
    redraw();
  }

  /* ---------- panel ---------- */
  function drawPanel() {
    var sd = cfg.side(), g = st(), sel = ui.sel ? unit(ui.sel) : null, h = cfg.panelTop ? cfg.panelTop() : "";
    if (sd && O() && !locked()) {
      var V = E.validate(g, sd, O());
      var errs = V.errors.filter(function (e) { return !/^No unit/.test(e); });
      if (errs.length) h += '<ul class="errs">' + errs.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul>";
    }
    if (sel && sel.alive && sd && sel.side === sd) h += unitCard(sel, sd);
    else if (sel && sel.alive) h += enemyCard(sel);
    if (sd && O()) h += teamCard(sd);
    if (sd) h += unitList(sd);
    h += cfg.panelEnd ? cfg.panelEnd() : "";
    els.panel.innerHTML = h;
  }
  function unitCard(u, sd) {
    var d = U[u.type], o = O().units[u.id] || {}, e = endOf(u), g = st(), can = mine(u), h = '<section class="card ucard">';
    h += '<div class="uh"><span class="chip ' + sd + '">' + esc(d.short) + "</span><div><b>" + esc(u.label) + "</b> <small>" + esc(d.name) + "</small><br><small>" +
      esc(d.role) + " · " + esc(SEAT_NAME[d.seat] || d.seat) + " · " + u.hp + "/" + d.hp + " hp" + (u.x != null ? " · " + sec([u.x, u.y]) + (u.parked ? ", on the ramp" : d.kind === "air" ? ", airborne" : "") : "") +
      (u.salvos != null ? " · " + u.salvos + " salvo" + (u.salvos === 1 ? "" : "s") : "") + "</small></div></div>";
    h += stats(d);
    if (d.kind === "space") h += '<p class="note">A6 aims it under Team orders. It is overhead on ' + (SC.satPass[sd] === 1 ? "odd" : "even") + " turns.</p>";
    if (d.kind === "cyber") h += '<p class="note">A6 gives its task under Team orders.</p>';
    if (u.type === "garrison") h += '<p class="note">Holds the island while it stands and no enemy fighter is within 1 cell.</p>';
    if (!can) {
      if (d.seat && d.kind !== "space" && d.kind !== "cyber" && u.type !== "garrison") h += '<p class="note">' + esc(SEAT_NAME[d.seat]) + " orders this unit." + (o.to ? " Planned: to " + sec(o.to) + "." : "") + "</p>";
      return h + "</section>";
    }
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
  function targetOdds(u, sd, cell, kind) {
    var v = cfg.view(), e = endOf(u), g = st();
    var tg = v.enemies.filter(function (t) { return t.x === cell[0] && t.y === cell[1] && (U[t.type].kind !== "air" || t.parked); });
    var ctx = {mainEffort: O().mainEffort, target: cell, from: e};
    var me = {type: u.type, side: u.side, x: e[0], y: e[1]};
    var rows = tg.map(function (t) { return oddsLine(E.odds(g, me, t, kind, ctx), "to hit " + t.label); });
    var b = E.baseAt(g, cell[0], cell[1]);
    if (!tg.length && b && b.side !== sd) rows.push(oddsLine(E.odds(g, me, {x: cell[0], y: cell[1], type: "garrison"}, kind, ctx), "to crater " + b.name));
    if (kind === "salvo") v.enemies.filter(function (q) { return U[q.type].sam && q.mode !== "silent" && E.dist(q.x, q.y, cell[0], cell[1]) <= U[q.type].samRange; })
      .forEach(function (q) { var io = E.odds(g, q, me, "intercept", {salvoStealth: U[u.type].salvoStealth}); rows.push('<li class="them"><b>' + io.pct + "%</b> " + esc(q.label) + " intercepts each salvo</li>"); });
    if (!rows.length) rows.push('<li class="none">Nothing your side can see there yet. Strikes need a target your side can see (an enemy base runway counts, once the ROE allows it).</li>');
    return '<ul class="odds">' + rows.join("") + "</ul>";
  }
  function airOdds(u, sd, e) {
    var v = cfg.view(), d = U[u.type], g = st(), me = {type: u.type, side: u.side, x: e[0], y: e[1], parked: false};
    var near = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && E.dist(e[0], e[1], t.x, t.y) <= (d.aaRange || 1) + 1; });
    if (!near.length) return "";
    return '<p class="sub">Air-to-air against what you can see near where it ends (they may move too):</p><ul class="odds">' + near.map(function (t) {
      var a = E.odds(g, me, t, "aa", {mainEffort: O().mainEffort}), r = U[t.type].aa ? E.odds(g, t, me, "aa", {}) : null;
      return oddsLine(a, "you hit " + t.label) + (r ? '<li class="them"><b>' + r.pct + "%</b> " + esc(t.label) + " hits you, if it can see you</li>" : "");
    }).join("") + "</ul>";
  }
  function samOdds(u, sd) {
    var v = cfg.view(), d = U[u.type], g = st();
    var near = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && E.dist(u.x, u.y, t.x, t.y) <= d.samRange + 1; });
    if (!near.length) return "";
    return '<p class="sub">If they stay in range:</p><ul class="odds">' + near.map(function (t) { return oddsLine(E.odds(g, u, t, "sam", {mainEffort: O().mainEffort}), "to hit " + t.label); }).join("") + "</ul>";
  }
  function enemyCard(u) {
    var d = U[u.type];
    return '<section class="card ucard"><div class="uh"><span class="chip ' + u.side + '">' + esc(d.short) + "</span><div><b>" + NAME[u.side] + " " + esc(u.label) + "</b><br><small>" +
      esc(d.name) + " · " + esc(d.role) + " · " + u.hp + "/" + d.hp + " hp</small></div></div>" + stats(d) + "</section>";
  }
  function teamCard(sd) {
    var g = st(), o = O(), any = ["mainEffort", "cyber", "sat", "posture", "repair"].some(function (f) { return (cfg.team || []).indexOf(f) >= 0; });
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
      else h += '<p class="note">Satellite: not overhead this turn; next pass on turn ' + (g.turn + 1) + ".</p>";
    }
    if ((cfg.team || []).indexOf("posture") >= 0) {
      h += '<div class="bases">';
      Object.keys(g.bases).forEach(function (k) {
        var b = g.bases[k]; if (b.side !== sd) return;
        var rep = (o.repair || []).indexOf(b.id) >= 0, cur = (o.posture || {})[b.id] || b.posture;
        h += '<div class="brow"><span><b>' + esc(b.name.replace(NAME[sd] + " ", "")) + "</b> <small>" + (b.runway === "open" ? "runway open" : b.repair ? "repairing" : "cratered") + (b.stock ? ", " + b.stock + " spare salvo" : "") + "</small></span>" +
          '<div class="seg sm">' + ["ready", "dispersed"].map(function (p) {
            return '<button type="button" data-act="posture" data-base="' + b.id + '" data-val="' + p + '" aria-pressed="' + (cur === p) + '"' + (canTeam("posture") ? "" : " disabled") + ">" + (p === "ready" ? "Ready" : "Dispersed") + "</button>"; }).join("") + "</div>" +
          (b.runway === "cratered" && !b.repair ? '<label class="chk"><input type="checkbox" data-act="repair" data-base="' + b.id + '"' + (rep ? " checked" : "") + (canTeam("repair") ? "" : " disabled") + "> Repair (2)</label>" : "") + "</div>";
      });
      h += "</div>";
    }
    return h + "</section>";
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
        if (o.drop) bits.push("garrison"); if (d.sam) bits.push((o.mode || u.mode) === "silent" ? "silent" : "active");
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
    var unitActs = ["hold", "loadout", "mode", "n", "clear-strike", "clear-salvo", "clear"];
    if (unitActs.indexOf(act) >= 0 && mine(u)) {
      var o = ord(u.id);
      if (act === "hold") delete o.to;
      if (act === "loadout") { o.loadout = val; if (val === "aa") delete o.strike; }
      if (act === "mode") o.mode = val;
      if (act === "n") o.salvo.n = +val;
      if (act === "clear-strike") delete o.strike;
      if (act === "clear-salvo") delete o.salvo;
      if (act === "clear") delete O().units[u.id];
      changedUnit(u.id); return redraw();
    }
    if (act === "pick-strike" || act === "pick-salvo") { if (mine(u)) ui.pick = ui.pick === act.slice(5) ? null : act.slice(5); return redraw(); }
    if (act === "pick-sat" && canTeam("sat")) { ui.pick = ui.pick === "sat" ? null : "sat"; return redraw(); }
    if (act === "cyber" && canTeam("cyber")) { O().cyber = val ? {mode: val, sector: val === "jam" ? (O().cyber && O().cyber.sector) || "B2" : undefined} : null; changedTeam("cyber"); return redraw(); }
    if (act === "posture" && canTeam("posture")) { O().posture = O().posture || {}; O().posture[t.dataset.base] = val; changedTeam("posture"); return redraw(); }
    if (cfg.onPanel) cfg.onPanel(act, t);
  });
  els.panel.addEventListener("change", function (e) {
    var t = e.target, act = t.dataset.act, u = ui.sel ? unit(ui.sel) : null;
    if (act === "escort" && mine(u)) { var o = ord(u.id); if (t.value) { o.escort = t.value; delete o.to; } else delete o.escort; changedUnit(u.id); }
    else if (act === "drop" && mine(u)) { if (t.checked) ord(u.id).drop = true; else delete ord(u.id).drop; changedUnit(u.id); }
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
    '<span><i class="lg fog"></i> Your side can\'t see it</span><span><i class="lg reach"></i> Can move here</span><span><i class="lg land"></i> Land</span><span><i class="lg island"></i> Island</span>';
}

root.SFUI = {make: make, logHtml: logHtml, legendHtml: legendHtml, esc: esc, chip: chip, SEAT_NAME: SEAT_NAME};
})(window);
