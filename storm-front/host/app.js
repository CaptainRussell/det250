/* Storm Front: the White Cell console (weeks 2 and 3). This laptop holds the one real game and runs the engine.
   It opens a room (SFNet, PeerJS) and every seat's device joins with the room code. Each device is sent
   only its own side's view (SFEngine.view), its side's draft orders and events, never the other
   side's. The White Cell sets the pace (start the turn, pause, add a minute, resolve now) and never
   changes an outcome. Saved in localStorage d250-storm-front-host-v1, so a reload keeps the match.

   Messages from a seat device (m.t): hello {name, key} · seat {seat:"usa:A3", take} · patch {units, team}
   · ready {seat, on} · commit {on} · sendback {note} · request {entry} (a purchase request)
   · reqdone {id} (A4/A7 bought or dismissed it) · plan {path, value} (week 4, SFPlan.applyPatch checks it) · hi (ping)
   To a device: {t:"state", ...} (see stateFor) and {t:"err", text}. */
(function () {
"use strict";
var E = window.SFEngine, NAME = E.SIDE_NAME, esc = SFUI.esc;
var KEY = "d250-storm-front-host-v1";
var LOCAL = /[?&]local=1/.test(location.search);
var $ = function (id) { return document.getElementById(id); };
var SEAT_IDS = E.SEATS.map(function (s) { return s.id; });

function blank() { return {units: {}, cyber: null, sat: null, mainEffort: null, meLock: false, posture: {}, repair: [], buy: [], buyA2: [], buyA3: [], buyMob: [], buyA6: [], buyJ: [], buyA5: [], approve: {}, decoys: [], branch: null}; }
function code4() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ", s = ""; for (var i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function fresh(secs, map) {
  return {v: 2, code: code4(), game: E.newGame({seed: Math.floor(Math.random() * 1e9), map: map || null}), phase: "lobby", secs: secs || 180, mapPick: map ? {kind: "random", layout: map.layout || "", n: map.n || ""} : {kind: "classic", layout: "", n: ""},
    clients: {}, seats: {}, drafts: {usa: blank(), china: blank()}, ready: {}, committed: {usa: null, china: null},
    sendback: {usa: null, china: null}, requests: {usa: [], china: []}, deadline: null, left: null, events: [], turns: [], view: "white", showMoves: false,
    planSecs: 1500, plans: {usa: SFPlan.blank(), china: SFPlan.blank()}};
}
/* Week 4: the plans and the snapshots the debrief replays (one after each day, the first at the start). */
function upgrade(s) {
  if (!s.plans) s.plans = {usa: SFPlan.blank(), china: SFPlan.blank()};
  E.SIDES.forEach(function (sd) { SFPlan.fix(s.plans[sd]); });
  if (!s.planSecs) s.planSecs = 1500;
  if (!s.snaps) s.snaps = [SFPlan.snap(s.game)];
  return s;
}
function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2 && s.game && s.game.upgrades) { s.requests = s.requests || {usa: [], china: []}; return upgrade(s); } return null; } catch (e) { return null; } }
var H = load() || upgrade(fresh());
function save() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }

/* ---------- seats and clients ---------- */
function sideOfSeat(sk) { return sk.split(":")[0]; }
function seatsOf(cid) { return Object.keys(H.seats).filter(function (k) { return H.seats[k] === cid; }); }
function sideOf(cid) { var s = seatsOf(cid)[0]; return s ? sideOfSeat(s) : null; }
function who(cid) { var c = H.clients[cid]; return c ? c.name : "Someone"; }
function now() { return Date.now(); }
function leftMs() { return H.left != null ? H.left : H.deadline ? Math.max(0, H.deadline - now()) : null; }

function stateFor(cid) {
  var sd = sideOf(cid), seats = {}, keys = {};
  Object.keys(H.seats).forEach(function (k) { var c = H.clients[H.seats[k]]; seats[k] = c ? c.name : "Taken"; if (c && c.key) keys[k] = c.key; });
  var s = {t: "state", code: H.code, phase: H.phase, secs: H.secs, left: leftMs(), paused: H.left != null, seats: seats, seatKeys: keys, mine: seatsOf(cid),
    turn: H.game.turn, turns: H.game.turns, over: H.game.over, winner: H.game.winner, tourCall: H.tourCall || null};
  if (sd) {
    s.side = sd;
    s.view = E.view(H.game, sd);
    s.draft = H.drafts[sd];
    s.ready = {}; SEAT_IDS.forEach(function (id) { if (H.ready[sd + ":" + id]) s.ready[id] = true; });
    s.committed = H.committed[sd];
    s.sendback = H.sendback[sd];
    s.requests = H.requests[sd];
    s.events = E.eventsFor(H.game, H.events, sd);
    s.lastTurn = H.events.length ? H.events[0].turn : null;
    s.plan = H.plans[sd];
    if (H.phase === "over") s.aar = {game: {winner: H.game.winner, vp: H.game.vp, islands: H.game.islands, injects: H.game.injects,
        moe: (function () { var o = {}; o[sd] = (H.game.moe || {})[sd] || []; return o; })(), branched: (function () { var o = {}; o[sd] = !!(H.game.branched || {})[sd]; return o; })(),
        me: (function () { var o = {}; o[sd] = H.game.history.map(function (h) { return h.orders[sd] ? h.orders[sd].mainEffort : null; }); return o; })()}, snaps: H.snaps,
      events: [null].concat(H.turns.map(function (t) { return E.eventsFor(H.game, t.events, sd); }))};
  }
  return s;
}
function push(cid) { if (net && cid !== TP) net.send(cid, stateFor(cid)); }
function pushAll() { Object.keys(H.clients).forEach(push); save(); render(); }
function err(cid, text) { if (net) net.send(cid, {t: "err", text: text}); }

