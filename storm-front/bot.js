/* Storm Front (Storm HQ, Det 250): the computer staff (week 6). One function, SFBot.orders(game, side, opts),
   writes a whole side's orders the way a simple, sensible staff would: land garrisons on the nearest islands,
   cover them with fighters, strike what it can see, keep aircraft within fuel reach, buy income first.
   It plays from its own side's view only (SFEngine.view), so it never sees through the fog.
   Used by the balance runs (tools/storm-front-balance.mjs: computer-run test matches) and as the practice
   opponent. It is a yardstick for balance, not a model of good play: cadet staffs should beat it.
   opts: {seed, style: "balanced" | "aggressive" | "defensive", level: "normal" | "easy"}.
   Easy (Captain Russell, 25 Dec 2026: a learning mode for new cadets) plays by the same rules and the same odds, and
   just plays worse and slower: see EASY below. */
(function (root) {
"use strict";
var E = root.SFEngine || (typeof require === "function" ? require("./engine.js") : null);
var U = E.UNITS, SC = E.SCENARIO;

/* The computer staff's perk and COA (Captain Russell, 13 and 23 Dec 2026): they follow its style. */
function pickPerk(side) { return E.perksFor(side)[0].k; }
function pickCoa(style) { return style === "aggressive" ? "base" : style === "defensive" ? "turtle" : "hop"; }
/* What an Easy staff does, all in one place (Captain Russell, 25 Dec 2026: it uses every ability, just slower): it
   starts its airlift a day late, leaves about a third of its parked aircraft idle each day, builds one building and buys one
   unit at a time, sends its engineers out later, and picks a talent only every other day. */
var EASY = {idle: 0.3, liftDay: 2, teamDay: 3};
function blank() { return {units: {}, sat: null, sat2: null, mainEffort: null, posture: {}, buy: [], approve: {}}; }
function rng(seed) { var r = (Math.abs(seed | 0) % 2147483646) + 1; return function () { r = (r * 16807) % 2147483647; return r / 2147483647; }; }

function orders(game, side, opts) {
  opts = opts || {};
  var style = opts.style || "balanced", easy = opts.level === "easy", offDay = easy && game.turn % 2 === 0, rnd = rng((opts.seed || 1) * 31 + game.turn * 977 + (side === "usa" ? 7 : 13));
  var v = E.view(game, side), st = E.stateFromView(v), them = E.OTHER[side], o = blank();
  var mine = st.units.filter(function (u) { return u.side === side && u.alive !== false && u.x != null; });
  var foes = v.enemies.filter(function (q) { return q.x != null; });
  /* ground targets: what it sees now, plus enemy garrisons and batteries it saw before (a DF-26 barely moves) */
  var seenIds = {}; foes.forEach(function (q) { seenIds[q.id] = true; });
  var grounds = foes.filter(function (q) { var qd = U[q.type]; return qd && (qd.kind === "ground" || q.parked); })
    .concat((v.ghosts || []).filter(function (q) { return !seenIds[q.id] && q.x != null && U[q.type] && U[q.type].kind === "ground" && (!U[q.type].move || U[q.type].missile) && v.turn - q.turn <= 3; }));
  /* destroying the enemy Main Base wins the match (24 Dec 2026): the aggressive staff goes for it, the others once it is half down */
  /* enemy bases it has found are targets too, once they may be struck (Captain Russell, 22 Dec 2026: bases can fall) */
  Object.keys(st.bases).forEach(function (k) { var b = st.bases[k]; if (b.side === them && !b.out) grounds.push({id: b.id, type: null, base: true, x: b.x, y: b.y, worth: b.kind === "main" ? (style === "aggressive" || (b.hp != null && b.hp <= 4) ? 12 : 5.5) : 6.5}); });
  function worth(q) { return q.base ? q.worth : U[q.type].cost; }
  var supply = v.supply, spent = 0;
  /* the computer staff is its own JFACC: it approves every use of supply it plans */
  function okAll(t) { t.approve = t.approve || {}; E.spendsOf(game, side, t).forEach(function (x) { t.approve[x.key] = true; }); return t; }
  function ok(p) { var t = JSON.parse(JSON.stringify(o)); p(t); return !E.validate(game, side, okAll(t)).errors.length; }
  /* bases as this side knows them: its own where it put them, the enemy's once seen (else the scenario's guess) */
  function fieldsOf(s) { var k = Object.keys(st.bases).map(function (q) { return st.bases[q]; }).filter(function (b) { return b.side === s; });
    return k.length ? k : SC.bases.filter(function (b) { return b.side === s; }); }
  function nearFrom(s, cell) { return Math.min.apply(null, fieldsOf(s).map(function (b) { return E.dist(b.x, b.y, cell[0], cell[1]); })); }
  function islandDist(s, isl) { return Math.min.apply(null, isl.cells.map(function (c) { return nearFrom(s, c); })); }
  /* the enemy SAM threat at a cell, from what this side can see */
  function samThreat(x, y) {
    return foes.some(function (q) { var d = U[q.type]; return d && d.sam && E.dist(q.x, q.y, x, y) <= d.samRange + (q.side === "china" && E.baseAt(st, q.x, q.y) ? 1 : 0); });
  }
  function hostileAt(x, y) { return E.cityAt(x, y); }

  /* islands in the order this staff wants them: closest to its own fields first, the port next */
  var isl = SC.islands.slice().sort(function (a, b) { return islandDist(side, a) - islandDist(side, b) || (b.income || 0) - (a.income || 0); });
  /* a COA from the A5/A9's builder (opts.plan: {isl, me, build}) sets the island order, the main effort for each
     phase and the first buildings, so the war-game plays that COA (Captain Russell, 18 Dec 2026) */
  var PLN = opts.plan || null;
  if (PLN && PLN.isl && PLN.isl.length) isl.sort(function (a, b) { var i = PLN.isl.indexOf(a.id), j = PLN.isl.indexOf(b.id); return (i < 0 ? 9 : i) - (j < 0 ? 9 : j); });
  var held = function (i) { return st.islands[i.id].holder === side; };
  var ourGar = function (i) { return mine.some(function (u) { return u.type === "garrison" && !u.aboard && E.islandAt(u.x, u.y) === i; }); };
  var theirGar = function (i) { return foes.some(function (u) { return u.type === "garrison" && E.islandAt(u.x, u.y) === i; }); };
  var wanted = isl.filter(function (i) { return !ourGar(i); });
  if (style === "defensive") wanted = wanted.slice(0, 2);
  var focus = (wanted[0] || isl[0]);
  var focusCell = focus.cells[0];

  /* main effort and the team orders */
  o.mainEffort = style === "aggressive" ? "burn" : style === "defensive" ? "show" : supply < 6 ? "logistics" : (st.turn % 3 === 0 ? "research" : "burn");
  if (st.turn >= st.turns) o.mainEffort = "show";   /* on the last day a Victory Point beats supply or research */
  var phaseMe = PLN && PLN.me ? PLN.me[game.turn <= 3 ? 0 : game.turn <= 7 ? 1 : 2] : null;
  if (phaseMe && E.FOCUS.some(function (f) { return f.k === phaseMe; })) o.mainEffort = phaseMe;
  if (v.satTurn) { var tx = Math.max(0, Math.min(SC.w - 1, focusCell[0] + (side === "usa" ? -2 : 2))), ty = focusCell[1]; o.sat = [tx, ty];
    /* Second look: the second photo 3 cells farther toward the enemy */
    if (E.satLeft(game, side) > 1) o.sat2 = [Math.max(0, Math.min(SC.w - 1, tx + (side === "usa" ? -3 : 3))), ty];
    if (String(o.sat2) === String(o.sat)) o.sat2 = null; }
  /* a damaged base (24 Dec 2026): the engineer team on it repairs it, or the nearest free team drives back to it */
  Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === side && (b.runway === "cratered" || (b.kind === "main" && E.baseHurt(b))) && !E.fixTeam(st, b); })
    .sort(function (a, b) { return (b.kind === "main") - (a.kind === "main"); }).forEach(function (b) {
      var away = function (u) { return E.dist(u.x, u.y, b.x, b.y); };
      var t = mine.filter(function (u) { return U[u.type].eng && !u.aboard && !u.work && !o.units[u.id] && (!away(u) || b.runway === "cratered"); }).sort(function (p, q) { return away(p) - away(q); })[0]; if (!t) return;
      if (!away(t)) { if (supply - spent >= E.fixCost(st, side)) { o.units[t.id] = {fix: true}; spent += E.fixCost(st, side); } return; }
      var go = E.moveCells(game, t, o).slice().sort(function (p, q) { return E.dist(p[0], p[1], b.x, b.y) - E.dist(q[0], q[1], b.x, b.y); })[0];
      if (go && E.dist(go[0], go[1], b.x, b.y) < away(t)) o.units[t.id] = {to: go};
    });

  /* move helpers */
  function cellsFor(u) {
    return E.moveCells(game, u, o).filter(function (p) {
      if (E.isAir(u) && E.inStorm(game, p[0], p[1])) return false;   /* never end the day in the typhoon */
      if (E.isAir(u)) { var f = E.fuelCheck(game, u, p); if (f && !f.ok) return false; }
      return true;
    });
  }
  function best(u, score) {
    var cs = cellsFor(u); if (!cs.length) return null;
    var top = null, ts = -1e9;
    cs.forEach(function (p) { var s = score(p) + rnd() * 0.01; if (s > ts) { ts = s; top = p; } });
    return top;
  }
  function setMove(u, p) { if (p && !(p[0] === u.x && p[1] === u.y)) (o.units[u.id] = o.units[u.id] || {}).to = [p[0], p[1]]; }
  function d2(p, c) { return E.dist(p[0], p[1], c[0], c[1]); }
  function nearCell(i, p) { return i.cells.reduce(function (m, c) { return Math.min(m, d2(p, c)); }, 99); }

  /* DIRMOBFOR: airlift lands garrisons on beaches of the islands it wants */
  var lifting = {}, claimed = {};
  mine.filter(function (u) { return U[u.type].carry; }).forEach(function (u) {
    var open = wanted.filter(function (i) { return !lifting[i.id]; });
    var target = open.filter(function (i) { return !theirGar(i); })[0];   /* troops can't land where enemy troops are */
    /* an empty airlifter loads the garrisons waiting on its base (locked in like a person would) or flies back to one;
       garrisons are bought units since 21 Dec 2026, so it may have to wait for one */
    if (E.aboardSam(st, u)) return;   /* carrying a SAM: the computer staff never loads one, so this is a person's */
    var cap = E.cargoCap(st, u), empty = E.cargoEmpty(st, u), onBase = E.baseAt(st, u.x, u.y);
    var waiting = empty && onBase && onBase.side === side && !E.damaged(u) ? E.loadable(st, u).filter(function (q) { return q.type === "garrison" && !claimed[q.id] && !E.islandAt(q.x, q.y); }).slice(0, cap) : [];
    waiting.forEach(function (q) { claimed[q.id] = true; });
    var load = waiting.length ? waiting.map(function (q) { return q.id; }) : null;
    if (empty && !load) {
      var gb = mine.filter(function (q) { return q.type === "garrison" && !q.aboard && !E.islandAt(q.x, q.y) && E.baseAt(st, q.x, q.y); })[0];
      var bh = gb ? E.baseAt(st, gb.x, gb.y) : Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === side; })
        .sort(function (a, b) { return E.dist(u.x, u.y, a.x, a.y) - E.dist(u.x, u.y, b.x, b.y); })[0];
      if (bh && !(u.x === bh.x && u.y === bh.y) && (gb || !E.baseAt(st, u.x, u.y))) setMove(u, best(u, function (p) { return -d2(p, [bh.x, bh.y]) - (samThreat(p[0], p[1]) ? 5 : 0); }));
      return;
    }
    if (!target) {      /* nothing to carry to: go home and park */
      var home = fieldsOf(side).slice().sort(function (a, b) { return E.dist(u.x, u.y, a.x, a.y) - E.dist(u.x, u.y, b.x, b.y); })[0];
      if (!E.baseAt(st, u.x, u.y)) setMove(u, best(u, function (p) { return -d2(p, [home.x, home.y]) - (samThreat(p[0], p[1]) ? 5 : 0); }));
      return;
    }
    var beach = target.cells;
    var reach = cellsFor(u).filter(function (p) { return beach.some(function (c) { return c[0] === p[0] && c[1] === p[1]; }); });
    /* open ground first: the first cell in reach used to be Port Selang's jungle, next to where China lands */
    reach.sort(function (a, b) { function rough(c) { return /jungle|hills/.test(E.tileAt(c[0], c[1])) ? 1 : 0; } return rough(a) - rough(b); });
    if (reach.length) {
      var p = reach[0]; o.units[u.id] = {to: p, drop: true}; if (load) o.units[u.id].load = load;
      if (!ok(function () {})) { delete o.units[u.id].drop; } else lifting[target.id] = true;
    } else { setMove(u, best(u, function (p) { return -nearCell(target, p) - (samThreat(p[0], p[1]) ? 4 : 0); })); if (load) { o.units[u.id] = o.units[u.id] || {}; o.units[u.id].load = load; } }
  });

  /* A3: fighters cover the focus island and contest islands the enemy holds */
  var contest = isl.filter(function (i) { return theirGar(i) || st.islands[i.id].holder === them; });
  var covers = [focus].concat(contest).concat(isl);
  var fi = 0, seadTgt = null, hunters = 0;
  var support = foes.filter(function (q) { var qd = U[q.type]; return qd && qd.kind === "air" && !q.parked && !qd.aa && !qd.sam; });
  mine.filter(function (u) { var d = U[u.type]; return d.kind === "air" && d.aa; }).forEach(function (u) {
    var d = U[u.type];
    /* fighter tasking (deeper options, 21 Dec 2026): aggressive staffs hunt the enemy's support aircraft once they see
       any, balanced staffs send one fighter in two, defensive staffs sweep */
    if (!d.multirole) {
      var task = support.length && (style === "aggressive" || (style === "balanced" && hunters++ % 2 === 1)) ? "hunt" : "sweep";
      if (E.taskOf(u) !== task) (o.units[u.id] = o.units[u.id] || {}).task = task;
    }
    /* a multirole jet with a visible ground target near it strikes; otherwise it flies air-to-air */
    var tgt = null;
    if (d.multirole && style !== "defensive") {
      tgt = grounds.filter(function (q) { return !hostileAt(q.x, q.y) && E.dist(u.x, u.y, q.x, q.y) <= E.moveAllowance(game, u, o) + 1; })
        .sort(function (a, b) { return (worth(b) - worth(a)) || E.dist(u.x, u.y, a.x, a.y) - E.dist(u.x, u.y, b.x, b.y); })[0];
    }
    if (tgt) {
      var spot = best(u, function (p) { return d2(p, [tgt.x, tgt.y]) <= 1 ? 10 - (samThreat(p[0], p[1]) ? 3 : 0) : -d2(p, [tgt.x, tgt.y]); });
      if (spot && d2(spot, [tgt.x, tgt.y]) <= 1) {
        o.units[u.id] = {loadout: "strike", strike: {x: tgt.x, y: tgt.y, target: tgt.id}};
        if (!(spot[0] === u.x && spot[1] === u.y)) o.units[u.id].to = spot;
        if (ok(function () {})) return;
        delete o.units[u.id];
      }
    }
    /* SEAD (deeper options, 21 Dec 2026): one multirole jet a day goes after a visible enemy SAM, the one nearest the
       island it wants, and ends the day at the edge of its anti-radiation missile's reach */
    if (d.multirole && style !== "defensive" && !seadTgt) {
      var sm = foes.filter(function (q) { return U[q.type] && U[q.type].sam && !hostileAt(q.x, q.y) && E.dist(u.x, u.y, q.x, q.y) <= E.moveAllowance(game, u, o) + E.SEAD_RANGE; })
        .sort(function (a, b) { return d2([a.x, a.y], focusCell) - d2([b.x, b.y], focusCell) || (a.id < b.id ? -1 : 1); })[0];
      var sp = sm && best(u, function (p) { var dd = d2(p, [sm.x, sm.y]); return dd <= E.SEAD_RANGE ? 10 + dd : -dd; });
      if (sp && d2(sp, [sm.x, sm.y]) <= E.SEAD_RANGE) {
        o.units[u.id] = {loadout: "sead"}; if (!(sp[0] === u.x && sp[1] === u.y)) o.units[u.id].to = sp;
        if (ok(function () {})) { seadTgt = sm.id; return; }
        delete o.units[u.id];
      }
    }
    if (d.multirole && u.loadout !== "aa") (o.units[u.id] = o.units[u.id] || {}).loadout = "aa";
    var c = covers[fi++ % covers.length];
    var aggro = style === "aggressive" ? 2 : style === "defensive" ? -2 : 0;
    setMove(u, best(u, function (p) {
      var n = nearCell(c, p), s = -Math.abs(n - 1) * 3;           /* next to the island */
      foes.forEach(function (q) { if (U[q.type] && U[q.type].kind === "air" && !q.parked && E.dist(p[0], p[1], q.x, q.y) <= 1) s += 1 + aggro * 0.5; });
      if (samThreat(p[0], p[1])) s -= 4 - aggro;
      return s;
    }));
  });
  /* bombers: fire salvos at the best visible target from a cell out of SAM reach; reload at home when empty */
  mine.filter(function (u) { return U[u.type].salvos; }).forEach(function (u) {
    var d = U[u.type];
    if (!u.salvos) { var mb = fieldsOf(side).filter(function (b) { return b.kind === "main"; })[0]; setMove(u, best(u, function (p) { return -d2(p, [mb.x, mb.y]); })); return; }
    var tg = grounds.filter(function (q) { return !hostileAt(q.x, q.y); })
      .sort(function (a, b) { return worth(b) - worth(a); });
    for (var i = 0; i < tg.length; i++) {
      var t = tg[i];
      var spot = best(u, function (p) { return d2(p, [t.x, t.y]) <= d.salvoRange ? 5 - (samThreat(p[0], p[1]) ? 4 : 0) - (foes.some(function (q) { return U[q.type] && U[q.type].aa && !q.parked && E.dist(p[0], p[1], q.x, q.y) <= 1; }) ? 3 : 0) : -50; });
      if (!spot || d2(spot, [t.x, t.y]) > d.salvoRange) continue;
      o.units[u.id] = {salvo: {x: t.x, y: t.y, target: t.id, n: Math.min(u.salvos, 2)}};
      if (!(spot[0] === u.x && spot[1] === u.y)) o.units[u.id].to = spot;
      if (ok(function () {})) return;
      delete o.units[u.id];
    }
    /* no shot today: close on the island the enemy holds (or the focus), out of SAM reach and away from fighters */
    var goal = (contest[0] || focus).cells[0], hb = Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === them && !b.out; })[0];
    if (hb && !contest.length) goal = [hb.x, hb.y];
    setMove(u, best(u, function (p) { return -Math.abs(d2(p, goal) - d.salvoRange) * 2 - (samThreat(p[0], p[1]) ? 8 : 0) - (foes.some(function (q) { return U[q.type] && U[q.type].aa && !q.parked && E.dist(p[0], p[1], q.x, q.y) <= 2; }) ? 5 : 0); }));
  });
  /* DF-26: fire at the best visible target in range */
  mine.filter(function (u) { return U[u.type].missile; }).forEach(function (u) {
    if (u.ready && u.ready > st.turn) return;
    var t = grounds.filter(function (q) { return !hostileAt(q.x, q.y) && E.dist(u.x, u.y, q.x, q.y) <= U[u.type].missile.range; })
      .sort(function (a, b) { return worth(b) - worth(a); })[0];
    if (t) { o.units[u.id] = {fire: {x: t.x, y: t.y, target: t.id}}; if (!ok(function () {})) delete o.units[u.id]; }
  });
  /* Track and Target: the enemy unit most of today's strikes, missiles and SEAD go for, else an aircraft in the air near
     our fighters, else the most valuable one in sight */
  var aimed = {};
  Object.keys(o.units).forEach(function (id) { var q = o.units[id]; [q.strike, q.salvo, q.fire].forEach(function (x) { if (x && x.target) aimed[x.target] = (aimed[x.target] || 0) + 1; }); });
  if (seadTgt) aimed[seadTgt] = (aimed[seadTgt] || 0) + 1;
  var guns = mine.filter(function (u) { return U[u.type].aa && u.x != null; }).map(function (u) { return (o.units[u.id] || {}).to || [u.x, u.y]; });
  var val = function (f) { return (aimed[f.id] || 0) * 20 + (U[f.type].kind === "air" && !f.parked && guns.some(function (p) { return E.dist(p[0], p[1], f.x, f.y) <= 3; }) ? 10 : 0) + (U[f.type].cost || 0); };
  var trk = foes.filter(function (f) { return U[f.type] && U[f.type].kind !== "sea" && E.trackRadar(st, side, f, o); }).sort(function (p, q) { return val(q) - val(p) || (p.id < q.id ? -1 : 1); })[0];
  o.mark = trk ? [trk.id] : [];
  var eMain = Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === them && b.kind === "main"; })[0];
  var guess = SC.bases.filter(function (b) { return b.side === them && b.kind === "main"; })[0];
  var scout = !eMain && guess && style !== "defensive" ? {at: [guess.x, guess.y]} : null;
  /* A2: drones and the early warning jet look toward the focus island, out of SAM reach */
  mine.filter(function (u) { var d = U[u.type]; return d.kind === "air" && d.see && !d.aa && !d.carry && !d.salvos && !d.refuel; }).forEach(function (u, i) {
    var c = i % 2 ? (contest[0] || focus).cells[0] : focusCell, ew = U[u.type].role === "Early warning";
    /* a spare drone looks for the enemy Main Base, so the strikers have it */
    if (!ew && i > 0 && scout && !scout.sent) { scout.sent = true; setMove(u, best(u, function (p) { return -Math.abs(d2(p, scout.at) - 2) * 2 - (samThreat(p[0], p[1]) ? 3 : 0); })); return; }
    setMove(u, best(u, function (p) { return -Math.abs(d2(p, c) - (ew ? 3 : 1)) * 2 - (samThreat(p[0], p[1]) ? 6 : 0) - (foes.some(function (q) { return U[q.type] && U[q.type].aa && !q.parked && E.dist(p[0], p[1], q.x, q.y) <= 2; }) ? 4 : 0); }));
  });
  /* the fishing boat watches the water by the focus island; nobody fires on it */
  mine.filter(function (u) { return U[u.type].kind === "sea"; }).forEach(function (u) { setMove(u, best(u, function (p) { return -d2(p, focusCell) * 2; })); });
  /* decoys: drive as far toward the focus island as their own land goes */
  mine.filter(function (u) { return U[u.type].kind === "decoy"; }).forEach(function (u) { if (E.plainDecoy(u)) (o.units[u.id] = o.units[u.id] || {}).looks = E.DECOY_LOOKS[side][0]; setMove(u, best(u, function (p) { return -d2(p, focusCell) * 2; })); });
  /* tankers: orbit near the fighters' work, 2 cells short of the focus island */
  mine.filter(function (u) { return U[u.type].refuel; }).forEach(function (u) {
    setMove(u, best(u, function (p) { return -Math.abs(d2(p, focusCell) - 3) * 2 - (samThreat(p[0], p[1]) ? 6 : 0); }));
  });
  /* SAMs (21 Dec 2026): a posture by style (aggressive Rapid Deployment, else Enhanced Sensors; a SAM
     with a full magazine facing enemy jets in reach goes Rapid Deployment), and the day's reloads go to the emptiest SAMs first */
  var sams = mine.filter(function (u) { return U[u.type].sam && u.type !== "decoy"; });
  sams.forEach(function (u) {
    var near = foes.some(function (q) { return U[q.type] && U[q.type].kind === "air" && E.dist(q.x, q.y, u.x, u.y) <= 3; });
    (o.units[u.id] = o.units[u.id] || {}).mode = E.magOf(u) >= 4 && (near || style === "aggressive") ? "rapid" : "sensors"; });
  o.reload = sams.filter(function (u) { return E.magOf(u) < (U[u.type].mag || 4); }).sort(function (a, b) { return E.magOf(a) - E.magOf(b); })
    .slice(0, E.reloadsFor(st, side)).map(function (u) { return u.id; });

  /* buying: income first, then fighters and SAMs */
  var bid = 0, cat = E.catalog(game, side);
  function tryBuy(item, at, extra) {
    var c = cat.filter(function (q) { return q.item === item; })[0]; if (!c) return false;
    var reserve = wanted.length && !Object.keys(lifting).length ? E.garrisonCost(st, side) : 0;
    if (supply - spent - c.cost < reserve) return false;
    var e = {id: "bot" + game.turn + "-" + (bid++), item: item}; if (at) e.at = at; if (extra) e.unit = extra;
    var f = E.buyField(E.itemSeat(item)), t = JSON.parse(JSON.stringify(o)); t[f] = (o[f] || []).concat([e]); if (c.approve) t.approve[e.id] = true;
    if (E.validate(game, side, okAll(t)).errors.length) return false;
    o[f] = (o[f] || []).concat([e]); if (c.approve) o.approve[e.id] = true; spent += c.cost; return true;
  }
  var main = fieldsOf(side).filter(function (b) { return b.kind === "main"; })[0].id;
  /* the tech tree (16 Dec 2026): build the production buildings in an order that fits the style, a few a day,
     then units from whatever stands */
  var built = {}; E.buildings(st, side).forEach(function (b) { built[b.kind] = true; });
  var bOrder = style === "aggressive" ? ["sqops", "amh", "wsa", "isr", "ces"]
    : style === "defensive" ? ["ces", "sqops", "isr", "amh", "wsa"]
    : ["sqops", "amh", "isr", "wsa", "ces"];
  if (PLN && PLN.build && PLN.build.length) bOrder = PLN.build.filter(Boolean).concat(bOrder.filter(function (k) { return PLN.build.indexOf(k) < 0; }));
  var nb = 0;
  /* Outposts (24 Dec 2026): the engineer team drives to the best site on its own ground and builds there */
  function sendTeam() {
    mine.forEach(function (u) {
      if (!U[u.type].eng || u.aboard || u.work || o.units[u.id]) return;
      var isl = E.islandAt(u.x, u.y), here = [u.x, u.y];
      var cells = E.outpostCells(st, side, E.queuedOutposts(st, side, o, u.id)).filter(function (c) { return E.islandAt(c[0], c[1]) === isl; }); if (!cells.length) return;
      var sp = (SC.spots || {})[side] || [], near = function (c) { return Math.min.apply(null, sp.map(function (q) { return d2(c, q); }).concat([9])) + d2(c, focusCell) * .1 + d2(c, here) * .4; };
      cells.sort(function (a, b) { return near(a) - near(b); });
      var site = cells[0], go = E.moveCells(st, u, o).slice().sort(function (a, b) { return d2(a, site) - d2(b, site); })[0];
      if (d2(here, site) > 0 && go && d2(go, site) < d2(here, site)) { o.units[u.id] = {to: go}; return; }
      if (cells.some(function (c) { return d2(c, here) === 0; }) && ok(function (t) { t.units[u.id] = {op: true}; })) { o.units[u.id] = {op: true}; spent += E.outpostCost(st, side); }
    });
  }
  var ops = Object.keys(st.bases).filter(function (k) { return st.bases[k].side === side && st.bases[k].kind !== "main"; }).length;
  if (ops < (style === "aggressive" ? 1 : 2) && !(easy && game.turn < EASY.teamDay) && game.turn <= 7) sendTeam();
  bOrder.forEach(function (k) { if (nb < (easy ? 1 : 2) && !built[k] && tryBuy("bld:" + k, main)) nb++; });
  /* talents: its style's branch first, then the rest, one for each point on hand */
  var tree = JSON.parse(JSON.stringify(game)); o.learn = [];
  if (!offDay) talentOrder(style, side).forEach(function (k) { if (!(easy && o.learn.length) && E.learn(tree, side, k)) o.learn.push(k); });
  var T = function (u, c) { return "unit:" + (side === "usa" ? u : c); };
  var want = style === "aggressive" ? [T("f35", "j35"), T("b2", "h6k"), T("f22", "j20"), T("kc46", "yy20")]
    : style === "defensive" ? [T("patriot", "hq9"), T("f22", "j20"), T("f35", "j35")]
    : [T("f35", "j35"), T("kc46", "yy20"), T("b2", "h6k"), T("patriot", "hq9")];
  /* a lost engineer team is replaced while it still wants Outposts */
  if ((ops < 1 && game.turn <= 6 || Object.keys(st.bases).some(function (k) { return st.bases[k].side === side && st.bases[k].runway === "cratered"; })) && !mine.some(function (q) { return U[q.type].eng; })) { var ea = E.arrivalsFor(st, side, side === "usa" ? "redhorse" : "cneng")[0]; if (ea) tryBuy(T("redhorse", "cneng"), ea); }
  /* garrisons (bought units since 21 Dec 2026): keep one waiting on a base while an island is still wanted */
  var spare = mine.filter(function (q) { return q.type === "garrison" && !E.islandAt(q.x, q.y); }).length;
  if (wanted.length && spare < (E.has(st, side, "lift") && wanted.length > 1 ? 2 : 1)) { var ga = E.arrivalsFor(st, side, "garrison")[0]; if (ga) tryBuy("unit:garrison", ga); }
  /* China's DF-26, once its talent opens it */
  if (side === "china" && mine.filter(function (q) { return q.type === "df26"; }).length < 1) { var da = E.arrivalsFor(st, side, "df26")[0]; if (da) tryBuy("unit:df26", da); }
  /* one radar plane, for Track and Target (Captain Russell, 25 Dec 2026) */
  if (!mine.some(function (q) { return U[q.type].role === "Early warning"; })) { var ra = E.arrivalsFor(st, side, side === "usa" ? "e3" : "kj500")[0]; if (ra) tryBuy(T("e3", "kj500"), ra); }
  var nu = 0, most = easy ? 1 : 3;
  for (var pass = 0; pass < 2 && nu < most; pass++) want.forEach(function (it) {
    if (nu >= most) return; var at = E.arrivalsFor(st, side, it.slice(5))[0]; if (at && tryBuy(it, at)) nu++;
  });
  /* a damaged aircraft flies home by itself (gameplay review, 21 Dec 2026): no orders for it */
  mine.forEach(function (u) { if (E.damaged(u)) delete o.units[u.id]; });
  /* Easy: parked aircraft it forgets about today (never one in the air, which would run out of fuel, and never a
     tanker the others may count on), and an airlift that starts late */
  if (easy) mine.forEach(function (u) {
    var d = U[u.type], b = d.kind === "air" && E.baseAt(st, u.x, u.y);
    if (!b || b.side !== side || d.refuel) return;
    if (d.carry ? game.turn < EASY.liftDay : rnd() < EASY.idle) delete o.units[u.id];
  });
  /* nothing stays where the typhoon will be tonight */
  if (E.active(game, "typhoon").length) mine.forEach(function (u) {
    var c = o.units[u.id], e = (c && c.to) || [u.x, u.y];
    if (!E.isAir(u) || u.x == null || E.damaged(u) || !E.inStorm(game, e[0], e[1])) return;
    if (c) { delete c.to; delete c.drop; }
    setMove(u, best(u, function (p) { return -d2(p, [u.x, u.y]) - (samThreat(p[0], p[1]) ? 3 : 0); }));
    if (!ok(function () {})) delete o.units[u.id];
  });
  return okAll(o);
}

