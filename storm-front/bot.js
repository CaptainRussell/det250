/* Storm Front (Storm HQ, Det 250): the computer staff (week 6). One function, SFBot.orders(game, side, opts),
   writes a whole side's orders the way a simple, sensible staff would: land infantry on the nearest islands,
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
  /* ground targets: what it sees now, plus enemy infantry and batteries it saw before (a DF-26 barely moves) */
  var seenIds = {}; foes.forEach(function (q) { seenIds[q.id] = true; });
  var grounds = foes.filter(function (q) { var qd = U[q.type]; return qd && (qd.kind === "ground" || q.parked); })
    .concat((v.ghosts || []).filter(function (q) { return !seenIds[q.id] && q.x != null && U[q.type] && U[q.type].kind === "ground" && (!U[q.type].move || U[q.type].missile) && v.turn - q.turn <= 3; }));
  /* destroying the enemy Main Base wins the match (24 Dec 2026): the aggressive staff goes for it, the others once it is half down */
  /* enemy bases it has found are targets too, once they may be struck (Captain Russell, 22 Dec 2026: bases can fall) */
  Object.keys(st.bases).forEach(function (k) { var b = st.bases[k]; if (b.side === them && !b.out) grounds.push({id: b.id, type: null, base: true, x: b.x, y: b.y, worth: b.kind === "main" ? (style === "aggressive" || (b.hp != null && b.hp <= E.BASE_HP.main / 2) ? 12 : 5.5) : 6.5}); });
  /* and the buildings it has seen, the ones that make units first */
  E.allBuildings(st, them).forEach(function (b) { grounds.push({id: b.id, type: null, base: true, bld: true, hp: E.bldHp(b), x: b.x, y: b.y, worth: 2.2 + E.BUILDINGS[b.kind].cost * (E.makes(them, b.kind).length ? .5 : .35)}); });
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
  /* the Offensive Cyber Team (28 Dec 2026): saved for a day the strikers can use it, with SAMs known to be in their way, and
     not saved past the last few days. opts.cyber === false: a person holds the JFACC seat, so it isn't the computer's to use. */
  var knownSams = foes.concat((v.ghosts || []).filter(function (q) { return !seenIds[q.id] && v.turn - q.turn <= 3; })).filter(function (q) { return U[q.type] && U[q.type].sam && q.x != null; });
  var shooters = mine.filter(function (u) { var d = U[u.type]; return !E.damaged(u) && (d.multirole || (d.salvos && u.salvos)); }).length;
  if (opts.cyber !== false && E.cyberReady(game, side) && ((knownSams.length >= 2 && shooters >= 3 && st.turn >= 4) || st.turn >= st.turns - 2)) o.cyber = true;
  var samsOut = !!o.cyber || E.samsDown(st, them);
  /* the enemy SAM threat at a cell, from what this side can see */
  function samThreat(x, y) {
    if (samsOut) return false;
    return foes.some(function (q) { var d = U[q.type]; return d && d.sam && E.dist(q.x, q.y, x, y) <= d.samRange + (q.side === "china" && E.padAt(st, "china", q.x, q.y) ? 1 : 0); });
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
  /* an Outpost claims an island and an infantry unit protects it (Captain Russell, 26 Dec 2026): it wants both on each one */
  var ourBase = function (i) { return E.islandOwner(st, i) === side; }, theirBase = function (i) { return E.islandOwner(st, i) === them; };
  var ourTeam = function (i) { return mine.some(function (u) { return U[u.type].eng && !u.aboard && E.islandAt(u.x, u.y) === i; }); };
  var wanted = isl.filter(function (i) { return !ourBase(i) || !ourGar(i); }).sort(function (a, b) { return (ourBase(a) ? 1 : 0) - (ourBase(b) ? 1 : 0); });
  if (style === "defensive") wanted = wanted.slice(0, 2);
  var focus = (wanted[0] || isl[0]);
  var focusCell = focus.cells[0];

  var foeMain = Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === them && b.kind === "main"; })[0];
  var foeGuess = SC.bases.filter(function (b) { return b.side === them && b.kind === "main"; })[0];

  /* main effort and the team orders */
  o.mainEffort = style === "aggressive" ? "burn" : style === "defensive" ? "show" : supply < 6 ? "logistics" : (st.turn % 3 === 0 ? "research" : "burn");
  if (st.turn >= st.turns) o.mainEffort = "show";   /* on the last day a Victory Point beats supply or research */
  var phaseMe = PLN && PLN.me ? PLN.me[game.turn <= 3 ? 0 : game.turn <= 7 ? 1 : 2] : null;
  if (phaseMe && E.FOCUS.some(function (f) { return f.k === phaseMe; })) o.mainEffort = phaseMe;
  if (opts.me !== undefined) o.mainEffort = opts.me;   /* a person holds the A5/A9 seat: only what they locked in counts */
  if (v.satTurn) { var tx = Math.max(0, Math.min(SC.w - 1, focusCell[0] + (side === "usa" ? -2 : 2))), ty = focusCell[1]; o.sat = [tx, ty];
    /* the enemy Main Base has to be found before it can be struck: photos of its likely sites, one a day, once the match is under way */
    if (!foeMain && style !== "defensive" && st.turn >= 3) { var likely = [foeGuess].concat((SC.spots || {})[them] || []).map(function (q) { return q && (q.x != null ? [q.x, q.y] : [q[0], q[1]]); }).filter(Boolean); o.sat = likely[(st.turn - 3) % likely.length]; }
  }
  /* with an airlifter on hand (or its hangar up) and an island still to claim, one engineer team waits for the flight at the
     Main Base while the other keeps building; a team whose Outpost stands on an island flies on from there instead */
  var homeBase = fieldsOf(side).filter(function (b) { return b.kind === "main"; })[0];
  /* Outposts standing and in work: at the cap no team flies out (1 Jan 2027) */
  var opsAll = Object.keys(st.bases).filter(function (k) { return st.bases[k].side === side && st.bases[k].kind !== "main"; }).length + mine.filter(function (q) { return E.atOutpost(q); }).length, opFull = opsAll >= E.OUTPOST_MAX;
  var flyer = null, bareNow = !opFull && wanted.some(function (i) { return !ourBase(i) && !ourTeam(i); });
  if (homeBase && bareNow && st.turns - st.turn >= 2 && (mine.some(function (u) { return U[u.type].carry; }) || E.buildings(st, side, "amh").length)
    && !mine.some(function (u) { return U[u.type].eng && (u.aboard || E.islandAt(u.x, u.y)); }))
    flyer = mine.filter(function (u) { return U[u.type].eng && !u.aboard && !u.work && !E.islandAt(u.x, u.y); }).sort(function (a, b) { return E.dist(a.x, a.y, homeBase.x, homeBase.y) - E.dist(b.x, b.y, homeBase.x, homeBase.y); })[0] || null;
  /* a damaged base (24 Dec 2026): the engineer team on it repairs it, or the nearest free team drives back to it */
  Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === side && (b.runway === "cratered" || (b.kind === "main" && E.baseHurt(b))) && !E.fixTeam(st, b); })
    .sort(function (a, b) { return (b.kind === "main") - (a.kind === "main"); }).forEach(function (b) {
      var away = function (u) { return E.dist(u.x, u.y, b.x, b.y); };
      var t = mine.filter(function (u) { return U[u.type].eng && !u.aboard && !u.work && !o.units[u.id] && (u !== flyer || b.runway === "cratered") && (!away(u) || b.runway === "cratered"); }).sort(function (p, q) { return away(p) - away(q); })[0]; if (!t) return;
      if (!away(t)) { if (supply - spent >= E.fixCost(st, side)) { o.units[t.id] = {fix: true}; spent += E.fixCost(st, side); } return; }
      var go = E.moveCells(game, t, o).slice().sort(function (p, q) { return E.dist(p[0], p[1], b.x, b.y) - E.dist(q[0], q[1], b.x, b.y); })[0];
      if (go && E.dist(go[0], go[1], b.x, b.y) < away(t)) { o.units[t.id] = {to: go}; if (go[0] === b.x && go[1] === b.y && supply - spent >= E.fixCost(st, side)) { o.units[t.id].fix = true; spent += E.fixCost(st, side); } }
    });

  /* move helpers */
  function cellsFor(u) {
    return E.moveCells(game, u, o).filter(function (p) {
      if (E.isAir(u) && E.inStorm(game, p[0], p[1])) return false;   /* never end the day in the typhoon */
      if (E.isAir(u)) { var f = E.fuelCheck(game, u, p); if (f && !f.ok) return false; }
      return true;
    });
  }
  function best(u, score, cells) {
    var cs = cells || cellsFor(u); if (!cs.length) return null;
    var top = null, ts = -1e9;
    cs.forEach(function (p) { var s = score(p) + rnd() * 0.01; if (s > ts) { ts = s; top = p; } });
    return top;
  }
  function setMove(u, p) { if (p && !(p[0] === u.x && p[1] === u.y)) (o.units[u.id] = o.units[u.id] || {}).to = [p[0], p[1]]; }
  function d2(p, c) { return E.dist(p[0], p[1], c[0], c[1]); }
  function nearCell(i, p) { return i.cells.reduce(function (m, c) { return Math.min(m, d2(p, c)); }, 99); }

  /* ---- the fight (26 Dec 2026) ----
     The staff plans one package a day, the way a cadet staff should: the tankers first (they decide how far everyone
     can go), then the targets worth hitting and who hits them, then the fighters, who fly in groups over the strikers,
     the island it wants or enemy aircraft it can beat. Every weight is in supply or Victory Points. */
  var CARE = {aggressive: .6, balanced: .9, defensive: 1.3}[style];
  var contest = isl.filter(function (i) { return theirGar(i) || theirBase(i) || st.islands[i.id].holder === them; });
  var eMain = foeMain, guess = foeGuess;
  var sky = foes.filter(function (q) { return U[q.type] && U[q.type].kind === "air" && !q.parked; }), guns = sky.filter(function (q) { return U[q.type].aa; });
  var esams = samsOut ? [] : knownSams;
  function rngOf(q) { return (U[q.type].aaRange || 1); }
  function samReach(q) { return U[q.type].samRange + (/hills/.test(E.tileAt(q.x, q.y)) ? 1 : 0) + (q.side === "china" && E.padAt(st, "china", q.x, q.y) ? 1 : 0); }
  /* the supply it may lose by ending the day at p: enemy fighters in range now or by tonight, and SAMs that would see it */
  function danger(u, p, wing) {
    var d = U[u.type], each = d.cost / d.hp, n = 0;
    guns.forEach(function (f) { var dd = d2(p, [f.x, f.y]); if (dd > U[f.type].move + rngOf(f)) return; n += (dd <= rngOf(f) + 1 ? .8 : .3) * E.odds(st, f, u, "aa").pct / 100 * each; });
    n /= 1 + .5 * (wing || 0);
    esams.forEach(function (q) { var dd = d2(p, [q.x, q.y]); if (dd > samReach(q)) return; n += (d.stealth && dd > 1 ? .25 : 1) * E.odds(st, q, u, "sam").pct / 100 * each * 1.3; });
    return n * CARE;
  }

  /* what a hit is worth, for each hit point it takes off */
  function prize(q) {
    if (q.bld) return q.worth;
    if (q.base) {
      var b = st.bases[q.id], hp = b.hp || E.BASE_HP[b.kind];
      return b.kind === "main" ? ({aggressive: 40, balanced: 22, defensive: 12}[style] + (E.BASE_HP.main - hp) * 4) / hp : 13 / hp;
    }
    var d = U[q.type], hpq = q.hp || d.hp, i = E.islandAt(q.x, q.y);
    if (q.type === "garrison") return (i ? 10 + (i === focus ? 3 : 0) : E.raidCell(them, q.x, q.y) ? 9 : 2) / hpq;   /* or ashore on our coast */
    if (d.eng && i) return 8 / hpq;   /* no team, no Outpost, no island */
    return (d.sam ? d.cost + 2 : d.missile ? d.cost + 3 : d.cost * 1.2) / hpq;
  }
  /* the chance a missile gets past the SAMs it knows of around a target */
  function through(q, stealthy, sent) {
    var p = 1; esams.forEach(function (s) { if (silenced[s.id] || d2([s.x, s.y], [q.x, q.y]) > samReach(s)) return; if ((sent || 0) >= 2) return; p *= 1 - E.odds(st, s, {type: "f22", side: side}, "intercept", {salvoStealth: stealthy}).pct / 100; });
    return p;
  }

  /* DIRMOBFOR: the tankers go first, short of today's objective; the first one covers the airlift until its island is claimed */
  var known = eMain || (style === "aggressive" && guess) || null;
  var goal = style === "aggressive" && known && game.turn >= 4 ? [known.x, known.y] : (contest[0] || focus).cells[0];
  var fuel = [], TR = E.tankerReach(st, side);
  mine.filter(function (u) { return U[u.type].refuel; }).forEach(function (u) {
    if (E.damaged(u)) return;
    var lift = !fuel.length && !ourBase(focus) && !theirBase(focus) && islandDist(side, focus) > 5, to = lift ? focus.cells[0] : goal;
    var p = best(u, function (p) { return -Math.abs(d2(p, to) - (lift ? 3 : 4)) * 1.5 - danger(u, p) * 2; });
    setMove(u, p); p = p || [u.x, u.y]; fuel.push({id: u.id, at: p, left: E.tankCap(st, side, u)});
  });
  function gas(p) { return fuel.filter(function (t) { return t.left > 0 && d2(p, t.at) <= TR; })[0] || null; }
  function needsGas(u, p) { var f = E.fuelCheck(game, u, p, o); return !!f && !f.ok; }
  /* the cells an aircraft can end the day on: with its own fuel, or beside a tanker that still has some to give */
  function flyTo(u) {
    return E.moveCells(game, u, o).filter(function (p) { return !E.inStorm(game, p[0], p[1]) && (!needsGas(u, p) || !!gas(p)); });
  }
  function takeGas(u) { var c = o.units[u.id], p = (c && c.to) || [u.x, u.y], t = needsGas(u, p) && gas(p); if (!t) return; t.left--; var c2 = o.units[t.id] = o.units[t.id] || {}; (c2.tank = c2.tank || []).push(u.id); }

  /* DIRMOBFOR: the airlift, planned after the tankers so a loaded airlifter can go farther than its own fuel */
  var lifting = {}, claimed = {}, samOut = {};
  function samIsle() {
    return isl.filter(function (i) { return held(i) && ourGar(i) && !samOut[i.id] && !mine.some(function (q) { return U[q.type].sam && !q.aboard && E.islandAt(q.x, q.y) === i; }); })
      .sort(function (a, b) { return islandDist(them, a) - islandDist(them, b); })[0] || null;
  }
  /* a raid (28 Dec 2026): once it has infantry on an island of its own, the next ones go for the enemy Main Base, two at a time.
     opts.raid (the balance tool's --raid) sends every one of them there from day 4, to measure how strong a rush is */
  var raid = (eMain || (opts.raid && guess)) && st.turns - st.turn >= 1 && (opts.raid ? game.turn >= 4 : style !== "defensive" && game.turn >= 5 && isl.some(function (i) { return ourGar(i); })) ? eMain || guess : null;
  mine.filter(function (u) { return U[u.type].carry; }).forEach(function (u) { airlift(u); takeGas(u); });
  /* infantry on a mainland close on the enemy: raiders on the Main Base, defenders on troops that landed */
  mine.filter(function (u) { return u.type === "garrison" && !u.aboard && !claimed[u.id] && !E.islandAt(u.x, u.y); }).forEach(function (u) {
    if (E.attackerFoe(st, u)) return;
    var over = E.raidCell(side, u.x, u.y), to = over ? eMain || guess : foes.filter(function (q) { return q.type === "garrison" && E.raidCell(them, q.x, q.y) && d2([q.x, q.y], [u.x, u.y]) <= 4; })[0];
    if (to) setMove(u, best(u, function (p) { return -d2(p, [to.x, to.y]); }, E.moveCells(game, u, o)));
  });
  /* one airlifter a day is enough for a raid while an island still needs troops */
  function raiders() { if (!wanted.some(function (i) { return !ourGar(i); })) return true; if (raiders.sent) return false; return mine.filter(function (q) { return q.type === "garrison" && !E.islandAt(q.x, q.y); }).length >= 2 && (raiders.sent = true); }
  function airlift(u) {
    /* a SAM goes to the island it holds nearest the enemy, once the Main Base keeps one */
    var big = E.aboardSam(st, u);
    if (big && U[big.type].sam) {
      if (E.damaged(u)) return;
      var si = samIsle(); if (!si) return; samOut[si.id] = true;
      var sr = flyTo(u).filter(function (p) { return E.islandAt(p[0], p[1]) === si; })[0];
      if (sr) { o.units[u.id] = {to: sr, lift: big.id}; if (!ok(function () {})) delete o.units[u.id]; }
      else setMove(u, best(u, function (p) { return -nearCell(si, p) - (samThreat(p[0], p[1]) ? 4 : 0); }, flyTo(u)));
      return;
    }
    /* what it wants aboard: an infantry unit and an engineer team together, from whatever waits where it stands */
    var open = raid && (opts.raid || raiders()) ? [] : wanted.filter(function (i) { return !lifting[i.id]; });
    var gars = E.garrisonsAboard(st, u), team = big || null, cap = E.cargoRoom(st, u), load = [], onBase = st.bases[E.padAt(st, side, u.x, u.y)] || null;
    /* the team that flies: the one set aside for it, or one whose island Outpost is up; the team at home keeps building */
    var idle = function (q) { return !opFull && U[q.type].eng && !q.work && !q.aboard && !claimed[q.id] && !o.units[q.id] && (q === flyer || (E.islandAt(q.x, q.y) && ourBase(E.islandAt(q.x, q.y)))); };
    var ashoreYet = function (q) { return q.type === "garrison" && !q.aboard && !claimed[q.id] && !E.islandAt(q.x, q.y) && !E.raidCell(side, q.x, q.y); };
    var bare = !opFull && open.some(function (i) { return !ourBase(i) && !ourTeam(i); });
    if (cap && !E.damaged(u)) E.loadable(st, u).forEach(function (q) {
      if (load.length >= cap) return;
      if (ashoreYet(q) && (raid || (gars + load.length < Math.max(1, cap - 1) && open.some(function (i) { return !ourGar(i); })))) { load.push(q.id); gars++; claimed[q.id] = true; }
      else if (idle(q) && !team && bare) { load.push(q.id); team = q; claimed[q.id] = true; }
    });
    var target = open.filter(function (i) { return (gars && !ourGar(i)) || (team && !ourBase(i) && !ourTeam(i) && !theirBase(i) && (gars || !theirGar(i))); })[0];
    if (!gars && !team) {
      if (onBase && onBase.side === side && !E.damaged(u) && samIsle()) {
        var here = mine.filter(function (q) { return U[q.type].sam && q.type !== "decoy" && !q.aboard && !claimed[q.id] && E.loadable(st, u).indexOf(q) >= 0; });
        if (here.length > (onBase.kind === "main" ? 1 : 0)) { var sIsl = samIsle(); samOut[sIsl.id] = true; claimed[here[0].id] = true; o.units[u.id] = {load: [here[0].id]}; setMove(u, best(u, function (p) { return -nearCell(sIsl, p) - (samThreat(p[0], p[1]) ? 4 : 0); })); if (!ok(function () {})) delete o.units[u.id]; return; }
      }
      /* fetch what waits elsewhere: an infantry unit on another base, or a team whose Outpost is up */
      var pick = open.length ? mine.filter(function (q) { return E.loadable(st, u).indexOf(q) < 0 && (ashoreYet(q) && E.baseAt(st, q.x, q.y) || (bare && idle(q))); })
        .sort(function (a, b) { return E.dist(u.x, u.y, a.x, a.y) - E.dist(u.x, u.y, b.x, b.y); })[0] : null;
      var bh = pick ? pick : Object.keys(st.bases).map(function (k) { return st.bases[k]; }).filter(function (b) { return b.side === side; })
        .sort(function (a, b) { return E.dist(u.x, u.y, a.x, a.y) - E.dist(u.x, u.y, b.x, b.y); })[0];
      if (bh && !(u.x === bh.x && u.y === bh.y) && (pick || !onBase)) setMove(u, best(u, function (p) { return -d2(p, [bh.x, bh.y]) - (samThreat(p[0], p[1]) ? 5 : 0); }));
      return;
    }
    /* the troops wait a day or two at the Main Base for the engineers who fly with them */
    if (target && !team && flyer && !claimed[flyer.id] && onBase && homeBase && onBase.id === homeBase.id && !ourBase(target) && !theirBase(target)) { if (load.length) o.units[u.id] = {load: load}; return; }
    if (!target && raid && gars) {
      if (gars < 2 && onBase && onBase.side === side && game.turn < st.turns - 4) { if (load.length) o.units[u.id] = {load: load}; return; }   /* it waits for a second one */
      var near1 = function (p) { return d2(p, [raid.x, raid.y]); }, cs = flyTo(u), land = cs.filter(function (p) { return E.raidCell(side, p[0], p[1]) && near1(p) > 0 && near1(p) <= 2; });
      var spot = best(u, function (p) { return -near1(p) * 2 - danger(u, p) * (land.length ? 1 : 2); }, land.length ? land : cs);
      setMove(u, spot); o.units[u.id] = o.units[u.id] || {}; if (load.length) o.units[u.id].load = load;
      if (land.length) { o.units[u.id].drop = true; if (!ok(function () {})) delete o.units[u.id].drop; }
      return;
    }
    if (!target) {      /* nowhere to land it: go home and park */
      var home = fieldsOf(side).slice().sort(function (a, b) { return E.dist(u.x, u.y, a.x, a.y) - E.dist(u.x, u.y, b.x, b.y); })[0];
      if (!onBase) setMove(u, best(u, function (p) { return -d2(p, [home.x, home.y]) - (samThreat(p[0], p[1]) ? 5 : 0); }));
      return;
    }
    var beach = target.cells, foesThere = theirGar(target) || theirBase(target);
    var reach = flyTo(u).filter(function (p) { return beach.some(function (c) { return c[0] === p[0] && c[1] === p[1]; }); });
    /* the team needs a cell an Outpost can stand on; then open ground, away from where the enemy lands */
    var site = function (c) { return team && E.outpostWhy(st, side, c[0], c[1], null, team.id) ? 1 : 0; }, rough = function (c) { return /jungle|hills/.test(E.tileAt(c[0], c[1])) ? 1 : 0; };
    reach.sort(function (a, b) { return site(a) - site(b) || rough(a) - rough(b); });
    if (reach.length) {
      o.units[u.id] = {to: reach[0]}; if (load.length) o.units[u.id].load = load;
      if (gars && !ourGar(target)) o.units[u.id].drop = true;
      if (team && !ourBase(target) && !ourTeam(target) && !foesThere) o.units[u.id].lift = team.id;   /* with the enemy ashore the troops clear the way first */
      if (!ok(function () {})) { delete o.units[u.id].drop; delete o.units[u.id].lift; } else lifting[target.id] = true;
    } else { setMove(u, best(u, function (p) { return -nearCell(target, p) - (samThreat(p[0], p[1]) ? 4 : 0); }, flyTo(u))); if (load.length) { o.units[u.id] = o.units[u.id] || {}; o.units[u.id].load = load; } }
  }

  /* A3: who hits what. Every striker's best shot is priced (what it should take off, less what it should cost), the best one
     is ordered, and the rest are priced again, so the shots add up on one target and don't pile onto a dead one */
  var left = {}, silenced = {}, went = {}, strikeAt = [], sentAt = {};
  function toGo(q) { return left[q.id] == null ? (q.bld ? q.hp : q.base ? st.bases[q.id].hp || E.BASE_HP[st.bases[q.id].kind] : q.hp || U[q.type].hp) : left[q.id]; }
  var aims = grounds.filter(function (q) { return !hostileAt(q.x, q.y) && (q.base || U[q.type]); });
  var strikers = mine.filter(function (u) { var d = U[u.type]; return !E.damaged(u) && (d.multirole || d.salvos || d.missile && !(u.ready && u.ready > st.turn)); });
  function shotsFor(u) {
    var d = U[u.type], out = [], cs = d.missile ? [[u.x, u.y]] : flyTo(u); if (!cs.length) return out;
    function spot(q, far) { var top = null, ts = -1e9; cs.forEach(function (p) { var dd = d2(p, [q.x, q.y]); if (dd > far) return; var s = -danger(u, p) - (needsGas(u, p) ? .3 : 0) + rnd() * .01; if (s > ts) { ts = s; top = p; } }); return top && {p: top, s: ts}; }
    aims.forEach(function (q) {
      var hp = toGo(q); if (hp <= 0) return; var w = prize(q), z;
      if (d.missile && d2([u.x, u.y], [q.x, q.y]) <= d.missile.range) out.push({v: w * Math.min(hp, d.missile.dmg) * E.odds(st, u, q, "salvo", {target: [q.x, q.y]}).pct / 100 * through(q, false, sentAt[q.id]), q: q, k: "fire", hit: d.missile.dmg});
      if (d.salvos && u.salvos && (z = spot(q, d.salvoRange))) { var n = Math.min(u.salvos, 2, Math.max(1, Math.ceil(hp / 1.4))); out.push({v: w * Math.min(hp, 2 * n) * E.odds(st, u, q, "salvo", {target: [q.x, q.y], from: z.p}).pct / 100 * through(q, d.salvoStealth, sentAt[q.id]) + z.s, q: q, k: "salvo", n: n, to: z.p, hit: 2 * n}); }
      if (d.strike && (d.multirole ? style !== "defensive" || q.type === "garrison" : d.strike >= 2) && (z = spot(q, 1))) out.push({v: w * Math.min(hp, d.dmg) * E.odds(st, u, q, "strike", {target: [q.x, q.y]}).pct / 100 + z.s, q: q, k: "strike", to: z.p, hit: d.dmg});
    });
    /* SEAD: a SAM it can see that covers a target worth a missile */
    if (d.multirole && !samsOut) foes.forEach(function (q) {
      if (!U[q.type] || !U[q.type].sam || silenced[q.id] || hostileAt(q.x, q.y)) return;
      var cover = aims.some(function (t) { return d2([t.x, t.y], [q.x, q.y]) <= samReach(q) && prize(t) * toGo(t) >= 8 && (sentAt[t.id] || mine.some(function (b) { return b.salvos && !went[b.id] && d2([b.x, b.y], [t.x, t.y]) <= U[b.type].salvoRange + U[b.type].move; })); });
      var z = spot(q, E.SEAD_RANGE); if (z) out.push({v: (cover ? 5 : 1.2) * E.odds(st, u, q, "sead").pct / 100 + z.s, q: q, k: "sead", to: z.p});
    });
    return out;
  }
  for (var tries = 0; tries < 24; tries++) {
    var pick = null;
    strikers.forEach(function (u) { if (!went[u.id]) shotsFor(u).forEach(function (s) { if (s.v > (U[u.type].multirole ? 1.6 : .6) && (!pick || s.v > pick.v)) { s.u = u; pick = s; } }); });
    if (!pick) break;
    var pu = pick.u, c = {}; went[pu.id] = true;
    if (pick.to && !(pick.to[0] === pu.x && pick.to[1] === pu.y)) c.to = pick.to;
    if (pick.k === "sead") c.loadout = "sead"; else { if (pick.k === "strike" && U[pu.type].multirole) c.loadout = "strike"; c[pick.k] = {x: pick.q.x, y: pick.q.y, target: pick.q.id}; if (pick.n) c[pick.k].n = pick.n; }
    o.units[pu.id] = c;
    if (!ok(function () {})) { delete o.units[pu.id]; continue; }
    takeGas(pu);
    if (pick.k === "sead") { silenced[pick.q.id] = true; continue; }
    left[pick.q.id] = toGo(pick.q) - pick.hit * .7; sentAt[pick.q.id] = (sentAt[pick.q.id] || 0) + (pick.k === "strike" ? 0 : pick.n || 1);
    if (pick.to) strikeAt.push(pick.to);
  }
  /* bombers with no shot today: an empty one goes home to reload, a loaded one closes on the next target from out of reach */
  mine.filter(function (u) { return U[u.type].salvos && !went[u.id] && !E.damaged(u); }).forEach(function (u) {
    var cs = flyTo(u), far = U[u.type].salvoRange, to = null, ts = -1e9; if (!cs.length) return;
    var hb = known || null, aim = u.salvos ? ((style !== "defensive" && hb && !contest.length) || (style === "aggressive" && hb) ? [hb.x, hb.y] : (contest[0] || focus).cells[0]) : null;
    var homes = fieldsOf(side);
    cs.forEach(function (p) { var s = -danger(u, p) * 2 + rnd() * .01 - (aim ? Math.abs(d2(p, aim) - far) : Math.min.apply(null, homes.map(function (b) { return d2(p, [b.x, b.y]); }))); if (s > ts) { ts = s; to = p; } });
    setMove(u, to); takeGas(u);
  });

  /* A3: the fighters, in groups of three or so. The first group covers today's strikers (or the island it wants), the next one
     the other islands; each jet takes the cell with the best trade: what it should shoot down, less what it should lose */
  var seadTgt = Object.keys(silenced)[0] || null;
  var support = sky.filter(function (q) { return !U[q.type].aa; });
  var jets = mine.filter(function (u) { var d = U[u.type]; return d.kind === "air" && d.aa && !went[u.id] && !E.damaged(u); });
  var posts = (strikeAt.length ? [strikeAt] : []).concat([focus].concat(contest.filter(function (i) { return i !== focus; })).concat(isl.filter(function (i) { return i !== focus && contest.indexOf(i) < 0; })).map(function (i) { return i.cells; }));
  var wings = [], aimedAt = {};
  jets.forEach(function (u, i) {
    var d = U[u.type], g = Math.floor(i / 3) % posts.length, post = posts[g], wing = wings[g] = wings[g] || [], cs = flyTo(u);
    if (!d.multirole) { var task = support.length && !guns.length || (support.length && style === "aggressive") ? "hunt" : "sweep"; if (E.taskOf(u) !== task) (o.units[u.id] = o.units[u.id] || {}).task = task; }
    if (d.multirole && u.loadout !== "aa") (o.units[u.id] = o.units[u.id] || {}).loadout = "aa";
    if (!cs.length) return;
    var top = null, ts = -1e9, tq = null, rg = d.aaRange + (E.has(st, side, "firstlook") ? 1 : 0);
    cs.forEach(function (p) {
      var near = post.reduce(function (m, c) { return Math.min(m, d2(p, c)); }, 99), mates = wing.filter(function (w) { return d2(w, p) <= 1; }).length, gain = 0, gq = null;
      sky.forEach(function (q) { if (d2(p, [q.x, q.y]) > rg) return; var x = E.odds(st, u, q, "aa").pct / 100 * U[q.type].cost / U[q.type].hp * (aimedAt[q.id] ? 1.5 : 1) * (q.hp < U[q.type].hp ? 1.5 : 1); if (x > gain) { gain = x; gq = q.id; } });
      var s = gain * 1.2 - danger(u, p, mates) - Math.max(0, near - 1) * 1.1 + Math.min(2, mates) * .5 - (needsGas(u, p) ? .4 : 0) + rnd() * .01;
      if (s > ts) { ts = s; top = p; tq = gq; }
    });
    if (tq) aimedAt[tq] = (aimedAt[tq] || 0) + 1;
    setMove(u, top); wing.push(top); takeGas(u);
  });
  /* Track and Target: the enemy units most of today's strikes, missiles and SEAD go for, else an aircraft in the air near
     our fighters, else the most valuable one in sight */
  var aimed = {};
  Object.keys(o.units).forEach(function (id) { var q = o.units[id]; [q.strike, q.salvo, q.fire].forEach(function (x) { if (x && x.target) aimed[x.target] = (aimed[x.target] || 0) + 1; }); });
  if (seadTgt) aimed[seadTgt] = (aimed[seadTgt] || 0) + 1;
  var ours = mine.filter(function (u) { return U[u.type].aa && u.x != null; }).map(function (u) { return (o.units[u.id] || {}).to || [u.x, u.y]; });
  var val = function (f) { return (aimed[f.id] || 0) * 20 + (U[f.type].kind === "air" && !f.parked && ours.some(function (p) { return E.dist(p[0], p[1], f.x, f.y) <= 3; }) ? 10 : 0) + (U[f.type].cost || 0); };
  o.mark = [];
  foes.filter(function (f) { return U[f.type] && U[f.type].kind !== "sea" && E.trackRadar(st, side, f); }).sort(function (p, q) { return val(q) - val(p) || (p.id < q.id ? -1 : 1); })
    .forEach(function (f) { if (o.mark.length < E.trackCap(st, side) && E.trackFits(st, side, o.mark.concat(f.id))) o.mark.push(f.id); });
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
  /* SAMs (21 Dec 2026): a posture by style (aggressive Rapid Deployment, else Enhanced Sensors; a SAM
     with a full magazine facing enemy jets in reach goes Rapid Deployment), and the day's reloads go to the emptiest SAMs first */
  var sams = mine.filter(function (u) { return U[u.type].sam && u.type !== "decoy" && !u.aboard && !claimed[u.id]; });
  sams.forEach(function (u) {
    var near = foes.some(function (q) { return U[q.type] && U[q.type].kind === "air" && E.dist(q.x, q.y, u.x, u.y) <= 3; });
    (o.units[u.id] = o.units[u.id] || {}).mode = E.magOf(u) >= 4 && (near || style === "aggressive") ? "rapid" : "sensors"; });
  o.reload = sams.filter(function (u) { return E.magOf(u) < (U[u.type].mag || 4); }).sort(function (a, b) { return E.magOf(a) - E.magOf(b); })
    .slice(0, E.reloadsFor(st, side)).map(function (u) { return u.id; });

  /* buying: income first, then fighters and SAMs */
  var bid = 0, cat = E.catalog(game, side);
  function tryBuy(item, at, extra) {
    if (easy && bid >= 2) return false;   /* an Easy staff buys two units a day at most */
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
  var built = {}; E.allBuildings(st, side).forEach(function (b) { if (!b.stale) built[b.kind] = true; });
  var nb = 0;
  /* Outposts (24 Dec 2026): the engineer team drives to the best site on its own ground and builds there */
  function sendTeam() {
    mine.forEach(function (u) {
      if (!U[u.type].eng || u.aboard || u.work || o.units[u.id]) return;
      var isl = E.islandAt(u.x, u.y), here = [u.x, u.y];
      if (isl && ourBase(isl)) return;   /* a second one on an island earns nothing */
      if (!isl && (!homeWork || claimed[u.id] || u === flyer)) return;   /* it waits for the airlifter */
      var cells = E.outpostCells(st, side, E.queuedOutposts(st, side, o, u.id)).filter(function (c) { return E.islandAt(c[0], c[1]) === isl; }); if (!cells.length) return;
      var sp = (SC.spots || {})[side] || [], near = function (c) { return Math.min.apply(null, sp.map(function (q) { return d2(c, q); }).concat([9])) + d2(c, focusCell) * .1 + d2(c, here) * .4; };
      cells.sort(function (a, b) { return near(a) - near(b); });
      if (isl && cells.some(function (c) { return d2(c, here) === 0; })) cells = [here];   /* on an island every day counts: build where it stands */
      var site = cells[0], go = E.moveCells(st, u, o).slice().sort(function (a, b) { return d2(a, site) - d2(b, site); })[0];
      if (d2(here, site) > 0 && go && d2(go, site) < d2(here, site)) { o.units[u.id] = {to: go}; return; }
      if (cells.some(function (c) { return d2(c, here) === 0; }) && ok(function (t) { t.units[u.id] = {op: true}; })) { o.units[u.id] = {op: true}; claimed[u.id] = true; spent += E.outpostCost(st, side); }
    });
  }
  /* The base (27 Dec 2026): its engineer teams put up buildings in an order that fits its style, a COA's build order first; a
     second team joins a two day job; Outposts on home land come once the core stands. A team the airlifter waits for is left alone. */
  var ORDER = {aggressive: ["sqops", "amh", "wsa", "depot", "isr", "adsite", "datalink"], defensive: ["adsite", "depot", "sqops", "amh", "isr", "datalink", "radar"],
    balanced: ["sqops", "depot", "amh", "adsite", "isr", "wsa", "datalink"]};
  var want = (PLN && PLN.build || []).concat(ORDER[style] || ORDER.balanced, ["wsa", "fuelfarm", "maint"]).filter(function (k, i, a) { return a.indexOf(k) === i; });
  var ops = Object.keys(st.bases).filter(function (k) { return st.bases[k].side === side && st.bases[k].kind !== "main" && !E.islandAt(st.bases[k].x, st.bases[k].y); }).length;
  var bareIsl = wanted.filter(function (i) { return !ourBase(i) && !ourTeam(i); }).length, left = st.turns - st.turn;
  var core = want.slice(0, 6).every(function (k) { return built[k]; });
  /* the islands come first: a home Outpost only when one of the three is left over */
  var homeWork = core && ops < 1 && left >= 3 && opsAll + wanted.filter(function (i) { return !ourBase(i) && !ourTeam(i) && !theirBase(i); }).length < E.OUTPOST_MAX;
  /* War reserves: a second depot pays for itself in two days, so it goes up right after the first few buildings */
  if (built.depot && E.has(st, side, "warres")) want.splice(3, 0, "depot2");
  function buildBase() {
    if (flyer && !claimed[flyer.id] && !o.units[flyer.id]) { claimed[flyer.id] = true; setMove(flyer, best(flyer, function (p) { return -d2(p, [homeBase.x, homeBase.y]); }, E.moveCells(st, flyer, o))); }
    if (left < 2) return;
    mine.filter(function (u) { return U[u.type].eng && !u.aboard && !u.work && !o.units[u.id] && !claimed[u.id] && !E.islandAt(u.x, u.y); }).forEach(function (u) {
      if (nb >= (easy ? 1 : 2)) return;
      var here = [u.x, u.y], reach = E.moveCells(st, u, o).concat([here]), can = function (c) { return reach.some(function (p) { return p[0] === c[0] && p[1] === c[1]; }); };
      for (var i = 0; i < want.length; i++) {
        var w = want[i], k = w === "depot2" ? "depot" : w, bd = E.BUILDINGS[k]; if (built[w] || !E.unlocked(st, side, "bld:" + k)) continue;
        if (supply - spent < bd.cost) return;   /* it saves up for the next one */
        var cells = E.siteCells(st, side, k, E.queuedSites(st, side, o, u.id)).filter(can).sort(function (a, b) { return d2(b, focusCell) - d2(a, focusCell) || d2(a, here) - d2(b, here); });
        if (!cells.length) continue;
        var q = {to: cells[0], site: k}; if (d2(cells[0], here) === 0) delete q.to;
        if (!ok(function (t) { t.units[u.id] = q; })) continue;
        o.units[u.id] = q; spent += bd.cost; built[w] = true; nb++; return;
      }
      var job = E.allBuildings(st, side).filter(function (b) { return b.left > 1 && !b.stale && can([b.x, b.y]); })[0];
      if (job) o.units[u.id] = d2([job.x, job.y], here) ? {to: [job.x, job.y], site: job.kind} : {site: job.kind};
    });
  }
  if (flyer) homeWork = homeWork && mine.filter(function (q) { return U[q.type].eng && !q.aboard; }).length > 1;
  if (homeWork || mine.some(function (q) { return U[q.type].eng && E.islandAt(q.x, q.y); })) sendTeam();
  buildBase();
  /* talents: its style's branch first, then the rest, one for each point on hand */
  var tree = JSON.parse(JSON.stringify(game)); o.learn = [];
  if (!offDay) talentOrder(style, side).forEach(function (k) { if (!(easy && o.learn.length) && E.learn(tree, side, k)) o.learn.push(k); });
  var T = function (u, c) { return "unit:" + (side === "usa" ? u : c); };
  /* the force it builds toward, in shares; each day it buys whatever it is shortest of, and puts up a production building only
     when something it wants needs one */
  var MIX = style === "aggressive" ? {fighter: 4, multi: 3, bomber: 3, tanker: 2, sam: 2}
    : style === "defensive" ? {sam: 4, fighter: 3, multi: 3, tanker: 1.5, bomber: 1}
    : {multi: 4, fighter: 2, tanker: 2, sam: 3, bomber: 2};
  var KIND = {fighter: T("f22", "j20"), multi: T("f35", "j35"), bomber: T("b2", "h6k"), tanker: T("kc46", "yy20"), sam: T("patriot", "hq9")};
  function haveOf(k) { return mine.filter(function (u) { return "unit:" + u.type === KIND[k]; }).length; }
  /* two engineer teams, a lost one replaced */
  if (left >= 4 && mine.filter(function (q) { return U[q.type].eng; }).length < 2) { var ea = E.arrivalsFor(st, side, side === "usa" ? "redhorse" : "cneng")[0]; if (ea) tryBuy(T("redhorse", "cneng"), ea); }
  /* infantry (bought units since 21 Dec 2026): keep one waiting on a base while an island is still wanted */
  var spare = mine.filter(function (q) { return q.type === "garrison" && !E.islandAt(q.x, q.y) && !E.raidCell(side, q.x, q.y); }).length;
  if (wanted.some(function (i) { return !ourGar(i); }) && spare < (E.has(st, side, "lift") && wanted.length > 1 ? 2 : 1)) { var ga = E.arrivalsFor(st, side, "garrison")[0]; if (ga) tryBuy("unit:garrison", ga); }
  if (raid && spare < (opts.raid ? 3 : 2) && supply - spent >= (opts.raid ? 3 : 9)) { var gr = E.arrivalsFor(st, side, "garrison")[0]; if (gr) tryBuy("unit:garrison", gr); }
  /* neither side starts with an airlifter (Captain Russell, 27 Dec 2026): buy one when its talent hasn't brought it, or it was lost */
  if (wanted.length && !mine.some(function (q) { return U[q.type].carry; }) && !o.learn.some(function (k) { return (U[E.UPGRADES[k].unit] || {}).carry; })) { var la = E.arrivalsFor(st, side, side === "usa" ? "c17" : "y20")[0]; if (la) tryBuy(T("c17", "y20"), la); }
  /* China's DF-26, once its talent opens it */
  if (side === "china" && mine.filter(function (q) { return q.type === "df26"; }).length < 1) { var da = E.arrivalsFor(st, side, "df26")[0]; if (da) tryBuy("unit:df26", da); }
  /* one radar plane, for Track and Target (Captain Russell, 25 Dec 2026) */
  if (!mine.some(function (q) { return U[q.type].role === "Early warning"; })) { var ra = E.arrivalsFor(st, side, side === "usa" ? "e3" : "kj500")[0]; if (ra) tryBuy(T("e3", "kj500"), ra); }
  var nu = 0, most = easy ? 1 : 4, more = {}, last = st.turn >= st.turns;
  for (var pass = 0; pass < 8 && nu < most && !last; pass++) {
    var line = Object.keys(MIX).sort(function (a, b) { return (haveOf(a) + (more[a] || 0)) / MIX[a] - (haveOf(b) + (more[b] || 0)) / MIX[b]; }), done = false;
    for (var li = 0; li < line.length && !done; li++) {
      var it = KIND[line[li]], ud = U[it.slice(5)], at = E.arrivalsFor(st, side, it.slice(5))[0];
      if (at) { if (tryBuy(it, at)) { nu++; more[line[li]] = (more[line[li]] || 0) + 1; done = true; } else if (li === 0 && ud.cost > 6 && supply - spent >= 4) { pass = 99; break; } }   /* save up for a bomber */
    }
    if (!done) break;
  }
  /* a damaged aircraft flies home by itself (gameplay review, 21 Dec 2026): no orders for it */
  mine.forEach(function (u) { if (E.damaged(u)) delete o.units[u.id]; });
  /* Easy: parked aircraft it forgets about today (never one in the air, which would run out of fuel, and never a
     tanker the others may count on), and an airlift that starts late */
  if (easy) mine.forEach(function (u) {
    var d = U[u.type], b = d.kind === "air" && E.fieldAt(st, side, u.x, u.y);
    if (!b || d.refuel) return;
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
  usa: {balanced: ["air", "info", "reach"], aggressive: ["air", "info", "reach"], defensive: ["reach", "air", "info"]},
  china: {balanced: ["mass", "rocket", "iads"], aggressive: ["rocket", "mass", "iads"], defensive: ["iads", "mass", "rocket"]}
};
function talentOrder(style, side) {
  var o = [], by = (BR_ORDER[side][style] || BR_ORDER[side].balanced);
  /* the airlifter first, whatever the style: without one, no island (1 Jan 2027: an aggressive staff used to open with its
     own branch and buy one later, and won 3 to 17% against a balanced one; now 28 to 33%) */
  o.push(side === "usa" ? "mobility" : "delivery");
  by.forEach(function (b) { Object.keys(E.UPGRADES).forEach(function (k) { var u = E.UPGRADES[k]; if (u.branch === b && o.indexOf(k) < 0) o.push(k); }); });
  return o;
}
function pickTalent(style, side) { return talentOrder(style, side)[0]; }
root.SFBot = {pickAlly: pickAlly, pickTalent: pickTalent, orders: orders, pickCoa: pickCoa, pickPerk: pickPerk, STYLES: ["balanced", "aggressive", "defensive"], LEVELS: ["easy", "normal"]};
if (typeof module !== "undefined" && module.exports) module.exports = root.SFBot;
})(typeof window !== "undefined" ? window : globalThis);