function onMsg(cid, m) {
  if (!m || typeof m !== "object") return;
  var c = H.clients[cid];
  if (m.t === "hi" && c) { c.seen = now(); return push(cid); }
  if (m.t === "hello") {
    H.clients[cid] = {name: String(m.name || "Cadet").slice(0, 40), key: String(m.key || "").slice(0, 40), seen: now()};
    return pushAll();
  }
  if (!c) return err(cid, "Join the room first.");
  c.seen = now();
  var sd = sideOf(cid), mine = seatsOf(cid);
  if (m.t === "seat") {
    var sk = String(m.seat || ""), p = sk.split(":");
    if (E.SIDES.indexOf(p[0]) < 0 || SEAT_IDS.indexOf(p[1]) < 0) return err(cid, "No such seat.");
    if (m.take) {
      if (H.seats[sk] && H.seats[sk] !== cid && H.clients[H.seats[sk]] && !isTP(sk)) return err(cid, "Someone already has that seat.");
      if (isTP(sk)) delete H.ready[sk];
      if (sd && sd !== p[0]) return err(cid, "One device plays one side. Leave your " + NAME[sd] + " seats first.");
      H.seats[sk] = cid;
    } else if (H.seats[sk] === cid) { delete H.seats[sk]; delete H.ready[sk]; }
    return pushAll();
  }
  if (!sd) return err(cid, "Take a seat first.");
  /* map pins (19 Dec 2026): passed on at once to everyone else on the sender's side, never stored */
  if (m.t === "pin") {
    var ps = sideOf(cid); if (!ps || !c) return;
    if (!Number.isInteger(m.x) || !Number.isInteger(m.y) || m.x < 0 || m.y < 0 || m.x >= E.SCENARIO.w || m.y >= E.SCENARIO.h) return;
    if (now() - (c.pinAt || 0) < 400) return; c.pinAt = now();
    var pseat = seatsOf(cid).filter(function (k) { return k === ps + ":" + m.seat; }).length ? m.seat : seatsOf(cid)[0].split(":")[1];
    var out = {t: "pin", x: m.x, y: m.y, seat: pseat, name: String(c.name || "").slice(0, 24)};
    Object.keys(H.clients).forEach(function (k) { if (k !== cid && k !== TP && sideOf(k) === ps && net) net.send(k, out); });
    return;
  }
  if (m.t === "plan") {
    if (!c || !mine.length) return;
    if (!SFPlan.applyPatch(H.plans[sd], mine.map(function (k) { return k.split(":")[1]; }), H.phase, m.path, m.value, sd)) return err(cid, "That part of the plan isn't yours to change right now.");
    /* the bases show on the White Cell map once the staff locks them in, never before (Captain Russell, 20 Dec 2026) */
    if (m.path === "step" && H.game.turn === 1 && SFPlan.fix(H.plans[sd]).step >= 2) E.setBases(H.game, sd, SFPlan.basesOf(H.plans[sd], sd));
    tpPick();
    return pushAll();
  }
  var playing = H.phase === "orders";
  if (m.t === "request") {
    var en = m.entry || {};
    if (!E.buyInfo(H.game, sd, en)) return err(cid, "That isn't something your side can buy.");
    H.requests[sd].push({id: "q" + now().toString(36) + Math.floor(Math.random() * 99), item: String(en.item), at: en.at ? String(en.at) : null, unit: en.unit ? String(en.unit) : null,
      who: c.name, seat: mine.map(function (k) { return SFUI.SEAT_NAME[k.split(":")[1]].split(" /")[0]; }).join(", ")});
    if (H.requests[sd].length > 20) H.requests[sd].shift();
    return pushAll();
  }
  if (m.t === "reqdone") {
    if (H.seats[sd + ":A4/A7"] !== cid) return err(cid, "Only A4/A7 works the request queue.");
    H.requests[sd] = H.requests[sd].filter(function (q) { return q.id !== m.id; });
    return pushAll();
  }
  if (!playing) return err(cid, H.phase === "lobby" ? "The White Cell hasn't started day 1 yet." : "Orders are closed until the White Cell starts the next day.");
  if (m.t === "patch") {
    if (H.committed[sd]) return err(cid, "Your JFACC has committed. Ask them to unlock the orders first.");
    var D = H.drafts[sd], seatIds = mine.map(function (k) { return k.split(":")[1]; });
    Object.keys(m.units || {}).forEach(function (id) {
      var u = E.unitById(H.game, id);
      if (!u || !u.alive || u.side !== sd || !seatIds.some(function (s) { return E.seatOrders(s, u); })) return;
      var o = m.units[id];
      if (o && typeof o === "object") D.units[id] = JSON.parse(JSON.stringify(o)); else delete D.units[id];
    });
    var team = [];
    seatIds.forEach(function (s) { team = team.concat(E.seatTeam(s)); });
    var was = D.approve || {};
    /* a locked-in main effort stays as it is for the rest of the day (Captain Russell, 19 Dec 2026) */
    if (D.meLock && m.team) { delete m.team.mainEffort; delete m.team.meLock; }
    Object.keys(m.team || {}).forEach(function (f) { if (team.indexOf(f) >= 0) D[f] = m.team[f] == null ? (f in EMPTY ? JSON.parse(JSON.stringify(EMPTY[f])) : null) : JSON.parse(JSON.stringify(m.team[f])); });
    /* the JFACC's confirmed answers stay as they are: approved is locked in, denied stays denied (Captain Russell, 14 Dec 2026) */
    if (m.team && "approve" in m.team && team.indexOf("approve") >= 0) { D.approve = D.approve || {};
      /* a new answer counts only from the seat that approves it: buildings the A4/A7, research the A5/A9, the rest the JFACC (Captain Russell, 19 Dec 2026) */
      var byKey = {}; E.spendsOf(H.game, sd, D).forEach(function (x) { byKey[x.key] = x.by; });
      Object.keys(D.approve).forEach(function (k) { if (!(k in was) && seatIds.indexOf(byKey[k] || "JFACC") < 0) delete D.approve[k]; });
      Object.keys(was).forEach(function (k) { if (was[k] === true || was[k] === false) D.approve[k] = was[k]; });
      /* an approval past what is left is taken back (Captain Russell, 19 Dec 2026: funding never goes negative) */
      E.trimApprovals(H.game, sd, D, was); }
    satNow(sd);
    /* an edit means the seat isn't done any more */
    mine.forEach(function (k) { delete H.ready[k]; });
    return pushAll();
  }
  if (m.t === "ready") {
    var rk = sd + ":" + m.seat; if (H.seats[rk] !== cid) return;
    if (m.on) H.ready[rk] = true; else delete H.ready[rk];
    if (m.on && botCommit()) return;
    return pushAll();
  }
  var jfacc = H.seats[sd + ":JFACC"] === cid;
  if (m.t === "commit") {
    if (!jfacc) return err(cid, "Only the JFACC commits the orders.");
    if (m.on) {
      var V = E.validate(H.game, sd, H.drafts[sd]);
      var bad = V.errors.filter(function (e) { return !/^No unit/.test(e); });
      if (bad.length) return err(cid, "Fix these before you commit: " + bad.join(" "));
      H.committed[sd] = {by: c.name, at: now()}; H.sendback[sd] = null;
    } else H.committed[sd] = null;
    if (H.committed.usa && H.committed.china) return resolveTurn();
    return pushAll();
  }
  if (m.t === "sendback") {
    if (!jfacc) return;
    H.committed[sd] = null;
    SEAT_IDS.forEach(function (id) { if (id !== "JFACC") delete H.ready[sd + ":" + id]; });
    H.sendback[sd] = {text: String(m.note || "").trim().slice(0, 200) || "Rework your orders.", by: c.name, at: now()};
    return pushAll();
  }
}