/* the Allied reinforcements pick: airlift for a side with none left, else the costliest */
function pickAlly(game, side) {
  var a = E.alliesOf(game, side); if (!a || a.pick) return null;
  var have = function (t) { return game.units.some(function (u) { return u.alive && u.side === side && u.type === t; }); };
  var lift = a.opts.filter(function (t) { return U[t].carry && !have(t); })[0];
  return lift || a.opts.slice().sort(function (p, q) { return (U[q].cost || 0) - (U[p].cost || 0); })[0];
}

/* the order a style works its side's three branches; each branch from the top down */
var BR_ORDER = {
  usa: {balanced: ["info", "air", "reach"], aggressive: ["air", "info", "reach"], defensive: ["info", "reach", "air"]},
  china: {balanced: ["mass", "rocket", "iads"], aggressive: ["rocket", "mass", "iads"], defensive: ["iads", "mass", "rocket"]}
};
function talentOrder(style, side) {
  var o = [], by = (BR_ORDER[side][style] || BR_ORDER[side].balanced);
  by.forEach(function (b) { Object.keys(E.UPGRADES).forEach(function (k) { var u = E.UPGRADES[k]; if (u.branch === b) o.push(k); }); });
  return o;
}
function pickTalent(style, side) { return talentOrder(style, side)[0]; }
root.SFBot = {pickAlly: pickAlly, pickTalent: pickTalent, orders: orders, pickCoa: pickCoa, pickPerk: pickPerk, STYLES: ["balanced", "aggressive", "defensive"], LEVELS: ["easy", "normal"]};
if (typeof module !== "undefined" && module.exports) module.exports = root.SFBot;
})(typeof window !== "undefined" ? window : globalThis);
