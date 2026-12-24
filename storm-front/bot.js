/* Storm Front (Storm HQ, Det 250): the computer staff (week 6). One function, SFBot.orders(game, side, opts),
   writes a whole side's orders the way a simple, sensible staff would: land garrisons on the nearest islands,
   cover them with fighters, strike what it can see, keep aircraft within fuel reach, buy income first.
   It plays from its own side's view only (SFEngine.view), so it never sees through the fog.
   Used by the balance runs (tools/storm-front-balance.mjs: computer-run test matches) and as the practice
   opponent. It is a yardstick for balance, not a model of good play: cadet staffs should beat it.
   opts: {seed, style: "balanced" | "aggressive" | "defensive"}. */
(function (root) {
"use strict";
var E = root.SFEngine || (typeof require === "function" ? require("./engine.js") : null);
var U = E.UNITS, SC = E.SCENARIO;

/* The computer staff's perk and COA (Captain Russell, 13 and 23 Dec 2026): they follow its style. */
function pickPerk(style) { return style === "aggressive" ? "strike" : style === "defensive" ? "defend" : "seize"; }
function pickCoa(style) { return style === "aggressive" ? "base" : style === "defensive" ? "turtle" : "hop"; }
function blank() { return {units: {}, sat: null, sat2: null, mainEffort: null, link: null, goal: null, lesson: [], reload: [], posture: {}, buy: [], approve: {}}; }
function rng(seed) { var r = (Math.abs(seed | 0) % 2147483646) + 1; return function () { r = (r * 16807) % 2147483647; return r / 2147483647; }; }

function orders(game, side, opts) {
  opts = opts || {};
  var style = opts.style || "balanced", rnd = rng((opts.seed || 1) * 31 + game.turn * 977 + (side === "usa" ? 7 : 13));
  var v = E.view(game, side), st = E.stateFromView(v), them = E.OTHER[side], o = blank();
  var mine = st.units.filter(function (u) { return u.side === side && u.alive !== false && u.x != null; });
  var foes = v.enemies.filter(function (q) { return q.x != null; });
  /* ground targets: what it sees now, plus enemy garrisons and batteries it saw before (they don't move) */
  var seenIds = {}; foes.forEach(function (q) { seenIds[q.id] = true; });
  var grounds = foes.filter(function (q) { var qd = U[q.type]; return qd && (qd.kind === "ground" || q.parked); })
    .concat((v.ghosts || []).filter(function (q) { return !seenIds[q.id] && q.x != null && U[q.type] && U[q.type].kind === "ground" && !U[q.type].move && v.turn - q.turn <= 3; }));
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
  function hostileAt(x, y) { return E.cityAt(x, y) || (st.shipping || []).some(function (c) { return c[0] === x && c[1] === y; }); }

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

  /* what the A5/A9 learned: the lasting lessons first, supply or research when nothing else is on offer */
  var LS = E.lessonsNow(st, side), keep = ["rails", "tactics", "jink", "bda", "turn", "racks", "radars", "fuel", "patrol", "ground", "route", "share", "road", "stock", "study"];
  o.lesson = LS.offer.slice().sort(function (a, b) { return keep.indexOf(a) - keep.indexOf(b); }).slice(0, LS.left);
  /* main effort and the team orders */
  o.mainEffort = style === "aggressive" ? "burn" : style === "defensive" ? "protect" : supply < 6 ? "logistics" : (st.turn % 3 === 0 ? "research" : "burn");
  if (st.turn >= st.turns) o.mainEffort = "show";   /* on the last day a Victory Point beats supply or research */
  var phaseMe = PLN && PLN.me ? PLN.me[game.turn <= 3 ? 0 : game.turn <= 7 ? 1 : 2] : null;
  if (phaseMe && E.FOCUS.some(function (f) { return f.k === phaseMe; })) o.mainEffort = phaseMe;
  if (opts.me !== undefined) o.mainEffort = opts.me;   /* a person holds the JFACC seat: plan with what they picked, or nothing */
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
    /* a supply run (24 Dec 2026): deliver where it pays most, else head that way */
    var runs = [].concat.apply([], isl.filter(held).map(function (i) { return i.cells; })).concat(fieldsOf(side).filter(function (b) { return b.kind && b.kind !== "main" && !b.out; }).map(function (b) { return [b.x, b.y]; }))
      .filter(function (c) { return E.deliverWorth(st, side, c[0], c[1]) > 0; });
    function run(load) {
      if (!runs.length) return false;
      var ord = load ? {load: ["supply"]} : {};
      var p = cellsFor(u).filter(function (q) { return E.deliverWorth(st, side, q[0], q[1]) > 0 && !samThreat(q[0], q[1]); })
        .sort(function (a, b) { return E.deliverWorth(st, side, b[0], b[1]) - E.deliverWorth(st, side, a[0], a[1]); })[0];
      if (p) {
        o.units[u.id] = Object.assign({deliver: true}, ord); setMove(u, p);
        if (ok(function () {})) return true;
        delete o.units[u.id];
      }
      if (load) o.units[u.id] = ord;
      setMove(u, best(u, function (q) { return -Math.min.apply(null, runs.map(function (c) { return d2(q, c); })) - (samThreat(q[0], q[1]) ? 5 : 0); }));
      return true;
    }
    if (u.stores) { run(false); return; }
    if (E.aboardSam(st, u)) return;   /* carrying a SAM: the computer staff never loads one, so this is a person's */
    var cap = E.cargoCap(st, u), empty = E.cargoEmpty(st, u), onBase = E.baseAt(st, u.x, u.y);
    var waiting = empty && onBase && onBase.side === side && !E.damaged(u) ? E.loadable(st, u).filter(function (q) { return q.type === "garrison" && !claimed[q.id] && !E.islandAt(q.x, q.y); }).slice(0, cap) : [];
    waiting.forEach(function (q) { claimed[q.id] = true; });
    var load = waiting.length ? waiting.map(function (q) { return q.id; }) : null;
    var mainHere = empty && onBase && onBase.side === side && onBase.kind === "main" && !E.damaged(u);
    if (mainHere && (!load || !target) && run(true)) return;
    if (empty && !load) {
      var gb = mine.filter(function (q) { return q.type === "garrison" && !q.aboard && !E.islandAt(q.x, q.y) && E.baseAt(st, q.x, q.y); })[0];
      var bh = gb ? E.baseAt(st, gb.x, gb.y) : Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === side; })
        .sort(function (a, b) { return (b.kind === "main") - (a.kind === "main") || E.dist(u.x, u.y, a.x, a.y) - E.dist(u.x, u.y, b.x, b.y); })[0];
      if (bh && !(u.x === bh.x && u.y === bh.y) && (gb || !mainHere)) setMove(u, best(u, function (p) { return -d2(p, [bh.x, bh.y]) - (samThreat(p[0], p[1]) ? 5 : 0); }));
      return;
    }
    if (!target) {      /* nothing to carry to: go home and park */
      var home = fieldsOf(side).slice().sort(function (a, b) { return E.dist(u.x, u.y, a.x, a.y) - E.dist(u.x, u.y, b.x, b.y); })[0];
      if (!E.baseAt(st, u.x, u.y)) setMove(u, best(u, function (p) { return -d2(p, [home.x, home.y]) - (samThreat(p[0], p[1]) ? 5 : 0); }));
      return;
    }
    var beach = target.cells.filter(function (c) { return E.landingOk(c[0], c[1], st); });
    var reach = cellsFor(u).filter(function (p) { return beach.some(function (c) { return c[0] === p[0] && c[1] === p[1]; }); });
    if (reach.length) {
      var p = reach[0]; o.units[u.id] = {to: p, drop: true}; if (load) o.units[u.id].load = load;
      if (!ok(function () {})) { delete o.units[u.id].drop; } else lifting[target.id] = true;
    } else { setMove(u, best(u, function (p) { return -nearCell(target, p) - (samThreat(p[0], p[1]) ? 4 : 0); })); if (load) { o.units[u.id] = o.units[u.id] || {}; o.units[u.id].load = load; } }
  });

  /* USA: a garrison on a held island builds an ACE strip when supply allows (21 Dec 2026) */
  if (side === "usa") mine.filter(function (u) { return u.type === "garrison"; }).forEach(function (u) {
    if (u.aboard || !E.islandAt(u.x, u.y) || supply - spent < 3 + E.garrisonCost(st, side)) return;
    o.units[u.id] = {ace: true}; if (ok(function () {})) spent += 3; else delete o.units[u.id]; });

  /* the A4/A7's reloads (24 Dec 2026): the emptiest fighters parked on a base first, then SAMs, then bombers */
  var dry = function (u) { return E.magOf(u) == null ? (u.salvos || 0) : E.magOf(u); };
  o.reload = mine.filter(function (u) { return !E.damaged(u) && !E.reloadWhy(st, side, u); })
    .sort(function (a, b) { return !!U[b.type].aa - !!U[a.type].aa || !!U[b.type].sam - !!U[a.type].sam || dry(a) - dry(b); })
    .slice(0, E.reloadsFor(st, side)).map(function (u) { return u.id; });
  /* a fighter with no missiles flies back to the nearest field and waits there for its reload */
  function goReload(u) {
    if (E.magOf(u) !== 0 || o.reload.indexOf(u.id) >= 0) return false;
    if (u.parked) return true;
    setMove(u, best(u, function (p) { return -Math.min.apply(null, fieldsOf(side).map(function (b) { return d2(p, [b.x, b.y]); })) * 3 - (samThreat(p[0], p[1]) ? 2 : 0); }));
    return true;
  }
  /* A3: fighters cover the focus island and contest islands the enemy holds */
  var contest = isl.filter(function (i) { return theirGar(i) || st.islands[i.id].holder === them; });
  var covers = [focus].concat(contest).concat(isl);
  var fi = 0, seadTgt = null, hunters = 0;
  var support = foes.filter(function (q) { var qd = U[q.type]; return qd && qd.kind === "air" && !q.parked && !qd.aa && !qd.sam; });
  mine.filter(function (u) { var d = U[u.type]; return d.kind === "air" && d.aa && !d.wingman; }).forEach(function (u) {
    var d = U[u.type];
    if (goReload(u)) return;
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
  /* CCA wingmen fly to where the first fighter ends its move (ending in its cell makes it the wingman) */
  var lead = mine.filter(function (u) { return U[u.type].aa && U[u.type].kind === "air" && !U[u.type].wingman; })[0];
  mine.filter(function (u) { return U[u.type].wingman; }).forEach(function (u) {
    if (!lead) return; var lo = o.units[lead.id] && o.units[lead.id].to || [lead.x, lead.y];
    setMove(u, best(u, function (p) { return -d2(p, lo) * 3 - (samThreat(p[0], p[1]) ? 2 : 0); }));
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
  /* A2 target designation (deeper options, 21 Dec 2026): mark the targets of today's strikes, salvos, missiles and
     SEAD that it sees now, the costliest first */
  var cost = function (id) { var q = foes.filter(function (f) { return f.id === id; })[0]; return q && U[q.type] ? U[q.type].cost : 0; };
  var tgs = [];
  Object.keys(o.units).forEach(function (id) { var q = o.units[id]; [q.strike, q.salvo, q.fire].forEach(function (x) { if (x && x.target && tgs.indexOf(x.target) < 0) tgs.push(x.target); }); });
  if (seadTgt && tgs.indexOf(seadTgt) < 0) tgs.push(seadTgt);
  o.mark = [];
  tgs.filter(function (id) { return seenIds[id]; }).sort(function (a, b) { return cost(b) - cost(a) || (a < b ? -1 : 1); }).forEach(function (id) {
    if (o.mark.length >= E.marksFor(st, side)) return; o.mark.push(id); if (!ok(function () {})) o.mark.pop();
  });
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
  /* the datalink (24 Dec 2026): the pair whose link reaches the most enemy aircraft it sees now, else the pair closest together */
  var endOf = function (u) { return (o.units[u.id] && o.units[u.id].to) || [u.x, u.y]; }, lk = null, ls = -1e9;
  mine.filter(function (q) { return E.linkSensor(st, side, q); }).forEach(function (q) {
    mine.filter(function (f) { return E.linkFighter(st, side, f) && E.magOf(f) !== 0; }).forEach(function (f) {
      var qa = endOf(q), fa = endOf(f), rg = U[f.type].aaRange + E.LINK_REACH;
      var n = foes.filter(function (e) { return U[e.type] && U[e.type].kind === "air" && !e.parked && d2(qa, [e.x, e.y]) <= U[q.type].see && d2(fa, [e.x, e.y]) <= rg; }).length;
      var sc = n * 20 - d2(qa, fa) - (E.baseAt(st, fa[0], fa[1]) ? 8 : 0); if (sc > ls) { ls = sc; lk = {s: q.id, f: f.id}; }
    });
  });
  o.link = lk;
  /* the A5/A9's objective for tomorrow: a landing under way, an island the enemy is close to, then a target in sight */
  var ours = isl.filter(held), comes = isl.filter(function (i) { return lifting[i.id] && !held(i); })[0], pressed = ours.filter(function (i) { return foes.some(function (q) { return nearCell(i, [q.x, q.y]) <= E.GOAL_NEAR; }); })[0];
  var prey = foes.filter(function (q) { return U[q.type] && q.type !== "decoy" && U[q.type].kind === "air" && !q.parked; }).sort(function (a, b) { return nearCell(focus, [a.x, a.y]) - nearCell(focus, [b.x, b.y]); })[0];
  [comes && {k: "take", id: comes.id}, pressed && {k: "defend", id: pressed.id}, prey && {k: "destroy", id: prey.id}, !held(focus) && {k: "take", id: focus.id}, ours[0] && {k: "defend", id: ours[0].id}]
    .some(function (g) { if (!g || E.goalWhy(st, side, g, o)) return false; o.goal = g; return true; });
  /* tankers: orbit near the fighters' work, 2 cells short of the focus island */
  mine.filter(function (u) { return U[u.type].refuel; }).forEach(function (u) {
    setMove(u, best(u, function (p) { return -Math.abs(d2(p, focusCell) - 3) * 2 - (samThreat(p[0], p[1]) ? 6 : 0); }));
    /* its refuel plan: the aircraft that end the day in the air within its reach, fighters first */
    var ta = endOf(u), fed = mine.filter(function (q) { var e = endOf(q); return E.isAir(q) && !U[q.type].refuel && !E.damaged(q) && !E.fieldAt(st, side, e[0], e[1]) && d2(e, ta) <= E.TANKER_REACH; })
      .sort(function (a, b) { return !!U[b.type].aa - !!U[a.type].aa || (a.id < b.id ? -1 : 1); }).slice(0, E.tankCap(st, side, u)).map(function (q) { return q.id; });
    if (fed.length) { (o.units[u.id] = o.units[u.id] || {}).tank = fed; if (!ok(function () {})) delete o.units[u.id].tank; }
  });
  /* SAMs (21 Dec 2026): a posture by style (aggressive Hit and Run, defensive Stealth, else Enhanced Sensors; a SAM
     facing enemy jets in reach goes Hit and Run) */
  var sams = mine.filter(function (u) { return U[u.type].sam && u.type !== "decoy"; });
  sams.forEach(function (u) {
    var near = foes.some(function (q) { return U[q.type] && U[q.type].kind === "air" && E.dist(q.x, q.y, u.x, u.y) <= 3; });
    (o.units[u.id] = o.units[u.id] || {}).mode = near || style === "aggressive" ? "scoot" : style === "defensive" ? "stealth" : "sensors"; });
  /* buying: income first, then upgrades with research points, then fighters and SAMs */
  var bid = 0, cat = E.catalog(game, side);
  function tryBuy(item, at, extra) {
    var c = cat.filter(function (q) { return q.item === item; })[0]; if (!c) return false;
    var reserve = wanted.length && !Object.keys(lifting).length ? E.garrisonCost(st, side) : 0;
    if (!c.res && supply - spent - c.cost < reserve) return false;
    var e = {id: "bot" + game.turn + "-" + (bid++), item: item}; if (at) e.at = at; if (extra) e.unit = extra;
    var f = E.buyField(E.itemSeat(item)), t = JSON.parse(JSON.stringify(o)); t[f] = (o[f] || []).concat([e]); if (c.approve) t.approve[e.id] = true;
    if (E.validate(game, side, okAll(t)).errors.length) return false;
    o[f] = (o[f] || []).concat([e]); if (c.approve) o.approve[e.id] = true; if (!c.res) spent += c.cost; return true;
  }
  var main = fieldsOf(side).filter(function (b) { return b.kind === "main"; })[0].id;
  /* the tech tree (16 Dec 2026): build the production buildings in an order that fits the style, a few a day,
     then upgrades, then units from whatever stands */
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
  if (ops < (style === "aggressive" ? 1 : 2) && game.turn <= 7 || (E.hasPerk(st, side, "sustain") && ops < E.OUTPOST_MAX && game.turn <= 7)) sendTeam();
  bOrder.forEach(function (k) { if (nb < 2 && !built[k] && tryBuy("bld:" + k, main)) nb++; });
  var upOrder = (style === "aggressive" ? ["lraam", "pods", "agile", "sensor", "mags", "erint", "boom", "farp"]
    : style === "defensive" ? ["erint", "agile", "sigint", "lraam", "rrr", "constellation", "sensor", "boom"]
    : ["agile", "lraam", "erint", "sensor", "pods", "constellation", "boom", "lift"]).map(function (k) { return "upg:" + k; });
  upOrder.forEach(function (k) { if (!v.upgrades.done[k.slice(4)]) tryBuy(k); });
  var T = function (u, c) { return "unit:" + (side === "usa" ? u : c); };
  var want = style === "aggressive" ? [T("f35", "j35"), T("b2", "h6k"), T("f22", "j20"), T("kc46", "yy20")]
    : style === "defensive" ? [T("patriot", "hq9"), T("f22", "j20"), T("e3", "kj500"), T("f35", "j35")]
    : [T("f35", "j35"), T("kc46", "yy20"), T("b2", "h6k"), T("e3", "kj500"), T("patriot", "hq9")];
  /* a lost engineer team is replaced while it still wants Outposts */
  if ((ops < 1 && game.turn <= 6 || Object.keys(st.bases).some(function (k) { return st.bases[k].side === side && st.bases[k].runway === "cratered"; })) && !mine.some(function (q) { return U[q.type].eng; })) { var ea = E.arrivalsFor(st, side, side === "usa" ? "redhorse" : "cneng")[0]; if (ea) tryBuy(T("redhorse", "cneng"), ea); }
  /* garrisons (bought units since 21 Dec 2026): keep one waiting on a base while an island is still wanted */
  var spare = mine.filter(function (q) { return q.type === "garrison" && !E.islandAt(q.x, q.y); }).length;
  if (wanted.length && spare < 1) { var ga = E.arrivalsFor(st, side, "garrison")[0]; if (ga) tryBuy("unit:garrison", ga); }
  var nu = 0;
  for (var pass = 0; pass < 2 && nu < 3; pass++) want.forEach(function (it) {
    if (nu >= 3) return; var at = E.arrivalsFor(st, side, it.slice(5))[0]; if (at && tryBuy(it, at)) nu++;
  });
  /* a damaged aircraft flies home by itself (gameplay review, 21 Dec 2026): no orders for it */
  mine.forEach(function (u) { if (E.damaged(u)) delete o.units[u.id]; });
  return okAll(o);
}

root.SFBot = {orders: orders, pickCoa: pickCoa, pickPerk: pickPerk, STYLES: ["balanced", "aggressive", "defensive"]};
if (typeof module !== "undefined" && module.exports) module.exports = root.SFBot;
})(typeof window !== "undefined" ? window : globalThis);