/* ---------- test players (computer staff in open seats, for solo testing) ---------- */
var TP = "tp";   /* the seats' holder id for a test player; it never sends anything */
function isTP(k) { return H.seats[k] === TP; }
function fillTestPlayers(on) {
  H.clients[TP] = {name: "Test player", key: "", seen: now(), bot: true};
  E.SIDES.forEach(function (s) { SEAT_IDS.forEach(function (id) { var k = s + ":" + id;
    if (on && !H.clients[H.seats[k]]) H.seats[k] = TP;
    if (!on && isTP(k)) { delete H.seats[k]; delete H.ready[k]; } }); });
  if (!on) delete H.clients[TP];
  tpPick();
  if (H.phase === "orders") { botDraft(); botCommit(); }
  pushAll();
}
/* Test players in planning (COA rework, 18 Dec 2026): a test player A5/A9 proposes three of the six COAs, each
   with its usual scheme of maneuver, and recommends the one of its style; a test player JFACC locks in the
   recommendation, with the style's backup scheme if it loses an island. */
function tpPick() {
  if (H.phase !== "lobby" && H.phase !== "plan") return;
  E.SIDES.forEach(function (s) {
    var p = H.plans[s] = SFPlan.fix(H.plans[s]), sty = (H.tpStyle && H.tpStyle[s]) || "balanced";
    if (p.pick.coa != null) return;
    /* planning runs step by step (19 Dec 2026): a test player A5/A9 keeps the scenario's base spots, builds the
       COAs and finishes its steps (bases, COAs, enemy COAs); a test player JFACC finishes mission analysis */
    if (isTP(s + ":A5") && p.step <= 2) { p.bases = E.defaultBases(s); }
    if (isTP(s + ":A5") && p.step <= 2 && !p.coas.some(Boolean)) {
      var ks = [SFBot.pickCoa(sty)].concat(["air", "seize", "strike", "defend"].filter(function (k) { return k !== SFBot.pickCoa(sty); })).slice(0, 3);
      ks.forEach(function (k, i) { p.coas[i] = SFPlan.newCoa(s, k); });
      p.coas[0].sch = SFBot.pickScheme(sty); p.coas[0].opt = SFPlan.SCH[p.coas[0].sch].opt[1][0][0];
      p.pick.rec = 0;
    }
    if (isTP(s + ":A5") && p.step < 3) p.step = 3;
    if (isTP(s + ":JFACC") && p.step === 0) p.step = 1;
    if (isTP(s + ":A5") && p.step === 3) p.step = 4;
    if (isTP(s + ":JFACC")) {
      var idx = p.pick.rec != null ? p.pick.rec : null;
      if (idx == null || !p.coas[idx]) return;
      p.pick.coa = idx; p.step = SFPlan.STEPS.length - 1;
    }
    if (H.game && H.game.turn === 1 && p.step >= 2) E.setBases(H.game, s, SFPlan.basesOf(p, s));
  });
}
/* At the start of a day the computer staff (bot.js, from its side's own view) writes the orders for the seats
   test players hold; seats held by people are left alone. */
/* The satellite photo is immediate intel: the A6 locks in the aim, and the host takes it the moment the JFACC
   approves it (Captain Russell, 19 Dec 2026); it can't be moved after. A denied aim is cleared. */
function satNow(sd) {
  var D = H.drafts[sd], took = E.satUsed(H.game, sd);
  if (took) { D.sat = [took.at[0], took.at[1]]; return; }
  /* a test player JFACC approves the A6's locked-in tasks at once */
  if (isTP(sd + ":JFACC")) { D.approve = D.approve || {}; E.actKeys(D).forEach(function (q) { if (D.approve[q.key] == null) D.approve[q.key] = true; }); }
  if (!D.sat) return;
  var ok = (D.approve || {})[E.spendKey("sat", D.sat)];
  if (ok === false) { D.sat = null; return; }
  if (ok === true) { if (E.satShot(H.game, sd, D.sat)) save(); else D.sat = null; }
}
var EMPTY = {posture: {}, approve: {}, repair: [], buy: [], buyA2: [], buyA3: [], buyMob: [], buyA6: [], buyJ: [], buyA5: [], decoys: []};
function botDraft() {
  if (!window.SFBot) return;
  E.SIDES.forEach(function (s) {
    var bots = SEAT_IDS.filter(function (id) { return isTP(s + ":" + id); }); if (!bots.length) return;
    var P = SFPlan.fix(H.plans[s]), B = SFBot.orders(H.game, s, {seed: H.game.turn * 131 + (s === "usa" ? 1 : 2), style: (H.tpStyle && H.tpStyle[s]) || "balanced", plan: SFPlan.planNow(P, s, E.view(H.game, s))}), D = H.drafts[s];
    H.game.units.forEach(function (u) {
      if (!u.alive || u.side !== s || !bots.some(function (id) { return E.seatOrders(id, u); })) return;
      if (B.units[u.id]) D.units[u.id] = B.units[u.id]; else delete D.units[u.id];
    });
    bots.forEach(function (id) { E.seatTeam(id).forEach(function (f) { if (f !== "approve") D[f] = B[f] == null ? (f in EMPTY ? JSON.parse(JSON.stringify(EMPTY[f])) : null) : JSON.parse(JSON.stringify(B[f])); }); H.ready[s + ":" + id] = true; });
    /* a test player A5/A9 calls the plan's main effort */
    var pv = E.view(H.game, s);
    var pc = SFPlan.planNow(P, s, pv);
    if (isTP(s + ":A5") && pc && !P.calls[H.game.turn]) P.calls[H.game.turn] = pc.me[SFPlan.phaseOf(H.game.turn)] || null;
    satNow(s);
  });
}
/* A test player JFACC commits once every person on its staff has pressed Done; each test player approver
   (JFACC, A4/A7, A5/A9) approves what is its to approve, and a person's open decisions stay theirs. */
function botCommit() {
  E.SIDES.forEach(function (s) {
    if (!isTP(s + ":JFACC") || H.committed[s]) return;
    var waiting = SEAT_IDS.some(function (id) { var k = s + ":" + id; return H.clients[H.seats[k]] && !isTP(k) && !H.ready[k]; });
    if (waiting) return;
    var D = H.drafts[s]; D.approve = D.approve || {}; var tpOk = function () { E.spendsOf(H.game, s, D).forEach(function (x) { if (D.approve[x.key] == null && isTP(s + ":" + x.by) && !E.approveBlock(H.game, s, D, x)) D.approve[x.key] = true; }); };
    tpOk();
    if (E.validate(H.game, s, D).errors.filter(function (e) { return !/^No unit/.test(e); }).length) { Object.keys(E.BUY_FIELD).forEach(function (k) { D[E.BUY_FIELD[k]] = (D[E.BUY_FIELD[k]] || []).filter(function (b) { return D.approve[b.id] === true; }); }); tpOk(); }
    H.committed[s] = {by: "Test player", at: now()};
  });
  if (H.phase === "orders" && H.committed.usa && H.committed.china) { resolveTurn(); return true; }
  return false;
}

/* ---------- turns ---------- */
function startTurn() {
  if (H.game.over) return;
  /* Turn 1 locks the plans and hands each JFACC's COA to the engine (a test player JFACC picks one by its style). */
  if (H.game.turn === 1) E.SIDES.forEach(function (s) {
    var P = SFPlan.fix(H.plans[s]), k = SFPlan.activeCoa(P), sch = SFPlan.activeScheme(P), sty = (H.tpStyle && H.tpStyle[s]) || "balanced";
    if (k == null && isTP(s + ":JFACC")) { k = SFBot.pickCoa(sty); sch = SFBot.pickScheme(sty); }
    /* the staff's own base spots first, so the COA's extra unit lands at the chosen Main Base */
    if (P.step >= 2) E.setBases(H.game, s, SFPlan.basesOf(P, s));
    E.setCoa(H.game, s, k, sch);
  });
  H.phase = "orders"; H.left = null; H.deadline = now() + H.secs * 1000;
  H.drafts = {usa: blank(), china: blank()}; H.ready = {}; H.committed = {usa: null, china: null}; H.sendback = {usa: null, china: null};
  botDraft(); if (botCommit()) return;
  pushAll(); SFFX.banner("Day " + H.game.turn + " of " + H.game.turns, "Orders are open", "gold");
}
function resolveTurn() {
  if (H.phase !== "orders") return;
  var t = H.game.turn, orders = {}, notes = [];
  E.SIDES.forEach(function (s) {
    if (H.committed[s]) orders[s] = H.drafts[s];
    /* the US trait, mission command: the seats' orders still go through without the JFACC's commit */
    else if (s === "usa") { orders[s] = H.drafts[s]; notes.push({k: "note", side: s, turn: t, text: "USA did not commit in time. Mission command: the US seats' orders went ahead anyway (anything not legal was dropped)."}); }
    else { orders[s] = blank(); notes.push({k: "note", side: s, turn: t, text: NAME[s] + " did not commit in time, so its units held where they were."}); }
  });
  var r = E.resolve(H.game, orders);
  H.game = r.state; H.events = notes.concat(r.events);
  H.turns.push({turn: t, orders: orders, events: H.events});
  E.SIDES.forEach(function (s) { SFPlan.checkDps(H.plans[s], H.game, s); });
  H.snaps.push(SFPlan.snap(H.game));
  H.phase = H.game.over ? "over" : "replay"; H.deadline = null; H.left = null;
  H.drafts = {usa: blank(), china: blank()}; H.ready = {}; H.committed = {usa: null, china: null}; H.sendback = {usa: null, china: null};
  ui.sel = null; ui.pick = null;
  SFFX.hold(); pushAll(); watch(H.events, true);
}
/* Week 7: the White Cell screen plays the turn on the map (the projector view): every event in the
   White Cell view, or only what one side saw in that side's view. Seats play their own side on their screens. */
function litLog(i) {
  document.querySelectorAll("#log li.on").forEach(function (li) { li.classList.remove("on"); });
  var li = i >= 0 && document.querySelector('#log li[data-i="' + i + '"]');
  /* scroll only the log's own box, never the page, so the map stays in view while the turn plays */
  if (li) { li.classList.add("on"); var box = document.getElementById("log"); if (box.scrollHeight > box.clientHeight) box.scrollTop += li.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2; }
}
function watch(list, fresh) {
  var g = H.game, sd = H.view === "white" ? null : H.view;
  if (sd) list = E.eventsFor(g, list, sd);
  SFFX.play($("map"), list, {state: g, side: sd, onStep: function (e) { litLog(H.events.indexOf(e)); }, done: function () {
    litLog(-1);
    if (fresh && g.over) SFFX.gameOver(g.winner, g.vp);
  }});
}
$("replayBtn").addEventListener("click", function () { watch(H.events, false); });
setInterval(function () {
  if (H.phase === "orders" && H.left == null && H.deadline && now() >= H.deadline) resolveTurn();
  drawClock();
}, 500);

function releaseInject() {
  if (H.game.over) return;
  var r = E.releaseInject(H.game); H.game = r.state; H.events = H.events.concat(r.events);
  pushAll(); watch(r.events, false);
}
function endMatch() {
  var r = E.endNow(H.game); H.game = r.state; H.events = r.events;
  H.turns.push({turn: H.game.turn, orders: {}, events: r.events, ended: true});
  H.snaps.push(SFPlan.snap(H.game));
  H.phase = "over"; H.deadline = null; H.left = null;
  pushAll(); SFFX.gameOver(H.game.winner, H.game.vp);
}

/* ---------- the console ---------- */
function hostSide() { return H.view === "white" ? null : H.view; }
var ui = SFUI.make({
  els: {map: $("map"), panel: $("panel")},
  state: function () { return H.game; },
  view: function () { return hostSide() ? E.view(H.game, hostSide()) : null; },
  side: hostSide,
  orders: function () { return hostSide() ? H.drafts[hostSide()] : null; },
  /* the White Cell sees both staffs' planned moves at once, no fog (Captain Russell, 20 Dec 2026) */
  allOrders: function () { return H.drafts; },
  can: function () { return false; },
  team: ["mainEffort", "meLock", "approve", "cyber", "sat", "decoys", "posture", "repair", "buy", "buyA2", "buyA3", "buyMob", "buyA6", "buyJ", "buyA5"],
  locked: function () { return true; },
  changed: function () {},
  events: function () { return H.events; },
  listTitle: "Units and their plans",
  panelTop: panelHtml,
  overlayExtra: function (c) { return PL.overlay(c); },
  onPanel: onPanel,
  after: drawTop
});

/* Week 4: the White Cell reads both plans (it never edits them), puts an OPORD on the projector for the brief,
   and shows the after action review at the end. */
var PL = SFPlan.screen({
  plan: function (sd) { return H.plans[sd]; },
  seats: function () { return []; },
  phase: function () { return H.phase; },
  side: hostSide,
  send: function () {},
  redraw: function () { ui.redraw(); },
  aarEl: $("aar"),
  aarData: function (turn) {
    if (H.phase !== "over") return null;
    return {game: H.game, snaps: H.snaps, plans: H.plans, side: null, turn: turn, terrain: SFUI.terrainSvg(),
      events: [null].concat(H.turns.map(function (t) { return t.events; }))};
  }
});
PL.st.show = true;
/* the White Cell sees each staff's finalized COA once its JFACC locks it in (Captain Russell, 20 Dec 2026) */
function coaLine(p, s) {
  var k = SFPlan.activeCoa(p), c = k && E.COAS[s].filter(function (q) { return q.k === k; })[0], sc = E.SCHEMES[SFPlan.activeScheme(p)];
  return c ? '<span class="coal">' + SFUI.img(c.art, "", "") + "<span><small>COA locked in</small><b>" + esc(c.name) + "</b><small>" + esc(sc ? sc.name : "") + " · " + esc(c.effect) + "</small></span></span>"
    : '<span class="coal none"><small>COA not locked in yet</small></span>';
}
function planCard() {
  var h = '<section class="card"><h3>' + (H.phase === "lobby" || H.phase === "plan" ? "Planning" : "Plans") + "</h3>";
  h += E.SIDES.map(function (s) {
    var p = SFPlan.fix(H.plans[s]);
    var tags = H.phase === "lobby" || H.phase === "plan" ? SFPlan.progress(p).map(function (q) { return '<span class="tag' + (q.done ? " go" : "") + '">' + (q.done ? "✓ " : "") + esc(q.label) + "</span>"; }).join("")
      : "";
    tags += coaLine(p, s);
    return '<div class="brow"><span><span class="dot ' + s + '"></span><b>' + NAME[s] + '</b><div class="pprog">' + tags + '</div></span><button type="button" class="btn sm" data-act="opord" data-side="' + s + '">Show the plan</button></div>';
  }).join("");
  if (H.phase === "lobby") h += '<label class="fld">Planning time <select data-act="plansecs">' + [900, 1200, 1500, 1800].map(function (v) { return '<option value="' + v + '"' + (H.planSecs === v ? " selected" : "") + ">" + v / 60 + " minutes</option>"; }).join("") + '</select></label><div class="row"><button type="button" class="btn go" data-act="plan">Start planning</button></div><p class="note">Seats can plan as soon as they join. Starting planning runs the clock on every screen; it never stops planning by itself.</p>';
  if (H.phase === "plan") h += '<div class="row"><button type="button" class="btn sm" data-act="pause">' + (H.left != null ? "Resume clock" : "Pause clock") + '</button><button type="button" class="btn sm" data-act="more5">+5 minutes</button></div><p class="note">When both JFACCs have picked a COA (Show the plan puts one on the projector), start day 1 below. The plans lock then, and each COA takes effect.</p>';
  if (H.phase === "lobby" || H.phase === "plan") h += '<div class="row"><a class="btn sm" href="../brief/" target="_blank" rel="noopener">Show the TO 4.3 intro brief</a></div>';
  if (H.phase === "lobby" || H.phase === "plan") h += '<div class="row"><button type="button" class="btn sm" data-act="tourall">Everyone take the guided day</button>' + (H.tourCall ? "<small>Sent " + new Date(H.tourCall).toLocaleTimeString([], {hour: "numeric", minute: "2-digit"}) + "</small>" : "") + '</div><p class="note">Opens a practice day on every seat, each as its own side, in a sandbox: it never touches this match, and day 1 closes it.</p>';
  return h + "</section>";
}
/* ---------- the map (random maps, Captain Russell, 19 Dec 2026) ----------
   In the lobby the White Cell plays the Classic map or a random one: pick the layout and the number of islands or
   leave either to chance, and Reroll for a new map. The map is a seed, so every seat, the packet and a saved
   match file draw the same one. Changing it starts planning over, since bases and COAs are drawn on the map. */
var LAYOUT_OPTS = [["", "Random"], ["ew", "E / W"], ["ns", "N / S"], ["nesw", "NE / SW"], ["nwse", "NW / SE"]];
function mapPick() { return H.mapPick || (H.mapPick = {kind: H.game.map ? "random" : "classic", layout: "", n: ""}); }
function mapCard() {
  var mp = mapPick(), SCN = E.SCENARIO, g = H.game, seg = function (act, val, cur, label) { return '<button type="button" class="' + (cur === val ? "on" : "") + '" data-act="' + act + '" data-v="' + val + '" aria-pressed="' + (cur === val) + '">' + label + "</button>"; };
  E.useMap(g.map, g.perks);
  var h = '<section class="card mapcard"><h3>Map</h3><div class="seg sm mseg">' + seg("map-kind", "classic", mp.kind, "Classic") + seg("map-kind", "random", mp.kind, "Random") + "</div>";
  if (mp.kind === "random") {
    h += '<div class="mrow"><span>Layout</span><div class="seg sm mseg">' + LAYOUT_OPTS.map(function (o) { return seg("map-layout", o[0], mp.layout, o[1]); }).join("") + "</div></div>" +
      '<div class="mrow"><span>Islands</span><div class="seg sm mseg">' + [["", "Random"], ["2", "2"], ["3", "3"], ["4", "4"]].map(function (o) { return seg("map-n", o[0], String(mp.n), o[1]); }).join("") + "</div></div>" +
      '<div class="row"><button type="button" class="btn sm go" data-act="map-roll">Reroll the map</button></div>';
  }
  var main = function (s) { return g.bases[s === "usa" ? "usa-main" : "cn-main"]; };
  var steps = function (s) { var b = main(s); return SCN.islands.map(function (i) { return Math.min.apply(null, i.cells.map(function (c) { return E.dist(b.x, b.y, c[0], c[1]); })); }); };
  h += '<p class="note"><b>' + esc(SCN.random ? SCN.layoutName + ", " + SCN.islands.length + " islands" : "Classic map, 3 islands") + "</b>: " + esc(window.SFMap ? SFMap.islandList(SCN) : "") + ".</p>" +
    '<p class="note">Steps from each Main Base to each island: USA ' + steps("usa").join(", ") + "; China " + steps("china").join(", ") + "." + (SCN.random ? " Map " + esc(g.map.seed) + "." : "") + "</p>" +
    /* the island bonuses are dealt at random each game (Captain Russell, 20 Dec 2026) */
    '<div class="mperks">' + SCN.islands.map(function (i) { return '<span class="mperk-row">' + SFUI.prizeIcon(i) + "<b>" + esc(i.name) + "</b> " + esc(E.islandPerk(i)) + "</span>"; }).join("") + "</div>" +
    '<div class="row"><button type="button" class="btn sm go" data-act="map-deal">Deal new island bonuses</button></div>' +
    '<div class="row"><a class="btn sm" href="' + packetUrl("usa") + '" target="_blank" rel="noopener">USA packet</a><a class="btn sm" href="' + packetUrl("china") + '" target="_blank" rel="noopener">China packet</a></div>' +
    '<p class="note">Print the packets for this map and these bonuses 24 hours ahead; they stay the same until you change them here. Changing either starts planning over.</p></section>';
  return h;
}
function packetUrl(side) {
  var m = H.game.map, p = H.game.perks; return "../packet/?side=" + side + (m ? "&map=" + encodeURIComponent([m.seed, m.layout, m.n, m.flip ? 1 : 0].join(".")) : "") +
    (p ? "&perks=" + encodeURIComponent(Object.keys(p).map(function (k) { return k + ":" + p[k]; }).join(",")) : "");
}
function setMap(keep) {
  if (H.phase !== "lobby") return;
  var mp = mapPick(), spec = keep ? H.game.map : mp.kind === "random" ? {seed: String(Math.floor(Math.random() * 1e9)), layout: mp.layout || undefined, n: mp.n ? +mp.n : undefined} : null;
  if (spec && !keep) spec = SFMap.resolveSpec(spec);
  H.game = E.newGame({seed: Math.floor(Math.random() * 1e9), map: spec});
  H.plans = {usa: SFPlan.blank(), china: SFPlan.blank()}; H.snaps = [SFPlan.snap(H.game)];
  H.drafts = {usa: blank(), china: blank()}; H.ready = {}; H.requests = {usa: [], china: []};
  ui.sel = null; pushAll();
}
function benchUrl() { var u = new URL("../bench/", location.href); u.searchParams.set("room", H.code); if (/[?&]local=1/.test(location.search)) u.searchParams.set("local", "1"); return u.href; }
function joinUrl() {
  var u = new URL("../play/", location.href); u.search = "?room=" + H.code + (LOCAL ? "&local=1" : ""); return u.href;
}
function qr(text) {
  try { var q = window.qrcode(0, "M"); q.addData(text); q.make(); return q.createDataURL(5, 2); } catch (e) { return ""; }
}
function clockTxt(ms) { if (ms == null) return "--:--"; var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function drawClock() {
  var el = $("clock"); if (!el) return;
  var ms = leftMs();
  el.textContent = H.phase === "orders" || H.phase === "plan" ? (H.phase === "plan" ? "Planning " : "") + clockTxt(ms) + (H.left != null ? " paused" : "") : H.phase === "lobby" ? "Lobby" : H.phase === "over" ? "Game over" : "Between days";
  el.className = "clock" + (H.phase === "orders" && ms != null && ms < 30000 && H.left == null ? (ms < 10000 ? " low crit" : " low") : "");
}
function seatBoard() {
  return '<div class="seatboard">' + E.SIDES.map(function (s) {
    return '<div class="sbcol"><p class="ph"><span class="dot ' + s + '"></span>' + NAME[s] + (H.committed[s] ? ' <span class="tag go">Committed</span>' : "") + "</p>" + E.SEATS.map(function (st) {
      var k = s + ":" + st.id, c = H.clients[H.seats[k]];
      return '<div class="sbrow"><span>' + esc(st.name) + "</span>" + (c && c.key && window.D250Profile ? D250Profile.face(c.key, 22) : "") + "<b>" + (c ? (c.bot ? '<small>Test player</small>' : esc(c.name)) : '<small>Open</small>') + "</b>" + (H.ready[k] ? '<span class="tag">Done</span>' : "") +
        (c ? '<button type="button" class="lnk" data-act="kick" data-seat="' + esc(k) + '" title="Free this seat">Free</button>' : "") + "</div>";
    }).join("") + "</div>";
  }).join("") + "</div>";
}
function panelHtml() {
  var h = "";
  if (H.phase === "lobby") {
    var url = joinUrl();
    h += '<section class="card room"><h3>Room ' + esc(H.code) + '</h3><img class="qr" src="' + qr(url) + '" alt="QR code for the join link" width="150" height="150">' +
      '<p class="note">Each cadet opens <b>' + esc(url.replace(/^https?:\/\//, "").replace(/\?.*$/, "")) + "</b> and types room <b>" + esc(H.code) + "</b>, or scans the code. Then they pick a seat.</p>" +
      '<div class="row"><button type="button" class="btn sm" data-act="copy">Copy join link</button></div></section>';
  }
  if (H.phase === "lobby") h += mapCard();
  if (H.phase !== "over") h += planCard();
  h += '<section class="card"><h3>Day ' + H.game.turn + " of " + H.game.turns + "</h3>";
  if (H.phase === "lobby" || H.phase === "plan" || H.phase === "replay") {
    h += '<label class="fld">Order time per day <select data-act="secs">' + [120, 180, 240, 300].map(function (s) { return '<option value="' + s + '"' + (H.secs === s ? " selected" : "") + ">" + s / 60 + " minutes</option>"; }).join("") + "</select></label>";
    h += '<div class="row"><button type="button" class="btn go" data-act="start">Start day ' + H.game.turn + "</button></div>";
    if (H.phase === "replay") h += '<p class="note">Day ' + (H.game.turn - 1) + " is resolved. Let each staff look over its results, then start the next day.</p>";
  } else if (H.phase === "orders") {
    h += '<div class="row"><button type="button" class="btn sm" data-act="pause">' + (H.left != null ? "Resume clock" : "Pause clock") + '</button><button type="button" class="btn sm" data-act="more">+1 minute</button>' +
      '<button type="button" class="btn sm go" data-act="resolve">Resolve now</button></div><p class="note">The day resolves when both JFACCs commit, or when the clock runs out. A side that hasn\'t committed then holds in place.</p>';
  } else h += '<p class="note">' + esc(H.game.winner === "draw" ? "A draw" : NAME[H.game.winner] + " wins") + ", " + H.game.vp.usa + " to " + H.game.vp.china + ".</p>";
  h += "</section>";
  if (!H.game.over) h += '<section class="card"><h3>Injects</h3><p class="note">The game draws one about every other day. You may release the next card early; the deck picks which one. ' + (H.game.deck || []).length + ' cards left.</p>' +
    '<div class="row"><button type="button" class="btn sm" data-act="inject">Release the next inject now</button><button type="button" class="lnk" data-act="end">End the match now</button></div></section>';
  h += whiteSupply(H.game);
  var devs = Object.keys(H.clients).filter(function (k) { return k !== TP; }).length, anyTP = Object.keys(H.seats).some(isTP);
  h += '<section class="card"><h3>Seats</h3>' + seatBoard() + '<p class="note">' + devs + " device" + (devs === 1 ? "" : "s") + " in the room. One device may hold several seats of one side.</p>" +
    '<div class="row"><button type="button" class="btn sm" data-act="tp-on">Fill open seats with test players</button>' + (anyTP ? '<button type="button" class="btn sm" data-act="tp-off">Remove test players</button>' : "") + "</div>" +
    '<div class="tpstyle">' + E.SIDES.map(function (sd) { var cur = (H.tpStyle && H.tpStyle[sd]) || "balanced";
      return '<label class="fld"><span><span class="dot ' + sd + '"></span>' + NAME[sd] + ' test players</span><select data-act="tp-style" data-side="' + sd + '">' +
        [["balanced", "Balanced"], ["aggressive", "Aggressive"], ["defensive", "Defensive"]].map(function (o) { return '<option value="' + o[0] + '"' + (cur === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>"; }).join("") + "</div>" +
    '<div class="row"><a class="btn sm" href="' + esc(benchUrl()) + '" target="_blank" rel="noopener">Play every seat yourself</a></div>' +
    '<p class="note">For solo testing: a test player is the computer staff. It gives its seats\' orders from its side\'s own view at the start of each day, and a test player JFACC commits once everyone on its staff has pressed Done. A person can take a test player\'s seat at any time. Play every seat yourself opens all twelve seat screens in one tab, each joined to this room, so you can play both staffs; untick a seat there to leave it to a test player.</p></section>';
  return h;
}
function whiteSupply(g) {
  return '<section class="card"><h3>Supply and upgrades</h3>' + E.SIDES.map(function (s) {
    var up = g.upgrades[s], done = Object.keys(up.done).map(function (k) { return E.UPGRADES[k].name; });
    var bl = E.buildings(g, s).map(function (b) { return E.BUILDINGS[b.kind].short; }), d = H.drafts[s] || {};
    return '<p class="brow"><span><b>' + NAME[s] + "</b> " + g.supply[s] + " supply, +" + E.incomeFor(g, s).total + " a day, " + E.researchOf(g, s) + " research points" + (E.allBuys(d).length ? ", " + E.allBuys(d).length + " on the buy lists" : "") +
      "<br><small>Upgrades: " + esc(done.join(", ") || "none") + E.doingOf(up).map(function (q) { return "; " + esc(E.UPGRADES[q.k].name) + " ready day " + q.ready; }).join("") +
      "<br>Buildings: " + esc(bl.join(", ") || "none") + "</small></span></p>";
  }).join("") + "</section>";
}
var resetArmed = 0, endArmed = 0;
function onPanel(act, t) {
  if (act === "inject") return releaseInject();
  if (act === "end") {
    if (now() - endArmed > 3000) { endArmed = now(); t.textContent = "Press again to end and score the match"; setTimeout(function () { if (t.isConnected) t.textContent = "End the match now"; }, 3000); return; }
    endArmed = 0; return endMatch();
  }
  if (act === "start") return startTurn();
  if (act === "plan") { H.phase = "plan"; H.left = null; H.deadline = now() + H.planSecs * 1000; return pushAll(); }
  if (act === "tourall") { H.tourCall = Date.now(); return pushAll(); }
  if (act === "plansecs") { H.planSecs = +t.value; save(); return; }
  if (act === "more5") { if (H.left != null) H.left += 300000; else H.deadline += 300000; return pushAll(); }
  if (act === "opord") return PL.showDoc(SFPlan.briefDoc(H.plans[t.dataset.side], t.dataset.side));
  if (act && act.indexOf("p-") === 0) return PL.act(act, t);
  if (act === "resolve") return resolveTurn();
  if (act === "pause") { if (H.left != null) { H.deadline = now() + H.left; H.left = null; } else { H.left = leftMs(); } return pushAll(); }
  if (act === "more") { if (H.left != null) H.left += 60000; else H.deadline += 60000; return pushAll(); }
  if (act === "map-deal") return setMap(true);
  if (act === "map-kind") { if (mapPick().kind === t.dataset.v) return; mapPick().kind = t.dataset.v; return setMap(); }
  if (act === "map-layout") { mapPick().layout = t.dataset.v; return setMap(); }
  if (act === "map-n") { mapPick().n = t.dataset.v; return setMap(); }
  if (act === "map-roll") return setMap();
  if (act === "secs") { H.secs = +t.value; save(); return; }
  if (act === "tp-on") return fillTestPlayers(true);
  if (act === "tp-off") return fillTestPlayers(false);
  if (act === "tp-style") { H.tpStyle = H.tpStyle || {}; H.tpStyle[t.dataset.side] = t.value; save(); return; }
  if (act === "kick") { var k = t.dataset.seat; delete H.seats[k]; delete H.ready[k]; return pushAll(); }
  if (act === "copy") { try { navigator.clipboard.writeText(joinUrl()); t.textContent = "Copied"; } catch (e) {} return; }
}
function drawTop() {
  var g = H.game;
  $("turnTxt").textContent = g.over ? "Game over: " + (g.winner === "draw" ? "a draw" : NAME[g.winner] + " wins") : "Day " + g.turn + " of " + g.turns;
  $("roomTxt").textContent = "Room " + H.code;
  [].forEach.call(document.querySelectorAll("#viewSeg button"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === H.view)); });
  SFFX.score($("score"), g.vp, {usa: " <small>" + g.supply.usa + " supply</small>", china: " <small>" + g.supply.china + " supply</small>"});
  drawClock();
}
function drawLog() {
  $("logTitle").textContent = H.events.length ? "Day " + H.events[H.events.length - 1].turn + " results" : "Last day";
  $("showMoves").checked = H.showMoves;
  $("replayBtn").hidden = SFFX.calm() || !H.events.some(function (e) { return e.at; });
  $("log").innerHTML = SFUI.logHtml(H.events, H.showMoves, "Nothing has happened yet. Each seat will see only what its own side saw.");
}
function render() { ui.redraw(); drawLog(); if (H.phase === "over" || !$("aar").hidden) PL.drawAar(); }

$("viewSeg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; H.view = b.dataset.v; ui.sel = null; save(); render(); });
$("showMoves").addEventListener("change", function () { H.showMoves = this.checked; save(); drawLog(); });
function hlFrom(li) { ui.highlight(li.dataset.at.split(",").map(Number)); }
$("log").addEventListener("click", function (e) { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); });
$("log").addEventListener("keydown", function (e) { if (e.key === "Enter") { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); } });
$("resetBtn").addEventListener("click", function () {
  var b = this;
  if (now() - resetArmed > 3000) { resetArmed = now(); b.textContent = "Press again: new match and room"; setTimeout(function () { b.textContent = "Reset Everything"; }, 3000); return; }
  resetArmed = 0; b.textContent = "Reset Everything";
  var old = H, mp = old.mapPick && old.mapPick.kind === "random" ? old.mapPick : null;
  H = upgrade(fresh(old.secs, mp ? SFMap.resolveSpec({seed: String(Math.floor(Math.random() * 1e9)), layout: mp.layout || undefined, n: mp.n ? +mp.n : undefined}) : null));
  if (mp) H.mapPick = {kind: "random", layout: mp.layout, n: mp.n};
  save(); location.reload();
});
/* Save match file (week 6): the whole match as JSON for a playtest report. Turn by turn orders plus the seed
   replay it exactly with SFEngine (same orders and seed, same result). */
$("saveBtn").addEventListener("click", function () {
  var blob = new Blob([JSON.stringify({app: "storm-front", saved: new Date().toISOString(), room: H.code, game: H.game, plans: H.plans || null}, null, 1)], {type: "application/json"});
  var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "storm-front-" + H.code + "-turn" + H.game.turn + ".json"; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
});
$("legend").innerHTML = SFUI.legendHtml();

var net = null;
function status(s) { var el = $("netTxt"); el.textContent = {connecting: "Opening the room", live: "Room open", error: "Connection trouble, retrying", reconnecting: "Reconnecting"}[s] || s; el.className = "net " + s; }
net = window.SFNet.host(H.code, {onMsg: onMsg, onStatus: status, onOpen: function () { Object.keys(H.clients).forEach(push); }});
render();
setTimeout(function () { Object.keys(H.clients).forEach(push); }, 300);
})();
